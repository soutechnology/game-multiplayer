import { describe, expect, it } from "vitest";
import { BEAST_LEVELS, BEAST_TIER, HOME_BEAST_MAX, INNER_TASKS, RING_BEASTS, RINGS, START_RADIUS, beastReward, countInner, huntLimitAt, innerClaimed, innerReady, markInner, newCamp, ringAt, roamSlots } from "@game/shared";
import { Sites } from "../src/sites.ts";
import { Terrain } from "../src/terrain.ts";

const terrain = new Terrain([{ id: 0, seed: 7, innerRadius: 0, outerRadius: START_RADIUS }]);

describe("bầy thú vòng trong", () => {
  const sites = new Sites(terrain, 7, START_RADIUS, 1);
  const beasts = sites.near(0, 0, 690).filter((s) => s.content.kind === "beast");

  it("vành nào có bầy đúng cấp của vành đó, vùng nhà không quá cấp 15", () => {
    for (const ring of RINGS) {
      const [low, high] = RING_BEASTS[ring];
      const here = beasts.filter((s) => ringAt(s.x, s.y) === ring);
      expect(here.length).toBeGreaterThan(20);
      expect(here.every((s) => s.level >= low && s.level <= high)).toBe(true);
    }
    expect(beasts.filter((s) => !ringAt(s.x, s.y)).every((s) => s.level <= HOME_BEAST_MAX)).toBe(true);
  });

  it("bầy đủ dày và đủ cỡ, có bầy đầu đàn", () => {
    const here = beasts.filter((s) => ringAt(s.x, s.y) === "bien_vien");
    expect(here.length).toBeGreaterThan(3_000);
    expect(new Set(here.map((s) => s.level)).size).toBe(10);
    expect(here.some((s) => s.alpha)).toBe(true);
  });

  it("chỉ hiện khi vành đã mở, báo một lần lúc vừa mở, và không đổi cấp theo trại", () => {
    const inner = beasts.find((s) => ringAt(s.x, s.y) === "day_can")!;
    const now = Date.now();
    sites.ringOpensAt = { bien_vien: 0, day_can: now + 1_000, ron_nuoc: now + 1_000 };
    sites.changedMines(now);
    expect(sites.isShown(inner, now)).toBe(false);
    expect(sites.changedMines(now + 2_000)).toContain(inner);
    expect(sites.changedMines(now + 2_000)).not.toContain(inner);
    expect(sites.isShown(inner, now + 2_000)).toBe(true);
    expect(sites.adapt(() => ({ scale: 25, best: 15 }), [inner])).toEqual([]);
  });

  it("cấp càng cao thì bầy càng mạnh và thưởng càng nhiều", () => {
    const power = BEAST_LEVELS.map(([n, tier]) => n * BEAST_TIER[tier]);
    for (let i = HOME_BEAST_MAX; i < power.length; i++) {
      expect(power[i]).toBeGreaterThan(power[i - 1]!);
      expect(beastReward(i + 1, false).trips).toBeGreaterThan(beastReward(i, false).trips);
    }
  });

  it("vào được vành trong thì đánh được bầy thấp nhất của vành", () => {
    expect(huntLimitAt(5, 0, 600, 0)).toBe(1);
    expect(huntLimitAt(5, 0, 400, 0)).toBe(16);
    expect(huntLimitAt(25, 30, 200, 0)).toBe(31);
  });
});

describe("việc vòng trong", () => {
  it("đủ số thì nhận một lần một ngày", () => {
    const camp = newCamp(Date.now(), "dong_vo_oc", "le_hai_trieu", 1);
    for (let i = 0; i < INNER_TASKS.san.need; i++) {
      expect(innerReady(camp, "san", 1)).toBe(false);
      countInner(camp, "san", 1);
    }
    expect(innerReady(camp, "san", 1)).toBe(true);
    markInner(camp, "san");
    expect(innerClaimed(camp, "san", 1)).toBe(true);
    expect(innerReady(camp, "san", 1)).toBe(false);
    camp.at += 86_400_000;
    expect(innerClaimed(camp, "san", 1)).toBe(false);
  });

  it("mỗi giờ trùm dạo có một con ở vành sâu", () => {
    const slots = roamSlots(20_000, 20_000 * 86_400_000 - 7_200_000, 1, [12]);
    expect(slots.map((s) => s.key.endsWith(":sau"))).toEqual([false, true]);
  });
});
