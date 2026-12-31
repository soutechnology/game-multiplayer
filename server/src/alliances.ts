import { randomUUID } from "node:crypto";
import { ExploredMap, cellKey, FOG_CELL, type Cell,
  ALLIANCE, ALLY_LINE, allyLevel, FACTIONS, FACTION_NAME, ALLY_MAX_LEVEL, FLAG, HELP, RESOURCES,
  RANKS, RANK_LEVEL, RANK_NAME, allyPrice, canKick, canPay, canPromote, canRecruit, isOfficer, rankWeek, gameDay, inLand, claimAt, randomColor, noLevels, isWarLand, campRow, earn, liveFlags, marksOf, marchPace, quirk, roughly, maxFlags, pay, bagPoints, createMarch, marchAt, pathLength, type OtherEntity, type Point,
  type AllyBrief, type AllyLevels, type AllyLine, type AllyNews, type AllyPact, type AllyRank, type AllyState, type Bag, type CampState, type Job, type Troop, type Command, type Faction, type FlagView,
  tally, MERIT, earnMerit, oathCap, oathOf,
} from "@game/shared";
import type { Transaction } from "kysely";
import { hasten } from "./campOrders.ts";
import type { Database } from "./db.ts";
import { powerOf } from "./ranks.ts";
import { CommandError } from "./errors.ts";
import { landOwner } from "./sites.ts";
import { PREDICT_MS, logError, type Player, type Session, type Viewer, type World } from "./world.ts";

const HOUR = 3_600_000;
const MAX_REQUESTS = 50;

export type AllyCommand = Extract<Command, { t: `ally${string}` | "flagBuild" | "flagRemove" }>;

interface Member { rank: AllyRank; given: number; helped: number; week: number; weekGiven: number; weekHelped: number }
interface Flag { id: string; ally: string; x: number; y: number; first: boolean; anchor: boolean; readyAt: number; burn: { by: string; until: number } | null }
interface Ruin { x: number; y: number; ally: string; until: number }
interface Aid { id: string; from: string; to: string; bag: Partial<Bag>; points: number; day: number; arriveAt: number; delivered: boolean }

export interface Alliance extends AllyBrief {
  open: boolean;
  intro: string;
  notice: string;
  minMarks: number;
  treasury: Bag;
  levels: AllyLevels;
  study: { line: AllyLine; startAt: number; endAt: number } | null;
  members: Map<string, Member>;
  requests: Set<string>;
  news: AllyNews[];
  /** Khối đồng minh đang ở, và lúc rời khối nếu đã báo. */
  bloc: string | null;
  leaveAt: number | null;
  /** Mã những liên minh đang mời mình. */
  offers: Set<string>;
}

export type Alarm = { by: Player; soldiers: number; troops: Troop[]; x: number; y: number; arriveAt: number } & ({ victim: Player } | { flag: string }
  /** Quân tới trại đang bị vây. to: liên minh được báo, không có thì báo riêng chủ trại. */
  | { camp: Player; to: string | undefined }
  | { outpost: Player });

type NewsBody = AllyNews extends infer N ? N extends AllyNews ? Omit<N, "id" | "at"> : never : never;

/** Những việc đang chạy của người khác mà người này còn giúp được. */
const helpable = (camp: CampState, helper: string, now: number): Job[] =>
  camp.jobs.filter((j) => j.startAt <= now && j.endAt > now && !j.helpers?.includes(helper) && (j.helpers?.length ?? 0) < HELP.perJob);

/**
 * Liên minh, cột cờ, kho chung và viện trợ. Mọi thay đổi chạy lần lượt trong World.inCouncil:
 * kiểm tra trên bộ nhớ, ghi vào cơ sở dữ liệu, rồi mới đổi bộ nhớ.
 */
export class Alliances {
  private readonly all = new Map<string, Alliance>();
  private readonly byPlayer = new Map<string, Alliance>();
  private readonly flags = new Map<string, Flag>();
  private ruins: Ruin[] = [];
  private aid: Aid[] = [];
  /** Cột đang dựng, để biết lúc nào vừa xong. */
  private readonly rising = new Set<Flag>();
  /** Tính sẵn các cột còn giữ được đất, tính lại khi cờ thay đổi. */
  private readonly live = new Map<string, Flag[]>();
  private ticking = false;
  private oathsDue = true;
  /** Số đạo quân đang đứng trong từng thành cờ, World.warStep cập nhật. */
  private garrisons = new Map<string, number>();
  private counted: Map<string, number> | null = null;
  /** Có tiền khai thác chưa chuyển vào kho. */
  income = true;
  private readonly world: World;

  constructor(world: World) {
    this.world = world;
  }

  async load(): Promise<void> {
    const { db } = this.world;
    // Xóa tài khoản cuối cùng thì liên minh còn lại không có ai, chỉ giữ mất tên và đất.
    await db.deleteFrom("alliances").where("id", "not in", db.selectFrom("alliance_members").select("alliance_id")).execute();
    for (const row of await db.selectFrom("alliances").selectAll().execute()) {
      this.all.set(row.id, {
        id: row.id, name: row.name, tag: row.tag, color: row.color, faction: row.faction, open: row.open,
        emblem: row.emblem, intro: row.intro, notice: row.notice, minMarks: row.min_marks,
        treasury: row.treasury, levels: { ...noLevels(), ...row.levels }, study: row.study, members: new Map(), requests: new Set(), news: [],
        bloc: row.bloc, leaveAt: row.bloc_leave_at?.getTime() ?? null, offers: new Set(),
      });
    }
    // Liên minh lập trước đây lưu số thứ tự trong bảng màu cũ (0 đến 15): bốc cho một màu ngẫu nhiên.
    for (const ally of this.all.values()) {
      if (ally.color >= 16) continue;
      ally.color = this.newColor();
      await db.updateTable("alliances").set({ color: ally.color }).where("id", "=", ally.id).execute();
    }
    for (const row of await db.selectFrom("alliance_members").selectAll().orderBy("joined_at").execute()) {
      const ally = this.all.get(row.alliance_id)!;
      ally.members.set(row.player_id, {
        rank: row.rank, given: row.given,
        helped: row.helped, week: row.week, weekGiven: row.week_given, weekHelped: row.week_helped,
      });
      this.byPlayer.set(row.player_id, ally);
    }
    for (const row of await db.selectFrom("alliance_requests").selectAll().execute()) this.all.get(row.alliance_id)!.requests.add(row.player_id);
    for (const row of await db.selectFrom("alliance_offers").selectAll().execute()) this.all.get(row.to_id)!.offers.add(row.from_id);
    for (const row of await db.selectFrom("flags").selectAll().execute()) {
      this.addFlag({ id: row.id, ally: row.alliance_id, x: row.x, y: row.y, first: row.first, anchor: row.anchor, readyAt: row.ready_at.getTime(), burn: row.burn });
    }
    this.ruins = (await db.selectFrom("flag_ruins").selectAll().execute()).map((r) => ({ x: r.x, y: r.y, ally: r.alliance_id, until: r.until.getTime() }));
    this.aid = (await db.selectFrom("aid").selectAll().execute())
      .map((r) => ({ id: r.id, from: r.from_id, to: r.to_id, bag: r.bag, points: r.points, day: r.day, arriveAt: r.arrive_at.getTime(), delivered: r.delivered }));
    for (const ally of this.all.values()) {
      ally.news = (await db.selectFrom("alliance_news").select("body").where("alliance_id", "=", ally.id)
        .orderBy("at", "desc").limit(ALLIANCE.keepLog).execute()).map((r) => r.body);
    }
  }

  private newColor(): number {
    return randomColor([...this.all.values()].map((a) => a.color).filter((c) => c >= 16));
  }

  // ---------------------------------------------------------------- Tra cứu

  byId(id: string): Alliance | undefined { return this.all.get(id); }
  list(): Alliance[] { return [...this.all.values()]; }
  of(playerId: string): Alliance | undefined { return this.byPlayer.get(playerId); }
  flag(id: string): Flag | undefined { return this.flags.get(id); }
  flagAt(x: number, y: number): Flag | undefined { return [...this.flags.values()].find((f) => f.x === x && f.y === y); }
  flagNear(x: number, y: number, within: number): boolean {
    return [...this.flags.values(), ...this.ruins].some((f) => Math.hypot(f.x - x, f.y - y) < within);
  }
  /** Trong vòng này có cờ đang giữ đất của một liên minh thuộc phe đó. */
  factionFlagNear(faction: Faction, x: number, y: number, within: number): boolean {
    return [...this.live].some(([id, flags]) => this.all.get(id)?.faction === faction && flags.some((f) => Math.hypot(f.x - x, f.y - y) <= within));
  }
  burning(): string[] { return [...this.flags.values()].filter((f) => f.burn).map((f) => f.id); }
  private flagsOf(allyId: string): Flag[] { return [...this.flags.values()].filter((f) => f.ally === allyId); }

  liveOf(playerId: string, _now = Date.now()): Flag[] {
    const ally = this.of(playerId);
    return ally ? this.live.get(ally.id) ?? [] : [];
  }
  holdsLand(playerId: string, x: number, y: number): boolean {
    const ally = this.of(playerId);
    // Phần đất chồng nhau chỉ thuộc về bên cắm cờ trước.
    return ally !== undefined && inLand(this.liveOf(playerId), x, y) && this.claim(x, y)?.ally === ally.id;
  }
  private claim(x: number, y: number) {
    return claimAt([...this.live.values()].flat().map((f) => ({ ...f, since: f.readyAt })), x, y);
  }

  /** Số ô mỗi liên minh đang giữ, tính lại khi cờ thay đổi. */
  private tiles(allyId: string): number {
    if (!this.counted) {
      this.counted = new Map();
      const taken = new Set<number>();
      const { radius } = FLAG;
      for (const f of [...this.live.values()].flat().sort((a, b) => a.readyAt - b.readyAt || (a.id < b.id ? -1 : 1))) {
        let mine = 0;
        for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
          const key = (f.y + dy) * 65_536 + f.x + dx;
          if (dx * dx + dy * dy > radius * radius || taken.has(key)) continue;
          taken.add(key);
          mine++;
        }
        this.counted.set(f.ally, (this.counted.get(f.ally) ?? 0) + mine);
      }
    }
    return this.counted.get(allyId) ?? 0;
  }

  /** Thành viên khai thác trên đất mình thì liên minh nào được hưởng. */
  landOfMember(playerId: string, x: number, y: number): string | undefined {
    return this.holdsLand(playerId, x, y) ? this.of(playerId)!.id : undefined;
  }

  /** World.warStep báo số đạo đang đứng trong từng thành. */
  setGarrisons(next: Map<string, number>): void {
    if (next.size === this.garrisons.size && [...next].every(([id, n]) => this.garrisons.get(id) === n)) return;
    this.garrisons = next;
    this.refreshFlags();
  }

  /** Phần nhanh thêm nhờ nghiên cứu, chỉ có khi `at` nằm trong đất liên minh. */
  boost(playerId: string, line: AllyLine, at: { x: number; y: number }): number {
    const ally = this.of(playerId);
    return ally && this.holdsLand(playerId, at.x, at.y) ? ally.levels[line] * ALLY_LINE[line].step : 0;
  }

  canSiege(player: Player, flag: Flag): boolean {
    return this.of(player.id) !== undefined && !flag.first && !this.friendly(this.of(player.id)!.id, flag.ally) && isWarLand(flag.x, flag.y) && !this.world.treaties.bound(player.id, flag.ally);
  }

  /** Quân tới chỗ có cờ thì giữ cờ hay hạ cờ. */
  stanceAt(player: Player, flag: Flag): "guard" | "siege" {
    const ally = this.of(player.id);
    if (ally?.id === flag.ally) return "guard";
    if (!isWarLand(flag.x, flag.y)) throw new CommandError("Cờ này ở vùng an toàn, không ai hạ được.");
    if (!ally) throw new CommandError("Phải vào một liên minh mới đi hạ cờ được.");
    if (this.allied(ally.id, flag.ally)) throw new CommandError("Đây là cờ của đồng minh, không hạ được.");
    if (this.world.treaties.bound(player.id, flag.ally)) throw new CommandError("Bạn đang có hiệp định đầu hàng với liên minh này, chưa hạ cờ của họ được.");
    return "siege";
  }

  // ---------------------------------------------------------------- Đồng minh

  /** Hai liên minh khác nhau đang chung một khối. */
  allied(a: string | undefined, b: string | undefined): boolean {
    if (!a || !b || a === b) return false;
    const bloc = this.all.get(a)?.bloc;
    return Boolean(bloc) && this.all.get(b)?.bloc === bloc;
  }
  /** Cùng một liên minh hoặc hai liên minh đồng minh. */
  friendly(a: string | undefined, b: string | undefined): boolean {
    return (a !== undefined && a === b) || this.allied(a, b);
  }
  friends = (a: string, b: string): boolean => this.friendly(this.of(a)?.id, this.of(b)?.id);
  /** Có liên minh từ hai người hoặc có đồng minh: chỉ khi đó mới có hai bên đang đánh nhau mà thành một phía được. */
  hasTies = (): boolean => [...this.all.values()].some((a) => a.bloc || a.members.size > 1);
  private blocOf(ally: Alliance): Alliance[] { return ally.bloc ? [...this.all.values()].filter((a) => a.bloc === ally.bloc) : [ally]; }

  private async offerPact(player: Player, targetId: string, commandId: string): Promise<void> {
    const ally = this.mine(player, "chu", "pho");
    const target = this.all.get(targetId);
    if (!target || target.id === ally.id) throw new CommandError("Không tìm thấy liên minh này.");
    if (this.allied(ally.id, target.id)) throw new CommandError("Hai liên minh đã là đồng minh.");
    this.requireRoom(ally, target);
    // Bên kia đã mời mình trước thì coi như đồng ý.
    if (ally.offers.has(target.id)) return this.answerPact(player, target.id, true, commandId);
    await this.save(player, commandId, (tx) => tx.insertInto("alliance_offers").values({ from_id: ally.id, to_id: target.id }).onConflict((oc) => oc.doNothing()).execute());
    target.offers.add(ally.id);
    await this.announce(target, `[${ally.tag}] ${ally.name} mời kết đồng minh. Minh chủ hoặc Phó minh chủ trả lời ở mục Đồng minh.`);
    this.tell(ally);
  }

  /** Không gộp hai khối, để không liên minh nào thành đồng minh của cả một khối họ chưa từng gật. */
  private requireRoom(a: Alliance, b: Alliance): void {
    if (a.bloc && b.bloc) throw new CommandError("Liên minh kia đang ở khối đồng minh khác. Một bên phải rời khối trước.");
    if (this.blocOf(a).length + this.blocOf(b).length > ALLIANCE.pact.max + 1) throw new CommandError(`Mỗi liên minh chỉ có tối đa ${ALLIANCE.pact.max} đồng minh.`);
  }

  private async answerPact(player: Player, fromId: string, accept: boolean, commandId: string): Promise<void> {
    const ally = this.mine(player, "chu", "pho");
    const from = this.all.get(fromId);
    if (!from || !ally.offers.has(fromId)) throw new CommandError("Lời mời này không còn nữa.");
    if (accept) this.requireRoom(from, ally);
    const bloc = from.bloc ?? ally.bloc ?? randomUUID();
    await this.save(player, commandId, async (tx) => {
      await tx.deleteFrom("alliance_offers").where((eb) => eb.or([
        eb.and([eb("from_id", "=", from.id), eb("to_id", "=", ally.id)]), eb.and([eb("from_id", "=", ally.id), eb("to_id", "=", from.id)]),
      ])).execute();
      if (accept) await tx.updateTable("alliances").set({ bloc }).where("id", "in", [from.id, ally.id]).execute();
    });
    ally.offers.delete(from.id);
    from.offers.delete(ally.id);
    if (accept) {
      from.bloc = ally.bloc = bloc;
      for (const a of this.blocOf(ally)) await this.announce(a, `[${from.tag}] và [${ally.tag}] đã kết đồng minh. Người trong khối không đánh nhau được, trận đang dở dừng ngay, và qua được ải của nhau.`);
      this.world.passes.publish();
    } else await this.announce(from, `[${ally.tag}] ${ally.name} đã từ chối lời mời đồng minh.`);
    this.tell(ally);
    this.tell(from);
  }

  private async leavePact(player: Player, commandId: string): Promise<void> {
    const ally = this.mine(player, "chu", "pho");
    if (!ally.bloc) throw new CommandError("Liên minh bạn chưa có đồng minh.");
    if (ally.leaveAt !== null) throw new CommandError("Đã báo rời khối rồi.");
    const leaveAt = Math.round(Date.now() + (ALLIANCE.pact.noticeHours * HOUR) / this.world.pace);
    await this.save(player, commandId, (tx) => tx.updateTable("alliances").set({ bloc_leave_at: new Date(leaveAt) }).where("id", "=", ally.id).execute());
    ally.leaveAt = leaveAt;
    for (const a of this.blocOf(ally)) await this.announce(a, `[${ally.tag}] báo rời khối đồng minh. ${ALLIANCE.pact.noticeHours} giờ nữa mới hết hiệu lực.`);
  }

  /** Tách một liên minh khỏi khối. Khối còn một mình thì tan. */
  private async split(ally: Alliance): Promise<void> {
    const rest = this.blocOf(ally).filter((a) => a !== ally);
    const gone = rest.length === 1 ? [ally, ...rest] : [ally];
    await this.world.db.updateTable("alliances").set({ bloc: null, bloc_leave_at: null }).where("id", "in", gone.map((a) => a.id)).execute();
    for (const a of gone) a.bloc = a.leaveAt = null;
    for (const a of rest) await this.announce(a, `[${ally.tag}] không còn là đồng minh.`);
    this.tell(ally);
    this.world.passes.publish();
  }

  // ---------------------------------------------------------------- Lệnh

  run(playerId: string, command: AllyCommand): Promise<void> {
    return this.world.councilCommand(playerId, command.id, (player) => {
      const { id } = command;
      switch (command.t) {
        case "allyCreate": return this.create(player, command);
        case "allyJoin": return this.join(player, command.ally, id);
        case "allyStarter": return this.starter(player, id);
        case "allyAnswer": return this.answer(player, command.player, command.accept, id);
        case "allyLeave": return this.leave(player, id);
        case "allyKick": return this.kick(player, command.player, id);
        case "allyRank": return this.setRank(player, command.player, command.rank, id);
        case "allyOpen": return this.setOpen(player, command.open, id);
        case "allyProfile": return this.setProfile(player, command, id);
        case "allyGive": return this.give(player, command.bag, id);
        case "allyAid": return this.sendAid(player, command.player, command.bag, id);
        case "allyHelp": return this.help(player, id);
        case "allyPactOffer": return this.offerPact(player, command.ally, id);
        case "allyPactAnswer": return this.answerPact(player, command.ally, command.accept, id);
        case "allyPactLeave": return this.leavePact(player, id);
        case "allyStudy": return this.study(player, command.line, id);
        case "flagBuild": return this.build(player, command.x, command.y, id);
        case "flagRemove": return this.dismantle(player, command.flag, id);
      }
    });
  }

  private mine(player: Player, ...ranks: AllyRank[]): Alliance {
    const ally = this.of(player.id);
    if (!ally) throw new CommandError("Bạn chưa vào liên minh nào.");
    if (ranks.length && !ranks.includes(ally.members.get(player.id)!.rank)) {
      throw new CommandError(ranks.includes("r3") ? "Phải từ bậc Trưởng lão mới làm được việc này."
        : ranks.includes("pho") ? "Chỉ Minh chủ và Phó minh chủ mới làm được việc này." : "Chỉ Minh chủ mới làm được việc này.");
    }
    return ally;
  }

  /** Ghi một lệnh không đụng tới trại của ai. */
  private save(player: Player, commandId: string, write: (tx: Transaction<Database>) => Promise<unknown>): Promise<void> {
    return this.world.db.transaction().execute(async (tx) => {
      await tx.insertInto("commands").values({ player_id: player.id, id: commandId }).execute();
      await write(tx);
    });
  }

  /** Liên minh làm quen của phe: còn chỗ thì vào, chưa có hoặc đã đầy hết thì người đầu tiên đứng ra lập cái kế tiếp, không cần Bậc Trại hay tài nguyên. */
  private starter(player: Player, commandId: string): Promise<void> {
    const at = FACTIONS.indexOf(player.faction);
    for (let i = 0; i < 26; i++) {
      const suffix = i ? String.fromCharCode(65 + i) : "";
      const tag = `LQ${at + 1}${suffix}`;
      const ally = [...this.all.values()].find((a) => a.faction === player.faction && a.tag === tag);
      if (!ally) return this.create(player, { t: "allyCreate", id: commandId, name: `Làm Quen ${FACTION_NAME[player.faction]}${i ? ` ${i + 1}` : ""}`, tag }, true);
      if (ally.members.size < ALLIANCE.maxMembers && marksOf(player.state) >= ally.minMarks) return this.join(player, ally.id, commandId);
    }
    throw new CommandError("Các liên minh làm quen đều đã đầy. Hãy vào một liên minh khác.");
  }

  private async create(player: Player, { id: commandId, name, tag, emblem = 0 }: Extract<AllyCommand, { t: "allyCreate" }>, free = false): Promise<void> {
    if (this.of(player.id)) throw new CommandError("Bạn đang ở trong một liên minh rồi.");
    // Người chơi giữ mất ký hiệu này thì người mới của một phe không còn liên minh làm quen.
    if (!free && (/^lq[1-5][a-z]?$/i.test(tag) || name.normalize("NFC").toLowerCase().startsWith("làm quen"))) {
      throw new CommandError("Tên và ký hiệu này dành riêng cho liên minh làm quen.");
    }
    const { marks, cost } = ALLIANCE.create;
    const ally: Alliance = {
      id: randomUUID(), name, tag: tag.toUpperCase(), color: this.newColor(), faction: player.faction, open: true, emblem, intro: "", notice: "", minMarks: 0,
      treasury: { luong: 0, go: 0, da: 0, quang: 0 }, levels: noLevels(),
      study: null, members: new Map([[player.id, newMember("chu")]]), requests: new Set(), news: [], bloc: null, leaveAt: null, offers: new Set(),
    };
    try {
      await this.world.holding([player], () => this.world.changeMany([player], ([draft]) => {
        if (!free) {
          if (marksOf(draft!.camp) < marks) throw new CommandError(`Cần Bậc Trại ${marks} để lập liên minh.`);
          if (!canPay(draft!.camp, cost)) throw new CommandError("Chưa đủ tài nguyên để lập liên minh.");
          pay(draft!.camp, cost);
        }
        draft!.camp.stats.friends++;
        oathOf(draft!.camp).cap = oathCap(1);
      }, {
        why: "allyCreate", detail: { ten: name }, commandId, write: async (tx) => {
          const { treasury, levels, faction, open } = ally;
          await tx.insertInto("alliances").values({ id: ally.id, name, tag: ally.tag, color: ally.color, faction, open, emblem, treasury: JSON.stringify(treasury), levels: JSON.stringify(levels), study: null }).execute();
          await tx.insertInto("alliance_members").values(memberRow(ally.id, player.id, ally.members.get(player.id)!)).execute();
          await tx.deleteFrom("alliance_requests").where("player_id", "=", player.id).execute();
        },
      }));
    } catch (error) {
      const { constraint } = error as { constraint?: string };
      if (constraint === "alliances_name_key") throw new CommandError("Tên liên minh này đã có người dùng.");
      if (constraint === "alliances_tag_key") throw new CommandError("Ký hiệu này đã có liên minh khác dùng.");
      throw error;
    }
    this.all.set(ally.id, ally);
    this.enter(ally, player);
    this.tell(ally);
  }

  private async join(player: Player, allyId: string, commandId: string): Promise<void> {
    if (this.of(player.id)) throw new CommandError("Bạn đang ở trong một liên minh rồi.");
    const ally = this.all.get(allyId);
    if (!ally) throw new CommandError("Liên minh này không còn nữa.");
    if (marksOf(player.state) < ally.minMarks) throw new CommandError(`Liên minh này chỉ nhận người từ Bậc Trại ${ally.minMarks}.`);
    if (ally.open) return this.admit(ally, player, player, commandId);
    if (ally.requests.size >= MAX_REQUESTS) throw new CommandError("Liên minh này đang có quá nhiều người chờ duyệt.");
    if (!ally.requests.has(player.id)) {
      await this.save(player, commandId, (tx) => tx.insertInto("alliance_requests").values({ alliance_id: allyId, player_id: player.id }).execute());
      ally.requests.add(player.id);
      this.tell(ally);
    }
  }

  private async admit(ally: Alliance, player: Player, actor: Player, commandId: string): Promise<void> {
    if (ally.members.size >= ALLIANCE.maxMembers) throw new CommandError(`Liên minh đã đủ ${ALLIANCE.maxMembers} người.`);
    const member = newMember("thanh_vien");
    const news = make({ kind: "text", text: `${player.name} vừa vào liên minh.` });
    await this.save(actor, commandId, async (tx) => {
      await tx.insertInto("alliance_members").values(memberRow(ally.id, player.id, member)).execute();
      await tx.deleteFrom("alliance_requests").where("player_id", "=", player.id).execute();
      await writeNews(tx, ally.id, news);
    });
    ally.members.set(player.id, member);
    this.enter(ally, player);
    this.publish(ally, news);
    await this.world.holding([player], () => this.world.changeMany([player], ([draft]) => {
      draft!.camp.stats.friends++;
      oathOf(draft!.camp).cap = oathCap(allyLevel(ally.levels));
    }, { why: "allyJoin" }));
  }

  private enter(ally: Alliance, player: Player): void {
    this.byPlayer.set(player.id, ally);
    for (const other of this.all.values()) {
      if (other.requests.delete(player.id)) this.tell(other);
    }
    player.version++;
    this.world.chat.allyChanged(player.id);
    this.refreshFlags();
  }

  private async answer(player: Player, applicantId: string, accept: boolean, commandId: string): Promise<void> {
    const ally = this.mine(player, "chu", "pho", "r3");
    const applicant = this.world.players.get(applicantId);
    if (!applicant || !ally.requests.has(applicantId)) throw new CommandError("Người này không còn chờ duyệt.");
    if (accept) return this.admit(ally, applicant, player, commandId);
    await this.save(player, commandId, (tx) => tx.deleteFrom("alliance_requests").where("alliance_id", "=", ally.id).where("player_id", "=", applicantId).execute());
    ally.requests.delete(applicantId);
    this.tell(ally);
  }

  private async leave(player: Player, commandId: string): Promise<void> {
    const ally = this.mine(player);
    if (ally.members.size === 1) return this.disband(player, ally, commandId);
    if (ally.members.get(player.id)!.rank === "chu") throw new CommandError("Hãy giao quyền minh chủ cho người khác trước khi rời đi.");
    await this.drop(ally, player, player, `${player.name} đã rời liên minh.`, commandId);
  }

  private async kick(player: Player, targetId: string, commandId: string): Promise<void> {
    const ally = this.mine(player, "chu", "pho");
    const target = ally.members.get(targetId);
    if (!target || targetId === player.id) throw new CommandError("Người này không ở trong liên minh.");
    if (!canKick(ally.members.get(player.id)!.rank, target.rank)) throw new CommandError("Bạn không mời được người này ra.");
    const gone = this.world.players.get(targetId)!;
    await this.drop(ally, gone, player, `${player.name} đã mời ${gone.name} ra khỏi liên minh.`, commandId);
  }

  private async drop(ally: Alliance, gone: Player, actor: Player, text: string, commandId: string): Promise<void> {
    const news = make({ kind: "text", text });
    await this.save(actor, commandId, async (tx) => {
      await tx.deleteFrom("alliance_members").where("player_id", "=", gone.id).execute();
      await writeNews(tx, ally.id, news);
    });
    ally.members.delete(gone.id);
    this.exit(gone);
    this.publish(ally, news);
    await this.syncOaths([gone.id]);
  }

  private exit(player: Player): void {
    this.byPlayer.delete(player.id);
    player.version++;
    this.world.sendTo(player.id, { t: "alliance", state: null });
    this.world.chat.allyChanged(player.id);
    this.refreshFlags();
  }

  private async disband(player: Player, ally: Alliance, commandId: string): Promise<void> {
    await this.world.sieges.allyGone(ally);
    if (ally.bloc) await this.split(ally);
    await this.save(player, commandId, (tx) => tx.deleteFrom("alliances").where("id", "=", ally.id).execute());
    this.all.delete(ally.id);
    for (const other of this.all.values()) if (other.offers.delete(ally.id)) this.tellSoon(other);
    this.world.treaties.allyGone(ally);
    for (const flag of this.flagsOf(ally.id)) this.removeFlag(flag);
    for (const flag of this.flags.values()) if (flag.burn?.by === ally.id) flag.burn = null;
    this.ruins = this.ruins.filter((r) => r.ally !== ally.id);
    this.live.delete(ally.id);
    this.exit(player);
    await this.syncOaths([...ally.members.keys()]);
  }

  private async setRank(player: Player, targetId: string, rank: AllyRank, commandId: string): Promise<void> {
    const ally = this.mine(player, "chu", "pho");
    const target = ally.members.get(targetId);
    if (!target || targetId === player.id) throw new CommandError("Hãy chọn một thành viên khác.");
    const mine = ally.members.get(player.id)!;
    if (!canPromote(mine.rank, target.rank, rank)) throw new CommandError("Bạn không đổi được bậc của người này.");
    if (target.rank === rank) return this.save(player, commandId, async () => {});
    const name = this.world.players.get(targetId)!.name;
    const news = make({
      kind: "text",
      text: rank === "chu" ? `${name} là Minh chủ mới.`
        : `${name} ${RANK_LEVEL[rank] > RANK_LEVEL[target.rank] ? "được phong" : "chuyển xuống"} ${RANK_NAME[rank]}.`,
    });
    const set = (tx: Transaction<Database>, id: string, value: AllyRank) => tx.updateTable("alliance_members").set({ rank: value }).where("player_id", "=", id).execute();
    await this.save(player, commandId, async (tx) => {
      if (rank === "chu") await set(tx, player.id, "pho");
      await set(tx, targetId, rank);
      await writeNews(tx, ally.id, news);
    });
    target.rank = rank;
    if (rank === "chu") mine.rank = "pho";
    this.publish(ally, news);
  }

  private async setProfile(player: Player, command: Extract<AllyCommand, { t: "allyProfile" }>, commandId: string): Promise<void> {
    const ally = this.mine(player, "chu", "pho");
    const { emblem = ally.emblem, intro = ally.intro, notice = ally.notice, minMarks = ally.minMarks } = command;
    const news = notice && notice !== ally.notice ? make({ kind: "text", text: `${player.name} vừa đổi thông báo liên minh.` }) : null;
    await this.save(player, commandId, async (tx) => {
      await tx.updateTable("alliances").set({ emblem, intro, notice, min_marks: minMarks }).where("id", "=", ally.id).execute();
      if (news) await writeNews(tx, ally.id, news);
    });
    const redraw = emblem !== ally.emblem;
    Object.assign(ally, { emblem, intro, notice, minMarks });
    if (redraw) this.refreshFlags();
    if (news) this.publish(ally, news);
    else this.tell(ally);
  }

  private async setOpen(player: Player, open: boolean, commandId: string): Promise<void> {
    const ally = this.mine(player, "chu", "pho");
    await this.save(player, commandId, (tx) => tx.updateTable("alliances").set({ open }).where("id", "=", ally.id).execute());
    ally.open = open;
    this.tell(ally);
  }

  // ---------------------------------------------------------------- Kho chung và viện trợ

  private async give(player: Player, bag: Partial<Bag>, commandId: string): Promise<void> {
    const ally = this.mine(player);
    const points = bagPoints(bag);
    const before = ally.members.get(player.id)!;
    const week = this.week();
    const member: Member = { ...before, given: before.given + points, week, weekGiven: (before.week === week ? before.weekGiven : 0) + points, weekHelped: before.week === week ? before.weekHelped : 0 };
    const treasury = plus(ally.treasury, bag);
    await this.world.holding([player], () => this.world.changeMany([player], ([draft]) => {
      const { camp } = draft!;
      if (!canPay(camp, bag)) throw new CommandError("Trại không đủ tài nguyên để góp.");
      pay(camp, bag);
      earnMerit(camp, (points / campRow(camp).trip) * MERIT.trip, gameDay(draft!.now));
    }, {
      why: "allyGive", detail: { lien_minh: ally.name }, commandId, write: async (tx) => {
        await tx.updateTable("alliances").set({ treasury: JSON.stringify(treasury) }).where("id", "=", ally.id).execute();
        await tx.updateTable("alliance_members").set({ given: member.given, week, week_given: member.weekGiven, week_helped: member.weekHelped }).where("player_id", "=", player.id).execute();
      },
    }));
    ally.treasury = treasury;
    ally.members.set(player.id, member);
    this.tell(ally);
  }

  /** Tuần cống hiến, đổi cùng lúc với tuần đua của bảng xếp hạng. */
  private week(): number { return rankWeek(Date.now(), this.world.pace); }

  private power(ally: Alliance): number {
    return [...ally.members.keys()].map((id) => powerOf(this.world.players.get(id)!)).sort((a, b) => b - a)
      .slice(0, RANKS.allyTop).reduce((n, p) => n + p, 0);
  }

  /** Đoàn vận tiêu đang đi, để vẽ lên bản đồ. Người gửi và người nhận (friends) thấy cả lúc nó đi qua chỗ còn mây. */
  onRoad(now: number): { id: string; x: number; y: number; friends: string[]; entity: () => OtherEntity }[] {
    const speed = ALLIANCE.aidSpeed * marchPace(this.world.pace);
    return this.aid.flatMap((a) => {
      const from = this.world.players.get(a.from);
      const to = this.world.players.get(a.to);
      if (a.delivered || a.arriveAt <= now || !from || !to) return [];
      const path: Point[] = [[from.camp.x + 0.5, from.camp.y + 0.5], [to.camp.x + 0.5, to.camp.y + 0.5]];
      // Chỉ lưu giờ tới, nên giờ lên đường tính ngược từ quãng đường.
      const march = createMarch(path, speed, a.arriveAt - (pathLength(path) / speed) * 1_000);
      const { x, y, vx, vy, segmentEndsAt } = marchAt(march, now);
      const id = `aid:${a.id}`;
      return [{ id, x, y, friends: [a.from, a.to], entity: (): OtherEntity => ({ id, kind: "cart", name: from.name, faction: from.faction, tag: null, x, y, vx, vy, at: now, until: Math.min(segmentEndsAt, now + PREDICT_MS), cart: { to: to.name } }) }];
    });
  }

  private async sendAid(player: Player, targetId: string, bag: Partial<Bag>, commandId: string): Promise<void> {
    const ally = this.mine(player);
    const target = this.world.players.get(targetId);
    if (!target || targetId === player.id || !ally.members.has(targetId)) throw new CommandError("Chỉ gửi được cho người trong liên minh.");
    const { bat, fee, marks } = this.world.settings.get("vien_tro");
    if (!bat) throw new CommandError("Máy chủ này đang tắt viện trợ.");
    if (marksOf(player.state) < marks) throw new CommandError(`Cần Bậc Trại ${marks} để gửi viện trợ.`);
    const now = Date.now();
    const arriving = Object.fromEntries(Object.entries(bag).map(([r, n]) => [r, Math.floor(n * (1 - fee))])) as Partial<Bag>;
    const points = bagPoints(arriving);
    const today = gameDay(now);
    const distance = Math.hypot(target.camp.x - player.camp.x, target.camp.y - player.camp.y);
    const aid: Aid = { id: randomUUID(), from: player.id, to: targetId, bag: arriving, points, day: today, arriveAt: now + Math.ceil((distance / (ALLIANCE.aidSpeed * marchPace(this.world.pace))) * 1_000), delivered: false };
    await this.world.holding([player], () => this.world.changeMany([player], ([draft]) => {
      if (!canPay(draft!.camp, bag)) throw new CommandError("Trại không đủ tài nguyên để gửi.");
      pay(draft!.camp, bag);
    }, {
      why: "allyAid", other: targetId, detail: { toi_noi_con: arriving }, commandId, write: async (tx) => {
        await tx.insertInto("aid").values({ id: aid.id, from_id: aid.from, to_id: aid.to, bag: JSON.stringify(aid.bag), points, day: today, arrive_at: new Date(aid.arriveAt) }).execute();
      },
    }));
    this.aid.push(aid);
    this.tell(ally);
  }

  /** Hàng tới nơi vẫn được nhận dù người nhận vừa rời liên minh, vì người gửi đã trả rồi. */
  private async deliver(aid: Aid): Promise<void> {
    const player = this.world.players.get(aid.to)!;
    const from = this.world.players.get(aid.from)?.name ?? "Đồng minh";
    await this.world.holding([player], () => this.world.changeMany([player], ([draft]) => {
      pay(draft!.camp, aid.bag, 1);
      draft!.reports.push({ id: randomUUID(), at: draft!.now, ...player.camp, kind: "note", text: `Tài nguyên của ${from} đã tới trại.` });
    }, { why: "nhan_vien_tro", other: aid.from, write: async (tx) => { await tx.updateTable("aid").set({ delivered: true }).where("id", "=", aid.id).execute(); } }));
    aid.delivered = true;
    this.tellPlayer(aid.to);
  }

  /** Giúp mọi việc đang chạy của đồng minh, mỗi việc nhanh thêm một chút. */
  private async help(player: Player, commandId: string): Promise<void> {
    const ally = this.mine(player);
    const now = Date.now();
    const friends = [...ally.members.keys()].filter((id) => id !== player.id).map((id) => this.world.players.get(id)!)
      .filter((p) => helpable(p.state, player.id, now).length);
    // Nút còn sáng vì máy người chơi cầm số cũ: báo lại số đúng kèm lời từ chối.
    if (!friends.length) {
      this.tellPlayer(player.id);
      throw new CommandError("Đồng minh chưa có việc nào cần giúp.");
    }
    const all = [player, ...friends];
    const week = this.week();
    const before = ally.members.get(player.id)!;
    let member = before;
    await this.world.holding(all, () => this.world.changeMany(all, ([mine, ...theirs]) => {
      const { camp } = mine!;
      let helped = 0;
      for (const draft of theirs) {
        for (const job of helpable(draft.camp, player.id, draft.now)) {
          hasten(draft.camp, job, Math.max((job.endAt - job.startAt) * HELP.share, (HELP.leastSeconds * 1_000) / this.world.pace), draft.now);
          job.helpers = [...(job.helpers ?? []), player.id];
          earn(camp, "giup_dong_minh", this.world.pace);
          helped++;
        }
      }
      if (!helped) throw new CommandError("Đồng minh chưa có việc nào cần giúp.");
      earnMerit(camp, helped * MERIT.help, gameDay(mine!.now));
      camp.stats.friends += helped;
      tally(camp, "friends", helped);
      const same = before.week === week;
      member = { ...before, helped: before.helped + helped, week, weekGiven: same ? before.weekGiven : 0, weekHelped: (same ? before.weekHelped : 0) + helped };
    }, {
      why: "allyHelp", commandId, write: async (tx) => {
        await tx.updateTable("alliance_members").set({ helped: member.helped, week, week_given: member.weekGiven, week_helped: member.weekHelped }).where("player_id", "=", player.id).execute();
      },
    }));
    ally.members.set(player.id, member);
    this.tell(ally);
  }

  // ---------------------------------------------------------------- Nghiên cứu

  private async study(player: Player, line: AllyLine, commandId: string): Promise<void> {
    const ally = this.mine(player, "chu");
    if (ally.study) throw new CommandError("Liên minh đang nghiên cứu một thứ khác rồi.");
    const level = ally.levels[line] + 1;
    if (level > ALLY_MAX_LEVEL) throw new CommandError("Nhánh này đã lên hết cấp.");
    const { cost, seconds } = allyPrice(level);
    const treasury = this.spend(ally, cost);
    const now = Date.now();
    const study = { line, startAt: now, endAt: now + Math.ceil((seconds * 1_000) / this.world.pace) };
    await this.save(player, commandId, (tx) => tx.updateTable("alliances").set({ treasury: JSON.stringify(treasury), study: JSON.stringify(study) }).where("id", "=", ally.id).execute());
    Object.assign(ally, { treasury, study });
    this.tell(ally);
  }

  private spend(ally: Alliance, cost: Partial<Bag>): Bag {
    if (RESOURCES.some((r) => ally.treasury[r] < (cost[r] ?? 0))) throw new CommandError("Kho liên minh chưa đủ. Hãy nhờ mọi người góp thêm.");
    return plus(ally.treasury, cost, -1);
  }

  private async finishStudy(ally: Alliance): Promise<void> {
    const { line } = ally.study!;
    const levels = { ...ally.levels, [line]: ally.levels[line] + 1 };
    const news = make({ kind: "text", text: `Nghiên cứu ${ALLY_LINE[line].name} đã lên cấp ${levels[line]}.` });
    await this.world.db.transaction().execute(async (tx) => {
      await tx.updateTable("alliances").set({ levels: JSON.stringify(levels), study: null }).where("id", "=", ally.id).execute();
      await writeNews(tx, ally.id, news);
    });
    Object.assign(ally, { levels, study: null });
    this.publish(ally, news);
    this.refreshFlags();
    if (line === "cap") await this.syncOaths([...ally.members.keys()]);
  }

  /** Ghi vào trại trần kỹ năng liên minh đang có hiệu lực. Chỉ đụng tới những trại đang lệch. */
  private async syncOaths(ids: Iterable<string>): Promise<void> {
    for (const id of ids) {
      const player = this.world.players.get(id);
      if (!player) continue;
      const ally = this.of(id);
      const cap = ally ? oathCap(allyLevel(ally.levels)) : 0;
      if ((player.state.oath?.cap ?? 0) === cap) continue;
      await this.world.holding([player], () => this.world.changeMany([player], ([draft]) => { oathOf(draft!.camp).cap = cap; }, { why: "tran_lien_minh" }));
    }
  }

  // ---------------------------------------------------------------- Cột cờ

  private async build(player: Player, x: number, y: number, commandId: string): Promise<void> {
    const ally = this.mine(player, "chu", "pho");
    const now = Date.now();
    const own = this.flagsOf(ally.id);
    const ruin = this.ruins.find((r) => r.x === x && r.y === y && r.ally === ally.id && r.until > now);
    const { terrain, sites } = this.world;
    if (own.length >= maxFlags(ally.levels)) throw new CommandError(`Liên minh chỉ cắm được ${maxFlags(ally.levels)} cột cờ. Nâng Cấp liên minh hoặc Nối cờ để cắm thêm, hoặc tháo một cột cũ.`);
    if (!player.explored.hasTile(x, y)) throw new CommandError("Chỗ này còn mây che.");
    const owner = landOwner(x, y);
    if (owner && owner !== ally.faction) throw new CommandError("Đây là vùng nhà của phe khác.");
    if (!owner) this.world.requireOpen(x, y, now, player);
    this.world.passes.requireClear(x, y);
    if (own.length === 0 && !owner) throw new CommandError("Cột cờ đầu tiên phải cắm ở vùng an toàn của phe mình.");
    // Cờ cắm gọn trên đất liền, hoặc gọn trên mặt nước thuyền tới được. Cờ trên nước thì chỉ thuyền giữ và hạ được.
    const afloat = terrain.onSea(x, y) && !terrain.passable(x, y);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (afloat ? !terrain.onSea(x + dx, y + dy) || terrain.passable(x + dx, y + dy) : !terrain.onMainland(x + dx, y + dy)) {
        throw new CommandError(afloat ? "Cờ trên biển phải cắm nơi nước thoáng, không sát bờ hay gầm cầu." : "Chỗ này vướng nước hoặc núi.");
      }
    }
    if (sites.near(x, y, 3.5).length) throw new CommandError("Chỗ này sát bãi tài nguyên hoặc bầy thú quá.");
    if ([...this.world.players.values()].some((p) => Math.hypot(p.camp.x - x, p.camp.y - y) < FLAG.campGap)) throw new CommandError("Chỗ này sát trại người chơi quá.");
    const others = [...[...this.flags.values()].filter((f) => f.ally !== ally.id), ...this.ruins.filter((r) => r.ally !== ally.id && r.until > now)];
    // Nền cờ vừa chiếm nằm xen giữa cờ của bên thua, nên được dựng sát họ.
    if (!ruin && others.some((f) => Math.hypot(f.x - x, f.y - y) < FLAG.foreignGap)) throw new CommandError("Chỗ này lấn vào đất của liên minh khác.");
    if (own.some((f) => Math.hypot(f.x - x, f.y - y) < FLAG.ownGap)) throw new CommandError(`Hai cột cờ phải cách nhau ít nhất ${FLAG.ownGap} ô.`);
    if (own.length && !ruin && !(this.live.get(ally.id) ?? []).some((f) => Math.hypot(f.x - x, f.y - y) <= FLAG.link)) {
      throw new CommandError(`Cột mới phải cách một cột đang giữ đất không quá ${FLAG.link} ô, để đất nối liền nhau.`);
    }
    const treasury = this.spend(ally, plus({ luong: 0, go: 0, da: 0, quang: 0 }, FLAG.cost, own.length));
    const first = own.length === 0;
    // Nền cờ vừa chiếm được là một gốc mới, nên giữ được dù chưa nối với đất cũ.
    const flag: Flag = { id: randomUUID(), ally: ally.id, x, y, first, anchor: first || ruin !== undefined, readyAt: now + (FLAG.buildSeconds * 1_000) / this.world.pace, burn: null };
    await this.save(player, commandId, async (tx) => {
      await tx.updateTable("alliances").set({ treasury: JSON.stringify(treasury) }).where("id", "=", ally.id).execute();
      await tx.insertInto("flags").values({ id: flag.id, alliance_id: ally.id, x, y, first, anchor: flag.anchor, ready_at: new Date(flag.readyAt), burn: null }).execute();
      if (ruin) await tx.deleteFrom("flag_ruins").where("x", "=", x).where("y", "=", y).execute();
    });
    ally.treasury = treasury;
    this.ruins = this.ruins.filter((r) => r !== ruin);
    this.addFlag(flag);
    this.tell(ally);
    this.refreshFlags();
  }

  /** Tháo một cột của mình để dùng suất cờ ở chỗ khác, nhất là cột đã đứt khỏi gốc. */
  private async dismantle(player: Player, flagId: string, commandId: string): Promise<void> {
    const ally = this.mine(player, "chu", "pho");
    const flag = this.flags.get(flagId);
    if (!flag || flag.ally !== ally.id) throw new CommandError("Cột cờ này không phải của liên minh bạn.");
    if (flag.first && this.flagsOf(ally.id).length > 1) throw new CommandError("Phải tháo hết các cột khác rồi mới tháo được cột cờ gốc.");
    if (flag.burn) throw new CommandError("Cột cờ đang cháy, chưa tháo được.");
    await this.save(player, commandId, (tx) => tx.deleteFrom("flags").where("id", "=", flag.id).execute());
    this.removeFlag(flag);
    this.tell(ally);
    this.refreshFlags();
  }

  /** Chuyển tiền khai thác đã ghi vào kho. Xóa dòng và cộng kho trong cùng một giao dịch. */
  private async collect(): Promise<void> {
    const touched = new Map<Alliance, Bag>();
    await this.world.db.transaction().execute(async (tx) => {
      for (const { alliance_id, bag } of await tx.deleteFrom("alliance_income").returning(["alliance_id", "bag"]).execute()) {
        const ally = this.all.get(alliance_id);
        if (ally) touched.set(ally, plus(touched.get(ally) ?? ally.treasury, bag));
      }
      for (const [ally, treasury] of touched) await tx.updateTable("alliances").set({ treasury: JSON.stringify(treasury) }).where("id", "=", ally.id).execute();
    });
    for (const [ally, treasury] of touched) {
      ally.treasury = treasury;
      this.tellSoon(ally);
    }
  }

  private addFlag(flag: Flag): void {
    this.flags.set(flag.id, flag);
    if (flag.readyAt > Date.now()) this.rising.add(flag);
    this.relink(flag.ally);
  }

  private removeFlag(flag: Flag): void {
    this.flags.delete(flag.id);
    this.rising.delete(flag);
    this.relink(flag.ally);
  }

  private relink(allyId: string): void {
    this.live.set(allyId, liveFlags(this.flagsOf(allyId), Date.now()));
    this.counted = null;
  }

  // Bốn hàm dưới được World.warStep gọi, đang ở sẵn trong inCouncil.

  async setFire(flag: Flag, by: Player): Promise<void> {
    const burn = { by: this.of(by.id)!.id, until: Date.now() + (FLAG.burnSeconds * 1_000) / this.world.pace };
    const ally = this.all.get(flag.ally)!;
    const news = make({ kind: "burning", attacker: this.titled(by), x: flag.x, y: flag.y, until: burn.until });
    await this.burnRow(flag, burn, ally, news);
  }

  async putOut(flag: Flag): Promise<void> {
    if (flag.burn) await this.burnRow(flag, null, this.all.get(flag.ally)!, make({ kind: "saved", x: flag.x, y: flag.y }));
  }

  private async burnRow(flag: Flag, burn: Flag["burn"], ally: Alliance, news: AllyNews): Promise<void> {
    await this.world.db.transaction().execute(async (tx) => {
      await tx.updateTable("flags").set({ burn: burn && JSON.stringify(burn) }).where("id", "=", flag.id).execute();
      await writeNews(tx, ally.id, news);
    });
    flag.burn = burn;
    this.publish(ally, news);
    this.refreshFlags();
  }

  /** Cờ cháy hết: mất đất, bên hạ cờ được giữ chỗ để dựng cờ của mình. */
  async raze(flag: Flag): Promise<void> {
    const loser = this.all.get(flag.ally)!;
    const winner = this.all.get(flag.burn!.by);
    const { x, y } = flag;
    const until = Date.now() + (FLAG.ruinHours * HOUR) / this.world.pace;
    const lost = make({ kind: "lost", other: winner?.name ?? "Kẻ lạ", x, y });
    const taken = make({ kind: "taken", other: loser.name, x, y });
    await this.world.db.transaction().execute(async (tx) => {
      await tx.deleteFrom("flags").where("id", "=", flag.id).execute();
      await writeNews(tx, loser.id, lost);
      if (!winner) return;
      await writeNews(tx, winner.id, taken);
      await tx.insertInto("flag_ruins").values({ x, y, alliance_id: winner.id, until: new Date(until) })
        .onConflict((oc) => oc.columns(["x", "y"]).doUpdateSet({ alliance_id: winner.id, until: new Date(until) })).execute();
    });
    this.removeFlag(flag);
    this.ruins = this.ruins.filter((r) => r.x !== x || r.y !== y);
    if (winner) {
      this.ruins.push({ x, y, ally: winner.id, until });
      this.publish(winner, taken);
    }
    this.publish(loser, lost);
    this.refreshFlags();
  }

  // ---------------------------------------------------------------- Báo động

  /** Có quân đang kéo tới: báo cho cả liên minh. Người không có liên minh thì tự mình nhận. */
  async alarm(alarm: Alarm): Promise<void> {
    const flag = "flag" in alarm ? this.flags.get(alarm.flag) : undefined;
    const victim = "victim" in alarm ? alarm.victim : "camp" in alarm ? alarm.camp : "outpost" in alarm ? alarm.outpost : undefined;
    const ally = flag ? this.all.get(flag.ally) : "camp" in alarm ? this.all.get(alarm.to ?? "") : victim && this.of(victim.id);
    const news = make({
      kind: "alarm", target: flag ? "co" : "camp" in alarm ? "trai" : "outpost" in alarm ? "doanh_trai" : "quan", victim: victim?.name ?? ally?.name ?? "",
      attacker: this.titled(alarm.by), ...(quirk(alarm.by.state, "trong_suong") ? { soldiers: roughly(alarm.soldiers), about: true as const } : { soldiers: alarm.soldiers }),
      ...(victim && quirk(victim.state, "gac_dem") && { troops: alarm.troops }), x: alarm.x, y: alarm.y, arriveAt: alarm.arriveAt,
    });
    if (ally) {
      this.publish(ally, news);
      await writeNews(this.world.db, ally.id, news);
    } else if (victim) this.sendNews(victim.id, news);
  }

  /** Đăng một tin lên bảng tin liên minh. */
  async announce(ally: Alliance, text: string, at?: { x: number; y: number }): Promise<void> {
    const news = make({ kind: "text", text, ...(at && { x: at.x, y: at.y }) });
    await writeNews(this.world.db, ally.id, news);
    this.publish(ally, news);
  }

  private sendNews(playerId: string, news: AllyNews): void {
    this.world.sendTo(playerId, { t: "news", news: veiled(news, this.world.players.get(playerId)!.explored) });
  }

  /** Vừa mở mây trúng trại đồng minh hay nền cờ thì gửi lại bảng liên minh để có toạ độ. */
  fogOpened(player: Player, cells: readonly Cell[]): void {
    const ally = this.of(player.id);
    if (!ally) return;
    const opened = new Set(cells.map(([cx, cy]) => cellKey(cx, cy)));
    const spots = [...[...ally.members.keys()].map((id) => this.world.players.get(id)!.camp), ...this.ruins.filter((r) => r.ally === ally.id)];
    if (spots.some(({ x, y }) => opened.has(cellKey(Math.floor(x / FOG_CELL), Math.floor(y / FOG_CELL))))) this.tellPlayer(player.id);
  }

  private titled(player: Player): string {
    const ally = this.of(player.id);
    return ally ? `[${ally.tag}] ${player.name}` : player.name;
  }

  private publish(ally: Alliance, news: AllyNews): void {
    ally.news = [news, ...ally.news].slice(0, ALLIANCE.keepLog);
    for (const id of ally.members.keys()) this.sendNews(id, news);
    this.tell(ally);
  }

  // ---------------------------------------------------------------- Nhịp

  tick(now: number): void {
    if (this.ticking) return;
    const studies = [...this.all.values()].filter((a) => a.study && a.study.endAt <= now);
    const arrived = this.aid.filter((a) => !a.delivered && a.arriveAt <= now);
    const risen = [...this.rising].filter((f) => f.readyAt <= now);
    for (const flag of risen) {
      this.rising.delete(flag);
      this.relink(flag.ally);
      const ally = this.all.get(flag.ally)!;
      this.tell(ally);
    }
    if (risen.length) this.refreshFlags();
    const income = this.income;
    const leaving = [...this.all.values()].filter((a) => a.leaveAt !== null && a.leaveAt <= now);
    // Liên minh có từ trước khi có kỹ năng liên minh: ghi trần cho thành viên một lần sau khi mở máy chủ.
    const stale = this.oathsDue;
    if (!studies.length && !arrived.length && !income && !stale && !leaving.length) return;
    this.ticking = true;
    this.income = false;
    this.oathsDue = false;
    this.world.inCouncil(async () => {
      if (stale) await this.syncOaths([...this.byPlayer.keys()]);
      if (income) await this.collect();
      for (const ally of leaving) if (ally.leaveAt !== null) await this.split(ally);
      for (const ally of studies) if (this.all.has(ally.id)) await this.finishStudy(ally);
      for (const aid of arrived) await this.deliver(aid);
      const today = gameDay(now);
      if (this.aid.some((a) => a.delivered && a.day < today)) {
        await this.world.db.deleteFrom("aid").where("delivered", "=", true).where("day", "<", today).execute();
        this.aid = this.aid.filter((a) => !a.delivered || a.day >= today);
      }
    }).catch(logError).finally(() => { this.ticking = false; });
  }

  // ---------------------------------------------------------------- Gửi cho người chơi

  greet(viewer: Viewer): void {
    if (!this.of(viewer.playerId)) viewer.send({ t: "alliance", state: null });
    this.showFlags(this.world.sessions.get(viewer)!);
  }

  browse(viewer: Viewer): void {
    viewer.send({
      t: "alliances",
      list: [...this.all.values()].sort((a, b) => b.members.size - a.members.size).slice(0, 100)
        .map((a) => ({
          ...brief(a), members: a.members.size, open: a.open, asked: a.requests.has(viewer.playerId),
          leader: this.world.players.get([...a.members].find(([, m]) => m.rank === "chu")?.[0] ?? "")?.name ?? "", power: this.power(a), intro: a.intro, minMarks: a.minMarks,
        })),
    });
  }

  /** Báo tình hình mới cho các thành viên đang mở game. */
  tell(ally: Alliance | undefined): void {
    if (!ally) return;
    clearTimeout(this.later.get(ally.id));
    this.later.delete(ally.id);
    this.toldAt.set(ally.id, performance.now());
    const online = [...ally.members.keys()].filter((id) => this.world.isOnline(this.world.players.get(id)!));
    if (!online.length) return;
    const shared = this.sharedText(ally);
    for (const id of online) this.tellPlayer(id, shared);
  }

  private readonly toldAt = new Map<string, number>();
  private readonly later = new Map<string, NodeJS.Timeout>();
  /** Những thay đổi nhỏ và dồn dập, như đồng minh vào ra hay bắt đầu xây: báo ngay nếu lâu rồi chưa báo, không thì gom lại. */
  tellSoon(ally: Alliance | undefined): void {
    if (!ally || this.later.has(ally.id)) return;
    const wait = (this.toldAt.get(ally.id) ?? -Infinity) + TELL_MS - performance.now();
    if (wait <= 0) this.tell(ally);
    else this.later.set(ally.id, setTimeout(() => this.tell(this.all.get(ally.id)), wait).unref());
  }

  /** Phần giống nhau với mọi thành viên, chỉ tính và chuyển thành chữ một lần. */
  private sharedText(ally: Alliance): string {
    const now = Date.now();
    const live = this.live.get(ally.id) ?? [];
    const week = this.week();
    return JSON.stringify({
      ...brief(ally), open: ally.open, treasury: ally.treasury, levels: ally.levels, study: ally.study,
      intro: ally.intro, notice: ally.notice, minMarks: ally.minMarks, power: this.power(ally),
      members: [...ally.members].map(([id, { rank, given, helped, week: at, weekGiven, weekHelped }]) => {
        const p = this.world.players.get(id)!;
        const fresh = at === week;
        return {
          id, name: p.name, rank, marks: marksOf(p.state), power: powerOf(p), online: this.world.isOnline(p), seenAt: p.state.seenAt, inLand: inLand(live, p.camp.x, p.camp.y),
          given, helped, weekGiven: fresh ? weekGiven : 0, weekHelped: fresh ? weekHelped : 0,
        };
      }),
      aidRules: this.world.settings.get("vien_tro"),
      flagCount: this.flagsOf(ally.id).length,
      tiles: this.tiles(ally.id), share: this.world.settings.get("lien_minh").phan,
    } satisfies Omit<AllyState, OwnPart>);
  }

  tellAll(): void { for (const ally of this.all.values()) this.tell(ally); }

  /** Chỉ riêng một người: khi họ vừa vào game, hoặc phần của riêng họ vừa đổi. */
  tellOne(playerId: string): void { this.tellPlayer(playerId); }

  private tellPlayer(playerId: string, shared?: string): void {
    const ally = this.of(playerId);
    if (!ally) return this.world.sendTo(playerId, { t: "alliance", state: null });
    const { players } = this.world;
    const now = Date.now();
    const today = gameDay(now);
    const me = ally.members.get(playerId)!;
    const { explored } = players.get(playerId)!;
    const own = JSON.stringify({
      rank: me.rank,
      requests: !canRecruit(me.rank) ? [] : [...ally.requests].map((id) => ({ id, name: players.get(id)!.name, marks: marksOf(players.get(id)!.state) })),
      helpEnds: [...ally.members.keys()].flatMap((id) => (id === playerId ? [] : helpable(players.get(id)!.state, playerId, now).map((j) => j.endAt))),
      incoming: this.aid.filter((a) => a.to === playerId && !a.delivered).map((a) => ({ id: a.id, from: players.get(a.from)?.name ?? "", bag: a.bag, arriveAt: a.arriveAt })),
      // Trại đồng minh ở chỗ còn mây vẫn kèm toạ độ để nút Xem trại dẫn tới; mây chỉ mở khi có người dò tới.
      camps: Object.fromEntries([...ally.members.keys()].map((id) => [id, players.get(id)!.camp] as const)),
      ruins: this.ruins.filter((r) => r.ally === ally.id && r.until > now && explored.hasTile(r.x, r.y)).map(({ x, y, until }) => ({ x, y, until })),
      news: ally.news.map((n) => veiled(n, explored)),
      pact: this.pactView(ally, me.rank),
    } satisfies Pick<AllyState, OwnPart>);
    // Ghép hai nửa của cùng một đối tượng JSON.
    const text = `{"t":"alliance","state":${own.slice(0, -1)},${(shared ?? this.sharedText(ally)).slice(1)}}`;
    for (const { viewer } of players.get(playerId)!.sessions) viewer.sendText(text);
  }

  private pactView(ally: Alliance, rank: AllyRank): AllyPact {
    const officer = isOfficer(rank);
    const all = [...this.all.values()].filter((a) => a !== ally);
    return {
      allies: all.filter((a) => this.allied(ally.id, a.id)).map((a) => ({ ...brief(a), leaveAt: a.leaveAt })),
      leaveAt: ally.leaveAt,
      offers: officer ? [...ally.offers].map((id) => brief(this.all.get(id)!)) : [],
      sent: officer ? all.filter((a) => a.offers.has(ally.id)).map(brief) : [],
      others: officer ? all.filter((a) => !this.allied(ally.id, a.id) && !a.offers.has(ally.id) && !ally.offers.has(a.id))
        .sort((a, b) => b.members.size - a.members.size).slice(0, 100).map(brief) : [],
    };
  }

  private refreshFlags(): void {
    for (const session of this.world.sessions.values()) this.showFlags(session);
  }

  /** Cờ nào cũng vậy, kể cả cờ liên minh mình: chỗ cắm còn mây che thì không gửi. */
  showFlags(session: Session): void {
    const { player, flags: sent } = session;
    const show: FlagView[] = [];
    const visible = new Set<string>();
    for (const flag of this.flags.values()) {
      if (!player.explored.hasTile(flag.x, flag.y)) continue;
      visible.add(flag.id);
      const view = this.view(flag);
      const text = JSON.stringify(view);
      if (sent.get(flag.id) === text) continue;
      sent.set(flag.id, text);
      show.push(view);
    }
    const hide = [...sent.keys()].filter((id) => !visible.has(id));
    for (const id of hide) sent.delete(id);
    if (show.length || hide.length) session.viewer.send({ t: "flags", show, hide });
  }

  private view(flag: Flag): FlagView {
    const { id, x, y, first, burn, readyAt } = flag;
    const state = this.rising.has(flag) ? "building" : burn ? "burning" : (this.live.get(flag.ally) ?? []).includes(flag) ? "live" : "cut";
    const ally = this.all.get(flag.ally)!;
    return {
      id, x, y, first, ally: brief(ally), state, until: state === "building" ? readyAt : burn?.until ?? null,
      since: readyAt, garrison: this.garrisons.get(id) ?? 0, tiles: this.tiles(flag.ally),
    };
  }
}

/** Phần khác nhau giữa các thành viên của cùng một liên minh. */
type OwnPart = "rank" | "requests" | "helpEnds" | "incoming" | "camps" | "ruins" | "news" | "pact";
/** Tin có toạ độ ở chỗ người đọc còn mây che thì bỏ toạ độ. */
function veiled(news: AllyNews, explored: ExploredMap): AllyNews {
  if (!("x" in news) || news.x === undefined || explored.hasTile(news.x, news.y!)) return news;
  const { x: _x, y: _y, ...rest } = news;
  return rest as AllyNews;
}
const TELL_MS = 5_000;
const brief = ({ id, name, tag, color, faction, emblem }: AllyBrief): AllyBrief => ({ id, name, tag, color, faction, emblem });
const newMember = (rank: AllyRank): Member => ({ rank, given: 0, helped: 0, week: 0, weekGiven: 0, weekHelped: 0 });
const memberRow = (allianceId: string, playerId: string, m: Member) =>
  ({ player_id: playerId, alliance_id: allianceId, rank: m.rank, given: m.given });
const make = (body: NewsBody): AllyNews => ({ ...body, id: randomUUID(), at: Date.now() }) as AllyNews;
const plus = (bag: Bag, add: Partial<Bag>, times = 1): Bag =>
  Object.fromEntries(RESOURCES.map((r) => [r, bag[r] + (add[r] ?? 0) * times])) as Bag;

async function writeNews(db: Pick<Transaction<Database>, "insertInto">, allianceId: string, news: AllyNews): Promise<void> {
  await db.insertInto("alliance_news").values({ id: news.id, alliance_id: allianceId, at: new Date(news.at), body: JSON.stringify(news) }).execute();
}
