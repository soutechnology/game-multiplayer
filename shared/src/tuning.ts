import { z } from "zod";
import { BATTLE, BEAST, BEASTS, BEAST_LEVELS, BRANCH, BRANCHES, TIER, TIERS, type Beast, type Branch, type CombatStats, type Tier } from "./balance.ts";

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

/** Mọi con số của trận đánh mà quản trị viên chỉnh được khi game đang chạy. */
export interface Tuning {
  branch: Record<Branch, CombatStats>;
  beast: Record<Beast, CombatStats>;
  /** Hệ số nhân tấn công, giáp, xuyên giáp và máu theo bậc. */
  tier: Record<Tier, number>;
  time: Record<BattleKind, BattleTime>;
}

const between = ([min, max]: readonly [number, number]) => z.number().min(min).max(max);
const each = <K extends PropertyKey, V extends z.ZodType>(keys: readonly K[], value: V) => z.strictObject(Object.fromEntries(keys.map((k) => [k, value])) as Record<K, V>);
const stats = z.strictObject(Object.fromEntries(STAT_KEYS.map((k) => [k, between(STAT_RANGE[k])])) as Record<StatKey, z.ZodNumber>);
export const TuningBody = z.strictObject({
  branch: each(BRANCHES, stats), beast: each(BEASTS, stats), tier: each(TIERS, between(TIER_RANGE)),
  time: each(BATTLE_KINDS, z.strictObject({ beat: between(TIME_RANGE.beat), min: between(TIME_RANGE.min), max: between(TIME_RANGE.max) })
    .refine((t) => t.min <= t.max, "Thời gian ngắn nhất không được lớn hơn thời gian dài nhất.")),
});

const pick = ({ attack, rate, armor, pierce, hp }: CombatStats): CombatStats => ({ attack, rate, armor, pierce, hp });
const table = <K extends PropertyKey, V>(keys: readonly K[], value: (key: K) => V) => Object.fromEntries(keys.map((k) => [k, value(k)])) as Record<K, V>;
const beastSpan = (level: number) => 2.2 + 0.8 * level;
/** Bộ số trong balance.ts, dùng khi chưa ai chỉnh gì. */
export const DEFAULT_TUNING: Tuning = {
  branch: table(BRANCHES, (b) => pick(BRANCH[b])),
  beast: table(BEASTS, (b) => pick(BEAST[b])),
  tier: table(TIERS, (t) => TIER[t].stat),
  time: table(BATTLE_KINDS, (k) => ({
    beat: BATTLE.beatSeconds[k], min: BATTLE.beatSeconds[k],
    max: k === "beast" ? beastSpan(BEAST_LEVELS.length) : BATTLE.beatSeconds[k] * BATTLE.maxBeats,
  })),
};

/** Đọc bản đã lưu. Loại quân hay ô mới thêm sau khi lưu thì lấy số mặc định. */
export function readTuning(saved: unknown): Tuning {
  const fill = (base: unknown, over: unknown): unknown => (typeof base !== "object" || base === null
    ? over ?? base
    : Object.fromEntries(Object.entries(base).map(([k, v]) => [k, fill(v, (over as Record<string, unknown> | undefined)?.[k])])));
  return TuningBody.parse(fill(DEFAULT_TUNING, saved)) as Tuning;
}

let live = DEFAULT_TUNING;
/** Bộ số đang dùng. Máy chủ giữ bản gốc, client nhận bản sao khi vào game và mỗi khi đổi. */
export const tuning = (): Tuning => live;
export function applyTuning(next: Tuning): void { live = next; }

/** Trận đánh thú dài nhất bao nhiêu giây. Mặc định cấp 1 là 3 giây, cấp 15 là 14,2 giây. */
export const beastSeconds = (level: number, t = live) => (t.time.beast.max * beastSpan(level)) / beastSpan(BEAST_LEVELS.length);
/** Trận ít nhịp thì ngắn, nhưng luôn nằm giữa mức ngắn nhất và dài nhất. Chỉ đổi thời lượng, không đổi thắng thua. */
export function battleSeconds(kind: "beast", beats: number, level: number, t?: Tuning): number;
export function battleSeconds(kind: "field" | "siege", beats: number, level?: undefined, t?: Tuning): number;
export function battleSeconds(kind: BattleKind, beats: number, level?: number, t = live): number {
  const { beat, min, max } = t.time[kind];
  return Math.max(min, Math.min(level === undefined ? max : beastSeconds(level, t), beats * beat));
}
