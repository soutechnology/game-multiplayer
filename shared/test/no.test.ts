import { describe, expect, it } from "vitest";
import { RAGE_BEATS, RAGE_OPENING, fight, rageAt, type BattleSide, type General, type LeadSide } from "../src/index.ts";

const lead = (id: General): LeadSide => ({ chief: { id, skills: [5, 1, 1, 1], ground: null } });
/** Hai đạo khiên ngang nhau thì đánh đủ mười nhịp. */
const even = (general?: General): BattleSide => ({ troops: { "vach_da:1": 1_000 }, ...(general && { lead: lead(general) }) });
const beatsOf = (general: General) => fight(even(general), even(), undefined).orders.map((o) => o.beat);

describe("thanh nộ của tướng", () => {
  it("đầu trận đầy sẵn nên tướng ra lệnh ngay nhịp 1, nộ về 0 rồi tích tiếp qua từng nhịp", () => {
    expect(RAGE_BEATS).toBe(2);
    // Kể cả lúc lệnh còn hiệu lực nộ vẫn tích, nên cứ 2 nhịp lại ra lệnh một lần.
    expect(beatsOf("kieu_thanh_moc").slice(0, 4)).toEqual([1, 3, 5, 7]);
    expect(beatsOf("dinh_lac_nham").slice(0, 4)).toEqual([1, 3, 5, 7]);
  });

  it("lệnh chỉ có tác dụng trong những nhịp nộ vừa đầy", () => {
    // Húc Đổ chỉ kéo dài 1 nhịp, nên thấy rõ nhịp có lệnh và nhịp đang tích nộ.
    const plain = fight(even(), even(), undefined).history;
    const led = fight(even("quach_mai"), even(), undefined).history;
    // Phần địch gục trên số quân mình còn lại đầu nhịp đó.
    const rate = (h: [number, number][], beat: number) => ((beat ? h[beat - 1]![1] : 1_000) - h[beat]![1]) / (beat ? h[beat - 1]![0] : 1_000);
    const boost = (beat: number) => rate(led, beat) / rate(plain, beat);
    // Sở trường cấp 1 cộng nhẹ cả trận, lệnh cộng thêm bốn phần mười ở nhịp 1 và 3 (đếm từ 0 là 0 và 2).
    expect(boost(0)).toBeGreaterThan(1.3);
    expect(boost(1)).toBeLessThan(1.1);
    expect(boost(2)).toBeGreaterThan(1.3);
    expect(boost(3)).toBeLessThan(1.1);
  });

  it("trận tan ngay nhịp đầu vẫn kịp ra lệnh", () => {
    const quick = fight(even("kieu_thanh_moc"), { troops: { "vach_da:1": 50 } }, undefined);
    expect(quick.beats).toBe(1);
    expect(quick.orders).toEqual([{ side: 0, general: "kieu_thanh_moc", beat: 1 }]);
  });

  it("thanh nộ đầy thì về 0 ngay và tích tiếp, kể cả lúc lệnh còn hiệu lực", () => {
    // Nhịp đầu thanh nộ chạy đầy rất nhanh rồi tướng ra lệnh.
    expect(rageAt(0, 2)).toEqual({ fill: 0, casting: true });
    expect(rageAt(RAGE_OPENING / 2, 2).fill).toBeCloseTo(0.5);
    expect(rageAt(RAGE_OPENING, 2).fill).toBe(0);
    expect(rageAt(1, 2).fill).toBeCloseTo((1 - RAGE_OPENING) / (2 - RAGE_OPENING));
    // Từ đó cứ 2 nhịp đầy một lần.
    expect(rageAt(2, 2)).toEqual({ fill: 0, casting: true });
    expect(rageAt(3, 2)).toEqual({ fill: 0.5, casting: true });
    expect(rageAt(3, 1)).toEqual({ fill: 0.5, casting: false });
    expect(rageAt(4, 1)).toEqual({ fill: 0, casting: true });
  });
});
