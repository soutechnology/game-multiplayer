import { z } from "zod";
import { BATTLE, BEAST, BEASTS, HOME_BEAST_MAX, BRANCH, GENERAL, GENERALS, LAND_EDGE, LEAD, TIER, TIERS, TROOPS, type Beast, type CombatStats, type General, type Tier, type Troop } from "./balance.ts";
import { GEAR_KINDS, GRADES, type GearKind, type Grade } from "./gear.ts";

export const STAT_KEYS = ["attack", "rate", "armor", "pierce", "hp"] as const;
export type StatKey = (typeof STAT_KEYS)[number];
export const STAT_NAME: Record<StatKey, string> = { attack: "Tấn công", rate: "Tốc độ đánh", armor: "Giáp", pierce: "Xuyên giáp", hp: "Máu" };
/** Khoảng cho phép của từng chỉ số bậc 1. Máu và tấn công phải lớn hơn 0 thì trận mới kết thúc được. */
export const STAT_RANGE: Record<StatKey, readonly [number, number]> = { attack: [1, 10_000], rate: [0.1, 10], armor: [0, 10_000], pierce: [0, 10_000], hp: [1, 100_000] };
export const TIER_RANGE = [0.1, 50] as const;

export const BATTLE_KINDS = ["beast", "field", "siege"] as const;
export type BattleKind = (typeof BATTLE_KINDS)[number];
export const BATTLE_KIND_NAME: Record<BattleKind, string> = { beast: "Đánh thú", field: "Gặp nhau ngoài đồng", siege: "Đánh giành cờ" };
/** Số giây của một trận: mỗi nhịp, ngắn nhất và dài nhất. Với thú, `max` là cho cấp cao nhất, cấp thấp ngắn hơn theo tỷ lệ. */
export interface BattleTime { beat: number; min: number; max: number }
export const TIME_RANGE: Record<keyof BattleTime, readonly [number, number]> = { beat: [0.2, 60], min: [0, 600], max: [1, 600] };

export const LEAD_KEYS = ["own", "kin", "land", "pair", "cap"] as const;
export type LeadKey = (typeof LEAD_KEYS)[number];
export const LAND_KEYS = ["home", "away", "own"] as const;
export type LandKey = (typeof LAND_KEYS)[number];
/** Các mức phần trăm ghi dạng phần đơn vị: 0,2 là 20%. */
export const SHARE_RANGE = [0, 1] as const;
/** Luật chung của mọi trận. counter, ground, season ghi dạng phần đơn vị như các mức phần trăm khác. */
export const RULE_KEYS = ["counter", "ground", "season", "breakAt", "maxBeats", "crew"] as const;
export type RuleKey = (typeof RULE_KEYS)[number];
export const RULE_RANGE: Record<RuleKey, readonly [number, number]> = { counter: [0, 1], ground: [0, 0.8], season: [0, 0.5], breakAt: [0.1, 0.9], maxBeats: [5, 30], crew: [1, 10] };
/** Lực chiến của một lính mỗi bậc, và tốc độ đi của một loại quân (ô mỗi giây). */
export const POWER_RANGE = [0.1, 100] as const;
export const SPEED_RANGE = [0.1, 10] as const;
export const ORDER_BEATS = [0, RULE_RANGE.maxBeats[1]] as const;

/** Mọi con số của trận đánh mà quản trị viên chỉnh được khi game đang chạy. */
export interface Tuning {
  branch: Record<Troop, CombatStats>;
  beast: Record<Beast, CombatStats>;
  /** Hệ số nhân tấn công, giáp, xuyên giáp và máu theo bậc. */
  tier: Record<Tier, number>;
  power: Record<Tier, number>;
  speed: Record<Troop, number>;
  rules: Record<RuleKey, number>;
  time: Record<BattleKind, BattleTime>;
  /** Lệnh của từng tướng khi kỹ năng đạt cấp 5. */
  leader: Record<General, { power: number; beats: number }>;
  /** Mức cộng của ba kỹ năng còn lại khi đạt cấp 5, và trần tổng. */
  lead: Record<LeadKey, number>;
  /** Quân vùng được cộng trên đất của mình và bị trừ ở đất khác. */
  land: Record<LandKey, number>;
  /** Mức cộng của trang bị tướng chính đang đeo. */
  gear: Record<GearKind, Record<Grade, number>>;
}

const between = ([min, max]: readonly [number, number]) => z.number().min(min).max(max);
const each = <K extends PropertyKey, V extends z.ZodType>(keys: readonly K[], value: V) => z.strictObject(Object.fromEntries(keys.map((k) => [k, value])) as Record<K, V>);
const stats = z.strictObject(Object.fromEntries(STAT_KEYS.map((k) => [k, between(STAT_RANGE[k])])) as Record<StatKey, z.ZodNumber>);
export const TuningBody = z.strictObject({
  branch: each(TROOPS, stats), beast: each(BEASTS, stats), tier: each(TIERS, between(TIER_RANGE)),
  power: each(TIERS, between(POWER_RANGE)), speed: each(TROOPS, between(SPEED_RANGE)),
  rules: z.strictObject({
    counter: between(RULE_RANGE.counter), ground: between(RULE_RANGE.ground), season: between(RULE_RANGE.season),
    breakAt: between(RULE_RANGE.breakAt), maxBeats: between(RULE_RANGE.maxBeats).int(), crew: between(RULE_RANGE.crew).int(),
  }),
  time: each(BATTLE_KINDS, z.strictObject({ beat: between(TIME_RANGE.beat), min: between(TIME_RANGE.min), max: between(TIME_RANGE.max) })
    .refine((t) => t.min <= t.max, "Thời gian ngắn nhất không được lớn hơn thời gian dài nhất.")),
  leader: each(GENERALS, z.strictObject({ power: between(SHARE_RANGE), beats: between(ORDER_BEATS).int() })),
  lead: each(LEAD_KEYS, between(SHARE_RANGE)), land: each(LAND_KEYS, between(SHARE_RANGE)), gear: z.lazy(() => each(GEAR_KINDS, each(GRADES, between(SHARE_RANGE)))),
});

const pick = ({ attack, rate, armor, pierce, hp }: CombatStats): CombatStats => ({ attack, rate, armor, pierce, hp });
const table = <K extends PropertyKey, V>(keys: readonly K[], value: (key: K) => V) => Object.fromEntries(keys.map((k) => [k, value(k)])) as Record<K, V>;
const beastSpan = (level: number) => 1.1 + 0.4 * level;
/** Trận ngắn nhất bao nhiêu giây, đủ để người chơi kịp xem ai đang thắng. Đánh thành vốn đã dài. */
const WATCHABLE = { beast: 6, field: 6, siege: BATTLE.beatSeconds.siege };
const BEAST_MAX = 12;
/** Bộ số trong balance.ts, dùng khi chưa ai chỉnh gì. */
export const DEFAULT_TUNING: Tuning = {
  branch: table(TROOPS, (b) => pick(BRANCH[b])),
  beast: table(BEASTS, (b) => pick(BEAST[b])),
  tier: table(TIERS, (t) => TIER[t].stat),
  power: table(TIERS, (t) => TIER[t].power),
  speed: table(TROOPS, (b) => BRANCH[b].speed),
  rules: { counter: BATTLE.counter, ground: BATTLE.ground, season: BATTLE.season, breakAt: BATTLE.breakAt, maxBeats: BATTLE.maxBeats, crew: BATTLE.crew },
  time: table(BATTLE_KINDS, (k) => ({
    beat: BATTLE.beatSeconds[k], min: WATCHABLE[k],
    max: k === "beast" ? BEAST_MAX : BATTLE.beatSeconds[k] * BATTLE.maxBeats,
  })),
  leader: table(GENERALS, (g) => ({ power: GENERAL[g].power, beats: GENERAL[g].beats })),
  lead: { ...LEAD }, land: { ...LAND_EDGE },
  gear: { vu_khi: { thuong: 0.01, tot: 0.02, quy: 0.03 }, giap: { thuong: 0.01, tot: 0.02, quy: 0.03 }, bua: { thuong: 0.05, tot: 0.1, quy: 0.15 } },
};

/** Đọc bản đã lưu. Loại quân hay ô mới thêm sau khi lưu thì lấy số mặc định. */
export function readTuning(saved: unknown): Tuning {
  const fill = (base: unknown, over: unknown): unknown => (typeof base !== "object" || base === null
    ? over ?? base
    : Object.fromEntries(Object.entries(base).map(([k, v]) => [k, fill(v, (over as Record<string, unknown> | undefined)?.[k])])));
  const read = TuningBody.parse(fill(DEFAULT_TUNING, saved)) as Tuning;
  // Bản lưu từ lúc còn tướng không ra chiêu trong trận (0 nhịp) thì lấy số mới của tướng đó.
  for (const g of GENERALS) if (read.leader[g].beats === 0) read.leader[g] = { ...DEFAULT_TUNING.leader[g] };
  return read;
}

let live = DEFAULT_TUNING;
/** Bộ số đang dùng. Máy chủ giữ bản gốc, client nhận bản sao khi vào game và mỗi khi đổi. */
export const tuning = (): Tuning => live;
export function applyTuning(next: Tuning): void { live = next; }

/** Trận đánh thú dài nhất bao nhiêu giây theo cấp. Mặc định cấp 1 là 2,5 giây, cấp 15 là 12 giây, rồi không ngắn hơn mức tối thiểu 8 giây. */
export const beastSeconds = (level: number, t = live) => (t.time.beast.max * beastSpan(Math.min(level, HOME_BEAST_MAX))) / beastSpan(HOME_BEAST_MAX);
/** Trận ít nhịp thì ngắn, nhưng luôn nằm giữa mức ngắn nhất và dài nhất. Chỉ đổi thời lượng, không đổi thắng thua. */
export function battleSeconds(kind: "beast", beats: number, level: number, t?: Tuning): number;
export function battleSeconds(kind: "field" | "siege", beats: number, level?: undefined, t?: Tuning): number;
export function battleSeconds(kind: BattleKind, beats: number, level?: number, t = live): number {
  const { beat, min, max } = t.time[kind];
  return Math.max(min, Math.min(level === undefined ? max : beastSeconds(level, t), beats * beat));
}
