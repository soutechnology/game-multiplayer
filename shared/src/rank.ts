import type { Faction } from "./constants.ts";

export const RANK_BOARDS = ["nguoi", "lien_minh", "quan", "nghe", "tang_truong", "tho_san"] as const;
export type RankBoard = (typeof RANK_BOARDS)[number];
/** Bảng tính lại mỗi tuần và chốt lúc 22 giờ tối Chủ nhật giờ Việt Nam. */
export const WEEK_BOARDS = ["tang_truong", "tho_san"] as const;
export type WeekBoard = (typeof WEEK_BOARDS)[number];
/** Bảng chốt một lần khi hết mùa. Hai bảng tuần vẫn chạy theo tuần. */
export const SEASON_BOARDS = ["nguoi", "lien_minh", "quan", "nghe"] as const;
export type SeasonBoard = (typeof SEASON_BOARDS)[number];
export const isSeasonBoard = (board: RankBoard): board is SeasonBoard => (SEASON_BOARDS as readonly RankBoard[]).includes(board);
export const isWeekBoard = (board: RankBoard): board is WeekBoard => (WEEK_BOARDS as readonly RankBoard[]).includes(board);

/** Bảng hiện chừng này dòng đầu, và tính lại sau mỗi chừng này giây. Liên minh chỉ cộng lực chiến của chừng này người cao nhất. */
export const RANKS = {
  rows: 100, seconds: 5, allyTop: 50,
  /** Các nhóm Bậc Trại của bảng tăng trưởng, và số ngày tuổi cần có lúc đầu tuần. */
  brackets: [[14, 23], [24, 38], [39, 53], [54, 100]] as const, minDays: 7,
  places: 3,
  title: { tang_truong: "Người Vươn Lên", tho_san: "Thợ Săn Của Tuần" } as Record<WeekBoard, string>,
} as const;

const HOUR = 3_600_000;
const WEEK = 168 * HOUR;
/** 22 giờ Chủ nhật đầu tiên giờ Việt Nam, tính từ mốc 1970. */
const FIRST_CLOSE = 87 * HOUR;
/** Tuần đua, tính cả tốc độ chơi thử. */
export const rankWeek = (now: number, pace = 1): number => Math.floor((now * pace - FIRST_CLOSE) / WEEK);
export const weekStart = (week: number, pace = 1): number => (week * WEEK + FIRST_CLOSE) / pace;
export const bracketOf = (marks: number): number | null => {
  const i = RANKS.brackets.findIndex(([from, to]) => marks >= from && marks <= to);
  return i < 0 ? null : i;
};

export interface RankRow {
  id: string; rank: number; name: string; tag: string | null; faction: Faction;
  /** Lực chiến, quân số, cấp nghề, phần trăm tăng trưởng hoặc cấp bầy thú, tùy bảng. */
  score: number;
  /** Bậc Trại của người chơi, hoặc số người của liên minh. */
  size: number;
  /** Từng được ban quản trị tặng quà. Với liên minh thì chỉ cần một thành viên. */
  gifted: boolean;
  /** Danh hiệu thắng được ở tuần vừa chốt. */
  titles: string[];
}
