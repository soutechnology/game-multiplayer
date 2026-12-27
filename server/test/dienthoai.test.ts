import { describe, expect, it } from "vitest";
import { phoneRefused } from "../src/page.ts";

const PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1";
const LAPTOP = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36";

describe("chặn điện thoại ở máy chủ", () => {
  it("trình duyệt điện thoại không vào được, máy tính thì được", () => {
    expect([phoneRefused(PHONE, false), phoneRefused(PHONE, true), phoneRefused(LAPTOP, false), phoneRefused("", false)]).toEqual([true, true, false, false]);
  });

  it("app điện thoại chỉ vào được khi đã mở", () => {
    expect([phoneRefused(`${PHONE} TrieuRutApp/1.0`, false), phoneRefused(`${PHONE} TrieuRutApp/1.0`, true)]).toEqual([true, false]);
  });
});
