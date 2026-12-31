import { describe, expect, it } from "vitest";
import { WORLD_RADIUS } from "../src/game/regions.ts";
import { parseTile, toPixel, toTile } from "../src/game/worldMap.ts";

describe("bản đồ toàn thế giới", () => {
  it("bấm vào điểm nào thì ra đúng ô đã vẽ ở đó", () => {
    for (const [x, y] of [[0, 0], [380, -610], [-WORLD_RADIUS, 0]] as const) {
      const [tx, ty] = toTile(...toPixel(x, y, 1440), 1440);
      expect(tx).toBeCloseTo(x);
      expect(ty).toBeCloseTo(y);
    }
  });

  it("cả lục địa nằm gọn trong khung", () => {
    const [left] = toPixel(-WORLD_RADIUS, 0, 1440);
    const [right] = toPixel(WORLD_RADIUS, 0, 1440);
    expect(left).toBeGreaterThan(0);
    expect(right).toBeLessThan(1440);
  });
});

describe("nhập tọa độ để bay tới", () => {
  it("nhận số nguyên, kể cả âm", () => {
    expect(parseTile(" 380", "-610 ")).toEqual({ x: 380, y: -610 });
  });

  it("từ chối ô trống, chữ, số lẻ và chỗ ngoài lục địa", () => {
    for (const [x, y] of [["", "0"], ["a", "1"], ["1.5", "2"], [String(WORLD_RADIUS), "1"]] as const) {
      expect(parseTile(x, y)).toHaveProperty("error");
    }
  });
});
