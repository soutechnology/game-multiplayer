import { describe, expect, it } from "vitest";
import { cutBattle, type BattleResult } from "../src/battle.ts";

describe("dừng trận giữa chừng", () => {
  const full: BattleResult = { won: true, beats: 4, history: [[90, 75], [80, 50], [70, 25], [60, 0]], fallen: { "sao_vot:1": 40 }, left: 60, enemyLeft: 0, loss: 0.4, orders: [], rage: [], broke: [false, true] };
  it("chỉ tính phần đã đánh, không bên nào thắng", () => {
    expect(cutBattle(full, [100, 100], 0.5)).toMatchObject({ won: false, truce: true, beats: 2, left: 80, enemyLeft: 50, fallen: { "sao_vot:1": 20 } });
  });
  it("chưa đánh nhịp nào thì chưa ai mất gì", () => {
    expect(cutBattle(full, [100, 100], 0)).toMatchObject({ left: 100, enemyLeft: 100, fallen: {} });
  });
});
