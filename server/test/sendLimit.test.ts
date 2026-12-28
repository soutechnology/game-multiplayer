import { expect, it } from "vitest";
import { CHAT_RATE, FEEDBACK_RATE, SendLimit } from "../src/sendLimit.ts";

for (const rate of [CHAT_RATE, FEEDBACK_RATE]) {
  it(`chờ từ ${rate.gap} ms, tăng gấp đôi, có trần và trở về mức thường sau khi chờ đủ`, () => {
    const limit = new SendLimit(rate);
    expect(limit.check("first", 0)).toBe(true);
    limit.sent("first", 0);
    expect(limit.until).toBe(rate.gap);
    for (let i = 1; i <= 9; i++) {
      expect(() => limit.check(String(i), i)).toThrow(/nhanh quá/);
      expect(limit.check("first", i)).toBe(false);
      expect(limit.until - i).toBe(Math.min(rate.gap * 2 ** i, rate.maxWait));
    }
    const next = limit.until;
    expect(limit.check("next", next)).toBe(true);
    limit.sent("next", next);
    expect(limit.until).toBe(next + rate.gap);
    expect(() => limit.check("again", next + 1)).toThrow();
    expect(limit.until).toBe(next + 1 + 2 * rate.gap);
  });
}

it("chat đủ 12 tin thì chờ đến khi tin cũ nhất ra khỏi cửa sổ một phút", () => {
  const limit = new SendLimit(CHAT_RATE);
  for (let i = 0; i < 12; i++) limit.sent(String(i), i * 1000);
  expect(limit.until).toBe(60_000);
  expect(() => limit.check("spam", 15_000)).toThrow(/45 giây/);
  expect(limit.check("new", 60_000)).toBe(true);
  limit.sent("new", 60_000);
  expect(limit.until).toBe(61_000);
});
