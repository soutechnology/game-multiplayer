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
