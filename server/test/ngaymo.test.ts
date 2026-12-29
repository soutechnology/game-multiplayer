import { afterEach, beforeEach, expect, it } from "vitest";
import WebSocket from "ws";
import { SEASON_ONE } from "@game/shared";
import { connect } from "../src/db.ts";
import { createApp } from "../src/app.ts";
import { KEPT, WIPED, countPlayers, openServer, readVietnamTime, vietnamTime } from "../src/opening.ts";
import { app, boot, databaseUrl, newAdmin, reboot, register, sql } from "./device.ts";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Tắt game, làm việc với cơ sở dữ liệu rồi bật lại, giống lúc vận hành thật. */
async function whileOff<T>(work: (db: ReturnType<typeof connect>) => Promise<T>): Promise<T> {
  await app.close();
  const db = connect(databaseUrl);
  try { return await work(db); } finally { await db.destroy(); await boot(); }
}
const signUp = (name: string) => app.inject({ method: "POST", url: "/api/register", payload: { terms: "vn-1", privacy: true, name, password: "mat-khau-dai", faction: "hai_dang" } });

// Ở đây thử đúng lịch mùa, nên bỏ hai dòng cấu hình mà device.ts đặt sẵn cho các bài khác.
beforeEach(() => reboot(() => sql.query("delete from server_settings")));
// Các tệp khác chạy trên máy chủ đã mở, không có cấu hình riêng.
afterEach(async () => {
  await reboot(async () => {
    await sql.query("delete from server_settings");
    await sql.query("update lands set opened_at = now()");
  });
});

it("đọc và viết giờ Việt Nam", () => {
  const at = Date.UTC(2027, 0, 10, 12);
  expect(readVietnamTime("2027-01-10 19:00")).toBe(at);
  expect(vietnamTime(at)).toBe("19:00 ngày 10/01/2027");
  for (const bad of ["", "10/01/2027", "2027-02-30 19:00", "2027-01-10 25:00", "2027-01-10"]) expect(readVietnamTime(bad), bad).toBeNull();
});

it("mọi bảng đều được xếp vào nhóm giữ hoặc nhóm xóa", async () => {
  const { rows } = await sql.query("select tablename from pg_tables where schemaname = 'public'");
  expect([...KEPT, ...WIPED].sort()).toEqual(rows.map((r) => r.tablename as string).sort());
});

it("trước giờ mở không ai vào được, và lịch mùa 1 tính từ giờ mở", async () => {
  const opensAt = Date.now() + 2 * DAY;
  const lines = await whileOff((db) => openServer(db, opensAt));
  expect(lines.map((l) => Math.round((l.at - opensAt) / DAY) + 1)).toEqual([1, 8, 11, 21, 31]);

  expect((await app.inject("/api/opening")).json()).toEqual({ opensAt, open: false, invite: false });
  const early = await signUp("DenSom");
  expect(early.statusCode).toBe(409);
  expect(early.json().error).toContain(vietnamTime(opensAt));
  // Tắt bật lại trong lúc chờ mở vẫn chạy.
  await reboot(async () => {});
  expect((await app.inject("/api/health")).json()).toEqual({ ok: true });
});

it("đã có người chơi thì phải xóa sạch mới hẹn lại được, và quản trị viên cùng cấu hình còn nguyên", async () => {
  await register("ChoiThu");
  await newAdmin();
  await sql.query("insert into server_settings (key, value, updated_at) values ('ngay_quan_vung', '{\"ngay\": 5}', now())");
  const opensAt = Date.now() + HOUR;
  await whileOff(async (db) => {
    await expect(openServer(db, opensAt)).rejects.toThrow("đã có người chơi");
    expect(await countPlayers(db)).toBe(1);
    const lines = await openServer(db, opensAt, true);
    expect(await countPlayers(db)).toBe(0);
    // Mục quản trị viên đã tự chỉnh thì giữ, mục chưa chỉnh thì theo mùa 1.
    expect(Math.round((lines[1]!.at - opensAt) / DAY) + 1).toBe(5);
  });
  const settings = Object.fromEntries((await sql.query("select key, value from server_settings")).rows.map((r) => [r.key, r.value]));
  expect(settings).toEqual({ ngay_quan_vung: { ngay: 5 }, ngay_mo_vung: SEASON_ONE.ngay_mo_vung });
  expect((await sql.query("select 1 from admins")).rowCount).toBeGreaterThan(0);

  await reboot(() => sql.query("update lands set opened_at = now()"));
  expect((await signUp("ChoiThu")).statusCode).toBe(200);
});

it("đặt khóa cửa thì chỉ yêu cầu qua máy đứng trước mới vào được", async () => {
  const token = await register("NguoiQuaCua");
  const key = "k".repeat(48);
  await app.close();
  await boot(1, { gateKey: key });
  const get = (headers: Record<string, string>) => app.inject({ url: "/api/health", headers }).then((r) => r.statusCode);
  expect(await get({})).toBe(403);
  expect(await get({ "x-khoa-cua": `${key}k` })).toBe(403);
  expect(await get({ "x-khoa-cua": key })).toBe(200);
  // WebSocket cũng phải qua cửa, dù mã phiên đúng.
  const { port } = app.server.address() as { port: number };
  const knock = (headers: Record<string, string>) => new Promise<string>((resolve) => {
    const socket = new WebSocket(`ws://localhost:${port}/ws`, { headers });
    socket.once("error", (error) => resolve(error.message));
    socket.once("open", () => socket.send(JSON.stringify({ t: "hello", token })));
    socket.once("message", (data) => { resolve(JSON.parse(data.toString()).t); socket.close(); });
  });
  expect(await knock({})).toContain("403");
  expect(await knock({ "x-khoa-cua": key })).toBe("welcome");
});

it("sau máy chủ web, mỗi người chơi được đếm số lần thử riêng", async () => {
  await app.close();
  const behind = await createApp({ databaseUrl, trustProxy: ["loopback", "uniquelocal"] });
  const tryAs = (ip: string) => behind.inject({ method: "POST", url: "/api/login", headers: { "x-forwarded-for": ip }, payload: {} }).then((r) => r.statusCode);
  for (let i = 0; i < 10; i++) expect(await tryAs("203.0.113.1")).toBe(401);
  expect(await tryAs("203.0.113.1")).toBe(429);
  expect(await tryAs("203.0.113.2")).toBe(401);
  await behind.close();
  await boot();
});
