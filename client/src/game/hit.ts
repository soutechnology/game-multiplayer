import type { Container } from "pixi.js";

/** Điểm (wx, wy) trên bản đồ có nằm trên một trong các phần hình của vật đặt tại root không. */
export function onParts(root: Container, parts: readonly Container[], wx: number, wy: number): boolean {
  return parts.some((part) => {
    const { minX, minY, maxX, maxY } = part.getLocalBounds();
    const x = (wx - root.x - part.x) / part.scale.x;
    const y = (wy - root.y - part.y) / part.scale.y;
    return x >= minX && x <= maxX && y >= minY && y <= maxY;
  });
}
