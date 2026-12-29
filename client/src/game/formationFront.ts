interface Footing { x: number; y: number }

/** Lấy người đứng xa nhất theo hướng đi và chừa khoảng cho tướng đứng phía trước. */
export function formationFront(members: readonly Footing[], heading: number, gap: number): Footing {
  const x = Math.cos(heading);
  const y = Math.sin(heading);
  const projection = (point: Footing) => point.x * x + point.y * y;
  const front = members.reduce<Footing | undefined>((best, point) => !best || projection(point) > projection(best) ? point : best, undefined);
  return { x: (front?.x ?? 0) + x * gap, y: (front?.y ?? 0) + y * gap };
}
