import { describe, expect, it } from "vitest";
import { addBags, afterFee, bagPoints, tradeFault } from "../src/index.ts";

describe("giá đổi hàng", () => {
  it("cho lệch tối đa 20% theo cả hai chiều, và phải là hai thứ khác nhau", () => {
    expect(bagPoints({ go: 300, da: 200 })).toBe(600);
    expect(tradeFault({ go: 1_200 }, { luong: 1_000 })).toBeNull();
    expect(tradeFault({ luong: 1_000 }, { go: 1_200 })).toBeNull();
    expect(tradeFault({ go: 1_201 }, { luong: 1_000 })).toMatch(/20%/);
    expect(tradeFault({ luong: 1_000 }, { go: 1_201 })).toMatch(/20%/);
    expect(tradeFault({ go: 100 }, { go: 100 })).toMatch(/khác nhau/);
  });
  it("hao 5%, gấp đôi khi mang Dấu Bội Ước, luôn làm tròn xuống", () => {
    expect(afterFee({ go: 1_000, da: 11 }, false)).toEqual({ go: 950, da: 10 });
    expect(afterFee({ go: 1_000 }, true)).toEqual({ go: 900 });
    expect(addBags({ go: 1 }, { go: 2, da: 3 })).toEqual({ go: 3, da: 3 });
  });
});
