import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GENERAL, GENERALS } from "@game/shared";
import { OrderCard } from "../src/ui/LeadersPanel.tsx";

const card = (general: (typeof GENERALS)[number], level = 1) => renderToStaticMarkup(createElement(OrderCard, { general, level }));

describe("thẻ tuyệt chiêu khi mở tướng", () => {
  it("tướng nào cũng có tên chiêu và cấp", () => {
    for (const g of GENERALS) {
      expect(card(g, 2)).toContain(GENERAL[g].order);
      expect(card(g, 2)).toContain("Cấp 2/5");
    }
  });
  it("nói rõ chiêu có tung trong trận bằng nộ hay không", () => {
    expect(card("kieu_thanh_moc")).toContain("Tung trong trận khi đầy nộ");
    expect(card("ma_phi_van")).toContain("Tung trong trận khi đầy nộ");
    expect(card("le_hai_trieu")).toContain("Tung trong trận khi đầy nộ");
  });
});
