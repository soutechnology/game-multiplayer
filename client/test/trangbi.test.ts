import { existsSync } from "node:fs";
import { GEAR_KINDS, GRADES } from "@game/shared";
import { expect, test } from "vitest";

test("món trang bị nào cũng có hình", () => {
  const missing = GEAR_KINDS.flatMap((k) => GRADES.map((g) => `${k}_${g}.webp`)).filter((f) => !existsSync(new URL(`../../assets/trang_bi/${f}`, import.meta.url)));
  expect(missing).toEqual([]);
});
