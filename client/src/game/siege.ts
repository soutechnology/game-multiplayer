import type { Graphics } from "pixi.js";

/** Thanh máu ải: cùng khung, cùng bề dày với thanh máu đạo quân, chỉ dài hơn một chút. */
export const GATE_BAR = 96;
/** Quân công ải cứ chừng này giây ra một đòn. */
export const STRIKE_EVERY = 1.2;

export function drawGateBar(g: Graphics, y: number, hp: number, trail: number): void {
  const wide = (part: number) => Math.max(4, Math.round(GATE_BAR * part * 2) / 2);
  g.clear().roundRect(-GATE_BAR / 2 - 2, y, GATE_BAR + 4, 11, 5).fill({ color: 0x26303d, alpha: 0.9 });
  if (trail > hp) g.roundRect(-GATE_BAR / 2, y + 2, wide(trail), 7, 3).fill(0xffe9d0);
  if (hp > 0) g.roundRect(-GATE_BAR / 2, y + 2, wide(hp), 7, 3).fill(0xe0523a).roundRect(-GATE_BAR / 2 + 2, y + 3, Math.max(1, wide(hp) - 4), 2, 1).fill({ color: 0xffffff, alpha: 0.35 });
}

/** Chỗ đứng của đạo thứ i trước cổng, lệch khỏi tâm ải tính bằng điểm: xen kẽ trái phải để không chồng lên nhau. */
export function siegeSpot(i: number): { dx: number; dy: number } {
  const row = Math.floor(i / 2) % 4;
  return { dx: (i % 2 ? 1 : -1) * (70 + row * 34), dy: 44 + row * 26 };
}

/** Máu thành theo phần trăm một số lẻ, làm tròn lên để còn chút máu thì không ghi 0. */
export const gateHealth = (hp: number): string => `${Math.ceil(hp * 1000 - 1e-6) / 10}%`;

/** Trùm tính ra nhiều máu hơn thành, để số nảy to như đánh một trận lớn. */
export const BOSS_POINTS = 10_000_000;

/** Thành ải tính ra chừng này máu để mỗi nhịp đánh đều nảy số, như đánh quái. */
const GATE_POINTS = 100_000;

/** Máu thành hay máu trùm mới mất kể từ con số lần trước. mark là mức máu đã báo. */
export function gateDrop(mark: number, hp: number, points = GATE_POINTS): { mark: number; label: string | null } {
  // Cổng hồi lại thì dời mốc theo, không báo gì.
  if (hp >= mark) return { mark: hp, label: null };
  const lost = Math.floor((mark - hp) * points + 1e-6);
  return lost > 0 ? { mark: hp, label: `-${lost.toLocaleString("vi-VN")}` } : { mark, label: null };
}
