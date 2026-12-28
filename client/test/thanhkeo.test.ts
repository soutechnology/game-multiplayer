import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { Slider } from "../src/ui/common.tsx";

it("nút Tối đa không gửi biểu mẫu đang chứa thanh kéo", () => {
  // Trước đây bấm Tối đa ở chợ là gửi luôn lời đổi 0 lấy 0, máy chủ ngắt kết nối.
  expect(renderToStaticMarkup(createElement(Slider, { value: 0, max: 10, label: "Số gỗ", onChange: () => undefined }))).toContain('<button type="button">Tối đa');
});
