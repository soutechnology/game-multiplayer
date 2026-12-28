import { Container, Graphics, Sprite, Text, type Texture } from "pixi.js";
import { BARRIER, FACTIONS, PASS, RINGS, passAim, type PassView, type Ring } from "@game/shared";
import { TILE_H, TILE_W } from "./ground.ts";

const at = (angle: number, radius: number): [number, number] => [Math.cos(angle) * radius * TILE_W, Math.sin(angle) * radius * TILE_H];
/** Số giả ngẫu nhiên từ 0 đến 1, lần nào vẽ cũng ra như nhau. */
const jitter = (n: number) => Math.abs(Math.sin(n * 127.1) * 43758.5453) % 1;

/**
 * Vực Độc vẽ trên bản đồ: sông nước độc giữa hai bờ đá, dùng chính mặt nước và đá tảng của bản đồ, hở ra ở cửa của những ải mình tới được.
 * Nằm trên mặt đất, kể cả chỗ còn mây, để từ xa đã thấy là không đi ngang được.
 */
export class Barrier {
  readonly root = new Container();
  private readonly fumes = new Container();
  private drawn = "";
  private art: { textures: Record<string, Texture>; floor: Texture } | null = null;

  /** Hình của vực: đá tảng của bản đồ, cọc rào và khí trong gói canh/vuc, mặt nước độc lát kín được. */
  load(textures: Record<string, Texture>, floor: Texture): void {
    this.art = { textures, floor };
  }

  show(passes: readonly PassView[]): void {
    const key = passes.map((p) => `${p.gate}:${p.ring}:${p.passed}`).join();
    if (!this.art || key === this.drawn) return;
    this.drawn = key;
    for (const child of this.root.removeChildren()) if (child !== this.fumes) child.destroy({ children: true });
    for (const child of this.fumes.removeChildren()) child.destroy();
    if (!passes.length) return;
    const ground = new Graphics();
    const labels: Text[] = [];
    const things: Sprite[] = [];
    for (const ring of RINGS) this.draw(ground, things, labels, ring, passes);
    // Vật đứng gần hơn thì che vật phía sau.
    const standing = new Container();
    for (const thing of things.sort((a, b) => a.y - b.y)) standing.addChild(thing);
    this.root.addChild(ground, standing, this.fumes, ...labels);
  }

  /** Khí độc thở ra thở vào. */
  breathe(seconds: number): void {
    this.fumes.alpha = 0.65 + 0.35 * Math.sin(seconds * 1.7);
  }

  private sprite(name: string, [x, y]: [number, number], size = 1): Sprite {
    const sprite = new Sprite(this.art!.textures[name]!);
    sprite.position.set(x, y);
    sprite.scale.set(size);
    return sprite;
  }

  private draw(g: Graphics, things: Sprite[], labels: Text[], ring: Ring, passes: readonly PassView[]): void {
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
      for (let off = -door; off <= door + 1; off += 1.05) {
        if (Math.abs(off) < 3.2) continue;
        things.push(this.sprite("rao", at(middle + off / radius, radius)));
      }
    }
    const arcs: [number, number][] = doors.length ? doors.map((d, i) => [d + gap, (doors[i + 1] ?? doors[0]! + 2 * Math.PI) - gap]) : [[0, 2 * Math.PI]];
    for (const [from, to] of arcs) {
      const steps = Math.ceil(((to - from) * radius) / 3);
      const angle = (i: number) => from + ((to - from) * i) / steps;
      const line = (r: number, rough: number) => Array.from({ length: steps + 1 }, (_, i) => at(angle(i), r + (i && i < steps ? (jitter(i + r) - 0.5) * rough : 0)));
      const band = (width: number, rough: number) => [...line(radius + width, rough), ...line(radius - width, rough).reverse()].flat();
      const water = half - 0.6;
      g.poly(band(water, 1.2)).fill({ texture: this.art!.floor, textureSpace: "global" });
      // Mép nước tối như bờ đá dốc xuống, viền sáng mỏng là bọt độc.
      for (const side of [-1, 1]) {
        const edge = line(radius + side * water, 1.2).flat();
        g.poly(edge, false).stroke({ color: 0x25304a, width: 14, join: "round", cap: "round" });
        const foam = line(radius + side * (water - 0.6), 1.2).flat();
        g.poly(foam, false).stroke({ color: 0x9ed65a, width: 3, alpha: 0.45, join: "round", cap: "round" });
      }
      for (let i = 1; i < steps; i++) {
        // Đá tảng xếp dọc hai bờ, cùng loại đá rải trên bản đồ.
        for (const side of [-1, 1]) {
          for (const part of [0, 0.5]) {
            const seed = i * side + part * 977;
            const spot = at(angle(i + part) + (jitter(seed) - 0.5) / radius, radius + side * (water + 0.1 + jitter(seed + 3) * 0.6));
            const rock = this.sprite(jitter(seed + 5) < 0.5 ? "da_1" : "da_3", spot, 0.75 + jitter(seed + 7) * 0.4);
            if (jitter(seed + 9) < 0.5) rock.scale.x *= -1;
            things.push(rock);
          }
        }
        // Bọt nổi lên từ lòng sông, thỉnh thoảng có đám khí độc.
        const [bx, by] = at(angle(i + 0.3), radius + (jitter(i * 3) - 0.5) * water);
        g.circle(bx, by, 3 + jitter(i * 5) * 4).fill({ color: 0xc4ee76, alpha: 0.75 }).circle(bx + 11, by + 5, 2 + jitter(i * 7) * 2).fill({ color: 0xc4ee76, alpha: 0.55 });
        if (i % 4) continue;
        const fume = this.sprite("khi", at(angle(i + 0.6), radius + (jitter(i * 11) - 0.5) * water), 0.45 + jitter(i * 13) * 0.3);
        fume.alpha = 0.4 + jitter(i * 17) * 0.2;
        this.fumes.addChild(fume);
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
