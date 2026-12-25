import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import pg from "pg";
import { afterAll, beforeAll, beforeEach, expect } from "vitest";
import WebSocket from "ws";
import { FOG_CELL, isPassable, type CampState, type Command, type OwnUnit, type ServerMessage, type Site } from "@game/shared";
import { createApp } from "../src/app.ts";
import { migrate } from "../src/migrate.ts";

export const databaseUrl = process.env.TEST_DATABASE_URL ?? "postgres://game:game@localhost:5432/game_test";
export const sql = new pg.Client({ connectionString: databaseUrl });

export let app: FastifyInstance;
let port = 0;
export const open: Device[] = [];

export async function boot(pace = 1): Promise<void> {
  app = await createApp({ databaseUrl, pace });
  await app.listen({ port: 0 });
  port = (app.server.address() as { port: number }).port;
}

type Of<T extends ServerMessage["t"]> = Extract<ServerMessage, { t: T }>;

/** Một thiết bị thật nói chuyện với máy chủ qua WebSocket. */
export class Device {
  readonly log: ServerMessage[] = [];
  readonly units = new Map<string, OwnUnit>();
  readonly sites = new Map<string, Site>();
  private readonly cells = new Map<string, Buffer>();
  camp!: CampState;
  closeCode = 0;
  private readonly waiting = new Set<() => void>();
  readonly socket: WebSocket;

  constructor() {
    this.socket = new WebSocket(`ws://localhost:${port}/ws`);
    open.push(this);
    this.socket.on("close", (code) => { this.closeCode = code; this.waiting.forEach((f) => f()); });
    this.socket.on("message", (data) => {
      const message = JSON.parse(data.toString()) as ServerMessage;
      this.log.push(message);
      if (message.t === "welcome") for (const unit of message.units) this.units.set(unit.id, unit);
      if (message.t === "welcome" || message.t === "camp") this.camp = message.camp;
      if (message.t === "unitGone") this.units.delete(message.id);
      if (message.t === "cells") for (const [cx, cy, data] of message.cells) this.cells.set(`${cx},${cy}`, Buffer.from(data, "base64"));
      if (message.t === "sites") {
        for (const id of message.hide) this.sites.delete(id);
        for (const site of message.show) this.sites.set(site.id, site);
      }
      if (message.t === "unit") this.units.set(message.unit.id, message.unit);
      this.waiting.forEach((f) => f());
    });
  }

  static async join(token: string, device: "web" | "mobile" = "web"): Promise<Device> {
    const joined = new Device();
    await new Promise((resolve) => joined.socket.once("open", resolve));
    joined.send({ t: "hello", token, device });
    await joined.until(() => joined.all("welcome").length > 0);
    return joined;
  }

  send(message: unknown): void { this.socket.send(JSON.stringify(message)); }
  all<T extends ServerMessage["t"]>(t: T): Of<T>[] { return this.log.filter((m): m is Of<T> => m.t === t); }
  unit(kind: OwnUnit["kind"]): OwnUnit { return [...this.units.values()].find((u) => u.kind === kind)!; }

  /** Ô này đã khám phá và đi bộ qua được. */
  canWalk = (x: number, y: number): boolean => {
    const [cx, cy] = [Math.floor(x / FOG_CELL), Math.floor(y / FOG_CELL)];
    const tile = this.cells.get(`${cx},${cy}`)?.[(y - cy * FOG_CELL) * FOG_CELL + (x - cx * FOG_CELL)];
    return tile !== undefined && isPassable(tile);
  };

  until(done: () => boolean, ms = 8_000): Promise<void> {
    return new Promise((resolve, reject) => {
      const check = () => { if (done()) { clearTimeout(timer); this.waiting.delete(check); resolve(); } };
      const timer = setTimeout(() => { this.waiting.delete(check); reject(new Error("Chờ quá lâu")); }, ms);
      this.waiting.add(check);
      check();
    });
  }

  async command(message: { t: Command["t"]; id?: string; [field: string]: unknown }): Promise<string | null> {
    const id = message.id ?? randomUUID();
    const before = this.all("result").length;
    this.send({ ...message, id });
    await this.until(() => this.all("result").slice(before).some((r) => r.id === id));
    return this.all("result").slice(before).find((r) => r.id === id)!.error;
  }
}

/** Tắt máy chủ, sửa thẳng cơ sở dữ liệu rồi bật lại. */
export async function reboot(edit: () => Promise<unknown>, pace = 1): Promise<void> {
  for (const device of open.splice(0)) device.socket.terminate();
  await app.close();
  await edit();
  await boot(pace);
}

export async function post(path: string, payload: object) {
  return app.inject({ method: "POST", url: path, payload, remoteAddress: `10.0.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}` });
}
export async function register(name: string, faction = "hai_dang"): Promise<string> {
  const response = await post("/api/register", { name, password: "mat-khau-dai", faction });
  expect(response.statusCode, response.body).toBe(200);
  return response.json().token;
}

beforeAll(async () => {
  if (!/_test(\?|$)/.test(databaseUrl)) throw new Error("Chỉ chạy kiểm thử trên cơ sở dữ liệu có tên kết thúc bằng _test.");
  await migrate(databaseUrl);
  await sql.connect();
});
beforeEach(async () => {
  for (const device of open.splice(0)) device.socket.terminate();
  await app?.close();
  await sql.query("truncate accounts, lands, sites, alliances, tunings, server_settings, mines, ruins cascade");
  await boot();
});
afterAll(async () => {
  for (const device of open) device.socket.terminate();
  await app?.close();
  await sql.end();
});

