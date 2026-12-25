import type { Faction } from "./constants.ts";

export const RANK_BOARDS = ["nguoi", "lien_minh"] as const;
export type RankBoard = (typeof RANK_BOARDS)[number];
/** Bảng hiện chừng này dòng đầu, và tính lại sau mỗi chừng này giây. Liên minh chỉ cộng lực chiến của chừng này người cao nhất. */
export const RANKS = { rows: 100, seconds: 5, allyTop: 50 } as const;

export interface RankRow {
  id: string; rank: number; name: string; tag: string | null; faction: Faction; power: number;
  /** Cấp Lều Thủ Lĩnh của người chơi, hoặc số người của liên minh. */
  size: number;
  /** Từng được ban quản trị tặng quà. Với liên minh thì chỉ cần một thành viên. */
  gifted: boolean;
}
