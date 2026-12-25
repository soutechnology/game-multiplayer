/** Tám âm thanh trong assets/am_thanh. */
export const SOUNDS = {
  /** gap: hai lần phát cách nhau ít nhất chừng này mili giây. voices: tối đa mấy tiếng cùng lúc. */
  nut: { gap: 50, voices: 2, gain: 0.45 },
  nhan_do: { gap: 400, voices: 1, gain: 0.9 },
  xay_dung: { gap: 500, voices: 1, gain: 0.8 },
  va_cham: { gap: 350, voices: 2, gain: 0.7 },
  trieu: { gap: 1_000, voices: 1, gain: 0.9 },
  chem: { gap: 350, voices: 2, gain: 0.5 },
  hoi_phuc: { gap: 800, voices: 1, gain: 0.8 },
  nang_cap: { gap: 800, voices: 1, gain: 0.9 },
} as const;
export type Sound = keyof typeof SOUNDS;

/** Tổng số tiếng được chồng lên nhau, tính mọi loại. */
const MAX_VOICES = 5;
const KEY = "trieu-rut.am-thanh";

export interface AudioSettings { on: boolean; volume: number }
type Store = Pick<Storage, "getItem" | "setItem">;

function load(store: Store): AudioSettings {
  try {
    const { on, volume } = JSON.parse(store.getItem(KEY) ?? "{}");
    return { on: on !== false, volume: typeof volume === "number" && volume >= 0 && volume <= 1 ? volume : 0.6 };
  } catch {
    return { on: true, volume: 0.6 };
  }
}

/**
 * Mọi tiếng trong game đi qua đây. Trình duyệt chỉ cho phát sau lần chạm đầu tiên, nên trước lúc đó mọi lệnh phát bị bỏ qua
 * chứ không dồn lại. Tệp chỉ tải một lần và giữ dạng đã giải mã.
 */
export class AudioManager {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private readonly files = new Map<Sound, Promise<ArrayBuffer | null>>();
  private readonly buffers = new Map<Sound, AudioBuffer>();
  private readonly lastAt = new Map<Sound, number>();
  private readonly playing = new Map<AudioBufferSourceNode, Sound>();
  private readonly listeners = new Set<() => void>();
  private settings: AudioSettings;
  private readonly store: Store;
  private readonly createContext: () => AudioContext;

  constructor(store: Store, createContext: () => AudioContext = () => new AudioContext({ latencyHint: "interactive" })) {
    this.store = store;
    this.createContext = createContext;
    this.settings = load(store);
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
  getSettings = () => this.settings;

  set(change: Partial<AudioSettings>): void {
    this.settings = { ...this.settings, ...change };
    try { this.store.setItem(KEY, JSON.stringify(this.settings)); } catch { /* Trình duyệt chặn lưu thì vẫn dùng được trong lần chơi này. */ }
    if (this.master) this.master.gain.value = this.level();
    if (!this.settings.on) for (const source of this.playing.keys()) source.stop();
    for (const listener of this.listeners) listener();
  }

  /** Tải sẵn tệp, chưa cần người chơi chạm. */
  preload(): void {
    for (const name of Object.keys(SOUNDS) as Sound[]) void this.file(name);
  }

  /** Gọi trong lúc người chơi chạm hoặc gõ phím. Gọi lại nhiều lần không sao, iPhone cần thế sau khi có cuộc gọi đến. */
  unlock(): void {
    if (!this.context) {
      try {
        this.context = this.createContext();
      } catch {
        return;
      }
      this.master = this.context.createGain();
      this.master.gain.value = this.level();
      this.master.connect(this.context.destination);
      for (const name of Object.keys(SOUNDS) as Sound[]) void this.decode(name);
    }
    if (this.context.state !== "running") void this.context.resume().catch(() => undefined);
  }

  /** Trang bị ẩn thì ngừng hẳn, đỡ tốn pin và không kêu ngầm. */
  setHidden(hidden: boolean): void {
    if (this.context) void (hidden ? this.context.suspend() : this.context.resume()).catch(() => undefined);
  }

  /** Trả về true khi có phát. Vừa phát xong tiếng đó hoặc đang quá nhiều tiếng thì bỏ qua. */
  play(name: Sound): boolean {
    const { context, master } = this;
    const buffer = this.buffers.get(name);
    if (!this.settings.on || this.settings.volume === 0 || !context || !master || !buffer || context.state !== "running") return false;
    const { gap, voices, gain } = SOUNDS[name];
    const now = context.currentTime * 1_000;
    if (now - (this.lastAt.get(name) ?? -Infinity) < gap || this.playing.size >= MAX_VOICES) return false;
    if ([...this.playing.values()].filter((n) => n === name).length >= voices) return false;
    this.lastAt.set(name, now);
    const source = context.createBufferSource();
    const level = context.createGain();
    source.buffer = buffer;
    level.gain.value = gain;
    source.connect(level).connect(master);
    source.onended = () => {
      this.playing.delete(source);
      source.disconnect();
      level.disconnect();
    };
    this.playing.set(source, name);
    source.start();
    return true;
  }

  /** Tai nghe âm lượng theo lũy thừa, nên bình phương để thanh kéo thấy đều tay. */
  private level = () => (this.settings.on ? this.settings.volume ** 2 : 0);

  private file(name: Sound): Promise<ArrayBuffer | null> {
    let file = this.files.get(name);
    if (!file) {
      file = fetch(`/am_thanh/${name}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
      this.files.set(name, file);
    }
    return file;
  }

  private async decode(name: Sound): Promise<void> {
    const data = await this.file(name);
    this.files.delete(name);
    if (!data || !this.context) return;
    try {
      this.buffers.set(name, await this.context.decodeAudioData(data));
    } catch (error) {
      console.warn(`Không đọc được âm thanh ${name}`, error);
    }
  }
}

const memory: Store = { getItem: () => null, setItem: () => undefined };
export const audio = new AudioManager(typeof localStorage === "undefined" ? memory : localStorage);

/** Mở khóa âm thanh ở lần chạm đầu và gắn tiếng bấm cho mọi nút, kể cả nút thêm sau này. */
export function installAudio(): void {
  audio.preload();
  const unlock = () => audio.unlock();
  addEventListener("pointerup", unlock, true);
  addEventListener("keydown", unlock, true);
  document.addEventListener("visibilitychange", () => audio.setHidden(document.hidden));
  document.addEventListener("click", (e) => {
    if (e.target instanceof Element && e.target.closest("button, summary")) audio.play("nut");
  }, true);
}
