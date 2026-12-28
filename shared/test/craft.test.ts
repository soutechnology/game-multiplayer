import { describe, expect, it } from "vitest";
import {
  CRAFTS, DEFAULT_CRAFT_RULES, QUIRKS, QUIRK_MARKS, QUIRK, SCALE_MARKS, applyCraftRules, buildingShare, campRow, campScale, carve, carveBlocked, catchUp, chooseQuirk, craftRules, doneToday, earn, findRegion, helpsLeft, housing, levelRow,
  markPrice, marksOf, NEED_DEED, newCamp, openQuirks, quirkBlocked, resplitBlocked, roughly, settle, worldDay, DEED_LIMIT, SETTINGS, fight,
} from "../src/index.ts";

const HOUR = 3_600_000;
const T0 = 1_800_000_000_000;
/** Trại đã qua ba ngày đầu, nên điểm không còn gấp đôi. */
const oldCamp = () => {
  const camp = newCamp(T0);
  camp.craft.doubleUntil = 0;
  return camp;
};

describe("điểm nghề", () => {
  it("100 điểm đầu trong ngày tính đủ, 100 điểm sau tính một nửa, rồi thôi. Sang ngày thì tính lại", () => {
    const camp = oldCamp();
    for (let i = 0; i < 25; i++) earn(camp, "thang_thu", 1);
    expect(camp.craft.points.san_danh).toBe(100);
    for (let i = 0; i < 25; i++) earn(camp, "thang_thu", 1);
    expect(camp.craft.points.san_danh).toBe(150);
    expect(earn(camp, "thang_thu", 1)).toBe(0);
    // Nghề khác có mức riêng.
    expect(earn(camp, "thu_thap", 1)).toBe(15);
    settle(camp, T0 + 24 * HOUR, true);
    expect(earn(camp, "thang_thu", 1)).toBe(4);
  });

  it("ba ngày đầu điểm gấp đôi, tính cả tốc độ chơi thử", () => {
    const camp = newCamp(T0);
    expect(earn(camp, "thu_thap", 1)).toBe(30);
    camp.at = T0 + DEED_LIMIT.doubleDays * 24 * HOUR;
    expect(earn(camp, "thu_thap", 1)).toBe(15);
    expect(newCamp(T0, "moc_khe", undefined, 72).craft.doubleUntil).toBe(T0 + HOUR);
  });

  it("việc chỉ tính một lần mỗi ngày thì lần sau không có điểm, và chỉ giúp được 10 lần", () => {
    const camp = oldCamp();
    expect(earn(camp, "giu_co", 1, { once: "co" })).toBe(10);
    expect(earn(camp, "giu_co", 1, { once: "co" })).toBe(0);
    expect(doneToday(camp, "co", 1)).toBe(true);
    for (let i = 0; i < 12; i++) earn(camp, "giup_dong_minh", 1);
    expect(camp.craft.points.quay_quan).toBe(20);
    expect(helpsLeft(camp, 1)).toBeLessThanOrEqual(0);
    settle(camp, T0 + 24 * HOUR, true);
    expect(doneToday(camp, "co", 1)).toBe(false);
    expect(helpsLeft(camp, 1)).toBe(10);
  });

  it("việc trong trại xong thì có điểm, mẻ nhỏ được ít, hủy hay chưa xong thì không", () => {
    const camp = oldCamp();
    const job = { startAt: T0, paid: {} };
    camp.jobs = [
      { ...job, id: "a", endAt: T0 + HOUR, kind: "build", building: "ruong" },
      { ...job, id: "b", endAt: T0 + HOUR, kind: "train", barracks: "trai_bo", branch: "vach_da", tier: 1, count: 5, part: 0.1 },
      { ...job, id: "c", endAt: T0 + 9 * HOUR, kind: "study" },
    ];
    settle(camp, T0 + 2 * HOUR, true);
    expect(camp.craft.points.che_tac).toBeCloseTo(21);
  });

  it("mỗi vùng đất chỉ được điểm lần đầu tới, vùng nhà thì không", () => {
    const camp = oldCamp();
    expect([findRegion(camp, "moc_khe", 1), findRegion(camp, "rung_san_ho", 1), findRegion(camp, "rung_san_ho", 1)]).toEqual([false, true, false]);
    expect(camp.craft.points.do_duong).toBe(20);
  });

  it("quản trị viên đổi được điểm, mức mỗi ngày và giá", () => {
    const camp = oldCamp();
    const base = markPrice(20, 1);
    try {
      applyCraftRules({ points: { ...DEFAULT_CRAFT_RULES.points, thu_thap: 40 }, daily: 50, markPoints: 2, markCost: 0.5 });
      expect([earn(camp, "thu_thap", 1), earn(camp, "thu_thap", 1)]).toEqual([40, 25]);
      expect(markPrice(20, 1).points / base.points).toBeCloseTo(2, 1);
      expect(markPrice(20, 1).cost.go! / base.cost.go!).toBeCloseTo(0.5, 2);
    } finally { applyCraftRules(DEFAULT_CRAFT_RULES); }
    expect(craftRules()).toBe(DEFAULT_CRAFT_RULES);
    expect(SETTINGS.nghe.parse(undefined)).toEqual(DEFAULT_CRAFT_RULES);
    // Bản lưu cũ thiếu một việc mới thì việc đó lấy số mặc định.
    expect(SETTINGS.nghe.parse({ ...DEFAULT_CRAFT_RULES, points: {} })).toEqual(DEFAULT_CRAFT_RULES);
  });
});

describe("Bậc Trại", () => {
  it("giá đúng bản thiết kế, tăng dần và dừng ở bậc 60", () => {
    const total = (m: number) => { const { points, cost } = markPrice(m - 1, 1); return [points, (cost.luong ?? 0) + (cost.go ?? 0) + 2 * (cost.da ?? 0)]; };
    expect(total(2)).toEqual([30, 504]);
    expect(total(6)).toEqual([30, 1_980]);
    expect(total(60)[0]).toBeCloseTo(1_029, -1);
    for (let m = 1; m < 60; m++) expect(markPrice(m, 1).points).toBeGreaterThanOrEqual(markPrice(m - 1, 1).points);
    expect(markPrice(75, 1)).toEqual(markPrice(60, 1));
  });

  it("vào muộn thì các bậc đầu được giảm, bậc cao thì không", () => {
    expect([catchUp(10, 11), catchUp(10, 12), catchUp(12, 12), catchUp(13, 12), catchUp(20, 58)]).toEqual([0, 0.6, 0.3, 0, 0.6]);
    expect(markPrice(5, 28).points).toBeLessThan(markPrice(5, 1).points);
    expect([worldDay(T0, T0), worldDay(T0 + 24 * HOUR, T0), worldDay(T0 + HOUR, T0, 48)]).toEqual([1, 2, 3]);
  });

  it("đủ điểm của nghề và đủ tài nguyên thì lên được, trại to theo tổng cấp nghề nào cũng vậy", () => {
    const camp = oldCamp();
    expect(carveBlocked(camp, "do_duong", 1)).toMatch(/30 điểm Dò đường/);
    camp.craft.points.do_duong = 40;
    expect(carveBlocked(camp, "do_duong", 1)).toBeNull();
    carve(camp, "do_duong", 1);
    expect(carveBlocked({ ...camp, craft: { ...camp.craft, points: { ...camp.craft.points, do_duong: 100 } } }, "do_duong", 1)).toBe(NEED_DEED);
    earn(camp, "vung_moi", 1);
    camp.craft.points.do_duong = 40;
    carve(camp, "do_duong", 1);
    expect([marksOf(camp), campScale(camp), camp.craft.points.do_duong]).toEqual([2, 2, 10]);
    earn(camp, "vung_moi", 1);
    camp.craft.points.do_duong = 1e6;
    camp.resources.go = 0;
    expect(carveBlocked(camp, "do_duong", 1)).toMatch(/tài nguyên/);
    camp.craft.ranks.do_duong = 20;
    expect(carveBlocked(camp, "do_duong", 1)).toMatch(/cao nhất/);
    for (const c of CRAFTS) camp.craft.ranks[c] = 20;
    expect(campRow(camp)).toEqual(levelRow(25));
    expect(SCALE_MARKS).toHaveLength(25);
  });

  it("chia lại phải giữ nguyên tổng và chỉ dành cho trại cũ", () => {
    const camp = oldCamp();
    Object.assign(camp.craft.ranks, { hai_luom: 4, san_danh: 4 });
    const split = { hai_luom: 0, san_danh: 0, che_tac: 0, do_duong: 0, quay_quan: 8 };
    expect(resplitBlocked(camp, split)).not.toBeNull();
    camp.craft.resplit = true;
    expect(resplitBlocked(camp, split)).toBeNull();
    expect(resplitBlocked(camp, { ...split, hai_luom: 1 })).toMatch(/đúng bằng 8/);
  });

  it("nhà cỡ nhỏ làm được một nửa, vừa ba phần tư, lớn thì đủ", () => {
    const camp = oldCamp();
    expect([0, 1, 2, 3].map((level) => { camp.buildings.kho.level = level; return buildingShare(camp, "kho"); })).toEqual([0, 0.5, 0.75, 1]);
  });
});

describe("nét riêng", () => {
  it("mỗi mốc có đúng ba nét, chọn một, đổi được một lần", () => {
    for (const m of QUIRK_MARKS) expect(QUIRKS.filter((q) => QUIRK[q].marks === m)).toHaveLength(3);
    const camp = oldCamp();
    expect(quirkBlocked(camp, "bep_lua")).toMatch(/Bậc Trại 5/);
    Object.assign(camp.craft.ranks, { hai_luom: 8, san_danh: 8 });
    expect(openQuirks(camp)).toEqual([5, 15]);
    const room = housing(camp);
    chooseQuirk(camp, "bep_lua");
    expect(housing(camp) / room).toBeCloseTo(1.05);
    expect(openQuirks(camp)).toEqual([15]);
    expect(quirkBlocked(camp, "ho_sau")).toBeNull();
    chooseQuirk(camp, "ho_sau");
    expect(camp.craft.quirks).toEqual(["ho_sau"]);
    expect(quirkBlocked(camp, "bep_lua")).toMatch(/một lần/);
    expect(quirkBlocked(camp, "mat_cu")).toBeNull();
  });

  it("Đánh úp và Lời thề giúp trong trận, số quân ước chừng làm tròn về 1, 2 hoặc 5", () => {
    const run = (extra: object) => fight({ troops: { "vach_da:1": 10_000 }, ...extra }, { troops: { "vach_da:1": 10_000 } }, undefined).enemyLeft;
    expect(run({ first: 0.03 })).toBeLessThan(run({}));
    expect([3, 14, 180, 3_200, 8_000].map(roughly)).toEqual([2, 10, 200, 2_000, 10_000]);
  });
});
