import { describe, expect, it } from "vitest";
import { FACTION_COLOR } from "../src/game/actor.ts";
import { TUNIC, dye } from "../src/site/dye.ts";

const after = (rgb: [number, number, number], color: number) => {
  const data = new Uint8ClampedArray([...rgb, 255]);
  dye(data, color);
  return [data[0]!, data[1]!, data[2]!] as const;
};

describe("nhuộm áo lính trên trang giới thiệu", () => {
  it("dùng đúng màu phe như trong game", () => expect(TUNIC).toEqual(FACTION_COLOR));
  it("đổi vải xanh lam sang màu phe", () => {
    const [r, g, b] = after([50, 90, 170], TUNIC.ky_nguyen);
    expect(r).toBeGreaterThan(g * 2);
    expect(r).toBeGreaterThan(b);
    const [r2, g2, b2] = after([50, 90, 170], TUNIC.lam_uoc);
    expect(g2).toBeGreaterThan(r2);
    expect(g2).toBeGreaterThan(b2);
  });
  it("giữ nguyên da, lông, gỗ và đá xám", () => {
    for (const rgb of [[196, 120, 80], [120, 80, 40], [128, 128, 130], [230, 220, 200]] as const) expect(after([...rgb], TUNIC.sa_lu)).toEqual(rgb);
  });
});
