import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { DEFAULT_FLAME_RULES, type CampState } from "@game/shared";
import { adVerifiers, signAd } from "../src/ads.ts";
import { app, boot, Device, post, register, sql } from "./device.ts";

const SECRET = "khoa-thu-khoa-thu-khoa-thu-khoa-thu";
const rules = (over: object = {}) => ({ ...DEFAULT_FLAME_RULES, bat: true, cach_phut: 0, ...over });

async function setup(over: object = {}) {
  await app.close();
  await sql.query("insert into server_settings (key, value, updated_at) values ('quang_cao', $1, now()) on conflict (key) do update set value = $1", [JSON.stringify(rules(over))]);
  await boot(1, { ads: adVerifiers(SECRET) });
  const token = await register("NguoiXem");
  const device = await Device.join(token);
  const welcome = device.log.find((m) => m.t === "welcome")!;
  if (welcome.t !== "welcome") throw new Error("chưa vào game");
  return { token, ref: welcome.adRef };
}
const callback = (ref: string, tx: string, sig = signAd(SECRET, ref, tx)) => app.inject({ method: "GET", url: `/api/ads/chung?${new URLSearchParams({ ref, tx, sig })}` });
const campOf = async (ref: string) => (await sql.query("select food, flames, jobs from camps where player_id = $1", [ref.split(".")[1]])).rows[0] as { food: number; flames: CampState["flames"]; jobs: CampState["jobs"] };

describe("thưởng xem quảng cáo", () => {
  it("mặc định tắt: không có mạng nào", async () => {
    expect(adVerifiers(undefined)).toEqual({});
    expect((await callback("1.x", "a")).statusCode).toBe(404);
  });

  it("chỉ cộng tài nguyên và thẻ khi chữ ký đúng, mỗi lượt một lần, không quá trần ngày", async () => {
    const { ref } = await setup({ toi_da_ngay: 2, toi_thieu: { luong: 100_000, go: 0, da: 0, quang: 0 } });
    const before = (await campOf(ref)).food;
    expect((await callback(ref, "t1", "0".repeat(64))).statusCode).toBe(403);
    expect((await callback(ref, "t1")).statusCode).toBe(200);
    expect((await callback(ref, "t1")).statusCode).toBe(200);
    expect((await campOf(ref)).food - before).toBeGreaterThan(99_000);
    expect((await campOf(ref)).food - before).toBeLessThan(101_000);
    await callback(ref, "t2");
    await callback(ref, "t3");
    const after = await campOf(ref);
    expect(after.food - before).toBeLessThan(201_000);
    expect(after.flames).toMatchObject({ held: 2, views: 2, renameCards: 2 });
    expect((await sql.query("select tx from ad_views order by tx")).rows).toEqual([{ tx: "t1" }, { tx: "t2" }, { tx: "t3" }]);
  });

  it("hai lượt quá sát nhau thì lượt sau không tính", async () => {
    const { ref } = await setup({ cach_phut: 5 });
    await callback(ref, "s1");
    await callback(ref, "s2");
    expect((await campOf(ref)).flames).toMatchObject({ views: 1, renameCards: 1 });
  });

  it("miễn phí một lần, các lần sau trừ đúng một thẻ dù gửi lại hoặc đổi từ hai máy", async () => {
    const { token, ref } = await setup();
    const a = await Device.join(token);
    const b = await Device.join(token);
    const previous = a.all("welcome")[0]!.player.name;
    expect(previous).not.toBe("NguoiXem");
    expect(JSON.stringify(a.log)).not.toContain("NguoiXem");
    const rename = { t: "rename" as const, nickname: "  Sóng   Biển ", previous, id: randomUUID() };
    expect(await a.command({ ...rename, nickname: "nguoixem" })).toContain("đăng nhập");
    expect(await a.command({ ...rename, nickname: "!!" })).toBeTruthy();
    expect(await a.command(rename)).toBeNull();
    await b.until(() => b.all("renamed").some((m) => m.name === "Sóng Biển"));
    expect(await a.command(rename)).toBeNull();
    const paid = { t: "rename" as const, nickname: "Ngọn Gió", previous: "Sóng Biển", id: randomUUID() };
    expect(await b.command(paid)).toContain("Thẻ đổi tên");
    await callback(ref, "card1");
    await callback(ref, "card1");
    await callback(ref, "card2");
    expect((await campOf(ref)).flames).toMatchObject({ renamed: true, renameCards: 2 });
    const results = await Promise.all([a.command(paid), b.command({ ...paid, id: randomUUID(), nickname: "Đá Trắng" })]);
    expect(results.filter((error) => !error)).toHaveLength(1);
    if (!results[0]) expect(await a.command(paid)).toBeNull();
    const nickname = results[0] ? "Đá Trắng" : "Ngọn Gió";
    expect((await campOf(ref)).flames.renameCards).toBe(1);
    await app.close();
    await boot();
    const back = await Device.join(token);
    expect(back.all("welcome")[0]!.player.name).toBe(nickname);
    expect(back.camp.flames).toMatchObject({ renamed: true, renameCards: 1 });
    expect(await back.command({ t: "rename", nickname: "Gió Mới", previous: nickname })).toBeNull();
    expect((await campOf(ref)).flames.renameCards).toBe(0);
    const login = (name: string) => post("/api/login", { name, password: "mat-khau-dai" });
    expect((await login("Gió Mới")).statusCode).toBe(401);
    expect((await login("NguoiXem")).statusCode).toBe(200);
  });

  it("trùng biệt danh không mất thẻ và không thể đổi tên người khác", async () => {
    const { token, ref } = await setup();
    const a = await Device.join(token);
    const b = await Device.join(await register("TaiKhoanKhac", "lam_uoc"));
    const first = a.all("welcome")[0]!.player;
    const other = b.all("welcome")[0]!.player;
    await callback(ref, "prepaid");
    expect(await a.command({ t: "rename", previous: first.name, nickname: "Biển Xanh", playerId: other.id })).toBeNull();
    expect(await b.command({ t: "rename", previous: other.name, nickname: "Trăng Non" })).toBeNull();
    expect(await a.command({ t: "rename", previous: "Biển Xanh", nickname: "trăng non".normalize("NFD") })).toContain("đã có");
    expect((await campOf(ref)).flames.renameCards).toBe(1);
    expect((await sql.query("select nickname from accounts where id = $1", [first.id])).rows[0].nickname).toBe("Biển Xanh");
    const group = randomUUID();
    expect(await a.command({ t: "groupCreate", id: group, name: "Sóng Xa" })).toBeNull();
    expect(await a.command({ t: "groupAdd", group, name: "TaiKhoanKhac" })).toBeTruthy();
    expect(await a.command({ t: "groupAdd", group, name: "Trăng Non" })).toBeNull();
    expect(await b.command({ t: "say", channel: group, text: "Xin chào" })).toBeNull();
    await a.until(() => a.all("chat").some((m) => m.lines.some((l) => l.name === "Trăng Non" && l.text === "Xin chào")));
    expect(JSON.stringify(a.log)).not.toContain("TaiKhoanKhac");
  });

  it("Lửa Thiêng từ quảng cáo đặt lại được nét riêng, thiếu thì bị từ chối", async () => {
    const { token, ref } = await setup({ lua: 2, gia_dat_lai: 3 });
    await app.close();
    await sql.query("update camps set craft = jsonb_set(jsonb_set(craft, '{ranks,hai_luom}', '8'), '{quirks}', '[\"bep_lua\"]')");
    await boot(1, { ads: adVerifiers(SECRET) });
    const again = await Device.join(token);
    await callback(ref, "r1");
    expect(await again.command({ t: "quirkReset" })).toContain("Còn thiếu 1 Lửa Thiêng");
    await callback(ref, "r2");
    expect(await again.command({ t: "quirkReset" })).toBeNull();
    expect((await campOf(ref)).flames.held).toBe(1);
    expect((await sql.query("select craft from camps where player_id = $1", [ref.split(".")[1]])).rows[0].craft.quirks).toEqual([]);
  });

  it("Lửa chỉ để đặt lại; bật lại công dụng cũ thì không trừ quá số cần", async () => {
    const { token, ref } = await setup();
    await app.close();
    await sql.query("update camps set flames = jsonb_set(flames, '{held}', '20')");
    await boot();
    const again = await Device.join(token);
    expect(await again.command({ t: "build", building: "ruong", x: 1, y: 1 })).toBeNull();
    const [job] = (await campOf(ref)).jobs;
    expect(await again.command({ t: "flameJob", jobId: job!.id, count: 20 })).toContain("chỉ dùng để đặt lại");
    await app.close();
    await sql.query("update server_settings set value = jsonb_set(value::jsonb, '{dung_khac}', 'true') where key = 'quang_cao'");
    await boot();
    const open = await Device.join(token);
    expect(await open.command({ t: "flameJob", jobId: job!.id, count: 20 })).toBeNull();
    expect((await campOf(ref)).flames.held).toBe(19);
    expect(await open.command({ t: "flameJob", jobId: randomUUID(), count: 1 })).toContain("đã xong");
  });

  it("chữa tướng trọng thương ngay: xem quảng cáo cho đúng tướng đó, hoặc trả Lửa Thiêng", async () => {
    const { token, ref } = await setup();
    const hurt = () => sql.query(`update camps set leaders = jsonb_set(leaders, '{owned,kieu_thanh_moc}', $1::jsonb), flames = jsonb_set(flames, '{held}', '20') where player_id = $2`,
      [JSON.stringify({ level: 1, exp: 0, skills: [1, 1, 1, 1], ground: null, hp: { value: 10, at: Date.now(), rate: 25 }, heldUntil: 0 }), ref.split(".")[1]]);
    const hp = async () => (await sql.query("select leaders from camps where player_id = $1", [ref.split(".")[1]])).rows[0].leaders.owned.kieu_thanh_moc.hp.value as number;
    await app.close();
    await hurt();
    await boot(1, { ads: adVerifiers(SECRET) });
    await callback(`${ref}.kieu_thanh_moc`, "h1");
    expect(await hp()).toBe(100);
    await app.close();
    await hurt();
    await boot();
    const device = await Device.join(token);
    expect(await device.command({ t: "flameLeader", general: "kieu_thanh_moc", count: 20 })).toBeNull();
    expect(await hp()).toBe(100);
    expect((await campOf(ref)).flames.held).toBe(11);
  });
});
