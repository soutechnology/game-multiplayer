import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { DEFAULT_FLAME_RULES, type CampState } from "@game/shared";
import { adVerifiers, signAd } from "../src/ads.ts";
import { app, boot, Device, register, sql } from "./device.ts";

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

  it("chỉ cộng thưởng khi chữ ký đúng, mỗi lượt một lần, không quá trần ngày", async () => {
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
    expect(after.flames).toMatchObject({ held: 2, views: 2 });
    expect((await sql.query("select tx from ad_views order by tx")).rows).toEqual([{ tx: "t1" }, { tx: "t2" }, { tx: "t3" }]);
  });

  it("hai lượt quá sát nhau thì lượt sau không tính", async () => {
    const { ref } = await setup({ cach_phut: 5 });
    await callback(ref, "s1");
    await callback(ref, "s2");
    expect((await campOf(ref)).flames.views).toBe(1);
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
});
