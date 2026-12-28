import { LOG_KEEP_DAYS } from "./constants.ts";
import { z } from "zod";
import { GENERALS, TROOPS, type General, type Troop } from "./balance.ts";

/** Xem trận đánh người hay đánh thú. */
export const BATTLE_SIDES = ["nguoi", "thu"] as const;
export type BattleSides = (typeof BATTLE_SIDES)[number];
/** So theo loại quân chính của đạo, chủ tướng, hoặc phe. */
export const BATTLE_GROUPS = ["quan", "tuong", "phe"] as const;
export type BattleGroup = (typeof BATTLE_GROUPS)[number];

/** Mọi thứ ghi lại về trận đấu, cả báo cáo của người chơi lẫn sổ trận của máy chủ, chỉ giữ chừng này ngày. */
export const KEEP_BATTLE_DAYS = LOG_KEEP_DAYS;

export const BattleStatsQuery = z.object({
  tran: z.enum(BATTLE_SIDES).default("nguoi"),
  ngay: z.coerce.number().int().min(1).max(KEEP_BATTLE_DAYS).default(KEEP_BATTLE_DAYS),
});

/** Hỏi gợi ý chỉnh cho một loại quân hoặc một tướng. Phe không có chỉ số riêng nên không gợi ý được. */
export const SuggestQuery = z.discriminatedUnion("theo", [
  z.object({ theo: z.literal("quan"), ma: z.enum(TROOPS), ngay: BattleStatsQuery.shape.ngay }),
  z.object({ theo: z.literal("tuong"), ma: z.enum(GENERALS), ngay: BattleStatsQuery.shape.ngay }),
]);
export type SuggestTarget = { theo: "quan"; ma: Troop } | { theo: "tuong"; ma: General };

export const BATTLE_STATS = {
  /** Hai bên lệch sức không quá mức này thì coi là ngang sức. */
  even: 1.25,
  /** Loại quân chiếm từ phần này của đạo thì tính là quân chính. */
  main: 0.5,
  /** Ít trận hoặc ít người hơn chừng này thì chưa kết luận. */
  fights: 30, players: 5,
  /** Tỉ lệ thắng lệch khỏi một nửa ít nhất chừng này mới đáng chỉnh. */
  gap: 0.05,
  /** Mỗi lần gợi ý chỉ đổi một chỉ số, nhiều nhất chừng này. */
  step: 0.15,
} as const;

/** Kết quả gộp của một loại quân, tướng hoặc phe. */
export interface BattleRow {
  /** Bản chỉ số trận, null là gộp mọi bản. */
  tuning: number | null;
  group: BattleGroup;
  key: string;
  /** Mọi lượt ra trận, và số người khác nhau. */
  fights: number;
  /** Lượt ngang sức, gặp đối thủ khác loại, và số người khác nhau trong đó. */
  even: number;
  players: number;
  won: number;
  /** Phần quân gục, tính trên những lượt ngang sức. */
  lost: number;
}
export interface BattleStats { total: number; versions: { version: number; fights: number }[]; rows: BattleRow[] }

/** Tỉ lệ thắng của một loại quân hay tướng, trước và sau khi đổi số. */
export interface Shift { key: string; before: number; after: number }
/**
 * it: bản đang dùng chưa đủ trận. can_bang: không cần chỉnh. khong_ra: đổi trong mức cho phép cũng không khá hơn.
 * goi_y: path là đường dẫn trong Tuning, others là những bên khác đổi theo thấy rõ.
 */
export type Suggestion = { version: number; even: number } & (
  | { state: "it" | "can_bang" | "khong_ra" }
  | { state: "goi_y"; path: string; from: number; to: number; before: number; after: number; others: Shift[] }
);

export type Balance = "it" | "manh" | "yeu" | "can_bang";
/** Khoảng tin cậy 95% của tỉ lệ thắng (Wilson), để vài trận may rủi không thành kết luận. */
export function winRange(won: number, of: number): [number, number] {
  if (!of) return [0, 1];
  const z2 = 1.96 ** 2;
  const rate = won / of;
  const middle = (rate + z2 / (2 * of)) / (1 + z2 / of);
  const spread = (1.96 * Math.sqrt((rate * (1 - rate)) / of + z2 / (4 * of * of))) / (1 + z2 / of);
  return [middle - spread, middle + spread];
}
/** Chỉ dùng cho trận đánh người, vì ở đó hai bên ngang sức thì tỉ lệ thắng cân bằng là một nửa. */
export function battleVerdict({ even, players, won }: Pick<BattleRow, "even" | "players" | "won">): Balance {
  if (even < BATTLE_STATS.fights || players < BATTLE_STATS.players) return "it";
  const [low, high] = winRange(won, even);
  const rate = won / even;
  if (low > 0.5 && rate >= 0.5 + BATTLE_STATS.gap) return "manh";
  return high < 0.5 && rate <= 0.5 - BATTLE_STATS.gap ? "yeu" : "can_bang";
}
