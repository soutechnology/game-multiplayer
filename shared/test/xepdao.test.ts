import { describe, expect, it } from "vitest";
import { countTroops, fullestSquad, squadProblem } from "../src/index.ts";

describe("xếp đầy đạo đi thu thập", () => {
  it("chọn ba binh chủng đông nhất, dù có loại bậc cao hơn mà ít người", () => {
    const squad = fullestSquad({ "vach_da:3": 5, "sao_vot:1": 90, "cung_bup:1": 80, "keo_luy:1": 70 }, 1_000);
    expect(squad).toEqual({ "sao_vot:1": 90, "cung_bup:1": 80, "keo_luy:1": 70 });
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
