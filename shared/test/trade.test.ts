import { describe, expect, it } from "vitest";
import { SITES, newCamp, tradeFee, addBags, afterFee, bagPoints, robbable, takeLoot, convoyPath, gapTo, tradeFault } from "../src/index.ts";

describe("giá đổi hàng", () => {
  it("cho lệch tối đa 20% theo cả hai chiều, và phải là hai thứ khác nhau", () => {
    expect(bagPoints({ go: 300, da: 200 })).toBe(600);
    expect(tradeFault({ go: 1_200 }, { luong: 1_000 })).toBeNull();
    expect(tradeFault({ luong: 1_000 }, { go: 1_200 })).toBeNull();
    expect(tradeFault({ go: 1_201 }, { luong: 1_000 })).toMatch(/20%/);
    expect(tradeFault({ luong: 1_000 }, { go: 1_201 })).toMatch(/20%/);
    expect(tradeFault({ go: 100 }, { go: 100 })).toMatch(/khác nhau/);
  });
  it("hao 5%, có Chợ nhỏ thì 3%, gấp đôi khi mang Dấu Bội Ước, luôn làm tròn xuống", () => {
    const camp = newCamp(0);
    expect(afterFee({ go: 1_000, da: 11 }, tradeFee(camp, false))).toEqual({ go: 950, da: 10 });
    expect(afterFee({ go: 1_000 }, tradeFee(camp, true))).toEqual({ go: 900 });
    camp.craft.quirks = ["cho_nho"];
    expect(tradeFee(camp, false)).toBe(0.03);
    expect(addBags({ go: 1 }, { go: 2, da: 3 })).toEqual({ go: 3, da: 3 });
  });

  it("vật liệu đổi được với tài nguyên, một món tính 400 điểm, và là thứ bị cướp trước khi đáng giá nhất", () => {
    expect(bagPoints({ nhua_cay: 10, go: 100 })).toBe(4_100);
    expect(tradeFault({ nhua_cay: 10 }, { go: 4_000 })).toBeNull();
    expect(tradeFault({ nhua_cay: 10 }, { xuong_ca: 10 })).toBeNull();
    expect(tradeFault({ nhua_cay: 10 }, { go: 3_000 })).toMatch(/20%/);
    expect(afterFee({ nhua_cay: 40 }, 0.05)).toEqual({ nhua_cay: 38 });
    expect(addBags({ nhua_cay: 1 }, { nhua_cay: 2, da: 3 })).toEqual({ nhua_cay: 3, da: 3 });
    expect(robbable({ go: 3_000, nhua_cay: 10 })).toEqual({ resource: "nhua_cay", amount: 5 });
    expect(takeLoot(newCamp(0), { nhua_cay: 1 }, 0, 1)).toEqual({ nhua_cay: 1 });
  });

  it("đường vòng không lúc nào vào vùng giữa, đường thẳng thì có; hai trại sát nhau thì hai đường như nhau", () => {
    const [west, east] = [{ x: -600, y: 30 }, { x: 620, y: -40 }];
    const nearest = (route: "thang" | "vong") => { const path = convoyPath(west, east, route); return Math.min(...path.slice(1).map((p, i) => gapTo([0, 0], path[i]!, p))); };
    expect(nearest("thang")).toBeLessThan(50);
    expect(nearest("vong")).toBeGreaterThan(SITES.homeRadius);
    expect(convoyPath(west, east, "vong").at(-1)).toEqual([620.5, -39.5]);
    const near = { x: -600, y: 80 };
    expect(convoyPath(west, near, "vong")).toEqual(convoyPath(west, near, "thang"));
  });
});
