import { expect, test } from "vitest";
import { edgeAlpha } from "../figureEdges.ts";

test("Viền trắng sát áo tối mờ đi, phần sáng bên trong và bọt nước vẫn nguyên", () => {
  const data = Buffer.alloc(9 * 9 * 4, 255);
  data.fill(0, 0, 36);
  expect(edgeAlpha(data, 9, 9)).toEqual(data);
  for (let i = 36; i < data.length; i += 4) data.fill(60, i, i+3);
  data.fill(240, 48, 51);
  data.fill(240, 180, 183);
  const out = edgeAlpha(data, 9, 9);
  expect(out[51]).toBeLessThan(30);
  expect(out[183]).toBe(255);
  expect(out[55]).toBe(255);
});

test("Ảnh tướng giảm lớp trắng bán trong suốt quanh mép, giữ phần tóc sáng đục", () => {
  const width = 11;
  const pixels = Buffer.alloc(width * width * 4);
  const at = (x: number, y: number) => (y * width + x) * 4;
  for (let y = 2; y < 9; y++) {
    for (let x = 3; x < 9; x++) {
      const offset = at(x, y);
      const shade = x < 6 ? 215 : 60;
      pixels.set([shade, shade, shade, 255], offset);
    }
    pixels.set([235, 231, 227, 175], at(2, y));
    if (y >= 4 && y <= 6) pixels.set([60, 60, 60, 255], at(4, y));
  }
  const fringe = at(2, 5);
  const opaqueHair = at(3, 5);
  const cleaned = edgeAlpha(pixels, width, width);
  expect(cleaned[fringe + 3]).toBeLessThan(15);
  expect(cleaned[opaqueHair + 3]).toBe(255);
});
