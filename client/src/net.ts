import {
  TERMS_VERSION, ALLY_LINE, claimAt, BAD_MESSAGE, CHAT, CHOOSING, CHUNK, DEFAULT_TUNING, FOG_CELL, applyCraftRules, applyEvents, applyFlameRules, applySupply, applyTuning, craftRules, flameRules, type FlameRules, marchAt, noBosses, settle,
  type MyFeedback, type AllyLine, type AllyListing, type AllyNews, type AllyState, type BossesView, type AuthResult, type ChatGroup, type ChatLine, type CampState, type ClientMessage, type Command, type CraftRules, type Faction, type FerryTransfer, type FactionsResult, type FlagView, type Leader, type Origin, type OtherEntity, type PassView, type Outpost, type Wharf, type OwnUnit, type PlayerInfo, type RankBoard, type RecoveryResult, type Report, type ServerList, type ServerMessage, type NatureView, type Ring, type SiegeView, type SignupProof, type SignupPuzzle, type TributeView, type Good, type Site, type SpiralView, type TradeState, type TradeView, type Tuning,
} from "@game/shared";

/** App đóng gói đặt VITE_SERVER_URL; bản web dùng chính địa chỉ đang mở. */
const SERVER = (import.meta.env.VITE_SERVER_URL as string | undefined) ?? globalThis.location?.origin;
const TOKEN_KEY = "trieu-rut.token";

export const savedToken = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Nhớ là tài khoản này chưa chọn phe, để tải lại trang thì vào đúng bước. Máy chủ vẫn là nơi quyết định: mất dấu này thì nó đóng đường nối bằng mã CHOOSING. */
const CHOOSING_KEY = "trieu-rut.chon-phe";
export const choosingFaction = {
  get: () => localStorage.getItem(CHOOSING_KEY) !== null,
  set: (on: boolean) => (on ? localStorage.setItem(CHOOSING_KEY, "1") : localStorage.removeItem(CHOOSING_KEY)),
};

/** Mã phiên của thế giới 2 trở đi mang số thế giới ở đầu, ví dụ `2.abc`. */
export const worldOf = (token: string): number => Number(/^(\d+)\./.exec(token)?.[1] ?? 1);

/** crypto.randomUUID chỉ có trên HTTPS, còn lúc thử qua mạng nội bộ điện thoại mở bằng HTTP. */
function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

/** Phiên đăng nhập đã hết hoặc bị thu hồi. */
export class SignedOut extends Error {}

async function request<T>(path: string, body: object, token?: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${SERVER}/api/${path}`, {
      method: "POST", headers: { "content-type": "application/json", ...(token && { authorization: `Bearer ${token}` }) }, body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Không kết nối được máy chủ. Bạn kiểm tra mạng rồi thử lại.");
  }
  const result = await response.json().catch(() => null);
  if (response.status === 401 && token) throw new SignedOut(result?.error);
  if (!response.ok) throw new Error(result?.error ?? "Máy chủ gặp lỗi. Bạn thử lại sau ít phút.");
  return result;
}

/** Máy tự giải bài toán của máy chủ trước khi đăng ký, người chơi không phải làm gì. */
async function solvePuzzle(): Promise<SignupProof> {
  const puzzle = await request<SignupPuzzle>("signup-puzzle", {});
  const worker = new Worker(new URL("./puzzle.worker.ts", import.meta.url), { type: "module" });
  try {
    return await new Promise((resolve, reject) => {
      worker.onmessage = (event: MessageEvent<SignupProof>) => resolve(event.data);
      worker.onerror = () => reject(new Error("Trình duyệt này chưa kiểm tra được. Bạn cập nhật trình duyệt rồi thử lại nhé."));
      worker.postMessage(puzzle);
    });
  } finally {
    worker.terminate();
  }
}

export interface Character { faction: Faction; origin: Origin; leader: Leader; world?: number }
/** Chỉ tạo tài khoản. Chọn phe và dựng trại sau, bằng start. */
export const register = async (name: string, password: string, terms: boolean, privacy: boolean): Promise<AuthResult> =>
  request("register", { name, password, terms: terms ? TERMS_VERSION : null, privacy, invite: savedInvite.get() ?? undefined, proof: await solvePuzzle() });
/** Mã mời đã qua cổng, giữ trên máy để lần sau vào thẳng và gửi kèm lúc ghi danh, đăng nhập. */
const INVITE_KEY = "trieu-rut.ma-moi";
export const savedInvite = {
  get: (): string | null => { try { return localStorage.getItem(INVITE_KEY); } catch { return null; } },
  set: (code: string): void => { try { localStorage.setItem(INVITE_KEY, code); } catch { /* Không lưu được thì lần sau nhập lại. */ } },
  clear: (): void => { try { localStorage.removeItem(INVITE_KEY); } catch { /* Không lưu được thì cũng không có gì để xóa. */ } },
};
/** Cổng hỏi mã còn bật không. Mã sai thì ném lỗi kèm lời của máy chủ. */
export const checkInvite = (code: string): Promise<{ ok: true }> => request("gate", { code });
/** Giờ mở máy chủ và có cần mã mời không, null khi chưa hỏi được. */
export const opening = (): Promise<{ opensAt: number; open: boolean; invite: boolean } | null> =>
  fetch(`${SERVER}/api/opening`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
export const factions = (token: string): Promise<FactionsResult> => request("factions", {}, token);
export const servers = (): Promise<ServerList | null> => fetch(`${SERVER}/api/servers`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
/** Thế giới đã chọn, giữ trên máy từ màn ghi danh tới lúc dựng trại. */
const WORLD_KEY = "trieu-rut.the-gioi";
export const savedWorld = {
  get: (): number | null => { try { return Number(localStorage.getItem(WORLD_KEY)) || null; } catch { return null; } },
  set: (world: number): void => { try { localStorage.setItem(WORLD_KEY, String(world)); } catch { /* Không lưu được thì chọn lại lúc dựng trại. */ } },
};
/** Trả về mã phiên mới, vì thế giới đầu hết chỗ thì tài khoản dọn sang thế giới sau. */
export const start = (token: string, character: Character): Promise<AuthResult> => request("start", character, token);
export const login = (name: string, password: string): Promise<AuthResult> => request("login", { name, password, invite: savedInvite.get() ?? undefined });
export const recover = (name: string, code: string, password: string): Promise<AuthResult> => request("recover", { name, code, password });
/** Chỗ nhắn cho ban quản trị, null khi máy chủ chưa đặt. */
export const supportUrl = (): Promise<string | null> => fetch(`${SERVER}/api/support`).then(async (r) => (r.ok ? (await r.json()).url : null)).catch(() => null);
export const logout = (token: string) =>
  fetch(`${SERVER}/api/logout`, { method: "POST", headers: { authorization: `Bearer ${token}` } }).catch(() => undefined);

export type Status = "connecting" | "online" | "offline" | "signed-out" | "choosing";

export interface Snapshot {
  status: Status;
  /** Lý do máy chủ đăng xuất máy này, null khi không nói gì. */
  farewell: string | null;
  /** Đã lấy mã khôi phục. */
  recoverable: boolean;
  player: PlayerInfo | null;
  units: readonly OwnUnit[];
  outposts: readonly Outpost[];
  wharf: Wharf | null;
  /** Trại đúng tại thời điểm máy chủ gửi. Muốn số đang chạy thì gọi campNow. */
  camp: CampState | null;
  reports: readonly Report[];
  pace: number;
  /** Chỉ số trận đang dùng. Hàm tính trận tự đọc bản này, giữ ở đây để màn hình vẽ lại khi nó đổi. */
  tuning: Tuning;
  devices: number;
  ally: AllyState | null;
  /** Danh sách liên minh của phe mình, null khi chưa tải. */
  allies: readonly AllyListing[] | null;
  flags: ReadonlyMap<string, FlagView>;
  /** Tin liên minh nhận được từ lúc mở game, mới nhất đứng đầu. */
  news: readonly AllyNews[];
  /** Mọi kênh chung một danh sách, cũ trước mới sau. */
  chat: readonly ChatLine[];
  myFeedback: readonly MyFeedback[];
  chatUntil: number;
  feedbackUntil: number;
  groups: readonly ChatGroup[];
  blocked: readonly { id: string; name: string }[];
  /** Các cuộc vây có mặt mình hoặc liên minh mình. */
  sieges: readonly SiegeView[];
  tributes: readonly TributeView[];
  /** Giờ mở của từng vành đất ở vùng giữa. */
  rings: Record<Ring, number>;
  /** Lịch thiên tai và những vành đất còn dưới nước. */
  nature: NatureView;
  /** No đói, bệnh dịch của từng vùng và những đoàn chạy đói mình biết. */
  spiral: SpiralView;
  bosses: BossesView;
  /** Cửa ải của phe mình, rỗng khi máy chủ tắt cửa ải. */
  passes: readonly PassView[];
  seasonEndsAt: number;
  /** Biển vừa rút hoặc vừa dâng lúc đang chơi. */
  tide: { ring: Ring; out: boolean; at: number } | null;
  /** Giờ bắt đầu học được quân vùng. */
  regionalsAt: number;
  /** Lúc mở thế giới, để tính Đuổi Kịp. */
  openedAt: number;
  crafts: CraftRules;
  /** Luật Lửa Thiêng, và mã gửi kèm khi mở quảng cáo. */
  flames: FlameRules;
  adRef: string;
  /** Các Bến Thuyền của phe mình. */
  docks: readonly { x: number; y: number }[];
  trade: TradeState;
  /** Tin đang rao ở chợ, null khi chưa tải. */
  market: readonly TradeView[] | null;
  /** Bảng đua xem gần nhất, null khi chưa tải. */
  ranks: Extract<ServerMessage, { t: "ranks" }> | null;
}

/** Bỏ mã lệnh khỏi từng loại lệnh, vì mã do GameClient tự đặt. */
type WithoutId<T> = T extends unknown ? Omit<T, "id"> : never;
export type Order = WithoutId<Command>;

interface Pending {
  message: Command;
  resolve: (error: string | null) => void;
}

/** Bản sao trạng thái máy chủ gửi về. Client chỉ hiển thị, không tự tính kết quả. */
export class GameClient {
  private readonly ferryTransfers: { transfer: FerryTransfer; received: number }[] = [];

  takeFerryTransfers() {
    return this.ferryTransfers.splice(0).filter(({ received }) => performance.now() - received < 1200);
  }

  readonly others = new Map<string, OtherEntity>();
  readonly sites = new Map<string, Site>();
  readonly cells = new Map<string, Uint8Array>();
  onCells: (cells: [number, number][]) => void = () => {};
  onSites: (sites: readonly Site[]) => void = () => {};
  onFound: (level: number, good: Good | undefined, site: Site | null) => void = () => {};

  private snapshot: Snapshot = {
    status: "connecting", farewell: null, recoverable: true, player: null, units: [], outposts: [], wharf: null, camp: null, reports: [], pace: 1, tuning: DEFAULT_TUNING, devices: 1,
    ally: null, allies: null, flags: new Map(), news: [], chat: [], myFeedback: [], chatUntil: 0, feedbackUntil: 0, groups: [], blocked: [], sieges: [], tributes: [], rings: { bien_vien: 0, day_can: 0, ron_nuoc: 0 }, regionalsAt: 0, openedAt: 0, crafts: craftRules(), flames: flameRules(), adRef: "", docks: [],
    nature: { on: false, week: 1, events: [], severity: 1, capTrips: 0, capDead: 0, exemptDays: 0, drowned: [] }, spiral: { on: false, regions: [], bands: [] }, bosses: noBosses(), passes: [], seasonEndsAt: 0, tide: null,
    trade: { offers: [], pacts: [], fee: 0.2, markUntil: null }, market: null, ranks: null,
  };
  private readonly listeners = new Set<() => void>();
  private readonly pending = new Map<string, Pending>();
  private socket: WebSocket | null = null;
  private view: Extract<ClientMessage, { t: "view" }> | null = null;
  private clockOffset = 0;
  private bestRoundTrip = Infinity;
  private retry = 0;
  private retryTimer = 0;
  private pingTimer = 0;
  private lastHeard = 0;
  private closed = false;
  private readonly token: string;
  /** Số của thế giới mà tài khoản này đang ở. */
  readonly world: number;

  constructor(token: string) {
    this.token = token;
    this.world = worldOf(token);
    this.connect();
    addEventListener("online", this.reconnectNow);
    document.addEventListener("visibilitychange", this.reconnectNow);
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
  getSnapshot = () => this.snapshot;

  /** Giờ máy chủ ước tính, để hai máy lệch đồng hồ vẫn vẽ đội quân ở cùng một chỗ. */
  now = () => Date.now() + this.clockOffset;

  unitPosition(unit: OwnUnit): { x: number; y: number; vx: number; vy: number } {
    return unit.march ? marchAt(unit.march, this.now()) : { x: unit.x, y: unit.y, vx: 0, vy: 0 };
  }

  tile(x: number, y: number): number | undefined {
    const cx = Math.floor(x / FOG_CELL);
    const cy = Math.floor(y / FOG_CELL);
    return this.cells.get(`${cx},${cy}`)?.[(y - cy * FOG_CELL) * FOG_CELL + (x - cx * FOG_CELL)];
  }

  setView(x0: number, y0: number, x1: number, y1: number): void {
    const [a, b, c, d] = [x0, y0, x1, y1].map((n) => Math.max(-128, Math.min(128, Math.floor(n / CHUNK)))) as [number, number, number, number];
    if (this.view && this.view.x0 === a && this.view.y0 === b && this.view.x1 === c && this.view.y1 === d) return;
    this.view = { t: "view", x0: a, y0: b, x1: c, y1: d };
    if (this.snapshot.status === "online") this.send(this.view);
  }

  /** Trại tính tới lúc này, bằng đúng hàm máy chủ dùng. */
  campNow(): CampState | null {
    const { camp } = this.snapshot;
    if (!camp) return null;
    const live = structuredClone(camp);
    settle(live, this.now(), true, this.snapshot.pace);
    return live;
  }

  /** Lệnh chưa có trả lời được gửi lại sau khi nối lại, cùng mã nên không chạy hai lần. Trả về lỗi, hoặc null khi xong. */
  order(order: Order): Promise<string | null> {
    // Cả nút chia sẻ vị trí lẫn ô nhập chat đều đi qua đây. Không dồn tin khi đang mất mạng.
    if (order.t === "say" || order.t === "feedback") {
      const until = order.t === "say" ? this.snapshot.chatUntil : this.snapshot.feedbackUntil;
      const left = Math.ceil((until - this.now()) / 1000);
      if (left > 0) return Promise.resolve(`Đợi ${left} giây nữa nhé.`);
      for (const pending of this.pending.values()) {
        if (pending.message.t === order.t) return Promise.resolve("Đang gửi, bạn đợi một chút nhé.");
      }
    }
    const message = { ...order, id: newId() } as Command;
    return new Promise((resolve) => {
      this.pending.set(message.id, { message, resolve });
      if (this.snapshot.status === "online") this.send(message);
    });
  }

  changePassword = (old: string, password: string): Promise<void> => request("password", { old, password }, this.token);

  async renewRecovery(password: string): Promise<string> {
    const { code } = await request<RecoveryResult>("recovery", { password }, this.token);
    this.update({ recoverable: true });
    return code;
  }

  /** Xin danh sách liên minh mới nhất. */
  browse(): void {
    this.send({ t: "browse" });
  }

  /** Tìm bầy thú, hoặc bãi tài nguyên khi có good, gần trại chính nhất. Kết quả về qua onFound. */
  find = (level: number, good?: Good): void => this.send({ t: "find", level, ...(good && { good }) });
  /** Xin các tin đang rao ở chợ. */
  visitMarket = (): void => this.send({ t: "market" });
  askRanks = (board: RankBoard, faction: Faction | null, bracket: number | null): void => this.send({ t: "ranks", board, faction, bracket });

  inAllyLand(x: number, y: number): boolean {
    const { ally, flags } = this.snapshot;
    return ally !== null && claimAt([...flags.values()].filter((f) => f.state === "live" || f.state === "burning"), x, y)?.ally.id === ally.id;
  }

  /** Phần nhanh thêm nhờ liên minh tại một chỗ, cùng cách tính với máy chủ. */
  allyBoost = (line: AllyLine, at: { x: number; y: number } = this.snapshot.player!.camp): number => {
    const { ally } = this.snapshot;
    return ally && this.inAllyLand(at.x, at.y) ? ally.levels[line] * ALLY_LINE[line].step : 0;
  };

  close(): void {
    this.closed = true;
    clearTimeout(this.retryTimer);
    clearInterval(this.pingTimer);
    removeEventListener("online", this.reconnectNow);
    document.removeEventListener("visibilitychange", this.reconnectNow);
    this.socket?.close();
    this.dropPending(null);
  }

  /** Bỏ mọi lệnh đang chờ. Lệnh máy chủ không hiểu mà cứ gửi lại sau mỗi lần nối thì người chơi không bao giờ vào lại được. */
  private dropPending(error: string | null): void {
    for (const { resolve } of this.pending.values()) resolve(error);
    this.pending.clear();
  }

  private send(message: ClientMessage): void {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message));
  }

  private update(change: Partial<Snapshot>): void {
    this.snapshot = { ...this.snapshot, ...change };
    for (const listener of this.listeners) listener();
  }

  private reconnectNow = () => {
    if (document.hidden || this.closed) return;
    // Điện thoại khóa màn hình hay ngắt mạng ngầm mà không báo. Kiểm tra ngay khi mở lại.
    if (this.snapshot.status === "online") return this.ping();
    if (this.socket?.readyState === WebSocket.CONNECTING) return;
    clearTimeout(this.retryTimer);
    this.connect();
  };

  private ping(): void {
    this.send({ t: "ping", c: Date.now() });
  }

  private connect(): void {
    const socket = new WebSocket(`${SERVER.replace(/^http/, "ws")}/ws${this.world > 1 ? `?w=${this.world}` : ""}`);
    this.socket = socket;
    clearInterval(this.pingTimer);
    socket.onopen = () => {
      this.lastHeard = Date.now();
      this.bestRoundTrip = Infinity;
      this.send({ t: "hello", token: this.token, device: matchMedia("(pointer: coarse)").matches ? "mobile" : "web" });
      this.ping();
      this.pingTimer = window.setInterval(() => {
        if (Date.now() - this.lastHeard > 12_000) return socket.close();
        this.ping();
      }, 4_000);
    };
    socket.onmessage = (event) => {
      if (this.socket !== socket) return;
      this.lastHeard = Date.now();
      this.receive(JSON.parse(event.data) as ServerMessage);
    };
    socket.onclose = (event) => {
      if (this.socket !== socket || this.closed) return;
      clearInterval(this.pingTimer);
      if (event.code === 4401) return this.update({ status: "signed-out" });
      if (event.code === BAD_MESSAGE) this.dropPending("Máy chủ không nhận lệnh vừa rồi. Hãy thử lại.");
      if (event.code === CHOOSING) return this.update({ status: "choosing" });
      this.update({ status: "offline" });
      const delay = Math.min(10_000, 500 * 2 ** this.retry++) * (0.7 + Math.random() * 0.6);
      this.retryTimer = window.setTimeout(() => this.connect(), delay);
    };
  }

  private receive(message: ServerMessage): void {
    switch (message.t) {
      case "welcome":
        this.retry = 0;
        void checkVersion();
        this.ferryTransfers.length = 0;
        this.others.clear();
        this.sites.clear();
        if (this.bestRoundTrip === Infinity) this.clockOffset = message.now - Date.now();
        applyTuning(message.tuning);
        applyCraftRules(message.crafts);
        applySupply(message.supply);
        applyEvents(message.events, message.openedAt, message.pace);
        applyFlameRules(message.flames);
        this.update({ flames: message.flames, adRef: message.adRef, flags: new Map(), sieges: [], tributes: [], rings: message.rings, regionalsAt: message.regionalsAt, openedAt: message.openedAt, nature: message.nature, spiral: message.spiral, bosses: message.bosses, passes: message.passes, seasonEndsAt: message.seasonEndsAt, crafts: message.crafts, docks: message.docks, recoverable: message.recoverable, chat: [], status: "online", player: message.player, units: message.units, outposts: message.outposts, wharf: message.wharf, camp: message.camp, reports: message.reports, pace: message.pace, tuning: message.tuning });
        if (this.view) this.send(this.view);
        for (const { message: waiting } of this.pending.values()) this.send(waiting);
        break;
      case "opening":
        applyCraftRules(message.crafts);
        applySupply(message.supply);
        applyEvents(message.events, message.openedAt, this.snapshot.pace);
        applyFlameRules(message.flames);
        this.update({ flames: message.flames, openedAt: message.openedAt, rings: { ...message.rings }, regionalsAt: message.regionalsAt, seasonEndsAt: message.seasonEndsAt, crafts: message.crafts });
        break;
      case "nature":
        this.update({ nature: message.nature });
        break;
      case "spiral":
        this.update({ spiral: message.spiral });
        break;
      case "bosses":
        this.update({ bosses: message.bosses });
        break;
      case "passes":
        this.update({ passes: message.passes });
        break;
      case "tide":
        this.update({ tide: { ring: message.ring, out: message.out, at: this.now() } });
        break;
      case "tuning":
        applyTuning(message.tuning);
        this.update({ tuning: message.tuning });
        break;
      case "unit":
        this.update({
          units: this.snapshot.units.some((u) => u.id === message.unit.id)
            ? this.snapshot.units.map((u) => (u.id === message.unit.id ? message.unit : u))
            : [...this.snapshot.units, message.unit],
        });
        break;
      case "ferryTransfer":
        this.ferryTransfers.push({ transfer: message.transfer, received: performance.now() });
        if (this.ferryTransfers.length > 12) this.ferryTransfers.shift();
        break;
      case "unitGone":
        this.update({ units: this.snapshot.units.filter((u) => u.id !== message.id) });
        break;
      case "wharf":
        this.update({ wharf: message.wharf });
        break;
      case "outposts":
        this.update({ outposts: message.outposts });
        break;
      case "renamed": {
        const player = { ...this.snapshot.player!, name: message.name };
        this.update({ player, chat: this.snapshot.chat.map((line) => line.from === player.id ? { ...line, name: player.name } : line) });
        break;
      }
      case "camp":
        this.update({ camp: message.camp });
        break;
      case "report":
        this.update({ reports: [message.report, ...this.snapshot.reports].slice(0, 30) });
        break;
      case "sites":
        for (const id of message.hide) this.sites.delete(id);
        for (const site of message.show) this.sites.set(site.id, site);
        this.onSites(message.show);
        break;
      case "found":
        this.onFound(message.level, message.good, (message.id && this.sites.get(message.id)) || null);
        break;
      case "cells":
        for (const [cx, cy, data] of message.cells) {
          this.cells.set(`${cx},${cy}`, Uint8Array.from(atob(data), (c) => c.charCodeAt(0)));
        }
        this.onCells(message.cells.map(([cx, cy]) => [cx, cy]));
        break;
      case "others":
        for (const id of message.hide) this.others.delete(id);
        for (const entity of message.show) this.others.set(entity.id, entity);
        for (const [id, x, y, vx, vy, at, until] of message.move ?? []) {
          const known = this.others.get(id);
          if (known) this.others.set(id, { ...known, x, y, vx, vy, at, until });
        }
        break;
      case "moved":
        this.update({ player: { ...this.snapshot.player!, camp: message.camp } });
        break;
      case "alliance": {
        const left = this.snapshot.ally?.id !== message.state?.id;
        this.update({ ally: message.state, ...(left && !message.state && { chat: this.snapshot.chat.filter((l) => l.channel !== "lien_minh") }) });
        break;
      }
      case "sieges":
        this.update({ sieges: message.sieges, tributes: message.tributes });
        break;
      case "alliances":
        this.update({ allies: message.list });
        break;
      case "news":
        this.update({ news: [message.news, ...this.snapshot.news].slice(0, 50) });
        break;
      case "flags": {
        const flags = new Map(this.snapshot.flags);
        for (const id of message.hide) flags.delete(id);
        for (const flag of message.show) flags.set(flag.id, flag);
        this.update({ flags });
        break;
      }
      case "chat":
        this.update({ chat: this.merge(message.lines) });
        break;
      case "unsaid":
        this.update({ chat: this.snapshot.chat.filter((l) => l.id !== message.id) });
        break;
      case "bye":
        this.update({ farewell: message.text });
        break;
      case "groups": {
        const blocked = new Set(message.blocked.map((b) => b.id));
        const open = new Set(["the_gioi", "lien_minh", ...message.groups.map((g) => g.id)]);
        this.update({ groups: message.groups, blocked: message.blocked, chat: this.snapshot.chat.filter((l) => open.has(l.channel) && !blocked.has(l.from)) });
        break;
      }
      case "trade":
        this.update({ trade: message.state });
        break;
      case "market":
        this.update({ market: message.list });
        break;
      case "ranks":
        this.update({ ranks: message });
        break;
      case "sendLimits":
        this.update({ chatUntil: message.chatUntil, feedbackUntil: message.feedbackUntil });
        break;
      case "myFeedback":
        this.update({ myFeedback: message.items });
        break;
      case "result":
        this.pending.get(message.id)?.resolve(message.error);
        this.pending.delete(message.id);
        break;
      case "devices":
        this.update({ devices: message.count });
        break;
      case "pong": {
        const roundTrip = Date.now() - message.c;
        if (roundTrip <= this.bestRoundTrip) {
          this.bestRoundTrip = roundTrip;
          this.clockOffset = message.now + roundTrip / 2 - Date.now();
        } else {
          this.bestRoundTrip += 5;
        }
        break;
      }
    }
  }

  /** Gộp dòng mới, bỏ dòng trùng, mỗi kênh chỉ giữ các dòng gần nhất. */
  private merge(lines: readonly ChatLine[]): ChatLine[] {
    const all = new Map([...this.snapshot.chat, ...lines].map((l) => [l.id, l]));
    const kept = new Map<string, number>();
    return [...all.values()].sort((a, b) => b.seq - a.seq).filter((l) => {
      const n = (kept.get(l.channel) ?? 0) + 1;
      kept.set(l.channel, n);
      return n <= CHAT.history * 2;
    }).reverse();
  }
}

/** Máy chủ đã có bản mới hơn bản đang mở. Đã lên true thì chỉ tải lại trang mới hết, xem ui/UpdateNotice.tsx. */
let outdated = false;
const watchers = new Set<() => void>();
export const update = {
  subscribe: (watch: () => void) => { watchers.add(watch); return () => { watchers.delete(watch); }; },
  waiting: () => outdated,
};

/** Đưa bản mới lên thì máy chủ phải bật lại, nên lần nối nào cũng hỏi xem trang đang mở còn là bản mới nhất không. */
export async function checkVersion(): Promise<void> {
  if (outdated || SERVER !== location.origin) return;
  const running = document.querySelector<HTMLScriptElement>('script[type="module"][src^="/app/"]')?.getAttribute("src");
  if (!running) return;
  try {
    const page = await fetch("/", { cache: "no-store" });
    if (!page.ok || (await page.text()).includes(running)) return;
    outdated = true;
    for (const watch of watchers) watch();
  } catch {
    // Mạng lại rớt: lần nối sau sẽ kiểm tra tiếp.
  }
}
