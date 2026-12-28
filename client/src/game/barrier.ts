import { Container, Graphics, Text } from "pixi.js";
import { BARRIER, FACTIONS, PASS, RINGS, passAim, type PassView, type Ring } from "@game/shared";
import { TILE_H, TILE_W } from "./ground.ts";

const at = (angle: number, radius: number): [number, number] => [Math.cos(angle) * radius * TILE_W, Math.sin(angle) * radius * TILE_H];
/** Số giả ngẫu nhiên từ 0 đến 1, lần nào vẽ cũng ra như nhau. */
const jitter = (n: number) => Math.abs(Math.sin(n * 127.1) * 43758.5453) % 1;

/**
 * Vực Độc vẽ trên bản đồ: miệng vực tối, mép đỏ, chông đá nhọn và khí độc, hở ra ở cửa của những ải mình tới được.
 * Nằm trên mặt đất, kể cả chỗ còn mây, để từ xa đã thấy là không đi ngang được.
 */
export class Barrier {
  readonly root = new Container();
  private readonly fumes = new Graphics();
  private drawn = "";

  show(passes: readonly PassView[]): void {
    const key = passes.map((p) => `${p.gate}:${p.ring}:${p.passed}`).join();
    if (key === this.drawn) return;
    this.drawn = key;
    for (const child of this.root.removeChildren()) if (child !== this.fumes) child.destroy();
    this.fumes.clear();
    if (!passes.length) return;
    const ground = new Graphics();
    const labels: Text[] = [];
    for (const ring of RINGS) this.draw(ground, labels, ring, passes);
    this.root.addChild(ground, this.fumes, ...labels);
  }

  /** Khí độc thở ra thở vào. */
  breathe(seconds: number): void {
    this.fumes.alpha = 0.65 + 0.35 * Math.sin(seconds * 1.7);
  }

  private draw(g: Graphics, labels: Text[], ring: Ring, passes: readonly PassView[]): void {
    const radius = PASS.radius[ring];
    const { half, door } = BARRIER;
    // Góc của các cửa, từ 0 đến một vòng, xếp tăng dần.
    const doors = FACTIONS.filter((f) => passes.some((p) => p.ring === ring && p.gate === f))
      .map((f) => { const [x, y] = passAim(f, ring); return (Math.atan2(y, x) + 2 * Math.PI) % (2 * Math.PI); })
      .sort((a, b) => a - b);
    const gap = door / radius;
    // Cửa chưa được qua thì có hàng rào cọc nhọn nối từ hai bờ vực vào tới ải.
    for (const pass of passes.filter((p) => p.ring === ring && !p.passed)) {
      const [x, y] = passAim(pass.gate, ring);
      const middle = Math.atan2(y, x);
      for (let off = -door; off <= door; off += 0.8) {
        if (Math.abs(off) < 3.2) continue;
        const [px, py] = at(middle + off / radius, radius);
        g.poly([px - 9, py + 6, px - 7, py - 34, px, py - 48, px + 7, py - 34, px + 9, py + 6]).fill({ color: 0x6f4a2c }).stroke({ color: 0x2c1a10, width: 2 });
      }
    }
    const arcs: [number, number][] = doors.length ? doors.map((d, i) => [d + gap, (doors[i + 1] ?? doors[0]! + 2 * Math.PI) - gap]) : [[0, 2 * Math.PI]];
    for (const [from, to] of arcs) {
      const steps = Math.ceil(((to - from) * radius) / 3);
      const angle = (i: number) => from + ((to - from) * i) / steps;
      const line = (r: number, rough: number) => Array.from({ length: steps + 1 }, (_, i) => at(angle(i), r + (i && i < steps ? (jitter(i + r) - 0.5) * rough : 0)));
      const band = (width: number, rough: number) => [...line(radius + width, rough), ...line(radius - width, rough).reverse()].flat();
      g.poly(band(half + 0.6, 1.6)).fill({ color: 0x3a1512 }).stroke({ color: 0xc2452b, width: 5, join: "round" });
      g.poly(band(half - 1.4, 1.2)).fill({ color: 0x120709 });
      for (let i = 1; i < steps; i += 2) {
        for (const side of [-1, 1]) {
          const [x, y] = at(angle(i) + (jitter(i * side) - 0.5) / radius, radius + side * (half - 0.8));
          const tall = 34 + jitter(i + side) * 34;
          g.poly([x - 13, y + 6, x, y - tall, x + 13, y + 6]).fill({ color: 0x1f1a1d }).stroke({ color: 0x8a3a2c, width: 2 });
        }
        const [fx, fy] = at(angle(i + 0.5), radius + (jitter(i * 3) - 0.5) * half);
        this.fumes.circle(fx, fy, 16 + jitter(i * 5) * 22).fill({ color: 0x8fd14f, alpha: 0.16 });
      }
      for (let along = 14; along < (to - from) * radius; along += 30) {
        const label = new Text({ text: "☠ Vực Độc", style: { fontFamily: "Nunito", fontWeight: "800", fontSize: 22, fill: 0xffd9cc, stroke: { color: 0x5a140c, width: 6, join: "round" } }, resolution: 2 });
        label.anchor.set(0.5);
        label.position.set(...at(from + along / radius, radius));
        labels.push(label);
      }
    }
  }
}
