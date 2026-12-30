import { describe, expect, it } from "vitest";
import { gateDrop, gateHealth, siegeSpot } from "../src/game/siege.ts";

describe("Công ải trên bản đồ", () => {
  it("máu thành mất dần thì gom đủ 0,1% mới nảy số, cổng hồi thì không nảy", () => {
    const first = gateDrop(1, 0.9996);
    expect(first).toEqual({ mark: 1, label: null });
    expect(gateDrop(first.mark, 0.998)).toEqual({ mark: 0.998, label: "-0.2%" });
    expect(gateDrop(0.5, 0.6)).toEqual({ mark: 0.6, label: null });
  });

  it("còn chút máu thì không ghi 0%", () => {
    expect([gateHealth(1), gateHealth(0.9834), gateHealth(0.0001)]).toEqual(["100%", "98.4%", "0.1%"]);
  });

  it("các đạo trước cổng đứng hai bên, không chồng chỗ", () => {
    const spots = Array.from({ length: 8 }, (_, i) => JSON.stringify(siegeSpot(i)));
    expect(new Set(spots).size).toBe(8);
    expect(siegeSpot(0).dx).toBeLessThan(0);
    expect(siegeSpot(1).dx).toBeGreaterThan(0);
  });
});
