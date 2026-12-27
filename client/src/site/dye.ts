import type { Faction } from "@game/shared";

/** Màu áo từng phe, trùng FACTION_COLOR trong game/actor.ts (không nhập thẳng để trang giới thiệu khỏi kéo theo cả bộ vẽ game). */
export const TUNIC: Record<Faction, number> = { lam_uoc: 0x3fa065, thach_tran: 0x7d5fc7, hai_dang: 0x2b8fd0, ky_nguyen: 0xdd4668, sa_lu: 0xe0a01f };

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** Sắc độ (0 đến 360), độ đậm và độ sáng (0 đến 1). */
function hsv(r: number, g: number, b: number): [number, number, number] {
  const [high, low] = [Math.max(r, g, b), Math.min(r, g, b)];
  const span = high - low;
  const h = !span ? 0 : high === r ? ((g - b) / span + 6) % 6 : high === g ? (b - r) / span + 2 : (r - g) / span + 4;
  return [h * 60, high ? span / high : 0, high / 255];
}

const rgb = (h: number, s: number, v: number) => [5, 3, 1].map((n) => {
  const k = (n + h / 60) % 6;
  return 255 * v * (1 - s * clamp(Math.min(k, 4 - k)));
});

/** Đổi riêng chỗ xanh lam (vải trong tranh gốc) sang màu phe, giữ sáng tối của vải. Cùng công thức với art/khoi/trang_dau/nhan_vat_web.py. */
export function dye(data: Uint8ClampedArray, color: number): void {
  const [hue, sat, val] = hsv(color >> 16, (color >> 8) & 255, color & 255);
  const lift = hue > 30 && hue < 60 ? 1.35 : 0.55 + 0.55 * val;
  for (let i = 0; i < data.length; i += 4) {
    const [h, s, v] = hsv(data[i]!, data[i + 1]!, data[i + 2]!);
    const share = clamp((h - 170) / 15) * clamp((265 - h) / 15) * clamp((s - 0.08) / 0.08);
    if (!share) continue;
    const next = rgb(hue, clamp((s * sat) / 0.45), clamp(v * lift));
    for (let c = 0; c < 3; c++) data[i + c] = data[i + c]! + (next[c]! - data[i + c]!) * share;
  }
}
