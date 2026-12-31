import { existsSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import rateLimit from "@fastify/rate-limit";
import fastifyStatic from "@fastify/static";
import websocket from "@fastify/websocket";
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from "fastify";
import { sql } from "kysely";
import { BAD_MESSAGE, CHOOSING, INVITE_GONE, ClientMessage, FACTIONS, LoginBody, MovedBody, PasswordBody, RecoverBody, RecoveryBody, RegisterBody, StartBody, type AuthResult, type Command, type FactionsResult, type RecoveryResult, type ServerMessage, type ServerList, type ServerRow, type SignupPuzzle } from "@game/shared";
import { changePassword, checkLogin, checkRecovery, createSession, deleteSession, findSession, hashPassword, renewRecovery, resetPassword } from "./auth.ts";
import { createAdminApi } from "./adminApi.ts";
import { adVerifiers, type AdVerifiers } from "./ads.ts";
import { noteEvent } from "./notices.ts";
import { connect } from "./db.ts";
import { CommandError, NoSeat } from "./errors.ts";
import { guardGate } from "./gate.ts";
import { admit, barred, checkCode, inviteRequired, withInvite } from "./invites.ts";
import { frontPage, phoneRefused } from "./page.ts";
import { SignupGuard } from "./signup.ts";
import { World, type Viewer } from "./world.ts";
import { holdWorldLock } from "./worldLock.ts";
import { MOVED, Worlds, worldOfToken } from "./worlds.ts";

const CLIENT_DIR = fileURLToPath(new URL("../../client/dist", import.meta.url));
const BUILT = join(CLIENT_DIR, "app") + sep;
const HELLO_TIMEOUT_MS = 10_000;
const HEARTBEAT_MS = 20_000;
/** Một thế giới phụ ngừng lâu hơn mức này thì báo hỏng, để phần canh máy chủ nhắn quản trị viên. */
const BRANCH_DOWN_MS = 120_000;
const MAX_BUFFERED = 8 * 1024 * 1024;
/** Số tin tối đa một kết nối được gửi trong một giây. */
const MAX_MESSAGES_PER_SECOND = 30;
/** Một người mở cùng lúc tối đa chừng này máy hoặc tab. Dư cho kết nối cũ chưa kịp đóng khi rớt mạng. */
const MAX_SOCKETS_PER_PLAYER = 8;
/** Mỗi địa chỉ giữ tối đa chừng này kết nối chưa chào. Máy thật chào ngay khi nối, nên nhiều nhà chung một địa chỉ cũng không chạm tới. */
const MAX_UNGREETED_PER_IP = 50;

declare module "fastify" {
  /** Cổng riêng cho trang quản trị, dùng chung thế giới đang chạy với game. */
  interface FastifyInstance { admin: FastifyInstance; ledger: World["ledger"] }
}

export interface AppOptions {
  databaseUrl: string;
  appOrigins?: string[];
  logger?: boolean;
  /** Chạy nhanh gấp bao nhiêu lần, chỉ dùng để chơi thử và kiểm thử. */
  pace?: number;
  /** Dải địa chỉ của máy đứng trước (Caddy, nginx). Có nó thì `request.ip` mới là người chơi, không phải máy đứng trước. */
  trustProxy?: string[];
  /** Khóa bí mật chỉ máy đứng trước biết. Có nó thì ai gọi thẳng vào đây, không qua máy đó, đều bị từ chối. */
  gateKey?: string | null;
  /** Mật khẩu vào trang quản trị, thay cho tên và mã 6 số. Ít nhất 12 ký tự. */
  adminPassword?: string | null;
  /** Khóa trang quản trị phải kèm khi gọi cổng quản trị, ít nhất 32 ký tự. */
  adminApiKey?: string | null;
  /** Chống máy tạo tài khoản hàng loạt. Chỉ tắt khi kiểm thử. */
  signupGuard?: boolean;
  /** Theo công tắc mã mời ở trang quản trị. Chỉ tắt khi kiểm thử. */
  inviteGate?: boolean;
  /** Bao lâu một lần đẩy người đang chơi mà không còn giữ mã ra ngoài. */
  gateSweepMs?: number;
  /** Số của thế giới này. Từ 2 trở đi là thế giới phụ, do thế giới 1 bật lên. */
  world?: number;
  /** Mở tối đa bao nhiêu thế giới khi đông người. Để 1 thì không tự mở thêm. */
  maxWorlds?: number;
  /** Trang hoặc nhóm chat để người mất tài khoản tìm ban quản trị. */
  supportUrl?: string | null;
  /** App điện thoại đã vào chơi được chưa. */
  phonePlay?: boolean;
  /** Các mạng quảng cáo được phép báo đã xem xong. Mặc định đọc từ biến môi trường, không đặt gì thì không có mạng nào. */
  ads?: AdVerifiers;
}

/** Danh sách thế giới được giữ lại chừng này trước khi hỏi lại. */
const SERVER_LIST_MS = 3_000;

/** Các đường dẫn để vào chơi. */
const PLAY_ROUTES = /^\/(ws|api\/(register|start|login|signup-puzzle|factions))(\?|$|\/)/;

export async function createApp({ databaseUrl, appOrigins = [], logger = false, pace = 1, signupGuard = true, inviteGate = true, gateSweepMs = 10_000, supportUrl = null, phonePlay = false, trustProxy = [], gateKey = null, adminPassword = null, adminApiKey = null, world: number = 1, maxWorlds = 1, ads = adVerifiers() }: AppOptions): Promise<FastifyInstance> {
  // Kiểm trước khi mở gì, để sai cấu hình thì dừng ngay.
  if (adminPassword && adminPassword.length < 12) throw new Error("ADMIN_PASSWORD phải dài ít nhất 12 ký tự.");
  if (adminApiKey && adminApiKey.length < 32) throw new Error("ADMIN_API_KEY phải dài ít nhất 32 ký tự.");
  const db = connect(databaseUrl, number);
  const lock = await holdWorldLock(databaseUrl, number);
  const world = await World.load(db, pace).catch(async (error: unknown) => {
    await lock.release();
    await db.destroy();
    throw error;
  });
  world.number = number;
  world.start();

  const app = Fastify({ logger, bodyLimit: 16 * 1024, trustProxy: trustProxy.length > 0 && trustProxy });
  // Thế giới 1 đứng ra đón mọi người chơi rồi đưa ai về thế giới nấy.
  const worlds = number === 1 ? new Worlds(db, { databaseUrl, appOrigins, pace, supportUrl, trustProxy, logger, inviteGate }, maxWorlds, app.log) : null;
  // Quản trị viên chỉ có một danh sách, nằm ở thế giới 1.
  const adminDb = number === 1 ? db : connect(databaseUrl);
  await noteEvent(adminDb, "he_thong", 1, number === 1 ? "Máy chủ game vừa bật" : `Thế giới ${number} vừa bật`);
  app.decorate("ledger", world.ledger);
  app.decorate("admin", await createAdminApi(db, world, logger, { adminDb, worlds, apiKey: adminApiKey, password: adminPassword }));
  const originAllowed = (request: FastifyRequest): boolean => {
    const { origin, host } = request.headers;
    if (!origin) return true;
    return appOrigins.includes(origin) || URL.parse(origin)?.host === host;
  };

  await app.register(rateLimit, { global: false });
  await app.register(websocket, { options: { maxPayload: 4 * 1024 } });
  // Thế giới phụ không cần khóa: nó chỉ nghe trên chính máy này, và thế giới 1 đã kiểm trước khi chuyển sang.
  if (gateKey) guardGate(app, gateKey);

  app.addHook("onRequest", async (request, reply) => {
    if (!originAllowed(request)) return reply.code(403).send({ error: "Trang này không được phép kết nối tới máy chủ." });
    // Chỉ chặn đường vào chơi. Trang giới thiệu, hình và các câu hỏi chung vẫn mở cho điện thoại.
    if (request.method !== "OPTIONS" && PLAY_ROUTES.test(request.url) && phoneRefused(request.headers["user-agent"] ?? "", phonePlay)) {
      return reply.code(403).send({ error: "App điện thoại sẽ mở sau. Bạn chơi bằng trình duyệt trong lúc chờ." });
    }
    const { origin } = request.headers;
    if (origin && appOrigins.includes(origin)) {
      reply.header("access-control-allow-origin", origin).header("vary", "origin")
        .header("access-control-allow-headers", "authorization, content-type");
      if (request.method === "OPTIONS") return reply.code(204).send();
    }
  });
  if (appOrigins.length) app.options("/api/*", async (_request, reply) => reply.code(204).send());

  app.setErrorHandler((error: Error & { statusCode?: number }, request, reply) => {
    if (error instanceof CommandError) return reply.code(409).send({ error: error.message, ...(error instanceof NoSeat && { full: true }) });
    if (error.statusCode === 429) return reply.code(429).send({ error: "Bạn thử quá nhiều lần. Đợi một phút rồi thử lại." });
    if (error.statusCode && error.statusCode < 500) return reply.code(error.statusCode).send({ error: "Yêu cầu không hợp lệ." });
    request.log.error(error);
    void noteEvent(adminDb, "he_thong", 3, "Người chơi gặp lỗi máy chủ", `${request.method} ${request.routeOptions.url ?? ""}: ${error.message.slice(0, 200)}`).catch(() => {});
    return reply.code(500).send({ error: "Máy chủ gặp lỗi. Bạn thử lại sau ít phút." });
  });

  const signedIn = async (request: FastifyRequest): Promise<[token: string, playerId: string | null]> => {
    const token = request.headers.authorization?.replace(/^Bearer /, "") ?? "";
    return [token, token ? await findSession(db, token) : null];
  };
  const prefix = number === 1 ? "" : `${number}.`;
  // Người đã đăng nhập ở thế giới khác: chuyển cả yêu cầu sang đó.
  app.addHook("preHandler", async (request, reply) => {
    const home = worldOfToken(request.headers.authorization?.replace(/^Bearer /, "") ?? "");
    // Ghi danh luôn làm ở thế giới 1: mã mời và bài toán đăng ký đều kiểm ở đây.
    if (worlds && home > 1 && worlds.has(home) && request.routeOptions.url !== "/api/register") return worlds.forward(home, request, reply);
  });
  const authLimit = { config: { rateLimit: { max: 10, timeWindow: "1 minute" } } };

  const guard = new SignupGuard();
  const pruning = setInterval(() => guard.prune(), 3_600_000);
  app.addHook("onClose", async () => clearInterval(pruning));

  // Tắt một mã hay bật cổng thì người đang chơi mà không còn mã cũng phải ra. Mỗi thế giới tự rà người của mình.
  const sweeping = inviteGate && setInterval(() => {
    barred(db, [...new Set([...world.viewers].map((v) => v.playerId))])
      .then((ids) => ids.forEach((id) => world.kick(id, INVITE_GONE)))
      .catch((error) => app.log.error(error));
  }, gateSweepMs);
  app.addHook("onClose", async () => { if (sweeping) clearInterval(sweeping); });

  /** Trang gác cổng hỏi mã còn bật không. Không tính lượt: lượt chỉ tính lúc gắn mã vào tài khoản. */
  app.post("/api/gate", { config: { rateLimit: { max: 20, timeWindow: "1 minute" } } }, async (request) => {
    const { code } = (request.body ?? {}) as { code?: unknown };
    if (inviteGate) await checkCode(db, typeof code === "string" ? code.slice(0, 40) : "");
    return { ok: true };
  });

  app.post("/api/signup-puzzle", { config: { rateLimit: { max: 30, timeWindow: "1 minute" } } }, async (request): Promise<SignupPuzzle> => guard.puzzle(request.ip));

  app.post("/api/register", authLimit, async (request, reply): Promise<AuthResult> => {
    const body = (prefix && request.headers[MOVED] ? MovedBody : RegisterBody).safeParse(request.body);
    if (!body.success) return reply.code(400).send({ error: body.error.issues[0]!.message });
    const { name, password, faction, origin, leader, proof, invite } = body.data;
    const here = async () => {
      const hash = await hashPassword(password);
      return createSession(db, faction ? await world.register(name, hash, faction, origin, leader, body.data.terms) : await world.signUp(name, hash, body.data.terms), prefix);
    };
    const enrol = () => (!worlds || body.data.terms === null ? here() : faction ? worlds.register(body.data, request.ip, here) : worlds.signUp(name, here));
    // Thế giới phụ chỉ nhận tài khoản do thế giới 1 gửi sang, nên mã mời đã được kiểm rồi.
    const create = () => (inviteGate && number === 1 ? withInvite(db, invite, name, enrol) : enrol());
    const token = await (signupGuard ? guard.pass(request.ip, proof, create) : create());
    return faction ? { token } : { token, choosing: true };
  });

  /** Các phe đang nhận người, cho trang chọn phe. */
  app.post("/api/factions", async (request, reply): Promise<FactionsResult> => {
    const [, playerId] = await signedIn(request);
    if (!playerId) return reply.code(401).send({ error: "Phiên đăng nhập đã hết. Bạn đăng nhập lại nhé." });
    const { name } = await db.selectFrom("accounts").select("nickname as name").where("id", "=", playerId).executeTakeFirstOrThrow();
    return { name, closed: FACTIONS.filter((f) => world.factionIsFull(f)) };
  });

  app.post("/api/start", authLimit, async (request, reply): Promise<AuthResult> => {
    const [token, playerId] = await signedIn(request);
    if (!playerId) return reply.code(401).send({ error: "Phiên đăng nhập đã hết. Bạn đăng nhập lại nhé." });
    const body = StartBody.safeParse(request.body);
    if (!body.success) return reply.code(400).send({ error: body.error.issues[0]!.message });
    const { faction, origin, leader } = body.data;
    if (inviteGate && (await barred(db, [playerId])).length) throw new CommandError(INVITE_GONE);
    const here = async () => { await world.chooseFaction(playerId, faction, origin, leader); return token; };
    return { token: await (worlds && !world.players.has(playerId) ? worlds.start(playerId, body.data, request.ip, here) : here()) };
  });

  app.post("/api/login", authLimit, async (request, reply): Promise<AuthResult> => {
    const body = LoginBody.safeParse(request.body);
    const home = body.success ? await worlds?.home(body.data.name) : null;
    if (home && home > 1) return worlds!.forward(home, request, reply);
    const id = body.success ? await checkLogin(db, body.data.name, body.data.password) : null;
    if (!id) return reply.code(401).send({ error: "Tên hoặc mật khẩu chưa đúng." });
    requireUnlocked(id);
    if (inviteGate) await admit(db, id, body.data!.invite);
    return enter(id);
  });

  const enter = async (id: string): Promise<AuthResult> => ({ token: await createSession(db, id, prefix), ...(!world.players.has(id) && { choosing: true as const }) });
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
    const home = await worlds?.home(name);
    if (home && home > 1) return worlds!.forward(home, request, reply);
    const id = await checkRecovery(db, name, code);
    if (id) requireUnlocked(id);
    if (!id || !(await resetPassword(db, id, code, password))) return reply.code(401).send({ error: "Tên hoặc mã khôi phục chưa đúng. Mỗi mã chỉ dùng được một lần." });
    world.kick(id, "Mật khẩu vừa được đặt lại bằng mã khôi phục. Bạn đăng nhập lại bằng mật khẩu mới nhé.");
    // Mã khôi phục đã dùng xong, nên chỉ báo người chưa giữ mã mời sang đăng nhập để nhập mã.
    if (inviteGate && (await barred(db, [id])).length) throw new CommandError("Đã đổi mật khẩu. Bạn đăng nhập bằng mật khẩu mới nhé.");
    return enter(id);
  });

  /** Máy chủ của mạng quảng cáo gọi vào đây sau khi một người xem xong. Trả 200 cả khi trùng hay quá giới hạn, để họ khỏi gửi lại. */
  app.get("/api/ads/:network", { config: { rateLimit: { max: 600, timeWindow: "1 minute" } } }, async (request, reply) => {
    const { network } = request.params as { network: string };
    const verify = Object.hasOwn(ads, network) ? ads[network] : undefined;
    if (!verify) return reply.code(404).send({ error: "Không có mạng quảng cáo này." });
    const proof = await verify(request.query as Record<string, string>);
    if (!proof) return reply.code(403).send({ error: "Chữ ký không đúng." });
    // Phần thứ ba, nếu có, là tướng cần chữa. Cả chuỗi nằm trong chữ ký của mạng.
    const [home, playerId = "", general = ""] = proof.ref.split(".");
    if (worlds && Number(home) > 1 && worlds.has(Number(home))) return worlds.forward(Number(home), request, reply);
    if (Number(home) === number) await world.adViewed(playerId, network, proof.tx, general);
    return { ok: true };
  });

  app.get("/api/support", async () => ({ url: supportUrl }));

  app.post("/api/logout", async (request, reply) => {
    const token = request.headers.authorization?.replace(/^Bearer /, "");
    if (token) await deleteSession(db, token);
    return reply.code(204).send();
  });

  app.get("/api/health", async (_request, reply) => {
    await sql`select 1`.execute(db);
    if (worlds?.down(BRANCH_DOWN_MS)) return reply.code(503).send({ ok: false });
    return { ok: true };
  });

  /** Thế giới này đang ra sao, để thế giới 1 gom lại thành màn chọn. */
  const serverRow = (): ServerRow => ({
    world: number, up: true, day: world.openedAt > Date.now() ? 0 : Math.floor(world.ageDays(Date.now())) + 1,
    closed: FACTIONS.filter((f) => world.factionIsFull(f)),
  });
  app.get("/api/server-info", async () => serverRow());
  // Màn đầu ai cũng hỏi, nên giữ câu trả lời vài giây thay vì gọi mọi thế giới mỗi lượt.
  let listed: { at: number; list: Promise<ServerList> } | null = null;
  const listServers = async (): Promise<ServerList> => ({
    servers: await Promise.all((worlds?.numbers ?? [number]).map(async (n): Promise<ServerRow> => {
      if (n === number) return serverRow();
      const down: ServerRow = { world: n, day: 0, up: false, closed: [] };
      if (!worlds!.up(n)) return down;
      const answer = await worlds!.call(n, "/api/server-info", { method: "GET" }).catch(() => null);
      return answer?.status === 200 ? JSON.parse(answer.text) as ServerRow : down;
    })),
  });
  app.get("/api/servers", async (): Promise<ServerList> => {
    const size = worlds?.numbers.length;
    if (!listed || Date.now() - listed.at > SERVER_LIST_MS || size !== listedSize) {
      listed = { at: Date.now(), list: listServers() };
      listedSize = size;
    }
    return listed.list;
  });
  let listedSize: number | undefined;

  /** Để trang web đếm ngược tới giờ mở máy chủ. */
  app.get("/api/opening", async () => ({ opensAt: world.openedAt, open: world.openedAt <= Date.now(), invite: inviteGate && (await inviteRequired(adminDb)) }));

  // Client ghi số thế giới ngay trên đường dẫn, nên giao được đường nối trước khi bắt tay.
  const toHomeWorld = async (request: FastifyRequest, reply: FastifyReply) => {
    const home = Number((request.query as { w?: string }).w ?? 1);
    if (!worlds || !request.ws || home === 1) return;
    const { socket } = request.raw;
    reply.hijack();
    reply.raw.detachSocket(socket);
    worlds.hand(home, socket, request.raw);
  };
  const ungreeted = new Map<string, number>();
  app.get("/ws", { websocket: true, preValidation: toHomeWorld }, (socket, request) => {
    const waiting = ungreeted.get(request.ip) ?? 0;
    if (waiting >= MAX_UNGREETED_PER_IP) {
      socket.on("error", () => socket.terminate());
      return socket.close(4429, "many");
    }
    ungreeted.set(request.ip, waiting + 1);
    const wire = request.raw.socket;
    let viewer: Viewer | null = null;
    let greeted = false;
    const greet = () => {
      if (greeted) return;
      greeted = true;
      const left = ungreeted.get(request.ip)! - 1;
      if (left) ungreeted.set(request.ip, left);
      else ungreeted.delete(request.ip);
    };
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
      greet();
      clearTimeout(helloTimer);
      clearInterval(refill);
      clearInterval(heartbeat);
      if (viewer) world.detach(viewer);
    });
    socket.on("message", (data) => {
      if (--budget < 0) {
        if (viewer) world.ledger.broken(viewer.playerId);
        return socket.close(4429, "rate");
      }
      const message = parse(data.toString());
      if (!message) {
        if (viewer) world.ledger.broken(viewer.playerId);
        return socket.close(BAD_MESSAGE, "message");
      }
      handle(message).catch((error) => {
        app.log.error(error);
        socket.close(1011, "error");
      });
    });

    const handle = async (message: ClientMessage): Promise<void> => {
      if (message.t === "ping") return send({ t: "pong", c: message.c, now: Date.now() });
      if (message.t === "hello") {
        if (greeted) return;
        greet();
        const playerId = await findSession(db, message.token);
        // Phiên của người bị khóa đã xóa cùng lúc khóa. Hỏi lại trong bộ nhớ để người vừa nối vào đúng lúc đó cũng không lọt.
        if (!playerId || world.moderation.lockText(playerId)) return socket.close(4401, "token");
        if (inviteGate && (await barred(db, [playerId])).length) {
          send({ t: "bye", text: INVITE_GONE });
          return socket.close(4401, "bye");
        }
        if (!world.players.has(playerId)) return socket.close(CHOOSING, "choosing");
        if (socket.readyState !== socket.OPEN) return;
        if ([...world.viewers].filter((v) => v.playerId === playerId).length >= MAX_SOCKETS_PER_PLAYER) return socket.close(4429, "many");
        viewer = {
          playerId, token: message.token, device: message.device ?? "web", send, sendText, isOpen: () => socket.readyState === socket.OPEN,
          expel: (text) => { send({ t: "bye", text }); socket.close(4401, "bye"); },
        };
        world.ledger.seen(playerId, request.ip).catch((error) => app.log.error(error));
        return world.attach(viewer);
      }
      if (!viewer) return socket.close(4401, "hello");
      if (message.t === "view") return world.setView(viewer, message);
      if (message.t === "market") return world.trades.market(viewer);
      if (message.t === "ranks") return world.ranks.show(viewer, message.board, message.faction, message.bracket);
      if (message.t === "browse") return world.alliances.browse(viewer);
      if (message.t === "find") return world.find(viewer, message.level, message.good);

      let error: string | null = null;
      try {
        await run(world, viewer.playerId, message);
      } catch (cause) {
        if (!(cause instanceof CommandError)) app.log.error(cause);
        else world.ledger.refused(viewer.playerId);
        error = cause instanceof CommandError ? cause.message : "Máy chủ chưa lưu được lệnh. Bạn thử lại nhé.";
      }
      if (message.t === "say" || message.t === "feedback") world.sendTo(viewer.playerId, world.sendLimits(viewer.playerId));
      send({ t: "result", id: message.id, error });
    };
  });

  if (existsSync(CLIENT_DIR)) {
    const page = frontPage(readFileSync(join(CLIENT_DIR, "index.html"), "utf8"), phonePlay);
    app.get("/", async (_request, reply) => reply.type("text/html; charset=utf-8").header("cache-control", "no-cache").send(page));
    await app.register(fastifyStatic, {
      root: CLIENT_DIR,
      // Tên tệp trong /app có mã băm, nội dung không bao giờ đổi nên máy người chơi giữ luôn. Tệp khác thì hỏi lại mỗi lần.
      setHeaders: (reply, path) => { if (path.startsWith(BUILT)) reply.header("cache-control", "public, max-age=31536000, immutable"); },
    });
  }

  // Dừng thế giới phụ trước, vì máy chủ web còn chờ cả những đường nối đã giao sang đó.
  app.addHook("preClose", async () => { await worlds?.stop(); });
  app.addHook("onClose", async () => {
    await app.admin.close();
    await world.stop();
    if (adminDb !== db) await adminDb.destroy();
    await db.destroy();
    await lock.release();
  });
  await worlds?.resume();
  return app;
}

function run(world: World, playerId: string, command: Command): Promise<void> {
  switch (command.t) {
    case "march": return world.march(playerId, command.id, command.unitId, command.x, command.y, command);
    case "explore": return world.explore(playerId, command.id, command.unitId);
    case "strike": return world.strike(playerId, command.id, command.outpost);
    case "wharfBuild": return world.ferries.buildWharf(playerId, command.id, command.x, command.y);
    case "ferryBuild": return world.ferries.buildBoat(playerId, command.id);
    case "stop": return world.halt(playerId, command.id, command.unitId);
    case "recall": return world.recall(playerId, command.id, command.unitId);
    case "skip": return world.skip(playerId, command.id, command.unitId);
    case "hurry": return world.hurry(playerId, command.id, command.unitId);
    case "board": return world.board(playerId, command.id, command.unitId, command.fleet);
    case "land": return world.land(playerId, command.id, command.unitId, command.x, command.y);
    case "rename": return world.rename(playerId, command.id, command.nickname, command.previous);
    case "dispatch": return world.dispatch(playerId, command.id, command.troops, command.x, command.y, command);
    case "relocate": return world.relocate(playerId, command.id, command.x, command.y, command.item);
    case "allyCreate": case "allyStarter": case "allyJoin": case "allyAnswer": case "allyLeave": case "allyKick": case "allyRank": case "allyOpen": case "allyProfile":
    case "allyPactOffer": case "allyPactAnswer": case "allyPactLeave":
    case "allyGive": case "allyAid": case "allyHelp": case "allyStudy": case "flagBuild": case "flagRemove":
      return world.alliances.run(playerId, command);
    case "siegeDeclare": case "siegeRaze": case "siegeRelease": case "siegePlea": case "siegeAnswer":
      return world.sieges.run(playerId, command);
    case "tradeOffer": case "tradeAccept": case "tradeDrop": case "tradeEnd":
      return world.trades.run(playerId, command);
    case "bossFace": case "bossRest": case "bossSupply": case "bossGrab": return world.bosses.run(playerId, command);
    case "pass": case "passAllow": return world.passes.run(playerId, command);
    case "aid": case "band": return world.spiral.run(playerId, command);
    case "say": case "groupCreate": case "groupAdd": case "groupRemove": case "block": case "reportLine":
      return world.chat.run(playerId, command);
    case "coupon": return world.coupons.redeem(playerId, command);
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
