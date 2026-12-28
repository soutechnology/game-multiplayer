import { afterEach, expect, test } from "vitest";
import { DEFAULT_SUPPLY, SETTINGS, applySupply, carryPoints, newCamp, ratesPerHour, marchPace, rewardBag, tripsToBag } from "@game/shared";

afterEach(() => applySupply(DEFAULT_SUPPLY));

const camp = () => newCamp(0);

test("mặc định không đổi số nào", () => {
  expect(SETTINGS.tai_nguyen.parse(undefined)).toEqual(DEFAULT_SUPPLY);
  expect(rewardBag(camp(), 1)).toEqual(tripsToBag(camp(), 1));
});

test("tỷ lệ áp vào sản xuất, chuyến đi mỏ, phần thưởng và quà người mới, không áp vào giá", () => {
  const before = { camp: camp(), made: ratesPerHour(camp()).income, carry: carryPoints(camp(), { "cung_bup:1": 1_000 }), bag: rewardBag(camp(), 1), price: tripsToBag(camp(), 1) };
  applySupply({ ...DEFAULT_SUPPLY, san_xuat: { luong: 1, go: 0.5, da: 1, quang: 1 }, khai_thac: 0.5, thuong: 0.5, khoi_dau: 0.5, di_duong: 0.4 });
  expect(marchPace(1)).toBeCloseTo(0.4);
  const made = ratesPerHour(before.camp).income;
  expect(made.go).toBeCloseTo(before.made.go / 2);
  expect(made.luong).toBeCloseTo(before.made.luong);
  expect(carryPoints(before.camp, { "cung_bup:1": 1_000 })).toBe(before.carry / 2);
  expect(rewardBag(before.camp, 1).go).toBeCloseTo(before.bag.go! / 2, -1);
  expect(tripsToBag(before.camp, 1)).toEqual(before.price);
  expect(camp().resources.go).toBe(before.camp.resources.go / 2);
});

test("ngoài khoảng cho phép thì bị từ chối", () => {
  expect(SETTINGS.tai_nguyen.safeParse({ ...DEFAULT_SUPPLY, thuong: 0 }).success).toBe(false);
  expect(SETTINGS.tai_nguyen.safeParse({ ...DEFAULT_SUPPLY, khai_thac: 4 }).success).toBe(false);
});
