import { Container, Sprite, type Texture } from "pixi.js";
import { reducedMotion } from "./motion.ts";
import { quality } from "./quality.ts";
import { holdSheet, type Hold } from "./sheets.ts";

export const EFFECTS = ["trieu", "chem", "hoi_phuc", "nang_cap", "no", "lenh", "soc", "mung", "set", "khien"] as const;
export type Effect = (typeof EFFECTS)[number];

export const FRAMES = 12;
/** Vòng dưới chân của hiệu ứng nâng cấp và hồi phục nằm thấp hơn tâm khung hình chừng này cạnh khung. */
export const GROUND_AT = 0.27;
/** Đòn đánh phải nhanh và gọn, còn lên cấp, hồi phục và triều dâng thì thong thả. */
export const FPS: Record<Effect, number> = { chem: 26, no: 20, nang_cap: 13, hoi_phuc: 13, trieu: 13, lenh: 17, soc: 17, mung: 9, set: 22, khien: 10 };
/** Giảm chuyển động: chỉ hiện một khung rồi mờ đi. */
const STILL_FRAME = 6;
const STILL_MS = 700;
/** Gói hình tải xong muộn hơn chừng này thì chuyện đã qua, không phát nữa. */
const LATE_MS = 900;

interface Sheet { hold: Hold; frames: Texture[] | null; users: number }
const sheets = new Map<Effect, Sheet>();

/** Mượn gói hình của một hiệu ứng. Không ai phát nữa thì kho tự bỏ. */
function borrow(name: Effect): Sheet {
  let sheet = sheets.get(name);
  if (!sheet) {
    const fresh: Sheet = { hold: holdSheet(`/hieu_ung/${name}@2x.json`), frames: null, users: 0 };
    fresh.hold.ready.then(({ animations }) => { fresh.frames = animations[name]!; }, () => { if (sheets.get(name) === fresh) sheets.delete(name); });
    sheets.set(name, fresh);
    sheet = fresh;
  }
  sheet.users++;
  return sheet;
}

function giveBack(name: Effect, sheet: Sheet): void {
  if (--sheet.users > 0) return;
  sheet.hold.free();
  if (sheets.get(name) === sheet) sheets.delete(name);
}

/** Tải sẵn để lần phát đầu không trễ. Kho giữ thêm một lúc rồi bỏ nếu không dùng tới. */
export function warmEffects(names: readonly Effect[]): void {
  for (const name of names) {
    const sheet = borrow(name);
    sheet.hold.ready.then(() => giveBack(name, sheet), () => undefined);
  }
}

const kept = new Set<Effect>();
/** Tải sẵn và giữ luôn trong kho, cho những hiệu ứng mà trễ một chút là mất. */
export function keepEffects(names: readonly Effect[]): void {
  for (const name of names) {
    if (kept.has(name)) continue;
    kept.add(name);
    borrow(name).hold.ready.catch(() => kept.delete(name));
  }
}

/** Khung hình và độ rõ ở một thời điểm, null là đã hết. Hai khung cuối mờ dần như ghi chú của bộ hình. */
export function frameAt(elapsed: number, still: boolean, fps: number): { frame: number; alpha: number } | null {
  if (still) return elapsed >= STILL_MS ? null : { frame: STILL_FRAME, alpha: Math.min(1, (2 * (STILL_MS - elapsed)) / STILL_MS) };
  const at = (Math.max(0, elapsed) * fps) / 1_000;
  if (at >= FRAMES) return null;
  return { frame: Math.floor(at), alpha: Math.min(1, 0.4 + at, (FRAMES - at) / 2) };
}

export interface PlayOptions { /** Bề rộng ô hình. */ size?: number; /** Lật ngang. */ flip?: boolean; tint?: number; /** Chờ chừng này mili giây rồi mới phát. */ delay?: number }
interface Playing extends Required<PlayOptions> { name: Effect; sheet: Sheet; x: number; y: number; asked: number; start: number; still: boolean }

/** Danh sách hiệu ứng đang phát, dùng chung cho lớp vẽ PixiJS và lớp vẽ 2D. */
export class EffectQueue<Extra extends object = object> {
  readonly playing = new Set<Playing & Partial<Extra>>();
  private readonly onRemove: (item: Playing & Partial<Extra>) => void;

  constructor(onRemove: (item: Playing & Partial<Extra>) => void = () => {}) { this.onRemove = onRemove; }

  add(name: Effect, x: number, y: number, { size = 160, flip = false, tint = 0xffffff, delay = 0 }: PlayOptions): void {
    // Trận đông thì bỏ bớt cái cũ nhất để không kéo tụt tốc độ khung hình.
    if (this.playing.size >= quality.budget.bursts) this.remove(this.playing.values().next().value!);
    const now = performance.now();
    this.playing.add({ name, sheet: borrow(name), x, y, size, flip, tint, delay, asked: now, start: now + delay, still: reducedMotion() } as Playing & Partial<Extra>);
  }

  /** Gọi show cho từng hiệu ứng tới lượt vẽ, cái đã hết thì tự bỏ. */
  step(now: number, show: (item: Playing & Partial<Extra>, texture: Texture, alpha: number) => void): void {
    for (const item of this.playing) {
      if (now < item.start) continue;
      const { frames } = item.sheet;
      if (!frames) {
        // Đang tải: chờ tới khi có hình rồi phát từ khung đầu, quá lâu thì thôi.
        if (now - item.asked - item.delay > LATE_MS) this.remove(item);
        else if (now > item.start) item.start = now;
        continue;
      }
      const at = frameAt(now - item.start, item.still, FPS[item.name]);
      if (at) show(item, frames[at.frame]!, at.alpha);
      else this.remove(item);
    }
  }

  clear(): void { for (const item of this.playing) this.remove(item); }

  private remove(item: Playing & Partial<Extra>): void {
    this.playing.delete(item);
    this.onRemove(item);
    giveBack(item.name, item.sheet);
  }
}

/** Phát hiệu ứng một lần trong một lớp PixiJS rồi tự hủy. */
export class EffectPlayer {
  readonly layer = new Container({ eventMode: "none" });
  private readonly queue = new EffectQueue<{ sprite: Sprite }>(({ sprite }) => sprite?.destroy());

  play(name: Effect, x: number, y: number, options: PlayOptions = {}): void {
    if (!this.layer.destroyed) this.queue.add(name, x, y, options);
  }

  update(now = performance.now()): void {
    this.queue.step(now, (item, texture, alpha) => {
      if (!item.sprite) {
        item.sprite = this.layer.addChild(new Sprite({ texture, anchor: 0.5, x: item.x, y: item.y, tint: item.tint }));
        const scale = item.size / texture.width;
        item.sprite.scale.set(item.flip ? -scale : scale, scale);
      }
      item.sprite.texture = texture;
      item.sprite.alpha = alpha;
    });
  }

  clear(): void { this.queue.clear(); }
}
