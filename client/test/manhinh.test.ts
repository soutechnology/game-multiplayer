import { expect, test } from "vitest";
import app from "../../dien-thoai/capacitor.config.json" with { type: "json" };
import { isPhoneWeb } from "../src/screen.ts";

const chrome = "Mozilla/5.0 (Linux; Android 16) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36";

test("trình duyệt điện thoại bị tính là web điện thoại, app và máy tính thì không", () => {
  expect(isPhoneWeb(chrome, true)).toBe(true);
  expect(isPhoneWeb(`${chrome} ${app.appendUserAgent}`, true)).toBe(false);
  expect(isPhoneWeb("Mozilla/5.0 (Windows NT 10.0) Chrome/143.0", false)).toBe(false);
});
