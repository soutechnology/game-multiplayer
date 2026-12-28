import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_TUNING, TIER, TIERS, applyTuning, fight, readTuning, slowest, strongestSquad, type Tuning } from "../src/index.ts";

const set = (change: (t: Tuning) => void) => { const t = structuredClone(DEFAULT_TUNING); change(t); return t; };
const duel = (t: Tuning, a = "vach_da:1", b = "vach_da:1", men = 1_000) => fight({ troops: { [a]: men } }, { troops: { [b]: 1_000 } }, undefined, t);
afterEach(() => applyTuning(DEFAULT_TUNING));

describe("luật trận và các số chỉnh được", () => {
  it("lực chiến mỗi bậc bám theo sức đánh thật", () => {
    for (const tier of TIERS) expect(TIER[tier].power).toBe(TIER[tier].stat);
  });

  it("đông hơn một phần tư thì phá được cả đạo giáp dày trong số nhịp mặc định, mười nhịp thì chưa chắc", () => {
    expect(duel(DEFAULT_TUNING, "keo_luy:1", "keo_luy:1", 1_250).won).toBe(true);
    expect(duel(set((t) => { t.rules.maxBeats = 10; }), "keo_luy:1", "keo_luy:1", 1_250).won).toBe(false);
  });

  it("chỉnh mức khắc chế, mốc vỡ trận thì trận đổi theo", () => {
    const kills = (t: Tuning) => 1_000 - duel(t, "vach_da:1", "cung_bup:1").enemyLeft;
    const early = (t: Tuning) => duel(t, "cung_bup:1", "cung_bup:1").beats;
    expect(early(set((t) => { t.rules.breakAt = 0.8; }))).toBeLessThan(early(DEFAULT_TUNING));
    const first = (t: Tuning) => 1_000 - duel(t, "vach_da:1", "cung_bup:1").history[0]![1];
    expect(first(set((t) => { t.rules.counter = 0.6; }))).toBeGreaterThan(first(DEFAULT_TUNING));
    expect(kills(DEFAULT_TUNING)).toBeGreaterThan(0);
  });

  it("chỉnh tốc độ và lực chiến thì đội hình đi theo", () => {
    applyTuning(set((t) => { t.speed.vach_da = 3; t.power[1] = 10; }));
    expect(slowest({ "vach_da:1": 10 })).toBe(3);
    expect(strongestSquad({ "vach_da:5": 100, "sao_vot:1": 100 }, 100)).toEqual({ "sao_vot:1": 100 });
  });

  it("bản chỉ số lưu từ trước chưa có ô mới thì lấy số mặc định", () => {
    const { power: _p, speed: _s, rules: _r, ...old } = DEFAULT_TUNING;
    expect(readTuning(old)).toEqual(DEFAULT_TUNING);
  });
});
