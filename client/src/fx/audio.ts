import type { Beast } from "@game/shared";

/** Âm hành động trong assets/am_thanh. */
export const SOUNDS = {
  /** gap: hai lần phát cách nhau ít nhất chừng này mili giây. voices: tối đa mấy tiếng cùng lúc.
   * takes: có mấy bản thu, phát xoay vòng cho đỡ lặp. Bản đầu là <tên>.mp3, các bản sau là <tên>_2.mp3, <tên>_3.mp3… */
  nut: { gap: 50, voices: 2, gain: 0.9 },
  nhan_do: { gap: 400, voices: 1, gain: 1.8 },
  xay_dung: { gap: 500, voices: 1, gain: 1 },
  va_cham: { gap: 350, voices: 2, gain: 0.7, takes: 3 },
  trieu: { gap: 1_000, voices: 1, gain: 1.5 },
  chem: { gap: 350, voices: 2, gain: 0.5, takes: 3 },
  hoi_phuc: { gap: 800, voices: 1, gain: 1.4 },
  nang_cap: { gap: 800, voices: 1, gain: 0.9 },
  mo: { gap: 120, voices: 1, gain: 0.45 },
  dong: { gap: 120, voices: 1, gain: 0.4 },
  bao: { gap: 600, voices: 1, gain: 0.5 },
  loi: { gap: 400, voices: 1, gain: 0.55 },
  dat_nha: { gap: 200, voices: 1, gain: 0.9 },
  len_duong: { gap: 700, voices: 1, gain: 0.75 },
  tham_do: { gap: 700, voices: 1, gain: 0.6 },
  coi: { gap: 4_000, voices: 1, gain: 0.85 },
  thang: { gap: 2_000, voices: 1, gain: 0.85 },
  thua: { gap: 2_000, voices: 1, gain: 0.75 },
  /** Tiếng sấm lúc có giông. */
  sam: { gap: 1_800, voices: 2, gain: 0.7 },
  tin_nhan: { gap: 1_500, voices: 1, gain: 0.4 },
  ngoc: { gap: 800, voices: 1, gain: 0.7 },
  chat_cay: { gap: 800, voices: 1, gain: 0.8 },
  /** Bắt đầu một mẻ luyện, và lúc lính luyện xong ra xếp hàng. */
  luyen_quan: { gap: 700, voices: 1, gain: 0.55 },
  quan_xong: { gap: 1_500, voices: 1, gain: 0.55 },
  /** Đổi giữa trại và bản đồ, và chạm vào một chỗ trên bản đồ. */
  chuyen_canh: { gap: 400, voices: 1, gain: 0.35 },
  cham_dat: { gap: 120, voices: 1, gain: 0.4 },
  /** Lính hô lúc xông vào và lúc thắng trận. */
  ho_xung_tran: { gap: 2_500, voices: 1, gain: 0.7 },
  ho_thang: { gap: 3_000, voices: 1, gain: 0.6 },
  /** Tiếng gầm: gam_<loài thú>, gam_cuop là cướp đói, gam_<trùm> theo mã trong lines.ts. */
  gam_oc_bun: { gap: 1_500, voices: 1, gain: 0.7 },
  gam_quan_reu: { gap: 1_500, voices: 1, gain: 0.7 },
  gam_cua_dat: { gap: 1_500, voices: 1, gain: 0.65 },
  gam_thu_gio: { gap: 1_500, voices: 1, gain: 0.7 },
  gam_cuop: { gap: 1_500, voices: 1, gain: 0.65 },
  gam_tuong_canh_nut: { gap: 4_000, voices: 1, gain: 0.95 },
  gam_co_muoi: { gap: 4_000, voices: 1, gain: 0.8 },
  gam_cua_ganh_cho: { gap: 4_000, voices: 1, gain: 0.95 },
  gam_song_tuong_bun: { gap: 4_000, voices: 1, gain: 0.95 },
  gam_nguoi_giu_day: { gap: 4_000, voices: 1, gain: 1 },
} as const;
export type Sound = keyof typeof SOUNDS;
/** Tên các tệp của một tiếng, không kèm đuôi. */
export function takesOf(name: Sound): string[] {
  const sound: { gap: number; takes?: number } = SOUNDS[name];
  return Array.from({ length: sound.takes ?? 1 }, (_, i) => (i ? `${name}_${i + 1}` : name));
}
const TAKES = (Object.keys(SOUNDS) as Sound[]).flatMap(takesOf);
export const roarOf = ({ beast, bandit }: { beast: Beast; bandit?: true }): Sound => (bandit ? "gam_cuop" : `gam_${beast}`);

/**
 * Nhạc và tiếng môi trường chạy lặp. seconds là độ dài đúng một vòng, của tiếng mt_ do art/am_thanh/lam_nhac.py in ra.
 * Tệp ghi dư nửa giây ở hai đầu, nên chỉ lặp phần giữa là không nghe thấy mối nối. intro: đoạn dạo chỉ nghe một lần rồi mới vào vòng.
 * Năm bài nhac_ là nhạc Suno, độ dài do assets/goc/am-thanh/nhac.py in ra.
 */
export const LOOPS = {
  nhac_mo_dau: { intro: 42.3, seconds: 74.165, gain: 1.1, music: true },
  nhac_trai: { intro: 12.63, seconds: 83.57, gain: 1.1, music: true },
  nhac_ban_do: { intro: 20.61, seconds: 57.787, gain: 1.1, music: true },
  nhac_tran: { intro: 14.08, seconds: 51.586, gain: 1.1, music: true },
  nhac_trum: { intro: 6.16, seconds: 84.806, gain: 1.1, music: true },
  mt_rung: { seconds: 40, gain: 0.7, music: false },
  mt_bien: { seconds: 36, gain: 0.6, music: false },
  mt_mua: { seconds: 20, gain: 0.6, music: false },
} as const;
export type Loop = keyof typeof LOOPS;
const LOOP_PAD = 0.5;
/** Chuyển cảnh thì bản cũ nhỏ dần trong lúc bản mới to dần. */
const FADE = 1.6;

/** Tổng số tiếng được chồng lên nhau, tính mọi loại. */
const MAX_VOICES = 7;
const KEY = "trieu-rut.am-thanh";

/** on: công tắc chung. volume: âm hành động và môi trường. music: nhạc nền, musicOn là công tắc riêng của nhạc, tắt thì vẫn nhớ mức to nhỏ. */
export interface AudioSettings { on: boolean; volume: number; music: number; musicOn: boolean }
type Store = Pick<Storage, "getItem" | "setItem">;

function load(store: Store): AudioSettings {
  try {
    const { on, volume, music, musicOn } = JSON.parse(store.getItem(KEY) ?? "{}");
    const share = (n: unknown, usual: number) => (typeof n === "number" && n >= 0 && n <= 1 ? n : usual);
    return { on: on !== false, volume: share(volume, 0.6), music: share(music, 0.5), musicOn: musicOn !== false };
  } catch {
    return { on: true, volume: 0.6, music: 0.5, musicOn: true };
  }
}

/**
 * Mọi tiếng trong game đi qua đây. Trình duyệt chỉ cho phát sau lần chạm đầu tiên, nên trước lúc đó mọi lệnh phát bị bỏ qua
 * chứ không dồn lại. Tệp chỉ tải một lần và giữ dạng đã giải mã.
 */
export class AudioManager {
  private context: AudioContext | null = null;
  /** Trang giới thiệu chỉ cần nhạc. Tiếng động đợi tới khi người ta sắp vào game mới tải. */
  private wantSounds = false;
  private master: GainNode | null = null;
  private musicMaster: GainNode | null = null;
  private wanted: readonly Loop[] = [];
  private readonly loops = new Map<Loop, { source: AudioBufferSourceNode; level: GainNode }>();
  private readonly fetching = new Set<Loop>();
  private readonly files = new Map<string, Promise<ArrayBuffer | null>>();
  private readonly buffers = new Map<string, AudioBuffer>();
  /** Tiếng nào phát tới lượt thứ mấy, để xoay vòng các bản thu. */
  private readonly turn = new Map<Sound, number>();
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
    if (this.musicMaster) this.musicMaster.gain.value = this.musicLevel();
    this.tuneLoops();
    if (!this.settings.on) for (const source of this.playing.keys()) source.stop();
    for (const listener of this.listeners) listener();
  }

  /** Tải sẵn tiếng động, chưa cần người chơi chạm. */
  preload(): void {
    if (this.wantSounds) return;
    this.wantSounds = true;
    for (const name of TAKES) void (this.context ? this.decode(name) : this.file(name));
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
      // Nhiều tiếng to dồn một lúc thì ghìm lại cho khỏi vỡ. Tiếng thường ngày nằm dưới ngưỡng nên không đổi.
      const limiter = this.context.createDynamicsCompressor();
      limiter.threshold.value = -6;
      limiter.knee.value = 0;
      limiter.ratio.value = 20;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.2;
      limiter.connect(this.context.destination);
      this.master.connect(limiter);
      this.musicMaster = this.context.createGain();
      this.musicMaster.gain.value = this.musicLevel();
      this.musicMaster.connect(limiter);
      if (this.wantSounds) for (const name of TAKES) void this.decode(name);
      this.tuneLoops();
    }
    if (this.context.state !== "running") void this.context.resume().catch(() => undefined);
  }

  /** Trang bị ẩn thì ngừng hẳn, đỡ tốn pin và không kêu ngầm. */
  setHidden(hidden: boolean): void {
    if (this.context) void (hidden ? this.context.suspend() : this.context.resume()).catch(() => undefined);
  }

  /** delay: chờ mấy giây rồi mới kêu. Trả về true khi có phát. Vừa phát xong tiếng đó hoặc đang quá nhiều tiếng thì bỏ qua. */
  play(name: Sound, delay = 0): boolean {
    const { context, master } = this;
    const ready = takesOf(name).flatMap((take) => this.buffers.get(take) ?? []);
    const turn = this.turn.get(name) ?? 0;
    const buffer = ready[turn % ready.length];
    if (!this.settings.on || this.settings.volume === 0 || !context || !master || !buffer || context.state !== "running") return false;
    const { gap, voices, gain } = SOUNDS[name];
    const now = context.currentTime * 1_000;
    if (now - (this.lastAt.get(name) ?? -Infinity) < gap || this.playing.size >= MAX_VOICES) return false;
    if ([...this.playing.values()].filter((n) => n === name).length >= voices) return false;
    this.lastAt.set(name, now);
    this.turn.set(name, turn + 1);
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
    source.start(context.currentTime + delay);
    return true;
  }

  /** Đổi nhạc nền và tiếng môi trường theo cảnh đang xem. Gọi lại với cùng danh sách thì không có gì xảy ra. */
  scene(loops: readonly Loop[]): void {
    this.wanted = loops;
    this.tuneLoops();
  }

  private audible = (name: Loop) => this.settings.on && (LOOPS[name].music ? this.musicLevel() : this.settings.volume) > 0;

  /** Tắt dần bản không còn cần, bật dần bản cần. Bản đã tắt thì bỏ hẳn, vì nhạc đã giải mã chiếm cả chục MB. */
  private tuneLoops(): void {
    const { context } = this;
    if (!context) return;
    for (const [name, { source, level }] of this.loops) {
      if (this.wanted.includes(name) && this.audible(name)) continue;
      this.loops.delete(name);
      const now = context.currentTime;
      level.gain.cancelScheduledValues(now);
      level.gain.setValueAtTime(level.gain.value, now);
      level.gain.linearRampToValueAtTime(0, now + FADE);
      source.stop(now + FADE);
    }
    for (const name of this.wanted) {
      if (this.loops.has(name) || this.fetching.has(name) || !this.audible(name)) continue;
      this.fetching.add(name);
      void this.startLoop(name).finally(() => this.fetching.delete(name));
    }
  }

  private async startLoop(name: Loop): Promise<void> {
    const { context } = this;
    const data = await fetch(`/am_thanh/${name}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
    if (!data || !context) return;
    const buffer = await context.decodeAudioData(data).catch(() => null);
    // Trong lúc tải người chơi có thể đã chuyển cảnh.
    if (!buffer || !this.wanted.includes(name) || !this.audible(name)) return;
    const { intro = 0, seconds, gain, music }: { intro?: number; seconds: number; gain: number; music: boolean } = LOOPS[name];
    const source = context.createBufferSource();
    const level = context.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = LOOP_PAD + intro;
    source.loopEnd = LOOP_PAD + intro + seconds;
    const now = context.currentTime;
    level.gain.setValueAtTime(0, now);
    level.gain.linearRampToValueAtTime(gain, now + FADE);
    source.connect(level).connect((music ? this.musicMaster : this.master)!);
    source.onended = () => { source.disconnect(); level.disconnect(); };
    source.start(now, LOOP_PAD);
    this.loops.set(name, { source, level });
  }

  private musicLevel = () => (this.settings.on && this.settings.musicOn ? this.settings.music : 0);
  /** Dùng thẳng số trên thanh kéo. Bình phương lên thì ở mức mặc định nhạc nhỏ tới mức loa máy tính gần như không nghe thấy. */
  private level = () => (this.settings.on ? this.settings.volume : 0);

  private file(name: string): Promise<ArrayBuffer | null> {
    let file = this.files.get(name);
    if (!file) {
      file = fetch(`/am_thanh/${name}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
      this.files.set(name, file);
    }
    return file;
  }

  private async decode(name: string): Promise<void> {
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
  const unlock = () => audio.unlock();
  addEventListener("pointerup", unlock, true);
  addEventListener("keydown", unlock, true);
  document.addEventListener("visibilitychange", () => audio.setHidden(document.hidden));
  document.addEventListener("click", (e) => {
    // Nút đóng cửa sổ có tiếng riêng.
    if (e.target instanceof Element && e.target.closest("button:not(.close), summary")) audio.play("nut");
  }, true);
}
