import { describe, expect, it } from "vitest";
import { campRow, carryPoints, countTroops, fullestSquad, newCamp, squadProblem, strongestSquad } from "../src/index.ts";

describe("xếp đầy đạo đi thu thập", () => {
  it("lấy hết loại chở khỏe trước, rồi loại khác cho đầy đạo", () => {
    const squad = fullestSquad({ "cung_bup:1": 500, "keo_luy:1": 70, "cuoi_mai:1": 60, "vach_da:1": 50, "sao_vot:1": 40 }, 300);
    expect(squad).toEqual({ "keo_luy:1": 70, "cung_bup:1": 170, "cuoi_mai:1": 60 });
  });

  it("chưa đủ đầy thì tổ hợp tổng sức chở lớn nhất thắng", () => {
    const squad = fullestSquad({ "vach_da:3": 5, "sao_vot:1": 90, "cung_bup:1": 80, "keo_luy:1": 70 }, 1_000);
    expect(squad).toEqual({ "keo_luy:1": 70, "sao_vot:1": 90, "cung_bup:1": 80 });
  });

  it("gộp các bậc của cùng một binh chủng và không vượt sức chứa", () => {
    const squad = fullestSquad({ "sao_vot:1": 60, "sao_vot:2": 60, "vach_da:1": 100 }, 150);
    expect(countTroops(squad)).toBe(150);
    expect(squadProblem(squad)).toBeNull();
  });

  it("đánh cá thì xếp Thuyền Khoét trước", () => {
    const squad = fullestSquad({ "thuyen_khoet:1": 40, "be_lao:1": 100 }, 100, { branch: "thuyen_khoet", gain: 0.25 });
    expect(squad).toEqual({ "thuyen_khoet:1": 40, "be_lao:1": 60 });
  });

  it("không có lính thì để trống", () => {
    expect(fullestSquad({}, 100)).toEqual({});
  });
});

describe("sức chở", () => {
  it("không loại nào chở ít hơn lính thường, và không đạo nào quá một chuyến", () => {
    const camp = newCamp(0);
    const { capacity, trip } = campRow(camp);
    expect(carryPoints(camp, { "cung_bup:1": capacity })).toBe(trip);
    expect(carryPoints(camp, { "keo_luy:1": capacity })).toBe(trip);
    expect(carryPoints(camp, { "keo_luy:1": capacity / 2 })).toBeGreaterThan(carryPoints(camp, { "cung_bup:1": capacity / 2 }));
  });
});

describe("xếp đạo đi đánh", () => {
  it("lính bậc cao vào trước, kể cả loại ít người", () => {
    const squad = strongestSquad({ "vach_da:3": 30, "sao_vot:1": 500, "cung_bup:2": 40, "keo_luy:1": 70 }, 100);
    expect(squad).toEqual({ "vach_da:3": 30, "cung_bup:2": 40, "sao_vot:1": 30 });
  });

  it("chỉ ba binh chủng, chọn tổ hợp tổng lực chiến lớn nhất", () => {
    const squad = strongestSquad({ "vach_da:5": 30, "sao_vot:1": 90, "cung_bup:1": 80, "keo_luy:1": 70 }, 1_000);
    expect(squad).toEqual({ "vach_da:5": 30, "sao_vot:1": 90, "cung_bup:1": 80 });
  });

  it("cùng lực chiến thì loại khắc đối thủ vào trước", () => {
    const squad = strongestSquad({ "sao_vot:1": 100, "cung_bup:1": 100 }, 100, (key) => (key === "cung_bup:1" ? 2 : 1));
    expect(squad).toEqual({ "cung_bup:1": 100 });
  });
});
