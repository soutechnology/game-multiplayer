import {
  BATTLE, BEAST_REWARD, BRANCH, CAMP_VISION, CHUNK, FACTIONS, FOG_CELL, GATHER, GROUND_OF, MAX_LEVEL, ORIGIN, PEOPLE, POINTS, SCOUTS, SITES, STAMINA, START_RADIUS, START_REVEAL, UNIT_STATS,
  ExploredMap, addTroops, beastSeconds, beastSide, beastTroops, carryPoints, cellKey, countTroops, createMarch, fight, fightSeconds, gatherBonus, homeFaction, isHungry, levelRow, mainLevel, marchAt, marchPace, newCamp, parseTroop, pay,
  settle, tripMinutes, tripsToBag, wardCapacity, jobTroops,
  type Army, type BattleResult, type Branch, type CampState, type Cell, type Faction, type FogBlock, type Leader, type March, type Origin, type OtherEntity, type OwnUnit, type PlayerInfo, type Point,
  type Report, type ServerMessage, type Troops, type UnitKind,
} from "@game/shared";
import { randomInt, randomUUID } from "node:crypto";
import { sql } from "kysely";
import { applyOrder, requireTroops, type CampOrder } from "./campOrders.ts";
import { campToRow, rowToCamp, type Db } from "./db.ts";
import { CommandError } from "./errors.ts";
import { findPath } from "./pathfind.ts";
import { landOwner, publicSite, siteId, Sites, type SiteState } from "./sites.ts";
import { Terrain } from "./terrain.ts";

const TICK_MS = 250;
const SAVE_EXPLORED_MS = 5_000;
/** Vật của người khác chỉ được báo trước hướng đi trong khoảng này. */
const PREDICT_MS = 3_000;
const MAX_MARCH_TILES = 600;
const CAMP_SPACING = 14;
const CELLS_PER_MESSAGE = 300;
const REVEAL_STEP = FOG_CELL / 4;
const REGROW_MS = 2_000;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const KEEP_REPORTS = 30;

/** Phần máy chủ giữ riêng: ai gục trong trận và lượng sẽ nhặt được. */
export interface StoredArmy extends Army {
  battle?: BattleResult;
  harvest?: { points: number; amount: number; round: number };
}

interface Unit extends OwnUnit {
  army: StoredArmy | null;
  playerId: string;
  /** Tăng mỗi khi lệnh đi thay đổi, để biết người đứng xem cần được báo lại. */
  version: number;
  revealedUntil: number;
  /** Đang chờ xử lý xong một mốc (tới nơi, xong việc), để nhịp sau không xử lý lần nữa. */
  busy: boolean;
}

type UnitChange = Pick<OwnUnit, "id" | "kind" | "x" | "y" | "march"> & { army: StoredArmy | null };

/** Mọi thứ một lệnh hay một mốc làm thay đổi. Ghi trọn vào cơ sở dữ liệu trong một giao dịch rồi mới có hiệu lực. */
interface Draft {
  readonly now: number;
  readonly camp: CampState;
  readonly units: Map<string, UnitChange>;
  readonly removed: Set<string>;
  readonly sites: { site: SiteState; points: number; backAt: number }[];
  readonly reports: Report[];
}

interface Player extends PlayerInfo {
  state: CampState;
  explored: ExploredMap;
  units: Map<string, Unit>;
  reports: Report[];
  /** Khối mây trinh sát vừa mở, chưa cộng vào thành tích đã lưu. */
  scouted: number;
  settling: boolean;
  /** Lệnh của một người chạy lần lượt, kể cả khi gửi cùng lúc từ web và điện thoại. */
  queue: Promise<unknown>;
}

export interface Viewer {
  playerId: string;
  device: "web" | "mobile";
  isOpen(): boolean;
  send(message: ServerMessage): void;
}

interface Session {
  viewer: Viewer;
  player: Player;
  view: { x0: number; y0: number; x1: number; y1: number } | null;
  sentCells: Set<string>;
  seen: Map<string, { version: number; until: number }>;
}

export class World {
  private readonly players = new Map<string, Player>();
  private readonly sessions = new Map<Viewer, Session>();
  private readonly timers: NodeJS.Timeout[] = [];
  private stopped = false;
  private readonly db: Db;
  private readonly sites: Sites;
  /** Chỗ mỗi đạo quân đang giữ. */
  private readonly held = new Map<string, SiteState>();
  /** Chạy nhanh gấp bao nhiêu lần cho xây, luyện, học, chữa, thu thập và đánh. Chỉ để chơi thử. */
  private readonly pace: number;
  readonly terrain: Terrain;

  private constructor(db: Db, terrain: Terrain, sites: Sites, pace: number) {
    this.db = db;
    this.terrain = terrain;
    this.sites = sites;
    this.pace = pace;
  }

  static async load(db: Db, pace = 1): Promise<World> {
    await db.insertInto("lands")
      .values({ id: 0, seed: randomInt(1, 2 ** 31 - 1), inner_radius: 0, outer_radius: START_RADIUS })
      .onConflict((oc) => oc.column("id").doNothing()).execute();
    // So bằng giờ của cơ sở dữ liệu, vì chính nó đóng dấu giờ mở đất. Đồng hồ hai máy có thể lệch nhau.
    const lands = await db.selectFrom("lands").selectAll().where("opened_at", "<=", sql<Date>`now()`).execute();
    const terrain = new Terrain(lands.map((l) => ({
      id: l.id, seed: l.seed, innerRadius: l.inner_radius, outerRadius: l.outer_radius,
    })));

    const first = lands.find((l) => l.id === 0)!;
    const world = new World(db, terrain, new Sites(terrain, first.seed, first.outer_radius), pace);
    for (const row of await db.selectFrom("sites").selectAll().execute()) {
      const site = world.sites.get(siteId(row.x, row.y));
      if (site) world.sites.deplete(site, row.points, row.back_at.getTime());
    }
    const camps = new Map((await db.selectFrom("camps").selectAll().execute()).map((row) => [row.player_id, rowToCamp(row)]));
    const players = await db.selectFrom("players").innerJoin("accounts", "accounts.id", "players.id")
      .select(["players.id", "name", "faction", "origin", "leader", "camp_x", "camp_y"]).execute();
    for (const row of players) {
      let state = camps.get(row.id);
      if (!state) {
        // Tài khoản có từ trước khi có hệ thống trại: cho một trại mới như người mới.
        state = newCamp(Date.now());
        await db.insertInto("camps").values(campToRow(row.id, state)).execute();
      }
      world.addPlayer(row.id, row.name, row.faction, row.origin, row.leader, row.camp_x, row.camp_y, state);
    }
    for (const row of await db.selectFrom("explored").selectAll().execute()) {
      world.players.get(row.player_id)!.explored.load({ bx: row.bx, by: row.by, bits: new Uint8Array(row.bits) });
    }
    for (const row of await db.selectFrom("units").selectAll().orderBy("id").execute()) {
      const unit = world.addUnit(world.players.get(row.player_id)!, row);
      const task = unit.army?.task;
      // Trận đánh dở từ bản cũ còn mang giờ kết thúc cũ: rút lại theo thời lượng hiện tại.
      if (task?.kind === "fight" && task.until !== null) task.until = Math.min(task.until, task.since! + fightSeconds(task.level, task.battle?.history.length ?? BATTLE.maxBeats) * 1_000);
      if (task && "site" in task && task.until !== null) {
        const site = world.sites.get(task.site);
        if (site) {
          site.holder = unit.id;
          world.held.set(unit.id, site);
        }
      }
    }
    for (const player of world.players.values()) {
      const scouts = [...player.units.values()].filter((u) => u.kind === "scout").length;
      for (let i = scouts; i < SCOUTS; i++) {
        world.addUnit(player, await db.insertInto("units").values(world.newScout(player.id, player.camp, i)).returningAll().executeTakeFirstOrThrow());
      }
      player.reports = (await db.selectFrom("reports").select("body").where("player_id", "=", player.id)
        .orderBy("created_at", "desc").limit(KEEP_REPORTS).execute()).map((r) => r.body);
    }
    return world;
  }

  start(): void {
    this.timers.push(setInterval(() => this.tick(), TICK_MS));
    this.timers.push(setInterval(() => void this.saveExplored().catch(logError), SAVE_EXPLORED_MS));
    this.timers.push(setInterval(() => void this.regrow().catch(logError), REGROW_MS));
  }

  async stop(): Promise<void> {
    this.timers.forEach(clearInterval);
    // Ghi giờ có mặt cuối của người đang chơi, vì sau đây các kết nối đóng lại mà không ghi được nữa.
    for (const player of this.players.values()) {
      if (this.isOnline(player)) await this.enqueue(player, () => this.change(player, () => {})).catch(logError);
    }
    this.stopped = true;
    await Promise.allSettled([...this.players.values()].map((p) => p.queue));
    await this.saveExplored();
  }

  private addPlayer(id: string, name: string, faction: Faction, origin: Origin, leader: Leader, campX: number, campY: number, state: CampState): Player {
    const player: Player = {
      id, name, faction, origin, leader, camp: { x: campX, y: campY }, state,
      explored: new ExploredMap(), units: new Map(), reports: [], scouted: 0, settling: false, queue: Promise.resolve(),
    };
    this.players.set(id, player);
    this.showSites(this.sites.clearFor(campX, campY), true);
    return player;
  }

  private addUnit(player: Player, row: UnitChange): Unit {
    const unit: Unit = {
      id: row.id, kind: row.kind, x: row.x, y: row.y, march: row.march, army: row.army, playerId: player.id, version: 0,
      // Đọc lại từ đầu chuyến đi: phần mây mở ngay trước khi máy chủ tắt sẽ được mở lại.
      revealedUntil: row.march?.departAt ?? 0,
      busy: false,
    };
    player.units.set(row.id, unit);
    return unit;
  }

  private newScout(playerId: string, camp: { x: number; y: number }, index: number) {
    return { player_id: playerId, kind: "scout" as const, x: camp.x - 1.5 + index * 4, y: camp.y + 2.5, march: null, army: null };
  }

  // ---------------------------------------------------------------- Người chơi mới

  factionIsFull(faction: Faction): boolean {
    const count = new Map<Faction, number>();
    for (const p of this.players.values()) count.set(p.faction, (count.get(p.faction) ?? 0) + 1);
    const least = Math.min(...FACTIONS.map((f) => count.get(f) ?? 0));
    return (count.get(faction) ?? 0) > least + Math.max(10, least * 0.05);
  }

  async register(name: string, passwordHash: string, faction: Faction, origin: Origin, leader: Leader): Promise<string> {
    if (this.factionIsFull(faction)) throw new CommandError("Phe này đang đông hơn các phe khác. Bạn chọn phe khác nhé.");
    for (;;) {
      const [x, y] = this.pickCampSite(faction);
      const explored = new ExploredMap();
      explored.reveal(x + 0.5, y + 0.5, START_REVEAL);
      const state = newCamp(Date.now());
      try {
        const { id, units } = await this.db.transaction().execute(async (tx) => {
          const account = await tx.insertInto("accounts").values({ name, password_hash: passwordHash })
            .returning("id").executeTakeFirstOrThrow();
          await tx.insertInto("players").values({ id: account.id, faction, origin, leader, camp_x: x, camp_y: y }).execute();
          await tx.insertInto("camps").values(campToRow(account.id, state)).execute();
          await writeExplored(tx, account.id, explored.takeDirty());
          const scouts = Array.from({ length: SCOUTS }, (_, i) => this.newScout(account.id, { x, y }, i));
          const units = await tx.insertInto("units").values(scouts).returningAll().execute();
          return { id: account.id, units };
        });
        const player = this.addPlayer(id, name, faction, origin, leader, x, y, state);
        player.explored.reveal(x + 0.5, y + 0.5, START_REVEAL);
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
      if (attempt < 4_000 && !this.sites.suitsNewcomer(x, y, this.terrain)) continue;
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

  /** Lệnh chỉ đụng tới trại: xây, luyện, chữa, học, nhận thưởng. */
  order(playerId: string, order: CampOrder): Promise<void> {
    return this.command(playerId, order.id, (draft, player) => applyOrder(draft.camp, order, player.origin, draft.now, this.pace));
  }

  dispatch(playerId: string, commandId: string, troops: Troops, x: number, y: number): Promise<void> {
    return this.command(playerId, commandId, (draft, player) => {
      const { camp } = draft;
      requireTroops(camp, troops);
      const { armies, capacity } = levelRow(mainLevel(camp));
      const out = [...player.units.values()].filter((u) => u.army).length;
      if (out >= armies) throw new CommandError(`Lều Thủ Lĩnh cấp ${mainLevel(camp)} chỉ cho ${armies} đạo quân ở ngoài cùng lúc.`);
      if (countTroops(troops) > capacity) throw new CommandError(`Mỗi đạo chỉ mang được ${capacity} lính.`);
      if (new Set(Object.keys(troops).map((k) => parseTroop(k).branch)).size > BATTLE.branches) throw new CommandError(`Mỗi đạo mang tối đa ${BATTLE.branches} binh chủng.`);

      const at: Point = [player.camp.x + 0.5, player.camp.y + 2.5];
      const army: StoredArmy = { troops, wounded: {}, task: { kind: "hold" }, load: null, food: 0, fedAt: draft.now };
      const march = this.sendArmy(player, camp, army, at, x, y, draft.now);
      addTroops(camp.troops, troops, -1);
      camp.away += countTroops(troops);
      army.food = Math.min(camp.resources.luong, (countTroops(troops) * PEOPLE.soldierEatsPerDay * this.rationHours(army, march)) / 24);
      camp.resources.luong -= army.food;
      camp.stats.armiesOut = Math.max(camp.stats.armiesOut, out + 1);
      const id = randomUUID();
      draft.units.set(id, { id, kind: "army", x: at[0], y: at[1], march, army });
    });
  }

  march(playerId: string, commandId: string, unitId: string, x: number, y: number): Promise<void> {
    return this.command(playerId, commandId, (draft, player) => {
      const unit = this.draftUnit(draft, player, unitId);
      const at: Point = [unit.x, unit.y];
      if (unit.army) {
        this.requireFree(unit.army);
        if (unit.army.load || countTroops(unit.army.wounded)) throw new CommandError("Đạo này đang mang tài nguyên hoặc người bị thương. Hãy cho về trại trước.");
        unit.march = this.sendArmy(player, draft.camp, unit.army, at, x, y, draft.now);
      } else {
        this.requireRange(at, x, y);
        unit.march = createMarch([at, [x + 0.5, y + 0.5]], UNIT_STATS.scout.speed * marchPace(this.pace), draft.now);
      }
    });
  }

  halt(playerId: string, commandId: string, unitId: string): Promise<void> {
    return this.command(playerId, commandId, (draft, player) => {
      const unit = this.draftUnit(draft, player, unitId);
      unit.march = null;
      if (!unit.army) return;
      this.requireFree(unit.army);
      unit.army.task = { kind: "hold" };
    });
  }

  recall(playerId: string, commandId: string, unitId: string): Promise<void> {
    return this.command(playerId, commandId, (draft, player) => {
      const unit = this.draftUnit(draft, player, unitId);
      if (!unit.army) throw new CommandError("Chỉ đạo quân mới cần gọi về trại.");
      const { task } = unit.army;
      if (task.kind === "fight" && task.until !== null) throw new CommandError("Trận đã bắt đầu, không rút được nữa.");
      if (task.kind === "gather" && task.until !== null) this.harvest(draft, unit.army);
      this.goHome(player, unit, draft.now);
    });
  }

  /** Mọi thay đổi trong trại và đội quân đi qua đây: tính tới hiện tại, sửa trên bản nháp, ghi, rồi mới áp dụng. */
  private command(playerId: string, commandId: string, plan: (draft: Draft, player: Player) => void): Promise<void> {
    const player = this.players.get(playerId)!;
    return this.enqueue(player, async () => {
      const done = await this.db.selectFrom("commands").select("id")
        .where("player_id", "=", playerId).where("id", "=", commandId).executeTakeFirst();
      if (done) return;
      await this.change(player, plan, commandId);
    });
  }

  private async change(player: Player, plan: (draft: Draft, player: Player) => void, commandId?: string): Promise<void> {
    const now = Date.now();
    const draft: Draft = { now, camp: structuredClone(player.state), units: new Map(), removed: new Set(), sites: [], reports: [] };
    settle(draft.camp, now, this.isOnline(player));
    plan(draft, player);
    const { scouted } = player;
    draft.camp.stats.scouted += scouted;

    await this.withDirtyExplored(player, (blocks) => this.db.transaction().execute(async (tx) => {
      if (commandId) await tx.insertInto("commands").values({ player_id: player.id, id: commandId }).execute();
      const { player_id, ...camp } = campToRow(player.id, draft.camp);
      await tx.updateTable("camps").set(camp).where("player_id", "=", player_id).execute();
      for (const { id, kind, x, y, march, army } of draft.units.values()) {
        if (draft.removed.has(id)) continue;
        const values = { x, y, march: march && JSON.stringify(march), army: army && JSON.stringify(army) };
        await tx.insertInto("units").values({ id, player_id: player.id, kind, ...values })
          .onConflict((oc) => oc.column("id").doUpdateSet(values)).execute();
      }
      if (draft.removed.size) await tx.deleteFrom("units").where("id", "in", [...draft.removed]).execute();
      for (const { site, points, backAt } of draft.sites) {
        await tx.insertInto("sites").values({ x: site.x, y: site.y, points, back_at: new Date(backAt) })
          .onConflict((oc) => oc.columns(["x", "y"]).doUpdateSet({ points, back_at: new Date(backAt) })).execute();
      }
      if (draft.reports.length) {
        await tx.insertInto("reports").values(draft.reports.map((r) => ({ id: r.id, player_id: player.id, created_at: new Date(r.at), body: JSON.stringify(r) }))).execute();
      }
      await writeExplored(tx, player.id, blocks);
    }));

    player.state = draft.camp;
    player.scouted -= scouted;
    for (const { site, points, backAt } of draft.sites) this.sites.deplete(site, points, backAt);
    for (const change of draft.units.values()) {
      if (draft.removed.has(change.id)) continue;
      const unit = player.units.get(change.id) ?? this.addUnit(player, change);
      const sameMarch = unit.march === change.march;
      Object.assign(unit, change, { busy: false }, sameMarch ? {} : { revealedUntil: change.march?.departAt ?? 0 });
      unit.version++;
      this.sendTo(player.id, { t: "unit", unit: ownUnit(unit) });
      this.releaseSites(unit.id, change.army);
    }
    for (const id of draft.removed) {
      player.units.delete(id);
      this.releaseSites(id, null);
      this.sendTo(player.id, { t: "unitGone", id });
    }
    this.showSites(draft.sites.map((s) => s.site));
    for (const report of draft.reports) {
      player.reports = [report, ...player.reports].slice(0, KEEP_REPORTS);
      this.sendTo(player.id, { t: "report", report });
    }
    this.sendTo(player.id, { t: "camp", camp: player.state });
  }

  /** Bản nháp của một đội, đứng ở vị trí hiện tại và đã trừ phần lương ăn dọc đường. */
  private draftUnit(draft: Draft, player: Player, unitId: string): UnitChange {
    const unit = player.units.get(unitId);
    if (!unit) throw new CommandError("Không tìm thấy đội quân này.");
    this.revealAlong(player, unit, draft.now);
    const [x, y] = this.position(unit, draft.now);
    const change: UnitChange = { id: unit.id, kind: unit.kind, x, y, march: unit.march, army: structuredClone(unit.army) };
    if (change.army) this.eatRations(draft, change.army, player, x, y);
    draft.units.set(unit.id, change);
    return change;
  }

  // ---------------------------------------------------------------- Đạo quân

  /** Chọn việc theo thứ nằm ở chỗ đến, rồi tìm đường tới đó. */
  private sendArmy(player: Player, camp: CampState, army: StoredArmy, at: Point, x: number, y: number, now: number): March {
    this.requireRange(at, x, y);
    if (!player.explored.hasTile(x, y)) throw new CommandError("Chỗ này còn mây che. Hãy cử trinh sát đi trước.");
    if (!this.terrain.passable(x, y)) throw new CommandError("Quân không đứng được ở đây.");
    const site = this.sites.get(siteId(x, y));
    army.task = { kind: "hold" };
    if (site && site.points > 0) {
      if (site.holder) throw new CommandError("Đang có đạo quân khác ở chỗ này.");
      if (site.content.kind === "beast") {
        if (camp.stamina < STAMINA.perFight) throw new CommandError("Chưa đủ sức bền để đánh. Sức bền tự hồi 10 mỗi giờ.");
        army.task = { kind: "fight", site: site.id, beast: site.content.beast, level: site.level, since: null, until: null, battle: null };
      } else {
        army.task = { kind: "gather", site: site.id, resource: site.content.resource, since: null, until: null };
      }
    }
    const path = findPath(at, [x, y], (tx, ty) => this.terrain.passable(tx, ty) && player.explored.hasTile(tx, ty));
    if (!path) throw new CommandError("Chưa tìm thấy đường đi trong phần đất bạn đã khám phá.");
    return createMarch(path, this.armySpeed(player, army), now);
  }

  private requireRange(at: Point, x: number, y: number): void {
    if (Math.hypot(x + 0.5 - at[0], y + 0.5 - at[1]) > MAX_MARCH_TILES) throw new CommandError(`Chỗ này quá xa. Mỗi chuyến đi tối đa ${MAX_MARCH_TILES} ô.`);
  }

  private requireFree({ task }: StoredArmy): void {
    if ("until" in task && task.until !== null) {
      throw new CommandError(task.kind === "fight" ? "Đạo này đang đánh." : "Đạo này đang thu thập. Hãy gọi về trại trước.");
    }
  }

  private armySpeed(player: Player, { troops, wounded, task, load }: StoredArmy): number {
    const speeds = Object.keys({ ...troops, ...wounded }).map((k) => BRANCH[parseTroop(k).branch].speed);
    const gathering = task.kind === "gather" || load !== null;
    return Math.min(...speeds) * marchPace(this.pace) * (1 + (gathering ? (ORIGIN[player.origin].speed ?? 0) : 0));
  }

  private rationHours({ task }: StoredArmy, march: March): number {
    const walk = (march.arriveAt - march.departAt) / HOUR;
    const work = task.kind === "gather" ? tripMinutes(MAX_LEVEL) / 60 / this.pace : task.kind === "fight" ? beastSeconds(task.level) / 3_600 : PEOPLE.holdHours;
    return Math.min(PEOPLE.rationHours, walk * 2 + work);
  }

  /** Hết lương mang theo mà còn ở vùng nhà thì kho của trại tiếp tế. */
  private eatRations(draft: Draft, army: StoredArmy, player: Player, x: number, y: number): void {
    const eaten = (this.armyEatsPerHour(army) * Math.max(0, draft.now - army.fedAt)) / HOUR;
    army.food -= eaten;
    if (army.food < 0 && landOwner(x, y) === player.faction) {
      const supplied = Math.min(draft.camp.resources.luong, -army.food);
      draft.camp.resources.luong -= supplied;
      army.food = 0;
    }
    army.fedAt = draft.now;
  }

  private armyEatsPerHour = ({ troops, wounded }: StoredArmy) =>
    ((countTroops(troops) + countTroops(wounded)) * PEOPLE.soldierEatsPerDay) / 24;

  private goHome(player: Player, unit: UnitChange, now: number): void {
    const army = unit.army!;
    army.task = { kind: "return" };
    delete army.battle;
    delete army.harvest;
    const at: Point = [unit.x, unit.y];
    const gate: [number, number] = [player.camp.x, player.camp.y + 2];
    const path = findPath(at, gate, (x, y) => this.terrain.passable(x, y) && player.explored.hasTile(x, y));
    // Đường cũ luôn còn, nên nhánh đi thẳng chỉ để đạo quân không bao giờ bị kẹt ngoài trại.
    unit.march = createMarch(path ?? [at, [gate[0] + 0.5, gate[1] + 0.5]], this.armySpeed(player, army), now);
  }

  private reach(draft: Draft, player: Player, unit: UnitChange): void {
    const army = unit.army!;
    const { task } = army;
    unit.march = null;
    if (task.kind === "return") return this.enterCamp(draft, unit);
    if (task.kind === "hold") return;
    const site = this.sites.get(task.site);
    if (!site || site.points <= 0 || (site.holder && site.holder !== unit.id)) {
      draft.reports.push(this.note(draft, unit, "Tới nơi thì chỗ này đã có người khác làm trước. Quân đang quay về."));
      return this.goHome(player, unit, draft.now);
    }
    if (task.kind === "gather") this.startGather(draft, player, army, task, site);
    else if (!this.startFight(draft, unit, army, task)) return this.goHome(player, unit, draft.now);
    // Giữ chỗ ngay, trước khi chờ ghi xong, để đạo khác tới cùng lúc không vào trùng.
    site.holder = unit.id;
  }

  private startGather({ camp, now }: Draft, player: Player, army: StoredArmy, task: Extract<Army["task"], { kind: "gather" }>, site: SiteState): void {
    const day = Math.floor((now + (7 - GATHER.resetHourVietnam) * HOUR) / DAY);
    if (camp.gather.day !== day) camp.gather = { day, count: 0 };
    const { armies, trip } = levelRow(mainLevel(camp));
    const round = Math.floor(camp.gather.count / armies) + 1;
    camp.gather.count++;
    const share = GATHER.rounds.find(([last]) => round <= last)![1];
    const points = Math.min(carryPoints(camp, countTroops(army.troops)), site.points);
    const bonus = gatherBonus(camp, player.origin, homeFaction(site.x, site.y), task.resource);
    army.harvest = { points, amount: (points * share * bonus) / POINTS[task.resource], round };
    task.since = now;
    task.until = now + Math.max(1_000, Math.ceil(((points / trip) * tripMinutes(mainLevel(camp)) * 60_000) / this.pace));
  }

  private startFight(draft: Draft, unit: UnitChange, army: StoredArmy, task: Extract<Army["task"], { kind: "fight" }>): boolean {
    const { camp, now } = draft;
    if (camp.stamina < STAMINA.perFight) {
      draft.reports.push(this.note(draft, unit, "Không còn đủ sức bền để đánh. Quân đang quay về."));
      return false;
    }
    camp.stamina -= STAMINA.perFight;
    const ground = GROUND_OF[this.terrain.tile(Math.floor(unit.x), Math.floor(unit.y))];
    const enemy = beastSide(task.beast, task.level);
    army.battle = fight({ troops: army.troops, hungry: isHungry(camp) || army.food < 0 }, enemy, ground);
    task.battle = { start: [countTroops(army.troops), countTroops(enemy.troops)], history: army.battle.history };
    task.since = now;
    task.until = now + Math.round(fightSeconds(task.level, army.battle.beats) * 1_000);
    return true;
  }

  private finishTask(draft: Draft, player: Player, unit: UnitChange): void {
    const army = unit.army!;
    const { task } = army;
    if (task.kind === "gather") this.harvest(draft, army);
    if (task.kind === "fight") this.finishFight(draft, unit, army, task);
    this.goHome(player, unit, draft.now);
  }

  /** Gọi về sớm thì được phần đã nhặt tới lúc đó. */
  private harvest(draft: Draft, army: StoredArmy): void {
    const { task, harvest } = army;
    if (task.kind !== "gather" || task.since === null || task.until === null || !harvest) return;
    const done = Math.min(1, (draft.now - task.since) / (task.until - task.since));
    const amount = Math.floor(harvest.amount * done);
    army.load = amount > 0 ? { resource: task.resource, amount, round: harvest.round } : null;
    const site = this.sites.get(task.site);
    if (!site) return;
    const points = Math.max(0, Math.round(site.points - harvest.points * done));
    const overpicked = task.resource === "luong" && points < site.max * (1 - SITES.overpickShare);
    draft.sites.push({ site, points, backAt: draft.now + ((overpicked ? SITES.overpickHours : SITES.nodeBackHours) * HOUR) / this.pace });
  }

  private finishFight(draft: Draft, unit: UnitChange, army: StoredArmy, task: Extract<Army["task"], { kind: "fight" }>): void {
    const { camp, now } = draft;
    const battle = army.battle!;
    const sent = { ...army.troops };
    addTroops(army.troops, battle.fallen, -1);
    addTroops(army.wounded, battle.fallen);
    const reward = battle.won ? tripsToBag(camp, BEAST_REWARD.trips, BEAST_REWARD.share) : {};
    const minutes = battle.won ? BEAST_REWARD.minutes : 0;
    if (battle.won) {
      pay(camp, reward, 1);
      camp.speedupMinutes += minutes;
      camp.stats.wins++;
      camp.stats.bestBeast = Math.max(camp.stats.bestBeast, task.level);
      const site = this.sites.get(task.site);
      if (site) draft.sites.push({ site, points: 0, backAt: now + (SITES.beastBackHours * HOUR) / this.pace });
    }
    draft.reports.push({
      ...this.place(draft, unit), kind: "battle", beast: task.beast, level: task.level, won: battle.won, sent, fallen: battle.fallen,
      enemy: beastTroops(task.beast, task.level), history: battle.history, reward, minutes,
    });
  }

  private enterCamp(draft: Draft, unit: UnitChange): void {
    const { camp } = draft;
    const army = unit.army!;
    camp.away -= countTroops(army.troops) + countTroops(army.wounded);
    camp.resources.luong += Math.max(0, army.food);
    addTroops(camp.troops, army.troops);
    // Lều Lá Thuốc hết chỗ thì người bị thương nghỉ trận, về làm dân. Ở vùng nhà không ai chết vì thú.
    let beds = Math.max(0, wardCapacity(camp) - countTroops(camp.wounded) - jobTroops(camp));
    for (const [key, count] of Object.entries(army.wounded)) {
      const stay = Math.min(beds, count);
      beds -= stay;
      if (stay) addTroops(camp.wounded, { [key]: stay });
      camp.people += count - stay;
    }
    if (army.load) {
      camp.resources[army.load.resource] += army.load.amount;
      camp.stats.trips++;
      draft.reports.push({ ...this.place(draft, unit), kind: "gather", ...army.load });
    }
    draft.removed.add(unit.id);
  }

  private place = (draft: Draft, { x, y }: UnitChange) => ({ id: randomUUID(), at: draft.now, x: Math.floor(x), y: Math.floor(y) });
  private note = (draft: Draft, unit: UnitChange, text: string): Report => ({ ...this.place(draft, unit), kind: "note", text });

  private enqueue<T>(player: Player, work: () => Promise<T>): Promise<T> {
    const result = player.queue.then(work);
    player.queue = result.catch(() => {});
    return result;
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
    await this.db.deleteFrom("commands").where("created_at", "<", new Date(Date.now() - DAY)).execute();
    await this.db.deleteFrom("reports").where("created_at", "<", new Date(Date.now() - 14 * DAY)).execute();
  }

  // ---------------------------------------------------------------- Bãi và bầy thú

  private async regrow(): Promise<void> {
    const back = this.sites.regrow(Date.now());
    if (!back.length) return;
    this.showSites(back);
    for (const { x, y } of back) await this.db.deleteFrom("sites").where("x", "=", x).where("y", "=", y).execute();
  }

  /** Bỏ giữ chỗ khi đạo quân không còn làm việc ở đó, và báo chỗ vừa bị giữ. */
  private releaseSites(unitId: string, army: StoredArmy | null): void {
    const task = army?.task;
    const held = task && "site" in task && task.until !== null ? this.sites.get(task.site) : undefined;
    const before = this.held.get(unitId);
    if (before && before !== held) {
      if (before.holder === unitId) before.holder = null;
      this.held.delete(unitId);
      this.showSites([before]);
    }
    if (held && before !== held) {
      held.holder = unitId;
      this.held.set(unitId, held);
      this.showSites([held]);
    }
  }

  /** Báo tình trạng mới của các chỗ cho những ai đã khám phá phần đất đó. */
  private showSites(sites: readonly SiteState[], removed = false): void {
    if (!sites.length) return;
    for (const session of this.sessions.values()) {
      const known = sites.filter((s) => session.sentCells.has(cellKey(Math.floor(s.x / FOG_CELL), Math.floor(s.y / FOG_CELL))));
      if (known.length) this.sendSites(session, known, removed);
    }
  }

  private sendSites(session: Session, sites: readonly SiteState[], removed = false): void {
    session.viewer.send({
      t: "sites",
      show: removed ? [] : sites.filter((s) => s.points > 0).map(publicSite),
      hide: sites.filter((s) => removed || s.points <= 0).map((s) => s.id),
    });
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
    if (unit.kind === "scout") player.scouted += opened.length;
    if (opened.length) {
      for (const session of this.sessions.values()) if (session.player === player) this.sendCells(session, opened);
    }
  }

  private tick(): void {
    const now = Date.now();
    for (const player of this.players.values()) {
      for (const unit of player.units.values()) {
        if (unit.busy) continue;
        if (unit.march) {
          this.revealAlong(player, unit, now);
          if (now >= unit.march.arriveAt) this.milestone(player, unit);
        } else if (unit.army && this.isDue(player, unit, unit.army, now)) {
          this.milestone(player, unit);
        }
      }
      if (!player.settling && player.state.jobs.some((j) => j.endAt <= now)) {
        player.settling = true;
        this.enqueue(player, () => this.change(player, () => {})).catch(logError).finally(() => { player.settling = false; });
      }
    }
    if (this.sessions.size) this.updateSight(now);
  }

  private isDue(player: Player, unit: Unit, army: StoredArmy, now: number): boolean {
    if ("until" in army.task) return army.task.until !== null && army.task.until <= now;
    // Đóng quân ngoài vùng nhà mà hết lương quá lâu thì tự rút.
    if (landOwner(unit.x, unit.y) === player.faction) return false;
    return now - army.fedAt > (army.food / this.armyEatsPerHour(army) + PEOPLE.starvedRetreatHours) * HOUR;
  }

  /** Tới nơi, xong việc hoặc phải rút. */
  private milestone(player: Player, unit: Unit): void {
    const { march, army } = unit;
    unit.busy = true;
    this.enqueue(player, async () => {
      // Lệnh mới có thể đã thay chuyến đi này trong lúc chờ tới lượt.
      if (unit.march !== march || unit.army !== army || !player.units.has(unit.id)) return;
      await this.change(player, (draft) => {
        const change = this.draftUnit(draft, player, unit.id);
        if (!change.army) change.march = null;
        else if (march) this.reach(draft, player, change);
        else this.finishTask(draft, player, change);
      });
    }).catch(logError).finally(() => { unit.busy = false; });
  }

  // ---------------------------------------------------------------- Người xem

  async attach(viewer: Viewer): Promise<void> {
    const player = this.players.get(viewer.playerId)!;
    await this.enqueue(player, async () => {
      // Tính phần vắng mặt theo luật vắng mặt trước, rồi mới coi là đã có mặt.
      await this.change(player, ({ camp, now }) => {
        camp.seenAt = now;
        camp.stats[viewer.device]++;
      });
      if (!viewer.isOpen()) return;
      this.sessions.set(viewer, { viewer, player, view: null, sentCells: new Set(), seen: new Map() });
      const { id, name, faction, origin, leader, camp } = player;
      viewer.send({
        t: "welcome", now: Date.now(), pace: this.pace,
        player: { id, name, faction, origin, leader, camp },
        units: [...player.units.values()].map(ownUnit), camp: player.state, reports: player.reports,
      });
      this.sendDevices(player);
    });
  }

  detach(viewer: Viewer): void {
    const session = this.sessions.get(viewer);
    if (!this.sessions.delete(viewer) || !session) return;
    const { player } = session;
    this.sendDevices(player);
    if (this.stopped || this.isOnline(player)) return;
    this.enqueue(player, () => this.change(player, ({ camp, now }) => { camp.seenAt = now; })).catch(logError);
  }

  private isOnline = (player: Player) => [...this.sessions.values()].some((s) => s.player === player);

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
    // Bãi và bầy thú cũng chỉ lộ ra cùng với phần đất của chúng.
    const sites = fresh.flatMap(([cx, cy]) => this.sites.inCell(cx, cy)).filter((s) => s.points > 0);
    if (sites.length) this.sendSites(session, sites);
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
    const base = { id: unit.id, kind: unit.kind as UnitKind, name, faction, at: now, ...(unit.army && { look: mainBranch(unit.army) }) };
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

function ownUnit({ id, kind, x, y, march, army }: Unit): OwnUnit {
  if (!army) return { id, kind, x, y, march, army };
  const { troops, wounded, task, load, food, fedAt } = army;
  return { id, kind, x, y, march, army: { troops, wounded, task, load, food, fedAt } };
}

function mainBranch({ troops, wounded }: StoredArmy): Branch {
  const all = { ...wounded, ...troops };
  return parseTroop(Object.keys(all).sort((a, b) => all[b]! - all[a]!)[0]!).branch;
}

function logError(error: unknown): void {
  console.error("Lỗi khi lưu thế giới:", error);
}
