import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GROUNDS, type Ground } from "@game/shared";
import { GroundPick } from "../src/ui/LeadersPanel.tsx";

const pick = (ground?: Ground) => renderToStaticMarkup(createElement(GroundPick, { ground, level: 2, onPick: () => {} }));

describe("chọn đất quen", () => {
  it("chưa chọn thì nói rõ để làm gì và chưa có tác dụng", () => {
    expect(pick()).toContain("Chọn một loại đất");
    expect(pick()).toContain("2%");
    expect(pick()).toContain("chưa có tác dụng");
  });
  it("chọn rồi thì đánh dấu, nói đổi không mất gì và đất đó ở đâu", () => {
    const html = pick("rung");
    expect(html).toContain("✓ Rừng");
    expect(html).toContain("không mất gì");
    expect(html).toContain("Rừng Mộc Khê");
    expect(html).toContain("Đồi Sương Lam");
  });
  it("loại đất nào cũng chỉ được chỗ tìm", () => {
    for (const g of GROUNDS) expect(pick(g), g).toContain("Tìm ở đâu");
  });
});
