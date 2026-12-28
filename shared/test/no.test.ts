import { describe, expect, it } from "vitest";
import { RAGE_BEATS, fight, rageAt, type BattleSide, type General, type LeadSide } from "../src/index.ts";

const lead = (id: General): LeadSide => ({ chief: { id, skills: [5, 1, 1, 1], ground: null } });
/** Hai đạo khiên ngang nhau thì đánh đủ mười nhịp. */
const even = (general?: General): BattleSide => ({ troops: { "vach_da:1": 1_000 }, ...(general && { lead: lead(general) }) });
const beatsOf = (general: General) => fight(even(general), even(), undefined).orders.map((o) => o.beat);

describe("thanh nộ của tướng", () => {
  it("đầy sau vài nhịp đánh thì tướng tự ra lệnh, nộ về 0 rồi tích tiếp qua từng nhịp", () => {
    expect(RAGE_BEATS).toBe(2);
    // Kể cả lúc lệnh còn hiệu lực nộ vẫn tích, nên cứ 2 nhịp lại ra lệnh một lần.
    expect(beatsOf("kieu_thanh_moc").slice(0, 4)).toEqual([3, 5, 7, 9]);
    expect(beatsOf("dinh_lac_nham").slice(0, 4)).toEqual([3, 5, 7, 9]);
  });

  it("lệnh chỉ có tác dụng trong những nhịp nộ vừa đầy", () => {
    // Húc Đổ chỉ kéo dài 1 nhịp, nên thấy rõ nhịp có lệnh và nhịp đang tích nộ.
    const plain = fight(even(), even(), undefined).history;
    const led = fight(even("quach_mai"), even(), undefined).history;
    // Phần địch gục trên số quân mình còn lại đầu nhịp đó.
    const rate = (h: [number, number][], beat: number) => ((beat ? h[beat - 1]![1] : 1_000) - h[beat]![1]) / (beat ? h[beat - 1]![0] : 1_000);
    const boost = (beat: number) => rate(led, beat) / rate(plain, beat);
    // Sở trường cấp 1 cộng nhẹ cả trận, lệnh cộng thêm bốn phần mười ở nhịp 3 và 5.
    expect(boost(1)).toBeLessThan(1.1);
    expect(boost(2)).toBeGreaterThan(1.3);
    expect(boost(3)).toBeLessThan(1.1);
    expect(boost(4)).toBeGreaterThan(1.3);
  });

  it("trận xong trước khi nộ đầy thì chưa ra lệnh", () => {
    const quick = fight(even("kieu_thanh_moc"), { troops: { "vach_da:1": 50 } }, undefined);
    expect(quick.beats).toBeLessThanOrEqual(RAGE_BEATS);
    expect(quick.orders).toEqual([]);
  });

  it("thanh nộ đầy thì về 0 ngay và tích tiếp, kể cả lúc lệnh còn hiệu lực", () => {
    expect(rageAt(0, 2)).toEqual({ fill: 0, casting: false });
    expect(rageAt(1, 2)).toEqual({ fill: 0.5, casting: false });
    expect(rageAt(2, 2)).toEqual({ fill: 0, casting: true });
    expect(rageAt(3, 2)).toEqual({ fill: 0.5, casting: true });
    expect(rageAt(3, 1)).toEqual({ fill: 0.5, casting: false });
    expect(rageAt(4, 1)).toEqual({ fill: 0, casting: true });
  });
});
