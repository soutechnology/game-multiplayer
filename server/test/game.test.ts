import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import pg from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import WebSocket from "ws";
import { ExploredMap, marchAt, type OwnUnit, type ServerMessage } from "@game/shared";
import { createApp } from "../src/app.ts";
import { migrate } from "../src/migrate.ts";

const databaseUrl = process.env.TEST_DATABASE_URL ?? "postgres://game:game@localhost:5432/game_test";
const sql = new pg.Client({ connectionString: databaseUrl });

let app: FastifyInstance;
let port = 0;
const open: Device[] = [];

async function boot(): Promise<void> {
  app = await createApp({ databaseUrl });
  await app.listen({ port: 0 });
  port = (app.server.address() as { port: number }).port;
}

type Of<T extends ServerMessage["t"]> = Extract<ServerMessage, { t: T }>;

/** Một thiết bị thật nói chuyện với máy chủ qua WebSocket. */
class Device {
  readonly log: ServerMessage[] = [];
  readonly units = new Map<string, OwnUnit>();
  closeCode = 0;
  private readonly waiting = new Set<() => void>();
  readonly socket: WebSocket;

  constructor() {
    this.socket = new WebSocket(`ws://localhost:${port}/ws`);
    open.push(this);
    this.socket.on("close", (code) => { this.closeCode = code; this.waiting.forEach((f) => f()); });
    this.socket.on("message", (data) => {
      const message = JSON.parse(data.toString()) as ServerMessage;
      this.log.push(message);
      if (message.t === "welcome") for (const unit of message.units) this.units.set(unit.id, unit);
      if (message.t === "unit") this.units.set(message.unit.id, message.unit);
      this.waiting.forEach((f) => f());
    });
  }

  static async join(token: string): Promise<Device> {
    const device = new Device();
    await new Promise((resolve) => device.socket.once("open", resolve));
    device.send({ t: "hello", token });
    await device.until(() => device.all("welcome").length > 0);
    return device;
  }

  send(message: unknown): void { this.socket.send(JSON.stringify(message)); }
  all<T extends ServerMessage["t"]>(t: T): Of<T>[] { return this.log.filter((m): m is Of<T> => m.t === t); }
  unit(kind: OwnUnit["kind"]): OwnUnit { return [...this.units.values()].find((u) => u.kind === kind)!; }

  until(done: () => boolean, ms = 8_000): Promise<void> {
    return new Promise((resolve, reject) => {
      const check = () => { if (done()) { clearTimeout(timer); this.waiting.delete(check); resolve(); } };
      const timer = setTimeout(() => { this.waiting.delete(check); reject(new Error("Chờ quá lâu")); }, ms);
      this.waiting.add(check);
      check();
    });
  }

  async command(message: { t: string; unitId: string; x?: number; y?: number; id?: string }): Promise<string | null> {
    const id = message.id ?? randomUUID();
    const before = this.all("result").length;
    this.send({ ...message, id });
    await this.until(() => this.all("result").slice(before).some((r) => r.id === id));
    return this.all("result").slice(before).find((r) => r.id === id)!.error;
  }
}

async function post(path: string, payload: object) {
  return app.inject({ method: "POST", url: path, payload, remoteAddress: `10.0.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}` });
}
async function register(name: string, faction = "hai_dang"): Promise<string> {
  const response = await post("/api/register", { name, password: "mat-khau-dai", faction });
  expect(response.statusCode, response.body).toBe(200);
  return response.json().token;
}

beforeAll(async () => {
  if (!/_test(\?|$)/.test(databaseUrl)) throw new Error("Chỉ chạy kiểm thử trên cơ sở dữ liệu có tên kết thúc bằng _test.");
  await migrate(databaseUrl);
  await sql.connect();
});
beforeEach(async () => {
  for (const device of open.splice(0)) device.socket.terminate();
  await app?.close();
  await sql.query("truncate accounts, lands cascade");
  await boot();
});
afterAll(async () => {
  for (const device of open) device.socket.terminate();
  await app?.close();
  await sql.end();
});

describe("tài khoản", () => {
  it("đăng nhập được, không phân biệt hoa thường, sai mật khẩu thì từ chối", async () => {
    await register("Mộc Khê");
    expect((await post("/api/login", { name: "mộc khê", password: "mat-khau-dai" })).statusCode).toBe(200);
    expect((await post("/api/login", { name: "Mộc Khê", password: "sai-mat-khau" })).statusCode).toBe(401);
    expect((await post("/api/login", { name: "Không Có", password: "mat-khau-dai" })).statusCode).toBe(401);
    expect((await post("/api/register", { name: "MỘC KHÊ", password: "mat-khau-dai", faction: "sa_lu" })).statusCode).toBe(409);
  });

  it("chặn token giả, tin sai dạng và trang lạ", async () => {
    const fake = new Device();
    await new Promise((resolve) => fake.socket.once("open", resolve));
    fake.send({ t: "hello", token: "gia-mao" });
    await fake.until(() => fake.closeCode === 4401);

    const device = await Device.join(await register("Người Thử"));
    device.send({ t: "march", unitId: "khong-phai-uuid" });
    await device.until(() => device.closeCode === 4400);

    const foreign = await app.inject({ method: "POST", url: "/api/login", headers: { origin: "https://trang-la.example" }, payload: {} });
    expect(foreign.statusCode).toBe(403);
  });
});

describe("đồng bộ web và điện thoại", () => {
  it("hai thiết bị cùng tài khoản thấy cùng một chuyến đi", async () => {
    const token = await register("Hải Triều");
    const web = await Device.join(token);
    const phone = await Device.join(token);
    await web.until(() => web.all("devices").at(-1)?.count === 2);

    const scout = web.unit("scout");
    expect(await web.command({ t: "march", unitId: scout.id, x: Math.floor(scout.x) + 20, y: Math.floor(scout.y) })).toBeNull();
    await phone.until(() => phone.unit("scout").march !== null);
    expect(phone.unit("scout")).toEqual(web.unit("scout"));

    // Điện thoại đổi lệnh giữa chừng, web thấy theo.
    expect(await phone.command({ t: "stop", unitId: scout.id })).toBeNull();
    await web.until(() => web.unit("scout").march === null);
    expect(web.unit("scout")).toEqual(phone.unit("scout"));
    expect(web.unit("scout").x).toBeLessThan(scout.x + 20);
  });

  it("gửi trùng lệnh chỉ tính một lần", async () => {
    const device = await Device.join(await register("Mạng Yếu"));
    const scout = device.unit("scout");
    const id = randomUUID();
    const order = { t: "march", id, unitId: scout.id, x: Math.floor(scout.x) + 15, y: Math.floor(scout.y) };
    expect(await device.command(order)).toBeNull();
    const first = device.unit("scout").march;
    expect(await device.command(order)).toBeNull();
    expect(device.unit("scout").march).toEqual(first);
    expect(device.all("unit")).toHaveLength(1);
  });

  it("hai lệnh cùng lúc từ hai máy: cả hai máy kết thúc ở cùng trạng thái", async () => {
    const token = await register("Hai Tay");
    const [web, phone] = [await Device.join(token), await Device.join(token)];
    const { id: unitId, x, y } = web.unit("scout");
    await Promise.all([
      web.command({ t: "march", unitId, x: Math.floor(x) + 20, y: Math.floor(y) }),
      phone.command({ t: "march", unitId, x: Math.floor(x) - 20, y: Math.floor(y) }),
    ]);
    await web.until(() => web.all("unit").length === 2);
    await phone.until(() => phone.all("unit").length === 2);
    expect(phone.unit("scout")).toEqual(web.unit("scout"));
  });

  it("không điều khiển được quân của người khác", async () => {
    const a = await Device.join(await register("Người A"));
    const b = await Device.join(await register("Người B"));
    const scout = a.unit("scout");
    expect(await b.command({ t: "march", unitId: scout.id, x: 0, y: 0 })).toMatch(/Không tìm thấy/);
  });
});

describe("tắt máy chủ giữa chừng", () => {
  it("bật lại thì chuyến đi tiếp tục và phần đã khám phá còn nguyên", async () => {
    const token = await register("Bền Bỉ");
    const before = await Device.join(token);
    const scout = before.unit("scout");
    await before.command({ t: "march", unitId: scout.id, x: Math.floor(scout.x) + 6, y: Math.floor(scout.y) });
    const march = before.unit("scout").march!;
    before.socket.terminate();
    await app.close();

    await new Promise((resolve) => setTimeout(resolve, Math.max(0, march.arriveAt - Date.now() + 200)));
    await boot();
    const after = await Device.join(token);
    await after.until(() => after.unit("scout").march === null);
    expect(after.unit("scout").x).toBeCloseTo(march.path.at(-1)![0]);

    const stored = new ExploredMap();
    for (const row of (await sql.query("select bx, by, bits from explored")).rows) stored.load({ ...row, bits: new Uint8Array(row.bits) });
    for (let t = march.departAt; t <= march.arriveAt; t += 200) {
      const { x, y } = marchAt(march, t);
      expect(stored.hasTile(Math.floor(x), Math.floor(y))).toBe(true);
    }
  });

  it("không cho hai máy chủ chạy chung một thế giới", async () => {
    await expect(createApp({ databaseUrl })).rejects.toThrow(/máy chủ khác/);
  });
});

describe("mây xám", () => {
  const wholeMap = { t: "view", x0: -30, y0: -30, x1: 30, y1: 30 };

  it("chỉ gửi địa hình đã khám phá, và gửi thêm khi trinh sát đi", async () => {
    const device = await Device.join(await register("Tò Mò"));
    device.send(wholeMap);
    await device.until(() => device.all("cells").length > 0);
    const { camp } = device.all("welcome")[0]!.player;
    const cells = () => device.all("cells").flatMap((m) => m.cells);
    const near = cells();
    expect(near.length).toBeGreaterThan(20);
    for (const [cx, cy] of near) {
      expect(Math.hypot(cx * 10 + 5 - camp.x, cy * 10 + 5 - camp.y)).toBeLessThan(30 + 15);
    }
    const scout = device.unit("scout");
    await device.command({ t: "march", unitId: scout.id, x: Math.floor(scout.x), y: Math.floor(scout.y) + 40 });
    await device.until(() => cells().length > near.length);
    const keys = cells().map(([cx, cy]) => `${cx},${cy}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("đội quân không đi vào mây, trinh sát thì được", async () => {
    const device = await Device.join(await register("Thận Trọng"));
    const { camp } = device.all("welcome")[0]!.player;
    const target = { x: camp.x, y: camp.y + 100 };
    expect(await device.command({ t: "march", unitId: device.unit("army").id, ...target })).toMatch(/mây che/);
    expect(await device.command({ t: "march", unitId: device.unit("scout").id, ...target })).toBeNull();
  });

  it("chỉ thấy người khác khi ở trong tầm nhìn, và không nhận được điểm đến của họ", async () => {
    const watcher = await Device.join(await register("Người Gác"));
    const { camp } = watcher.all("welcome")[0]!.player;
    const walkerToken = await register("Khách Lạ", "sa_lu");
    let walker = await Device.join(walkerToken);
    const scoutId = walker.unit("scout").id;
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(watcher.all("others")).toEqual([]);

    // Đặt trinh sát lạ ngay ngoài tầm nhìn của trại, rồi cho đi ngang qua.
    walker.socket.terminate();
    watcher.socket.terminate();
    await app.close();
    await sql.query("update units set x = $1, y = $2 where id = $3", [camp.x + 32.5, camp.y + 0.5, scoutId]);
    await boot();
    walker = await Device.join(walkerToken);
    const login = await post("/api/login", { name: "Người Gác", password: "mat-khau-dai" });
    const guard = await Device.join(login.json().token);
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(guard.all("others")).toEqual([]);

    await walker.command({ t: "march", unitId: scoutId, x: camp.x - 60, y: camp.y });
    await guard.until(() => guard.all("others").some((m) => m.show.some((e) => e.id === scoutId)));
    const seen = guard.all("others").flatMap((m) => m.show).find((e) => e.id === scoutId)!;
    expect(seen).toMatchObject({ name: "Khách Lạ", kind: "scout" });
    expect(seen.until - seen.at).toBeLessThanOrEqual(3_000);
    expect(JSON.stringify(guard.log)).not.toContain(String(camp.x - 59.5));
    expect(Object.keys(seen)).not.toContain("march");

    await walker.command({ t: "march", unitId: scoutId, x: camp.x + 60, y: camp.y });
    await guard.until(() => guard.all("others").some((m) => m.hide.includes(scoutId)));
  });
});
