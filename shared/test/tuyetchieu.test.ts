import { describe, expect, it } from "vitest";
import { GENERAL, GENERALS, fight, readTuning, type BattleSide, type General } from "../src/index.ts";

const lead = (id: General) => ({ chief: { id, level: 40, skills: [5, 5, 5, 5], gear: {} }, bond: "cung" }) as unknown as NonNullable<BattleSide["lead"]>;
const army = (id?: General): BattleSide => ({ troops: { "vach_da:1": 500 }, ...(id && { lead: lead(id) }) });
const lost = (side: BattleSide["troops"] | object) => Object.values(side as Record<string, number>).reduce((a, b) => a + b, 0);

describe("mỗi tướng đúng một tuyệt chiêu trong trận", () => {
  it("tướng nào cũng ra chiêu bằng thanh nộ, kể cả trận vừa bắt đầu", () => {
    for (const g of GENERALS) {
      expect(GENERAL[g].beats, g).toBeGreaterThan(0);
      expect(fight(army(g), army(), "dong_co").orders.some((o) => o.side === 0 && o.general === g && o.beat === 1), g).toBe(true);
    }
  });
  it("Thúc Gió đánh mạnh hơn nên địch gục nhiều hơn", () => {
    const plain = fight(army(), army(), "dong_co"), cast = fight(army("ma_phi_van"), army(), "dong_co");
    expect(cast.history[0]![1]).toBeLessThan(plain.history[0]![1]);
  });
  it("Đèn Về dựng lính gục dậy ngay trong trận", () => {
    const plain = fight(army(), army(), "dong_co"), cast = fight(army("le_hai_trieu"), army(), "dong_co");
    expect(cast.history[0]![0]).toBeGreaterThan(plain.history[0]![0]);
  });
  it("kỹ năng nền cũ vẫn còn: Lê Hải Triều hồi lính sau trận", () => {
    const cast = fight(army("le_hai_trieu"), army(), "dong_co");
    expect(lost(cast.fallen)).toBeLessThan(500 - cast.history.at(-1)![0]);
  });
  it("bản chỉ số đã lưu từ trước (0 nhịp) không tắt mất chiêu mới", () => {
    const t = readTuning({ leader: { ma_phi_van: { power: 0.3, beats: 0 } } });
    expect(t.leader.ma_phi_van).toEqual({ power: GENERAL.ma_phi_van.power, beats: GENERAL.ma_phi_van.beats });
  });
});
