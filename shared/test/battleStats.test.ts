import { expect, it } from "vitest";
import { battleVerdict, winRange } from "../src/index.ts";

it("chỉ kết luận khi đủ trận, đủ người và lệch rõ", () => {
  expect(battleVerdict({ even: 29, players: 20, won: 29 })).toBe("it");
  expect(battleVerdict({ even: 500, players: 4, won: 500 })).toBe("it");
  expect(battleVerdict({ even: 40, players: 10, won: 23 })).toBe("can_bang");
  expect(battleVerdict({ even: 400, players: 10, won: 260 })).toBe("manh");
  expect(battleVerdict({ even: 400, players: 10, won: 140 })).toBe("yeu");
  // Nhiều trận nên chắc chắn hơn một nửa, nhưng lệch quá ít để phải chỉnh.
  expect(battleVerdict({ even: 100_000, players: 100, won: 51_000 })).toBe("can_bang");
  const [low, high] = winRange(20, 40);
  expect(low + high).toBeCloseTo(1);
  expect(winRange(0, 0)).toEqual([0, 1]);
});
