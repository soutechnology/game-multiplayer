import { expect, test } from "vitest";
import { TIER, TIERS, beastReward, beastSide, countTroops, fight, troopKey, type BattleSide, type Troop } from "../src/index.ts";

test("bầy cấp cao thưởng nhiều hơn, lần đầu hạ được gấp đôi", () => {
  for (let level = 2; level <= 15; level++) expect(beastReward(level, false).trips).toBeGreaterThan(beastReward(level - 1, false).trips);
  expect(beastReward(4, true).trips).toBe(beastReward(4, false).trips * 2);
});

test("cùng số tài nguyên, lính bậc cao không thua lính bậc 1", () => {
  for (const branch of ["vach_da", "sao_vot", "cung_bup", "cuoi_gio"] as Troop[]) {
    for (const tier of TIERS.slice(1)) {
      const count = (t: (typeof TIERS)[number]) => Math.floor(180_000 / (TIER[t].food * 2 + TIER[t].flint));
      const low = fight({ troops: { [troopKey(branch, 1)]: count(1) } }, { troops: { [troopKey(branch, tier)]: count(tier) } }, undefined);
      expect(low.won).toBe(false);
    }
  }
});

test("số bị thương khớp với quân còn lại trên biểu đồ", () => {
  for (let count = 440; count <= 460; count++) {
    const result = fight({ troops: { "vach_da:1": count, "sao_vot:1": 7 } }, beastSide("cua_dat", 1), undefined);
    expect(count + 7 - countTroops(result.fallen)).toBe(result.history.at(-1)![0]);
  }
});

test("có hồi lính thì số bị thương cộng số hồi lại khớp với biểu đồ", () => {
  const lead = { chief: { id: "le_hai_trieu" as const, level: 40, skills: [5, 5, 5, 5], gear: {} }, beat: 1, bond: "cung" as const } as unknown as NonNullable<BattleSide["lead"]>;
  const result = fight({ troops: { "vach_da:1": 450, "keo_luy:1": 10 }, lead }, beastSide("cua_dat", 5), undefined);
  expect(result.revived).toBeGreaterThan(0);
  expect(460 - countTroops(result.fallen) - result.revived!).toBe(result.history.at(-1)![0]);
});
