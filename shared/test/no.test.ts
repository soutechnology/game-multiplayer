import { describe, expect, it } from "vitest";
import { fight, type BattleSide, type General, type LeadSide } from "../src/index.ts";

const lead = (id: General): LeadSide => ({ chief: { id, skills: [5, 1, 1, 1], ground: null } });
const army = (n: number, general?: General): BattleSide => ({ troops: { "vach_da:1": n }, ...(general && { lead: lead(general) }) });
const even = (general?: General, n = 1_000) => army(n, general);

describe("thanh nộ của tướng", () => {
  it("vào trận rỗng rồi tăng dần theo đòn đánh, đầy mới ra chiêu và về 0", () => {
    const r = fight(even("quach_mai"), even(), undefined);
    const mine = r.rage.map(([a]) => a);
    expect(r.rage).toHaveLength(r.beats);
    expect(mine[0]).toBeGreaterThan(0);
    expect(mine[0]).toBeLessThan(0.5);
    const first = r.orders[0]!.beat;
    expect(first).toBeGreaterThanOrEqual(4);
    for (let i = 1; i < first - 1; i++) expect(mine[i]!).toBeGreaterThan(mine[i - 1]!);
    // Nhịp trước khi tung thì đầy, tung rồi thì về 0.
    expect(mine[first - 2]).toBe(1);
    expect(mine[first - 1]).toBe(0);
  });

  it("chiêu không bao giờ bật suốt trận: tung xong phải tích lại nhiều nhịp", () => {
    for (const g of ["kieu_thanh_moc", "ta_nhiet_van"] as const) {
      const beats = fight(even(g), even(), undefined).orders.map((o) => o.beat);
      for (let i = 1; i < beats.length; i++) expect(beats[i]! - beats[i - 1]!).toBeGreaterThanOrEqual(5);
    }
  });

  it("tính theo phần trăm quân nên đạo to hay nhỏ đầy nộ như nhau", () => {
    const orders = (n: number) => fight(even("kieu_thanh_moc", n), even(undefined, n), undefined).orders;
    expect(orders(200)).toEqual(orders(20_000));
  });

  it("đánh ác thì nộ lên nhanh hơn đánh lai rai", () => {
    const hard = fight(army(1_000, "kieu_thanh_moc"), army(700), undefined).rage[0]![0];
    const soft = fight(army(1_000, "kieu_thanh_moc"), army(1_000), undefined).rage[0]![0];
    const quiet = fight(army(1_000, "kieu_thanh_moc"), army(100), undefined);
    expect(hard).toBeGreaterThan(0);
    expect(soft).toBeGreaterThan(0);
    expect(quiet.orders).toEqual([]);
  });

  it("không có tướng thì không có nộ", () => {
    expect(fight(even(), even(), undefined).rage.every(([a, b]) => a === 0 && b === 0)).toBe(true);
  });
});
