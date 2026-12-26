/**
 * Đàn người chơi giả: mỗi người một kết nối WebSocket thật, đi, hái, dò mây, luyện quân, trò chuyện như người thật.
 * node server/tai/dan.ts --nguoi 1000 --giay 60 [--vao 20] [--nghi 20] [--tu 0]
 * nguoi: bao nhiêu người. giay: đo bao lâu sau khi mọi người đã vào. vao: rải lượt vào trong mấy giây. nghi: trung bình mấy giây một người ra một lệnh. tu: bắt đầu từ vé thứ mấy.
 */
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import WebSocket from "ws";
import type { OwnUnit, ServerMessage, Site } from "@game/shared";
import { CHUNK } from "@game/shared";
import { TICKETS, type Ticket } from "./chung.ts";

const { values } = parseArgs({ options: Object.fromEntries(["nguoi", "giay", "vao", "nghi", "tu", "cong"].map((k) => [k, { type: "string" as const }])) });
const [people, seconds, ramp, think, first, port] = [values.nguoi ?? 100, values.giay ?? 30, values.vao ?? 20, values.nghi ?? 20, values.tu ?? 0, values.cong ?? 8080].map(Number) as [number, number, number, number, number, number];

const pick = <T>(list: readonly T[]): T | undefined => list[Math.floor(Math.random() * list.length)];
const around = (ms: number) => ms * (0.5 + Math.random());

const stats = { joins: [] as number[], commands: [] as number[], pings: [] as number[], refused: new Map<string, number>(), closed: new Map<number, number>(), bytes: 0, messages: 0, kinds: new Map<string, number>(), done: new Map<string, number>() };
const add = <K>(map: Map<K, number>, key: K, n = 1) => map.set(key, (map.get(key) ?? 0) + n);
let measuring = false;
let over = false;

class Fake {
  readonly units = new Map<string, OwnUnit>();
  readonly sites = new Map<string, Site>();
  readonly waiting = new Map<string, { at: number; t: string }>();
  readonly from = performance.now();
  readonly ticket: Ticket;
  readonly socket: WebSocket;
  ready = false;

  constructor(ticket: Ticket) {
    this.ticket = ticket;
    this.socket = new WebSocket(`ws://127.0.0.1:${port}/ws`, { perMessageDeflate: false });
    this.socket.on("open", () => this.send({ t: "hello", token: ticket.token, device: Math.random() < 0.5 ? "web" : "mobile" }));
    this.socket.on("error", () => add(stats.closed, -1));
    this.socket.on("close", (code) => { if (!over) add(stats.closed, code); });
    this.socket.on("message", (data: Buffer) => {
      if (measuring) {
        stats.bytes += data.length;
        stats.messages++;
      }
      this.hear(data);
    });
  }

  send(message: object): void { if (this.socket.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message)); }

  hear(data: Buffer): void {
    // Chỉ đọc những tin cần để ra lệnh tiếp, vì cả đàn dùng chung một nhân với nhau.
    const kind = data.toString("latin1", 6, data.indexOf(34, 6));
    if (measuring) add(stats.kinds, kind, data.length);
    if (!["welcome", "unit", "unitGone", "sites", "result", "pong"].includes(kind)) return;
    const message = JSON.parse(data.toString()) as ServerMessage;
    switch (message.t) {
      case "welcome":
        for (const unit of message.units) this.units.set(unit.id, unit);
        stats.joins.push(performance.now() - this.from);
        this.ready = true;
        this.look(this.ticket.x, this.ticket.y);
        setTimeout(() => this.live(), Math.random() * think * 1_000);
        setTimeout(() => this.ping(), Math.random() * 5_000);
        return;
      case "unit": return void this.units.set(message.unit.id, message.unit);
      case "unitGone": return void this.units.delete(message.id);
      case "sites":
        for (const id of message.hide) this.sites.delete(id);
        for (const site of message.show) this.sites.set(site.id, site);
        return;
      case "result": {
        const sent = this.waiting.get(message.id);
        this.waiting.delete(message.id);
        if (!sent || !measuring) return;
        stats.commands.push(performance.now() - sent.at);
        if (message.error) add(stats.refused, `${sent.t}: ${message.error}`);
        else add(stats.done, sent.t);
        return;
      }
      case "pong": if (measuring) stats.pings.push(performance.now() - message.c);
    }
  }

  ping(): void {
    if (over) return;
    this.send({ t: "ping", c: performance.now() });
    setTimeout(() => this.ping(), 5_000);
  }

  look(x: number, y: number): void {
    const [cx, cy] = [Math.floor(x / CHUNK), Math.floor(y / CHUNK)];
    this.send({ t: "view", x0: cx - 1, y0: cy - 1, x1: cx + 1, y1: cy + 1 });
  }

  order(message: { t: string; [field: string]: unknown }): void {
    const id = randomUUID();
    this.waiting.set(id, { at: performance.now(), t: message.t });
    this.send({ ...message, id });
  }

  live(): void {
    if (over || this.socket.readyState !== WebSocket.OPEN) return;
    this.act();
    setTimeout(() => this.live(), around(think * 1_000));
  }

  act(): void {
    const { x, y } = this.ticket;
    const now = Date.now();
    // Đạo do don.ts đặt ở biên viễn: cứ nhích qua nhích lại giữa đám đông.
    const front = [...this.units.values()].find((u) => u.army?.task.kind === "hold" && Math.hypot(u.x, u.y) < 470);
    if (front && Math.random() < 0.7) return this.order({ t: "march", unitId: front.id, x: Math.floor(front.x + (Math.random() - 0.5) * 8), y: Math.floor(front.y + (Math.random() - 0.5) * 8) });
    const scout = [...this.units.values()].find((u) => u.kind === "scout" && (!u.march || u.march.arriveAt < now));
    if (scout && Math.random() < 0.6) return this.order({ t: "explore", unitId: scout.id });
    const armies = [...this.units.values()].filter((u) => u.army);
    const roll = Math.random();
    if (roll < 0.6 && armies.length < 3) {
      const near = [...this.sites.values()].filter((s) => !s.busy && s.kind === "node" && Math.hypot(s.x - x, s.y - y) < 90);
      const beasts = [...this.sites.values()].filter((s) => s.kind === "beast" && !s.busy && s.level <= 3 && Math.hypot(s.x - x, s.y - y) < 90);
      const goal = Math.random() < 0.35 ? pick(beasts) ?? pick(near) : pick(near);
      if (goal) return this.order({ t: "dispatch", troops: { "sao_vot:1": 120 }, x: goal.x, y: goal.y });
    }
    if (roll < 0.7 && armies.length) return this.order({ t: "recall", unitId: pick(armies)!.id });
    if (roll < 0.8) return this.order({ t: "train", barracks: "trai_bo", branch: "sao_vot", tier: 1, count: 10 });
    if (roll < 0.84) return this.order({ t: "say", channel: Math.random() < 0.2 ? "the_gioi" : "lien_minh", text: "Ai rảnh qua giúp mình đánh bầy thú cấp 5 với" });
    if (roll < 0.88) return this.send({ t: "ranks", board: "nguoi", faction: null, bracket: null });
    if (roll < 0.9) return this.order({ t: "allyHelp" });
    // Kéo bản đồ sang chỗ khác xem.
    this.look(x + (Math.random() - 0.5) * 240, y + (Math.random() - 0.5) * 240);
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const at = (list: number[], share: number) => Math.round(list[Math.min(list.length - 1, Math.floor(list.length * share))] ?? NaN);
const spread = (list: number[]) => { list.sort((a, b) => a - b); return `giữa ${at(list, 0.5)}, 95% dưới ${at(list, 0.95)}, 99% dưới ${at(list, 0.99)}, chậm nhất ${at(list, 1)} ms (${list.length} lượt)`; };

const tickets = (JSON.parse(readFileSync(TICKETS, "utf8")) as Ticket[]).slice(first, first + people);
const crowd: Fake[] = [];
for (const ticket of tickets) {
  crowd.push(new Fake(ticket));
  await wait((ramp * 1_000) / tickets.length);
}
for (let i = 0; i < 60 && crowd.some((f) => !f.ready && f.socket.readyState <= WebSocket.OPEN); i++) await wait(500);
await wait(3_000);
measuring = true;
const began = performance.now();
const cpu = process.cpuUsage();
await wait(seconds * 1_000);
const took = (performance.now() - began) / 1_000;
const used = process.cpuUsage(cpu);
measuring = false;
// Lệnh gửi đã lâu mà chưa có trả lời thì tính bằng thời gian đã chờ, để máy chủ treo không trông như nhanh.
const stuck = crowd.flatMap((f) => [...f.waiting.values()]).map((w) => performance.now() - w.at).filter((ms) => ms > 1_000);
stats.commands.push(...stuck);
over = true;
const open = crowd.filter((f) => f.ready && f.socket.readyState === WebSocket.OPEN).length;
console.log(`${open}/${tickets.length} người còn nối sau ${Math.round(took)} giây`);
console.log(`Vào game: ${spread(stats.joins)}`);
console.log(`Lệnh: ${spread(stats.commands)}, ${(stats.commands.length / took).toFixed(0)} lệnh/giây, ${stuck.length} lệnh còn treo`);
console.log(`Ping: ${spread(stats.pings)}`);
console.log(`Tải xuống: ${(stats.bytes / took / 2 ** 20).toFixed(1)} MB/giây, ${(stats.bytes / took / Math.max(1, open) / 1_024).toFixed(1)} KB/giây mỗi người, ${Math.round(stats.messages / took)} tin/giây`);
console.log("Theo loại (KB/giây):", Object.fromEntries([...stats.kinds].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => [k, Math.round(n / took / 1_024)])));
console.log("Lệnh được:", Object.fromEntries(stats.done), "Bị từ chối:", Object.fromEntries([...stats.refused].sort((a, b) => b[1] - a[1]).slice(0, 8)));
if (stats.closed.size) console.log("Bị ngắt:", Object.fromEntries(stats.closed));
console.log(`Đàn dùng ${Math.round((used.user + used.system) / took / 10_000)}% một nhân (quá 90% thì số đo ở trên bị chậm do chính đàn)`);
process.exit(0);
