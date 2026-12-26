import { reducedMotion } from "./motion.ts";

/** 0 nhẹ, 1 vừa, 2 đầy đủ. */
export type Level = 0 | 1 | 2;
export const CHOICES = ["tu_dong", "day_du", "vua", "nhe"] as const;
export type Choice = (typeof CHOICES)[number];
const FIXED: Record<Exclude<Choice, "tu_dong">, Level> = { day_du: 2, vua: 1, nhe: 0 };

export interface Budget {
  /** Số điểm vẽ trên một điểm màn hình. */
  resolution: number;
  fps: number;
  /** Số hạt bay cùng lúc nhiều nhất, và sinh nhiều ít so với mức đầy đủ. */
  motes: number;
  rich: number;
  /** Số hiệu ứng lớn phát cùng lúc. */
  bursts: number;
  /** Cây cỏ nghiêng theo gió. */
  sway: boolean;
  shake: boolean;
  /** Số hạt mưa hoặc tuyết. */
  drops: number;
  /** Hình nào giải mã ở nửa cỡ, bộ nhớ còn một phần tư: chỉ quân lính, hay mọi hình. */
  half: "khong" | "quan" | "het";
  /** Hình không ai dùng nữa thì giữ thêm chừng này rồi bỏ. */
  keepMs: number;
}
export const BUDGETS: Record<Level, Budget> = {
  2: { resolution: 2, fps: 60, motes: 420, rich: 1, bursts: 22, sway: true, shake: true, drops: 190, half: "khong", keepMs: 30_000 },
  1: { resolution: 1.5, fps: 60, motes: 220, rich: 0.6, bursts: 14, sway: true, shake: true, drops: 100, half: "quan", keepMs: 12_000 },
  0: { resolution: 1, fps: 30, motes: 90, rich: 0.3, bursts: 8, sway: false, shake: false, drops: 45, half: "het", keepMs: 4_000 },
};

/** Đoán sức máy lúc mới mở. Trình duyệt không cho biết gì thì coi như máy khá. */
export function guessLevel(memory: number | undefined, cores: number | undefined, phone: boolean): Level {
  if ((memory ?? 8) <= 2 || (cores ?? 8) <= 2) return 0;
  return phone || (memory ?? 8) <= 4 || (cores ?? 8) < 4 ? 1 : 2;
}

/** Mỗi đợt xem chừng này khung hình. Lấy số giữa nên vài lần khựng do tải hình không làm tụt mức. */
const WINDOW = 90;
/** Khung giữa lâu hơn chừng này là dưới 28 hình một giây. */
const SLOW_MS = 36;
/** Trang bị che hoặc máy vừa thức dậy thì khoảng cách rất dài, không tính. */
const PAUSE_MS = 400;

/** Theo dõi tốc độ vẽ. Chậm hai đợt liền thì báo một lần để giảm hiệu ứng. */
export class FrameWatch {
  private readonly times: number[] = [];
  private slow = 0;

  /** ms: khoảng cách từ khung trước. Trả về true khi nên giảm một mức. */
  feed(ms: number): boolean {
    if (ms <= 0 || ms > PAUSE_MS) return false;
    this.times.push(ms);
    if (this.times.length < WINDOW) return false;
    const middle = this.times.sort((a, b) => a - b)[WINDOW >> 1]!;
    this.times.length = 0;
    this.slow = middle > SLOW_MS ? this.slow + 1 : 0;
    if (this.slow < 2) return false;
    this.slow = 0;
    return true;
  }
}

const CHOICE_KEY = "trieu-rut.hieu-ung";
/** Có mặt khi game đang mở trước mắt người chơi, gỡ khi rời đi êm đẹp. Mở lại mà còn thấy nghĩa là lần trước bị văng. */
const RUNNING_KEY = "trieu-rut.dang-choi";

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** Mức hiệu ứng đang dùng: người chơi tự chọn, hoặc game tự đoán rồi giảm dần khi máy đuối. */
export class Quality {
  private choice: Choice;
  private auto: Level;
  private readonly listeners = new Set<() => void>();
  private readonly store: Store;
  /** Lần chơi trước bị văng giữa chừng. */
  readonly crashed: boolean;

  constructor(store: Store, guess: Level) {
    this.store = store;
    const saved = this.read(CHOICE_KEY);
    this.choice = CHOICES.find((c) => c === saved) ?? "tu_dong";
    const last = this.read(RUNNING_KEY);
    this.crashed = last !== null;
    const before = Number(last);
    this.auto = this.crashed && before >= 0 && before <= 2 ? (Math.max(0, Math.min(guess, before - 1)) as Level) : guess;
  }

  get level(): Level { return this.choice === "tu_dong" ? this.auto : FIXED[this.choice]; }
  get budget(): Budget { return BUDGETS[this.level]; }
  readonly getChoice = (): Choice => this.choice;
  readonly getLevel = (): Level => this.level;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  set(choice: Choice): void {
    this.choice = choice;
    this.write(CHOICE_KEY, choice);
    this.changed();
  }

  /** Máy đuối, thiếu bộ nhớ hoặc vừa mất card đồ họa. Người chơi đã tự chọn mức thì giữ nguyên. */
  lower(to: Level = Math.max(0, this.auto - 1) as Level): void {
    if (this.choice !== "tu_dong" || to >= this.auto) return;
    this.auto = to;
    this.changed();
  }

  /** seen: game đang ở trước mắt người chơi. */
  mark(seen: boolean): void {
    if (seen) this.write(RUNNING_KEY, String(this.level));
    else try { this.store.removeItem(RUNNING_KEY); } catch { /* trình duyệt chặn lưu */ }
  }

  private changed(): void {
    for (const listener of this.listeners) listener();
  }

  private read(key: string): string | null {
    try { return this.store.getItem(key); } catch { return null; }
  }

  private write(key: string, value: string): void {
    try { this.store.setItem(key, value); } catch { /* trình duyệt chặn lưu thì chỉ nhớ trong lần chơi này */ }
  }
}

const noStore: Store = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
function browserStore(): Store {
  try { return globalThis.localStorage ?? noStore; } catch { return noStore; }
}
const device = globalThis.navigator as (Navigator & { deviceMemory?: number }) | undefined;
export const quality = new Quality(browserStore(), guessLevel(device?.deviceMemory, device?.hardwareConcurrency, globalThis.matchMedia?.("(pointer: coarse)").matches ?? false));

/** Có nên vẽ phần chỉ để trang trí không. */
export const lively = (): boolean => !reducedMotion();

/** Gọi khi vào game. Trả về hàm gỡ. */
export function watchDevice(onLowMemory: () => void): () => void {
  const seen = () => quality.mark(!document.hidden);
  const leave = () => quality.mark(false);
  // Vỏ ứng dụng điện thoại phát sự kiện này khi hệ điều hành báo sắp hết bộ nhớ.
  const low = () => { quality.lower(0); onLowMemory(); };
  const relabel = quality.subscribe(seen);
  seen();
  document.addEventListener("visibilitychange", seen);
  addEventListener("pagehide", leave);
  addEventListener("pageshow", seen);
  addEventListener("thieu-bo-nho", low);
  return () => {
    leave();
    relabel();
    document.removeEventListener("visibilitychange", seen);
    removeEventListener("pagehide", leave);
    removeEventListener("pageshow", seen);
    removeEventListener("thieu-bo-nho", low);
  };
}
