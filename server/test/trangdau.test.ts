import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { frontPage } from "../src/page.ts";

const html = readFileSync(new URL("../../client/index.html", import.meta.url), "utf8");

test("trang đầu chỉ mang dấu mở app khi máy chủ đã mở cho điện thoại", () => {
  expect(frontPage(html, true)).toContain('data-dien-thoai="app"');
  expect(frontPage(html, false)).toBe(html);
});
