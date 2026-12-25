import {
  CAMP_VISION, CHUNK, FACTIONS, FOG_CELL, START_RADIUS, UNIT_STATS, ExploredMap, createMarch, marchAt,
  type Cell, type Faction, type FogBlock, type OtherEntity, type OwnUnit, type PlayerInfo, type Point, type ServerMessage, type UnitKind,
} from "@game/shared";
import { randomInt } from "node:crypto";
import { sql } from "kysely";
import type { Db } from "./db.ts";
import { findPath } from "./pathfind.ts";
import { homeFaction, Terrain } from "./terrain.ts";

const TICK_MS = 250;
const SAVE_EXPLORED_MS = 5_000;
/** Vật của người khác chỉ được báo trước hướng đi trong khoảng này. */
const PREDICT_MS = 3_000;
const MAX_MARCH_TILES = 600;
const CAMP_SPACING = 14;
const CELLS_PER_MESSAGE = 300;
const REVEAL_STEP = FOG_CELL / 4;

interface Unit extends OwnUnit {
  playerId: string;
  /** Tăng mỗi khi lệnh đi thay đổi, để biết người đứng xem cần được báo lại. */
  version: number;
  revealedUntil: number;
  arriving: boolean;
}

interface Player extends PlayerInfo {
  explored: ExploredMap;
  units: Map<string, Unit>;
  /** Lệnh của một người chạy lần lượt, kể cả khi gửi cùng lúc từ web và điện thoại. */
  queue: Promise<unknown>;
}

export interface Viewer {
  playerId: string;
  send(message: ServerMessage): void;
}

interface Session {
  viewer: Viewer;
  player: Player;
  view: { x0: number; y0: number; x1: number; y1: number } | null;
  sentCells: Set<string>;
  seen: Map<string, { version: number; until: number }>;
}

/** Lỗi do người chơi, nội dung được hiện thẳng cho họ. */
export class CommandError extends Error {}

export class World {
  private readonly players = new Map<string, Player>();
  private readonly sessions = new Map<Viewer, Session>();
  private readonly timers: NodeJS.Timeout[] = [];
  private readonly db: Db;
  readonly terrain: Terrain;

  private constructor(db: Db, terrain: Terrain) {
    this.db = db;
    this.terrain = terrain;
  }

  static async load(db: Db): Promise<World> {
    await db.insertInto("lands")
      .values({ id: 0, seed: randomInt(1, 2 ** 31 - 1), inner_radius: 0, outer_radius: START_RADIUS })
      .onConflict((oc) => oc.column("id").doNothing()).execute();
    const lands = await db.selectFrom("lands").selectAll().where("opened_at", "<=", new Date()).execute();
    const terrain = new Terrain(lands.map((l) => ({
      id: l.id, seed: l.seed, innerRadius: l.inner_radius, outerRadius: l.outer_radius,
    })));

    const world = new World(db, terrain);
    const players = await db.selectFrom("players").innerJoin("accounts", "accounts.id", "players.id")
      .select(["players.id", "name", "faction", "camp_x", "camp_y"]).execute();
    for (const row of players) world.addPlayer(row.id, row.name, row.faction, row.camp_x, row.camp_y);
    for (const row of await db.selectFrom("explored").selectAll().execute()) {
      world.players.get(row.player_id)!.explored.load({ bx: row.bx, by: row.by, bits: new Uint8Array(row.bits) });
    }
    for (const row of await db.selectFrom("units").selectAll().execute()) {
      world.addUnit(world.players.get(row.player_id)!, row);
    }
    return world;
  }

  start(): void {
    this.timers.push(setInterval(() => this.tick(), TICK_MS));
    this.timers.push(setInterval(() => void this.saveExplored().catch(logError), SAVE_EXPLORED_MS));
  }

  async stop(): Promise<void> {
    this.timers.forEach(clearInterval);
    await Promise.allSettled([...this.players.values()].map((p) => p.queue));
    await this.saveExplored();
  }

  private addPlayer(id: string, name: string, faction: Faction, campX: number, campY: number): Player {
    const player: Player = {
      id, name, faction, camp: { x: campX, y: campY },
      explored: new ExploredMap(), units: new Map(), queue: Promise.resolve(),
    };
    this.players.set(id, player);
    return player;
  }

  private addUnit(player: Player, row: Pick<OwnUnit, "id" | "kind" | "x" | "y" | "march">): void {
    player.units.set(row.id, {
      id: row.id, kind: row.kind, x: row.x, y: row.y, march: row.march, playerId: player.id, version: 0,
      // Đọc lại từ đầu chuyến đi: phần mây mở ngay trước khi máy chủ tắt sẽ được mở lại.
      revealedUntil: row.march?.departAt ?? 0,
      arriving: false,
    });
  }

  // ---------------------------------------------------------------- Người chơi mới

  factionIsFull(faction: Faction): boolean {
    const count = new Map<Faction, number>();
    for (const p of this.players.values()) count.set(p.faction, (count.get(p.faction) ?? 0) + 1);
    const least = Math.min(...FACTIONS.map((f) => count.get(f) ?? 0));
    return (count.get(faction) ?? 0) > least + Math.max(10, least * 0.05);
  }

  async register(name: string, passwordHash: string, faction: Faction): Promise<string> {
    if (this.factionIsFull(faction)) throw new CommandError("Phe này đang đông hơn các phe khác. Bạn chọn phe khác nhé.");
    for (;;) {
      const [x, y] = this.pickCampSite(faction);
      const explored = new ExploredMap();
      explored.reveal(x + 0.5, y + 0.5, CAMP_VISION);
      try {
        const { id, units } = await this.db.transaction().execute(async (tx) => {
          const account = await tx.insertInto("accounts").values({ name, password_hash: passwordHash })
            .returning("id").executeTakeFirstOrThrow();
          await tx.insertInto("players").values({ id: account.id, faction, camp_x: x, camp_y: y }).execute();
          await writeExplored(tx, account.id, explored.takeDirty());
          const units = await tx.insertInto("units").values([
            { player_id: account.id, kind: "army", x: x + 2.5, y: y + 2.5, march: null },
            { player_id: account.id, kind: "scout", x: x - 1.5, y: y + 2.5, march: null },
          ]).returningAll().execute();
          return { id: account.id, units };
        });
        const player = this.addPlayer(id, name, faction, x, y);
        player.explored.reveal(x + 0.5, y + 0.5, CAMP_VISION);
        player.explored.takeDirty();
        for (const unit of units) this.addUnit(player, unit);
        return id;
      } catch (error) {
        const constraint = (error as { constraint?: string }).constraint;
        if (constraint === "accounts_name_key") throw new CommandError("Tên này đã có người dùng. Bạn chọn tên khác nhé.");
        // Hai người vừa được xếp trùng chỗ dựng trại: tìm chỗ khác.
        if (constraint === "players_camp_x_camp_y_key") continue;
        throw error;
      }
    }
  }

  private pickCampSite(faction: Faction): [number, number] {
    const camps = [...this.players.values()].map((p) => p.camp);
    for (let attempt = 0; attempt < 5_000; attempt++) {
      const angle = Math.random() * 2 * Math.PI;
      const radius = 480 + Math.random() * 160;
      const x = Math.round(Math.cos(angle) * radius);
      const y = Math.round(Math.sin(angle) * radius);
      if (homeFaction(x, y) !== faction || !this.hasRoomForCamp(x, y)) continue;
      if (camps.some((c) => Math.hypot(c.x - x, c.y - y) < CAMP_SPACING)) continue;
      return [x, y];
    }
    throw new CommandError("Vùng nhà của phe này đã hết chỗ dựng trại.");
  }

  private hasRoomForCamp(x: number, y: number): boolean {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) if (!this.terrain.onMainland(x + dx, y + dy)) return false;
    }
    return true;
  }

  // ---------------------------------------------------------------- Lệnh

  march(playerId: string, commandId: string, unitId: string, x: number, y: number): Promise<void> {
    return this.command(playerId, commandId, unitId, (player, unit, now) => {
      const at = this.position(unit, now);
      const speed = UNIT_STATS[unit.kind].speed;
      if (Math.hypot(x + 0.5 - at[0], y + 0.5 - at[1]) > MAX_MARCH_TILES) {
        throw new CommandError(`Chỗ này quá xa. Mỗi chuyến đi tối đa ${MAX_MARCH_TILES} ô.`);
      }
      if (unit.kind === "scout") return createMarch([at, [x + 0.5, y + 0.5]], speed, now);

      if (!player.explored.hasTile(x, y)) throw new CommandError("Chỗ này còn mây che. Hãy cử trinh sát đi trước.");
      if (!this.terrain.passable(x, y)) throw new CommandError("Quân không đứng được ở đây.");
      const path = findPath(at, [x, y], (tx, ty) => this.terrain.passable(tx, ty) && player.explored.hasTile(tx, ty));
      if (!path) throw new CommandError("Chưa tìm thấy đường đi trong phần đất bạn đã khám phá.");
      return createMarch(path, speed, now);
    });
  }

  halt(playerId: string, commandId: string, unitId: string): Promise<void> {
    return this.command(playerId, commandId, unitId, () => null);
  }

  private command(
    playerId: string, commandId: string, unitId: string,
    plan: (player: Player, unit: Unit, now: number) => Unit["march"],
  ): Promise<void> {
    const player = this.players.get(playerId)!;
    return this.enqueue(player, async () => {
      const unit = player.units.get(unitId);
      if (!unit) throw new CommandError("Không tìm thấy đội quân này.");
      const done = await this.db.selectFrom("commands").select("id")
        .where("player_id", "=", playerId).where("id", "=", commandId).executeTakeFirst();
      if (done) return;

      const now = Date.now();
      this.revealAlong(player, unit, now);
      const march = plan(player, unit, now);
      const [x, y] = this.position(unit, now);
      await this.saveUnit(player, unit, x, y, march, commandId);
    });
  }

  private enqueue<T>(player: Player, work: () => Promise<T>): Promise<T> {
    const result = player.queue.then(work);
    player.queue = result.catch(() => {});
    return result;
  }

  /** Ghi vào PostgreSQL trước, đổi bộ nhớ và báo cho client sau. */
  private async saveUnit(
    player: Player, unit: Unit, x: number, y: number, march: Unit["march"], commandId?: string,
  ): Promise<void> {
    await this.withDirtyExplored(player, (blocks) => this.db.transaction().execute(async (tx) => {
      if (commandId) await tx.insertInto("commands").values({ player_id: player.id, id: commandId }).execute();
      await tx.updateTable("units").set({ x, y, march: march && JSON.stringify(march) }).where("id", "=", unit.id).execute();
      await writeExplored(tx, player.id, blocks);
    }));
    Object.assign(unit, { x, y, march, revealedUntil: march?.departAt ?? 0, arriving: false });
    unit.version++;
    this.sendTo(player.id, { t: "unit", unit: ownUnit(unit) });
  }

  /** Ghi hỏng thì các khối được đánh dấu lại để lần sau ghi tiếp. */
  private async withDirtyExplored(player: Player, write: (blocks: FogBlock[]) => Promise<void>): Promise<void> {
    const blocks = player.explored.takeDirty();
    try {
      await write(blocks);
    } catch (error) {
      player.explored.markDirty(blocks);
      throw error;
    }
  }

  private async saveExplored(): Promise<void> {
    for (const player of this.players.values()) {
      await this.enqueue(player, () => this.withDirtyExplored(player, (blocks) => writeExplored(this.db, player.id, blocks)));
    }
    await this.db.deleteFrom("commands").where("created_at", "<", new Date(Date.now() - 86_400_000)).execute();
  }

  // ---------------------------------------------------------------- Nhịp máy chủ

  private position(unit: Unit, now: number): Point {
    if (!unit.march) return [unit.x, unit.y];
    const { x, y } = marchAt(unit.march, now);
    return [x, y];
  }

  /** Mở mây dọc theo đoạn đã đi. Bước nhỏ hơn một khối mây nên không bỏ sót dù nhịp trước cách bao lâu. */
  private revealAlong(player: Player, unit: Unit, now: number): void {
    if (!unit.march) return;
    const { speed, arriveAt } = unit.march;
    const end = Math.min(now, arriveAt);
    const step = (REVEAL_STEP / speed) * 1000;
    const opened: Cell[] = [];
    for (let at = unit.revealedUntil; ; at = Math.min(end, at + step)) {
      const { x, y } = marchAt(unit.march, at);
      opened.push(...player.explored.reveal(x, y, UNIT_STATS[unit.kind].vision));
      if (at >= end) break;
    }
    unit.revealedUntil = Math.max(unit.revealedUntil, end);
    if (opened.length) {
      for (const session of this.sessions.values()) if (session.player === player) this.sendCells(session, opened);
    }
  }

  private tick(): void {
    const now = Date.now();
    for (const player of this.players.values()) {
      for (const unit of player.units.values()) {
        if (!unit.march || unit.arriving) continue;
        this.revealAlong(player, unit, now);
        if (now >= unit.march.arriveAt) this.arrive(player, unit);
      }
    }
    if (this.sessions.size) this.updateSight(now);
  }

  private arrive(player: Player, unit: Unit): void {
    const march = unit.march!;
    unit.arriving = true;
    this.enqueue(player, async () => {
      // Lệnh mới có thể đã thay chuyến đi này trong lúc chờ tới lượt.
      if (unit.march !== march) return;
      const [x, y] = march.path[march.path.length - 1]!;
      await this.saveUnit(player, unit, x, y, null);
    }).catch((error) => {
      // Chưa ghi được thì nhịp sau thử lại, đội quân vẫn đứng ở điểm đến.
      unit.arriving = false;
      logError(error);
    });
  }

  // ---------------------------------------------------------------- Người xem

  attach(viewer: Viewer): void {
    const player = this.players.get(viewer.playerId)!;
    this.sessions.set(viewer, { viewer, player, view: null, sentCells: new Set(), seen: new Map() });
    viewer.send({
      t: "welcome", now: Date.now(),
      player: { id: player.id, name: player.name, faction: player.faction, camp: player.camp },
      units: [...player.units.values()].map(ownUnit),
    });
    this.sendDevices(player);
  }

  detach(viewer: Viewer): void {
    const session = this.sessions.get(viewer);
    this.sessions.delete(viewer);
    if (session) this.sendDevices(session.player);
  }

  setView(viewer: Viewer, view: NonNullable<Session["view"]>): void {
    const session = this.sessions.get(viewer);
    if (!session) return;
    session.view = view;
    const per = CHUNK / FOG_CELL;
    const cells: Cell[] = [];
    // Bản đồ 959 ô chỉ rộng 24 mảnh về mỗi phía, nên khung nhìn lớn hơn cũng không quét quá nhiều.
    const clamp = (n: number) => Math.max(-26, Math.min(26, n));
    for (let cy = clamp(view.y0) * per; cy < (clamp(view.y1) + 1) * per; cy++) {
      for (let cx = clamp(view.x0) * per; cx < (clamp(view.x1) + 1) * per; cx++) {
        if (session.player.explored.hasCell(cx, cy)) cells.push([cx, cy]);
      }
    }
    this.sendCells(session, cells);
  }

  /** Địa hình chỉ rời máy chủ qua hàm này, và chỉ cho khối người chơi đã khám phá. */
  private sendCells(session: Session, cells: readonly Cell[]): void {
    const fresh = cells.filter(([cx, cy]) => {
      const key = `${cx},${cy}`;
      return !session.sentCells.has(key) && session.sentCells.add(key);
    });
    for (let i = 0; i < fresh.length; i += CELLS_PER_MESSAGE) {
      session.viewer.send({
        t: "cells",
        cells: fresh.slice(i, i + CELLS_PER_MESSAGE).map(([cx, cy]) => [cx, cy, this.encodeCell(cx, cy)]),
      });
    }
  }

  private encodeCell(cx: number, cy: number): string {
    const bytes = Buffer.alloc(FOG_CELL * FOG_CELL);
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = this.terrain.tile(cx * FOG_CELL + (i % FOG_CELL), cy * FOG_CELL + Math.floor(i / FOG_CELL));
    }
    return bytes.toString("base64");
  }

  private updateSight(now: number): void {
    const grid = new Map<string, { entity: () => OtherEntity; id: string; owner: string; x: number; y: number; version: number }[]>();
    const place = (x: number, y: number, item: { entity: () => OtherEntity; id: string; owner: string; version: number }) => {
      const key = `${Math.floor(x / CHUNK)},${Math.floor(y / CHUNK)}`;
      const bucket = grid.get(key);
      if (bucket) bucket.push({ ...item, x, y });
      else grid.set(key, [{ ...item, x, y }]);
    };
    for (const player of this.players.values()) {
      const { camp, faction, name } = player;
      place(camp.x + 0.5, camp.y + 0.5, {
        id: `camp:${player.id}`, owner: player.id, version: 0,
        entity: () => ({ id: `camp:${player.id}`, kind: "camp", name, faction, x: camp.x + 0.5, y: camp.y + 0.5, vx: 0, vy: 0, at: now, until: now }),
      });
      for (const unit of player.units.values()) {
        const [x, y] = this.position(unit, now);
        place(x, y, { id: unit.id, owner: player.id, version: unit.version, entity: () => this.describe(unit, player, now) });
      }
    }

    for (const session of this.sessions.values()) {
      const { player, seen } = session;
      const eyes: [number, number, number][] = [[player.camp.x + 0.5, player.camp.y + 0.5, CAMP_VISION]];
      for (const unit of player.units.values()) eyes.push([...this.position(unit, now), UNIT_STATS[unit.kind].vision]);

      const inSight = new Set<string>();
      const show: OtherEntity[] = [];
      for (const [ex, ey, radius] of eyes) {
        for (let by = Math.floor((ey - radius) / CHUNK); by <= Math.floor((ey + radius) / CHUNK); by++) {
          for (let bx = Math.floor((ex - radius) / CHUNK); bx <= Math.floor((ex + radius) / CHUNK); bx++) {
            for (const item of grid.get(`${bx},${by}`) ?? []) {
              if (item.owner === player.id || inSight.has(item.id)) continue;
              if (Math.hypot(item.x - ex, item.y - ey) > radius) continue;
              inSight.add(item.id);
              const last = seen.get(item.id);
              if (last && last.version === item.version && now < last.until) continue;
              const entity = item.entity();
              const moving = entity.vx !== 0 || entity.vy !== 0;
              seen.set(item.id, { version: item.version, until: moving ? entity.until - TICK_MS : Infinity });
              show.push(entity);
            }
          }
        }
      }
      const hide = [...seen.keys()].filter((id) => !inSight.has(id));
      for (const id of hide) seen.delete(id);
      if (show.length || hide.length) session.viewer.send({ t: "others", show, hide });
    }
  }

  private describe(unit: Unit, { name, faction }: Player, now: number): OtherEntity {
    const base = { id: unit.id, kind: unit.kind as UnitKind, name, faction, at: now };
    if (!unit.march) return { ...base, x: unit.x, y: unit.y, vx: 0, vy: 0, until: now };
    const { x, y, vx, vy, segmentEndsAt } = marchAt(unit.march, now);
    return { ...base, x, y, vx, vy, until: Math.min(segmentEndsAt, now + PREDICT_MS) };
  }

  private sendTo(playerId: string, message: ServerMessage): void {
    for (const viewer of this.sessions.keys()) if (viewer.playerId === playerId) viewer.send(message);
  }

  private sendDevices(player: Player): void {
    const count = [...this.sessions.values()].filter((s) => s.player === player).length;
    this.sendTo(player.id, { t: "devices", count });
  }
}

async function writeExplored(db: Db, playerId: string, blocks: readonly FogBlock[]): Promise<void> {
  if (blocks.length === 0) return;
  await db.insertInto("explored")
    .values(blocks.map((b) => ({ player_id: playerId, bx: b.bx, by: b.by, bits: Buffer.from(b.bits) })))
    .onConflict((oc) => oc.columns(["player_id", "bx", "by"]).doUpdateSet({ bits: sql`excluded.bits` }))
    .execute();
}

function ownUnit({ id, kind, x, y, march }: Unit): OwnUnit {
  return { id, kind, x, y, march };
}

function logError(error: unknown): void {
  console.error("Lỗi khi lưu thế giới:", error);
}
