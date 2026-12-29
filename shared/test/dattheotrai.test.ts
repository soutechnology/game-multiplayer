import { describe, expect, it } from "vitest";
import { ALPHA, NEARBY, beastTroops, countTroops, homeDepth, huntLimit, nearbyLevel } from "../src/index.ts";

const rolls = Array.from({ length: 100 }, (_, i) => i / 100);
const levels = (keep: number) => [...new Set(rolls.map((r) => nearbyLevel("beast", 1, 17, 0, keep, r)))];

describe("đất theo trại", () => {
  it("quanh trại cỡ 17 phần lớn là bầy vừa sức, ít bầy yếu, ít bầy mạnh hơn", () => {
    expect(levels(0.5)).toEqual([9, 10, 11]);
    expect(levels(NEARBY.weak / 2)).toEqual([7, 8]);
    expect(levels(1 - NEARBY.strong / 2)).toEqual([12, 13]);
    expect(new Set(rolls.map((r) => nearbyLevel("node", 1, 17, 0, 0.5, r)))).toEqual(new Set([3, 4, 5]));
  });
  it("trại nhỏ giữ nguyên đất, và hạ được cấp cao hơn thì đất lên theo", () => {
    expect(nearbyLevel("beast", 2, NEARBY.from - 1, 0, 0.5, 0.9)).toBe(2);
    expect(nearbyLevel("beast", 1, 17, 13, 0.5, 0.5)).toBe(13);
  });
  it("hạ cấp nào mở cấp kế đó, trại lớn mở sẵn tới mức vừa sức", () => {
    expect(huntLimit(1, 0)).toBe(1);
    expect(huntLimit(1, 4)).toBe(5);
    expect(huntLimit(17, 0)).toBe(10);
    expect(huntLimit(17, 12)).toBe(13);
  });
  it("đầu đàn đông gấp mấy lần, và đất sâu dần về phía tâm", () => {
    expect(countTroops(beastTroops("oc_bun", 8, true))).toBe(countTroops(beastTroops("oc_bun", 8)) * ALPHA.troops);
    expect([homeDepth(680, 0), homeDepth(575, 0), homeDepth(470, 0)]).toEqual([0, 0.5, 1]);
  });
});
