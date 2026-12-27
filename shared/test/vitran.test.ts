import { expect, test } from "vitest";
import { BATTLE, battleEnd, beastSide, fight, lossReason, troopKey } from "../src/index.ts";

test("thua vì mất quá nửa quân thì nhật ký nói là vỡ trận", () => {
  const result = fight({ troops: { [troopKey("vach_da", 1)]: 30 } }, beastSide("cua_dat", 5), undefined);
  expect(result.won).toBe(false);
  expect(result.broke[0]).toBe(true);
  expect(result.left).toBeGreaterThan(0);
  const end = battleEnd(result);
  expect(end.loss).toBeGreaterThanOrEqual(100 * (1 - BATTLE.breakAt));
  expect(lossReason(end)).toContain(`quân bạn đã mất ${end.loss}%`);
  expect(lossReason(end, true)).toContain("tướng đã mất");
});

test("hết số nhịp mà chưa bên nào vỡ thì nói là chưa phá được đối thủ", () => {
  const stalled = fight({ troops: { [troopKey("vach_da", 1)]: 100 }, power: 0.01 }, { troops: { [troopKey("vach_da", 1)]: 100 }, power: 0.01 }, undefined);
  expect(stalled).toMatchObject({ won: false, beats: BATTLE.maxBeats, broke: [false, false] });
  expect(lossReason(battleEnd(stalled))).toContain("chưa phá được đối thủ");
});
