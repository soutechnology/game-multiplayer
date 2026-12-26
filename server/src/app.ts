import { existsSync } from "node:fs";
import { join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import rateLimit from "@fastify/rate-limit";
import fastifyStatic from "@fastify/static";
import websocket from "@fastify/websocket";
import Fastify, { type FastifyInstance, type FastifyRequest } from "fastify";
import { sql } from "kysely";
import { ClientMessage, LoginBody, PasswordBody, RecoverBody, RecoveryBody, RegisterBody, type AuthResult, type Command, type RecoveryResult, type ServerMessage, type SignupPuzzle } from "@game/shared";
import { changePassword, checkLogin, checkRecovery, createSession, deleteSession, findSession, hashPassword, renewRecovery, resetPassword } from "./auth.ts";
import { createAdminApi } from "./adminApi.ts";
import { connect } from "./db.ts";
import { CommandError } from "./errors.ts";
import { SignupGuard } from "./signup.ts";
import { World, type Viewer } from "./world.ts";
import { holdWorldLock } from "./worldLock.ts";

const CLIENT_DIR = fileURLToPath(new URL("../../client/dist", import.meta.url));
const BUILT = join(CLIENT_DIR, "app") + sep;
const HELLO_TIMEOUT_MS = 10_000;
const HEARTBEAT_MS = 20_000;
const MAX_BUFFERED = 8 * 1024 * 1024;
/** Số tin tối đa một kết nối được gửi trong một giây. */
const MAX_MESSAGES_PER_SECOND = 30;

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
  /** Dải địa chỉ của máy đứng trước (Caddy, nginx). Có nó thì `request.ip` mới là người chơi, không phải máy đứng trước. */
  trustProxy?: string[];
  /** Chống máy tạo tài khoản hàng loạt. Chỉ tắt khi kiểm thử. */
  signupGuard?: boolean;
  /** Trang hoặc nhóm chat để người mất tài khoản tìm ban quản trị. */
  supportUrl?: string | null;
}

export async function createApp({ databaseUrl, appOrigins = [], logger = false, pace = 1, signupGuard = true, supportUrl = null, trustProxy = [] }: AppOptions): Promise<FastifyInstance> {
  const db = connect(databaseUrl);
  const lock = await holdWorldLock(databaseUrl);
  const world = await World.load(db, pace).catch(async (error: unknown) => {
    await lock.release();
    await db.destroy();
    throw error;
  });
  world.start();

  const app = Fastify({ logger, bodyLimit: 16 * 1024, trustProxy: trustProxy.length > 0 && trustProxy });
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

  const signedIn = async (request: FastifyRequest): Promise<[token: string, playerId: string | null]> => {
    const token = request.headers.authorization?.replace(/^Bearer /, "") ?? "";
    return [token, token ? await findSession(db, token) : null];
  };
  const authLimit = { config: { rateLimit: { max: 10, timeWindow: "1 minute" } } };

  const guard = new SignupGuard();
  const pruning = setInterval(() => guard.prune(), 3_600_000);
  app.addHook("onClose", async () => clearInterval(pruning));

  app.post("/api/signup-puzzle", { config: { rateLimit: { max: 30, timeWindow: "1 minute" } } }, async (request): Promise<SignupPuzzle> => guard.puzzle(request.ip));

  app.post("/api/register", authLimit, async (request, reply): Promise<AuthResult> => {
    const body = RegisterBody.safeParse(request.body);
    if (!body.success) return reply.code(400).send({ error: body.error.issues[0]!.message });
    const { name, password, faction, origin, leader, proof } = body.data;
    const create = async () => world.register(name, await hashPassword(password), faction, origin, leader);
    return { token: await createSession(db, await (signupGuard ? guard.pass(request.ip, proof, create) : create())) };
  });

  app.post("/api/login", authLimit, async (request, reply): Promise<AuthResult> => {
    const body = LoginBody.safeParse(request.body);
    const id = body.success ? await checkLogin(db, body.data.name, body.data.password) : null;
    if (!id) return reply.code(401).send({ error: "Tên hoặc mật khẩu chưa đúng." });
    requireUnlocked(id);
    return { token: await createSession(db, id) };
  });

  const requireUnlocked = (playerId: string) => {
    const locked = world.moderation.lockText(playerId);
    if (locked) throw new CommandError(locked);
  };

  app.post("/api/password", authLimit, async (request, reply) => {
    const [token, playerId] = await signedIn(request);
    if (!playerId) return reply.code(401).send({ error: "Phiên đăng nhập đã hết. Bạn đăng nhập lại nhé." });
    const body = PasswordBody.safeParse(request.body);
    if (!body.success) return reply.code(400).send({ error: body.error.issues[0]!.message });
    await changePassword(db, playerId, token, body.data.old, body.data.password);
    world.kick(playerId, "Mật khẩu vừa được đổi ở máy khác. Bạn đăng nhập lại bằng mật khẩu mới nhé.", token);
    return reply.code(204).send();
  });

  app.post("/api/recovery", authLimit, async (request, reply): Promise<RecoveryResult> => {
    const [, playerId] = await signedIn(request);
    if (!playerId) return reply.code(401).send({ error: "Phiên đăng nhập đã hết. Bạn đăng nhập lại nhé." });
    const body = RecoveryBody.safeParse(request.body);
    if (!body.success) return reply.code(400).send({ error: body.error.issues[0]!.message });
    return { code: await renewRecovery(db, playerId, body.data.password) };
  });

  app.post("/api/recover", authLimit, async (request, reply): Promise<AuthResult> => {
    const body = RecoverBody.safeParse(request.body);
    if (!body.success) return reply.code(400).send({ error: body.error.issues[0]!.message });
    const { name, code, password } = body.data;
    const id = await checkRecovery(db, name, code);
    if (id) requireUnlocked(id);
    if (!id || !(await resetPassword(db, id, code, password))) return reply.code(401).send({ error: "Tên hoặc mã khôi phục chưa đúng. Mỗi mã chỉ dùng được một lần." });
    world.kick(id, "Mật khẩu vừa được đặt lại bằng mã khôi phục. Bạn đăng nhập lại bằng mật khẩu mới nhé.");
    return { token: await createSession(db, id) };
  });

  app.get("/api/support", async () => ({ url: supportUrl }));

  app.post("/api/logout", async (request, reply) => {
    const token = request.headers.authorization?.replace(/^Bearer /, "");
    if (token) await deleteSession(db, token);
    return reply.code(204).send();
  });

  app.get("/api/health", async () => {
    await sql`select 1`.execute(db);
    return { ok: true };
  });

  /** Để trang web đếm ngược tới giờ mở máy chủ. */
  app.get("/api/opening", async () => ({ opensAt: world.openedAt, open: world.openedAt <= Date.now() }));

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
        // Phiên của người bị khóa đã xóa cùng lúc khóa. Hỏi lại trong bộ nhớ để người vừa nối vào đúng lúc đó cũng không lọt.
        if (!playerId || world.moderation.lockText(playerId)) return socket.close(4401, "token");
        if (socket.readyState !== socket.OPEN) return;
        viewer = {
          playerId, token: message.token, device: message.device ?? "web", send, sendText, isOpen: () => socket.readyState === socket.OPEN,
          expel: (text) => { send({ t: "bye", text }); socket.close(4401, "bye"); },
        };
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

  if (existsSync(CLIENT_DIR)) {
    await app.register(fastifyStatic, {
      root: CLIENT_DIR,
      // Tên tệp trong /app có mã băm, nội dung không bao giờ đổi nên máy người chơi giữ luôn. Tệp khác thì hỏi lại mỗi lần.
      setHeaders: (reply, path) => { if (path.startsWith(BUILT)) reply.header("cache-control", "public, max-age=31536000, immutable"); },
    });
  }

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
    case "strike": return world.strike(playerId, command.id, command.outpost);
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
    case "bossFace": case "bossRest": case "bossSupply": case "bossGrab": return world.bosses.run(playerId, command);
    case "aid": case "band": return world.spiral.run(playerId, command);
    case "say": case "groupCreate": case "groupAdd": case "groupRemove": case "block": case "reportLine":
      return world.chat.run(playerId, command);
    case "feedback": return world.moderation.feedback(playerId, command);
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
