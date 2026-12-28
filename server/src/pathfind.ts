import type { Point } from "@game/shared";

const DIAGONAL = Math.SQRT2;
const STEPS: readonly (readonly [number, number, number])[] = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, DIAGONAL], [1, -1, DIAGONAL], [-1, 1, DIAGONAL], [-1, -1, DIAGONAL],
];
/** Chặn trên để một lệnh khó không giữ máy chủ quá lâu. */
const MAX_VISITED = 150_000;
/** Đường tới trùm và cửa ải đi gần hết bản đồ, nên được dò nhiều ô hơn. Dò ít thì chưa thấy đường đã báo nhầm là bị vực chắn. */
export const FAR_VISITED = 400_000;

type CanWalk = (x: number, y: number) => boolean;

/**
 * Bảng nháp dùng lại cho mọi lần tìm đường, phủ hết bản đồ lớn nhất. Mỗi lần tìm có số thứ tự riêng ghi ở `seen`,
 * nên không phải xóa bảng. Nhờ vậy một chuyến đường vòng qua cả vùng không làm cả máy chủ khựng lại.
 */
const HALF = 1_024;
const SIZE = HALF * 2;
const cost = new Float64Array(SIZE * SIZE);
const from = new Int32Array(SIZE * SIZE);
const seen = new Uint32Array(SIZE * SIZE);
/** Ô đã hỏi canWalk chưa trong lần tìm này: 2n là không đi được, 2n + 1 là đi được. */
const walk = new Uint32Array(SIZE * SIZE);
let search = 0;

/** Hàng đợi ưu tiên: ô có điểm nhỏ nhất ra trước. */
class Heap {
  private readonly scores: number[] = [];
  private readonly tiles: number[] = [];
  private readonly costs: number[] = [];
  /** Phần vừa lấy ra. */
  tile = 0;
  cost = 0;

  push(score: number, tile: number, cost: number): void {
    const { scores, tiles, costs } = this;
    let i = scores.length;
    scores.push(score);
    tiles.push(tile);
    costs.push(cost);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (scores[parent]! <= score) break;
      this.copy(parent, i);
      i = parent;
    }
    scores[i] = score;
    tiles[i] = tile;
    costs[i] = cost;
  }

  pop(): boolean {
    const { scores, tiles, costs } = this;
    if (!scores.length) return false;
    this.tile = tiles[0]!;
    this.cost = costs[0]!;
    const score = scores.pop()!;
    const tile = tiles.pop()!;
    const cost = costs.pop()!;
    if (!scores.length) return true;
    let i = 0;
    for (;;) {
      let child = i * 2 + 1;
      if (child >= scores.length) break;
      if (child + 1 < scores.length && scores[child + 1]! < scores[child]!) child++;
      if (scores[child]! >= score) break;
      this.copy(child, i);
      i = child;
    }
    scores[i] = score;
    tiles[i] = tile;
    costs[i] = cost;
    return true;
  }

  private copy(source: number, target: number): void {
    this.scores[target] = this.scores[source]!;
    this.tiles[target] = this.tiles[source]!;
    this.costs[target] = this.costs[source]!;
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
export function findPath(start: Point, goal: readonly [number, number], canWalk: CanWalk, limit = MAX_VISITED): Point[] | null {
  const [gx, gy] = goal;
  const end: Point = [gx + 0.5, gy + 0.5];
  if (!canWalk(gx, gy)) return null;
  if (clearLine(start, end, canWalk)) return [start, end];

  const estimate = (x: number, y: number) => {
    const dx = Math.abs(x - gx);
    const dy = Math.abs(y - gy);
    return Math.max(dx, dy) + (DIAGONAL - 1) * Math.min(dx, dy);
  };
  // Số thứ tự nhân đôi vẫn phải vừa 32 bit.
  if (++search >= 2 ** 31) {
    seen.fill(0);
    walk.fill(0);
    search = 1;
  }
  const canStep = (x: number, y: number): boolean => {
    if (x < -HALF || y < -HALF || x >= HALF || y >= HALF) return false;
    const i = (y + HALF) * SIZE + x + HALF;
    if (walk[i]! >>> 1 !== search) walk[i] = search * 2 + (canWalk(x, y) ? 1 : 0);
    return (walk[i]! & 1) === 1;
  };
  const open = new Heap();
  const sx = Math.floor(start[0]);
  const sy = Math.floor(start[1]);
  if (sx < -HALF || sy < -HALF || sx >= HALF || sy >= HALF) return null;
  const first = (sy + HALF) * SIZE + sx + HALF;
  const last = (gy + HALF) * SIZE + gx + HALF;
  seen[first] = search;
  cost[first] = 0;
  from[first] = -1;
  open.push(estimate(sx, sy), first, 0);

  let visited = 0;
  while (open.pop()) {
    const { tile, cost: spent } = open;
    // Đã có đường ngắn hơn tới ô này từ lúc nó được xếp hàng.
    if (spent > cost[tile]!) continue;
    if (tile === last) return straighten(start, end, last, canStep);
    if (++visited > limit) return null;
    const tx = (tile % SIZE) - HALF;
    const ty = Math.floor(tile / SIZE) - HALF;
    for (const [dx, dy, length] of STEPS) {
      const x = tx + dx;
      const y = ty + dy;
      if (!canStep(x, y)) continue;
      if (dx && dy && (!canStep(x, ty) || !canStep(tx, y))) continue;
      const next = tile + dy * SIZE + dx;
      const total = spent + length;
      if (seen[next] === search && cost[next]! <= total) continue;
      seen[next] = search;
      cost[next] = total;
      from[next] = tile;
      open.push(total + estimate(x, y), next, total);
    }
  }
  return null;
}

function straighten(start: Point, end: Point, last: number, canWalk: CanWalk): Point[] {
  const tiles: Point[] = [];
  for (let i = last; from[i] !== -1; i = from[i]!) tiles.push([(i % SIZE) - HALF + 0.5, Math.floor(i / SIZE) - HALF + 0.5]);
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
