import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import rateLimit from "@fastify/rate-limit";
import fastifyStatic from "@fastify/static";
import websocket from "@fastify/websocket";
import Fastify, { type FastifyInstance, type FastifyRequest } from "fastify";
import { sql } from "kysely";
import { ClientMessage, LoginBody, RegisterBody, type AuthResult, type Command, type ServerMessage } from "@game/shared";
import { createSession, deleteSession, findSession, hashPassword, login } from "./auth.ts";
import { createAdminApi } from "./adminApi.ts";
import { connect } from "./db.ts";
import { CommandError } from "./errors.ts";
import { World, type Viewer } from "./world.ts";

const CLIENT_DIR = fileURLToPath(new URL("../../client/dist", import.meta.url));
const HELLO_TIMEOUT_MS = 10_000;
const HEARTBEAT_MS = 20_000;
const MAX_BUFFERED = 8 * 1024 * 1024;
/** Số tin tối đa một kết nối được gửi trong một giây. */
const MAX_MESSAGES_PER_SECOND = 30;
const WORLD_LOCK = 7_260_001;

declare module "fastify" {
  /** Cổng riêng cho trang quản trị, dùng chung thế giới đang chạy với game. */
  interface FastifyInstance { admin: FastifyInstance }
}

export interface AppOptions {
  databaseUrl: string;
  appOrigins?: string[];
  logger?: boolean;
  /** Chạy nhanh gấp bao nhiêu lần, chỉ dùng để chơi thử và kiểm thử. */
  pace?: number;
}

export async function createApp({ databaseUrl, appOrigins = [], logger = false, pace = 1 }: AppOptions): Promise<FastifyInstance> {
  const db = connect(databaseUrl);
  const lock = await holdWorldLock(databaseUrl);
  const world = await World.load(db, pace).catch(async (error: unknown) => {
    await lock.release();
    await db.destroy();
    throw error;
  });
  world.start();

  const app = Fastify({ logger, bodyLimit: 16 * 1024 });
  app.decorate("admin", await createAdminApi(db, world, logger));
  const originAllowed = (request: FastifyRequest): boolean => {
    const { origin, host } = request.headers;
    if (!origin) return true;
    return appOrigins.includes(origin) || URL.parse(origin)?.host === host;
  };

  await app.register(rateLimit, { global: false });
  await app.register(websocket, { options: { maxPayload: 4 * 1024 } });

  app.addHook("onRequest", async (request, reply) => {
    if (!originAllowed(request)) return reply.code(403).send({ error: "Trang này không được phép kết nối tới máy chủ." });
    const { origin } = request.headers;
    if (origin && appOrigins.includes(origin)) {
      reply.header("access-control-allow-origin", origin).header("vary", "origin")
        .header("access-control-allow-headers", "authorization, content-type");
      if (request.method === "OPTIONS") return reply.code(204).send();
    }
  });
  if (appOrigins.length) app.options("/api/*", async (_request, reply) => reply.code(204).send());

  app.setErrorHandler((error: Error & { statusCode?: number }, request, reply) => {
    if (error instanceof CommandError) return reply.code(409).send({ error: error.message });
    if (error.statusCode === 429) return reply.code(429).send({ error: "Bạn thử quá nhiều lần. Đợi một phút rồi thử lại." });
    if (error.statusCode && error.statusCode < 500) return reply.code(error.statusCode).send({ error: "Yêu cầu không hợp lệ." });
    request.log.error(error);
    return reply.code(500).send({ error: "Máy chủ gặp lỗi. Bạn thử lại sau ít phút." });
  });

  const authLimit = { config: { rateLimit: { max: 10, timeWindow: "1 minute" } } };

  app.post("/api/register", authLimit, async (request, reply): Promise<AuthResult> => {
    const body = RegisterBody.safeParse(request.body);
    if (!body.success) return reply.code(400).send({ error: body.error.issues[0]!.message });
    const id = await world.register(body.data.name, await hashPassword(body.data.password), body.data.faction, body.data.origin, body.data.leader);
    return { token: await createSession(db, id) };
  });

  app.post("/api/login", authLimit, async (request, reply): Promise<AuthResult> => {
    const body = LoginBody.safeParse(request.body);
    const token = body.success ? await login(db, body.data.name, body.data.password) : null;
    if (!token) return reply.code(401).send({ error: "Tên hoặc mật khẩu chưa đúng." });
    return { token };
  });

  app.post("/api/logout", async (request, reply) => {
    const token = request.headers.authorization?.replace(/^Bearer /, "");
    if (token) await deleteSession(db, token);
    return reply.code(204).send();
  });

  app.get("/api/health", async () => {
    await sql`select 1`.execute(db);
    return { ok: true };
  });

  app.get("/ws", { websocket: true }, (socket, request) => {
    const wire = request.raw.socket;
    let viewer: Viewer | null = null;
    let greeted = false;
    let alive = true;
    let budget = MAX_MESSAGES_PER_SECOND;
    let corked = false;
    const sendText = (text: string) => {
      if (socket.readyState !== socket.OPEN) return;
      // Mạng quá chậm: ngắt để client nối lại và tải trạng thái mới, thay vì dồn tin cũ.
      if (socket.bufferedAmount > MAX_BUFFERED) return socket.terminate();
      // Các tin sinh ra trong cùng một nhịp đi chung một lần ghi, vì đông người thì số lần ghi tốn máy hơn số byte.
      if (!corked) {
        corked = true;
        wire.cork();
        setImmediate(() => { corked = false; wire.uncork(); });
      }
      socket.send(text);
    };
    const send = (message: ServerMessage) => sendText(JSON.stringify(message));
    // Chỉ xét đã chào hay chưa. Lúc cả nghìn người nối lại cùng lúc, vé của ai đó có thể chờ kiểm tra lâu hơn hạn này.
    const helloTimer = setTimeout(() => { if (!greeted) socket.close(4401, "hello"); }, HELLO_TIMEOUT_MS);
    const refill = setInterval(() => { budget = MAX_MESSAGES_PER_SECOND; }, 1_000);
    const heartbeat = setInterval(() => {
      if (!alive) return socket.terminate();
      alive = false;
      socket.ping();
    }, HEARTBEAT_MS);

    socket.on("pong", () => { alive = true; });
    socket.on("error", () => socket.terminate());
    socket.on("close", () => {
      clearTimeout(helloTimer);
      clearInterval(refill);
      clearInterval(heartbeat);
      if (viewer) world.detach(viewer);
    });
    socket.on("message", (data) => {
      if (--budget < 0) return socket.close(4429, "rate");
      const message = parse(data.toString());
      if (!message) return socket.close(4400, "message");
      handle(message).catch((error) => {
        app.log.error(error);
        socket.close(1011, "error");
      });
    });

    const handle = async (message: ClientMessage): Promise<void> => {
      if (message.t === "ping") return send({ t: "pong", c: message.c, now: Date.now() });
      if (message.t === "hello") {
        if (greeted) return;
        greeted = true;
        const playerId = await findSession(db, message.token);
        if (!playerId) return socket.close(4401, "token");
        if (socket.readyState !== socket.OPEN) return;
        viewer = { playerId, device: message.device ?? "web", send, sendText, isOpen: () => socket.readyState === socket.OPEN };
        return world.attach(viewer);
      }
      if (!viewer) return socket.close(4401, "hello");
      if (message.t === "view") return world.setView(viewer, message);
      if (message.t === "market") return world.trades.market(viewer);
      if (message.t === "ranks") return world.ranks.show(viewer, message.board, message.faction, message.bracket);
      if (message.t === "browse") return world.alliances.browse(viewer);

      let error: string | null = null;
      try {
        await run(world, viewer.playerId, message);
      } catch (cause) {
        if (!(cause instanceof CommandError)) app.log.error(cause);
        error = cause instanceof CommandError ? cause.message : "Máy chủ chưa lưu được lệnh. Bạn thử lại nhé.";
      }
      send({ t: "result", id: message.id, error });
    };
  });

  if (existsSync(CLIENT_DIR)) await app.register(fastifyStatic, { root: CLIENT_DIR });

  app.addHook("onClose", async () => {
    await app.admin.close();
    await world.stop();
    await db.destroy();
    await lock.release();
  });
  return app;
}

function run(world: World, playerId: string, command: Command): Promise<void> {
  switch (command.t) {
    case "march": return world.march(playerId, command.id, command.unitId, command.x, command.y, command);
    case "explore": return world.explore(playerId, command.id, command.unitId);
    case "stop": return world.halt(playerId, command.id, command.unitId);
    case "recall": return world.recall(playerId, command.id, command.unitId);
    case "board": return world.board(playerId, command.id, command.unitId, command.fleet);
    case "land": return world.land(playerId, command.id, command.unitId, command.x, command.y);
    case "dispatch": return world.dispatch(playerId, command.id, command.troops, command.x, command.y, command);
    case "relocate": return world.relocate(playerId, command.id, command.x, command.y);
    case "allyCreate": case "allyJoin": case "allyAnswer": case "allyLeave": case "allyKick": case "allyRank": case "allyOpen":
    case "allyGive": case "allyAid": case "allyHelp": case "allyStudy": case "flagBuild":
      return world.alliances.run(playerId, command);
    case "siegeDeclare": case "siegeLeave": case "siegeRaze": case "siegeRelease": case "siegePlea": case "siegeAnswer":
      return world.sieges.run(playerId, command);
    case "tradeOffer": case "tradeAccept": case "tradeDrop": case "tradeEnd":
      return world.trades.run(playerId, command);
    case "aid": case "band": return world.spiral.run(playerId, command);
    case "say": case "groupCreate": case "groupAdd": case "groupRemove": case "block": case "reportLine":
      return world.chat.run(playerId, command);
    default: return world.order(playerId, command);
  }
}

function parse(text: string): ClientMessage | null {
  try {
    return ClientMessage.parse(JSON.parse(text));
  } catch {
    return null;
  }
}

/** Thế giới nằm trong bộ nhớ của đúng một tiến trình. Tiến trình thứ hai sẽ dừng ngay thay vì ghi đè dữ liệu. */
async function holdWorldLock(databaseUrl: string): Promise<{ release(): Promise<void> }> {
  const { default: pg } = await import("pg");
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  let releasing = false;
  client.on("error", (error) => {
    if (releasing) return;
    console.error("Mất khóa thế giới, dừng máy chủ để tránh ghi đè:", error.message);
    process.exit(1);
  });
  const { rows } = await client.query("select pg_try_advisory_lock($1) as held", [WORLD_LOCK]);
  if (!rows[0].held) {
    await client.end();
    throw new Error("Đã có một máy chủ khác đang chạy thế giới này.");
  }
  return { release: () => { releasing = true; return client.end(); } };
}
