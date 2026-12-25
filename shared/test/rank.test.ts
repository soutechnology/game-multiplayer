import { expect, it } from "vitest";
import { bracketOf, rankWeek, weekStart } from "../src/index.ts";

it("tuần đua chốt lúc 22 giờ tối Chủ nhật giờ Việt Nam", () => {
  const close = Date.parse("2026-12-27T22:00:00+07:00");
  expect(rankWeek(close) - rankWeek(close - 1)).toBe(1);
  expect(weekStart(rankWeek(close))).toBe(close);
  expect(rankWeek(weekStart(5_000, 10), 10)).toBe(5_000);
  expect([13, 14, 23, 24, 60].map(bracketOf)).toEqual([null, 0, 0, 1, 3]);
});
