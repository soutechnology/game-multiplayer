import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { DEFAULT_FLAME_RULES, newCamp, type CampState } from "@game/shared";
import { adVerifiers, signAd } from "../src/ads.ts";
import { app, boot, Device, register, sql } from "./device.ts";

const SECRET = "khoa-thu-khoa-thu-khoa-thu-khoa-thu";
const rules = (over: object = {}) => ({ ...DEFAULT_FLAME_RULES, bat: true, cach_phut: 0, ...over });

async function setup(over: object = {}) {
  await app.close();
  await sql.query("insert into server_settings (key, value, updated_at) values ('quang_cao', $1, now()) on conflict (key) do update set value = $1", [JSON.stringify(rules(over))]);
  await boot(1, { ads: adVerifiers(SECRET) });
  const device = await Device.join(await register("Người Xem"));
  const welcome = device.log.find((m) => m.t === "welcome")!;
  if (welcome.t !== "welcome") throw new Error("chưa vào game");
  return { device, ref: welcome.adRef };
}
const callback = (ref: string, tx: string, sig = signAd(SECRET, ref, tx)) => app.inject({ method: "GET", url: `/api/ads/chung?${new URLSearchParams({ ref, tx, sig })}` });
const campOf = async (ref: string) => (await sql.query("select flames, jobs from camps where player_id = $1", [ref.split(".")[1]])).rows[0] as { flames: CampState["flames"]; jobs: CampState["jobs"] };

describe("thưởng xem quảng cáo", () => {
  it("mặc định tắt: không có mạng nào và không có Lửa", async () => {
    expect(adVerifiers(undefined)).toEqual({});
    expect((await callback("1.x", "a")).statusCode).toBe(404);
    expect(newCamp(Date.now()).flames.held).toBe(0);
  });

  it("chỉ cộng khi chữ ký đúng, mỗi lượt một lần, không quá trần ngày", async () => {
    const { ref } = await setup({ toi_da_ngay: 2 });
    expect((await callback(ref, "t1", "0".repeat(64))).statusCode).toBe(403);
    expect((await callback(ref, "t1")).statusCode).toBe(200);
    expect((await callback(ref, "t1")).statusCode).toBe(200);
    expect((await campOf(ref)).flames).toMatchObject({ held: 3, views: 1 });
    await callback(ref, "t2");
    await callback(ref, "t3");
    expect((await campOf(ref)).flames).toMatchObject({ held: 6, views: 2 });
    expect((await sql.query("select tx, flames from ad_views order by tx")).rows).toEqual([{ tx: "t1", flames: 3 }, { tx: "t2", flames: 3 }, { tx: "t3", flames: 0 }]);
  });

  it("hai lượt quá sát nhau thì lượt sau không tính", async () => {
    const { ref } = await setup({ cach_phut: 5 });
    await callback(ref, "s1");
    await callback(ref, "s2");
    expect((await campOf(ref)).flames.held).toBe(3);
  });

  it("dùng Lửa để xong ngay một việc, không trừ quá số cần", async () => {
    const { device, ref } = await setup({ moi_lan: 20 });
    await callback(ref, "j1");
    expect(await device.command({ t: "build", building: "ruong", x: 1, y: 1 })).toBeNull();
    const [job] = (await campOf(ref)).jobs;
    expect(await device.command({ t: "flameJob", jobId: job!.id, count: 20 })).toBeNull();
    expect((await campOf(ref)).flames.held).toBe(19);
    expect(await device.command({ t: "flameJob", jobId: randomUUID(), count: 1 })).toContain("đã xong");
    expect((await campOf(ref)).flames.held).toBe(19);
  });

  it("không có Lửa thì không rút được", async () => {
    const { device, ref } = await setup();
    await device.command({ t: "build", building: "ruong", x: 1, y: 1 });
    const [job] = (await campOf(ref)).jobs;
    expect(await device.command({ t: "flameJob", jobId: job!.id, count: 1 })).toContain("không đủ");
  });
});
