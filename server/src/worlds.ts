import { randomBytes } from "node:crypto";
import { fork, type ChildProcess } from "node:child_process";
import { IncomingMessage } from "node:http";
import type { Socket } from "node:net";
import type { FastifyBaseLogger, FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { sql } from "kysely";
import type { z } from "zod";
import { NAME_TAKEN, type AuthResult, type RegisterBody, type StartBody } from "@game/shared";
import { createSession } from "./auth.ts";
import type { Db } from "./db.ts";
import { CommandError, NoSeat } from "./errors.ts";
import { noteEvent } from "./notices.ts";

type Signup = z.infer<typeof RegisterBody>;
/** Đầu thư báo đây là tài khoản chuyển sang, chỉ thế giới phụ mới nghe. Đường chuyển tiếp yêu cầu của người chơi không mang đầu thư này theo. */
export const MOVED = "x-moved-account";
type Start = z.infer<typeof StartBody>;

const BRANCH = new URL("./the-gioi.ts", import.meta.url);
/** Chờ một thế giới đang bật tối đa chừng này rồi báo người chơi thử lại. */
const WAIT_MS = 20_000;
const RESTART_MS = 3_000;
/** Mỗi thế giới là một tiến trình với tới 10 đường nối cơ sở dữ liệu, mà PostgreSQL mặc định chỉ nhận 100. */
const MANUAL_WORLDS = 8;
const STOP_MS = 40_000;

/** Phần cấu hình mà thế giới phụ nhận từ thế giới 1. */
export interface BranchOptions { databaseUrl: string; appOrigins: string[]; pace: number; supportUrl: string | null; trustProxy: string[]; logger: boolean; inviteGate: boolean }
export type ToBranch =
  | { t: "start"; world: number; options: BranchOptions }
  | { t: "socket"; url: string; headers: IncomingMessage["headers"] }
  | { t: "stop" };
export interface BranchReady { t: "ready"; port: number; adminPort: number }

/** Thế giới 1 nằm ở lược đồ mặc định của cơ sở dữ liệu, mỗi thế giới sau có lược đồ riêng nên mọi câu lệnh giữ nguyên. */
export const schemaOf = (world: number) => (world === 1 ? "public" : `the_gioi_${world}`);

/** Địa chỉ cơ sở dữ liệu của một thế giới: vẫn cơ sở dữ liệu đó, chỉ nhìn thấy lược đồ của mình. */
export function worldUrl(databaseUrl: string, world: number): string {
  if (world === 1) return databaseUrl;
  const url = new URL(databaseUrl);
  url.searchParams.set("options", `-c search_path=${schemaOf(world)}`);
  return url.href;
}

/** Mã phiên của thế giới 2 trở đi mang số thế giới ở đầu, ví dụ `2.abc`. */
export const worldOfToken = (token: string) => Number(/^(\d{1,4})\./.exec(token)?.[1] ?? 1);

/** Các thế giới phụ đã từng mở, theo thứ tự. */
export async function branchesIn(db: Db): Promise<number[]> {
  const { rows } = await sql<{ name: string }>`select nspname as name from pg_namespace where nspname ~ '^the_gioi_[0-9]+$'`.execute(db);
  return rows.map((r) => Number(r.name.slice("the_gioi_".length))).sort((a, b) => a - b);
}

/** Một thế giới phụ, chạy trong tiến trình riêng để dùng nhân CPU riêng. Sập thì tự bật lại. */
class Branch {
  readonly world: number;
  /** Lúc bắt đầu ngừng trả lời, null khi đang chạy. */
  downSince: number | null = Date.now();
  private child: ChildProcess | null = null;
  private ready: Promise<BranchReady>;
  private stopping = false;
  private readonly options: BranchOptions;
  private readonly log: FastifyBaseLogger;

  private readonly crashed: () => void;

  constructor(world: number, options: BranchOptions, log: FastifyBaseLogger, crashed: () => void) {
    this.crashed = crashed;
    this.world = world;
    this.options = options;
    this.log = log;
    this.ready = this.launch();
    this.ready.catch(() => {});
  }

  /** Xong khi đã bật được, hoặc báo lỗi ngay khi lần bật này hỏng. */
  get started(): Promise<BranchReady> { return this.ready; }

  private launch(): Promise<BranchReady> {
    const child = fork(BRANCH, { execArgv: [] });
    this.child = child;
    child.send({ t: "start", world: this.world, options: this.options } satisfies ToBranch);
    return new Promise((resolve, reject) => {
      child.once("message", (message: BranchReady) => {
        this.downSince = null;
        this.log.info(`Thế giới ${this.world} đã chạy.`);
        resolve(message);
      });
      child.on("error", (error) => this.log.error(error));
      child.once("exit", (code) => {
        this.child = null;
        this.downSince ??= Date.now();
        reject(new Error(`Thế giới ${this.world} dừng với mã ${code}.`));
        if (this.stopping) return;
        this.log.error(`Thế giới ${this.world} dừng với mã ${code}.`);
        this.crashed();
      });
    });
  }

  /** Từ đây trở đi hễ dừng là bật lại. */
  keepAlive(): void {
    void (async () => {
      while (!this.stopping) {
        const { child } = this;
        if (child) await new Promise((resolve) => child.once("exit", resolve));
        if (this.stopping) return;
        await new Promise((resolve) => setTimeout(resolve, RESTART_MS));
        if (this.stopping) return;
        this.ready = this.launch();
        this.ready.catch(() => {});
      }
    })();
  }

  async place(): Promise<BranchReady> {
    const late = Promise.withResolvers<never>();
    const timer = setTimeout(() => late.reject(new Error("Chờ quá lâu.")), WAIT_MS);
    try {
      return await Promise.race([this.ready, late.promise]);
    } catch {
      throw new CommandError(`Thế giới ${this.world} đang khởi động lại. Bạn thử lại sau ít phút nhé.`);
    } finally {
      clearTimeout(timer);
    }
  }

  /** Giao hẳn đường nối của người chơi cho tiến trình kia, nên thế giới 1 không phải chuyển từng tin. */
  hand(socket: Socket, request: IncomingMessage): void {
    if (!this.child || this.downSince !== null) return void socket.destroy();
    // Còn `server` thì Node theo dõi đường nối đã giao theo từng tiến trình, và lúc tắt sẽ chờ mãi khi tiến trình kia dừng trước.
    Object.assign(socket, { server: null });
    // Giao xong thì bỏ phần còn lại ở đây. Đường nối thật đã thuộc về tiến trình kia nên không bị ngắt.
    this.child.send({ t: "socket", url: request.url ?? "/ws", headers: request.headers } satisfies ToBranch, socket, () => socket.destroy());
  }

  async stop(): Promise<void> {
    this.stopping = true;
    const { child } = this;
    if (!child) return;
    const gone = new Promise((resolve) => child.once("exit", resolve));
    if (child.connected) child.send({ t: "stop" } satisfies ToBranch);
    const timer = setTimeout(() => child.kill("SIGKILL"), STOP_MS);
    await gone;
    clearTimeout(timer);
  }
}

/** Thế giới 1 giữ danh sách này: mở thế giới kế tiếp khi hết chỗ, và đưa mỗi người về đúng thế giới của họ. */
export class Worlds {
  private readonly branches = new Map<number, Branch>();
  private readonly db: Db;
  private readonly options: BranchOptions;
  private readonly most: number;
  private readonly log: FastifyBaseLogger;
  private opening: Promise<void> | null = null;
  private closed = false;
  /** Tên đang đăng ký dở, để hai người không lấy cùng một tên ở hai thế giới. */
  private readonly naming = new Set<string>();

  constructor(db: Db, options: BranchOptions, most: number, log: FastifyBaseLogger) {
    this.db = db;
    this.options = options;
    this.most = most;
    this.log = log;
  }

  private crashed(world: number): void {
    void noteEvent(this.db, "he_thong", 3, `Thế giới ${world} bị sập`, "Máy chủ đang tự bật lại.").catch(() => {});
  }

  /** Bật lại các thế giới đã có. Không chờ, để thế giới 1 mở cửa ngay. */
  async resume(): Promise<void> {
    for (const world of await branchesIn(this.db)) {
      const branch = new Branch(world, this.options, this.log, () => this.crashed(world));
      this.branches.set(world, branch);
      branch.keepAlive();
    }
  }

  get latest(): number { return Math.max(1, ...this.branches.keys()); }
  get numbers(): number[] { return [1, ...this.branches.keys()]; }
  has(world: number): boolean { return world === 1 || this.branches.has(world); }
  up(world: number): boolean { return world === 1 || this.branches.get(world)?.downSince === null; }
  /** Có thế giới nào ngừng lâu hơn chừng này không. */
  down(ms: number): boolean { return [...this.branches.values()].some((b) => b.downSince !== null && Date.now() - b.downSince > ms); }

  /** Người khác không giành được tên này trong lúc đang làm. */
  private async holding<T>(name: string, job: () => Promise<T>): Promise<T> {
    const key = name.toLowerCase();
    if (this.naming.has(key)) throw new CommandError(NAME_TAKEN);
    this.naming.add(key);
    try {
      return await job();
    } finally {
      this.naming.delete(key);
    }
  }

  /** Tài khoản chưa chọn phe luôn nằm ở thế giới 1. */
  signUp(name: string, here: () => Promise<string>): Promise<string> {
    return this.holding(name, async () => {
      if (await this.home(name)) throw new CommandError(NAME_TAKEN);
      return here();
    });
  }

  /** Dựng trại cho tài khoản ở thế giới 1. Thế giới 1 hết chỗ thì tài khoản dọn hẳn sang thế giới mới, giữ nguyên tên và mật khẩu. */
  async start(id: string, body: Start, ip: string, here: () => Promise<string>): Promise<string> {
    const { name, password_hash, recovery_hash, terms_version, terms_accepted_at } = await this.db.selectFrom("accounts").select(["name", "password_hash", "recovery_hash", "terms_version", "terms_accepted_at"]).where("id", "=", id).executeTakeFirstOrThrow();
    const move = async (world: number) => {
      const there = this.db.withSchema(schemaOf(world));
      const named = () => there.selectFrom("accounts").select("id").where((eb) => eb(eb.fn("lower", ["name"]), "=", name.toLowerCase())).executeTakeFirst();
      // Lần trước dựng xong trại mà chưa kịp dọn tài khoản cũ thì chỉ làm nốt phần dọn.
      const done = await named();
      const token = done ? await createSession(there, done.id, `${world}.`) : await this.registerAt(world, { ...body, name, password: randomBytes(24).toString("hex") }, ip, true);
      await this.db.transaction().execute(async (tx) => {
        await tx.withSchema(schemaOf(world)).updateTable("accounts").set({ password_hash, recovery_hash, terms_version, terms_accepted_at })
          .where((eb) => eb(eb.fn("lower", ["name"]), "=", name.toLowerCase())).execute();
        await tx.deleteFrom("accounts").where("id", "=", id).execute();
      });
      return token;
    };
    const chosen = body.world;
    if (chosen !== undefined && !this.has(chosen)) throw new CommandError("Thế giới này không còn nữa. Hãy chọn thế giới khác.");
    return this.holding(name, async () => {
      // Lần trước dời dở sang một thế giới thì làm nốt ở đó, kẻo một tên có trại ở hai nơi.
      const half = await this.branchOf(name);
      if (half) return move(half);
      // Chọn thế giới mới nhất cũng như không chọn: nó vừa đầy thì mở tiếp thế giới sau.
      if (chosen === undefined || chosen === this.latest) return this.settle(here, move);
      return chosen === 1 ? here() : move(chosen);
    });
  }

  /** Thế giới phụ đã có tài khoản tên này, null khi chưa. */
  private async branchOf(name: string): Promise<number | null> {
    for (const world of this.branches.keys()) {
      const found = await this.db.withSchema(schemaOf(world)).selectFrom("accounts").select("id").where((eb) => eb(eb.fn("lower", ["name"]), "=", name.toLowerCase())).executeTakeFirst();
      if (found) return world;
    }
    return null;
  }

  /** Quản trị viên mở thêm thế giới, không chờ thế giới cũ đầy. Trả về số của thế giới mới. */
  async openNew(): Promise<number> {
    if (this.opening) throw new CommandError("Đang mở một thế giới rồi. Đợi một chút rồi tải lại trang.");
    const limit = Math.max(this.most, MANUAL_WORLDS);
    if (this.latest >= limit) throw new CommandError(`Máy chủ này chỉ chạy được tối đa ${limit} thế giới.`);
    await this.openNext();
    return this.latest;
  }

  /** Đăng ký vào thế giới mới nhất. Phe họ chọn vừa hết chỗ ở đó thì mở thế giới kế tiếp rồi đăng ký vào đó. */
  async register(body: Signup, ip: string, here: () => Promise<string>): Promise<string> {
    return this.holding(body.name, async () => {
      if (await this.home(body.name)) throw new CommandError(NAME_TAKEN);
      return this.settle(here, (world) => this.registerAt(world, body, ip));
    });
  }

  private async settle(here: () => Promise<string>, there: (world: number) => Promise<string>): Promise<string> {
    for (;;) {
      const world = this.latest;
      try {
        return world === 1 ? await here() : await there(world);
      } catch (error) {
        if (!(error instanceof NoSeat)) throw error;
        // Mở hết mức rồi thì để nguyên lời của thế giới đó: mời sang phe khác, hoặc báo đã đủ người.
        if (world >= this.most) throw error;
        if (world === this.latest) await this.openNext();
      }
    }
  }

  private async registerAt(world: number, { proof: _, ...body }: Signup | Omit<Signup, "terms" | "privacy">, ip: string, moved = false): Promise<string> {
    const { status, text } = await this.call(world, "/api/register", { method: "POST", ip, body, moved });
    const answer = JSON.parse(text) as AuthResult & { error: string; full?: boolean };
    if (status === 200) return answer.token;
    throw answer.full ? new NoSeat(answer.error) : new CommandError(answer.error);
  }

  private openNext(): Promise<void> {
    return this.opening ??= this.open(this.latest + 1).finally(() => { this.opening = null; });
  }

  private async open(world: number): Promise<void> {
    if (this.closed) throw new CommandError("Máy chủ đang tắt. Bạn thử lại sau ít phút nhé.");
    this.log.info(`Thế giới ${world - 1} đã đầy, mở thế giới ${world}.`);
    const branch = new Branch(world, this.options, this.log, () => this.crashed(world));
    try {
      await branch.started;
    } catch (error) {
      this.log.error(error);
      throw new CommandError("Thế giới cũ vừa đầy mà chưa mở được thế giới mới. Bạn thử lại sau ít phút nhé.");
    }
    if (this.closed) return branch.stop();
    this.branches.set(world, branch);
    branch.keepAlive();
  }

  /** Thế giới có tài khoản tên này, null khi chưa ai dùng. */
  async home(name: string): Promise<number | null> {
    for (const world of this.numbers) {
      const found = await this.db.withSchema(schemaOf(world)).selectFrom("accounts").select("id").where((eb) => eb(eb.fn("lower", ["name"]), "=", name.toLowerCase())).executeTakeFirst();
      if (found) return world;
    }
    return null;
  }

  async call(world: number, path: string, { method, ip, body, token, admin = false, moved = false }: { method: string; ip?: string; body?: unknown; token?: string; admin?: boolean; moved?: boolean }): Promise<{ status: number; text: string }> {
    const branch = this.branches.get(world);
    if (!branch) throw new CommandError("Không tìm thấy thế giới này.");
    const { port, adminPort } = await branch.place();
    const response = await fetch(`http://127.0.0.1:${admin ? adminPort : port}${path}`, {
      method, signal: AbortSignal.timeout(WAIT_MS),
      headers: { ...(moved && { [MOVED]: "1" }), ...(ip && { "x-forwarded-for": ip }), ...(token && { authorization: `Bearer ${token}` }), ...(body != null && { "content-type": "application/json" }) },
      ...(body != null && { body: JSON.stringify(body) }),
    }).catch((error: unknown) => {
      this.log.error(error);
      throw new CommandError(`Thế giới ${world} chưa trả lời. Bạn thử lại sau ít phút nhé.`);
    });
    return { status: response.status, text: await response.text() };
  }

  /** Chuyển nguyên một yêu cầu sang thế giới khác và trả lại đúng câu trả lời của nó. */
  async forward(world: number, request: FastifyRequest, reply: FastifyReply, admin = false): Promise<FastifyReply> {
    const token = request.headers.authorization?.replace(/^Bearer /, "");
    const { status, text } = await this.call(world, request.url, { method: request.method, ip: request.ip, body: request.body, admin, ...(token && { token }) });
    return text ? reply.code(status).type("application/json; charset=utf-8").send(text) : reply.code(status).send();
  }

  hand(world: number, socket: Socket, request: IncomingMessage): void {
    const branch = this.branches.get(world);
    if (branch) branch.hand(socket, request);
    else socket.destroy();
  }

  async stop(): Promise<void> {
    this.closed = true;
    await this.opening?.catch(() => {});
    await Promise.all([...this.branches.values()].map((b) => b.stop()));
  }
}

/** Ở thế giới phụ: nhận đường nối thế giới 1 giao sang rồi bắt tay WebSocket như thể người chơi nối thẳng vào đây. */
export function acceptSocket(app: FastifyInstance, socket: Socket, { url, headers }: Extract<ToBranch, { t: "socket" }>): void {
  const request = new IncomingMessage(socket);
  Object.assign(request, { method: "GET", url, headers, httpVersion: "1.1", httpVersionMajor: 1, httpVersionMinor: 1 });
  app.server.emit("upgrade", request, socket, Buffer.alloc(0));
}
