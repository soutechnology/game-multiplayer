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

/** Nhịp của cửa sổ thành tên lớp trên nền cửa sổ; trùng tên một kiểu khác thì mọi ô nhập trong cửa sổ lãnh kiểu đó. */
test("tên nhịp cửa sổ không trùng kiểu của món nào trong game", () => {
  const read = (file: string) => readFileSync(new URL(`../src/${file}`, import.meta.url), "utf8");
  const phases = [.../type SheetPhase =([^;]+);/.exec(read("ui/common.tsx"))![1]!.matchAll(/"(\w+)"/g)].map((m) => m[1]!);
  const css = read("style.css").replace(/\/\*.*?\*\//gs, "");
  const selectors = [...css.matchAll(/([^{}]+)\{/g)].flatMap((m) => m[1]!.split(",").map((s) => s.trim()));
  expect(phases.length).toBe(3);
  for (const phase of phases) expect(selectors.filter((s) => new RegExp(`^\\.${phase}(?![\\w-])`).test(s)), phase).toEqual([]);
});
