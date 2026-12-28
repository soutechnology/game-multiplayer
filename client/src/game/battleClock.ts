import { tuning, type BattleView } from "@game/shared";

/** Khoảng cách giữa hai đòn trên màn hình, tính bằng mili giây. */
const STRIKE_MS = 450;

export interface BattleMoment {
  /** Quân còn đứng của hai bên lúc này. */
  counts: [number, number];
  /** Cũng là số đó nhưng chảy liên tục giữa hai đòn, để thanh máu tụt mượt. */
  flow: [number, number];
  /** Quân còn đứng của hai bên lúc trận xong. */
  end: [number, number];
  /** Số gục ở đòn vừa rồi. */
  lost: [number, number];
  /** Đòn vừa rồi đánh cách đây bao nhiêu giây. */
  sinceStrike: number;
  strike: number;
}

/**
 * Chia mỗi nhịp máy chủ tính thành nhiều đòn nhỏ để lính mất dần thay vì mất một cục.
 * Chỉ phụ thuộc vào số liệu trận và giờ máy chủ, nên web và điện thoại hiện đúng cùng một con số ở cùng một lúc.
 */
export function battleAt(battle: BattleView, since: number, until: number, now: number): BattleMoment {
  const total = Math.max(1, until - since);
  const strikes = Math.max(battle.history.length, Math.round(total / STRIKE_MS));
  const every = total / strikes;
  const strike = Math.min(strikes, Math.floor(Math.max(0, now - since) / every));
  const counts = standing(battle, strike / strikes);
  const before = standing(battle, Math.max(0, strike - 1) / strikes);
  return {
    counts, strike, end: standing(battle, 1), flow: standing(battle, Math.min(1, Math.max(0, now - since) / total), false),
    lost: strike ? [before[0] - counts[0], before[1] - counts[1]] : [0, 0],
    sinceStrike: Math.max(0, now - since - strike * every) / 1000,
  };
}

/**
 * Sức còn lại để đánh tiếp, từ 1 về 0. Về 0 là mất đủ quân để vỡ trận và bỏ chạy, không phải chết hết.
 * end: số quân lúc trận xong. Đòn cuối thường đánh lố qua mốc vỡ trận, còn bên bị giữ chân thì quá mốc vẫn đánh tiếp,
 * nên bên thua lấy số này làm đáy, để thanh máu chỉ cạn đúng lúc trận xong.
 */
export function fightLeft(count: number, start: number, end: number): number {
  const floor = Math.min(start * tuning().rules.breakAt, end);
  return Math.max(0, (count - floor) / (start - floor));
}

function standing({ start, history }: BattleView, progress: number, whole = true): [number, number] {
  const at = progress * history.length;
  const beat = Math.min(history.length, Math.floor(at));
  const from = beat === 0 ? start : history[beat - 1]!;
  const to = history[beat] ?? from;
  const k = at - beat;
  return [0, 1].map((side) => {
    const count = from[side]! + (to[side]! - from[side]!) * k;
    return whole ? Math.round(count) : count;
  }) as [number, number];
}
