import { describe, expect, it, vi } from "vitest";
import { BOSS_RULE, FACTIONS, FRONTIER, HOME, regionAt, type Boss, type Faction, type Point } from "@game/shared";
import { bossStops } from "../src/bossStops.ts";
import { firstLand } from "../src/world.ts";
import { Terrain } from "../src/terrain.ts";

vi.unmock("../src/terrain.ts");

const { inner_radius: innerRadius, outer_radius: outerRadius, ...land } = firstLand();
const terrain = new Terrain([{ ...land, innerRadius, outerRadius }]);
const dry = (x: number, y: number) => terrain.onMainland(x, y);
const roll = (boss: Boss, faction: Faction | null, free = dry) => bossStops(boss, faction, terrain, free);
const apart = ([ax, ay]: Point, [bx, by]: Point) => Math.hypot(ax - bx, ay - by);

describe("chỗ trùm mở", () => {
  it.each(FACTIONS.map((f, i) => [f, i] as const))("trùm của %s luôn nằm đúng vùng của nó, trên đất đi tới được", (faction, i) => {
    for (let n = 0; n < 40; n++) {
      const [statue] = roll("tuong_canh_nut", faction);
      expect(regionAt(...statue!)).toBe(HOME[i]);

      const herons = roll("co_muoi", faction);
      expect(herons.length).toBeGreaterThanOrEqual(BOSS_RULE.lasts / BOSS_RULE.stay);
      herons.forEach((p, k) => expect(regionAt(...p)).toBe(FRONTIER[2 * i + (k % 2)]));

      const crab = roll("cua_ganh_cho", faction).map(([x, y]) => Math.hypot(x, y));
      expect(crab).toHaveLength(5);
      expect(crab).toEqual(crab.toSorted((a, b) => a - b));

      const pair = roll("song_tuong_bun", faction);
      expect(pair.map((p) => regionAt(...p))).toEqual(["ron_nuoc", "ron_nuoc"]);
      expect(apart(pair[0]!, pair[1]!)).toBeGreaterThan(80);

      for (const [x, y] of [statue!, ...herons, ...pair]) expect(terrain.onMainland(Math.floor(x), Math.floor(y))).toBe(true);
    }
  });

  it("Người Giữ Đáy ở trong Rốn Nước", () => {
    for (let n = 0; n < 40; n++) expect(roll("nguoi_giu_day", null).map((p) => regionAt(...p))).toEqual(["ron_nuoc"]);
  });

  it("mỗi lượt một chỗ khác, rải khắp vùng chứ không quanh một điểm", () => {
    const spots = Array.from({ length: 60 }, () => roll("tuong_canh_nut", "sa_lu")[0]!);
    expect(new Set(spots.map(String)).size).toBeGreaterThan(50);
    expect(Math.max(...spots.map((p) => apart(p, spots[0]!)))).toBeGreaterThan(150);
  });

  it("chỗ trống chỉ còn một góc nhỏ thì vẫn tìm ra góc đó", () => {
    const [x, y] = roll("tuong_canh_nut", "sa_lu")[0]!;
    const free = (tx: number, ty: number) => dry(tx, ty) && Math.hypot(tx - x, ty - y) < 3;
    expect(apart(roll("tuong_canh_nut", "sa_lu", free)[0]!, [x, y])).toBeLessThan(4);
  });

  it("cả vùng đang dưới nước thì lên chỗ đất đi được gần đó, không mất lượt trùm", () => {
    const flooded = new Terrain([{ ...land, innerRadius, outerRadius }]);
    flooded.drown(["ron_nuoc", "day_can"]);
    const stops = bossStops("nguoi_giu_day", null, flooded, (x, y) => flooded.onMainland(x, y));
    expect(stops).toHaveLength(1);
    const [x, y] = stops[0]!;
    expect(flooded.onMainland(Math.floor(x), Math.floor(y))).toBe(true);
  });
});
