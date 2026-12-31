import { randomInt, randomUUID } from "node:crypto";
import {
  BOSS, BOSS_GEAR, BOSS_REWARD, MOVE_ORDER, BOSS_RULE, ROAM, ROAM_NEEDS, countInner, FACTIONS, FLAG, GENERAL_LEVEL, RESOURCES, AIR_REFUSAL, averageStrength, bossBeat, bossDown, bossEarned, bossLeft, bossSlots, nextBosses, roamSlots, gameDay, bossSupplied, bossTripCost, campForce, campRow, campScale, createMarch, dropGear, gearShare, facesHit, facesNeeded, giveExp, heardAll, isAirborne, isFleet, isHungry, legsLeft, marchAt, newBossFight, openFace,
  parseTroop, pathLength, pay, serverWeek, stillWaiting, tideOf, rewardBag, addTroops, countTroops, canPay,
  type Boss, type BossFight, type BossPart, type BossSquad, type BossView, type BossesView, type Command, type Faction, type March, type Point, type Task, type Troops, tuning } from "@game/shared";
import { bossStops } from "./bossStops.ts";
import { writeBossEvents, type BossEvent } from "./battleLog.ts";
import { CommandError } from "./errors.ts";
import { logError, type Player, type StoredArmy, type Unit, type UnitChange, type Viewer, type World } from "./world.ts";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const STEP_MS = 1_000;
const FLUSH_MS = 5_000;
/** Máy chủ khựng hay vừa bật lại thì một nhịp cũng chỉ tính tối đa chừng này. */
const LONGEST_BEAT = 3_000;
/** Quân đứng quanh trùm, cách chừng này ô theo chiều ngang và chiều dọc. */
const STAND = { x: 5.4, y: 7.2 } as const;
/** Đứng cách chỗ của mình quá mức này là trùm đã đi chỗ khác. */
const TOO_FAR = 16;
/** Lệnh gọi thử cũ hơn chừng này thì bỏ, để bật lại máy chủ không gọi lại trùm hôm trước. */
const STALE_CALL = 5 * MINUTE;
/** Trùm cách trại, và cách chỗ của trùm khác, ít nhất chừng này ô. */
const CAMP_GAP = 12;
const BOSS_GAP = 20;

/** Cờ của phe trong vòng này giữ bầy cò ở lại lâu hơn. Không tính theo bán kính đất của cờ. */
const FLAG_HOLDS_FLOCK = 60;

export type BossCommand = Extract<Command, { t: "bossFace" | "bossRest" | "bossSupply" | "bossGrab" }>;
type BossTask = Extract<Task, { kind: "boss" }>;

interface Person extends BossPart { rest: boolean; tripAt: number | null; grabs: number }
interface Result { won: boolean; share: number; heard: boolean; points: Partial<Record<Faction, number>>; at: number }
/** body trong cơ sở dữ liệu. reference: sức trung bình của một đạo đầy đủ trên cả máy chủ, lúc trùm mở. result: đã xong, đang trả thưởng. */
export interface StoredBoss {
  boss: Boss; faction: Faction | null; slot: string; openAt: number; endAt: number;
  fight: BossFight; reference: number;
  /** Những chỗ trùm lần lượt đậu. Song Tướng Bùn đứng cả hai chỗ một lúc. */
  stops: Point[]; at: number; move: March | null; movesAt: number | null;
  lootUntil: number | null;
  people: Record<string, Person>; result: Result | null;
}
interface Live extends StoredBoss { id: string; key: string }

const isRoam = (b: { key: string }): boolean => b.key.startsWith("dao:");
const newcomer = (): Person => ({ minutes: 0, trips: 0, rest: false, tripAt: null, grabs: 0 });
/** Sức của một nhóm lính khi đánh trùm, theo bậc lính. */
const might = (troops: Troops): number => Object.entries(troops).reduce((n, [key, count]) => n + tuning().power[parseTroop(key).tier] * count, 0);
const fraction = (n: number, digits = 3) => Math.round(n * 10 ** digits) / 10 ** digits;

/**
 * Trận trùm. Máu và phần góp đổi trong bộ nhớ mỗi giây, cứ vài giây ghi xuống một lần.
 * Mở trùm, dời chỗ và trả thưởng chạy trong World.inCouncil; thưởng ghi cùng giao dịch với trại, nên không ai nhận hai lần.
 */
export class Bosses {
  private readonly live = new Map<string, Live>();
  /** Những lượt đã mở, để không mở lại: mã lượt kèm phe. */
  private readonly opened = new Set<string>();
  /** Người nào đã nhận thưởng của trùm nào. */
  private readonly paid = new Set<string>();
  /** Điểm cao nhất mỗi phe đạt được ở mỗi trùm. */
  private readonly best = new Map<string, Partial<Record<Faction, number>>>();
  private readonly sent = new Map<Viewer, string>();
  /** Việc chung của trận trùm chờ ghi vào sổ, xuống cùng lúc với máu trùm. */
  private pending: BossEvent[] = [];
  /** Lần gần nhất ghi máu và sức từng người của mỗi trùm. */
  private readonly noted = new Map<string, number>();
  private steppedAt = 0;
  private flushedAt = 0;
  private stepping = false;
  private readonly world: World;

  constructor(world: World) {
    this.world = world;
  }

  async load(): Promise<void> {
    const { db } = this.world;
    for (const { id, key, done, body } of await db.selectFrom("bosses").selectAll().execute()) {
      this.opened.add(`${body.slot}:${body.faction}`);
      if (body.result) this.score(key, body.result);
      if (!done) this.live.set(id, { ...body, id, key });
    }
    for (const { player_id, key } of await db.selectFrom("boss_rewards").selectAll().execute()) if (key) this.paid.add(`${player_id}:${key}`);
  }

  private get setting() { return this.world.settings.get("trum"); }
  /** Chép số liệu ngay lúc gọi, vì trận còn đổi tiếp trước khi ghi xuống. */
  private note(b: { id: string; fight: BossFight }, at: number, event: BossEvent["event"], data: object = {}, player?: string): void {
    this.pending.push({ boss: b.id, at, event, data: structuredClone({ fight: b.fight, ...data }), ...(player && { player }) });
  }
  private span = (minutes: number) => (minutes * MINUTE) / this.world.pace;
  /** Quân đi tới chỗ trùm lâu nhất chừng này mili giây. */
  get walk(): number { return this.span(BOSS_RULE.walk); }

  private score(key: string, { points }: Result): void {
    const best = this.best.get(key) ?? {};
    for (const [f, n] of Object.entries(points) as [Faction, number][]) best[f] = Math.max(best[f] ?? 0, n);
    this.best.set(key, best);
  }

  // ---------------------------------------------------------------- Chỗ đứng

  /** Trùm đang ở đâu. face chỉ có nghĩa với Song Tướng Bùn, mỗi tướng một chỗ. */
  private place(b: Live, face: number, now: number): Point {
    if (b.boss === "song_tuong_bun") return b.stops[face] ?? b.stops[0]!;
    if (!b.move) return b.stops[b.at]!;
    const { x, y } = marchAt(b.move, now);
    return [x, y];
  }
  /** Chỗ cho một đạo đứng: đúng mặt đã chọn, tản ra để không chồng lên nhau. */
  private stand(b: Live, face: number): Point {
    const [x, y] = b.boss === "song_tuong_bun" ? b.stops[face]! : b.stops[b.at]!;
    // Mặt trước hướng về người xem, hai mặt kia ở hai bên. Trùm chỉ có một mặt thì đứng khắp nửa trước.
    const sided = BOSS[b.boss].faces.length === 3;
    const angle = (sided ? [0.5, 1.02, -0.02][face]! + (Math.random() - 0.5) * 0.28 : 0.5 + (Math.random() - 0.5) * 1.1) * Math.PI;
    const [tx, ty] = [Math.floor(x + Math.cos(angle) * STAND.x), Math.floor(y + Math.sin(angle) * STAND.y)];
    const spot = this.world.terrain.nearest(tx, ty, (ax, ay) => this.world.terrain.onMainland(ax, ay), 20) ?? [tx, ty];
    return [spot[0] + 0.5, spot[1] + 0.5];
  }

  private isOpenTo = (b: Live, player: Player) => !b.result && (b.faction === null || b.faction === player.faction);
  private find(player: Player, id: string): Live {
    const b = this.live.get(id);
    if (!b || !this.isOpenTo(b, player)) throw new CommandError("Trùm này không còn ở đây nữa.");
    return b;
  }

  /** Đích của một đạo vừa được lệnh đi đánh trùm. */
  aim(player: Player, army: StoredArmy, { id, face }: { id: string; face: number }, _now: number): { task: BossTask; spot: Point } {
    const b = this.find(player, id);
    if (isAirborne(army.troops)) throw new CommandError(AIR_REFUSAL.boss);
    if (isFleet(army.troops)) throw new CommandError("Thuyền không đánh trùm được. Hãy cử quân bộ.");
    if (b.lootUntil !== null) throw new CommandError("Trùm đã gục, không cần thêm quân.");
    if (face >= BOSS[b.boss].faces.length) throw new CommandError("Trùm này không có mặt đó.");
    return { task: { kind: "boss", boss: id, code: b.boss, face, since: null }, spot: this.stand(b, face) };
  }
  /** Đạo vừa tới nơi: vào trận, đuổi theo khi trùm đã sang chỗ khác, hoặc null khi trùm đã đi hẳn. */
  arrive(at: Point, task: BossTask, now: number): "here" | { task: BossTask; spot: Point } | null {
    const b = this.live.get(task.boss);
    if (!b || b.result) return null;
    const [x, y] = b.boss === "song_tuong_bun" ? b.stops[task.face]! : b.stops[b.at]!;
    if (Math.hypot(x - at[0], y - at[1]) > TOO_FAR) return { task, spot: this.stand(b, task.face) };
    task.since ??= now;
    return "here";
  }
  /** Rời trận thì tính người bị thương nhẹ. Trả về true khi đạo này vừa ở chỗ trùm hoặc đang tới đó. */
  leave(army: StoredArmy, now: number): boolean {
    const { task } = army;
    if (task.kind !== "boss") return false;
    if (task.since !== null) {
      const fought = Math.max(0, now - Math.max(task.since, this.live.get(task.boss)?.openAt ?? 0));
      const share = Math.min(BOSS_RULE.hurtMost, (BOSS_RULE.hurt * fought * this.world.pace) / MINUTE);
      const fallen = Object.fromEntries(Object.entries(army.troops).map(([key, n]) => [key, Math.floor(n * share)] as const).filter(([, n]) => n > 0));
      const sent = countTroops(army.troops);
      addTroops(army.troops, fallen, -1);
      addTroops(army.wounded, fallen);
      army.toll = { sent, fallen: countTroops(fallen), dead: 0 };
    }
    return true;
  }

  // ---------------------------------------------------------------- Từng nhịp

  tick(now: number): void {
    if (this.stepping || now - this.steppedAt < STEP_MS) return;
    const dt = this.steppedAt ? Math.min(LONGEST_BEAT, now - this.steppedAt) : 0;
    this.steppedAt = now;
    this.stepping = true;
    this.step(now, (dt * this.world.pace) / MINUTE).catch(logError).finally(() => { this.stepping = false; });
  }

  private async step(now: number, dt: number): Promise<void> {
    const due: (() => Promise<void>)[] = [];
    for (const slot of this.slots(now)) due.push(() => this.open(slot, now));
    const squads = this.live.size ? this.squads() : new Map<string, [Player, Unit][]>();
    for (const b of this.live.values()) {
      if (b.result) { due.push(() => this.settle(b)); continue; }
      if (b.lootUntil !== null) {
        if (now >= b.lootUntil) due.push(() => this.finish(b, now));
        continue;
      }
      this.deliver(b, now);
      if (now < b.openAt) continue;
      this.beat(b, squads.get(b.id) ?? [], now, dt);
      if (bossDown(b.fight)) {
        if (b.boss !== "cua_ganh_cho") due.push(() => this.finish(b, now));
        else {
          Object.assign(b, { lootUntil: now + this.span(BOSS_RULE.loot), endAt: now + this.span(BOSS_RULE.loot), movesAt: null });
          this.note(b, now, "down");
        }
      } else if (now >= b.endAt) due.push(() => this.finish(b, now));
      else if (b.movesAt !== null && now >= b.movesAt) this.moveOn(b, now);
      if (b.move && now >= b.move.arriveAt) b.move = null;
    }
    if (now - this.flushedAt >= FLUSH_MS) due.push(() => this.flush());
    if (due.length) await this.world.inCouncil(async () => { for (const work of due) await work().catch(logError); });
    this.publish(now);
  }

  /** Quân đang đứng đánh từng trùm. */
  private squads(): Map<string, [Player, Unit][]> {
    const all = new Map<string, [Player, Unit][]>();
    for (const player of this.world.players.values()) {
      for (const unit of player.units.values()) {
        const task = unit.army?.task;
        if (task?.kind !== "boss" || unit.march || task.since === null) continue;
        const list = all.get(task.boss);
        if (list) list.push([player, unit]);
        else all.set(task.boss, [[player, unit]]);
      }
    }
    return all;
  }

  private beat(b: Live, units: readonly [Player, Unit][], now: number, dt: number): void {
    const byPlayer = new Map<Player, { unit: string; face: number; rate: number }[]>();
    for (const [player, { id: unit, army }] of units) {
      const { leaders, troops } = army!;
      const task = army!.task as BossTask;
      const lead = 1 + (leaders ? BOSS_RULE.chief + (leaders.deputy ? BOSS_RULE.deputy : 0) + gearShare(player.state.leaders.gear.worn[leaders.chief], "vu_khi") : 0);
      const strength = might(troops) * campForce(player.state).power * (isHungry(player.state) ? 0.9 : 1);
      const rate = Math.min(BOSS_RULE.army, strength / b.reference) * lead;
      byPlayer.set(player, [...(byPlayer.get(player) ?? []), { unit, face: task.face, rate }]);
    }
    const squads: BossSquad[] = [];
    const log = now - (this.noted.get(b.id) ?? 0) >= this.span(1) ? ([] as object[]) : null;
    for (const [player, armies] of byPlayer) {
      const person = (b.people[player.id] ??= newcomer());
      person.minutes += dt;
      const total = armies.reduce((n, a) => n + a.rate, 0);
      const cap = Math.min(1, BOSS_RULE.player / Math.max(total, 1e-9));
      const online = this.world.isOnline(player);
      for (const { unit, face, rate } of armies) {
        const squad = { face, rate: rate * cap, rest: person.rest && b.fight.stillAt !== null, online };
        squads.push(squad);
        log?.push({ player: player.id, unit, ...squad });
      }
    }
    // Trong lúc trùm đang bay thì quân chỉ chạy theo.
    if (!b.move) bossBeat(b.fight, squads, now, dt, this.world.pace);
    if (!log) return;
    this.noted.set(b.id, now);
    this.note(b, now, "tick", { moving: b.move !== null, squads: log });
  }

  /** Những chuyến tiếp tế vừa tới nơi. */
  private deliver(b: Live, now: number): void {
    for (const person of Object.values(b.people)) {
      if (person.tripAt === null || person.tripAt > now) continue;
      person.tripAt = null;
      person.trips++;
      bossSupplied(b.fight);
    }
  }

  // ---------------------------------------------------------------- Mở trùm

  /** Những lượt tới giờ báo mà chưa mở cho phe nào đó. */
  private slots(now: number): { boss: Boss; key: string; slot: string; at: number; faction: Faction | null }[] {
    const { pace, openedAt } = this.world;
    const { bat, gio, gio_dao } = this.setting;
    const call = this.world.settings.get("goi_trum");
    const list: { boss: Boss; key: string; slot: string; at: number }[] = [];
    if (bat) {
      for (const s of [...bossSlots(Math.max(1, serverWeek(now, openedAt, pace)), openedAt, pace, gio), ...roamSlots(gameDay(now, pace), openedAt, pace, gio_dao)]) {
        // Máy chủ tắt qua giờ mở thì bỏ lượt đó, vì không ai được báo trước.
        if (now >= s.at - this.span(BOSS_RULE.notice) && now < s.at && s.at > openedAt && this.roamOpen(s)) list.push({ ...s, slot: `${s.key}:${s.at}` });
      }
    }
    if (call && now - call.luc < STALE_CALL) list.push({ boss: call.trum, key: `thu:${call.luc}`, slot: `thu:${call.luc}`, at: now + this.span(BOSS_RULE.callNotice) });
    return list.flatMap((s) => (BOSS[s.boss].world ? [null] : [...FACTIONS]).map((faction) => ({ ...s, faction }))).filter((s) => !this.opened.has(`${s.slot}:${s.faction}`));
  }

  private roamOpen = (s: { boss: Boss; at: number; mini?: true }): boolean => {
    const ring = s.mini && ROAM_NEEDS[s.boss];
    return !ring || this.world.sites.ringOpensAt[ring] <= s.at;
  };

  /** Những người còn hay vào chơi, tính cho một phe hoặc cả thế giới. */
  active = (faction: Faction | null, now: number) => [...this.world.players.values()].filter((p) => (faction === null || p.faction === faction)
    && (this.world.isOnline(p) || now - p.state.seenAt < (BOSS_RULE.activeDays * DAY) / this.world.pace));

  /** Sức của đạo mạnh nhất mà một người đưa ra được, kể cả lính đang ở ngoài. */
  strongest(player: Player): number {
    const all: Troops = { ...player.state.troops };
    for (const { army } of player.units.values()) if (army && !isFleet(army.troops) && !isAirborne(army.troops)) addTroops(all, army.troops);
    let room = campRow(player.state).capacity;
    let total = 0;
    for (const [key, count] of Object.entries(all).filter(([key]) => !isFleet({ [key]: 1 }) && !isAirborne({ [key]: 1 })).sort(([a], [b]) => parseTroop(b).tier - parseTroop(a).tier)) {
      const taken = Math.min(room, count);
      total += might({ [key]: taken });
      room -= taken;
    }
    return total * campForce(player.state).power;
  }

  private async open({ boss, key, slot, at, faction }: { boss: Boss; key: string; slot: string; at: number; faction: Faction | null }, now: number): Promise<void> {
    const mark = `${slot}:${faction}`;
    if (this.opened.has(mark)) return;
    const people = this.active(faction, now);
    if (!people.length) return;
    const stops = this.stopsOf(boss, faction);
    if (!stops.length) return;
    const crew = Math.max(1, Math.round(people.length * BOSS_RULE.crew));
    const id = randomUUID();
    const body: StoredBoss = {
      boss, faction, slot, openAt: Math.round(at), endAt: Math.round(at + this.span(BOSS_RULE.lasts)),
      fight: newBossFight(boss, crew, this.setting.mau * (key.startsWith("dao:") ? ROAM.hp : 1)), reference: averageStrength(this.active(null, now).map((p) => this.strongest(p))),
      stops, at: 0, move: null, movesAt: null, lootUntil: null, people: {}, result: null,
    };
    if (boss === "co_muoi" || boss === "cua_ganh_cho") body.movesAt = body.openAt + this.stay(body, 0);
    await this.world.db.insertInto("bosses").values({ id, key, opens_at: new Date(body.openAt), body: JSON.stringify(body) }).execute();
    this.opened.add(mark);
    this.live.set(id, { ...body, id, key });
    this.note({ ...body, id }, now, "open", { boss, faction, key, openAt: body.openAt, endAt: body.endAt, reference: body.reference, stops });
  }

  /** Chỗ cho một lượt trùm, bốc ngay lúc báo giờ nên trước đó không ở đâu có để lộ. Tránh trại, cờ, bãi và những trùm khác. */
  private stopsOf(boss: Boss, faction: Faction | null): Point[] {
    const { terrain, sites, alliances, players } = this.world;
    const camps = [...players.values()].map((p) => p.camp);
    const others = [...this.live.values()].flatMap((b) => b.stops);
    return bossStops(boss, faction, terrain, (x, y) => sites.fits(terrain, x, y) && !alliances.flagNear(x, y, FLAG.campGap)
      && !camps.some((c) => Math.hypot(c.x - x, c.y - y) < CAMP_GAP) && !others.some(([ox, oy]) => Math.hypot(ox - x, oy - y) < BOSS_GAP));
  }

  /** Ở lại chỗ này bao lâu. Có cờ của phe gần đó thì bầy cò ở lâu hơn. */
  private stay(b: StoredBoss, stop: number): number {
    const [x, y] = b.stops[stop]!;
    const held = b.boss === "co_muoi" && b.faction !== null && this.world.alliances.factionFlagNear(b.faction, x, y, FLAG_HOLDS_FLOCK);
    return this.span(held ? BOSS_RULE.held : BOSS_RULE.stay);
  }

  /** Bay hoặc bò sang chỗ kế tiếp, quân đang đánh chạy theo. Cua gãy hết chân hoặc tới cuối đường thì đứng lại. */
  private moveOn(b: Live, now: number): void {
    const next = b.boss === "cua_ganh_cho" ? b.at + 1 : (b.at + 1) % b.stops.length;
    if (!b.stops[next] || (b.boss === "cua_ganh_cho" && legsLeft(b.fight) === 0)) { b.movesAt = null; return; }
    const path: Point[] = [b.stops[b.at]!, b.stops[next]];
    b.move = createMarch(path, Math.max(0.1, (pathLength(path) / this.span(BOSS_RULE.move)) * 1_000), now);
    b.at = next;
    b.movesAt = now + this.stay(b, next);
    this.note(b, now, "move", { to: b.stops[next], arriveAt: b.move.arriveAt });
    this.eachUnit(b, (player, id) => this.world.enqueue(player, async () => {
      const task = player.units.get(id)?.army?.task;
      if (task?.kind !== "boss" || task.boss !== b.id) return;
      await this.world.change(player, (draft) => {
        const unit = this.world.draftUnit(draft, player, id);
        unit.march = this.world.sendToBoss(player, unit.army!, [unit.x, unit.y], { task: unit.army!.task, spot: this.stand(b, task.face) }, draft.now, this.span(BOSS_RULE.chase));
      }, { why: "trum_doi_cho" });
    }));
  }
  private eachUnit(b: Live, act: (player: Player, unitId: string) => Promise<unknown>): void {
    for (const player of this.world.players.values()) for (const id of this.unitsOf(b, player)) act(player, id).catch(logError);
  }
  private unitsOf = (b: Live, player: Player): string[] => [...player.units.values()].filter(({ army }) => army?.task.kind === "boss" && army.task.boss === b.id).map((u) => u.id);

  // ---------------------------------------------------------------- Kết thúc

  private async finish(b: Live, now: number): Promise<void> {
    if (b.result) return;
    const won = bossDown(b.fight);
    const share = won ? 1 : 1 - bossLeft(b.fight);
    // Trùm gục lúc chuyến tiếp tế còn trên đường thì chuyến đó vẫn được tính công.
    if (won) for (const person of Object.values(b.people)) if (person.tripAt !== null) Object.assign(person, { tripAt: null, trips: person.trips + 1 });
    const joined = new Set(Object.entries(b.people).filter(([, p]) => bossEarned(p, won)).flatMap(([id]) => this.world.players.get(id)?.faction ?? []));
    const points = Object.fromEntries((isRoam(b) ? [] : b.faction ? [b.faction] : FACTIONS).filter((f) => joined.has(f)).map((f) => [f, Math.round(BOSS[b.boss].points * share)]));
    const result: Result = { won, share, heard: heardAll(b.fight), points, at: now };
    await this.save({ ...b, result }, false);
    b.result = result;
    // Đóng lượt là bỏ phần góp của từng người, nên chép vào sổ trước.
    this.note(b, now, "result", { ...result, people: b.people });
    this.noted.delete(b.id);
    await this.writeLog();
    this.score(b.key, result);
    await this.settle(b);
  }

  /** Trả thưởng cho từng người rồi mới đóng lượt. Máy chủ tắt giữa chừng thì lần sau làm nốt người còn lại. */
  private async settle(b: Live): Promise<void> {
    const told = new Set((await this.world.db.selectFrom("boss_rewards").select("player_id").where("boss_id", "=", b.id).execute()).map((r) => r.player_id));
    let missed = false;
    for (const player of this.world.players.values()) {
      const part = b.people[player.id];
      if ((!part || told.has(player.id)) && !this.unitsOf(b, player).length) continue;
      await this.world.holding([player], () => this.reward(b, player, told.has(player.id) ? undefined : part)).catch((error) => { missed = true; logError(error); });
    }
    if (missed) return;
    await this.save(b, true);
    this.live.delete(b.id);
  }

  private async reward(b: Live, player: Player, part: Person | undefined): Promise<void> {
    const { won, share, heard, points } = b.result!;
    const mark = `${player.id}:${b.key}`;
    const paid = this.paid.has(mark);
    const earned = part !== undefined && bossEarned(part, won) && !paid;
    await this.world.change(player, (draft) => {
      const { camp, now } = draft;
      for (const id of this.unitsOf(b, player)) {
        const unit = this.world.draftUnit(draft, player, id);
        const { leaders } = unit.army!;
        if (earned && leaders) {
          const exp = GENERAL_LEVEL.perFight * campScale(camp) * BOSS_RULE.exp;
          giveExp(camp, leaders.chief, exp);
          if (leaders.deputy) giveExp(camp, leaders.deputy, exp * GENERAL_LEVEL.deputyShare);
        }
        this.world.goHome(draft, player, unit);
      }
      if (!part) return;
      let reward = null;
      /** Cách ra bậc của món rớt, ghi vào sổ để kiểm lại được. */
      let draw = null;
      if (earned) {
        const mini = isRoam(b);
        const { trips, minutes, shards } = mini ? ROAM : BOSS_REWARD;
        const moveOrders = mini ? 0 : MOVE_ORDER.boss;
        const kind = BOSS_GEAR[b.boss];
        const roll = randomInt(2 ** 32) / 2 ** 32;
        const dry = camp.leaders.gear.dry;
        const odds = this.setting.ti_le;
        const gear = mini ? undefined : { kind, grade: dropGear(camp, kind, roll, odds) };
        if (gear) draw = { roll, dry, odds };
        reward = { bag: rewardBag(camp, trips), minutes, shards, gear, moveOrders };
        pay(camp, reward.bag, 1);
        camp.speedupMinutes += minutes;
        // Tượng Canh Nứt đứng ở vùng nhà, bốn trùm kia ở vòng trong.
        if (b.boss !== "tuong_canh_nut") countInner(camp, "trum", this.world.pace);
        camp.moveOrders += moveOrders;
        camp.leaders.shards.su_thi += shards.su_thi;
        camp.leaders.shards.huyen_thoai += shards.huyen_thoai;
      }
      const [x, y] = this.place(b, 0, now);
      draft.reports.push({
        id: randomUUID(), at: now, x: Math.floor(x), y: Math.floor(y), kind: "boss", boss: b.boss, mini: isRoam(b), won, share: fraction(share), heard,
        points: points[player.faction] ?? 0, part: { minutes: fraction(part.minutes, 1), trips: part.trips }, paid, reward,
      });
      draft.bossEvents.push({ boss: b.id, event: "reward", data: { earned, paid, part, reward, draw } });
    }, { why: "thuong_trum", detail: { trum: b.key, danh_phut: part?.minutes ?? 0 }, write: async (tx) => { if (part) await tx.insertInto("boss_rewards").values({ player_id: player.id, boss_id: b.id, key: earned ? b.key : null }).execute(); } });
    if (earned) this.paid.add(mark);
  }

  private async save({ id, key: _, ...body }: Live, done: boolean): Promise<void> {
    // Xong hẳn thì chỉ giữ kết quả, bỏ phần của từng người.
    await this.world.db.updateTable("bosses").set({ body: JSON.stringify(done ? { ...body, people: {} } : body), done }).where("id", "=", id).execute();
  }
  async flush(): Promise<void> {
    this.flushedAt = Date.now();
    for (const b of this.live.values()) if (!b.result) await this.save(b, false);
    await this.writeLog();
  }
  private async writeLog(): Promise<void> {
    const events = this.pending;
    this.pending = [];
    try {
      await writeBossEvents(this.world.db, events);
    } catch (error) {
      // Ghi hỏng thì để lần sau ghi lại. Sổ không được làm hỏng trận.
      this.pending = [...events, ...this.pending];
      logError(error);
    }
  }

  // ---------------------------------------------------------------- Lệnh

  run(playerId: string, command: BossCommand): Promise<void> {
    return this.world.councilCommand(playerId, command.id, (player) => this.world.holding([player], () => this.act(player, command)));
  }

  private async act(player: Player, command: BossCommand): Promise<void> {
    const b = this.find(player, command.boss);
    const now = Date.now();
    const options = { why: command.t, detail: { trum: command.boss }, commandId: command.id };
    const person = b.people[player.id];
    if (command.t === "bossFace") return this.turn(b, player, command);
    if (command.t === "bossRest") {
      if (!person) throw new CommandError("Bạn chưa có quân ở đây.");
      if (command.on && b.fight.stillAt === null) throw new CommandError("Chưa tới lúc nghe kể. Cứ đánh tiếp.");
      person.rest = command.on;
      this.note(b, now, "rest", { on: command.on }, player.id);
    } else if (command.t === "bossSupply") {
      if (now < b.openAt || b.lootUntil !== null) throw new CommandError(b.lootUntil === null ? "Trùm chưa mở, chưa cần tiếp tế." : "Trùm đã gục, không cần tiếp tế nữa.");
      if (person && person.tripAt !== null) throw new CommandError("Chuyến tiếp tế trước còn đang đi.");
      await this.world.change(player, ({ camp, bossEvents }) => {
        const cost = bossTripCost(camp);
        if (!canPay(camp, cost)) throw new CommandError("Trại chưa đủ lương và gỗ cho một chuyến tiếp tế.");
        pay(camp, cost);
        bossEvents.push({ boss: b.id, event: "supply", data: { cost } });
      }, options);
      (b.people[player.id] ??= newcomer()).tripAt = now + this.span(BOSS_RULE.tripTakes);
    } else {
      if (b.lootUntil === null || now >= b.lootUntil) throw new CommandError("Chỉ cướp hàng được khi cua vừa gục.");
      if (!person) throw new CommandError("Chỉ người đã đánh hoặc tiếp tế mới được trèo lên mai cua.");
      if (person.grabs >= BOSS_RULE.grabs) throw new CommandError("Bạn đã cướp đủ phần của mình.");
      const resource = RESOURCES[person.grabs % RESOURCES.length]!;
      person.grabs++;
      try {
        await this.world.change(player, ({ camp, bossEvents }) => {
          const bag = rewardBag(camp, BOSS_RULE.grab, { [resource]: 1 });
          pay(camp, bag, 1);
          bossEvents.push({ boss: b.id, event: "grab", data: { bag, turn: person.grabs } });
        }, options);
      } catch (error) {
        person.grabs--;
        throw error;
      }
    }
    this.publish(now);
  }

  /** Dời quân sang mặt khác. Quanh trùm thì đi vài bước là tới, nên vẫn tính là đang đánh. */
  private async turn(b: Live, player: Player, { id: commandId, face, unitId }: Extract<BossCommand, { t: "bossFace" }>): Promise<void> {
    if (face >= BOSS[b.boss].faces.length) throw new CommandError("Trùm này không có mặt đó.");
    const ids = this.unitsOf(b, player).filter((id) => unitId === undefined || id === unitId);
    if (!ids.length) throw new CommandError("Bạn không có đạo nào ở chỗ trùm.");
    await this.world.change(player, (draft) => {
      for (const id of ids) {
        const unit: UnitChange = this.world.draftUnit(draft, player, id);
        const task = unit.army!.task as BossTask;
        if (task.face === face) continue;
        draft.bossEvents.push({ boss: b.id, event: "face", unit: id, data: { from: task.face, to: face } });
        task.face = face;
        const spot = this.stand(b, face);
        // Còn ở xa thì đổi hướng. Đang ở ngay đó thì bước sang mà không ngừng tay, trừ hai tướng đứng cách xa nhau.
        if (unit.march || b.boss === "song_tuong_bun") unit.march = this.world.sendToBoss(player, unit.army!, [unit.x, unit.y], { task, spot }, draft.now, b.boss === "song_tuong_bun" ? this.span(BOSS_RULE.chase) : undefined);
        else Object.assign(unit, { x: spot[0], y: spot[1] });
      }
    }, { why: "bossFace", detail: { mat: face }, commandId });
  }

  // ---------------------------------------------------------------- Gửi cho người chơi

  private common(b: Live, now: number, fighters: number): Omit<BossView, "me"> {
    const { fight: f } = b;
    const { pace } = this.world;
    const turn = this.span(BOSS_RULE.turn);
    const pair = b.boss === "song_tuong_bun";
    return {
      id: b.id, boss: b.boss, faction: b.faction, trial: b.key.startsWith("thu:"), mini: isRoam(b), openAt: b.openAt, endAt: b.endAt,
      spots: pair ? b.stops : [b.stops[b.at]!], move: b.move, movesAt: b.movesAt,
      // Năm số lẻ để mỗi giây bản đồ thấy được máu vừa mất mà nảy số.
      hp: f.hp.map((n, i) => fraction(n / f.max[i]!, 5)), left: fraction(bossLeft(f), 5), crew: f.crew, fighters, lootUntil: b.lootUntil,
      ...(b.boss === "tuong_canh_nut" && { faces: { hit: facesHit(f, now, pace), need: facesNeeded(f) } }),
      ...(pair && { riseAt: f.downAt.map((at) => (at === null ? null : Math.round(at + this.span(BOSS_RULE.apart)))) }),
      ...(b.boss === "nguoi_giu_day" && {
        tide: {
          phase: tideOf(f), water: fraction(f.water, 2), open: openFace(f, now, pace), heard: fraction(f.heard / BOSS_RULE.listen, 2), waits: stillWaiting(f, now, pace),
          turnsAt: f.swirlAt === null ? 0 : Math.round(f.swirlAt + (Math.floor((now - f.swirlAt) / turn) + 1) * turn), until: f.stillAt === null ? 0 : Math.round(f.stillAt + this.span(BOSS_RULE.wait)),
        },
      }),
    };
  }

  private points(): Record<Faction, number> {
    const total = Object.fromEntries(FACTIONS.map((f) => [f, 0])) as Record<Faction, number>;
    // Lượt gọi thử không tính điểm cho phe.
    for (const [key, best] of this.best) if (!key.startsWith("thu:")) for (const [f, n] of Object.entries(best) as [Faction, number][]) total[f] += n;
    return total;
  }

  private shared(now: number) {
    const fighters = this.squads();
    return {
      list: [...this.live.values()].filter((b) => !b.result).map((b) => ({ b, view: this.common(b, now, new Set(fighters.get(b.id)?.map(([p]) => p.id)).size) })),
      next: this.setting.bat ? nextBosses(now, this.world.openedAt, this.world.pace, this.setting, 6).filter((s) => this.roamOpen(s)).slice(0, 3).map(({ boss, at, mini }) => ({ boss, at, mini })) : [],
      points: this.points(),
      odds: this.setting.ti_le,
    };
  }

  view(player: Player, now = Date.now(), { list, next, points, odds } = this.shared(now)): BossesView {
    const mine = list.filter(({ b }) => this.isOpenTo(b, player)).map(({ b, view }): BossView => {
      const { minutes, trips, tripAt, rest, grabs } = b.people[player.id] ?? newcomer();
      return { ...view, me: { minutes: fraction(minutes, 1), trips, tripAt, rest, grabs, paid: this.paid.has(`${player.id}:${b.key}`) } };
    });
    return { on: this.setting.bat || mine.length > 0, list: mine, next, points, odds };
  }

  private publish(now: number): void {
    const { sessions } = this.world;
    for (const viewer of this.sent.keys()) if (!sessions.has(viewer)) this.sent.delete(viewer);
    if (!sessions.size) return;
    const shared = this.shared(now);
    for (const [viewer, { player }] of sessions) {
      const bosses = this.view(player, now, shared);
      const text = JSON.stringify(bosses);
      if (this.sent.get(viewer) === text) continue;
      this.sent.set(viewer, text);
      viewer.send({ t: "bosses", bosses });
    }
  }
}
