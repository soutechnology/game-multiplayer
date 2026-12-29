import { expect, test } from "vitest";
import { dockFleet, homeDock, moorings } from "../src/game/dockFleet.ts";

test("bến chỉ đếm thuyền sẵn sàng và gộp các bậc của một loại", () => {
  expect(dockFleet({ "thuyen_khoet:1": 3, "thuyen_khoet:2": 2, "be_huc:1": 4, "sao_vot:1": 10, "be_lao:1": 0 }))
    .toEqual([["thuyen_khoet", 5], ["be_huc", 4]]);
  expect(dockFleet({ "sao_vot:1": 10 })).toEqual([]);
});

test("chọn một bến gần trại và chỉ rải thuyền trên nước", () => {
  const docks = [{ x: 3, y: 5 }, { x: 8, y: 7 }];
  expect(homeDock(docks, { x: 7, y: 7 })).toBe(docks[1]);
  expect(homeDock([], { x: 7, y: 7 })).toBeUndefined();
  const water = (x: number, y: number) => x >= 9 && y >= 8;
  const slots = moorings(8, 7, water);
  expect(slots).toHaveLength(3);
  expect(slots.every(({ x, y }) => water(x, y))).toBe(true);
  expect(moorings(0, 0, () => false)).toEqual([]);
});
