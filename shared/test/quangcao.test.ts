import { describe, expect, it } from "vitest";
import { DEFAULT_FLAME_RULES, aidLeader, flamesToStudy, viewBag, grantView, leaderAid, newCamp, viewBlocked, viewsToday, chooseQuirk, resetBlocked, resetQuirks } from "@game/shared";

const DAY = 86_400_000;
const on = { ...DEFAULT_FLAME_RULES, bat: true };

describe("luật Lửa Thiêng", () => {
  it("trần ngày đặt lại sang ngày mới", () => {
    const now = Date.UTC(2027, 0, 10, 3);
    const camp = newCamp(now);
    for (let i = 0; i < on.toi_da_ngay; i++) expect(grantView(camp, now + i * 600_000, 1, on)).toBe(true);
    expect(grantView(camp, now + 3_600_000 * 2, 1, on)).toBe(false);
    expect(viewsToday(camp, now + DAY, 1)).toBe(0);
    expect(grantView(camp, now + DAY, 1, on)).toBe(true);
    expect(viewBlocked(camp, now + 2 * DAY, 1, { ...on, bat: false })).toContain("tắt");
  });

  it("tặng một thẻ và tài nguyên theo sản lượng nhưng không dưới mức tối thiểu, loại để 0 thì không tặng", () => {
    const now = Date.UTC(2027, 0, 10, 3);
    const camp = newCamp(now);
    expect(viewBag(camp, on)).toEqual(on.toi_thieu);
    camp.people = 1_000_000;
    expect(viewBag(camp, on).luong).toBeGreaterThan(on.toi_thieu.luong);
    expect(viewBag(camp, { ...on, san_xuat: { ...on.san_xuat, quang: 0 }, toi_thieu: { ...on.toi_thieu, quang: 0 } }).quang).toBeUndefined();
    const before = structuredClone(camp.leaders);
    grantView(camp, now, 1, on);
    expect(camp.flames.renameCards).toBe(1);
    expect(camp.leaders).toEqual(before);
    expect(camp.flames.held).toBe(on.lua);
  });

  it("đủ Lửa Thiêng thì đặt lại toàn bộ nét riêng và trả lại lượt đổi", () => {
    const now = Date.UTC(2027, 0, 10, 3);
    const camp = newCamp(now);
    expect(resetBlocked(camp, on)).toContain("chưa chọn");
    Object.assign(camp.craft.ranks, { hai_luom: 8, san_danh: 8 });
    chooseQuirk(camp, "bep_lua");
    chooseQuirk(camp, "ho_sau");
    chooseQuirk(camp, "mat_cu");
    for (let i = 0; i < 2; i++) grantView(camp, now + i * 600_000, 1, on);
    expect(resetBlocked(camp, on)).toBe("Còn thiếu 1 Lửa Thiêng.");
    grantView(camp, now + 1_200_000, 1, on);
    expect(resetBlocked(camp, on)).toBeNull();
    resetQuirks(camp, on);
    expect(camp.craft).toMatchObject({ quirks: [], swapped: false });
    expect(camp.flames.held).toBe(0);
  });

  it("hồi máu tướng theo phần thiếu, gọi lại tướng tử trận về cấp 1", () => {
    const now = Date.UTC(2027, 0, 10, 3);
    const camp = newCamp(now, "moc_khe", "kieu_thanh_moc");
    expect(leaderAid(camp, "kieu_thanh_moc", now, 1, on)).toBeNull();
    camp.leaders.owned.kieu_thanh_moc!.hp = { value: 30, at: now, rate: 0 };
    expect(leaderAid(camp, "kieu_thanh_moc", now, 1, on)).toEqual({ kind: "heal", cost: 7 });
    delete camp.leaders.owned.kieu_thanh_moc;
    camp.leaders.fallen.kieu_thanh_moc = { level: 20, at: now };
    expect(leaderAid(camp, "kieu_thanh_moc", now, 1, on)?.kind).toBe("revive");
    aidLeader(camp, "kieu_thanh_moc", now);
    expect(camp.leaders.owned.kieu_thanh_moc!.level).toBe(1);
    expect(camp.leaders.fallen.kieu_thanh_moc).toBeUndefined();
    expect(flamesToStudy(camp, on)).toBeGreaterThan(0);
  });
});
