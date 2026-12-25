import type { Point } from "@game/shared";

const DIAGONAL = Math.SQRT2;
const STEPS: readonly (readonly [number, number, number])[] = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, DIAGONAL], [1, -1, DIAGONAL], [-1, 1, DIAGONAL], [-1, -1, DIAGONAL],
];
/** Chặn trên để một lệnh khó không giữ máy chủ quá lâu. */
const MAX_VISITED = 150_000;

type CanWalk = (x: number, y: number) => boolean;

interface Node { x: number; y: number; cost: number; score: number; from: Node | null; closed: boolean }

class Heap {
  private readonly items: Node[] = [];

  push(node: Node): void {
    const a = this.items;
    let i = a.length;
    a.push(node);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (a[parent]!.score <= node.score) break;
      a[i] = a[parent]!;
      i = parent;
    }
    a[i] = node;
  }

  pop(): Node | undefined {
    const a = this.items;
    const top = a[0];
    const last = a.pop();
    if (!top || !last || a.length === 0) return top;
    let i = 0;
    for (;;) {
      let child = i * 2 + 1;
      if (child >= a.length) break;
      if (child + 1 < a.length && a[child + 1]!.score < a[child]!.score) child++;
      if (a[child]!.score >= last.score) break;
      a[i] = a[child]!;
      i = child;
    }
    a[i] = last;
    return top;
  }
}

/** Đường thẳng giữa hai điểm có đi được hết không. Duyệt đúng từng ô mà đoạn thẳng cắt qua. */
export function clearLine([ax, ay]: Point, [bx, by]: Point, canWalk: CanWalk): boolean {
  let x = Math.floor(ax);
  let y = Math.floor(ay);
  const endX = Math.floor(bx);
  const endY = Math.floor(by);
  const dx = bx - ax;
  const dy = by - ay;
  const stepX = Math.sign(dx);
  const stepY = Math.sign(dy);
  const perX = dx ? Math.abs(1 / dx) : Infinity;
  const perY = dy ? Math.abs(1 / dy) : Infinity;
  let nextX = dx ? (stepX > 0 ? x + 1 - ax : ax - x) * perX : Infinity;
  let nextY = dy ? (stepY > 0 ? y + 1 - ay : ay - y) * perY : Infinity;
  let left = Math.abs(endX - x) + Math.abs(endY - y) + 2;
  while (left-- > 0) {
    if (!canWalk(x, y)) return false;
    if (x === endX && y === endY) return true;
    if (Math.abs(nextX - nextY) < 1e-9) {
      // Đi đúng qua góc: cả hai ô kề góc phải trống, không lách qua khe chéo.
      if (!canWalk(x + stepX, y) || !canWalk(x, y + stepY)) return false;
      x += stepX;
      y += stepY;
      nextX += perX;
      nextY += perY;
      left--;
    } else if (nextX < nextY) {
      x += stepX;
      nextX += perX;
    } else {
      y += stepY;
      nextY += perY;
    }
  }
  return canWalk(endX, endY);
}

/** A* theo ô rồi kéo thẳng đường, để đội quân không đi zíc zắc. Trả null nếu không có đường. */
export function findPath(start: Point, goal: readonly [number, number], canWalk: CanWalk): Point[] | null {
  const [gx, gy] = goal;
  const end: Point = [gx + 0.5, gy + 0.5];
  if (!canWalk(gx, gy)) return null;
  if (clearLine(start, end, canWalk)) return [start, end];

  const estimate = (x: number, y: number) => {
    const dx = Math.abs(x - gx);
    const dy = Math.abs(y - gy);
    return Math.max(dx, dy) + (DIAGONAL - 1) * Math.min(dx, dy);
  };
  const nodes = new Map<number, Node>();
  const key = (x: number, y: number) => (y + 32_768) * 65_536 + (x + 32_768);
  const open = new Heap();
  const sx = Math.floor(start[0]);
  const sy = Math.floor(start[1]);
  const first: Node = { x: sx, y: sy, cost: 0, score: estimate(sx, sy), from: null, closed: false };
  nodes.set(key(sx, sy), first);
  open.push(first);

  let visited = 0;
  for (let node = open.pop(); node; node = open.pop()) {
    if (node.closed) continue;
    node.closed = true;
    if (node.x === gx && node.y === gy) return straighten(start, end, node, canWalk);
    if (++visited > MAX_VISITED) return null;
    for (const [dx, dy, length] of STEPS) {
      const x = node.x + dx;
      const y = node.y + dy;
      if (!canWalk(x, y)) continue;
      if (dx && dy && (!canWalk(node.x + dx, node.y) || !canWalk(node.x, node.y + dy))) continue;
      const cost = node.cost + length;
      const known = nodes.get(key(x, y));
      if (known && known.cost <= cost) continue;
      const next: Node = { x, y, cost, score: cost + estimate(x, y), from: node, closed: false };
      nodes.set(key(x, y), next);
      open.push(next);
    }
  }
  return null;
}

function straighten(start: Point, end: Point, last: Node, canWalk: CanWalk): Point[] {
  const tiles: Point[] = [];
  for (let node: Node | null = last; node?.from; node = node.from) tiles.push([node.x + 0.5, node.y + 0.5]);
  tiles.push(start);
  tiles.reverse();
  tiles[tiles.length - 1] = end;

  const path: Point[] = [start];
  let anchor = 0;
  for (let i = 1; i < tiles.length; i++) {
    if (i + 1 < tiles.length && clearLine(tiles[anchor]!, tiles[i + 1]!, canWalk)) continue;
    path.push(tiles[i]!);
    anchor = i;
  }
  return path;
}
