import { WORLD_RADIUS } from "./regions.ts";

/** Chừa một vành biển quanh lục địa. */
const SPAN = WORLD_RADIUS * 2.05;

/** Ô trên thế giới thành điểm trên khung vuông cạnh size, giữa khung là giữa lục địa. */
export const toPixel = (x: number, y: number, size: number): [number, number] => [size / 2 + (x * size) / SPAN, size / 2 + (y * size) / SPAN];
export const toTile = (px: number, py: number, size: number): [number, number] => [((px - size / 2) * SPAN) / size, ((py - size / 2) * SPAN) / size];
