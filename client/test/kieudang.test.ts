import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

/** Kiểu của trang giới thiệu nạp chung với game, nên tên lớp trùng nhau thì phải gói trong trang của nó, nếu không sẽ đè lên thẻ trong game. */
test("kiểu của trang giới thiệu không đè lên thanh sức quân, mặt tướng, chấm cấp và lời báo trong game", () => {
  for (const file of ["site.css", "muster.css", "faction.css"]) {
    const css = readFileSync(new URL(`../src/site/${file}`, import.meta.url), "utf8").replace(/\/\*.*?\*\//gs, "");
    const selectors = [...css.matchAll(/([^{}]+)\{/g)].flatMap((m) => m[1]!.split(",").map((s) => s.trim()));
    expect(selectors.filter((s) => /^\.(bar|face|pips|notice)(?![\w-])/.test(s)), file).toEqual([]);
  }
});
