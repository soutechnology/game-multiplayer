import { FLAG, type FlagView } from "@game/shared";
import type { Graphics } from "pixi.js";
import { TILE_H, TILE_W } from "./ground.ts";

const ARC_STEPS = 72;

/** Vẽ đất của một liên minh: nền tô phủ một lượt và đường viền chỉ chạy quanh mép ngoài, để các vòng chồng nhau trông như một vùng liền. */
export function drawTerritory(g: Graphics, flags: readonly FlagView[], color: number, lineWidth: number): void {
  const { radius } = FLAG;
  const rows = new Map<number, [number, number][]>();
  for (const { x, y } of flags) {
    for (let row = Math.ceil((y + 0.5 - radius) * 2); row < (y + 0.5 + radius) * 2; row++) {
      const dy = (row + 0.5) / 2 - (y + 0.5);
      const half = Math.sqrt(Math.max(0, radius * radius - dy * dy));
      rows.set(row, [...(rows.get(row) ?? []), [x + 0.5 - half, x + 0.5 + half]]);
    }
  }
  for (const [row, spans] of rows) {
    spans.sort((a, b) => a[0] - b[0]);
    let [from, to] = spans[0]!;
    const fill = () => g.rect(from * TILE_W, (row / 2) * TILE_H, (to - from) * TILE_W, TILE_H / 2);
    for (const [a, b] of spans.slice(1)) {
      if (a > to) { fill(); from = a; to = b; } else to = Math.max(to, b);
    }
    fill();
  }
  g.fill({ color, alpha: 0.17 });

  for (const flag of flags) {
    const near = flags.filter((f) => f !== flag && Math.hypot(f.x - flag.x, f.y - flag.y) < radius * 2);
    let drawing = false;
    for (let i = 0; i <= ARC_STEPS; i++) {
      const angle = (i / ARC_STEPS) * Math.PI * 2;
      const x = flag.x + Math.cos(angle) * radius;
      const y = flag.y + Math.sin(angle) * radius;
      const outside = !near.some((f) => Math.hypot(f.x - x, f.y - y) < radius - 0.05);
      const px = (x + 0.5) * TILE_W;
      const py = (y + 0.5) * TILE_H;
      if (!outside) drawing = false;
      else if (drawing) g.lineTo(px, py);
      else { g.moveTo(px, py); drawing = true; }
    }
  }
  g.stroke({ color, width: lineWidth, alpha: 0.9, cap: "round", join: "round" });
}
