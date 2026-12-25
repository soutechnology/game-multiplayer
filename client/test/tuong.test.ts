import { existsSync } from "node:fs";
import { GENERALS } from "@game/shared";
import { expect, test } from "vitest";

test("tướng nào cũng đủ chân dung, hình cử động và hình cả người", () => {
  const missing = GENERALS.flatMap((g) => ["tuong", "tuong_dong", "tuong_toan_than"].map((dir) => `${dir}/${g}.webp`)).filter((f) => !existsSync(new URL(`../../assets/${f}`, import.meta.url)));
  expect(missing).toEqual([]);
});
