import { describe, expect, it } from "vitest";
import { newCamp, tradeFee, addBags, afterFee, bagPoints, takeLoot, tradeFault } from "../src/index.ts";

describe("giá đổi hàng", () => {
  it("giá do người đăng tự đặt, chỉ cần hai thứ khác nhau", () => {
    expect(bagPoints({ go: 300, da: 200 })).toBe(600);
    expect(tradeFault({ go: 100_000 }, { luong: 1 })).toBeNull();
    expect(tradeFault({ go: 1 }, { luong: 5_000_000 })).toBeNull();
    expect(tradeFault({ go: 100 }, { go: 100 })).toMatch(/khác nhau/);
  });
  it("phí theo máy chủ đặt, có Chợ nhỏ thấp hơn 40%, gấp đôi khi mang Dấu Bội Ước, luôn làm tròn xuống", () => {
    const camp = newCamp(0);
    expect(afterFee({ go: 1_000, da: 11 }, tradeFee(camp, false, 0.2))).toEqual({ go: 800, da: 8 });
    expect(afterFee({ go: 1_000 }, tradeFee(camp, true, 0.2))).toEqual({ go: 600 });
    camp.craft.quirks = ["cho_nho"];
    expect(tradeFee(camp, false, 0.2)).toBeCloseTo(0.12);
    expect(addBags({ go: 1 }, { go: 2, da: 3 })).toEqual({ go: 3, da: 3 });
  });

  it("vật liệu đổi được với tài nguyên, một món tính 400 điểm", () => {
    expect(bagPoints({ nhua_cay: 10, go: 100 })).toBe(4_100);
    expect(afterFee({ nhua_cay: 40 }, 0.05)).toEqual({ nhua_cay: 38 });
    expect(addBags({ nhua_cay: 1 }, { nhua_cay: 2, da: 3 })).toEqual({ nhua_cay: 3, da: 3 });
    expect(takeLoot(newCamp(0), { nhua_cay: 1 }, 0, 1)).toEqual({ nhua_cay: 1 });
  });
});
