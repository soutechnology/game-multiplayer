import { CHUNK, FOG_CELL, marchAt, type AuthResult, type ClientMessage, type Faction, type OtherEntity, type OwnUnit, type PlayerInfo, type ServerMessage } from "@game/shared";

/** App đóng gói đặt VITE_SERVER_URL; bản web dùng chính địa chỉ đang mở. */
const SERVER = (import.meta.env.VITE_SERVER_URL as string | undefined) ?? location.origin;
const TOKEN_KEY = "trieu-rut.token";

export const savedToken = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** crypto.randomUUID chỉ có trên HTTPS, còn lúc thử qua mạng nội bộ điện thoại mở bằng HTTP. */
function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

async function post(path: string, body: object): Promise<AuthResult> {
  let response: Response;
  try {
    response = await fetch(`${SERVER}/api/${path}`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Không kết nối được máy chủ. Bạn kiểm tra mạng rồi thử lại.");
  }
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.error ?? "Máy chủ gặp lỗi. Bạn thử lại sau ít phút.");
  return result;
}

export const register = (name: string, password: string, faction: Faction) => post("register", { name, password, faction });
export const login = (name: string, password: string) => post("login", { name, password });
export const logout = (token: string) =>
  fetch(`${SERVER}/api/logout`, { method: "POST", headers: { authorization: `Bearer ${token}` } }).catch(() => undefined);

export type Status = "connecting" | "online" | "offline" | "signed-out";

export interface Snapshot {
  status: Status;
  player: PlayerInfo | null;
  units: readonly OwnUnit[];
  devices: number;
}

interface Pending {
  message: Extract<ClientMessage, { id: string }>;
  resolve: (error: string | null) => void;
}

/** Bản sao trạng thái máy chủ gửi về. Client chỉ hiển thị, không tự tính kết quả. */
export class GameClient {
  readonly others = new Map<string, OtherEntity>();
  readonly cells = new Map<string, Uint8Array>();
  onCells: (cells: [number, number][]) => void = () => {};

  private snapshot: Snapshot = { status: "connecting", player: null, units: [], devices: 1 };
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

  constructor(token: string) {
    this.token = token;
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

  march(unitId: string, x: number, y: number): Promise<string | null> {
    return this.command({ t: "march", id: newId(), unitId, x, y });
  }

  halt(unitId: string): Promise<string | null> {
    return this.command({ t: "stop", id: newId(), unitId });
  }

  close(): void {
    this.closed = true;
    clearTimeout(this.retryTimer);
    clearInterval(this.pingTimer);
    removeEventListener("online", this.reconnectNow);
    document.removeEventListener("visibilitychange", this.reconnectNow);
    this.socket?.close();
    for (const { resolve } of this.pending.values()) resolve(null);
  }

  /** Lệnh chưa có trả lời được gửi lại sau khi nối lại, cùng mã nên không chạy hai lần. */
  private command(message: Pending["message"]): Promise<string | null> {
    return new Promise((resolve) => {
      this.pending.set(message.id, { message, resolve });
      if (this.snapshot.status === "online") this.send(message);
    });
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
    const socket = new WebSocket(`${SERVER.replace(/^http/, "ws")}/ws`);
    this.socket = socket;
    clearInterval(this.pingTimer);
    socket.onopen = () => {
      this.lastHeard = Date.now();
      this.bestRoundTrip = Infinity;
      this.send({ t: "hello", token: this.token });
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
      this.update({ status: "offline" });
      const delay = Math.min(10_000, 500 * 2 ** this.retry++) * (0.7 + Math.random() * 0.6);
      this.retryTimer = window.setTimeout(() => this.connect(), delay);
    };
  }

  private receive(message: ServerMessage): void {
    switch (message.t) {
      case "welcome":
        this.retry = 0;
        this.others.clear();
        if (this.bestRoundTrip === Infinity) this.clockOffset = message.now - Date.now();
        this.update({ status: "online", player: message.player, units: message.units });
        if (this.view) this.send(this.view);
        for (const { message: waiting } of this.pending.values()) this.send(waiting);
        break;
      case "unit":
        this.update({ units: this.snapshot.units.map((u) => (u.id === message.unit.id ? message.unit : u)) });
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
}
