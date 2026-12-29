interface Footing { x: number; y: number }

/** Lấy người đứng xa nhất theo hướng đi và chừa khoảng cho tướng đứng phía trước. */
export function formationFront(members: readonly Footing[], heading: number, gap: number): Footing {
  const x = Math.cos(heading);
  const y = Math.sin(heading);
  const projection = (point: Footing) => point.x * x + point.y * y;
  const front = members.reduce<Footing | undefined>((best, point) => !best || projection(point) > projection(best) ? point : best, undefined);
  return { x: (front?.x ?? 0) + x * gap, y: (front?.y ?? 0) + y * gap };
}

/** Chỗ đứng của chủ tướng rồi phó tướng: chủ tướng đi đầu, phó tướng theo sau và lệch sang một bên. Không có quân thì tướng đứng giữa. */
export function escortSpots(troops: readonly Footing[], heading: number): [Footing, Footing] {
  const [x, y] = [Math.cos(heading), Math.sin(heading)];
  const behind = (from: Footing): Footing => ({ x: from.x - x * 26 - y * 18, y: from.y - y * 26 + x * 18 });
  if (!troops.length) return [{ x: 0, y: 0 }, behind({ x: 0, y: 0 })];
  const chief = formationFront(troops, heading, 46);
  return [chief, behind(chief)];
}
