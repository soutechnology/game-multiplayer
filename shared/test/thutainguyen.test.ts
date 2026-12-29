import { describe, expect, it } from "vitest";
import { collectYards, drawStock, isHungry, newCamp, ratesPerHour, razeCamp, settle, strayGains, yardReady } from "../src/index.ts";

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

  it("bãi lương dồn như gỗ dù dân ăn nhiều hơn làm ra, ăn trừ vào kho", () => {
    const c = camp();
    c.troops = { "lao_day:1": 3_000 };
    c.resources.luong = 100_000;
    const { income, eaten, yards } = ratesPerHour(c);
    expect(eaten).toBeGreaterThan(income.luong);
    settle(c, T0 + HOUR, true);
    expect(c.lore.yard!.luong).toBeCloseTo(yards.luong, 3);
    expect(c.resources.luong).toBeCloseTo(100_000 + income.luong - yards.luong - eaten, 3);
    expect(yardReady(c, "ruong")).toBeGreaterThan(0);
  });

  it("bãi chỉ chứa được 48 giờ làm việc", () => {
    const c = camp();
    const { yards } = ratesPerHour(c);
    for (let day = 1; day <= 5; day++) settle(c, T0 + day * 24 * HOUR, true);
    expect(c.lore.yard!.go).toBeLessThanOrEqual(yards.go * 48 + 1);
  });

  it("kho cạn thì ăn tiếp phần ở bãi, hết cả hai mới đói", () => {
    const c = camp();
    c.troops = { "lao_day:1": 3_000 };
    c.resources.luong = 0;
    const { income, eaten } = ratesPerHour(c);
    const gap = eaten - income.luong;
    expect(gap).toBeGreaterThan(0);
    c.lore.yard = { luong: gap * 4 };
    expect(isHungry(c)).toBe(false);
    settle(c, T0 + 2 * HOUR, true);
    expect(isHungry(c)).toBe(false);
    expect(c.hungryHours).toBe(0);
    expect(c.lore.yard!.luong!).toBeLessThan(gap * 2.5);
    settle(c, T0 + 9 * HOUR, true);
    expect(isHungry(c)).toBe(true);
    expect(c.hungryHours).toBeGreaterThan(0);
  });

  it("lấy của thì kho trước, bãi sau, không bao giờ quá số đang có", () => {
    const c = camp();
    c.resources.go = 100;
    c.lore.yard = { go: 50 };
    expect(drawStock(c, "go", 120)).toBe(120);
    expect([c.resources.go, c.lore.yard.go]).toEqual([0, 30]);
    expect(drawStock(c, "go", 120)).toBe(30);
    expect(drawStock(c, "go", -5)).toBe(0);
  });

  it("trại bị hủy thì của ở bãi cũng mất, không giấu được", () => {
    const c = camp();
    c.resources = { luong: 0, go: 0, da: 0, quang: 0 };
    c.lore.yard = { go: 200_000 };
    expect(razeCamp(c, T0, 1).go).toBeGreaterThan(0);
    expect(c.resources.go).toBe(0);
    expect(c.lore.yard!.go!).toBeLessThan(200_000);
  });

  it("thu tài nguyên là việc hợp lệ trong sổ của cải", () => {
    expect(strayGains("tidy", { go: 900, luong: 2_000 })).toEqual({});
  });
});
