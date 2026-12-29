import { describe, expect, it } from "vitest";
import { escortSpots } from "../src/game/formationFront.ts";

const troops = [{ x: 30, y: 0 }, { x: -30, y: 0 }, { x: 0, y: 20 }];

describe("tướng dẫn quân", () => {
  it("chủ tướng đứng trước hàng quân đầu, phó tướng theo sau chủ tướng", () => {
    for (const heading of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const [chief, deputy] = escortSpots(troops, heading);
      const ahead = (p: { x: number; y: number }) => p.x * Math.cos(heading) + p.y * Math.sin(heading);
      expect(ahead(chief)).toBeGreaterThan(Math.max(...troops.map(ahead)) + 30);
      expect(ahead(deputy)).toBeLessThan(ahead(chief) - 20);
      expect(ahead(deputy)).toBeGreaterThan(Math.max(...troops.map(ahead)));
    }
  });

  it("tướng đi một mình thì đứng ngay tại chỗ đạo quân", () => {
    expect(escortSpots([], 1.2)[0]).toEqual({ x: 0, y: 0 });
  });
});
