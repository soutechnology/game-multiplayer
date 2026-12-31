import { WORLD_RADIUS } from "./regions.ts";

/** Chừa một vành biển quanh lục địa. */
const SPAN = WORLD_RADIUS * 2.05;

/** Ô trên thế giới thành điểm trên khung vuông cạnh size, giữa khung là giữa lục địa. */
export const toPixel = (x: number, y: number, size: number): [number, number] => [size / 2 + (x * size) / SPAN, size / 2 + (y * size) / SPAN];
export const toTile = (px: number, py: number, size: number): [number, number] => [((px - size / 2) * SPAN) / size, ((py - size / 2) * SPAN) / size];

/** Hai ô người chơi gõ thành một chỗ trên bản đồ, hoặc câu báo vì sao chưa tới được. */
export function parseTile(x: string, y: string): { x: number; y: number } | { error: string } {
  const whole = /^\s*-?\d+\s*$/;
  if (!whole.test(x) || !whole.test(y)) return { error: "Nhập X và Y là số nguyên, có thể âm." };
  const tile = { x: Number(x), y: Number(y) };
  if (Math.hypot(tile.x, tile.y) > WORLD_RADIUS) return { error: `Tọa độ nằm ngoài lục địa. Chỗ xa nhất cách tâm ${WORLD_RADIUS} ô.` };
  return tile;
}
