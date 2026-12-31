import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import pg from "pg";
import { afterAll, beforeAll, beforeEach, expect } from "vitest";
import WebSocket from "ws";
import { FOG_CELL, isPassable, isWarLand, type CampState, type Command, type OwnUnit, type ServerMessage, type Site } from "@game/shared";
import { issueAdmin } from "../src/adminAuth.ts";
import { createApp, type AppOptions } from "../src/app.ts";
import { connect } from "../src/db.ts";
import { migrate } from "../src/migrate.ts";
import { Sites } from "../src/sites.ts";
import { Terrain } from "../src/terrain.ts";
import { codeAt, stepAt } from "../src/totp.ts";
import { worldOfToken } from "../src/worlds.ts";

const givenUrl = process.env.TEST_DATABASE_URL ?? "postgres://game:game@localhost:5432/game_test";
/** Mỗi luồng kiểm thử có cơ sở dữ liệu riêng (game_1_test, game_2_test...), nên các tệp chạy cùng lúc không đụng nhau. */
export const databaseUrl = givenUrl.replace(/_test(?=\?|$)/, `_${process.env.VITEST_POOL_ID ?? 1}_test`);
export const sql = new pg.Client({ connectionString: databaseUrl });

export let app: FastifyInstance;
let port = 0;
export const open: Device[] = [];

export async function boot(pace = 1, more: Partial<AppOptions> = {}): Promise<void> {
  app = await createApp({ databaseUrl, pace, signupGuard: false, inviteGate: false, ...more });
  await app.listen({ port: 0 });
  port = (app.server.address() as { port: number }).port;
}

type Of<T extends ServerMessage["t"]> = Extract<ServerMessage, { t: T }>;

/** Một thiết bị thật nói chuyện với máy chủ qua WebSocket. */
export class Device {
  readonly log: ServerMessage[] = [];
  readonly units = new Map<string, OwnUnit>();
  readonly sites = new Map<string, Site>();
  readonly cells = new Map<string, Buffer>();
  camp!: CampState;
  closeCode = 0;
  private readonly waiting = new Set<() => void>();
  readonly socket: WebSocket;

  constructor(world = 1) {
    this.socket = new WebSocket(`ws://localhost:${port}/ws${world > 1 ? `?w=${world}` : ""}`);
    open.push(this);
    this.socket.on("close", (code) => { this.closeCode = code; this.waiting.forEach((f) => f()); });
    this.socket.on("message", (data) => {
      const message = JSON.parse(data.toString()) as ServerMessage;
      this.log.push(message);
      if (message.t === "welcome") for (const unit of message.units) this.units.set(unit.id, unit);
      if (message.t === "welcome" || message.t === "camp") this.camp = message.camp;
      if (message.t === "unitGone") this.units.delete(message.id);
      if (message.t === "cells") for (const [cx, cy, data] of message.cells) this.cells.set(`${cx},${cy}`, Buffer.from(data, "base64"));
      if (message.t === "sites") {
        for (const id of message.hide) this.sites.delete(id);
        for (const site of message.show) this.sites.set(site.id, site);
      }
      if (message.t === "unit") this.units.set(message.unit.id, message.unit);
      this.waiting.forEach((f) => f());
    });
  }

  static async join(token: string, device: "web" | "mobile" = "web"): Promise<Device> {
    const joined = new Device(worldOfToken(token));
    await new Promise((resolve) => joined.socket.once("open", resolve));
    joined.send({ t: "hello", token, device });
    await joined.until(() => joined.all("welcome").length > 0);
    return joined;
  }

  send(message: unknown): void { this.socket.send(JSON.stringify(message)); }
  all<T extends ServerMessage["t"]>(t: T): Of<T>[] { return this.log.filter((m): m is Of<T> => m.t === t); }
  unit(kind: OwnUnit["kind"]): OwnUnit { return [...this.units.values()].find((u) => u.kind === kind)!; }

  /** Ô này đã khám phá và đi bộ qua được. */
  canWalk = (x: number, y: number): boolean => {
    const [cx, cy] = [Math.floor(x / FOG_CELL), Math.floor(y / FOG_CELL)];
    const tile = this.cells.get(`${cx},${cy}`)?.[(y - cy * FOG_CELL) * FOG_CELL + (x - cx * FOG_CELL)];
    return tile !== undefined && isPassable(tile);
  };

  until(done: () => boolean, ms = 15_000): Promise<void> {
    return new Promise((resolve, reject) => {
      const check = () => { if (done()) { clearTimeout(timer); this.waiting.delete(check); resolve(); } };
      const timer = setTimeout(() => { this.waiting.delete(check); reject(new Error("Chờ quá lâu")); }, ms);
      this.waiting.add(check);
      check();
    });
  }

  async command(message: { t: Command["t"]; id?: string; [field: string]: unknown }): Promise<string | null> {
    const id = message.id ?? randomUUID();
    const before = this.all("result").length;
    this.send({ ...message, id });
    await this.until(() => this.all("result").slice(before).some((r) => r.id === id));
    return this.all("result").slice(before).find((r) => r.id === id)!.error;
  }
}

/** Tắt máy chủ, chạy `edit` rồi bật lại. Sổ của cải giữ nguyên. */
export async function restart(edit: () => Promise<unknown>, pace = 1): Promise<void> {
  for (const device of open.splice(0)) device.socket.terminate();
  await app.close();
  await edit();
  await boot(pace);
}
/** Tắt máy chủ, sửa thẳng cơ sở dữ liệu rồi bật lại. Của cải bị sửa ngoài sổ, nên sổ bắt đầu lại từ đây. */
export const reboot = (edit: () => Promise<unknown>, pace = 1) => restart(async () => { await edit(); await sql.query("truncate ledger"); }, pace);

export async function post(path: string, payload: object) {
  return app.inject({ method: "POST", url: path, payload, remoteAddress: `10.0.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}` });
}
export async function register(name: string, faction = "hai_dang"): Promise<string> {
  const response = await post("/api/register", { terms: "vn-1", privacy: true, name, password: "mat-khau-dai", faction });
  expect(response.statusCode, response.body).toBe(200);
  return response.json().token;
}

export const secretOf = async (name: string): Promise<Buffer> => (await sql.query("select totp_secret from admins where name = $1", [name])).rows[0].totp_secret;
/** Tạo một quản trị viên mới. */
export async function newAdmin(name = "chu-game"): Promise<{ name: string; password: string; secret: Buffer }> {
  const db = connect(databaseUrl);
  const { password } = await issueAdmin(db, name);
  await db.destroy();
  return { name, password, secret: await secretOf(name) };
}

/** Một lần đổi cấu hình gửi từ trang quản trị. */
export const change = (key: string, value: unknown, base = 0) => ({ key, base, value, note: "" });
/** Đăng nhập trang quản trị, trả về hàm gửi thay đổi cấu hình. */
export async function admin(): Promise<(payload: object) => Promise<number>> {
  const { name, password, secret } = await newAdmin();
  const { token } = (await app.admin.inject({ method: "POST", url: "/login", payload: { name, password, code: codeAt(secret, stepAt(Date.now())) } })).json();
  return async (payload) => (await app.admin.inject({ method: "POST", url: "/settings", payload, headers: { authorization: `Bearer ${token}` } })).statusCode;
}

/** Bậc Trại 18 và đủ tài nguyên để thử mọi thứ. */
const RICH = "update accounts set nickname = 'Tộc ' || name; update camps set food = 5000000, wood = 5000000, stone = 5000000, flint = 100000, buildings = jsonb_set(buildings, '{trai_bo,level}', '3'), craft = jsonb_set(craft, '{ranks,quay_quan}', '18')";

/** Quân đi nhanh gấp sáu, để bài thử không phải ngồi đợi đường xa. */
const FAST_MARCH = `insert into server_settings (key, value) values ('tai_nguyen', '{"san_xuat": {"luong": 1, "go": 1, "da": 1, "quang": 1}, "khai_thac": 1, "thuong": 1, "khoi_dau": 1, "di_duong": 6}') on conflict (key) do update set value = excluded.value`;

/** Tạo người chơi giàu có, Bậc Trại 18, rồi bật lại máy chủ ở tốc độ mong muốn. */
export async function crowd(pace: number, ...people: [name: string, faction: string][]): Promise<Device[]> {
  const tokens: string[] = [];
  for (const [name, faction] of people) tokens.push(await register(name, faction));
  await reboot(async () => { await sql.query(RICH); await sql.query(FAST_MARCH); }, pace);
  return Promise.all(tokens.map((t) => Device.join(t)));
}

/** Đặt sẵn một đạo quân đang đứng giữ chỗ. */
export async function putArmy(owner: string, x: number, y: number, count: number, extra: object = {}): Promise<string> {
  const id = randomUUID();
  const army = { troops: { "sao_vot:1": count }, wounded: {}, task: { kind: "hold" }, load: null, food: 1e5, fedAt: Date.now(), ...extra };
  await sql.query("insert into units (id, player_id, kind, x, y, march, army) values ($1, $2, 'army', $3, $4, null, $5)", [id, owner, x + 0.5, y + 0.5, JSON.stringify(army)]);
  await sql.query("update camps set away = away + $2 where player_id = $1", [owner, count]);
  return id;
}

/** Mở hết mây cho mọi người, vì các bài đánh nhau không thử phần dò đường. */
export const clearFog = () => sql.query(`insert into explored select p.id, bx, by, decode(repeat('ff', 128), 'hex')
  from players p, generate_series(-4, 3) bx, generate_series(-4, 3) by on conflict (player_id, bx, by) do update set bits = excluded.bits`);

export async function login(name: string): Promise<Device> {
  const response = await app.inject({ method: "POST", url: "/api/login", payload: { name, password: "mat-khau-dai" }, remoteAddress: `10.1.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}` });
  return Device.join(response.json().token);
}

export async function terrainNow(): Promise<{ terrain: Terrain; seed: number; radius: number }> {
  const { rows } = await sql.query("select * from lands order by id");
  const terrain = new Terrain(rows.map((l) => ({ id: l.id, seed: l.seed, innerRadius: l.inner_radius, outerRadius: l.outer_radius })));
  return { terrain, seed: rows[0].seed, radius: rows[0].outer_radius };
}

/** Lúc mới vào chỉ thấy quanh trại và quanh các Bến Thuyền của phe mình. Trả về khoảng cách vượt ra ngoài hai vùng đó, tính bằng ô. */
export function beyondStart(terrain: Terrain, camp: { x: number; y: number }, faction: string): (x: number, y: number) => number {
  const known = [{ ...camp, radius: 75 }, ...terrain.docks.filter((d) => d.faction === faction).map((d) => ({ x: d.berth[0], y: d.berth[1], radius: 29 }))];
  return (x, y) => Math.min(...known.map((k) => Math.hypot(x - k.x, y - k.y) - k.radius));
}

/** Một bãi trống rộng ở vùng giữa, đủ chỗ cho cờ, trại và vài đạo quân, không sát mỏ lớn nào. */
export async function openGround(): Promise<{ x: number; y: number }> {
  const { terrain, seed, radius } = await terrainNow();
  const sites = new Sites(terrain, seed, radius, 1);
  // Chỉ tìm trong biên viễn. Bản đồ mỗi lần một hạt giống, có hạt giống mà vài hàng đầu không còn chỗ trống,
  // nên hết lượt dò thưa thì dò dày mọi hàng trong cùng khoảng đó.
  const coarse = [20, 50, -50, 80, -80, 110, -110, 140, -140].flatMap((y) => Array.from({ length: 12 }, (_, i) => ({ x: 380 - i * 7, y })));
  const fine = Array.from({ length: 281 }, (_, j) => j - 140).flatMap((y) => Array.from({ length: 80 }, (_, i) => ({ x: 380 - i, y })));
  for (const { x, y } of [...coarse, ...fine]) {
    let free = isWarLand(x, y) && sites.near(x, y, 5).length === 0;
    for (let dy = -7; dy <= 7 && free; dy++) for (let dx = -7; dx <= 9 && free; dx++) free = terrain.onMainland(x + dx, y + dy);
    if (free) return { x, y };
  }
  throw new Error("Không có bãi trống");
}

async function createDatabase(): Promise<void> {
  const client = new pg.Client({ connectionString: givenUrl });
  await client.connect();
  const name = new URL(databaseUrl).pathname.slice(1);
  const { rowCount } = await client.query("select from pg_database where datname = $1", [name]);
  if (!rowCount) await client.query(`create database ${client.escapeIdentifier(name)}`);
  await client.end();
}

beforeAll(async () => {
  if (!/_test(\?|$)/.test(givenUrl)) throw new Error("Chỉ chạy kiểm thử trên cơ sở dữ liệu có tên kết thúc bằng _test.");
  await createDatabase();
  await migrate(databaseUrl);
  await sql.connect();
});
/** Bài nào cố ý làm sai sổ thì đặt true. */
export const crooked = { yes: false };
/** Sau mỗi bài, sổ của cải phải khớp và không có việc nào làm tăng thứ nó không được làm tăng. */
async function checkBooks(): Promise<void> {
  const { rows } = await sql.query("select kind, facts from suspicions where level = 3");
  if (rows.length && !crooked.yes) throw new Error(`Sổ của cải ở bài vừa xong có chuyện: ${JSON.stringify(rows)}`);
  crooked.yes = false;
}

beforeEach(async () => {
  for (const device of open.splice(0)) device.socket.terminate();
  if (app) {
    await app.close();
    await checkBooks();
  }
  await sql.query("truncate accounts, lands, sites, alliances, tunings, disasters, server_settings, setting_changes, mines, ruins, regions, wanderers, bosses, battle_log, battle_ends, boss_log, economy_days, wealth_days, server_loads, admin_events, passes, season_boards cascade");
  // Phần lớn bài thử cần vùng giữa mở sẵn, không qua cửa ải. Bài về ải tự xóa hai dòng này.
  await sql.query(`insert into server_settings (key, value, updated_at) values ('ngay_mo_vung', '{"bien_vien":1,"day_can":1,"ron_nuoc":1}', now()), ('cua_ai', '{"bat":false,"nguoi":3,"khung_gio":false,"phut":{"bien_vien":12,"day_can":24,"ron_nuoc":40}}', now())`);
  await boot();
});
afterAll(async () => {
  for (const device of open) device.socket.terminate();
  await app?.close();
  await checkBooks();
  await sql.end();
});

