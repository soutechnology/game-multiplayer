export type Point = readonly [x: number, y: number];

export interface March {
  /** Các điểm rẽ, tọa độ ô có phần lẻ. Điểm đầu là chỗ xuất phát. */
  path: Point[];
  departAt: number;
  arriveAt: number;
  /** Số ô mỗi giây. */
  speed: number;
}

export function pathLength(path: readonly Point[]): number {
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    total += Math.hypot(path[i]![0] - path[i - 1]![0], path[i]![1] - path[i - 1]![1]);
  }
  return total;
}

export function createMarch(path: Point[], speed: number, departAt: number): March {
  return { path, speed, departAt, arriveAt: Math.ceil(departAt + (pathLength(path) / speed) * 1000) };
}

export interface MarchState {
  x: number;
  y: number;
  /** Vận tốc hiện tại, ô mỗi giây. Bằng 0 khi đã tới nơi. */
  vx: number;
  vy: number;
  segment: number;
  /** Thời điểm hết đoạn thẳng đang đi. */
  segmentEndsAt: number;
}

/** Vị trí tại một thời điểm, tính từ giờ xuất phát. Máy chủ và mọi client ra cùng một kết quả. */
export function marchAt(march: March, now: number): MarchState {
  const { path, speed, departAt, arriveAt } = march;
  const last = path[path.length - 1]!;
  let left = Math.max(0, ((now - departAt) / 1000) * speed);
  let walked = 0;
  if (now < arriveAt) {
    for (let i = 1; i < path.length; i++) {
      const [ax, ay] = path[i - 1]!;
      const [bx, by] = path[i]!;
      const length = Math.hypot(bx - ax, by - ay);
      if (length > 0 && left < length) {
        const k = left / length;
        return {
          x: ax + (bx - ax) * k,
          y: ay + (by - ay) * k,
          vx: ((bx - ax) / length) * speed,
          vy: ((by - ay) / length) * speed,
          segment: i - 1,
          segmentEndsAt: departAt + ((walked + length) / speed) * 1000,
        };
      }
      left -= length;
      walked += length;
    }
  }
  return { x: last[0], y: last[1], vx: 0, vy: 0, segment: path.length - 1, segmentEndsAt: arriveAt };
}

/** Mọi ô đi bộ tới được từ một ô, khóa "x,y". Đi bốn hướng là đủ: đường chéo chỉ qua được khi hai ô kề cũng trống. */
export function walkableFrom(x: number, y: number, canWalk: (x: number, y: number) => boolean): Set<string> {
  const seen = new Set<string>([`${x},${y}`]);
  const queue: (readonly [number, number])[] = [[x, y]];
  for (let i = 0; i < queue.length; i++) {
    const [cx, cy] = queue[i]!;
    for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]] as const) {
      const key = `${nx},${ny}`;
      if (seen.has(key) || !canWalk(nx, ny)) continue;
      seen.add(key);
      queue.push([nx, ny]);
    }
  }
  return seen;
}
