import { describe, expect, it } from "vitest";
import { newCamp, type CampState, type Job, type Report, noBosses, type BossView, type BossesView } from "@game/shared";
import { AudioManager, LOOPS, SOUNDS, type Sound } from "../src/fx/audio.ts";
import { bossMoments, BattleCues, GameEvents, type Moment } from "../src/fx/events.ts";

const NOW = 1_800_000_000_000;
const moment = (camp: CampState, more: Partial<Moment> = {}): Moment => ({ camp, reports: [], now: NOW, live: true, ...more });
const job = (id: string, more: object): Job => ({ id, startAt: NOW - 1_000, endAt: NOW + 1_000, paid: {}, ...more }) as Job;
const change = (camp: CampState, edit: (next: CampState) => void): CampState => { const next = structuredClone(camp); edit(next); return next; };

describe("Nhận biết chuyện vừa xảy ra", () => {
  const idle = newCamp(NOW);
  const building = change(idle, (c) => { c.jobs = [job("j1", { kind: "build", building: "ruong" })]; });
  const done = change(idle, (c) => { c.buildings.ruong.level = 1; });

  it("xây và lên cấp chỉ báo một lần dù máy chủ gửi lại trạng thái cũ", () => {
    const events = new GameEvents();
    expect(events.next(moment(idle))).toEqual([]);
    expect(events.next(moment(building))).toEqual([{ kind: "buildStarted", building: "ruong" }]);
    expect(events.next(moment(building))).toEqual([]);
    expect(events.next(moment(done))).toEqual([{ kind: "leveled", building: "ruong", level: 1 }]);
    // Đồng hồ hai bên lệch nhau có thể làm việc vừa xong hiện lại trong chốc lát.
    expect(events.next(moment(building))).toEqual([]);
    expect(events.next(moment(done))).toEqual([]);
  });

  it("nối lại thì không phát bù những gì đã xảy ra lúc vắng mặt", () => {
    const events = new GameEvents();
    events.next(moment(building));
    expect(events.next(moment(building, { live: false }))).toEqual([]);
    expect(events.next(moment(done))).toEqual([]);
    expect(events.next(moment(done))).toEqual([]);
  });

  it("rèn kỹ năng hay chiêu mộ tướng chỉ báo một lần", () => {
    const events = new GameEvents();
    const start = newCamp(NOW, "moc_khe", "kieu_thanh_moc");
    const forged = change(start, (c) => { c.leaders.owned.kieu_thanh_moc!.skills[0] = 2; });
    events.next(moment(start));
    expect(events.next(moment(forged))).toEqual([{ kind: "forged" }]);
    expect(events.next(moment(start))).toEqual([]);
    expect(events.next(moment(forged))).toEqual([]);
  });

  it("chữa xong mới báo, hủy mẻ luyện thì không", () => {
    const events = new GameEvents();
    events.next(moment(change(idle, (c) => { c.jobs = [job("h", { kind: "heal", troops: {} }), job("t", { kind: "train" })]; })));
    expect(events.next(moment(change(idle, (c) => { c.jobs = [job("h", { kind: "heal", troops: {} })]; })))).toEqual([]);
    expect(events.next(moment(change(idle, (c) => { c.stats.healed = 5; })))).toEqual([{ kind: "healed" }]);
  });

  it("luyện lính báo lúc bắt đầu và lúc xong", () => {
    const events = new GameEvents();
    events.next(moment(idle));
    expect(events.next(moment(change(idle, (c) => { c.jobs = [job("t", { kind: "train" })]; })))).toEqual([{ kind: "trainStarted" }]);
    expect(events.next(moment(change(idle, (c) => { c.stats.trained = 5; })))).toEqual([{ kind: "trained" }]);
  });

  it("thưởng nhiệm vụ và hàng về trại mỗi thứ báo một lần, dòng cũ thì bỏ qua", () => {
    const events = new GameEvents();
    const report = (id: string, at: number) => ({ id, at, x: 0, y: 0, kind: "gather", resource: "go", amount: 40, round: 1 }) as Report;
    events.next(moment(idle));
    const fresh = moment(idle, { reports: [report("a", NOW - 500), report("b", NOW - 60_000)] });
    expect(events.next(fresh)).toEqual([{ kind: "received", bag: { go: 40 }, minutes: 0 }]);
    expect(events.next({ ...fresh, reports: [...fresh.reports] })).toEqual([]);
  });
});

describe("Nhịp hiệu ứng trong trận", () => {
  it("va chạm một lần, chém giãn cách, và xem lại cùng nhịp không phát thêm", () => {
    const cues = new BattleCues();
    expect(cues.cue("a", NOW, NOW + 100, 0)).toEqual({ clash: true, slash: false });
    expect(cues.cue("a", NOW, NOW + 450, 1)).toEqual({ clash: false, slash: true });
    expect(cues.cue("a", NOW, NOW + 460, 1).slash).toBe(false);
    expect(cues.cue("a", NOW, NOW + 700, 2).slash).toBe(false);
    expect(cues.cue("a", NOW, NOW + 1_400, 3).slash).toBe(true);
  });
  it("mở game giữa trận thì không phát lại va chạm", () => {
    expect(new BattleCues().cue("a", NOW - 8_000, NOW, 12)).toEqual({ clash: false, slash: false });
  });
});

describe("AudioManager", () => {
  class Source { onended: (() => void) | null = null; buffer: unknown; connect = (to: unknown) => to; disconnect() {} at = 0; loopStart = 0; loopEnd = 0; start(_when = 0, at = 0) { this.at = at; started.push(this); } stop() { this.onended?.(); } }
  let started: Source[] = [];
  const setup = async (saved?: string, sounds = true) => {
    started = [];
    const store = new Map(saved ? [["trieu-rut.am-thanh", saved]] : []);
    const limiter = () => ({ threshold: { value: 0 }, knee: { value: 0 }, ratio: { value: 0 }, attack: { value: 0 }, release: { value: 0 }, connect: (to: unknown) => to });
    const gains: { gain: { value: number } }[] = [];
    const context = {
      currentTime: 0, state: "running", destination: {}, resume: async () => {}, suspend: async () => {},
      createGain: () => { const node = { gain: { value: 1, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: (to: unknown) => to, disconnect() {} }; gains.push(node); return node; },
      createDynamicsCompressor: limiter,
      createBufferSource: () => new Source(), decodeAudioData: async (data: ArrayBuffer) => ({ from: new TextDecoder().decode(data) }),
    };
    globalThis.fetch = (async (url: string) => new Response(url)) as unknown as typeof fetch;
    const audio = new AudioManager({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) }, () => context as unknown as AudioContext);
    if (sounds) audio.preload();
    audio.unlock();
    await new Promise((resolve) => setTimeout(resolve, 20));
    return { audio, context, store, master: gains[0]! };
  };

  it("không phát dồn cùng một tiếng và giới hạn tổng số tiếng", async () => {
    const { audio, context } = await setup();
    expect(audio.play("chem")).toBe(true);
    expect(audio.play("chem")).toBe(false);
    context.currentTime = 1;
    expect(audio.play("chem")).toBe(true);
    context.currentTime = 2;
    expect(audio.play("chem")).toBe(false);
    const others = (Object.keys(SOUNDS) as Sound[]).filter((n) => n !== "chem").map((n) => audio.play(n));
    expect(others.filter(Boolean)).toHaveLength(5);
    for (const source of started) source.onended?.();
    context.currentTime = 10;
    expect(audio.play("chem")).toBe(true);
  });

  it("tiếng có nhiều bản thu thì phát xoay vòng", async () => {
    const { audio, context } = await setup();
    for (let i = 0; i < 4; i++) {
      context.currentTime = i * 10;
      expect(audio.play("chem")).toBe(true);
      started.at(-1)!.onended?.();
    }
    expect(started.map((s) => (s.buffer as { from: string }).from)).toEqual(["/am_thanh/chem.mp3", "/am_thanh/chem_2.mp3", "/am_thanh/chem_3.mp3", "/am_thanh/chem.mp3"]);
  });

  it("nhạc mở đầu chạy đoạn dạo một lần rồi mới lặp", async () => {
    const { audio } = await setup();
    audio.scene(["nhac_mo_dau"]);
    await new Promise((resolve) => setTimeout(resolve, 20));
    const { intro, seconds } = LOOPS.nhac_mo_dau;
    expect(started.map(({ at, loopStart, loopEnd }) => ({ at, loopStart, loopEnd }))).toEqual([{ at: 0.5, loopStart: 0.5 + intro, loopEnd: 0.5 + intro + seconds }]);
  });

  it("trang ngoài chỉ phát nhạc, chưa tải tiếng động", async () => {
    const { audio } = await setup(undefined, false);
    expect(audio.play("chem")).toBe(false);
    audio.preload();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(audio.play("chem")).toBe(true);
  });

  it("nhớ lựa chọn, tắt là im ngay", async () => {
    const { audio, store, master } = await setup('{"on":true,"volume":0.5}');
    expect(audio.getSettings()).toEqual({ on: true, volume: 0.5, music: 0.5, musicOn: true });
    expect(master.gain.value).toBe(0.5);
    audio.set({ on: false });
    expect(audio.play("nut")).toBe(false);
    expect(master.gain.value).toBe(0);
    expect(JSON.parse(store.get("trieu-rut.am-thanh")!)).toEqual({ on: false, volume: 0.5, music: 0.5, musicOn: true });
  });

  it("tắt riêng nhạc thì tiếng động vẫn còn, bật lại thì nhạc chạy tiếp", async () => {
    const { audio, context } = await setup('{"musicOn":false}');
    const wait = () => new Promise((resolve) => setTimeout(resolve, 20));
    audio.scene(["nhac_trai", "mt_rung"]);
    await wait();
    const loops = () => started.map((s) => (s.buffer as { from: string }).from);
    expect(loops()).toEqual(["/am_thanh/mt_rung.mp3"]);
    context.currentTime = 1;
    expect(audio.play("nut")).toBe(true);
    audio.set({ musicOn: true });
    await wait();
    expect(loops()).toContain("/am_thanh/nhac_trai.mp3");
  });

  it("dữ liệu lưu bị hỏng thì dùng mặc định", async () => {
    expect((await setup("{hỏng")).audio.getSettings()).toEqual({ on: true, volume: 0.6, music: 0.5, musicOn: true });
  });
});

describe("trùm lên tiếng", () => {
  const view = (left: number, minutes: number, id = "a"): BossesView => ({ ...noBosses(), list: [{ id, boss: "cua_ganh_cho", openAt: 1_000, left, me: { minutes } } as BossView] });
  it("nói một lần khi vừa tới, khi mình vào trận và khi gần gục", () => {
    expect(bossMoments(noBosses(), view(1, 0), 500)).toEqual([{ boss: "cua_ganh_cho", moment: "hien" }]);
    expect(bossMoments(view(1, 0), view(1, 0.1), 2_000)).toEqual([{ boss: "cua_ganh_cho", moment: "danh" }]);
    expect(bossMoments(view(0.3, 1), view(0.2, 2), 3_000)).toEqual([{ boss: "cua_ganh_cho", moment: "yeu" }]);
    expect(bossMoments(view(0.2, 1), view(0.1, 2), 3_000)).toEqual([]);
  });
  it("người đứng ngoài và người mở game giữa trận không nghe bù", () => {
    expect(bossMoments(noBosses(), view(0.5, 0), 2_000)).toEqual([]);
    expect(bossMoments(view(0.3, 0), view(0.2, 0), 3_000)).toEqual([]);
  });
});
