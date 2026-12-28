import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_TUNING, TIER, TIERS, applyTuning, fight, fightGroup, readTuning, slowest, strongestSquad, type Tuning } from "../src/index.ts";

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

describe("đánh hội đồng", () => {
  const men = (count: number, key = "sao_vot:1") => ({ troops: { [key]: count } });
  const lost = (r: { fallen: Record<string, number> }) => Object.values(r.fallen).reduce((a, b) => a + b, 0);

  it("một đạo thì ra y như trận tay đôi", () => {
    expect(fightGroup([{ side: men(900), join: 0 }], men(1_000), undefined).parties[0]).toEqual(fight(men(900), men(1_000), undefined));
  });

  it("hai đạo nhỏ cộng đòn vào một thanh quân, thắng được đạo mà đánh riêng thì thua", () => {
    expect(fight(men(700), men(1_000), undefined).won).toBe(false);
    const both = fightGroup([{ side: men(700), join: 0 }, { side: men(700), join: 0 }], men(1_000), undefined);
    expect(both.parties.map((p) => p.won)).toEqual([true, true]);
    expect(both.defender.won).toBe(false);
    expect(both.defender.history[0]![0]).toBeLessThan(fight(men(700), men(1_000), undefined).history[0]![1]);
    // Đòn của bên bị đánh chia đôi, nên mỗi đạo mất ít hơn đánh một mình.
    expect(lost(both.parties[0]!)).toBeLessThan(lost(fight(men(700), men(1_000), undefined)));
  });

  it("đạo nhập sau không đổi những nhịp đã đánh", () => {
    const alone = fight(men(700), men(1_000), undefined);
    const later = fightGroup([{ side: men(700), join: 0 }, { side: men(700), join: 3 }], men(1_000), undefined);
    expect(later.parties[0]!.history.slice(0, 3)).toEqual(alone.history.slice(0, 3));
    expect(later.parties[0]!.won).toBe(true);
  });

  it("khắc chế tính riêng cho từng đạo trong trận chung", () => {
    const parties = [{ side: men(800, "cuoi_gio:1"), join: 0 }, { side: men(800, "bay_ho:1"), join: 0 }];
    // Số lính mỗi đạo còn lại sau nhịp đầu, là lúc hai lần đánh còn so được với nhau.
    const first = () => fightGroup(parties, men(1_600), undefined).parties.map((p) => p.history[0]![0]);
    const withCounter = first();
    applyTuning(readTuning({ rules: { counter: 0 } }));
    const without = first();
    // Sào Vót khắc Cưỡi Gió, còn Bẫy Hố đứng cạnh thì không bị khắc, nên chỉ đạo cưỡi thú chịu thêm.
    expect(withCounter[0]!).toBeLessThan(without[0]!);
    expect(withCounter[1]!).toBe(without[1]!);
  });
});
