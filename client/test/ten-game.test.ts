import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

// App điện thoại chỉ đọc 8 KB đầu của trang để biết đây có phải máy chủ game không.
const head = readFileSync(new URL("../index.html", import.meta.url)).subarray(0, 8_192).toString();

it("app bản cũ và bản mới đều nhận ra máy chủ", () => {
  expect(head).toContain("Kỷ Nguyên Bá Chủ");
  expect(head).toContain("Triều Rút");
});
