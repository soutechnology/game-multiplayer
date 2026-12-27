import { existsSync, readFileSync, readdirSync } from "node:fs";
import { BEASTS, BOSSES, BUILDINGS, GEAR_KINDS, GRADES, MATERIALS, RESOURCES, TROOPS, GENERALS } from "@game/shared";
import { describe, expect, it } from "vitest";
import { bossFigures, figure, thumb } from "../src/site/pictures.ts";

const asset = (path: string) => existsSync(new URL(`../../assets${path}`, import.meta.url));

describe("trang giới thiệu", () => {
  it("mọi tướng, quân, thú và trùm đều có hình lớn và hình nhỏ", () => {
    const all = [...GENERALS, ...TROOPS, ...BEASTS, ...BOSSES.flatMap(bossFigures)];
    expect(all.flatMap((id) => [figure(id), thumb(id)]).filter((p) => !asset(p))).toEqual([]);
  });
  it("sổ vật phẩm và nhà trong trại đủ hình", () => {
    const paths = [
      ...[...RESOURCES, ...MATERIALS].map((g) => `/bieu_tuong/${g}.webp`),
      ...GEAR_KINDS.flatMap((k) => GRADES.map((g) => `/trang_bi/${k}_${g}.webp`)),
      ...BUILDINGS.map((b) => `/web/nha/${b}.webp`),
    ];
    expect(paths.filter((p) => !asset(p))).toEqual([]);
  });
  it("không dẫn ra GitHub", () => {
    const dir = new URL("../src/site/", import.meta.url);
    const files = [...readdirSync(dir), ...readdirSync(new URL("pages/", dir)).map((f) => `pages/${f}`)].filter((f) => /\.tsx?$/.test(f));
    expect(files.filter((f) => /github/i.test(readFileSync(new URL(f, dir), "utf8")))).toEqual([]);
  });
});
