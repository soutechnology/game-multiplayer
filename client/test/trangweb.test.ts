import { existsSync, readFileSync, readdirSync } from "node:fs";
import { BEASTS, BOSSES, BUILDINGS, GEAR_KINDS, GRADES, MATERIALS, RESOURCES, TROOPS, GENERALS } from "@game/shared";
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { SiteFooter } from "../src/site/pages/SiteNav.tsx";
import { Items } from "../src/site/pages/Items.tsx";
import { bossFigures, figure, thumb } from "../src/site/pictures.ts";

const asset = (path: string) => existsSync(new URL(`../../assets${path}`, import.meta.url));

describe("trang giới thiệu", () => {
  it("ghi công cả hai tác phẩm và dẫn tới giấy phép", () => {
    const html = renderToStaticMarkup(createElement(SiteFooter));
    for (const name of ["Rain", "Snow"]) {
      expect(html).toContain(`${name} Rig (CC) Blender Foundation | studio.blender.org`);
      expect(html).toContain(`https://studio.blender.org/characters/${name.toLowerCase()}/`);
    }
    expect(html).toContain("đã được chỉnh sửa");
    expect(html).toContain("https://creativecommons.org/licenses/by/4.0/");
  });
  it("liệt kê vật phẩm dời trại, đổi tên và đặt lại nét riêng", () => {
    const html = renderToStaticMarkup(createElement(Items));
    for (const name of ["Lệnh Dời Trại", "Thẻ đổi tên", "Lửa Thiêng"]) expect(html).toContain(name);
  });
  it("mọi tướng, quân, thú và trùm đều có hình lớn và hình nhỏ", () => {
    const all = [...GENERALS, ...TROOPS, ...BEASTS, ...BOSSES.flatMap(bossFigures)];
    expect(all.flatMap((id) => [figure(id), thumb(id)]).filter((p) => !asset(p))).toEqual([]);
  });
  it("ảnh nhân vật có nền trong suốt ở cả hai kích thước", async () => {
    const dir = new URL("../../assets/web/nv/", import.meta.url);
    for (const file of readdirSync(dir).filter(name => name.endsWith(".webp"))) {
      const image = sharp(readFileSync(new URL(file, dir)));
      const alpha = await image.extractChannel("alpha").raw().toBuffer();
      expect(alpha.includes(0), file).toBe(true);
      expect(alpha.includes(255), file).toBe(true);
    }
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
