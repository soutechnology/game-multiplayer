import { describe, expect, it } from "vitest";
import {
  BUILDINGS, GEMS, LOOT, SETTINGS, SIEGE, breachSeconds, campRow, dropShield, gatherBonus, levelRow, maxSize, minePoints, newCamp, newbieDays, nextWindow, bagPoints, ratesPerHour, razeCamp, ringAt, safeStock, safeUntil, takeGems, plunderBag, upgradeBlocked, upgradePrice, vaultHold, VAULT, POINTS,
} from "../src/index.ts";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const T0 = 1_800_000_000_000;
function bigCamp() {
  const camp = newCamp(T0);
  for (const b of BUILDINGS) camp.buildings[b].level = maxSize(b);
  // Bậc Trại 22 là trại cỡ 12.
  Object.assign(camp.craft.ranks, { che_tac: 11, do_duong: 11 });
  camp.resources = { luong: 900_000, go: 900_000, da: 900_000, quang: 90_000 };
  return camp;
}

describe("vùng giữa", () => {
  it("chia ba vành, càng vào sâu mỏ càng nhiều", () => {
    expect([[480, 0], [469, 0], [294, 0], [0, 119]].map(([x, y]) => ringAt(x!, y!))).toEqual([null, "bien_vien", "day_can", "ron_nuoc"]);
    expect(minePoints("bien_vien", 3)).toBeLessThan(minePoints("day_can", 3));
    expect(minePoints("day_can", 3)).toBeLessThan(minePoints("ron_nuoc", 3));
  });

  it("vùng giữa không có loại tài nguyên mạnh hay yếu riêng", () => {
    const camp = newCamp(T0);
    expect(gatherBonus(camp, "hai_luom", null, "da")).toBe(gatherBonus(camp, "hai_luom", null, "quang"));
  });

  it("Ngọc Triều có mức trần mỗi tuần", () => {
    const camp = newCamp(T0);
    expect(takeGems(camp, GEMS.perWeek - 1, T0, 1)).toBe(GEMS.perWeek - 1);
    expect(takeGems(camp, 5, T0, 1)).toBe(1);
    expect(takeGems(camp, 5, T0 + 7 * DAY, 1)).toBe(5);
    expect(camp.gems).toBe(GEMS.perWeek + 5);
  });
});

describe("bảo vệ người mới", () => {
  it("một nửa tuổi máy chủ, có mức thấp nhất và cao nhất tùy cấu hình", () => {
    const usual = SETTINGS.bao_ve_nguoi_moi.parse(undefined);
    expect([0, 4, 10, 100].map((d) => newbieDays(d, usual))).toEqual([3, 3, 5, 50]);
    expect(newbieDays(100, { share: 0.5, minDays: 3, maxDays: 14 })).toBe(14);
    expect(newbieDays(100, { share: 0, minDays: 0, maxDays: null })).toBe(0);
  });

  it("tự đi đánh thì mất cả bảo vệ người mới lẫn khiên", () => {
    const { war } = newCamp(T0);
    Object.assign(war, { newbieUntil: T0 + DAY, shieldUntil: T0 + HOUR });
    dropShield(war, T0);
    expect(safeUntil(war)).toBe(T0);
  });
});

describe("vây trại", () => {
  it("Giờ Chiến là 19 đến 22 giờ Việt Nam, thứ Ba, thứ Năm và Chủ nhật", () => {
    let at = T0;
    const days = [];
    for (let i = 0; i < 3; i++) {
      const { opensAt, closesAt } = nextWindow(at);
      const local = new Date(opensAt + 7 * HOUR);
      expect(local.getUTCHours()).toBe(19);
      expect(closesAt - opensAt).toBe(3 * HOUR);
      days.push(local.getUTCDay());
      at = closesAt;
    }
    expect(days.sort()).toEqual([0, 2, 4]);
    // Chơi thử nhanh thì khung tới sớm và ngắn theo cùng tỷ lệ.
    const fast = nextWindow(T0, 60);
    expect(fast.opensAt - T0).toBeLessThan((3 * DAY) / 60);
    expect((fast.closesAt - fast.opensAt) / HOUR).toBeCloseTo(3 / 60, 3);
  });

  it("một đạo đầy phá rào cùng cấp trong hai phút rưỡi, quân ít thì lâu hơn", () => {
    const { capacity } = levelRow(10);
    expect(breachSeconds({ "vach_da:1": capacity }, capacity, 1)).toBeCloseTo(SIEGE.wallBeats * SIEGE.beatSeconds);
    expect(breachSeconds({ "vach_da:1": capacity / 2 }, capacity, 0.5)).toBeCloseTo(SIEGE.wallBeats * SIEGE.beatSeconds);
    expect(breachSeconds({ "quang_lua:1": capacity }, capacity, 1)).toBeLessThan(breachSeconds({ "vach_da:1": capacity }, capacity, 1));
  });

  it("bị chiếm thì bãi sản xuất còn một nửa", () => {
    const camp = bigCamp();
    const before = ratesPerHour(camp).income.quang;
    camp.war.occupied = true;
    camp.people = 0;
    const half = ratesPerHour(camp).income.quang;
    camp.war.occupied = false;
    expect(half * 2).toBeCloseTo(ratesPerHour(camp).income.quang);
    expect(before).toBeGreaterThan(half);
  });

  it("hủy trại: nhà về cỡ nhỏ và mất tối đa ba chuyến, giữ quân, Bậc Trại, bậc lính, phần trong Hố Trữ; xây lại rẻ và nhanh hơn", () => {
    const camp = bigCamp();
    camp.tier = 3;
    camp.gems = 9;
    const [troops, kept, before] = [{ ...camp.troops }, safeStock(camp, "da"), structuredClone(camp)];
    const lost = razeCamp(camp, T0, 1);
    expect(bagPoints(lost)).toBeLessThanOrEqual(levelRow(12).trip * LOOT.razeTrips);
    expect(bagPoints(lost)).toBeGreaterThan(levelRow(12).trip * (LOOT.razeTrips - 0.1));
    expect(camp.resources.da).toBeGreaterThanOrEqual(kept);
    expect(camp).toMatchObject({ troops, tier: 3, gems: 9 });
    expect(BUILDINGS.every((b) => camp.buildings[b].level === 1)).toBe(true);
    expect(campRow(camp)).toEqual(levelRow(12));

    // Cỡ từng có thì nới lại được ngay.
    camp.craft.ranks = { hai_luom: 0, san_danh: 0, che_tac: 0, do_duong: 0, quay_quan: 0 };
    expect(upgradeBlocked(camp, "trai_ky")).toBeNull();
    camp.craft.ranks = before.craft.ranks;
    before.buildings.ruong.level = 1;
    const [cheap, full] = [upgradePrice(camp, "ruong", "hai_luom"), upgradePrice(before, "ruong", "hai_luom")];
    expect(cheap.cost.go! / full.cost.go!).toBeCloseTo(SIEGE.rebuildCost, 2);
    expect(cheap.seconds / full.seconds).toBeCloseTo(SIEGE.rebuildTime, 1);
  });

  it("Hố Trữ: trại nhỏ giữ 2 chuyến, trại lớn giữ nửa giá một mốc Bậc Trại", () => {
    const camp = bigCamp();
    camp.buildings.kho.level = 3;
    expect(vaultHold(camp, "go", 1)).toBe(levelRow(12).trip * VAULT.trips);
    Object.assign(camp.craft.ranks, { hai_luom: 12, san_danh: 12, che_tac: 12, do_duong: 12, quay_quan: 12 });
    const { trip, food, stone } = levelRow(25);
    expect(vaultHold(camp, "go", 1)).toBe(food * VAULT.price);
    expect(vaultHold(camp, "da", 1)).toBe(stone * VAULT.price);
    expect(vaultHold(camp, "quang", 0.5)).toBe((trip * VAULT.trips) / POINTS.quang / 2);
  });

  it("cướp trại lấy vừa sức chở, chia đều theo phần nằm ngoài Hố Trữ, không đụng vào Hố", () => {
    const camp = bigCamp();
    const small = plunderBag(camp, 10_000);
    expect(bagPoints(small)).toBeGreaterThan(9_900);
    expect(bagPoints(small)).toBeLessThanOrEqual(10_000);
    const all = plunderBag(camp, Number.MAX_SAFE_INTEGER);
    expect(all.go).toBe(Math.floor(900_000 - safeStock(camp, "go")));
  });
});
