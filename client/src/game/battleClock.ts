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

/** Độ dài thanh máu, từ 0 đến 1. full: số quân ứng với thanh đầy, nên thanh luôn khớp con số ghi trên đầu. */
export const healthShare = (count: number, full: number): number => Math.max(0, Math.min(1, count / Math.max(1, full)));

/** Quân lúc này, lúc vào trận và lúc trận xong của một bên. */
export interface SideCount { count: number; start: number; end: number }

/**
 * Bên này đã vỡ trận và bỏ chạy chưa. Vỡ trận là mất đủ quân chứ không phải chết hết.
 * Bên thắng có tài giữ quân hay đang bị giữ chân cũng có thể xuống quá mốc, nên còn phải so với bên kia.
 */
export function routed(side: SideCount, foe: SideCount): boolean {
  const { count, start, end } = side;
  return count <= Math.min(start * tuning().rules.breakAt, end) && end / Math.max(1, start) <= foe.end / Math.max(1, foe.start);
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
