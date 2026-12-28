import { FOG_CELL } from "./constants.ts";

export type Point = readonly [x: number, y: number];

export interface March {
  /** Các điểm rẽ, tọa độ ô có phần lẻ. Điểm đầu là chỗ xuất phát. */
  path: Point[];
  departAt: number;
  arriveAt: number;
  /** Số ô mỗi giây. */
  speed: number;
  /** Cạn sức giữa đường thì đứng lại: lần đầu sau `first` ô, rồi cứ mỗi `every` ô, mỗi lần `ms`. */
  breather?: Breather;
}
export interface Breather { first: number; every: number; ms: number }

export function pathLength(path: readonly Point[]): number {
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    total += Math.hypot(path[i]![0] - path[i - 1]![0], path[i]![1] - path[i - 1]![1]);
  }
  return total;
}

export function createMarch(path: Point[], speed: number, departAt: number, breather?: Breather): March {
  const length = pathLength(path);
  const stops = breather ? Math.max(0, Math.ceil((length - breather.first) / breather.every)) : 0;
  const arriveAt = Math.ceil(departAt + (length / speed) * 1000 + stops * (breather?.ms ?? 0));
  return { path, speed, departAt, arriveAt, ...(breather && stops > 0 && { breather }) };
}

/** Lúc `now` đã đi được bao nhiêu ô, đang dừng nghỉ không, và mốc đổi kế tiếp giữa đi với nghỉ. */
function progress({ speed, departAt, breather }: March, now: number): { walked: number; halted: boolean; turnAt: number } {
  const elapsed = Math.max(0, now - departAt);
  if (!breather) return { walked: (elapsed / 1000) * speed, halted: false, turnAt: Infinity };
  const { first, every, ms } = breather;
  for (let done = 0; ; done++) {
    const stop = first + done * every;
    const start = (stop / speed) * 1000 + done * ms;
    if (elapsed < start) return { walked: ((elapsed - done * ms) / 1000) * speed, halted: false, turnAt: departAt + start };
    if (elapsed < start + ms) return { walked: stop, halted: true, turnAt: departAt + start + ms };
  }
}

export interface MarchState {
  x: number;
  y: number;
  /** Vận tốc hiện tại, ô mỗi giây. Bằng 0 khi đã tới nơi. */
  vx: number;
  vy: number;
  segment: number;
  /** Thời điểm hết đoạn thẳng đang đi, hoặc lúc dừng nghỉ hay đi tiếp nếu tới trước. */
  segmentEndsAt: number;
  /** Đang đứng giữa đường chờ hồi sức. */
  halted?: true;
}

/** Vị trí tại một thời điểm, tính từ giờ xuất phát. Máy chủ và mọi client ra cùng một kết quả. */
export function marchAt(march: March, now: number): MarchState {
  const { path, speed, departAt, arriveAt } = march;
  const last = path[path.length - 1]!;
  const { walked: gone, halted, turnAt } = progress(march, now);
  let left = gone;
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
          vx: halted ? 0 : ((bx - ax) / length) * speed,
          vy: halted ? 0 : ((by - ay) / length) * speed,
          segment: i - 1,
          segmentEndsAt: halted ? turnAt : Math.min(turnAt, now + ((walked + length - gone) / speed) * 1000),
          ...(halted && { halted }),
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

/** Giữa khối mây gần chỗ này nhất, trong vòng limit ô tính từ giữa bản đồ. null khi đã mở hết. known nhận tọa độ khối mây. */
export function nearestFog([x, y]: Point, limit: number, known: (cx: number, cy: number) => boolean): Point | null {
  const [ox, oy] = [Math.floor(x / FOG_CELL), Math.floor(y / FOG_CELL)];
  const far = ([px, py]: Point) => Math.hypot(px - x, py - y);
  let best: Point | null = null;
  for (let ring = 0; ring <= (2 * limit) / FOG_CELL; ring++) {
    // Khối ở vòng ngoài hơn không thể gần hơn chỗ đã thấy.
    if (best && far(best) < (ring - 1) * FOG_CELL) break;
    for (let i = -ring; i <= ring; i++) {
      for (const [cx, cy] of [[ox + i, oy - ring], [ox + i, oy + ring], [ox - ring, oy + i], [ox + ring, oy + i]] as const) {
        const spot: Point = [(cx + 0.5) * FOG_CELL, (cy + 0.5) * FOG_CELL];
        if (Math.hypot(...spot) < limit && (!best || far(spot) < far(best)) && !known(cx, cy)) best = spot;
      }
    }
  }
  return best;
}
