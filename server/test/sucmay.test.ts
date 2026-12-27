import { describe, expect, it } from "vitest";
import { upgradesOf, type LoadPoint } from "@game/shared";
import { connect } from "../src/db.ts";
import { LoadMeter, loadStats, recordLoad } from "../src/serverLoad.ts";
import { codeAt, stepAt } from "../src/totp.ts";
import { Device, app, databaseUrl, newAdmin, register } from "./device.ts";

/** 20 giờ 03 phút ngày 5 tháng 1, giờ Việt Nam. */
const NOW = Date.parse("2026-01-05T20:03:00+07:00");
const MINUTE = 60_000;
const DAY = 1_440 * MINUTE;
const calm = { cpu: 0.25, busy: 0.125, ram: 0.5, disk: 0.25 };

describe("sức máy chủ", () => {
  it("giữ mức cao nhất của mỗi 5 phút, tách được từng ngày Việt Nam", async () => {
    const db = connect(databaseUrl);
    try {
      expect(await loadStats(db, 1, NOW)).toMatchObject({ points: [], record: null, yesterday: null, upgrades: [], days: [{ day: "2026-01-05", top: null, busiestAt: null, average: 0, players: 0 }] });
      for (const [ago, online] of [[MINUTE, 9], [0, 4], [60 * MINUTE, 20], [DAY, 7], [DAY - 60 * MINUTE, 30], [3 * DAY, 50]] as const) await recordLoad(db, { online, ...calm, ...(ago === 0 && { cpu: 0.75 }) }, NOW - ago);

      const today = await loadStats(db, 1, NOW);
      const slot = Date.parse("2026-01-05T20:00:00+07:00");
      expect(today.points.at(-1)).toEqual({ at: slot, online: 9, ...calm, cpu: 0.75 });
      expect(today.points.map((p) => p.online)).toEqual([30, 20, 9]);
      expect(today).toMatchObject({ yesterday: 7, record: { online: 50 }, days: [{ day: "2026-01-05", busiestAt: slot - 60 * MINUTE, top: { online: 20, cpu: 0.75 }, average: 14.5 }] });

      const week = await loadStats(db, 7, NOW);
      expect(week.from).toBe(Date.parse("2025-12-30T00:00:00+07:00"));
      expect(week.points.map((p) => p.online)).toEqual([50, 7, 30, 20, 9]);
      expect(week.days.map((d) => d.top?.online ?? null)).toEqual([20, 30, null, 50, null, null, null]);
    } finally {
      await db.destroy();
    }
  });

  it("chỉ khuyên nâng máy khi quá tải kéo dài", () => {
    const slots = (n: number, load: Partial<LoadPoint>) => Array.from({ length: n }, (_, i): LoadPoint => ({ at: i, online: 10, ...calm, ...load }));
    expect(upgradesOf([])).toEqual([]);
    expect(upgradesOf([...slots(50, {}), ...slots(5, { cpu: 1 })])).toEqual([]);
    expect(upgradesOf([...slots(5, { cpu: 0.75 }), ...slots(1, { cpu: 0.95, online: 300 })])).toMatchObject([{ kind: "cpu", level: 2, top: 0.95, online: 300, minutes: 30 }]);
    expect(upgradesOf(slots(6, { ram: 0.92, busy: 0.7 }))).toMatchObject([{ kind: "ram", level: 3 }, { kind: "busy", level: 2 }]);
    // Ổ đĩa đã dọn bớt thì thôi báo.
    expect(upgradesOf(slots(1, { disk: 0.95 }))).toMatchObject([{ kind: "disk", level: 3 }]);
    expect(upgradesOf([...slots(9, { disk: 0.95 }), ...slots(1, {})])).toEqual([]);
  });

  it("đo được máy thật, mọi mức nằm từ 0 đến 1", async () => {
    const meter = new LoadMeter();
    const until = Date.now() + 200;
    while (Date.now() < until);
    const load = await meter.measure();
    for (const part of Object.values(load)) { expect(part).toBeGreaterThanOrEqual(0); expect(part).toBeLessThanOrEqual(1); }
    expect(load.busy).toBeGreaterThan(0.5);
    expect(load.cpu).toBeGreaterThan(0);
    expect(await meter.latest()).toBe(load);
  });

  it("một người mở hai máy vẫn tính là một, và trang quản trị đọc được", async () => {
    const token = await register("Anh");
    await Device.join(token);
    await Device.join(token, "mobile");
    await Device.join(await register("Bình"));
    const { name, password, secret } = await newAdmin();
    const { token: pass } = (await app.admin.inject({ method: "POST", url: "/login", payload: { name, password, code: codeAt(secret, stepAt(Date.now())) } })).json();
    const answer = (await app.admin.inject({ url: "/load?ngay=7", headers: { authorization: `Bearer ${pass}` } })).json();
    expect(answer).toMatchObject({ now: { online: 2 }, step: 3_600_000, machine: { cores: expect.any(Number) } });
    expect(answer.days).toHaveLength(7);
    expect((await app.admin.inject({ url: "/load" })).statusCode).toBe(401);
  });
});
