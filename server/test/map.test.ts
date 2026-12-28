import { describe, expect, it, vi } from "vitest";
import { Tile } from "@game/shared";
import { clearLine, findPath, FAR_VISITED } from "../src/pathfind.ts";
import { Terrain } from "../src/terrain.ts";

vi.unmock("../src/terrain.ts");

const parse = (rows: string[]) => (x: number, y: number) => rows[y]?.[x] === ".";

describe("findPath", () => {
  const wall = parse([
    "......",
    ".####.",
    ".#..#.",
    ".#..#.",
    ".####.",
    "......",
  ]);

  it("đi vòng qua vật cản, mọi đoạn đều trống", () => {
    const path = findPath([0.5, 3.5], [5, 3], wall)!;
    expect(path.at(0)).toEqual([0.5, 3.5]);
    expect(path.at(-1)).toEqual([5.5, 3.5]);
    for (let i = 1; i < path.length; i++) expect(clearLine(path[i - 1]!, path[i]!, wall)).toBe(true);
  });

  it("trả null khi bị vây kín hoặc điểm đến không đứng được", () => {
    expect(findPath([0.5, 0.5], [2, 2], wall)).toBeNull();
    expect(findPath([0.5, 0.5], [1, 1], wall)).toBeNull();
  });

  it("không lách qua khe chéo giữa hai ô chắn", () => {
    const gap = parse([".#", "#."]);
    expect(findPath([0.5, 0.5], [1, 1], gap)).toBeNull();
  });
});

describe("Terrain", () => {
  const start = { id: 0, seed: 42, innerRadius: 0, outerRadius: 680 };
  const before = new Terrain([start]);

  it("đường từ trại xa vào vùng giữa dài vẫn dò ra, không báo nhầm là bị chắn", () => {
    // Bản đồ này từng làm người ở rìa không gửi quân tới Người Giữ Đáy được.
    const map = new Terrain([{ ...start, seed: 747688136 }]);
    const walk = (x: number, y: number) => map.passable(x, y);
    expect(findPath([622.5, 108.5], [-62, -48], walk)).toBeNull();
    expect(findPath([622.5, 108.5], [-62, -48], walk, FAR_VISITED)).not.toBeNull();
  });

  it("cỡ gần một vương quốc ROK và phần lớn đi bộ thông nhau", () => {
    expect(before.landTiles()).toBeGreaterThan(1_100_000);
    expect(before.landTiles()).toBeLessThan(1_500_000);
    let linked = 0;
    let passable = 0;
    for (let y = -600; y < 600; y += 5) {
      for (let x = -600; x < 600; x += 5) {
        if (!before.passable(x, y)) continue;
        passable++;
        if (before.onMainland(x, y)) linked++;
      }
    }
    expect(linked / passable).toBeGreaterThan(0.95);
  });

  it("thêm vành đất mới không đổi ô cũ nào", () => {
    const after = new Terrain([start, { id: 1, seed: 7, innerRadius: 680, outerRadius: 760 }]);
    for (let y = -480; y <= 480; y++) {
      for (let x = -480; x <= 480; x++) {
        if (before.tile(x, y) !== after.tile(x, y)) throw new Error(`Ô ${x},${y} bị đổi`);
      }
    }
    expect(before.tile(0, 700)).toBe(Tile.Water);
    expect(after.landTiles()).toBeGreaterThan(before.landTiles() + 200_000);
  });
});
