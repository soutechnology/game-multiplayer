import { describe, expect, it } from "vitest";
import { DEFAULT_FLAME_RULES, aidLeader, flamesToStudy, grantView, leaderAid, newCamp, viewBlocked, viewsToday } from "@game/shared";

const DAY = 86_400_000;
const on = { ...DEFAULT_FLAME_RULES, bat: true };

describe("luật Lửa Thiêng", () => {
  it("trần ngày đặt lại sang ngày mới, kho đầy thì thôi", () => {
    const now = Date.UTC(2027, 0, 10, 3);
    const camp = newCamp(now);
    for (let i = 0; i < on.toi_da_ngay; i++) expect(grantView(camp, now + i * 600_000, 1, on)).toBe(true);
    expect(grantView(camp, now + 3_600_000 * 2, 1, on)).toBe(false);
    expect(viewsToday(camp, now + DAY, 1)).toBe(0);
    expect(grantView(camp, now + DAY, 1, on)).toBe(true);
    camp.flames.held = on.kho - 1;
    expect(viewBlocked(camp, now + 2 * DAY, 1, on)).toContain("Kho");
    expect(viewBlocked(camp, now + 2 * DAY, 1, { ...on, bat: false })).toContain("tắt");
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
