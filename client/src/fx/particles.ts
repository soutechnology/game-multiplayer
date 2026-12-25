import { Container, Sprite, type Texture } from "pixi.js";

export type Mote = "khoi" | "bui" | "tia" | "la" | "dom" | "tan" | "loe";
interface Grain { sprite: Sprite; kind: Mote; vx: number; vy: number; spin: number; born: number; life: number; size: number; grow: number; sway: number; alpha: number; fall: number }

/** Nhiều hơn chừng này thì thôi sinh thêm, để máy yếu không khựng. */
const LIMIT = 220;
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Khói, bụi, tàn lửa, lá bay và đốm sáng. Hạt hết đời được dùng lại, không tạo mới liên tục. */
export class Particles {
  /** Lớp thường và lớp cộng sáng, đặt riêng để gộp lệnh vẽ. */
  readonly layer = new Container({ eventMode: "none" });
  readonly glow = new Container({ eventMode: "none" });
  private readonly live: Grain[] = [];
  private readonly spare: Sprite[] = [];
  private readonly textures: Record<string, Texture>;

  constructor(textures: Record<string, Texture>) {
    this.textures = textures;
  }

  /** unit: số điểm của một ô, để hạt to nhỏ theo cảnh. */
  emit(kind: Mote, x: number, y: number, unit: number, now: number, tint = 0xffffff): void {
    if (this.live.length >= LIMIT) return;
    const pick = kind === "khoi" ? `khoi_${Math.floor(rand(0, 4))}` : kind === "bui" ? `bui_${Math.floor(rand(0, 3))}` : kind === "la" ? `la_${Math.floor(rand(0, 2))}` : kind === "tan" ? "dom" : kind === "loe" ? "quang" : kind;
    const texture = this.textures[pick];
    if (!texture) return;
    const bright = kind !== "khoi" && kind !== "bui" && kind !== "la";
    const sprite = this.spare.pop() ?? new Sprite({ anchor: 0.5 });
    sprite.texture = texture;
    sprite.tint = tint;
    sprite.blendMode = bright ? "add" : "normal";
    sprite.position.set(x, y);
    sprite.rotation = bright ? 0 : rand(0, 6.28);
    const [turn, force] = [rand(0, 6.28), rand(90, 330)];
    sprite.visible = true;
    (bright ? this.glow : this.layer).addChild(sprite);
    const shape = {
      khoi: { vx: rand(4, 13), vy: rand(-34, -24), spin: rand(-0.25, 0.25), life: rand(2.6, 4), size: rand(0.16, 0.24), grow: rand(0.16, 0.24), sway: 5, alpha: 0.34 },
      bui: { vx: rand(-45, 45), vy: rand(-26, -4), spin: rand(-0.7, 0.7), life: rand(0.6, 1), size: rand(0.16, 0.28), grow: 0.5, sway: 0, alpha: 0.7 },
      tia: { vx: rand(-10, 14), vy: rand(-85, -45), spin: 0, life: rand(0.7, 1.4), size: rand(0.07, 0.12), grow: -0.05, sway: 16, alpha: 1 },
      la: { vx: rand(26, 52), vy: rand(16, 32), spin: rand(-2.4, 2.4), life: rand(5, 8), size: rand(0.1, 0.15), grow: 0, sway: 24, alpha: 0.95 },
      dom: { vx: rand(-8, 8), vy: rand(-12, 4), spin: 0, life: rand(1.6, 3), size: rand(0.1, 0.18), grow: 0, sway: 14, alpha: 0.9 },
      // Tia lửa bắn toé quanh chỗ trúng đòn rồi rơi xuống.
      tan: { vx: Math.cos(turn) * force, vy: Math.sin(turn) * force * 0.6 - 120, spin: 0, life: rand(0.35, 0.75), size: rand(0.06, 0.14), grow: -0.08, sway: 0, alpha: 1 },
      // Quầng sáng chớp lên lúc trúng đòn.
      loe: { vx: 0, vy: 0, spin: 0, life: 0.28, size: 1.6, grow: 5, sway: 0, alpha: 0.8 },
    }[kind];
    const k = unit / 100;
    this.live.push({ sprite, kind, born: now, ...shape, vx: shape.vx * k, vy: shape.vy * k, sway: shape.sway * k, size: shape.size * unit, grow: shape.grow * unit, fall: 620 * k });
  }

  update(now: number, dt: number): void {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const g = this.live[i]!;
      const age = (now - g.born) / g.life;
      if (age >= 1) {
        g.sprite.visible = false;
        g.sprite.removeFromParent();
        this.spare.push(g.sprite);
        this.live[i] = this.live.at(-1)!;
        this.live.pop();
        continue;
      }
      const { sprite } = g;
      sprite.x += (g.vx + Math.sin(now * 2.3 + g.born * 9) * g.sway) * dt;
      sprite.y += g.vy * dt * (g.kind === "bui" ? 1 - age : 1);
      sprite.rotation += g.spin * dt;
      if (g.kind === "tan") g.vy += g.fall * dt;
      const size = Math.max(0.5, g.size + g.grow * (now - g.born));
      sprite.scale.set(size / sprite.texture.orig.width);
      sprite.alpha = g.alpha * Math.min(1, age * 6, (1 - age) * (g.kind === "khoi" ? 1.4 : 2.5));
    }
  }

  clear(): void {
    for (const { sprite } of this.live) sprite.destroy();
    for (const sprite of this.spare) sprite.destroy();
    this.live.length = this.spare.length = 0;
  }
}
