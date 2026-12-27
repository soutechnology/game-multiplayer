import type { Footprint } from "./campGround.ts";

/** Cửa nhà nằm ở mép dưới, chính giữa. */
export const door = (h: Footprint, plot: number): [number, number] => [Math.floor(h.x + h.size / 2), Math.min(plot - 1, h.y + h.size)];

/** Một chỗ đứng làm việc quanh nhà, heading quay vào giữa nhà. */
export interface Post { x: number; y: number; heading: number }

/** Các chỗ đứng đóng, đập quanh một nhà: trước mặt và hai bên, cách nhau đủ để không ai quơ trúng ai. */
export function workPosts({ x, y, size }: Footprint, plot: number): Post[] {
  const [left, right, front, side] = [x - 0.25, x + size + 0.25, y + size + 0.25, y + size - 0.6];
  const spots: [number, number][] = [[x + 0.45, front], [x + size - 0.45, front], [left, side], [right, side]];
  return spots.filter(([px, py]) => px >= 0 && px < plot && py >= 0 && py < plot)
    .map(([px, py]) => ({ x: px, y: py, heading: Math.atan2(y + size / 2 - py, x + size / 2 - px) }));
}

/** Đường ngắn nhất qua các ô trống, đi được chéo khi hai ô bên cạnh cũng trống. Trả về mảng rỗng khi bị nhà chắn kín. */
export function walk(plot: number, houses: readonly Footprint[], from: readonly [number, number], to: readonly [number, number]): [number, number][] {
  const taken = new Uint8Array(plot * plot);
  for (const h of houses) for (let y = h.y; y < h.y + h.size; y++) for (let x = h.x; x < h.x + h.size; x++) taken[y * plot + x] = 1;
  const at = (x: number, y: number) => y * plot + x;
  const free = (x: number, y: number) => x >= 0 && y >= 0 && x < plot && y < plot && (!taken[at(x, y)] || (x === to[0] && y === to[1]) || (x === from[0] && y === from[1]));
  const back = new Int32Array(plot * plot).fill(-1);
  const start = at(...from);
  back[start] = start;
  const queue = [from];
  for (const [x, y] of queue) {
    if (x === to[0] && y === to[1]) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
      const [nx, ny] = [x + dx, y + dy];
      if (!free(nx, ny) || back[at(nx, ny)] !== -1 || (dx && dy && (!free(nx, y) || !free(x, ny)))) continue;
      back[at(nx, ny)] = at(x, y);
      queue.push([nx, ny]);
    }
  }
  if (back[at(...to)] === -1) return [];
  const path: [number, number][] = [];
  for (let i = at(...to); ; i = back[i]!) {
    path.push([(i % plot) + 0.5, Math.floor(i / plot) + 0.5]);
    if (i === start) return path.reverse();
  }
}
