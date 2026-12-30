import { describe, expect, it } from "vitest";
import {
  BOSS, BOSSES, BOSS_RULE, ROAM, gameDay, nextBosses, roamSlots, SETTINGS, averageStrength, bossBeat, bossDown, bossEarned, bossForecast, bossLeft, bossSlots, bossSupplied, facesNeeded, heardAll, legsLeft, newBossFight, openFace, serverWeek, tideOf,
  type BossFight, type BossSquad,
} from "../src/index.ts";

const MINUTE = 60_000;
const START = 1_800_000_000_000;
const squad = (face = 0, rate = 1, more: Partial<BossSquad> = {}): BossSquad => ({ face, rate, rest: false, online: true, ...more });
/** Đánh từng nhịp một giây cho tới khi hạ được hoặc hết giờ. Trả về số phút. */
function play(fight: BossFight, squads: (minute: number) => BossSquad[], limit = 40): number {
  const dt = 1 / 60;
  for (let i = 0; i < limit * 60; i++) if (bossBeat(fight, squads(i * dt), START + i * 1_000, dt, 1)) return i * dt;
  return Infinity;
}
const crowd = (n: number, face: (i: number) => number = () => 0) => Array.from({ length: n }, (_, i) => squad(face(i)));

describe("lịch trùm", () => {
  it("mỗi trùm một thứ Bảy, cách nhau hai tuần, mở lúc 12:00, 20:00 và 22:00 giờ Việt Nam", () => {
    // Mở máy chủ lúc 9 giờ sáng thứ Hai, giờ Việt Nam.
    const opened = Date.UTC(2026, 11, 28, 2);
    const slots = bossForecast(opened, opened, 1, [12, 20, 22], 99).filter((s) => s.at < opened + 70 * 24 * 60 * MINUTE);
    expect(slots.map((s) => s.boss)).toEqual(BOSSES.flatMap((b) => [b, b, b]));
    for (const { at, week } of slots) {
      const local = new Date(at + 7 * 60 * MINUTE);
      expect(local.getUTCDay()).toBe(6);
      expect([12, 20, 22]).toContain(local.getUTCHours());
      expect(serverWeek(at, opened, 1)).toBe(week);
    }
    // Ngày 13, 27, 41, 55, 69 của kịch bản.
    const days = slots.filter((_, i) => i % 3 === 0).map((s) => Math.floor((s.at - opened) / (24 * 60 * MINUTE)) + 1);
    expect(days).toEqual([13, 27, 41, 55, 69]);
    expect(bossSlots(3, opened, 1, [12])).toEqual([]);
  });

  it("giờ mở phải khác nhau và nằm trong ngày", () => {
    expect(SETTINGS.trum.parse(undefined)).toEqual({ bat: true, gio: [12, 20, 22], gio_dao: [12, 20], mau: 1, ti_le: { tot: 0.3, quy: 0.1 } });
    for (const gio of [[], [20, 12], [12, 12], [24], [12.5]]) expect(SETTINGS.trum.safeParse({ bat: true, gio, mau: 1 }).success).toBe(false);
  });
});

describe("luật từng trùm", () => {
  it("đủ người dự kiến, đánh đúng cách thì hạ được mỗi trùm trước khi hết giờ", () => {
    for (const boss of BOSSES) {
      const fight = newBossFight(boss, 12, 1);
      const minute = play(fight, (m) => {
        const now = START + m * MINUTE;
        const tide = tideOf(fight);
        if (boss === "nguoi_giu_day") return crowd(12, () => (tide === "xoay" ? openFace(fight, now, 1) : 0)).map((s) => ({ ...s, rest: tide === "dung" }));
        return crowd(12, (i) => i % BOSS[boss].faces.length);
      });
      expect(minute, boss).toBeGreaterThan(15);
      expect(minute, boss).toBeLessThan(BOSS_RULE.lasts);
    }
  });

  it("giáp tượng chỉ vỡ khi ba mặt cùng bị đánh, vùng ít người thì cần ít mặt hơn", () => {
    const [front, all] = [newBossFight("tuong_canh_nut", 9, 1), newBossFight("tuong_canh_nut", 9, 1)];
    play(front, () => crowd(9), 5);
    play(all, () => crowd(9, (i) => i % 3), 5);
    expect((1 - bossLeft(all)) / (1 - bossLeft(front))).toBeCloseTo(1 / BOSS_RULE.armor, 1);
    expect(facesNeeded(newBossFight("tuong_canh_nut", 1, 1))).toBe(1);
  });

  it("cua gãy từng chân rồi mới tới thân", () => {
    const fight = newBossFight("cua_ganh_cho", 1, 1);
    expect(legsLeft(fight)).toBe(4);
    play(fight, () => [squad(0, 3)], 5.1);
    expect(legsLeft(fight)).toBe(1);
    expect(fight.hp.at(-1)).toBe(fight.max.at(-1));
  });

  it("tướng bùn ngã một mình quá 60 giây thì đứng dậy, ngã gần nhau thì thua hẳn", () => {
    const alone = newBossFight("song_tuong_bun", 2, 1);
    alone.hp[0] = 1;
    expect(play(alone, () => [squad(0)], 1.5)).toBe(Infinity);
    expect(alone.hp[0]).toBe(0);
    play(alone, () => [], 1.1);
    // Một phút sau khi ngã mà tướng kia còn đứng.
    bossBeat(alone, [], START + 5 * MINUTE, 0, 1);
    expect(alone.hp[0]).toBeCloseTo(alone.max[0]! * BOSS_RULE.rise);
    const both = newBossFight("song_tuong_bun", 2, 1);
    both.hp = [1, 1.5];
    expect(play(both, () => [squad(0), squad(1)], 3)).toBeCloseTo(1.5, 1);
  });

  it("Người Giữ Đáy: tiếp tế hạ nước, đánh sai mặt lúc nước xoáy thì yếu, ngừng tay đủ 60 giây thì nghe trọn lời kể", () => {
    const fight = newBossFight("nguoi_giu_day", 4, 1);
    play(fight, () => crowd(1), 3);
    const { water } = fight;
    expect(water).toBeCloseTo(0.6, 1);
    bossSupplied(fight);
    expect(fight.water).toBeCloseTo(water - BOSS_RULE.dike / 4);

    const swirl = () => Object.assign(newBossFight("nguoi_giu_day", 4, 1), { swirlAt: START, hp: [60] });
    const [right, wrong] = [swirl(), swirl()];
    play(right, () => crowd(4, () => 0), 0.9);
    play(wrong, () => crowd(4, () => 1), 0.9);
    expect((60 - wrong.hp[0]!) / (60 - right.hp[0]!)).toBeCloseTo(BOSS_RULE.wrong);

    const still = () => Object.assign(newBossFight("nguoi_giu_day", 4, 1), { swirlAt: START, stillAt: START, hp: [35] });
    const [listened, half, deaf] = [still(), still(), still()];
    expect(play(listened, () => crowd(4).map((s) => ({ ...s, rest: true })))).toBeCloseTo(1, 1);
    expect(heardAll(listened)).toBe(true);
    // Người đang vắng mặt không cản những người còn lại.
    expect(play(half, () => [squad(0, 1, { rest: true }), squad(0, 1, { online: false }), squad(0, 1, { online: false })])).toBeCloseTo(1, 1);
    expect(play(deaf, () => crowd(4))).toBeGreaterThan(5);
    expect(bossDown(deaf)).toBe(true);
    expect(heardAll(deaf)).toBe(false);
  });

  it("tiếp tế không tự hạ gục trùm; trùm rút đi thì cần 5 phút hoặc 3 chuyến, hạ được thì ai góp sức cũng có thưởng", () => {
    for (const boss of BOSSES) {
      const fight = newBossFight(boss, 1, 0.05);
      for (let i = 0; i < 50; i++) bossSupplied(fight);
      expect(bossDown(fight), boss).toBe(false);
    }
    expect([{ minutes: 5, trips: 0 }, { minutes: 0, trips: 3 }, { minutes: 4.9, trips: 2 }].map((p) => bossEarned(p, false))).toEqual([true, true, false]);
    expect([{ minutes: 0.1, trips: 0 }, { minutes: 0, trips: 1 }, { minutes: 0, trips: 0 }].map((p) => bossEarned(p, true))).toEqual([true, true, false]);
  });

  it("mốc sức là trung bình của máy chủ, người quá mạnh chỉ tính tới một mức, người chưa có quân thì bỏ qua", () => {
    expect(averageStrength([100, 200, 600, 0])).toBe(300);
    expect(averageStrength([100, 100, 100, 100, 1_000_000])).toBe((400 + 100 * BOSS_RULE.player) / 5);
    expect(averageStrength([])).toBe(1);
  });
});

describe("trùm dạo", () => {
  const opened = Date.UTC(2026, 0, 5, 3);
  const setting = SETTINGS.trum.parse(undefined);

  it("ngày nào cũng ra hai giờ, mỗi giờ một con vòng ngoài một con vành sâu, trừ ngày đã có trùm thứ Bảy", () => {
    const first = gameDay(opened, 1);
    const days = Array.from({ length: 70 }, (_, i) => roamSlots(first + i, opened, 1, setting.gio_dao));
    const busy = new Set(bossForecast(opened, opened, 1, [12], 99).map((s) => gameDay(s.at, 1)));
    days.forEach((slots, i) => expect(slots.length).toBe(busy.has(first + i) ? 0 : 4));
    expect(new Set(days.flat().map((s) => s.boss))).toEqual(new Set([...ROAM.bosses, ...ROAM.inner]));
    expect(new Set(days.flat().map((s) => s.key)).size).toBe(days.flat().length);
    for (const s of days.flat()) expect(gameDay(s.at, 1)).toBe(Number(s.key.split(":")[1]));
  });

  it("lượt tới gộp cả hai loại theo thứ tự giờ; để trống giờ thì tắt", () => {
    const next = nextBosses(opened, opened, 1, setting);
    expect(next.map((s) => s.mini)).toEqual([true, true, true]);
    expect(next.map((s) => s.at)).toEqual([...next.map((s) => s.at)].sort((a, b) => a - b));
    expect(roamSlots(gameDay(opened, 1), opened, 1, [])).toEqual([]);
  });
});
