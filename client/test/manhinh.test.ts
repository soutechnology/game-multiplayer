import { expect, test } from "vitest";
import app from "../../dien-thoai/capacitor.config.json" with { type: "json" };
import { mayPlay } from "../src/screen.ts";

const chrome = "Mozilla/5.0 (Linux; Android 16) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36";

const inApp = `${chrome} ${app.appendUserAgent}`;

test("máy tính luôn vào chơi được, trình duyệt điện thoại thì không, app thì tuỳ máy chủ", () => {
  for (const open of [true, false]) {
    expect(mayPlay("Mozilla/5.0 (Windows NT 10.0) Chrome/143.0", false, open)).toBe(true);
    expect(mayPlay(chrome, true, open)).toBe(false);
    expect(mayPlay(inApp, true, open)).toBe(open);
  }
});
