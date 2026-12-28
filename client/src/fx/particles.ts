import { Container, Sprite, type Texture } from "pixi.js";
import { quality } from "./quality.ts";

export type Mote = "khoi" | "bui" | "tia" | "la" | "dom" | "tan" | "loe" | "manh" | "suong" | "bun" | "nuoc" | "boc";
/** Đồ ném trong trận: tên, lao, đá, bầu lửa. */
export type Missile = "ten" | "lao" | "da" | "binh";
interface Grain { sprite: Sprite; kind: Mote; vx: number; vy: number; spin: number; born: number; life: number; size: number; grow: number; sway: number; alpha: number; fall: number }
interface Shot { sprite: Sprite; kind: Missile | Mote; x0: number; y0: number; x1: number; y1: number; high: number; born: number; life: number; unit: number; land: (() => void) | null }

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const one = (name: string, count: number) => `${name}_${Math.floor(Math.random() * count)}`;
/** Hình của từng loại hạt. Bùn và giọt nước dùng chung hình bụi, giọt. */
const PICK: Record<Mote, () => string> = {
  khoi: () => one("khoi", 4), bui: () => one("bui", 3), la: () => one("la", 2), manh: () => one("manh", 3), suong: () => one("khoi", 4), bun: () => one("bui", 3),
  tan: () => "dom", loe: () => "quang", tia: () => "tia", dom: () => "dom", nuoc: () => "giot", boc: () => "dom",
};
const SOLID: ReadonlySet<Mote> = new Set(["khoi", "bui", "la", "manh", "suong", "bun", "nuoc"]);
/** Bị kéo rơi xuống đất. */
const FALLS: ReadonlySet<Mote> = new Set(["tan", "manh", "bun", "nuoc"]);
/** Hạt nền, máy yếu thì bớt đi. Hạt của đòn đánh và công trình được ưu tiên chỗ hơn. */
const AMBIENT: ReadonlySet<Mote> = new Set(["khoi", "la", "dom", "suong"]);

/** Khói, bụi, tàn lửa, lá bay, mảnh đá và đồ ném. Hạt hết đời được dùng lại, không tạo mới liên tục. */
export class Particles {
  /** Lớp thường và lớp cộng sáng, đặt riêng để gộp lệnh vẽ. */
  readonly layer = new Container({ eventMode: "none" });
  readonly glow = new Container({ eventMode: "none" });
  private readonly live: Grain[] = [];
  private readonly shots: Shot[] = [];
  private readonly spare: Sprite[] = [];
  private readonly textures: Record<string, Texture>;

  constructor(textures: Record<string, Texture>) {
    this.textures = textures;
  }

  get count(): number { return this.live.length; }

  /** Số hạt nên sinh cho một cú nổ, theo sức máy. */
  many(full: number): number { return Math.max(1, Math.round(full * quality.budget.rich)); }

  /** unit: số điểm của một ô, để hạt to nhỏ theo cảnh. */
  emit(kind: Mote, x: number, y: number, unit: number, now: number, tint = 0xffffff): void {
    const { motes, rich } = quality.budget;
    if (AMBIENT.has(kind) && (this.live.length > motes * 0.6 || Math.random() > rich + 0.25)) return;
    if (this.live.length >= motes) return;
    const texture = this.textures[PICK[kind]()];
    if (!texture) return;
    const bright = !SOLID.has(kind);
    const sprite = this.sprite(texture, x, y, tint, bright);
    sprite.rotation = bright ? 0 : rand(0, 6.28);
    const [turn, force] = [rand(0, 6.28), rand(90, 330)];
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
      // Mảnh đá, gỗ văng lên rồi rơi, vừa bay vừa lộn.
      manh: { vx: Math.cos(turn) * force * 0.9, vy: -rand(150, 380), spin: rand(-11, 11), life: rand(0.6, 1.05), size: rand(0.16, 0.36), grow: 0, sway: 0, alpha: 1 },
      // Sương đêm trôi là là mặt đất.
      suong: { vx: rand(10, 22), vy: rand(-2, 2), spin: rand(-0.03, 0.03), life: rand(9, 14), size: rand(2.4, 4), grow: 0.12, sway: 3, alpha: 0.085 },
      bun: { vx: Math.cos(turn) * force * 0.55, vy: -rand(60, 230), spin: rand(-3, 3), life: rand(0.4, 0.8), size: rand(0.08, 0.2), grow: 0.05, sway: 0, alpha: 0.95 },
      nuoc: { vx: Math.cos(turn) * force * 0.5, vy: -rand(80, 260), spin: 0, life: rand(0.4, 0.75), size: rand(0.05, 0.1), grow: 0, sway: 0, alpha: 0.85 },
      // Tàn sáng bốc thẳng lên quanh quân đang được lệnh, quanh nhà vừa xong.
      boc: { vx: rand(-6, 6), vy: rand(-150, -70), spin: 0, life: rand(0.7, 1.3), size: rand(0.08, 0.17), grow: -0.03, sway: 9, alpha: 1 },
    }[kind];
    const k = unit / 100;
    this.live.push({ sprite, kind, born: now, ...shape, vx: shape.vx * k, vy: shape.vy * k, sway: shape.sway * k, size: shape.size * unit, grow: shape.grow * unit, fall: (kind === "manh" ? 780 : 620) * k });
  }

  /**
   * Một vật bay vòng cung từ chỗ này sang chỗ kia, tới nơi thì gọi land. Đồ ném giữ cỡ của nó,
   * còn hạt (lá, giọt nước, đốm sáng của đòn tướng) thì cỡ và màu do người gọi chọn.
   */
  throwAt(kind: Missile | Mote, from: readonly [number, number], to: readonly [number, number], high: number, life: number, unit: number, now: number, land: (() => void) | null, size?: number, tint = 0xffffff): void {
    const mote = kind in PICK ? (kind as Mote) : null;
    const texture = this.textures[mote ? PICK[mote]() : kind];
    if (!texture) return land?.();
    const sprite = this.sprite(texture, ...from, tint, mote !== null && !SOLID.has(mote));
    sprite.alpha = 1;
    sprite.scale.set((unit * (size ?? { ten: 0.42, lao: 0.62, da: 0.4, binh: 0.38 }[kind as Missile])) / texture.orig.width);
    this.shots.push({ sprite, kind, x0: from[0], y0: from[1], x1: to[0], y1: to[1], high, born: now, life, unit, land });
  }

  update(now: number, dt: number): void {
    for (let i = this.shots.length - 1; i >= 0; i--) this.flyShot(this.shots[i]!, i, now);
    for (let i = this.live.length - 1; i >= 0; i--) {
      const g = this.live[i]!;
      const age = (now - g.born) / g.life;
      if (age >= 1) {
        this.retire(g.sprite);
        this.live[i] = this.live.at(-1)!;
        this.live.pop();
        continue;
      }
      const { sprite } = g;
      sprite.x += (g.vx + Math.sin(now * 2.3 + g.born * 9) * g.sway) * dt;
      sprite.y += g.vy * dt * (g.kind === "bui" ? 1 - age : 1);
      sprite.rotation += g.spin * dt;
      if (FALLS.has(g.kind)) g.vy += g.fall * dt;
      const size = Math.max(0.5, g.size + g.grow * (now - g.born));
      sprite.scale.set(size / sprite.texture.orig.width);
      sprite.alpha = g.alpha * Math.min(1, age * (g.kind === "suong" ? 3 : 6), (1 - age) * (g.kind === "khoi" ? 1.4 : 2.5));
    }
  }

  clear(): void {
    for (const { sprite } of [...this.live, ...this.shots]) sprite.destroy();
    for (const sprite of this.spare) sprite.destroy();
    this.live.length = this.spare.length = this.shots.length = 0;
  }

  private flyShot(shot: Shot, i: number, now: number): void {
    const k = (now - shot.born) / shot.life;
    const { sprite } = shot;
    if (k < 0) {
      sprite.visible = false;
      return;
    }
    if (k >= 1) {
      this.retire(sprite);
      this.shots.splice(i, 1);
      shot.land?.();
      return;
    }
    sprite.visible = true;
    const [dx, dy] = [shot.x1 - shot.x0, shot.y1 - shot.y0];
    sprite.position.set(shot.x0 + dx * k, shot.y0 + dy * k - Math.sin(Math.PI * k) * shot.high);
    // Tên và lao chúi đầu theo đường bay, đá và bầu lửa thì lộn vòng.
    sprite.rotation = shot.kind === "ten" || shot.kind === "lao" ? Math.atan2(dy - Math.PI * Math.cos(Math.PI * k) * shot.high, dx) : k * 9 * Math.sign(dx || 1);
    if (shot.kind === "binh") {
      this.emit("tia", sprite.x, sprite.y, shot.unit * 1.3, now, 0xffa040);
      if (Math.random() < 0.4) this.emit("khoi", sprite.x, sprite.y, shot.unit * 0.5, now, 0x5a4a44);
    }
  }

  private sprite(texture: Texture, x: number, y: number, tint: number, bright: boolean): Sprite {
    const sprite = this.spare.pop() ?? new Sprite({ anchor: 0.5 });
    sprite.texture = texture;
    sprite.anchor.set(0.5);
    sprite.tint = tint;
    sprite.blendMode = bright ? "add" : "normal";
    sprite.position.set(x, y);
    sprite.visible = true;
    (bright ? this.glow : this.layer).addChild(sprite);
    return sprite;
  }

  private retire(sprite: Sprite): void {
    sprite.visible = false;
    sprite.removeFromParent();
    this.spare.push(sprite);
  }
}
