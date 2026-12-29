import { BRANCH, TIER } from "./balance.ts";
import { parseTroop, tripsToBag, type CampState, type Troops } from "./camp.ts";
import { marksOf } from "./craft.ts";
import type { Bag } from "./balance.ts";

/**
 * Bến Chở Quân và Thuyền Chở Quân: bến riêng dựng ngoài trại, sát mép nước từ Biên viễn trở vào. Thuyền chở cả một đạo quân bộ,
 * không giới hạn lính, đi lạch tránh được cửa ải, nhưng không đánh trả. Bị chiến thuyền địch bắt gặp thì chịu đòn tới khi thả quân lên bờ.
 * Mọi con số là [Đoán], chờ chơi thử.
 */
export const FERRY = {
  /** Bậc Trại để dựng bến. */
  marks: 14,
  /** Mỗi người nhiều nhất chừng này thuyền còn sống. */
  max: 2,
  wharf: { trips: 2, minutes: 30, hpPerMark: 400 },
  boat: { trips: 1, minutes: 20, hpPerMark: 500 },
  /** Tốc độ đi, so như thuyền chiến (1,25 tới 1,9). */
  speed: 1.2,
  /** Chiến thuyền địch tới gần chừng này ô là bắt được, từ đó đánh theo tới khi thuyền thả quân xuống. */
  contact: 6,
  /** Phần sức đánh mỗi giây trừ vào máu thuyền, và vào máu bến. */
  hunt: 0.1, wreck: 0.1,
  /** Bến chỉ dựng được trên ô đất cách nước chừng này ô. */
  shore: 2,
} as const;

export const ferryHp = (camp: CampState): number => FERRY.boat.hpPerMark * Math.max(FERRY.marks, marksOf(camp));
export const wharfHp = (camp: CampState): number => FERRY.wharf.hpPerMark * Math.max(FERRY.marks, marksOf(camp));
export const ferryCost = (camp: CampState): Partial<Bag> => tripsToBag(camp, FERRY.boat.trips, { go: 0.7, luong: 0.3 });
export const wharfCost = (camp: CampState): Partial<Bag> => tripsToBag(camp, FERRY.wharf.trips, { go: 0.6, da: 0.4 });

/** Sức đánh mỗi giây của một đạo, để trừ vào máu thuyền hoặc bến. */
export const siegePower = (troops: Troops): number =>
  Object.entries(troops).reduce((sum, [key, n]) => {
    const { branch, tier } = parseTroop(key);
    return sum + n * BRANCH[branch].attack * BRANCH[branch].rate * TIER[tier].stat;
  }, 0);

/** Phần máu của Thuyền Chở Quân. readyAt: đóng xong lúc nào. hunters: các đạo chiến thuyền địch đang đánh theo. at: lúc tính máu lần cuối. */
export interface FerryState { hp: number; max: number; readyAt: number; hunters?: string[]; at?: number }

/** Bến Chở Quân của chính mình. */
export interface Wharf { id: string; x: number; y: number; readyAt: number; hp: number; max: number }
