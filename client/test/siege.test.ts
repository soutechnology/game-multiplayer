import { describe, expect, it } from "vitest";
import { BOSS_POINTS, gateDrop, gateHealth, siegeSpot } from "../src/game/siege.ts";

describe("Công ải trên bản đồ", () => {
  it("máu thành mất dần thì nảy số máu vừa mất, cổng hồi thì không nảy", () => {
    expect(gateDrop(1, 1)).toEqual({ mark: 1, label: null });
    expect(gateDrop(1, 0.98)).toEqual({ mark: 0.98, label: "-2.000" });
    expect(gateDrop(0.5, 0.6)).toEqual({ mark: 0.6, label: null });
  });

  it("trùm tính nhiều máu hơn nên số nảy to hơn", () => {
    expect(gateDrop(1, 0.998, BOSS_POINTS).label).toBe("-20.000");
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
