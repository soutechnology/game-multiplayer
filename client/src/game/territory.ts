import { ALLY_COLORS, FLAG, type FlagView } from "@game/shared";
import type { Graphics } from "pixi.js";
import { TILE_H, TILE_W } from "./ground.ts";

const ARC_STEPS = 96;
type Span = [number, number];

/** Phần của `span` chưa bị các đoạn trong `taken` phủ. */
function cut(span: Span, taken: readonly Span[]): Span[] {
  let rest: Span[] = [span];
  for (const [a, b] of taken) {
    rest = rest.flatMap(([from, to]): Span[] => {
      if (b <= from || a >= to) return [[from, to]];
      return [...(a > from ? [[from, a] as Span] : []), ...(b < to ? [[b, to] as Span] : [])];
    });
  }
  return rest;
}

/**
 * Vẽ đất của mọi liên minh, mỗi liên minh một màu. Chỗ chồng nhau thuộc về cột cắm trước.
 * Đường viền chạy quanh mép ngoài, để các vòng cùng liên minh trông như một vùng liền.
 */
export function drawTerritory(g: Graphics, flags: readonly FlagView[], lineWidth: number): void {
  const { radius } = FLAG;
  const ordered = [...flags].sort((a, b) => a.since - b.since || (a.id < b.id ? -1 : 1));
  const taken = new Map<number, Span[]>();
  const land = new Map<number, [number, Span][]>();
  for (const { x, y, ally } of ordered) {
    for (let row = Math.ceil((y + 0.5 - radius) * 2); row < (y + 0.5 + radius) * 2; row++) {
      const dy = (row + 0.5) / 2 - (y + 0.5);
      const half = Math.sqrt(Math.max(0, radius * radius - dy * dy));
      const span: Span = [x + 0.5 - half, x + 0.5 + half];
      const before = taken.get(row) ?? [];
      const own = land.get(ally.color) ?? [];
      for (const piece of cut(span, before)) own.push([row, piece]);
      land.set(ally.color, own);
      taken.set(row, [...before, span]);
    }
  }
  for (const [color, pieces] of land) {
    for (const [row, [from, to]] of pieces) g.rect(from * TILE_W, (row / 2) * TILE_H, (to - from) * TILE_W, TILE_H / 2);
    g.fill({ color: ALLY_COLORS[color]!, alpha: 0.3 });
  }

  ordered.forEach((flag, index) => {
    // Mép của một vòng không vẽ ở chỗ nằm trong vòng cùng liên minh, hoặc trong đất của cột cắm trước.
    const hiding = ordered.filter((f, i) => f !== flag && (f.ally.id === flag.ally.id || i < index) && Math.hypot(f.x - flag.x, f.y - flag.y) < radius * 2);
    let drawing = false;
    for (let i = 0; i <= ARC_STEPS; i++) {
      const angle = (i / ARC_STEPS) * Math.PI * 2;
      const x = flag.x + Math.cos(angle) * radius;
      const y = flag.y + Math.sin(angle) * radius;
      const outside = !hiding.some((f) => Math.hypot(f.x - x, f.y - y) < radius - 0.05);
      const px = (x + 0.5) * TILE_W;
      const py = (y + 0.5) * TILE_H;
      if (!outside) drawing = false;
      else if (drawing) g.lineTo(px, py);
      else { g.moveTo(px, py); drawing = true; }
    }
    g.stroke({ color: ALLY_COLORS[flag.ally.color]!, width: lineWidth * 2, alpha: 1, cap: "round", join: "round" });
  });
}
