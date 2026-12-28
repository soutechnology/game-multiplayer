import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { CHAT, type ChatLine } from "@game/shared";
import { codeAt, stepAt } from "../src/totp.ts";
import { app, Device, login, newAdmin, register, sql } from "./device.ts";

beforeEach(async () => { await sql.query("truncate admins cascade"); });

async function adminCall() {
  const { name, password, secret } = await newAdmin();
  const session = await app.admin.inject({ method: "POST", url: "/login", payload: { name, password, code: codeAt(secret, stepAt(Date.now())) } });
  const headers = { authorization: `Bearer ${session.json().token}` };
  return (method: "GET" | "POST", url: string, payload?: object) => app.admin.inject({ method, url, headers, ...(payload && { payload }) });
}
const lines = (d: Device): ChatLine[] => d.all("chat").flatMap((m) => m.lines);
const notices = (d: Device) => lines(d).filter((l) => l.system);

describe("thông báo hệ thống", () => {
  it("tới mọi người đang chơi ở kênh thế giới, gửi lại không thành hai dòng", async () => {
    const call = await adminCall();
    const [a, b] = [await Device.join(await register("Anh")), await Device.join(await register("Binh", "lam_uoc"))];
    const id = randomUUID();
    for (let i = 0; i < 2; i++) expect((await call("POST", "/thong-bao", { id, text: "  Bảo trì \n lúc 22 giờ " })).json()).toEqual({ missed: [] });
    for (const device of [a, b]) {
      await device.until(() => notices(device).length > 0);
      expect(notices(device)).toEqual([expect.objectContaining({ id, channel: "the_gioi", name: "Hệ thống", from: "", faction: null, text: "Bảo trì lúc 22 giờ" })]);
    }
    expect((await call("GET", "/thong-bao")).json()).toMatchObject([{ id, text: "Bảo trì lúc 22 giờ" }]);
    expect(await a.command({ t: "reportLine", line: id })).toBe("Đây là thông báo của hệ thống.");
  });

  it("người vào sau vẫn đọc được dù đã bị nhiều câu chat đẩy lên, gỡ thì mất ở mọi máy", async () => {
    const call = await adminCall();
    const token = await register("Cuong");
    const early = await Device.join(token);
    const id = randomUUID();
    await call("POST", "/thong-bao", { id, text: "Mở mùa mới" });
    await sql.query(`insert into chat_lines (id, scope, player_id, at, text)
      select gen_random_uuid(), 'the_gioi', (select id from players limit 1), now(), 'nói ' || n from generate_series(1, ${CHAT.history + 3}) n`);
    const late = await login("Cuong");
    await late.until(() => late.all("chat").length > 0);
    expect(notices(late).map((l) => l.text)).toEqual(["Mở mùa mới"]);

    expect((await call("POST", `/thong-bao/${id}/go`)).statusCode).toBe(200);
    await early.until(() => early.all("unsaid").some((m) => m.id === id));
    expect((await call("GET", "/thong-bao")).json()).toEqual([]);
  });

  it("chỉ quản trị viên gửi được, nội dung phải hợp lệ, và không gỡ nhầm lời người chơi", async () => {
    for (const method of ["GET", "POST"] as const) expect((await app.admin.inject({ method, url: "/thong-bao" })).statusCode).toBe(401);
    const call = await adminCall();
    for (const text of ["", "   ", "x".repeat(CHAT.noticeLength + 1)]) expect((await call("POST", "/thong-bao", { id: randomUUID(), text })).statusCode).toBe(400);
    await register("Dung");
    const id = randomUUID();
    await sql.query("insert into chat_lines (id, scope, player_id, at, text) select $1, 'the_gioi', id, now(), 'lời của tôi' from players limit 1", [id]);
    await call("POST", `/thong-bao/${id}/go`);
    expect((await sql.query("select 1 from chat_lines where id = $1", [id])).rowCount).toBe(1);
  });
});
