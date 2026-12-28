import { describe, expect, it } from "vitest";
import { collectYards, newCamp, ratesPerHour, settle, yardReady } from "../src/index.ts";

const T0 = Date.UTC(2026, 0, 1);
const HOUR = 3_600_000;
const camp = () => {
  const c = newCamp(T0);
  c.buildings.xuong_go.level = 1;
  c.buildings.ruong.level = 1;
  return c;
};

describe("thu tài nguyên ở bãi", () => {
  it("phần bãi làm ra dồn ở bãi, bấm thu mới vào kho, tổng không đổi", () => {
    const c = camp();
    const wood = c.resources.go;
    const { income, yards } = ratesPerHour(c);
    expect(yards.go).toBeGreaterThan(0);
    settle(c, T0 + 2 * HOUR, true);
    expect(c.lore.yard!.go).toBeCloseTo(yards.go * 2, 3);
    expect(c.resources.go).toBeCloseTo(wood + (income.go - yards.go) * 2, 3);
    expect(yardReady(c, "xuong_go")).toBeGreaterThan(0);
    collectYards(c);
    expect(c.resources.go).toBeCloseTo(wood + income.go * 2, 3);
    expect(yardReady(c, "xuong_go")).toBe(0);
  });

  it("bãi lương nuôi miệng ăn trước, quên thu cũng không đói", () => {
    const c = camp();
    const { income, eaten, yards } = ratesPerHour(c);
    const food = c.resources.luong;
    settle(c, T0 + HOUR, true);
    expect(c.resources.luong).toBeGreaterThanOrEqual(food + Math.min(0, income.luong - eaten) - 1e-6);
    expect(c.lore.yard?.luong ?? 0).toBeCloseTo(Math.max(0, Math.min(yards.luong, income.luong - eaten)), 3);
  });

  it("bãi chỉ chứa được 48 giờ làm việc", () => {
    const c = camp();
    const { yards } = ratesPerHour(c);
    for (let day = 1; day <= 5; day++) settle(c, T0 + day * 24 * HOUR, true);
    expect(c.lore.yard!.go).toBeLessThanOrEqual(yards.go * 48 + 1);
  });
});
