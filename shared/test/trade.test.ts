import { describe, expect, it } from "vitest";
import { newCamp, tradeFee, addBags, afterFee, bagPoints, takeLoot, tradeFault } from "../src/index.ts";

describe("giá đổi hàng", () => {
  it("cho lệch tối đa 20% theo cả hai chiều, và phải là hai thứ khác nhau", () => {
    expect(bagPoints({ go: 300, da: 200 })).toBe(600);
    expect(tradeFault({ go: 1_200 }, { luong: 1_000 })).toBeNull();
    expect(tradeFault({ luong: 1_000 }, { go: 1_200 })).toBeNull();
    expect(tradeFault({ go: 1_201 }, { luong: 1_000 })).toMatch(/20%/);
    expect(tradeFault({ luong: 1_000 }, { go: 1_201 })).toMatch(/20%/);
    expect(tradeFault({ go: 100 }, { go: 100 })).toMatch(/khác nhau/);
  });
  it("phí 5%, có Chợ nhỏ thì 3%, gấp đôi khi mang Dấu Bội Ước, luôn làm tròn xuống", () => {
    const camp = newCamp(0);
    expect(afterFee({ go: 1_000, da: 11 }, tradeFee(camp, false))).toEqual({ go: 950, da: 10 });
    expect(afterFee({ go: 1_000 }, tradeFee(camp, true))).toEqual({ go: 900 });
    camp.craft.quirks = ["cho_nho"];
    expect(tradeFee(camp, false)).toBe(0.03);
    expect(addBags({ go: 1 }, { go: 2, da: 3 })).toEqual({ go: 3, da: 3 });
  });

  it("vật liệu đổi được với tài nguyên, một món tính 400 điểm", () => {
    expect(bagPoints({ nhua_cay: 10, go: 100 })).toBe(4_100);
    expect(tradeFault({ nhua_cay: 10 }, { go: 4_000 })).toBeNull();
    expect(tradeFault({ nhua_cay: 10 }, { xuong_ca: 10 })).toBeNull();
    expect(tradeFault({ nhua_cay: 10 }, { go: 3_000 })).toMatch(/20%/);
    expect(afterFee({ nhua_cay: 40 }, 0.05)).toEqual({ nhua_cay: 38 });
    expect(addBags({ nhua_cay: 1 }, { nhua_cay: 2, da: 3 })).toEqual({ nhua_cay: 3, da: 3 });
    expect(takeLoot(newCamp(0), { nhua_cay: 1 }, 0, 1)).toEqual({ nhua_cay: 1 });
  });
});
