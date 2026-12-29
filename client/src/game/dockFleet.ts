import { isShip, parseTroop, type Troop, type Troops } from "@game/shared";

/** Bến chung minh họa số thuyền sẵn sàng của mình, gộp các bậc cùng loại. */
export function dockFleet(troops: Troops) {
  const byBranch = new Map<Troop, number>();
  for (const [key, count] of Object.entries(troops)) {
    const { branch } = parseTroop(key);
    if (count > 0 && isShip(branch)) byBranch.set(branch, (byBranch.get(branch) ?? 0) + count);
  }
  return [...byBranch].sort((a, b) => b[1] - a[1]);
}

export function homeDock<T extends { x: number; y: number }>(docks: readonly T[], home: { x: number; y: number }): T | undefined {
  const distance = (dock: T) => (home.x - dock.x) ** 2 + (home.y - dock.y) ** 2;
  return docks.reduce<T | undefined>((best, dock) => !best || distance(dock) < distance(best) ? dock : best, undefined);
}

/** Chỉ đặt hình thuyền trên ô nước đã biết, cách nhau đủ để đọc được từng chiếc. */
export function moorings(x: number, y: number, water: (x: number, y: number) => boolean) {
  const candidates: { x: number; y: number }[] = [];
  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -3; dx <= 3; dx++) {
      if (water(x + dx, y + dy)) candidates.push({ x: x + dx, y: y + dy });
    }
  }
  candidates.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
  const spots: typeof candidates = [];
  for (const point of candidates) {
    if (spots.every((spot) => Math.hypot(spot.x - point.x, spot.y - point.y) >= 1.9)) spots.push(point);
    if (spots.length === 3) break;
  }
  return spots;
}
