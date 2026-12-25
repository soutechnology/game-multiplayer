import { Application, Assets, Container, Sprite, type Spritesheet, type Texture } from "pixi.js";
import { reducedMotion } from "./motion.ts";

export const EFFECTS = ["trieu", "chem", "hoi_phuc", "nang_cap", "no"] as const;
export type Effect = (typeof EFFECTS)[number];

export const FRAMES = 12;
/** Đòn đánh phải nhanh và gọn, còn lên cấp, hồi phục và triều dâng thì thong thả. */
export const FPS: Record<Effect, number> = { chem: 26, no: 20, nang_cap: 13, hoi_phuc: 13, trieu: 13 };
/** Giảm chuyển động: chỉ hiện một khung rồi mờ đi. */
const STILL_FRAME = 6;
const STILL_MS = 700;
/** Nhiều hơn chừng này thì bỏ bớt cái cũ nhất, để trận đông không kéo tụt tốc độ khung hình. */
const MAX_ACTIVE = 16;

let sheets: Promise<Record<Effect, Texture[]>> | null = null;
/** Các tấm hình chỉ tải một lần, bản đồ và trại dùng chung. */
export function loadEffects(): Promise<Record<Effect, Texture[]>> {
  sheets ??= Promise.all(EFFECTS.map(async (name) => {
    const sheet = await Assets.load<Spritesheet>(`/hieu_ung/${name}@2x.json`);
    return [name, sheet.animations[name]!] as const;
  })).then((all) => Object.fromEntries(all) as Record<Effect, Texture[]>);
  sheets.catch(() => { sheets = null; });
  return sheets;
}

/** Khung hình và độ rõ ở một thời điểm, null là đã hết. Hai khung cuối mờ dần như ghi chú của bộ hình. */
export function frameAt(elapsed: number, still: boolean, fps: number): { frame: number; alpha: number } | null {
  if (still) return elapsed >= STILL_MS ? null : { frame: STILL_FRAME, alpha: Math.min(1, (2 * (STILL_MS - elapsed)) / STILL_MS) };
  const at = (Math.max(0, elapsed) * fps) / 1_000;
  if (at >= FRAMES) return null;
  return { frame: Math.floor(at), alpha: Math.min(1, 0.4 + at, (FRAMES - at) / 2) };
}

interface Playing { sprite: Sprite; frames: Texture[]; start: number; still: boolean; fps: number }
export interface PlayOptions { /** Bề rộng ô hình. */ size?: number; /** Lật ngang. */ flip?: boolean }

/** Phát hiệu ứng một lần trong một lớp PixiJS rồi tự hủy. Hình gốc nằm trong bộ nhớ đệm nên không bị hủy theo. */
export class EffectPlayer {
  readonly layer = new Container({ eventMode: "none" });
  private textures: Record<Effect, Texture[]> | null = null;
  private readonly playing = new Set<Playing>();

  constructor() {
    loadEffects().then((textures) => { this.textures = textures; }, (error) => console.warn("Không tải được hiệu ứng", error));
  }

  get active(): number { return this.playing.size; }

  play(name: Effect, x: number, y: number, { size = 160, flip = false }: PlayOptions = {}): boolean {
    if (!this.textures || this.layer.destroyed) return false;
    if (this.playing.size >= MAX_ACTIVE) this.remove(this.playing.values().next().value!);
    const frames = this.textures[name];
    const sprite = new Sprite({ texture: frames[0]!, anchor: 0.5, x, y, alpha: 0 });
    const scale = size / frames[0]!.width;
    sprite.scale.set(flip ? -scale : scale, scale);
    this.layer.addChild(sprite);
    this.playing.add({ sprite, frames, start: performance.now(), still: reducedMotion(), fps: FPS[name] });
    return true;
  }

  update(now = performance.now()): void {
    for (const item of this.playing) {
      const at = frameAt(now - item.start, item.still, item.fps);
      if (!at) {
        this.remove(item);
        continue;
      }
      item.sprite.texture = item.frames[at.frame]!;
      item.sprite.alpha = at.alpha;
    }
  }

  clear(): void {
    for (const item of this.playing) this.remove(item);
  }

  private remove(item: Playing): void {
    this.playing.delete(item);
    item.sprite.destroy();
  }
}

/**
 * Lớp PixiJS trong suốt phủ lên trại, vì trại vẽ bằng HTML nằm trên bản đồ.
 * Chỉ chạy khi có hiệu ứng, xong thì ẩn và dừng hẳn.
 */
export class EffectOverlay {
  private readonly app = new Application();
  private readonly player = new EffectPlayer();
  private ready = false;
  private destroyed = false;

  async mount(host: HTMLElement): Promise<void> {
    await this.app.init({
      preference: "webgl", resizeTo: host, backgroundAlpha: 0, antialias: false, autoDensity: true, autoStart: false,
      resolution: Math.min(devicePixelRatio, 2),
    });
    if (this.destroyed) return this.app.destroy({ removeView: true });
    this.app.canvas.className = "fx";
    this.app.canvas.hidden = true;
    host.appendChild(this.app.canvas);
    this.app.stage.addChild(this.player.layer);
    this.app.ticker.add(() => {
      this.player.update();
      if (this.player.active) return;
      this.app.ticker.stop();
      this.app.canvas.hidden = true;
    });
    this.ready = true;
  }

  /** Tọa độ tính theo màn hình. */
  play(name: Effect, x: number, y: number, options?: PlayOptions): void {
    if (!this.ready || !this.player.play(name, x, y, options)) return;
    this.app.canvas.hidden = false;
    this.app.ticker.start();
  }

  destroy(): void {
    this.destroyed = true;
    if (!this.ready) return;
    this.ready = false;
    this.player.clear();
    this.app.destroy({ removeView: true }, { children: true });
  }
}
