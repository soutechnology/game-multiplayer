import { describe, expect, it } from "vitest";
import { RAGE_BEATS, fight, rageAt, type BattleSide, type General, type LeadSide } from "../src/index.ts";

const lead = (id: General): LeadSide => ({ chief: { id, skills: [5, 1, 1, 1], ground: null } });
/** Hai đạo khiên ngang nhau thì đánh đủ mười nhịp. */
const even = (general?: General): BattleSide => ({ troops: { "vach_da:1": 1_000 }, ...(general && { lead: lead(general) }) });
const beatsOf = (general: General) => fight(even(general), even(), undefined).orders.map((o) => o.beat);

describe("thanh nộ của tướng", () => {
  it("đầy sau vài nhịp đánh thì tướng tự ra lệnh, hết lệnh lại tích tiếp", () => {
    expect(RAGE_BEATS).toBe(2);
    // Mưa Lá kéo dài 2 nhịp: nhịp 3-4, tích lại 5-6, rồi 7-8, tích lại 9-10.
    expect(beatsOf("kieu_thanh_moc").slice(0, 2)).toEqual([3, 7]);
    // Đá Dồn chỉ 1 nhịp nên ra được nhiều lần hơn.
    expect(beatsOf("dinh_lac_nham").slice(0, 3)).toEqual([3, 6, 9]);
  });

  it("lệnh chỉ có tác dụng trong những nhịp nộ vừa đầy", () => {
    const plain = fight(even(), even(), undefined).history;
    const led = fight(even("do_thach_kien"), even(), undefined).history;
    const lost = (h: [number, number][], beat: number) => (beat ? h[beat - 1]![0] : 1_000) - h[beat]![0];
    // So phần gục trên số quân địch còn lại đầu nhịp đó.
    const rate = (h: [number, number][], beat: number) => lost(h, beat) / (beat ? h[beat - 1]![1] : 1_000);
    expect(rate(led, 0)).toBeCloseTo(rate(plain, 0), 2);
    expect(rate(led, 2)).toBeLessThan(rate(plain, 2) * 0.9);
    expect(rate(led, 4)).toBeCloseTo(rate(plain, 4), 2);
  });

  it("trận xong trước khi nộ đầy thì chưa ra lệnh", () => {
    const quick = fight(even("kieu_thanh_moc"), { troops: { "vach_da:1": 50 } }, undefined);
    expect(quick.beats).toBeLessThanOrEqual(RAGE_BEATS);
    expect(quick.orders).toEqual([]);
  });

  it("thanh nộ đầy dần, rồi vơi dần trong lúc lệnh còn hiệu lực", () => {
    expect(rageAt(0, 2)).toEqual({ fill: 0, casting: false });
    expect(rageAt(1, 2)).toEqual({ fill: 0.5, casting: false });
    expect(rageAt(2, 2)).toEqual({ fill: 1, casting: true });
    expect(rageAt(3, 2)).toEqual({ fill: 0.5, casting: true });
    expect(rageAt(5, 2)).toEqual({ fill: 0.5, casting: false });
  });
});
