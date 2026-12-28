import type { Report } from "@game/shared";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { ReportPanel } from "../src/ui/ReportPanel.tsx";

const note = { kind: "note", id: "1", at: 0, x: 12, y: 34 } as const;

function journal(report: Report) {
  return renderToStaticMarkup(createElement(ReportPanel, {
    reports: [report], onShow: () => undefined, onClose: () => undefined,
  }));
}

it("giữ nội dung phản hồi góp ý cũ và mới, không hiện nút bản đồ", () => {
  for (const report of [
    { ...note, text: "Ban quản trị trả lời góp ý của bạn: Đã sửa." },
    { ...note, text: "Cảm ơn bạn đã góp ý.", showOnMap: false },
  ]) {
    const html = journal(report);
    expect(html).toContain(report.text);
    expect(html).not.toContain("Xem trên bản đồ");
  }
});

it("vẫn mở được bản đồ cho thông báo có địa điểm", () => {
  expect(journal({ ...note, text: "Doanh trại ở đây đã bị ngập mất." })).toContain("Xem trên bản đồ");
});
