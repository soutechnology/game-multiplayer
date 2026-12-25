import { Container, Sprite, type Texture } from "pixi.js";
import type { Particles } from "../fx/particles.ts";

/** Chỗ có lửa, khói, đèn hay cờ trên một hình: lệch so với điểm neo bao nhiêu điểm bản đồ, và cỡ. */
type Spot = readonly [x: number, y: number, size: number];
export interface Spots { lua?: Spot[]; khoi?: Spot[]; sang?: Spot[]; co?: Spot[] }

export interface NightArt {
  /** Hình dưới ánh trăng. */
  textures: Record<string, Texture>;
  /** Riêng ánh lửa hắt lên từng hình, cùng tên. */
  glows: Record<string, Texture>;
  spots: Record<string, Spots>;
  /** Ngọn lửa từng khung và quầng sáng, tải sau cũng được. */
  bits: Record<string, Texture>;
}

const FLAG_FRAMES = 12;
/** Cờ chụp sẵn rộng chừng này điểm bản đồ, tâm mép trên lá cờ cách chân cột chừng này. */
const FLAG = { width: 16.6, x: 8.3, y: -48.5 };
const FIRE = 0xff9a3c;
const EMBER = 0xff7a22;
const pad = (n: number) => String(n).padStart(2, "0");

/** Hai lớp sáng chung của bản đồ: vũng sáng nằm dưới quân và cây, ánh lửa nằm trên. Gom lại một chỗ để ít lệnh vẽ. */
export class LightLayers {
  readonly pools = new Container({ eventMode: "none" });
  readonly lit = new Container({ eventMode: "none" });
}

/** Phần sống của một trại, mỏ hay bến: lửa cháy, ánh lửa bập bùng, cờ bay, khói. Đặt cùng chỗ với hình đứng yên. */
export class Livery {
  /** Gắn vào cùng khung với hình, để quân đi trước thì che được lửa. */
  readonly root = new Container();
  private readonly flames: { sprite: Sprite; phase: number }[] = [];
  private readonly flags: { cloth: Sprite; dye: Sprite; name: string; phase: number }[] = [];
  private readonly glow: Sprite | null;
  private readonly halo: Sprite | null;
  private readonly warmth: Sprite | null;
  private readonly art: NightArt;
  private readonly spots: Spots;
  private readonly seed: number;

  constructor(name: string, art: NightArt, layers: LightLayers, color: number | null, seed: number) {
    this.art = art;
    this.spots = art.spots[name] ?? {};
    this.seed = seed;
    for (const [x, y, size] of this.spots.co ?? []) {
      const right = x > 0;
      const [cloth, dye] = [new Sprite(), new Sprite({ tint: color ?? 0xd8c49a })];
      const scale = size / FLAG.width;
      this.root.addChild(new Container({ x: x - (right ? 1 : -1) * FLAG.x * scale, y: y - FLAG.y * scale, scale, children: [cloth, dye] }));
      this.flags.push({ cloth, dye, name: right ? "co_bay" : "co_bay_t", phase: seed * 5 + x });
    }
    for (const [x, y, size] of this.spots.lua ?? []) {
      const sprite = new Sprite({ x, y: y + size * 0.1 });
      sprite.label = String(size);
      this.root.addChild(sprite);
      this.flames.push({ sprite, phase: seed * 7 + x });
    }
    const glow = art.glows[name];
    this.glow = glow ? new Sprite({ texture: glow, blendMode: "add" }) : null;
    if (this.glow) layers.lit.addChild(this.glow);
    // Quầng màu phe trên mặt đất, để đêm tối nhìn từ xa vẫn biết trại của ai.
    this.halo = color === null || !art.bits.quang ? null : new Sprite({ texture: art.bits.quang, anchor: 0.5, tint: color, blendMode: "add" });
    if (this.halo) layers.pools.addChild(this.halo);
    // Lửa trại hắt ra tận ngoài rào.
    this.warmth = this.halo && this.flames.length ? new Sprite({ texture: art.bits.quang!, anchor: 0.5, tint: EMBER, blendMode: "add" }) : null;
    if (this.warmth) layers.pools.addChild(this.warmth);
  }

  /** scale: cỡ của hình đứng yên mà phần này đi kèm. */
  update(x: number, y: number, scale: number, alpha: number, seconds: number, haloWidth = 0): void {
    const { bits, textures } = this.art;
    const flicker = 0.9 + Math.sin(seconds * 7.3 + this.seed) * 0.05 + Math.sin(seconds * 17.1 + this.seed * 2) * 0.035 + Math.sin(seconds * 2.7 + this.seed * 3) * 0.05;
    this.root.scale.set(scale);
    for (const { sprite, phase } of this.flames) {
      const texture = bits[`lua_${pad(Math.floor(seconds * 18 + phase + 1600) % 20)}`];
      if (!texture) continue;
      sprite.texture = texture;
      sprite.anchor.copyFrom(texture.defaultAnchor ?? { x: 0.5, y: 1 });
      sprite.scale.set((Number(sprite.label) * 1.25) / texture.orig.height);
    }
    for (const { cloth, dye, name, phase } of this.flags) {
      const at = `${name}_${pad(Math.floor(seconds * 11 + phase + 1200) % FLAG_FRAMES)}`;
      for (const [sprite, texture] of [[cloth, textures[at]], [dye, textures[`${at}_mau`]]] as const) {
        if (!texture) continue;
        sprite.texture = texture;
        sprite.anchor.copyFrom(texture.defaultAnchor ?? { x: 0.5, y: 1 });
      }
    }
    if (this.glow) {
      this.glow.position.set(x, y);
      this.glow.scale.set(scale);
      this.glow.alpha = flicker * alpha;
    }
    if (this.halo) {
      this.halo.position.set(x, y);
      this.halo.width = haloWidth;
      this.halo.height = haloWidth * 0.62;
      this.halo.alpha = 0.75 * alpha;
    }
    if (this.warmth) {
      this.warmth.position.set(x, y + haloWidth * 0.06);
      this.warmth.width = haloWidth * 0.95 * flicker;
      this.warmth.height = haloWidth * 0.56 * flicker;
      this.warmth.alpha = 0.5 * alpha;
    }
  }

  /** Khói và tàn lửa. dt: số giây từ khung trước. */
  smoke(motes: Particles, x: number, y: number, scale: number, seconds: number, dt: number): void {
    const from = ([sx, sy]: Spot): [number, number] => [x + sx * scale, y + sy * scale];
    for (const spot of this.spots.khoi ?? []) if (spot[2] > 9 && Math.random() < dt * 0.9) motes.emit("khoi", ...from(spot), 40 + spot[2] * 1.6, seconds, 0x8c98ad);
    for (const spot of this.spots.lua ?? []) if (Math.random() < dt * 0.8) motes.emit("tia", ...from(spot), 60, seconds, 0xffb04d);
  }

  set visible(value: boolean) {
    this.root.visible = value;
    if (this.glow) this.glow.visible = value;
    if (this.halo) this.halo.visible = value;
    if (this.warmth) this.warmth.visible = value;
  }

  destroy(): void {
    this.glow?.destroy();
    this.halo?.destroy();
    this.warmth?.destroy();
    if (!this.root.destroyed) this.root.destroy({ children: true });
  }
}

/** Đuốc của một đạo quân: cây đuốc cắm cạnh đội hình và vũng sáng dưới chân, pha chút màu phe. */
export class Torch {
  readonly root = new Container();
  private readonly flame = new Sprite();
  private readonly pool: Sprite;
  private readonly tinge: Sprite | null;
  private readonly art: NightArt;
  private readonly phase = Math.random() * 20;

  constructor(art: NightArt, layers: LightLayers, color: number | null) {
    this.art = art;
    const pole = new Sprite(art.textures.duoc_tay);
    this.flame.y = -31;
    this.root.addChild(pole, this.flame);
    const spill = (tint: number) => layers.pools.addChild(new Sprite({ texture: art.bits.quang!, anchor: 0.5, tint, blendMode: "add" }));
    this.tinge = color === null ? null : spill(color);
    this.pool = spill(FIRE);
  }

  /** reach: nửa bề ngang của đội hình. */
  update(x: number, y: number, scale: number, reach: number, seconds: number): void {
    const flicker = 1 + Math.sin(seconds * 9 + this.phase) * 0.05 + Math.sin(seconds * 23 + this.phase * 3) * 0.04;
    const texture = this.art.bits[`lua_${pad(Math.floor(seconds * 18 + this.phase) % 20)}`];
    if (texture) {
      this.flame.texture = texture;
      this.flame.anchor.copyFrom(texture.defaultAnchor ?? { x: 0.5, y: 1 });
      this.flame.scale.set(24 / texture.orig.height);
    }
    for (const [pool, size, alpha] of [[this.pool, reach * 4.6 * flicker, 0.34], [this.tinge, reach * 3.4, 0.5]] as const) {
      if (!pool) continue;
      pool.position.set(x, y + 4 * scale);
      pool.width = size * scale;
      pool.height = size * scale * 0.62;
      pool.alpha = alpha;
    }
  }

  set visible(value: boolean) { this.root.visible = this.pool.visible = value; if (this.tinge) this.tinge.visible = value; }

  destroy(): void {
    this.pool.destroy();
    this.tinge?.destroy();
    if (!this.root.destroyed) this.root.destroy({ children: true });
  }
}
