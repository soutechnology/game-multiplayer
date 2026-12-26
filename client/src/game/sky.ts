import { Container, Sprite, Texture } from "pixi.js";
import type { Disaster } from "@game/shared";
import type { EffectPlayer } from "../fx/effects.ts";
import { lively, quality } from "../fx/quality.ts";

type Falling = "mua" | "tuyet" | "da";
interface Weather { falls: Falling; /** Số hạt so với mức đầy đủ. */ dense: number; /** Gió đẩy ngang, điểm mỗi giây. */ wind: number; lightning?: [min: number, max: number]; splash?: boolean; tint: number; shade: number; veil: number }
/** Loại thời tiết nào không có ở đây thì trời quang. */
const WEATHER: Partial<Record<Disaster, Weather>> = {
  giong_set: { falls: "mua", dense: 1, wind: -210, lightning: [2.6, 6.5], splash: true, tint: 0xbcd4f2, shade: 0x0b1230, veil: 0.3 },
  mua_dam: { falls: "mua", dense: 0.8, wind: -70, splash: true, tint: 0xb4cfd8, shade: 0x1c2f36, veil: 0.24 },
  lu_tuyet_tan: { falls: "mua", dense: 0.55, wind: -120, splash: true, tint: 0xa8dcf0, shade: 0x10344a, veil: 0.24 },
  ret_muon: { falls: "tuyet", dense: 0.9, wind: 34, tint: 0xffffff, shade: 0x9fc4ea, veil: 0.12 },
  sat_lo: { falls: "da", dense: 0.22, wind: -24, tint: 0xd8c4a4, shade: 0x3a2a18, veil: 0.24 },
};
interface Drop { sprite: Sprite; deep: number; spin: number; phase: number }
interface Splash { sprite: Sprite; age: number }

/** Mưa, tuyết, sét và đá lở vẽ trên bản đồ và trại, dưới các nút bấm. Tọa độ theo màn hình. */
export class Sky {
  readonly root = new Container({ eventMode: "none" });
  private readonly veil = new Sprite({ texture: Texture.WHITE, alpha: 0 });
  private readonly flash = new Sprite({ texture: Texture.WHITE, alpha: 0, tint: 0xd8e6ff });
  private readonly rain = new Container();
  private readonly drops: Drop[] = [];
  private readonly splashes: Splash[] = [];
  private readonly bits: Record<string, Texture>;
  private readonly bursts: EffectPlayer;
  private readonly onThunder: () => void;
  private kind: Disaster | null = null;
  private filled = "";
  private nextBolt = 0;
  private lit = 0;

  constructor(bits: Record<string, Texture>, bursts: EffectPlayer, onThunder: () => void) {
    this.bits = bits;
    this.bursts = bursts;
    this.onThunder = onThunder;
    this.root.addChild(this.veil, this.rain, this.flash);
  }

  set(kind: Disaster | null): void { this.kind = kind; }

  update(seconds: number, dt: number, width: number, height: number): void {
    const weather = this.kind ? WEATHER[this.kind] : undefined;
    this.root.visible = weather !== undefined || this.veil.alpha > 0.005;
    if (!this.root.visible) return;
    // Trời tối dần rồi sáng dần, không đổi cái rụp.
    this.veil.alpha += ((weather?.veil ?? 0) - this.veil.alpha) * Math.min(1, dt * 1.6);
    if (weather) this.veil.tint = weather.shade;
    for (const sheet of [this.veil, this.flash]) sheet.setSize(width, height);
    this.fill(weather, width, height);
    if (!weather) return;
    this.fall(weather, seconds, dt, width, height);
    this.strike(weather, seconds, dt, width, height);
  }

  destroy(): void { this.root.destroy({ children: true }); }

  /** Bày đủ số hạt cho loại thời tiết và mức hiệu ứng đang dùng. */
  private fill(weather: Weather | undefined, width: number, height: number): void {
    const many = weather && lively() ? Math.round(quality.budget.drops * weather.dense) : 0;
    const key = `${this.kind}:${many}`;
    if (key === this.filled) return;
    this.filled = key;
    for (const { sprite } of [...this.drops, ...this.splashes]) sprite.destroy();
    this.drops.length = this.splashes.length = 0;
    if (!weather || !many) return;
    for (let i = 0; i < many; i++) {
      const deep = 0.45 + Math.random() * 0.75;
      const texture = this.bits[weather.falls === "mua" ? "vet" : weather.falls === "tuyet" ? "dom" : `manh_${i % 3}`];
      const sprite = new Sprite({ ...(texture && { texture }), anchor: 0.5, x: Math.random() * width, y: Math.random() * height, tint: weather.tint });
      const { width: w, height: h } = sprite.texture.orig;
      if (weather.falls === "mua") {
        sprite.scale.set((3.6 * deep) / w, (64 * deep) / h);
        sprite.rotation = Math.atan2(-weather.wind, 900);
        sprite.alpha = 0.26 + deep * 0.36;
      } else {
        sprite.scale.set(((weather.falls === "tuyet" ? 11 : 44) * deep) / w);
        sprite.alpha = weather.falls === "tuyet" ? 0.45 + deep * 0.45 : 1;
      }
      this.rain.addChild(sprite);
      this.drops.push({ sprite, deep, spin: weather.falls === "da" ? (Math.random() - 0.5) * 7 : 0, phase: Math.random() * 7 });
    }
    if (weather.splash) for (let i = 0; i < many / 4; i++) {
      const sprite = new Sprite({ ...(this.bits.vong && { texture: this.bits.vong }), anchor: 0.5, tint: weather.tint });
      this.rain.addChild(sprite);
      this.splashes.push({ sprite, age: Math.random() });
    }
  }

  private fall({ falls, wind }: Weather, seconds: number, dt: number, width: number, height: number): void {
    const speed = { mua: 940, tuyet: 58, da: 330 }[falls];
    for (const { sprite, deep, spin, phase } of this.drops) {
      sprite.x += (wind + (falls === "tuyet" ? Math.sin(seconds * 1.1 + phase) * 26 : 0)) * deep * dt;
      sprite.y += speed * deep * dt;
      sprite.rotation += spin * dt;
      if (sprite.y > height + 40) [sprite.x, sprite.y] = [Math.random() * (width + 200) - 40, -40 - Math.random() * 60];
      if (sprite.x < -60) sprite.x = width + 50;
      else if (sprite.x > width + 60) sprite.x = -50;
    }
    // Vòng nước loang chỗ giọt mưa chạm đất.
    for (const splash of this.splashes) {
      splash.age += dt * 2.8;
      if (splash.age >= 1) {
        splash.age = 0;
        splash.sprite.position.set(Math.random() * width, height * (0.12 + Math.random() * 0.88));
      }
      const size = 4 + splash.age * 17;
      splash.sprite.setSize(size, size * 0.5);
      splash.sprite.alpha = (1 - splash.age) * 0.5;
    }
  }

  private strike({ lightning }: Weather, seconds: number, dt: number, width: number, height: number): void {
    this.lit = Math.max(0, this.lit - dt * 2.6);
    // Chớp hai nhịp: sáng, tối nhanh, sáng lại rồi tắt. Độ sáng giữ thấp để không chói mắt.
    this.flash.alpha = this.lit * (this.lit > 0.55 && this.lit < 0.75 ? 0.08 : 0.24);
    if (!lightning || !lively()) return;
    if (!this.nextBolt) this.nextBolt = seconds + 1.2;
    if (seconds < this.nextBolt) return;
    this.nextBolt = seconds + lightning[0] + Math.random() * (lightning[1] - lightning[0]);
    this.lit = 1;
    const size = Math.min(520, height * 0.8) * (0.7 + Math.random() * 0.5);
    // Chân tia sét nằm ở khoảng bảy phần tám chiều cao ô hình.
    this.bursts.play("set", width * (0.08 + Math.random() * 0.84), height * (0.2 + Math.random() * 0.5) - size * 0.12, { size, flip: Math.random() < 0.5 });
    this.onThunder();
  }
}
