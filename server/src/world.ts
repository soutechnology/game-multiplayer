import {
  BATTLE, BEAST_REWARD, beastReward, CAMP_VISION, CHUNK, FACTIONS, FOG_CELL, GATHER, GENERAL_LEVEL, MAX_LEVEL, NAVY, ORIGIN, PEOPLE, POINTS, SCOUTS, SITES, START_RADIUS, START_REVEAL, TRAIT, Tile, UNIT_STATS,
  type Toll, AIR, AIR_REFUSAL, SIEGE, drawStock, JOINT, flightRange, isAirborne, ExploredMap, addTroops, armyVision, bestLeader, cargoCount, cargoRoom, retreatPace, shorePower, shoreReach, shoreShooters, soloRole, groundAt, hasTrait, isFleet, leadSide, leaderBusy, nenOf, pathLength, regionAt, rewardWin, seenSoldiers, shareOf, shoreFleet, slowest, squadProblem, OUTPOST, BRANCH, GENERAL, LEADER_NAME, fighters, fullMeter, meterAt, hurtLeaders, isSolo, leadAfter, leaderHp, outpostCost, outpostRefund, squadSpeed, steer, tendWounded, tireArmy, vigorPower, vigorState, VIGOR, vigorRate, type Exertion, healDue, outpostBeds, LEADER_HP, REGIONAL_TRAINING, battleSeconds, cutBattle, BEAST_HEAL_SECONDS, beastSeconds, beastSide, beastTroops, carryPoints, cellKey, countTroops, breatherFor, vigorRecovery, createMarch, fight, fightGroup, gameDay, gatherBonus, homeFaction, isHungry, marchAt, marchPace, nearestFog, newCamp, parseTroop, pay, addMaterial, goodPoints, isMaterial, materialHaul, regionMaterial,
  PASS, PASS_NAME, BARRIER, FERRY, barrierAt, RELOCATE, MOVE_ORDER, applyFlameRules, applySupply, supply, flameRules, grantView, aidLeader, FLAG, LOOT, MINE, RING, RINGS, DEED_LIMIT, applyCraftRules, campForce, campRow, campScale, craftRules, doneToday, earn, applyEvents, eventSetting, tally, findRegion, marchBoost, marksOf, quirk, worldDay, dropShield, FACES, facePoint, newbieDays, ringAt, safeUntil, takeGems, NEARBY, ALPHA, huntLimitAt, countInner, homeDepth, DEFAULT_TUNING, applyTuning, readTuning, tuning, canPay, isWarLand, settle, starvedFrom, tripMinutes, tripsToBag, rewardBag, wardCapacity, jobTroops,
  Nickname, type Army, type Bag, battleEnd, type BattleResult, type BattleSide, type CampState, type Cell, type Faction, type FogBlock, type General, type Lead, type Leader, type March, type Motion, type Origin, type OtherEntity, type OwnUnit, type PlayerInfo, type Point,
  localEvent, natureDue, zoneOf,
  type FerryTransfer, type Ring, type Foe, type Ground, type Good, type Goods, type Haul, type Tuning, type Report, type Resource, type ServerMessage, type Troop, type Troops, type UnitKind, LOG_KEEP_DAYS, plunderBag, bagPoints, addBags, RESOURCES, RESOURCE_NAME,
} from "@game/shared";
import { randomInt, randomUUID } from "node:crypto";
import { sql, type Transaction } from "kysely";
import { Alliances, type Alarm } from "./alliances.ts";
import { BATTLE_REPORTS, battleEntry, battlesSince, dropOldBattles, loggedArmy, logFights, type BattleEntry, type BossEvent } from "./battleLog.ts";
import { Bosses } from "./bosses.ts";
import { Chat } from "./chat.ts";
import { CHAT_RATE, FEEDBACK_RATE, SendLimit } from "./sendLimit.ts";
import { applyOrder, requireTroops, type CampOrder } from "./campOrders.ts";
import { campToRow, rowToCamp, type Database, type Db } from "./db.ts";
import { newAccount } from "./auth.ts";
import { CommandError, NoSeat } from "./errors.ts";
import { Ledger, type Reason } from "./ledger.ts";
import { Coupons } from "./coupons.ts";
import { Moderation } from "./moderation.ts";
import { Nature } from "./nature.ts";
import { vietnamTime } from "./opening.ts";
import { Ranks } from "./ranks.ts";
import { Trades } from "./trades.ts";
import { Treaties } from "./treaties.ts";
import { clearLine, findPath, FAR_VISITED } from "./pathfind.ts";
import { Settings } from "./settings.ts";
import { LoadMeter, SAMPLE_MS, recordLoad } from "./serverLoad.ts";
import { Sieges, pickGuard } from "./sieges.ts";
import { Passes } from "./passes.ts";
import { Outposts, type StoredOutpost } from "./outposts.ts";
import { Ferries, type StoredWharf } from "./ferries.ts";
import { freePoints, isFull, landOwner, publicSite, siteId, Sites, type SiteState } from "./sites.ts";
import { Spiral } from "./spiral.ts";
import { Terrain } from "./terrain.ts";

export const TICK_MS = 250;
const SAVE_EXPLORED_MS = 5_000;
/** Vật của người khác chỉ được báo trước hướng đi trong khoảng này. */
export const PREDICT_MS = 3_000;
/** Bấm vào mây mà trúng chỗ không đứng được thì tìm ô đứng được trong tầm này. */
const FOG_SNAP = 12;
/** Đích cách tâm trại chừng này ô trở lại thì tính là về trại. */
const HOME_REACH = 4;
/** Trại mới cách trại khác ít nhất chừng này ô. Vùng nhà hết chỗ rộng thì xếp sát dần, để một thế giới đủ chỗ như thiết kế. */
const CAMP_SPACING = [14, 11, 9, 8] as const;
const CAMP_TRIES = 3_000;
const PACKED_MS = 60_000;
const CELLS_PER_MESSAGE = 300;
/** Cạnh ô lưới dùng để tìm vật trong tầm nhìn. */
const SIGHT_CELL = 16;
/** Mỗi nhịp dành nhiều nhất chừng này mili giây cho việc tính tầm nhìn. */
const SIGHT_BUDGET_MS = 50;
const MAX_SIGHT_PARTS = 8;
/** Mỗi lượt ghi phần mây vừa mở của tối đa chừng này người. */
const EXPLORED_BATCH = 100;
const REVEAL_STEP = FOG_CELL / 4;
const REGROW_MS = 2_000;
/** Bao lâu xét lại cấp của bãi và bầy thú một lần, khi trại lên cỡ hay dời đi. */
const ADAPT_MS = 60_000;
const GUARD_MS = 5_000;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const KEEP_REPORTS = 30;
const DOCK_REVEAL = 14;
/** Dò tiếp: đi sâu thêm deeper ô vào mây, và cách chỗ trinh sát khác đang tới ít nhất apart ô. */
const EXPLORE = { deeper: 50, apart: 60 } as const;
/** Đổi khi một việc đang chạy thêm, bớt, đổi giờ xong hay có người giúp. */
const jobsKey = ({ jobs }: CampState): string => jobs.map((j) => `${j.id}:${j.endAt}:${j.helpers?.length ?? 0}`).join();
/** Những việc tính là đem quân đi đánh. */
/** Đội ra giữ lúc bị cướp ghi mã này thay cho cuộc vây, kèm mã đạo đi cướp. */
const CAMP_GUARD = "cuop:";
/** Đứng trong tầm này quanh trại thì coi như đã tới cổng. */
const CAMP_REACH = 6;
const ATTACKS = new Set<Army["task"]["kind"]>(["fight", "raid", "plunder", "storm", "siege", "boss", "pass"]);
/** Khóa của điểm giữ cờ, mỗi ngày tính một lần. */
const FLAG_KEY = "giu_co";

/** Phần gửi đi của người không dính cuộc vây hay cống nộp nào. */
export const NO_SIEGES = "[[],[]]";

/** Tâm, bán kính, và có phải mắt của trinh sát không. */
type Eye = [x: number, y: number, radius: number, scout?: boolean];

/** Phần máy chủ giữ riêng: ai gục trong trận và lượng sẽ nhặt được. */
export interface StoredArmy extends Army {
  battle?: BattleResult & {
    /** Mã của trận này trong sổ trận. */
    log?: string;
    sent?: Troops; foeId?: string; /** Người chơi bên kia. */ foePlayer?: string; loot?: Haul; robbed?: Haul; /** Thắng thì ở lại đào mỏ này: đội bị đánh đang khai thác ở đó. resume: đội đó tự giữ được chỗ, đào tiếp chuyến dở. */ seize?: string; resume?: true;
    /** Thua quân Thả Lưới thì về chậm, đánh với quân Thổi Ống thì đi chậm một lúc. */
    netted?: true; darted?: true;
    /** Máu của chủ tướng lúc vào trận. */
    hp?: number;
    /** Trận đánh hội đồng được thì ghi ở mọi đạo trong trận, đủ để tính lại khi có đạo nhập thêm. */
    rally?: Rally;
  };
  /** Đang gom trong trận trùm hoặc cửa ải: số lính lúc vào, số đã gục, số chết vì hết giường. Rời trận thì tính vào máu tướng. */
  toll?: { sent: number; fallen: number; dead: number };
  harvest?: { points: number; amount: number; round: number; gems: number; /** Liên minh giữ đất chỗ khai thác, lúc bắt đầu. */ land?: string | undefined };
}

/** Một đạo bên đánh, đúng như lúc vào trận. join: số nhịp đã đánh xong lúc đạo nhập trận. */
export interface Seat { unit: string; player: string; side: BattleSide; join: number; log: string; support: number }
/**
 * Một trận mà nhiều đạo cùng đánh một đối thủ. id: mã chung. since: lúc trận bắt đầu. foe: bên bị đánh lúc vào trận.
 * target: đạo người chơi đang bị đánh, bỏ trống là đánh thú. dug: mỏ đạo đó đang đào lúc bị đánh.
 */
export interface Rally { id: string; since: number; foe: BattleSide; ground: Ground | null; seats: Seat[]; target?: { unit: string; player: string; dug?: string; kind: "field" | "siege" } }

export interface Unit extends OwnUnit {
  army: StoredArmy | null;
  playerId: string;
  /** Tăng mỗi khi lệnh đi thay đổi, để biết người đứng xem cần được báo lại. */
  version: number;
  revealedUntil: number;
  /** Số khối mây mở được trong chuyến đi này. */
  opened: number;
  /** Đang chờ xử lý xong một mốc (tới nơi, xong việc), để nhịp sau không xử lý lần nữa. */
  busy: boolean;
}

export type UnitChange = Pick<OwnUnit, "id" | "kind" | "x" | "y" | "march"> & { army: StoredArmy | null };

/** Mọi thứ một lệnh hay một mốc làm thay đổi. Ghi trọn vào cơ sở dữ liệu trong một giao dịch rồi mới có hiệu lực. */
export interface Draft {
  readonly now: number;
  readonly camp: CampState;
  readonly units: Map<string, UnitChange>;
  readonly removed: Set<string>;
  ferryTransfer?: FerryTransfer;
  /** taken: số điểm lấy bớt ở mỗi chỗ. */
  readonly sites: { site: SiteState; taken: number; backAt: number }[];
  /** Doanh trại vừa dựng và vừa mất. */
  readonly founded: StoredOutpost[];
  readonly struck: Set<string>;
  /** Bến Chở Quân sau thay đổi: null là vừa mất, bỏ trống là không đổi. */
  wharf?: StoredWharf | null;
  readonly reports: Report[];
  /** Trận vừa bắt đầu, ghi vào sổ trận. Kết quả tính xong ngay từ lúc vào trận. */
  readonly battles: BattleEntry[];
  /** Đạo quân trước khi thay đổi, để sổ trận biết trận nào vừa xong và còn lại gì. */
  readonly before: ReadonlyMap<string, Unit>;
  /** Việc của người này trong trận trùm. */
  readonly bossEvents: Omit<BossEvent, "at" | "player">[];
  /** Báo cho bên sắp bị đánh, chỉ gửi khi lệnh đã ghi xong. */
  readonly alarms: Alarm[];
  /** Phần kho liên minh được hưởng từ chuyến khai thác. */
  readonly income: { alliance: string; bag: Partial<Bag> }[];
}

/** Mục tiêu của một chuyến đi, ngoài chỗ đến. leaders: tướng dẫn quân, chỉ chọn được lúc rời trại. raid: đánh đạo quân này. siege: tới một mặt trại đang bị vây. boss: tới đánh trùm. found: tới nơi thì dựng doanh trại. */
export interface Goal { found?: boolean | undefined; raid?: string; plunder?: string; siege?: { id: string; face: number }; boss?: { id: string; face: number }; leaders?: Lead }

export interface ChangeOptions extends Reason {
  commandId?: string;
  /** Ghi thêm trong cùng giao dịch. */
  write?: (tx: Transaction<Database>) => Promise<void>;
}

export interface Player extends PlayerInfo {
  chatLimit: SendLimit;
  feedbackLimit: SendLimit;
  state: CampState;
  explored: ExploredMap;
  units: Map<string, Unit>;
  reports: Report[];
  /** Khối mây trinh sát vừa mở, chưa cộng vào thành tích đã lưu. */
  scouted: number;
  movedAt: number;
  /** Tăng khi trại dời chỗ hoặc đổi liên minh, để người đứng xem được báo lại. */
  version: number;
  settling: boolean;
  /** Mã của trại khi gửi cho người đứng xem. */
  readonly campId: string;
  /** Các thiết bị đang mở game của người này. */
  readonly sessions: Set<Session>;
  /** Lệnh của một người chạy lần lượt, kể cả khi gửi cùng lúc từ web và điện thoại. */
  queue: Promise<unknown>;
}

export interface Viewer {
  playerId: string;
  token: string;
  device: "web" | "mobile";
  isOpen(): boolean;
  /** Báo lý do rồi ngắt, máy đó về màn đăng nhập. */
  expel(text: string): void;
  send(message: ServerMessage): void;
  /** Gửi một ServerMessage đã chuyển sẵn thành chữ, để tin cho nhiều người chỉ chuyển một lần. */
  sendText(text: string): void;
}

export interface Session {
  viewer: Viewer;
  player: Player;
  view: { x0: number; y0: number; x1: number; y1: number } | null;
  sentCells: Set<string>;
  /** Các mảnh bản đồ có ít nhất một khối đã gửi, xem World.watching. */
  readonly chunks: Set<string>;
  /** Thứ tự vào, để chia lượt tính tầm nhìn khi đông người. */
  readonly turn: number;
  /** Vật của người khác đang thấy. round: nhịp gần nhất còn thấy nó. */
  seen: Map<string, { version: number; marked: boolean; until: number; round: number }>;
  /** Các cột cờ đã gửi, kèm nội dung lúc gửi. */
  flags: Map<string, string>;
  /** Các cuộc vây đã gửi, để chỉ gửi lại khi có gì đổi. */
  sieges: string;
}

/** Vùng đất đầu tiên của một thế giới, mỗi thế giới một bản đồ khác. */
export const firstLand = () => ({ id: 0, seed: randomInt(1, 2 ** 31 - 1), inner_radius: 0, outer_radius: START_RADIUS });

export class World {
  readonly players = new Map<string, Player>();
  readonly sessions = new Map<Viewer, Session>();
  private turns = 0;
  /** Ai đã nhận địa hình trong từng mảnh bản đồ, để báo một bãi vừa đổi mà không phải hỏi hết mọi người. */
  private readonly watching = new Map<string, Set<Session>>();
  /** Mọi kết nối đã đăng nhập, kể cả khi còn đang đợi vào thế giới. */
  readonly viewers = new Set<Viewer>();
  private readonly timers: NodeJS.Timeout[] = [];
  private stopped = false;
  /** Số của bản chỉ số trận đang dùng, để sổ trận biết trận nào đánh bằng bản nào. */
  private tuningVersion = 0;
  readonly db: Db;
  readonly alliances: Alliances;
  readonly chat: Chat;
  readonly moderation: Moderation;
  readonly coupons: Coupons;
  readonly sieges: Sieges;
  readonly settings: Settings;
  readonly trades: Trades;
  readonly treaties: Treaties;
  readonly ranks: Ranks;
  readonly nature: Nature;
  readonly spiral: Spiral;
  readonly bosses: Bosses;
  readonly passes: Passes;
  readonly outposts: Outposts;
  readonly ferries: Ferries;
  readonly ledger: Ledger;
  readonly meter = new LoadMeter();
  /** Việc đụng tới nhiều người chạy lần lượt ở đây, nên không bao giờ có hai việc khóa chéo nhau. */
  private council: Promise<unknown> = Promise.resolve();
  private warring = false;
  private adaptedAt = 0;
  private saving = false;
  readonly sites: Sites;
  /** Chỗ mỗi đạo quân đang giữ. */
  private readonly held = new Map<string, SiteState>();
  /** Chạy nhanh gấp bao nhiêu lần cho xây, luyện, học, chữa, thu thập và đánh. Chỉ để chơi thử. */
  readonly pace: number;
  readonly terrain: Terrain;

  /** Giờ mở máy chủ, để tính tuổi máy chủ. */
  openedAt: number;

  /** Số của thế giới này, do app.ts đặt. */
  number = 1;

  private constructor(db: Db, terrain: Terrain, sites: Sites, settings: Settings, openedAt: number, pace: number) {
    this.db = db;
    this.terrain = terrain;
    this.sites = sites;
    this.pace = pace;
    this.alliances = new Alliances(this);
    this.chat = new Chat(this);
    this.moderation = new Moderation(this);
    this.coupons = new Coupons(this);
    this.sieges = new Sieges(this);
    this.settings = settings;
    this.openedAt = openedAt;
    this.openRings();
    applyCraftRules(settings.get("nghe"));
    applySupply(settings.get("tai_nguyen"));
    applyEvents(settings.get("su_kien"), openedAt, this.pace);
    applyFlameRules(settings.get("quang_cao"));
    settings.onChange(() => this.reapply());
    this.trades = new Trades(this);
    this.treaties = new Treaties(this);
    this.ranks = new Ranks(this);
    this.passes = new Passes(this);
    this.nature = new Nature(this);
    this.spiral = new Spiral(this);
    this.bosses = new Bosses(this);
    this.outposts = new Outposts(this);
    this.ferries = new Ferries(this);
    this.ledger = new Ledger(this);
  }

  static async load(db: Db, pace = 1): Promise<World> {
    await db.insertInto("lands")
      .values(firstLand())
      .onConflict((oc) => oc.column("id").doNothing()).execute();
    // Vùng đất đầu tiên luôn được dựng, kể cả khi máy chủ hẹn giờ mở về sau.
    // So bằng giờ của cơ sở dữ liệu, vì chính nó đóng dấu giờ mở đất. Đồng hồ hai máy có thể lệch nhau.
    const lands = await db.selectFrom("lands").selectAll()
      .where((eb) => eb.or([eb("id", "=", 0), eb("opened_at", "<=", sql<Date>`now()`)])).execute();
    const terrain = new Terrain(lands.map((l) => ({
      id: l.id, seed: l.seed, innerRadius: l.inner_radius, outerRadius: l.outer_radius,
    })));

    const tuned = await db.selectFrom("tunings").select(["id", "body"]).orderBy("id", "desc").limit(1).executeTakeFirst();
    applyTuning(tuned ? readTuning(tuned.body) : DEFAULT_TUNING);

    const first = lands.find((l) => l.id === 0)!;
    const world = new World(db, terrain, new Sites(terrain, first.seed, first.outer_radius, pace), await Settings.load(db), first.opened_at.getTime(), pace);
    world.tuningVersion = tuned?.id ?? 0;
    const touched = (await db.selectFrom("sites").selectAll().execute()).flatMap((row) => {
      const site = world.sites.get(siteId(row.x, row.y));
      return site ? [{ row, site }] : [];
    });
    world.sites.move(touched.flatMap(({ row, site }) => (row.at_x === null || row.at_y === null ? [] : [{ site, x: row.at_x, y: row.at_y }])));
    world.sites.restoreMines((await db.selectFrom("mines").selectAll().execute()).map((row) => (
      { slot: row.slot, x: row.x, y: row.y, points: row.points, opensAt: row.opens_at.getTime(), touchedAt: row.touched_at?.getTime() ?? null }
    )));
    for (const { x, y, name, faction, by_name, at } of await db.selectFrom("ruins").selectAll().execute()) {
      world.sites.addRuin(x, y, { kind: "ruin", name, faction, by: by_name, at: at.getTime() });
    }
    await world.spiral.load();
    const rows = await db.selectFrom("camps").selectAll().execute();
    const camps = new Map(rows.map((row) => [row.player_id, row]));
    const unprotected = new Set(rows.filter((row) => row.war.newbieUntil === undefined).map((row) => row.player_id));
    const players = await db.selectFrom("players").innerJoin("accounts", "accounts.id", "players.id")
      .select(["players.id", "accounts.nickname as name", "faction", "origin", "leader", "camp_x", "camp_y", "moved_at", "accounts.created_at"]).execute();
    for (const row of players) {
      // Biển và lạch mới đào ở vùng giữa có thể nằm đúng chỗ một trại cũ: dời trại lên chỗ đất gần nhất.
      if (!terrain.onMainland(row.camp_x, row.camp_y)) {
        const taken = new Set(players.map((p) => siteId(p.camp_x, p.camp_y)));
        const spot = terrain.nearest(row.camp_x, row.camp_y, (x, y) => world.hasRoomForCamp(x, y) && !taken.has(siteId(x, y)));
        if (spot) {
          [row.camp_x, row.camp_y] = spot;
          await db.updateTable("players").set({ camp_x: spot[0], camp_y: spot[1] }).where("id", "=", row.id).execute();
        }
      }
      const saved = camps.get(row.id);
      const region = regionAt(row.camp_x, row.camp_y);
      let state = saved && rowToCamp(saved, { region, since: (row.moved_at ?? row.created_at).getTime(), leader: row.leader, bornAt: row.created_at.getTime() });
      if (!state) {
        // Tài khoản có từ trước khi có hệ thống trại: cho một trại mới như người mới.
        state = newCamp(Date.now(), region, row.leader, pace);
        state.war.newbieUntil = world.newbieUntil(row.created_at.getTime());
        await db.insertInto("camps").values(campToRow(row.id, state)).execute();
      } else if (unprotected.has(row.id)) {
        // Tài khoản có từ trước khi có bảo vệ người mới: tính theo ngày họ vào.
        state.war.newbieUntil = world.newbieUntil(row.created_at.getTime());
        await db.updateTable("camps").set({ war: JSON.stringify(state.war) }).where("player_id", "=", row.id).execute();
      }
      world.addPlayer(row.id, row.name, row.faction, row.origin, row.leader, row.camp_x, row.camp_y, state).movedAt = row.moved_at?.getTime() ?? 0;
    }
    // Trại đã dựng xong mới đổi được cấp đất quanh đó. Đổi trước khi trừ phần đã lấy, vì bãi lấy dở không đổi cấp nữa.
    world.sites.adapt(world.campsAround());
    for (const { row, site } of touched) if (world.sites.get(site.id) === site && row.points < site.max) world.sites.deplete(site, row.points, row.back_at.getTime());
    for (const row of await db.selectFrom("explored").selectAll().execute()) {
      world.players.get(row.player_id)!.explored.load({ bx: row.bx, by: row.by, bits: new Uint8Array(row.bits) });
    }
    for (const player of world.players.values()) world.openDocks(player.explored, player.faction);
    for (const { id, x, y } of await db.selectFrom("flags").select(["id", "x", "y"]).execute()) {
      const spot = terrain.onMainland(x, y) || terrain.onSea(x, y) ? null : terrain.nearest(x, y, (tx, ty) => terrain.onMainland(tx, ty));
      if (spot) await db.updateTable("flags").set({ x: spot[0], y: spot[1] }).where("id", "=", id).execute();
    }
    for (const row of await db.selectFrom("units").selectAll().orderBy("id").execute()) {
      // Đạo lưu từ bản chưa có sức quân thì coi như đang sung sức.
      if (row.army) row.army.vigor ??= fullMeter(Date.now());
      // Bản cũ cho thể lực tụt cả khi đứng yên.
      // Tính lại tốc độ theo luật đang chạy, phòng dữ liệu lưu từ bản trước.
      if (row.army) {
        const resting = row.army.task.kind === "rest" && !row.march && row.army.task.since !== null && row.army.task.since <= Date.now();
        row.army.vigor = steer(row.army.vigor, vigorRate(exertion(row.army, row.march, resting, Date.now(), vigorRecovery(world.players.get(row.player_id)!.state)), pace), Date.now(), pace);
      }
      const unit = world.addUnit(world.players.get(row.player_id)!, row);
      const task = unit.army?.task;
      // Trận đánh dở từ bản cũ còn mang giờ kết thúc cũ: rút lại theo thời lượng hiện tại.
      if (task?.kind === "fight" && task.until !== null) task.until = Math.min(task.until, task.since! + battleSeconds("beast", task.battle?.history.length ?? tuning().rules.maxBeats, task.level) * 1_000);
      if (task?.kind === "duel" && typeof task.after === "string") {
        // Bản cũ chỉ ghi tên việc, cờ nằm riêng một ô.
        const { after, flag } = task as unknown as { after: "guard" | "siege" | "hold" | "return"; flag: string | null };
        task.after = after === "hold" || after === "return" ? { kind: after } : { kind: after, flag: flag! };
        delete unit.army!.battle!.loot;
        delete unit.army!.battle!.robbed;
      }
      if (task && "site" in task && task.until !== null) {
        const site = world.sites.get(task.site);
        if (site) {
          site.holders.set(unit.id, Math.min(site.points, unit.army!.harvest?.points ?? 0));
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
        .where("created_at", ">=", new Date(Date.now() - LOG_KEEP_DAYS * DAY))
        .orderBy("created_at", "desc").limit(KEEP_REPORTS).execute()).map((r) => r.body);
    }
    await world.outposts.load();
    await world.ferries.load();
    await world.alliances.load();
    await world.sieges.load();
    world.sites.changedMines(Date.now());
    await world.chat.load();
    await world.moderation.load();
    await world.trades.load();
    await world.treaties.load();
    await world.ranks.load();
    await world.nature.load();
    await world.bosses.load();
    await world.passes.load();
    await world.ledger.load();
    return world;
  }

  start(): void {
    this.timers.push(setInterval(() => this.tick(), TICK_MS));
    this.timers.push(this.ranks.start());
    this.timers.push(setInterval(() => {
      if (this.saving) return;
      this.saving = true;
      this.saveExplored().catch(logError).finally(() => { this.saving = false; });
    }, SAVE_EXPLORED_MS));
    this.timers.push(setInterval(() => void this.regrow().catch(logError), REGROW_MS));
    this.timers.push(setInterval(() => this.rewardGuards(), GUARD_MS));
    this.timers.push(setInterval(() => void this.chat.prune().catch(logError), HOUR));
    this.timers.push(...this.ledger.start(logError));
    this.timers.push(setInterval(() => void this.watchLoad().catch(logError), SAMPLE_MS));
  }

  async stop(): Promise<void> {
    this.timers.forEach(clearInterval);
    // Ghi giờ có mặt cuối của người đang chơi, vì sau đây các kết nối đóng lại mà không ghi được nữa.
    for (const player of this.players.values()) {
      if (this.isOnline(player)) await this.enqueue(player, () => this.change(player, () => {}, { why: "tu_nhien" })).catch(logError);
    }
    this.stopped = true;
    await this.council;
    await Promise.allSettled([...this.players.values()].map((p) => p.queue));
    await this.spiral.flush();
    await this.bosses.flush();
    await this.passes.flush();
    await this.ledger.flush();
    await this.saveExplored();
  }

  private addPlayer(id: string, name: string, faction: Faction, origin: Origin, leader: Leader, campX: number, campY: number, state: CampState): Player {
    const player: Player = {
      id, name, faction, origin, leader, camp: { x: campX, y: campY }, state,
      chatLimit: new SendLimit(CHAT_RATE), feedbackLimit: new SendLimit(FEEDBACK_RATE),
      explored: new ExploredMap(), units: new Map(), reports: [], scouted: 0, movedAt: 0, version: 0, settling: false, campId: `camp:${id}`, sessions: new Set(), queue: Promise.resolve(),
    };
    this.players.set(id, player);
    this.showSites(this.sites.clearFor(campX, campY), true);
    this.adaptedAt = 0;
    return player;
  }

  private addUnit(player: Player, row: UnitChange): Unit {
    const unit: Unit = {
      id: row.id, kind: row.kind, x: row.x, y: row.y, march: row.march, army: row.army, playerId: player.id, version: 0,
      // Đọc lại từ đầu chuyến đi: phần mây mở ngay trước khi máy chủ tắt sẽ được mở lại.
      revealedUntil: row.march?.departAt ?? 0, opened: 0,
      busy: false,
    };
    player.units.set(row.id, unit);
    return unit;
  }

  private newScout(playerId: string, camp: { x: number; y: number }, index: number) {
    return { player_id: playerId, kind: "scout" as const, x: camp.x - 1.5 + index * 4, y: camp.y + 2.5, march: null, army: null };
  }

  // ---------------------------------------------------------------- Tuổi máy chủ

  private openRings(): void {
    const days = this.settings.get("ngay_mo_vung");
    for (const ring of RINGS) this.sites.ringOpensAt[ring] = this.openedAt + ((days[ring] - 1) * DAY) / this.pace;
  }

  /** Cấu hình hoặc giờ mở máy chủ vừa đổi: tính lại mọi mốc và báo cho người đang chơi. */
  private reapply(): void {
    const { settings } = this;
    const before = JSON.stringify(this.sites.ringOpensAt);
    this.openRings();
    applyCraftRules(settings.get("nghe"));
    applySupply(settings.get("tai_nguyen"));
    applyEvents(settings.get("su_kien"), this.openedAt, this.pace);
    applyFlameRules(settings.get("quang_cao"));
    if (JSON.stringify(this.sites.ringOpensAt) !== before) this.nature.retime();
    this.alliances.tellAll();
    this.passes.publish();
    for (const { viewer } of this.sessions.values()) this.trades.greet(viewer);
    for (const { viewer } of this.sessions.values()) viewer.send({ t: "opening", openedAt: this.openedAt, rings: this.sites.ringOpensAt, regionalsAt: this.regionalsAt, seasonEndsAt: this.seasonEndsAt, crafts: craftRules(), supply: supply(), flames: flameRules(), events: eventSetting() });
  }

  /** Tua máy chủ tới ngày thứ `day` bằng cách lùi giờ mở. Chỉ tua tới, không lùi lại được. */
  async skipToDay(day: number): Promise<void> {
    const now = Date.now();
    if (now < this.openedAt) throw new CommandError("Máy chủ chưa mở nên chưa tua được.");
    const today = Math.floor(this.ageDays(now)) + 1;
    if (day <= today) throw new CommandError(`Hôm nay đã là ngày thứ ${today} của máy chủ, chỉ tua tới ngày sau được.`);
    const openedAt = Math.round(this.openedAt - ((day - today) * DAY) / this.pace);
    await this.db.updateTable("lands").set({ opened_at: new Date(openedAt) }).where("id", "=", 0).execute();
    this.openedAt = openedAt;
    this.reapply();
  }

  /** Lúc bắt đầu học được quân vùng. */
  get regionalsAt(): number {
    return this.openedAt + ((this.settings.get("ngay_quan_vung").ngay - 1) * DAY) / this.pace;
  }

  /** fleet: thuyền đi được trên cả vùng biển ngay khi biên viễn mở, vì các vành trong khi đó còn là nước. */
  requireOpen(x: number, y: number, now: number, player?: Player, fleet = false): void {
    if (!fleet && this.settings.get("cua_ai").bat && barrierAt(x, y)?.gate === null) throw new CommandError("Chỗ này là Vực Độc, không làm gì được ở đây.");
    const at = ringAt(x, y);
    const ring = at && fleet && this.nature.isDrowned(at) ? "bien_vien" : at;
    if (ring && this.sites.ringOpensAt[ring] > now) throw new CommandError(`${RING[ring].name} chưa mở. Vùng này mở vào ngày thứ ${this.settings.get("ngay_mo_vung")[ring]} của máy chủ.`);
    if (ring && player) this.passes.requirePassed(player, ring);
  }

  /** Lúc mùa này kết thúc: hết ngày cuối cùng của mùa. */
  get seasonEndsAt(): number {
    return this.openedAt + (this.settings.get("ngay_mo_vung").mua * DAY) / this.pace;
  }

  /** Vành này đã tới ngày mở chưa, không kể biển hay cửa ải. */
  requireRingDay(ring: Ring, now: number): void {
    if (this.sites.ringOpensAt[ring] > now) throw new CommandError(`${PASS_NAME[ring]} chưa mở. Ải này mở vào ngày thứ ${this.settings.get("ngay_mo_vung")[ring]} của máy chủ.`);
  }

  /** Số ngày máy chủ đã mở tới lúc `at`. */
  ageDays(at: number): number { return Math.max(0, ((at - this.openedAt) * this.pace) / DAY); }

  /** Hết bảo vệ người mới lúc nào, tính cho người vào lúc `joinedAt`. */
  private newbieUntil(joinedAt: number): number {
    return Math.round(joinedAt + (newbieDays(this.ageDays(joinedAt), this.settings.get("bao_ve_nguoi_moi")) * DAY) / this.pace);
  }

  // ---------------------------------------------------------------- Người chơi mới

  /** Phe đã hết chỗ thì không tính là phe ít người nhất, để các phe còn chỗ vẫn nhận tiếp. */
  factionIsFull(faction: Faction): boolean {
    const count = new Map<Faction, number>();
    for (const p of this.players.values()) count.set(p.faction, (count.get(p.faction) ?? 0) + 1);
    const now = Date.now();
    const open = FACTIONS.filter((f) => (this.packed.get(f) ?? 0) <= now);
    const least = Math.min(...open.map((f) => count.get(f) ?? 0));
    return (count.get(faction) ?? 0) > least + Math.max(10, least * 0.05);
  }

  private requireOpened(): void {
    if (Date.now() < this.openedAt) throw new CommandError(`Máy chủ mở lúc ${vietnamTime(this.openedAt)}. Hẹn bạn lúc đó nhé.`);
  }

  /** Chỉ tạo tài khoản. Người chơi chọn phe sau, lúc đó mới có trại. */
  async signUp(name: string, passwordHash: string, terms: string | null): Promise<string> {
    this.requireOpened();
    return (await newAccount(this.db, name, passwordHash, terms)).id;
  }

  register(name: string, passwordHash: string, faction: Faction, origin: Origin, leader: Leader, terms: string | null = null): Promise<string> {
    return this.foundCamp((tx) => newAccount(tx, name, passwordHash, terms), faction, origin, leader);
  }

  /** Dựng trại cho tài khoản đã tạo mà chưa chọn phe. Bấm hai lần thì lần sau không làm gì. */
  async chooseFaction(id: string, faction: Faction, origin: Origin, leader: Leader): Promise<void> {
    if (this.players.has(id)) return;
    await this.foundCamp((tx) => tx.selectFrom("accounts").select(["id", "nickname"]).where("id", "=", id).executeTakeFirstOrThrow(), faction, origin, leader);
  }

  private async foundCamp(accountIn: (tx: Db) => Promise<{ id: string; nickname: string }>, faction: Faction, origin: Origin, leader: Leader): Promise<string> {
    this.requireOpened();
    this.requireSeat(faction);
    if (this.factionIsFull(faction)) throw new CommandError("Phe này đang đông hơn các phe khác. Bạn chọn phe khác nhé.");
    for (;;) {
      const [x, y] = this.pickCampSite(faction);
      const explored = new ExploredMap();
      explored.reveal(x + 0.5, y + 0.5, START_REVEAL);
      this.openDocks(explored, faction);
      const state = newCamp(Date.now(), regionAt(x, y), leader, this.pace);
      state.war.newbieUntil = this.newbieUntil(state.at);
      try {
        const { id, nickname, units } = await this.db.transaction().execute(async (tx) => {
          const account = await accountIn(tx);
          await tx.insertInto("players").values({ id: account.id, faction, origin, leader, camp_x: x, camp_y: y }).execute();
          await tx.insertInto("camps").values(campToRow(account.id, state)).execute();
          await writeExplored(tx, explored.takeDirty().map((block) => ({ playerId: account.id, block })));
          const scouts = Array.from({ length: SCOUTS }, (_, i) => this.newScout(account.id, { x, y }, i));
          const units = await tx.insertInto("units").values(scouts).returningAll().execute();
          return { ...account, units };
        });
        const player = this.addPlayer(id, nickname, faction, origin, leader, x, y, state);
        player.explored.reveal(x + 0.5, y + 0.5, START_REVEAL);
        this.openDocks(player.explored, faction);
        player.explored.takeDirty();
        for (const unit of units) this.addUnit(player, unit);
        return id;
      } catch (error) {
        const constraint = (error as { constraint?: string }).constraint;
        if (constraint === "players_pkey") throw new CommandError("Trại của bạn đang được dựng. Bạn đợi vài giây rồi vào lại nhé.");
        // Hai người vừa được xếp trùng chỗ dựng trại: tìm chỗ khác.
        if (constraint === "players_camp_x_camp_y_key") continue;
        throw error;
      }
    }
  }

  /** Ai cũng biết đường tới các Bến Thuyền của phe mình. */
  private openDocks(explored: ExploredMap, faction: Faction): void {
    for (const { faction: owner, berth: [x, y] } of this.terrain.docks) if (owner === faction) explored.reveal(x + 0.5, y + 0.5, DOCK_REVEAL);
  }

  /** Ưu tiên chỗ có sẵn việc cho người mới, rồi mới tới chỗ rộng. */
  private pickCampSite(faction: Faction, spacings: readonly number[] = CAMP_SPACING): [number, number] {
    const camps = new Map<string, { x: number; y: number }[]>();
    const cell = (n: number) => Math.floor(n / CAMP_SPACING[0]);
    for (const { camp } of this.players.values()) {
      const key = cellKey(cell(camp.x), cell(camp.y));
      const near = camps.get(key);
      if (near) near.push(camp);
      else camps.set(key, [camp]);
    }
    const crowded = (x: number, y: number, spacing: number): boolean => {
      for (let cy = cell(y) - 1; cy <= cell(y) + 1; cy++) {
        for (let cx = cell(x) - 1; cx <= cell(x) + 1; cx++) if (camps.get(cellKey(cx, cy))?.some((c) => Math.hypot(c.x - x, c.y - y) < spacing)) return true;
      }
      return false;
    };
    for (const wantsWork of [true, false]) {
      for (const spacing of spacings) {
        for (let attempt = 0; attempt < CAMP_TRIES; attempt++) {
          const angle = ((FACTIONS.indexOf(faction) + Math.random()) / FACTIONS.length - 1.25) * 2 * Math.PI;
          const radius = 480 + Math.random() * 160;
          const x = Math.round(Math.cos(angle) * radius);
          const y = Math.round(Math.sin(angle) * radius);
          if (homeFaction(x, y) !== faction || crowded(x, y, spacing) || this.passes.covering(x, y) || !this.hasRoomForCamp(x, y)) continue;
          if (this.alliances.flagNear(x, y, FLAG.campGap) || this.outposts.near(x, y, OUTPOST.gap)) continue;
          if (wantsWork && !this.sites.suitsNewcomer(x, y, this.terrain)) continue;
          return [x, y];
        }
      }
    }
    this.packed.set(faction, Date.now() + PACKED_MS);
    this.requireSeat(faction);
    throw new NoSeat("Vùng nhà của phe này đã hết chỗ dựng trại. Bạn chọn phe khác nhé.");
  }

  /** Các phe vừa tìm không ra chỗ, và nhớ điều đó tới lúc nào, để không tìm lại cho từng người đăng ký. */
  private readonly packed = new Map<Faction, number>();
  private requireSeat(faction: Faction): void {
    const now = Date.now();
    const isPacked = (f: Faction) => (this.packed.get(f) ?? 0) > now;
    if (FACTIONS.every(isPacked)) throw new NoSeat("Thế giới này đã đủ người, chưa nhận thêm trại mới được.");
    if (isPacked(faction)) throw new NoSeat("Vùng nhà của phe này đã hết chỗ dựng trại. Bạn chọn phe khác nhé.");
  }

  private hasRoomForCamp(x: number, y: number): boolean {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) if (!this.terrain.onMainland(x + dx, y + dy)) return false;
    }
    return true;
  }

  // ---------------------------------------------------------------- Quảng cáo

  /** Mạng quảng cáo đã xác nhận một lượt xem. Mỗi lượt chỉ tính một lần, quá giới hạn ngày thì ghi lại nhưng không cộng. */
  /** general: tướng người chơi muốn chữa bằng lượt xem này, rỗng là chỉ nhận thưởng. */
  adViewed(playerId: string, network: string, tx: string, general = ""): Promise<void> {
    const player = this.players.get(playerId);
    if (!player) return Promise.resolve();
    return this.enqueue(player, async () => {
      if (await this.db.selectFrom("ad_views").select("tx").where("network", "=", network).where("tx", "=", tx).executeTakeFirst()) return;
      await this.change(player, ({ camp, now }) => {
        if (!grantView(camp, now, this.pace, this.settings.get("quang_cao"))) return;
        // Tướng đang ở ngoài hoặc bị bắt thì chỉ nhận thưởng thường.
        const hurt = (Object.keys(camp.leaders.owned) as General[]).find((g) => g === general);
        if (hurt && !leadersOut(player).includes(hurt) && camp.leaders.owned[hurt]!.heldUntil <= now) aidLeader(camp, hurt, now);
      }, {
        why: "quang_cao", detail: { mang: network, ma: tx },
        // Cột flames còn từ lúc quảng cáo tặng Lửa Thiêng, nay luôn là 0. Số tài nguyên được cộng nằm trong sổ của cải.
        write: async (trx) => { await trx.insertInto("ad_views").values({ network, tx, player_id: playerId, flames: 0, at: new Date() }).execute(); },
      });
    });
  }

  /** Tên công khai, thẻ và mã lệnh phải cùng được ghi hoặc cùng bị hủy. */
  rename(playerId: string, commandId: string, raw: string, previous: string): Promise<void> {
    const player = this.players.get(playerId)!;
    return this.enqueue(player, async () => {
      if (await this.db.selectFrom("commands").select("id").where("player_id", "=", playerId).where("id", "=", commandId).executeTakeFirst()) return;
      const checked = Nickname.safeParse(raw);
      if (!checked.success) throw new CommandError(checked.error.issues[0]!.message);
      const nickname = checked.data;
      if (previous !== player.name) throw new CommandError("Biệt danh đã thay đổi trên thiết bị khác. Hãy kiểm tra lại.");
      if (nickname.toLowerCase() === player.name.toLowerCase()) throw new CommandError("Bạn đang dùng biệt danh này.");
      const { name } = await this.db.selectFrom("accounts").select("name").where("id", "=", playerId).executeTakeFirstOrThrow();
      if (nickname.toLowerCase() === name.normalize("NFC").toLowerCase()) throw new CommandError("Biệt danh không được trùng tên đăng nhập. Bạn chọn tên khác nhé.");
      try {
        await this.change(player, ({ camp: { flames } }) => {
          if (flames.renamed) {
            if (flames.renameCards < 1) throw new CommandError("Bạn cần 1 Thẻ đổi tên.");
            flames.renameCards--;
          }
          flames.renamed = true;
        }, {
          commandId, why: "rename", detail: { the: player.state.flames.renamed ? 1 : 0 },
          write: async (tx) => { await tx.updateTable("accounts").set({ nickname }).where("id", "=", playerId).executeTakeFirstOrThrow(); },
        });
      } catch (error) {
        if ((error as { constraint?: string }).constraint === "accounts_nickname_key") throw new CommandError("Biệt danh này đã có người dùng.");
        throw error;
      }
      player.name = nickname;
      player.version++;
      for (const unit of player.units.values()) unit.version++;
      this.sendTo(playerId, { t: "renamed", name: nickname });
      this.alliances.tell(this.alliances.of(playerId));
      this.chat.renamed(playerId);
    });
  }

  // ---------------------------------------------------------------- Lệnh

  /** Lệnh chỉ đụng tới trại: xây, luyện, chữa, học, nhận thưởng. */
  async order(playerId: string, order: CampOrder): Promise<void> {
    const { t: why, id: commandId, ...detail } = order;
    await this.command(playerId, commandId, { why, detail }, (draft, player) => applyOrder(draft.camp, order, player.origin, {
      study: this.alliances.boost(playerId, "nghien_cuu", player.camp), train: this.alliances.boost(playerId, "luyen_binh", player.camp),
    }, {
      faction: player.faction, now: draft.now, pace: this.pace, opensAt: this.regionalsAt, seaOpensAt: this.sites.ringOpensAt.bien_vien, worldDay: worldDay(draft.now, this.openedAt, this.pace), busy: leadersOut(player, draft.removed),
      event: this.eventFor(player, draft.now), zone: zoneOf(ringAt(player.camp.x, player.camp.y)),
      severity: this.settings.get("thien_tai").muc, exemptDays: this.settings.get("thien_tai").mien_ngay,
      flags: this.alliances.liveOf(playerId, draft.now).map((f) => regionAt(f.x, f.y)),
    }));
  }

  /** Đợt thiên tai sắp tới, nhìn từ vùng đang đặt trại. */
  private eventFor({ camp }: Player, now: number) {
    const next = this.nature.next(now);
    return next && localEvent(next, regionAt(camp.x, camp.y));
  }

  dispatch(playerId: string, commandId: string, troops: Troops, x: number, y: number, goal?: Goal): Promise<void> {
    return this.command(playerId, commandId, { why: "dispatch", detail: { quan: troops, x, y, ...goal } }, (draft, player) => {
      this.depart(draft, player, troops, x, y, goal);
    });
  }

  /** Cho một đạo rời trại. */
  private depart(draft: Draft, player: Player, troops: Troops, x: number, y: number, goal?: Goal): void {
    const { camp } = draft;
    requireTroops(camp, troops);
    if (camp.war.occupied && !goal?.siege) throw new CommandError("Trại đang bị chiếm. Quân chỉ ra được để giải vây.");
    const { armies, capacity } = campRow(camp);
    // Quân bộ đang ở trên thuyền vẫn tính là một đạo.
    const out = [...player.units.values()].reduce((n, { id, army }) => n + (army && !army.garrison && !draft.removed.has(id) ? (army.cargo ? (army.ferry ? 1 : 2) : army.ferry ? 0 : 1) : 0), 0);
    if (out >= armies) throw new CommandError(`Bạn chỉ đưa được ${armies} đạo quân ra ngoài cùng lúc. Nâng Bậc Trại để có thêm đạo.`);
    if (!countTroops(troops) && !goal?.leaders) throw new CommandError("Hãy chọn lính hoặc chọn một tướng đi một mình.");
    if (countTroops(troops) > capacity) throw new CommandError(`Mỗi đạo chỉ mang được ${capacity} lính.`);
    const problem = squadProblem(troops);
    if (problem) throw new CommandError(problem);
    const leaders = this.requireLeaders(player, camp, goal?.leaders, draft.now, draft.removed);

    const at: Point = isFleet(troops) ? this.berthFor(player, [x, y], draft.now) : [player.camp.x + 0.5, player.camp.y + 2.5];
    const army: StoredArmy = { troops: { ...troops }, wounded: {}, task: { kind: "hold" }, load: null, food: 0, vigor: fullMeter(draft.now), ...(leaders && { leaders }) };
    const march = this.sendArmy(player, draft, army, at, x, y, goal);
    addTroops(camp.troops, troops, -1);
    camp.away += countTroops(troops);
    camp.stats.armiesOut = Math.max(camp.stats.armiesOut, out + 1);
    const id = randomUUID();
    draft.units.set(id, { id, kind: "army", x: at[0], y: at[1], march, army });
  }

  march(playerId: string, commandId: string, unitId: string, x: number, y: number, goal?: Goal): Promise<void> {
    return this.command(playerId, commandId, { why: "march", detail: { dao: unitId, x, y, ...goal } }, (draft, player) => {
      const unit = this.draftUnit(draft, player, unitId);
      const at: Point = [unit.x, unit.y];
      if (unit.army) {
        this.requireFree(unit.army);
        this.bosses.leave(unit.army, draft.now);
        this.settleToll(draft, player, unit);
        const { army } = unit;
        unit.march = this.sendArmy(player, draft, army, at, x, y, goal);
        // Đang mang hàng về vẫn quay sang đánh được, còn việc khác thì phải về cất trước.
        if (army.load && !ATTACKS.has(army.task.kind) && !goal?.siege) throw new CommandError("Đạo này đang mang tài nguyên. Hãy cho về trại trước.");
      } else {
        unit.march = createMarch(this.scoutPath(player, at, [x + 0.5, y + 0.5]), UNIT_STATS.scout.speed * marchPace(this.pace), draft.now);
      }
    });
  }

  /** Bay tới phần mây gần nhất rồi đi sâu thêm một đoạn, để mỗi lần bấm mở được một vệt dài. Chỗ trinh sát khác đang tới thì để trinh sát đó dò. */
  explore(playerId: string, commandId: string, unitId: string): Promise<void> {
    return this.command(playerId, commandId, { why: "explore", detail: { dao: unitId } }, (draft, player) => {
      const unit = this.draftUnit(draft, player, unitId);
      if (unit.army) throw new CommandError("Chỉ trinh sát mới đi dò mây được.");
      const at: Point = [unit.x, unit.y];
      const taken = [...player.units.values()].flatMap((u) => (u.id !== unitId && u.kind === "scout" && u.march ? [u.march.path.at(-1)!] : []));
      const through = this.passes.crossing(player, at, { leaving: true });
      // Mây bị vực chắn đường thẳng thì để người chơi tự bấm chỗ dò.
      const shut = (cx: number, cy: number) => !clearLine(at, [(cx + 0.5) * FOG_CELL, (cy + 0.5) * FOG_CELL], through);
      const known = (cx: number, cy: number) => player.explored.hasCell(cx, cy) || shut(cx, cy) || taken.some(([x, y]) => Math.hypot((cx + 0.5) * FOG_CELL - x, (cy + 0.5) * FOG_CELL - y) < EXPLORE.apart);
      const near = nearestFog(at, START_RADIUS, known);
      if (!near) throw new CommandError("Không còn chỗ mây nào để dò.");
      const share = 1 + EXPLORE.deeper / Math.max(1, Math.hypot(near[0] - at[0], near[1] - at[1]));
      const deep: Point = [at[0] + (near[0] - at[0]) * share, at[1] + (near[1] - at[1]) * share];
      const goal = Math.hypot(...deep) < START_RADIUS && !known(Math.floor(deep[0] / FOG_CELL), Math.floor(deep[1] / FOG_CELL)) ? deep : near;
      unit.march = createMarch(this.scoutPath(player, at, goal), UNIT_STATS.scout.speed * marchPace(this.pace), draft.now);
    });
  }

  halt(playerId: string, commandId: string, unitId: string): Promise<void> {
    return this.command(playerId, commandId, { why: "stop", detail: { dao: unitId } }, (draft, player) => {
      const unit = this.draftUnit(draft, player, unitId);
      unit.march = null;
      if (!unit.army) return;
      this.requireFree(unit.army);
      this.bosses.leave(unit.army, draft.now);
      this.settleToll(draft, player, unit);
      unit.army.task = { kind: "hold" };
    });
  }

  recall(playerId: string, commandId: string, unitId: string): Promise<void> {
    return this.command(playerId, commandId, { why: "recall", detail: { dao: unitId } }, (draft, player) => {
      const unit = this.draftUnit(draft, player, unitId);
      if (!unit.army) throw new CommandError("Chỉ đạo quân mới cần gọi về trại.");
      if (unit.army.ferry) {
        if (unit.army.ferry.readyAt > draft.now) throw new CommandError("Thuyền này chưa đóng xong.");
        const at: Point = [unit.x, unit.y];
        const wharf = this.ferries.of(player.id);
        const berth = wharf ? this.ferries.berth(wharf.x, wharf.y) : this.nearestBerth(player, at);
        if (!berth) throw new CommandError("Hiện không có ô nước để cập Bến Chở Quân.");
        unit.march = this.ferryMarch(player, unit.army, at, berth, draft.now);
        unit.army.task = { kind: "return" };
        return;
      }
      if (unit.army.garrison) this.requireFree(unit.army);
      const { task } = unit.army;
      if (task.kind === "duel") throw new CommandError("Trận đã bắt đầu, không rút được nữa.");
      if (task.kind === "fight" && task.until !== null && task.until > draft.now) this.quitHunt(draft, player, unit);
      else if (task.kind === "fight" && task.until !== null) throw new CommandError("Trận đã ngã ngũ.");
      if (task.kind === "gather" && task.until !== null) this.harvest(draft, unit.army);
      delete unit.army.base;
      this.goHome(draft, player, unit);
    });
  }

  skip(playerId: string, commandId: string, unitId: string): Promise<void> {
    return this.command(playerId, commandId, { why: "skip", detail: { dao: unitId } }, (draft, player) => {
      const unit = this.draftUnit(draft, player, unitId);
      const task = unit.army?.task;
      if (task?.kind !== "fight" || task.until === null) throw new CommandError("Đạo này không đang đánh thú.");
      task.until = draft.now;
    });
  }

  /** Xem nhanh gấp đôi: co cả phần đã diễn lẫn phần còn lại, nên hình không nhảy cóc. Thắng thua đã tính xong từ lúc vào trận. */
  hurry(playerId: string, commandId: string, unitId: string): Promise<void> {
    return this.command(playerId, commandId, { why: "hurry", detail: { dao: unitId } }, (draft, player) => {
      const unit = this.draftUnit(draft, player, unitId);
      const task = unit.army?.task;
      if (task?.kind !== "fight" || task.until === null || task.since === null) throw new CommandError("Đạo này không đang đánh thú.");
      task.since = draft.now - Math.round((draft.now - task.since) / 2);
      task.until = draft.now + Math.round(Math.max(0, task.until - draft.now) / 2);
    });
  }

  /** Đạo quân bộ đứng cạnh bờ lên một đoàn thuyền của mình đậu gần đó. */
  board(playerId: string, commandId: string, unitId: string, fleetId: string): Promise<void> {
    return this.command(playerId, commandId, { why: "board", detail: { dao: unitId, thuyen: fleetId } }, (draft, player) => {
      const unit = this.draftUnit(draft, player, unitId);
      const fleet = this.draftUnit(draft, player, fleetId);
      const { army } = unit;
      const ferry = fleet.army?.ferry;
      if (!army || !fleet.army || army.ferry || isFleet(army.troops) || isAirborne(army.troops) || !(ferry || (isAirborne(fleet.army.troops) && cargoRoom(fleet.army.troops)))) throw new CommandError("Chỉ quân bộ lên được Thuyền Chở Quân hoặc giỏ Bồ Nông.");
      if (ferry && ferry.readyAt > draft.now) throw new CommandError("Thuyền này chưa đóng xong.");
      if (!countTroops(army.troops) && !countTroops(army.wounded)) throw new CommandError("Tướng đi một mình chưa lên thuyền được. Hãy cho đi cùng quân.");
      for (const { army, march } of [unit, fleet]) {
        this.requireFree(army!);
        if (march) throw new CommandError("Cả hai bên phải đứng yên thì quân mới lên được.");
      }
      if (Math.hypot(unit.x - fleet.x, unit.y - fleet.y) > NAVY.reach + 1) throw new CommandError(`Quân phải đứng trong vòng ${NAVY.reach} ô.`);
      if (army.load) throw new CommandError("Đạo này đang mang tài nguyên. Hãy cho về trại trước.");
      if (fleet.army.cargo) throw new CommandError("Đoàn này đã chở một đạo rồi.");
      const { troops, wounded, leaders } = army;
      const count = countTroops(troops) + countTroops(wounded);
      const room = cargoRoom(fleet.army.troops, fleet.army.leaders);
      if (!ferry && count > room) throw new CommandError(`Đoàn này chỉ chở được ${room} lính.`);
      fleet.army.cargo = { troops, wounded, ...(leaders && { leaders }) };
      fleet.army.food += army.food;
      draft.units.delete(unit.id);
      draft.removed.add(unit.id);
      if (ferry) draft.ferryTransfer = {
        kind: "board", unitId: unit.id, branch: mainBranch(army),
        ...(leaders && { chief: leaders.chief }),
        from: { x: unit.x, y: unit.y }, to: { x: fleet.x, y: fleet.y },
      };
    });
  }

  /** Quân bộ trên thuyền đổ xuống một ô đất sát chỗ thuyền đậu, thành một đạo riêng. */
  land(playerId: string, commandId: string, fleetId: string, x: number, y: number): Promise<void> {
    return this.command(playerId, commandId, { why: "land", detail: { thuyen: fleetId, x, y } }, (draft, player) => {
      const fleet = this.draftUnit(draft, player, fleetId);
      const { army, march } = fleet;
      if (!army?.cargo) throw new CommandError("Đoàn này không chở quân.");
      this.requireFree(army);
      if (march) throw new CommandError("Phải dừng lại thì quân mới xuống được.");
      if (Math.hypot(x + 0.5 - fleet.x, y + 0.5 - fleet.y) > NAVY.reach + 1) throw new CommandError(`Chỉ đổ quân được trong vòng ${NAVY.reach} ô quanh chỗ đậu.`);
      if (isAirborne({ ...army.troops, ...army.wounded })) {
        if (!isWarLand(x, y)) throw new CommandError("Chỉ thả quân xuống được ở vùng giữa.");
        for (const { camp: other } of this.players.values()) if (other !== player.camp && Math.hypot(other.x - x, other.y - y) < AIR.dropGap) throw new CommandError("Không thả quân vào sát rào trại được.");
      }
      if (!this.terrain.passable(x, y)) throw new CommandError("Quân không đứng được ở đây.");
      // Đi lạch là để khỏi phải qua ải, nên đổ quân từ thuyền chở quân không xét ải.
      this.requireOpen(x, y, draft.now, army.ferry ? undefined : player);
      const { cargo } = army;
      const food = (army.food * cargoCount(army)) / (cargoCount(army) + countTroops(army.troops) + countTroops(army.wounded));
      army.food -= food;
      delete army.cargo;
      if (army.ferry) army.ferry = { hp: army.ferry.hp, max: army.ferry.max, readyAt: army.ferry.readyAt };
      const id = randomUUID();
      const landed: StoredArmy = { ...cargo, ...(army.ferry && { crossed: true }), task: { kind: "hold" }, load: null, food, vigor: steer(army.vigor, vigorRate({ recover: vigorRecovery(draft.camp) }, this.pace), draft.now, this.pace) };
      draft.units.set(id, { id, kind: "army", x: x + 0.5, y: y + 0.5, march: null, army: landed });
      if (army.ferry) draft.ferryTransfer = {
        kind: "land", unitId: id, branch: mainBranch(landed),
        ...(cargo.leaders && { chief: cargo.leaders.chief }),
        from: { x: fleet.x, y: fleet.y }, to: { x: x + 0.5, y: y + 0.5 },
      };
    });
  }

  private requireLeaders(player: Player, camp: CampState, leaders: Lead | undefined, now: number, back: ReadonlySet<string> = new Set()): Lead | undefined {
    if (!leaders) return undefined;
    const { chief, deputy } = leaders;
    if (chief === deputy) throw new CommandError("Tướng chính và phó tướng phải là hai người.");
    for (const general of deputy ? [chief, deputy] : [chief]) {
      const busy = leaderBusy(camp, general, leadersOut(player, back), now, this.pace);
      if (busy) throw new CommandError(busy);
    }
    return { chief, ...(deputy && { deputy }) };
  }

  /** Mọi thay đổi trong trại và đội quân đi qua đây: tính tới hiện tại, sửa trên bản nháp, ghi, rồi mới áp dụng. */
  private command(playerId: string, commandId: string, reason: Reason, plan: (draft: Draft, player: Player) => void): Promise<void> {
    const player = this.players.get(playerId)!;
    return this.enqueue(player, async () => {
      const done = await this.db.selectFrom("commands").select("id")
        .where("player_id", "=", playerId).where("id", "=", commandId).executeTakeFirst();
      if (done) return;
      await this.change(player, plan, { ...reason, commandId });
    });
  }

  /** Lệnh đụng tới nhiều người hoặc tới liên minh. `act` chạy khi mọi người liên quan đã được giữ lượt. */
  councilCommand(playerId: string, commandId: string, act: (player: Player) => Promise<void>): Promise<void> {
    return this.inCouncil(async () => {
      const done = await this.db.selectFrom("commands").select("id")
        .where("player_id", "=", playerId).where("id", "=", commandId).executeTakeFirst();
      if (!done) await act(this.players.get(playerId)!);
    });
  }

  inCouncil<T>(work: () => Promise<T>): Promise<T> {
    const result = this.council.then(work);
    this.council = result.catch(() => {});
    return result;
  }

  /** Giữ lượt của nhiều người rồi mới làm. Chỉ được gọi từ trong inCouncil. */
  holding<T>(players: readonly Player[], work: () => Promise<T>): Promise<T> {
    const [first, ...rest] = players;
    return first ? this.enqueue(first, () => this.holding(rest, work)) : work();
  }

  change(player: Player, plan: (draft: Draft, player: Player) => void, options: ChangeOptions): Promise<void> {
    return this.changeMany([player], ([draft]) => plan(draft!, player), options);
  }

  /** Thay đổi nhiều người trong một giao dịch: hoặc tất cả cùng đổi, hoặc không ai đổi. Phải đang giữ lượt của tất cả. */
  async changeMany(players: readonly Player[], plan: (drafts: Draft[]) => void, { commandId, write, ...reason }: ChangeOptions): Promise<void> {
    const now = Date.now();
    const old = players.map((player) => this.ledger.count(player, player.state));
    const drafts = players.map((player): Draft => {
      const draft: Draft = { now, camp: structuredClone(player.state), units: new Map(), removed: new Set(), sites: [], founded: [], struck: new Set(), reports: [], battles: [], before: player.units, bossEvents: [], alarms: [], income: [] };
      const gone = countTroops(settle(draft.camp, now, this.isOnline(player), this.pace));
      if (gone) draft.reports.push({ id: randomUUID(), at: now, ...player.camp, kind: "note", text: `Hết thức ăn mà lính nhiều hơn dân, nên ${gone} lính đã về làm dân.` });
      const { week, dead } = player.state.nature;
      const died = draft.camp.nature.dead - (draft.camp.nature.week === week ? dead : 0);
      if (died > 0) draft.reports.push({ id: randomUUID(), at: now, ...player.camp, kind: "note", text: `${died} lính ốm không qua khỏi. Những người còn lại đã khỏe và quay về đội.` });
      return draft;
    });
    const settled = players.map((player, i) => this.ledger.count(player, drafts[i]!.camp));
    plan(drafts);
    players.forEach((player, i) => this.steerMeters(drafts[i]!, player));
    const scouted = players.map((player, i) => {
      drafts[i]!.camp.stats.scouted += player.scouted;
      tally(drafts[i]!.camp, "scouted", player.scouted);
      return player.scouted;
    });
    const entries = this.ledger.entries(players, drafts, old, settled, reason, commandId);
    const explored = players.map((player) => player.explored.takeDirty());
    try {
      await this.db.transaction().execute(async (tx) => {
        if (commandId) await tx.insertInto("commands").values({ player_id: players[0]!.id, id: commandId }).execute();
        for (const [i, player] of players.entries()) await writeDraft(tx, player.id, drafts[i]!, explored[i]!);
        await entries.write(tx);
        await write?.(tx);
      });
    } catch (error) {
      players.forEach((player, i) => player.explored.markDirty(explored[i]!));
      throw error;
    }
    entries.done();
    players.forEach((player, i) => {
      player.scouted -= scouted[i]!;
      this.applyDraft(player, drafts[i]!);
    });
  }

  /** Sức quân và máu tướng tăng hay giảm tùy đang ở đâu. Tính lại ở một chỗ này sau mọi thay đổi, nên không lệnh nào phải tự nhớ. */
  private steerMeters(draft: Draft, player: Player): void {
    const { camp, now } = draft;
    const outside = new Map<General, { rate: number; from: number }>();
    const units = [...[...player.units.values()].filter((u) => !draft.units.has(u.id)), ...draft.units.values()].filter((u) => !draft.removed.has(u.id));
    for (const { id, army, march } of units) {
      if (!army) continue;
      const from = army.task.kind === "rest" && !march ? army.task.since : null;
      if (draft.units.has(id)) army.vigor = steer(army.vigor, vigorRate(exertion(army, march, from !== null, now, vigorRecovery(camp)), this.pace), now, this.pace, from ?? now);
      for (const lead of [army.leaders, army.cargo?.leaders]) for (const g of lead ? [lead.chief, lead.deputy] : []) if (g) outside.set(g, { rate: from === null ? 0 : LEADER_HP.campPerHour, from: from ?? now });
    }
    for (const [general, own] of Object.entries(camp.leaders.owned) as [General, NonNullable<CampState["leaders"]["owned"][General]>][]) {
      const { rate, from } = outside.get(general) ?? { rate: LEADER_HP.homePerHour, from: now };
      own.hp = steer(own.hp, rate, now, this.pace, from);
    }
  }

  private applyDraft(player: Player, draft: Draft): void {
    // Người khác nhìn vào trại thấy Bậc Trại và khiên, nên hai thứ này đổi thì phải báo lại.
    if (marksOf(player.state) !== marksOf(draft.camp) || safeUntil(player.state.war) !== safeUntil(draft.camp.war)) player.version++;
    // Việc mới, việc hủy, việc xong sớm hay vừa được giúp: đồng minh cần số mới để nút Giúp sáng tắt đúng.
    const jobsChanged = jobsKey(player.state) !== jobsKey(draft.camp);
    player.state = draft.camp;
    if (jobsChanged) this.alliances.tellSoon(this.alliances.of(player.id));
    for (const { site, taken, backAt } of draft.sites) this.sites.take(site, taken, backAt, draft.now);
    for (const outpost of draft.founded) {
      this.outposts.add(outpost);
      this.reveal(player, outpost.x, outpost.y, OUTPOST.vision);
    }
    for (const id of draft.struck) this.outposts.remove(id);
    if (draft.wharf !== undefined) {
      this.ferries.apply(player.id, draft.wharf);
      if (draft.wharf) this.reveal(player, draft.wharf.x, draft.wharf.y, OUTPOST.vision);
    }
    if (draft.founded.length || draft.struck.size) this.sendTo(player.id, { t: "outposts", outposts: this.outposts.view(player.id) });
    for (const change of draft.units.values()) {
      if (draft.removed.has(change.id)) continue;
      const unit = player.units.get(change.id) ?? this.addUnit(player, change);
      const sameMarch = unit.march === change.march;
      Object.assign(unit, change, { busy: false }, sameMarch ? {} : { revealedUntil: change.march?.departAt ?? 0, opened: 0 });
      unit.version++;
      this.sendTo(player.id, { t: "unit", unit: ownUnit(unit) });
      this.releaseSites(unit.id, change.army);
    }
    for (const id of draft.removed) {
      player.units.delete(id);
      this.releaseSites(id, null);
      this.sendTo(player.id, { t: "unitGone", id });
    }
    if (draft.ferryTransfer) this.sendTo(player.id, { t: "ferryTransfer", transfer: draft.ferryTransfer });
    this.showSites(draft.sites.map((s) => s.site));
    for (const { site } of draft.sites) {
      if (site.content.kind !== "beast" || !site.content.band) continue;
      this.spiral.routed(site.content.band);
      this.sites.remove(site);
    }
    for (const report of draft.reports) {
      player.reports = [report, ...player.reports].slice(0, KEEP_REPORTS);
      this.sendTo(player.id, { t: "report", report });
      if (report.kind === "battle" && report.won) this.ranks.hunted(player.id, report.level, report.at);
    }
    this.sendTo(player.id, { t: "camp", camp: player.state });
    for (const alarm of draft.alarms) this.alliances.alarm(alarm).catch(logError);
    if (draft.income.length) this.alliances.income = true;
  }

  /** Bản nháp của một đội, đứng ở vị trí hiện tại. */
  draftUnit(draft: Draft, player: Player, unitId: string): UnitChange {
    const unit = player.units.get(unitId);
    if (!unit) throw new CommandError("Không tìm thấy đội quân này.");
    this.revealAlong(player, unit, draft.now);
    const [x, y] = this.position(unit, draft.now);
    const change: UnitChange = { id: unit.id, kind: unit.kind, x, y, march: unit.march, army: structuredClone(unit.army) };
    if (change.army) tendWounded(change.army, draft.camp, draft.now, this.pace);
    draft.units.set(unit.id, change);
    return change;
  }

  // ---------------------------------------------------------------- Biển rút

  /** Đoàn thuyền này đang đậu ở bến của phe mình. */
  atBerth(player: Player, { x, y, march }: Unit): boolean {
    const [bx, by] = this.nearestBerth(player, [x, y]);
    return !march && Math.hypot(bx + 0.5 - x, by + 0.5 - y) <= 3;
  }

  /** Gửi lại địa hình vùng giữa cho những ai đã khám phá nó, sau khi nước rút hoặc dâng. */
  redrawMiddle(): void {
    const reach = RING.day_can.outer / FOG_CELL + 1;
    for (const session of this.sessions.values()) {
      const cells = [...session.sentCells].map((key): Cell => { const [cx, cy] = key.split(","); return [Number(cx), Number(cy)]; })
        .filter(([cx, cy]) => Math.hypot(cx, cy) <= reach);
      for (const [cx, cy] of cells) session.sentCells.delete(`${cx},${cy}`);
      this.sendCells(session, cells);
    }
  }

  /** Nước vừa đổi chỗ: thuyền mắc cạn được đẩy ra nước, quân bộ dưới nước lên bờ gần nhất. Không ai mất gì. */
  async clearWater(): Promise<void> {
    for (const outpost of [...this.outposts.each()]) {
      if (this.stands(outpost.sea === true, outpost.x, outpost.y)) continue;
      const owner = this.players.get(outpost.owner)!;
      await this.enqueue(owner, () => this.change(owner, (draft) => {
        draft.struck.add(outpost.id);
        draft.reports.push({ id: randomUUID(), at: draft.now, x: outpost.x, y: outpost.y, kind: "note", text: outpost.sea ? "Nước rút, trại nổi ở đây đã mắc cạn và vỡ mất." : "Nước dâng, doanh trại ở đây đã bị ngập mất." });
      }, { why: "nuoc_dang" })).catch(logError);
    }
    for (const player of this.players.values()) {
      for (const { id } of [...player.units.values()]) {
        await this.enqueue(player, async () => {
          const unit = player.units.get(id);
          if (!unit?.army || isAirborne({ ...unit.army.troops, ...unit.army.wounded }) || unit.army.task.kind === "duel" || !this.isStranded(unit, Date.now())) return;
          await this.change(player, (draft) => {
            const change = this.draftUnit(draft, player, id);
            const army = change.army!;
            const { task } = army;
            const fleet = afloat(army);
            if (!this.stands(fleet, change.x, change.y)) {
              const spot = this.terrain.nearest(Math.floor(change.x), Math.floor(change.y), (x, y) => this.stands(fleet, x, y), RING.day_can.outer)
                ?? (fleet ? this.nearestBerth(player, [change.x, change.y]) : [player.camp.x, player.camp.y + 2] as const);
              Object.assign(change, { x: spot[0] + 0.5, y: spot[1] + 0.5 });
            }
            if (task.kind === "gather" && task.until !== null) this.harvest(draft, army);
            draft.reports.push(this.note(draft, change, fleet ? "Nước rút, đoàn thuyền đã lùi ra chỗ còn sâu và đang quay về bến." : "Nước dâng, đạo quân đã lên bờ và đang quay về trại."));
            this.goHome(draft, player, change);
          }, { why: "nuoc_dang" });
        }).catch(logError);
      }
    }
  }
  private stands = (fleet: boolean, x: number, y: number) => {
    const [tx, ty] = [Math.floor(x), Math.floor(y)];
    return fleet ? this.terrain.onSea(tx, ty) : this.terrain.passable(tx, ty);
  };
  /** Đang đứng sai chỗ, hoặc đoạn đường còn lại có chỗ không đi được nữa. */
  private isStranded(unit: Unit, now: number): boolean {
    const fleet = afloat(unit.army!);
    if (!this.stands(fleet, ...this.position(unit, now))) return true;
    if (!unit.march) return false;
    const { departAt, arriveAt } = unit.march;
    const steps = 200;
    for (let i = 0; i <= steps; i++) {
      const at = departAt + ((arriveAt - departAt) * i) / steps;
      if (at <= now) continue;
      const { x, y } = marchAt(unit.march, at);
      // Đường men theo mép nước được phép lệch một ô.
      if (this.terrain.nearest(Math.floor(x), Math.floor(y), (tx, ty) => this.stands(fleet, tx, ty), 1) === null) return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- Đạo quân

  /** Những ô mà đạo này đi được trong phần đất đã khám phá. */
  private walk = (player: Player, army: StoredArmy, from: Point, leaving = false) => {
    const all = { ...army.troops, ...army.wounded };
    const fleet = afloat(army);
    // Thuyền chở quân đi theo lạch, không xét ải.
    const through = army.ferry ? () => true : this.passes.crossing(player, from, { fleet, leaving });
    // Đội bay qua được mọi địa hình, chỉ không qua được vực. Mây không chặn đường ai: đi tới đâu mở tới đó.
    if (isAirborne(all)) return through;
    const ok = fleet ? (x: number, y: number) => this.terrain.onSea(x, y) : (x: number, y: number) => this.terrain.passable(x, y);
    return (x: number, y: number) => ok(x, y) && through(x, y);
  };

  /** Đường bộ tới chỗ ai cũng biết (ải, trùm): không cần mở mây, nhưng vẫn phải qua cửa ải. */
  private openWalk(player: Player, from: Point, leaving = false) {
    const through = this.passes.crossing(player, from, { leaving });
    return (x: number, y: number) => this.terrain.passable(x, y) && through(x, y);
  }

  /** Đường của trinh sát: bay thẳng, gặp vực thì vòng qua cửa ải. Ải nào cũng bay qua được, kể cả chưa phá. */
  private scoutPath(player: Player, from: Point, to: Point): Point[] {
    const through = this.passes.crossing(player, from, { leaving: true });
    if (clearLine(from, to, through)) return [from, to];
    const path = findPath(from, [Math.floor(to[0]), Math.floor(to[1])], through, FAR_VISITED);
    if (!path) throw new CommandError("Vực Độc chắn lối. Chỉ vào được qua cửa ải mà bạn đã được qua.");
    return path;
  }

  /** Chỗ thuyền đậu ở Bến Thuyền gần nhất của phe mình. */
  private nearestBerth(player: Player, [x, y]: Point): readonly [number, number] {
    const away = (at: readonly [number, number]) => Math.hypot(at[0] - x, at[1] - y);
    return this.terrain.docks.filter((d) => d.faction === player.faction).map((d) => d.berth).sort((a, b) => away(a) - away(b))[0]!;
  }
  private berthFor(player: Player, to: Point, now: number): Point {
    const [x, y] = this.nearestBerth(player, to);
    this.requireOpen(x, y, now, player);
    return [x + 0.5, y + 0.5];
  }

  /** Chọn việc theo thứ nằm ở chỗ đến, rồi tìm đường tới đó. */
  private sendArmy(player: Player, draft: Draft, army: StoredArmy, at: Point, x: number, y: number, { raid, plunder, siege, boss, leaders, found }: Goal = {}): March {
    const { camp, now } = draft;
    const fleet = isFleet({ ...army.troops, ...army.wounded });
    if (army.ferry) return this.sail(player, army, at, x, y, now);
    // Thuyền chở quân không đánh bằng lệnh: chiến thuyền cứ kéo tới gần là bắt được.
    if (raid && this.ownerOf(raid)?.unit.army?.ferry) raid = undefined;
    const solo = isSolo(army);
    const air = isAirborne({ ...army.troops, ...army.wounded });
    if (solo && (siege || boss)) throw new CommandError(boss ? "Đánh trùm phải có lính đi cùng tướng." : "Vây và giữ rào trại phải có lính đi cùng tướng.");
    if (boss) {
      const aimed = this.bosses.aim(player, army, boss, now);
      // Trùm ở vành trong thì cũng phải qua được ải mới đưa quân tới.
      this.requireOpen(Math.floor(aimed.spot[0]), Math.floor(aimed.spot[1]), now, player);
      return this.sendToBoss(player, army, at, aimed, now);
    }
    const gate = !raid && !plunder && !siege && !found ? this.passes.at(player.faction, x, y) : undefined;
    if (gate) {
      // Cả phe đều biết đường tới ải của mình, nên không cần mở mây trước.
      this.requireOpen(x, y, now, player);
      army.task = this.passes.aim(player, army, gate);
      const path = findPath(at, [x, y], this.openWalk(player, at), FAR_VISITED);
      if (!path) throw new CommandError("Vực Độc chắn lối. Hãy phá ải vòng ngoài trước.");
      const speed = this.armySpeed(player, army, now, false);
      return this.armyMarch(camp, army, path, leaders ? this.rush(camp, leaders, army.troops, path, speed) : speed, now);
    }
    if (air && siege) throw new CommandError(AIR_REFUSAL.siege);
    if (air) this.requireFlight(player, army, x, y, now);
    if (fleet && siege) throw new CommandError("Thuyền không tới được rào trại. Hãy chở quân bộ tới.");
    const joined = siege && this.sieges.join(player, siege.id, siege.face);
    if (joined) [x, y] = facePoint(this.players.get(joined.siege.owner)!.camp, siege!.face);
    const loot = plunder ? this.aimCamp(player, army, plunder, at, now) : undefined;
    if (loot) [x, y] = loot.spot;
    // Bấm vào mây là đi dò: tới đó đóng quân, không tự đánh hay thu thập thứ mình chưa thấy.
    const blind = !player.explored.hasTile(x, y);
    if (blind && (raid || plunder || siege || found)) throw new CommandError("Chỗ này còn mây che. Hãy đi dò trước.");
    if (blind && !air) {
      const fits = (tx: number, ty: number) => (fleet ? this.terrain.onSea(tx, ty) : this.terrain.passable(tx, ty));
      // Trúng biển hay núi rộng, hoặc ngoài rìa đất, thì lùi dần về phía quân đang đứng.
      const span = Math.hypot(at[0] - x, at[1] - y);
      for (let back = 0; back <= span; back += FOG_SNAP) {
        const share = span ? back / span : 0;
        const near = this.terrain.nearest(Math.round(x + (at[0] - x) * share), Math.round(y + (at[1] - y) * share), fits, FOG_SNAP);
        if (near) {
          [x, y] = near;
          break;
        }
      }
    }
    const aim = raid && this.aimAt(player, army, raid, x, y, now);
    if (fleet && aim && !this.terrain.onSea(x, y)) [x, y] = this.shoreSpot(player, Math.max(shoreReach(army.troops), isAirborne(this.ownerOf(raid!)!.unit.army!.troops) ? NAVY.reach : 0), x, y);
    if (!fleet && !air && aim && this.terrain.onSea(x, y) && !this.terrain.passable(x, y)) [x, y] = this.landSpot(player, x, y);
    if (fleet && !this.terrain.onSea(x, y)) throw new CommandError("Thuyền chỉ đi được trên Biển Sâu và các con lạch.");
    // Đạo đã ở sẵn trong vành này, ví dụ vừa được thuyền đổ xuống, thì không bị đòi ải nữa.
    const ring = ringAt(x, y);
    const inside = ring !== null && Math.hypot(at[0], at[1]) < PASS.radius[ring] - BARRIER.half;
    this.requireOpen(x, y, now, inside ? undefined : player, fleet);
    if (!fleet && !air && !this.terrain.passable(x, y)) throw new CommandError("Quân không đứng được ở đây.");
    const site = blind ? undefined : this.sites.get(siteId(x, y));
    const flag = blind ? undefined : this.alliances.flagAt(x, y);
    const outpost = blind || joined || aim || loot ? undefined : this.outposts.at(x, y);
    const wharf = blind || joined || aim || loot || outpost || fleet || air ? undefined : this.ferries.at(x, y);
    const own = outpost?.owner === player.id;
    if (!solo && !countTroops(army.troops) && !own) throw new CommandError("Cả đạo đều bị thương. Hãy cho về trại hoặc doanh trại để chữa.");
    delete army.fled;
    army.task = { kind: "hold" };
    if (air && !aim) {
      if (flag) throw new CommandError(AIR_REFUSAL.flag);
      if (found || (outpost && !own)) throw new CommandError(AIR_REFUSAL.outpost);
    }
    if (joined) army.task = { kind: "camp", siege: siege!.id, face: siege!.face };
    else if (aim) army.task = aim;
    else if (loot) army.task = { kind: "plunder", camp: plunder! };
    else if (flag) {
      const kind = this.alliances.stanceAt(player, flag);
      army.task = { kind, flag: flag.id };
    }
    else if (wharf && wharf.owner !== player.id) {
      const refusal = this.refusal(player, this.players.get(wharf.owner)!);
      if (refusal) throw new CommandError(refusal);
      army.task = { kind: "wreck", wharf: wharf.id };
      dropShield(camp.war, now);
    }
    else if (outpost) {
      const refusal = own ? null : this.outposts.refusal(player, outpost);
      if (refusal) throw new CommandError(refusal);
      army.task = own ? { kind: "rest", outpost: outpost.id, since: null } : { kind: "storm", outpost: outpost.id };
      if (own) army.base = outpost.id;
    } else if (found) {
      this.outposts.requireSpot(player, x, y, now, fleet);
      if (!canPay(camp, outpostCost(camp))) throw new CommandError("Chưa đủ vật liệu để dựng doanh trại.");
      army.task = { kind: "found" };
    }
    if (!joined && !raid && !loot && !flag && !outpost && !found && site && site.content.kind !== "ruin" && site.content.kind !== "dock" && this.sites.isShown(site, now)) {
      if (this.sites.opensAt(site, now) !== null) throw new CommandError("Mỏ này chưa mọc xong.");
      if (isFull(site) && !this.huntOpen(player, site)) throw new CommandError(site.mine ? "Mỏ này đã đủ đội." : "Đang có đạo quân khác ở chỗ này.");
      if (site.content.kind === "beast") {
        if (site.alpha) {
          if (!this.alliances.of(player.id)) throw new CommandError("Bầy đầu đàn phải đánh cùng liên minh. Hãy vào một liên minh trước.");
        } else if (!site.content.band && !site.holders.size) {
          const limit = huntLimitAt(campScale(camp), camp.stats.bestBeast, site.x, site.y);
          if (site.level > limit) throw new CommandError(`Bạn mới đánh được tới bầy cấp ${limit}. Hạ một bầy cấp ${limit} để mở cấp tiếp theo.`);
        }
        army.task = { kind: "fight", site: site.id, beast: site.content.beast, ...(site.content.band && { bandit: true as const }), ...(site.alpha && { alpha: true as const }), level: site.level, since: null, until: null, battle: null };
      } else {
        if (air) throw new CommandError(AIR_REFUSAL.gather);
        if (solo) throw new CommandError("Tướng đi một mình không khiêng được gì về. Hãy cho lính đi cùng.");
        army.task = { kind: "gather", site: site.id, resource: site.content.resource, since: null, until: null };
      }
    }
    const path = findPath(at, [x, y], this.walk(player, army, at), FAR_VISITED);
    if (!path) throw new CommandError(`Chưa tìm thấy đường ${fleet ? "thủy" : "bộ"} tới đó.`);
    const speed = this.armySpeed(player, army, now, isWarLand(x, y));
    const march = this.armyMarch(camp, army, path, leaders ? this.rush(camp, leaders, army.troops, path, speed) : speed, now);
    const { task } = army;
    if (task.kind === "raid" || task.kind === "siege") {
      draft.alarms.push({
        by: player, soldiers: seenSoldiers(army.troops, army.leaders), troops: branchesIn(army.troops), x, y, arriveAt: march.arriveAt,
        ...(task.kind === "raid" ? { victim: this.ownerOf(task.unit)!.player } : { flag: task.flag }),
      });
    }
    if (task.kind === "plunder") {
      const owner = this.players.get(task.camp)!;
      draft.alarms.push({ by: player, soldiers: seenSoldiers(army.troops, army.leaders), troops: branchesIn(army.troops), x, y, arriveAt: march.arriveAt, camp: owner, to: this.alliances.of(owner.id)?.id });
    }
    if (task.kind === "storm") {
      draft.alarms.push({ by: player, soldiers: seenSoldiers(army.troops, army.leaders), troops: branchesIn(army.troops), x, y, arriveAt: march.arriveAt, outpost: this.players.get(outpost!.owner)! });
    }
    if (joined) {
      const owner = this.players.get(joined.siege.owner)!;
      draft.alarms.push({ by: player, soldiers: seenSoldiers(army.troops, army.leaders), troops: branchesIn(army.troops), x, y, arriveAt: march.arriveAt, camp: owner, to: joined.side === "by" ? this.alliances.of(owner.id)?.id : joined.siege.ally });
    }
    // Tự đi đánh người khác thì mất bảo vệ người mới và khiên. Đi giữ cờ, giữ trại, giải vây thì không mất.
    if (task.kind === "raid" || task.kind === "plunder" || task.kind === "siege" || task.kind === "storm" || joined?.side === "by") dropShield(camp.war, now);
    return march;
  }

  /** Đường của Thuyền Chở Quân: theo nước đã mở mây, tới ngày mở vành là đi được, không cần phá ải. */
  private sail(player: Player, army: StoredArmy, at: Point, x: number, y: number, now: number): March {
    if (army.ferry!.readyAt > now) throw new CommandError("Thuyền này chưa đóng xong.");
    // Bấm vào nhà bến trên bờ thì thuyền đi tới ô nước dùng để cập bến.
    const wharf = this.ferries.of(player.id);
    if (wharf?.x === x && wharf.y === y) {
      if (wharf.readyAt > now) throw new CommandError("Bến Chở Quân chưa dựng xong.");
      const berth = this.ferries.berth(x, y);
      if (!berth) throw new CommandError("Hiện không có ô nước để cập Bến Chở Quân.");
      [x, y] = berth;
    } else {
      const dock = this.terrain.docks.find((d) => d.faction === player.faction && d.x === x && d.y === y);
      if (dock) [x, y] = dock.berth;
    }
    if (!this.terrain.onSea(x, y)) throw new CommandError("Thuyền chỉ đi được trên Biển Sâu và các con lạch.");
    this.requireOpen(x, y, now, undefined, true);
    army.task = { kind: "hold" };
    return this.ferryMarch(player, army, at, [x, y], now);
  }

  private ferryMarch(player: Player, army: StoredArmy, at: Point, berth: Point, now: number): March {
    const path = findPath(at, berth, this.walk(player, army, at), FAR_VISITED);
    if (!path) throw new CommandError("Chưa tìm thấy đường thủy tới đó.");
    return createMarch(path, FERRY.speed * marchPace(this.pace), now);
  }

  /** Ai cũng biết đường tới chỗ trùm, nên không cần mở mây trước. Đường xa thì đi nhanh hơn để kịp trận. */
  sendToBoss(player: Player, army: StoredArmy, at: Point, { task, spot }: { task: Army["task"]; spot: Point }, now: number, within?: number): March {
    army.task = task;
    return this.bossMarch(player, army, at, spot, now, within);
  }
  private bossMarch(player: Player, army: StoredArmy, at: Point, to: Point, now: number, within = this.bosses.walk): March {
    const path = findPath(at, [Math.floor(to[0]), Math.floor(to[1])], this.openWalk(player, at, army.task.kind !== "boss"), FAR_VISITED);
    if (!path && army.task.kind === "boss") throw new CommandError("Vực Độc chắn lối tới chỗ trùm. Phải qua ải trước.");
    const way = path ?? [at, to];
    return createMarch(way, Math.max(this.armySpeed(player, army, now, false), (pathLength(way) / within) * 1_000), now);
  }

  /** Chỉ đánh được đạo quân đang đứng yên, mình nhìn thấy, của phe khác, ở vùng chiến tranh. */
  /** Đạo đang ở trong thành cờ của liên minh mình: người ngoài không thấy, muốn đánh thì đánh thành. */
  private inFort(player: Player, { march, army }: Unit): boolean {
    if (march || army?.task.kind !== "guard") return false;
    const flag = this.alliances.flag(army.task.flag);
    return flag !== undefined && flag.ally === this.alliances.of(player.id)?.id;
  }

  private aimAt(player: Player, army: StoredArmy, unitId: string, x: number, y: number, now: number): Army["task"] {
    const target = this.ownerOf(unitId);
    if (!target?.unit.army || target.unit.march || !this.canSee(player, target.player, target.unit, now)) throw new CommandError("Không còn thấy đạo quân này đứng ở đó.");
    if (Math.floor(target.unit.x) !== x || Math.floor(target.unit.y) !== y) throw new CommandError("Đạo quân này đã đi chỗ khác.");
    const refusal = this.refusal(player, target.player);
    if (refusal) throw new CommandError(refusal);
    if (!isWarLand(x, y)) throw new CommandError("Đây là vùng an toàn, không ai đánh nhau được.");
    if (target.unit.army.task.kind === "boss") throw new CommandError("Đạo này đang đánh trùm. Quanh chỗ trùm không ai đánh nhau.");
    if (this.inFort(target.player, target.unit)) throw new CommandError("Đạo này đang ở trong thành cờ. Muốn đánh thì đem quân hạ cờ đó.");
    if (target.unit.army.task.kind === "rest") throw new CommandError("Đạo này đang ở trong doanh trại. Muốn đánh thì phá doanh trại đó.");
    const [ours, theirs] = [army, target.unit.army].map((a) => isFleet(a.troops));
    // Đội bay đánh được ai cũng được, và ai với tới cũng đánh trả được.
    if (isAirborne(army.troops) || isAirborne(target.unit.army.troops)) return { kind: "raid", unit: unitId };
    if (!ours && theirs && !countTroops(shoreShooters(army.troops))) throw new CommandError("Muốn đánh thuyền từ trên bờ thì đạo phải có Cung Búp, Lao Dây hoặc Quăng Lửa. Không thì cử một đoàn thuyền.");
    if (ours && !theirs && shoreReach(army.troops) < 0) throw new CommandError("Chỉ Bè Lao và Bè Đá mới ném được vào bờ.");
    return { kind: "raid", unit: unitId };
  }

  /** Vì sao không cướp được trại này lúc này, null là được. */
  private campRefusal(player: Player, target: Player, now: number): string | null {
    if (target === player) return "Không cướp trại của chính mình được.";
    const refusal = this.refusal(player, target);
    if (refusal) return refusal;
    const { war } = target.state;
    if (!isWarLand(target.camp.x, target.camp.y)) return "Trại này ở vùng an toàn, không ai đánh được.";
    if (war.newbieUntil > now) return "Trại này còn được bảo vệ người mới.";
    if (safeUntil(war) > now) return "Trại này đang có khiên, chưa đánh được.";
    if (this.sieges.of(target.id)) return "Trại này đang bị vây, không cướp lẻ được.";
    return marksOf(player.state) - marksOf(target.state) > SIEGE.marksGap ? `Không cướp được trại kém mình quá ${SIEGE.marksGap} Bậc Trại.` : null;
  }

  /** Chỗ đứng trước cổng trại muốn cướp. */
  private aimCamp(player: Player, army: StoredArmy, targetId: string, [ax, ay]: Point, now: number): { spot: [number, number] } {
    const target = this.players.get(targetId);
    if (!target) throw new CommandError("Không tìm thấy trại này.");
    const refusal = this.campRefusal(player, target, now);
    if (refusal) throw new CommandError(refusal);
    if (isFleet(army.troops) || isAirborne(army.troops) || !countTroops(army.troops)) throw new CommandError("Cướp trại phải dùng quân bộ.");
    if (!player.explored.hasTile(target.camp.x, target.camp.y)) throw new CommandError("Chỗ này còn mây che. Hãy cử trinh sát đi trước.");
    const spots = FACES.map((_, i) => facePoint(target.camp, i)).filter(([x, y]) => this.terrain.passable(x, y));
    spots.sort(([x, y], [u, v]) => Math.hypot(x - ax, y - ay) - Math.hypot(u - ax, v - ay));
    return { spot: spots[0] ?? facePoint(target.camp, 0) };
  }

  /** Quân đã tới trước trại: đánh đội giữ trại nếu trong trại còn lính, không còn ai thì khiêng của về. */
  private async strikeCamp(player: Player, unit: Unit, task: Extract<Army["task"], { kind: "plunder" }>, now: number): Promise<void> {
    const army = unit.army!;
    const target = this.players.get(task.camp);
    const refusal = !target ? "Trại ở đây không còn." : this.campRefusal(player, target, now)
      ?? (Math.hypot(target.camp.x - unit.x, target.camp.y - unit.y) > CAMP_REACH ? "Trại đã dời đi chỗ khác." : null);
    if (refusal) return this.sendHome(player, unit, `${refusal} Quân đang quay về.`);
    if (!task.cleared) {
      const face = FACES.map((_, i) => facePoint(target!.camp, i)).findIndex(([x, y]) => x === Math.floor(unit.x) && y === Math.floor(unit.y));
      const guard = await this.postGuard(target!, `${CAMP_GUARD}${unit.id}`, Math.max(0, face));
      if (guard) return this.duel([player, unit], [target!, target!.units.get(guard)!]);
    }
    await this.holding([player, target!], async () => {
      if (unit.army !== army || unit.march || unit.busy || army.task.kind !== "plunder") return;
      await this.changeMany([player, target!], ([mine, theirs]) => {
        const change = this.draftUnit(mine!, player, unit.id);
        const carried = change.army!.load;
        const held = carried ? bagPoints(addBags<Goods>({ [carried.resource]: carried.amount }, carried.spoils ?? {})) : 0;
        const bag = plunderBag(theirs!.camp, Math.max(0, carryPoints(mine!.camp, change.army!.troops) - held));
        const got = RESOURCES.filter((r) => bag[r]).sort((a, b) => bag[b]! * POINTS[b] - bag[a]! * POINTS[a]);
        const text = got.map((r) => `${bag[r]!.toLocaleString("vi-VN")} ${RESOURCE_NAME[r].toLowerCase()}`).join(", ");
        for (const r of got) drawStock(theirs!.camp, r, bag[r]!);
        if (got.length) {
          const load = carried ?? { resource: got[0]!, amount: 0, round: 1 };
          const spoils: Goods = { ...load.spoils };
          let { amount } = load;
          for (const r of got) {
            if (r === load.resource) amount += bag[r]!;
            else spoils[r] = (spoils[r] ?? 0) + bag[r]!;
          }
          change.army!.load = { ...load, amount, ...(Object.keys(spoils).length && { spoils }) };
        }
        mine!.reports.push(this.note(mine!, change, got.length ? `Đã cướp trại của ${target!.name}: ${text}. Quân đang khiêng về.` : `Trại của ${target!.name} không còn gì ngoài Hố Trữ, hoặc đạo đã đầy hàng.`));
        theirs!.reports.push({ id: randomUUID(), at: theirs!.now, x: target!.camp.x, y: target!.camp.y, kind: "note", text: got.length ? `${player.name} đã vào cướp trại của bạn: mất ${text}. Phần trong Hố Trữ còn nguyên.` : `${player.name} đánh tới trại của bạn nhưng không lấy được gì.` });
        this.goHome(mine!, player, change);
      }, { why: "cuop_trai", other: target!.id, detail: { dao: unit.id } });
    });
  }

  /** Ô nước gần nhất để đoàn thuyền ném được tới quân đứng ở (x, y). */
  private shoreSpot(player: Player, reach: number, x: number, y: number): [number, number] {
    const spot = this.terrain.nearest(x, y, (tx, ty) => this.terrain.onSea(tx, ty) && player.explored.hasTile(tx, ty) && Math.hypot(tx - x, ty - y) <= reach, reach);
    if (!spot) throw new CommandError(`Quân này đứng xa bờ quá. Đoàn thuyền này chỉ ném tới được trong vòng ${reach} ô.`);
    return spot;
  }

  /** Ô đất gần nhất để quân bộ bắn ném được xuống đoàn thuyền đậu ở (x, y). */
  private landSpot(player: Player, x: number, y: number): [number, number] {
    const spot = this.terrain.nearest(x, y, (tx, ty) => this.terrain.passable(tx, ty) && player.explored.hasTile(tx, ty) && Math.hypot(tx - x, ty - y) <= NAVY.reach, NAVY.reach);
    if (!spot) throw new CommandError(`Đoàn thuyền này đậu xa bờ quá. Quân trên bờ chỉ với tới được trong vòng ${NAVY.reach} ô.`);
    return spot;
  }

  /** Chỗ duy nhất quyết định người này có được đánh người kia không: null là được, không thì là lý do. */
  refusal(player: Player, target: Player): string | null {
    if (player === target) return "Không đánh được chính mình.";
    if (this.alliances.friends(player.id, target.id)) return "Người cùng liên minh hoặc đồng minh thì không đánh nhau được.";
    return this.treaties.peace(player, target) ? "Hai bên đang có hiệp định đầu hàng, chưa đánh nhau được." : null;
  }

  private ownerOf(unitId: string): { player: Player; unit: Unit } | null {
    for (const player of this.players.values()) {
      const unit = player.units.get(unitId);
      if (unit) return { player, unit };
    }
    return null;
  }

  /** Đội bay chỉ đi trong tầm quanh trại và doanh trại đã dựng xong, và không cất cánh lúc thiên tai đang ập tới. */
  private requireFlight(player: Player, army: StoredArmy, x: number, y: number, now: number): void {
    if (this.nature.current(now)?.storm) throw new CommandError("Đang có bão, quân bay phải đậu lại. Hãy chờ bão qua.");
    const range = flightRange(army.troops, army.leaders);
    const bases = [player.camp, ...this.outposts.of(player.id).filter((o) => o.readyAt <= now)];
    if (!bases.some((b) => Math.hypot(b.x - x, b.y - y) <= range)) throw new CommandError(`Quân bay chỉ đi được trong vòng ${Math.round(range)} ô quanh trại hoặc doanh trại của bạn.`);
  }

  /** Đánh trùm và công ải là trận chung có giờ, đường lại xa nên không dừng giữa đường. */
  private armyMarch(camp: CampState, army: StoredArmy, path: Point[], speed: number, now: number): March {
    const { kind } = army.task;
    return createMarch(path, speed, now, kind === "boss" || kind === "pass" ? undefined : breatherFor(meterAt(army.vigor, now, this.pace), vigorRecovery(camp)));
  }

  private requireFree({ task, garrison }: StoredArmy): void {
    if (garrison) throw new CommandError("Đội giữ rào tự đánh, không điều đi được.");
    if (task.kind === "duel") throw new CommandError("Đạo này đang đánh.");
    if ("until" in task && task.until !== null) {
      throw new CommandError(task.kind === "fight" ? "Đạo này đang đánh." : "Đạo này đang thu thập. Hãy gọi về trại trước.");
    }
  }

  private armySpeed(player: Player, army: StoredArmy, now: number, war: boolean): number {
    if (army.ferry) return FERRY.speed * marchPace(this.pace);
    const { troops, wounded, task, load, leaders, slowUntil = 0 } = army;
    const gathering = task.kind === "gather" || load !== null;
    return squadSpeed({ ...troops, ...wounded }, leaders) * marchPace(this.pace) * (1 + (gathering ? (ORIGIN[player.origin].speed ?? 0) : 0)) * (slowUntil > now ? 1 - TRAIT.dart : 1) * (1 + marchBoost(player.state, war));
  }

  /** Thúc Gió: những phút đầu đi nhanh hơn. Mỗi chuyến chỉ có một tốc độ, nên lấy tốc độ trung bình của cả chặng. */
  private rush(camp: CampState, leaders: Lead, troops: Troops, path: readonly Point[], speed: number): number {
    const faster = 1 + nenOf(leadSide(camp, leaders, 0, 1, troops), "ma_phi_van");
    const length = pathLength(path);
    const ahead = (speed * faster * GENERAL_LEVEL.rushMinutes * 60) / this.pace;
    if (length <= ahead) return speed * faster;
    return length / (ahead / (speed * faster) + (length - ahead) / speed);
  }

  /** Ở vùng nhà hoặc trong đất liên minh thì được tiếp tế từ trại. */
  private isSupplied = (player: Player, x: number, y: number) =>
    landOwner(x, y) === player.faction || this.alliances.holdsLand(player.id, x, y) || this.outposts.at(Math.floor(x), Math.floor(y))?.owner === player.id;

  goHome(draft: Draft, player: Player, unit: UnitChange, camp = player.camp): void {
    const army = unit.army!;
    const { now } = draft;
    const fromBoss = this.bosses.leave(army, now);
    const lost = army.task.kind !== "return" && !army.crossed ? this.passes.breakout(player, [unit.x, unit.y]) : undefined;
    if (lost) {
      const hurt = Object.fromEntries(Object.entries(army.troops).map(([k, n]) => [k, Math.ceil(n * PASS.breakout)] as const).filter(([, n]) => n > 0));
      addTroops(army.troops, hurt, -1);
      addTroops(army.wounded, hurt);
      const died = this.fitBeds(draft, player, army);
      if (died) draft.reports.push(this.note(draft, unit, noBeds(died)));
      this.passes.cutOff(player, lost, countTroops(hurt), [unit.x, unit.y]);
    }
    this.settleToll(draft, player, unit);
    army.task = { kind: "return" };
    const beaten = army.battle?.won === false;
    const pace = (army.battle?.netted ? 1 - TRAIT.slowReturn : 1) * (beaten ? retreatPace({ ...army.wounded, ...army.troops }, army.leaders) : 1) * (1 + quirk(player.state, "duong_ve"));
    delete army.battle;
    delete army.harvest;
    const at: Point = [unit.x, unit.y];
    // Đạo lấy doanh trại làm chỗ về thì xong việc quay lại đó nghỉ. Mang tài nguyên thì phải về trại chính để cất.
    const base = army.base && !army.load ? this.outposts.get(army.base) : undefined;
    const back = base && findPath(at, [base.x, base.y], this.walk(player, army, at, true));
    if (base && back) {
      army.task = { kind: "rest", outpost: base.id, since: null };
      unit.march = this.armyMarch(player.state, army, back, this.armySpeed(player, army, now, isWarLand(unit.x, unit.y)) * pace, now);
      return;
    }
    delete army.base;
    const wharf = army.ferry && this.ferries.of(player.id);
    const gate = (wharf && this.ferries.berth(wharf.x, wharf.y)) || (afloat(army) ? this.nearestBerth(player, at) : [camp.x, camp.y + 2] as const);
    if (fromBoss) {
      unit.march = this.bossMarch(player, army, at, [gate[0] + 0.5, gate[1] + 0.5], now);
      return;
    }
    const path = findPath(at, gate, this.walk(player, army, at, true));
    // Nhánh đi thẳng để đạo quân không bao giờ bị kẹt ngoài trại, ví dụ khi trại vừa phải dời về vùng nhà xa.
    unit.march = this.armyMarch(player.state, army, path ?? [at, [gate[0] + 0.5, gate[1] + 0.5]], this.armySpeed(player, army, now, isWarLand(unit.x, unit.y)) * pace, now);
  }

  private reach(draft: Draft, player: Player, unit: UnitChange): void {
    const army = unit.army!;
    const { task } = army;
    unit.march = null;
    findRegion(draft.camp, regionAt(unit.x, unit.y), this.pace);
    if (army.ferry) {
      army.task = { kind: "hold" };
      // Về tới bến mình thì được sửa đầy máu.
      const wharf = this.ferries.of(player.id);
      if (wharf && !army.ferry.hunters && Math.hypot(wharf.x + 0.5 - unit.x, wharf.y + 0.5 - unit.y) <= FERRY.shore + 1.5) army.ferry = { ...army.ferry, hp: army.ferry.max };
      return;
    }
    if (task.kind === "return") {
      this.enterCamp(draft, player, unit);
      return;
    }
    if (task.kind === "rest") {
      const outpost = this.outposts.get(task.outpost);
      if (!outpost) {
        draft.reports.push(this.note(draft, unit, "Tới nơi thì doanh trại không còn. Quân đang quay về trại."));
        return this.goHome(draft, player, unit);
      }
      task.since = Math.max(draft.now, outpost.readyAt);
      return;
    }
    if (task.kind === "found") return this.foundOutpost(draft, player, unit);
    if (task.kind === "guard" && !this.alliances.flag(task.flag)) {
      draft.reports.push(this.note(draft, unit, "Tới nơi thì cột cờ không còn. Quân đang quay về."));
      return this.goHome(draft, player, unit);
    }
    if (task.kind === "boss") {
      const next = this.bosses.arrive([unit.x, unit.y], task, draft.now);
      if (next === null) {
        draft.reports.push(this.note(draft, unit, "Tới nơi thì trùm đã đi. Quân đang quay về."));
        this.goHome(draft, player, unit);
      } else if (next !== "here") unit.march = this.sendToBoss(player, army, [unit.x, unit.y], next, draft.now);
      return;
    }
    if (task.kind === "pass") {
      const why = this.passes.refusal(player, task);
      if (why) {
        draft.reports.push(this.note(draft, unit, `${why} Quân đang quay về.`));
        return this.goHome(draft, player, unit);
      }
      task.since = draft.now;
      return;
    }
    // Quân tới hạ cờ hoặc đánh người thì đứng chờ warStep ghép trận, vì trận đó còn đụng tới người khác.
    if (!("site" in task)) return;
    const site = this.sites.get(task.site);
    if (!site || site.points <= 0 || (!site.holders.has(unit.id) && isFull(site) && !(task.kind === "fight" && this.huntOpen(player, site)))) {
      draft.reports.push(this.note(draft, unit, "Tới nơi thì chỗ này đã hết phần. Quân đang quay về."));
      return this.goHome(draft, player, unit);
    }
    // Bầy đang có phe mình đánh thì đứng chờ warStep cho nhập trận, vì trận đó còn đụng tới người khác.
    if (task.kind === "fight" && [...site.holders.keys()].some((id) => id !== unit.id)) return;
    if (task.kind === "gather") this.startGather(draft, player, unit.id, army, task, site);
    else if (!this.startFight(draft, player, unit, army, task)) return this.goHome(draft, player, unit);
    // Giữ chỗ ngay, trước khi chờ ghi xong, để đạo khác tới cùng lúc không vào trùng.
    site.holders.set(unit.id, army.harvest?.points ?? 0);
  }

  /** Tới nơi thì dựng doanh trại, trả vật liệu lấy từ kho trại chính, rồi ở lại đó nghỉ. */
  private foundOutpost(draft: Draft, player: Player, unit: UnitChange): void {
    const { camp, now } = draft;
    const army = unit.army!;
    const [x, y] = [Math.floor(unit.x), Math.floor(unit.y)];
    const fleet = isFleet({ ...army.troops, ...army.wounded });
    try {
      this.outposts.requireSpot(player, x, y, now, fleet);
      const cost = outpostCost(camp);
      if (!canPay(camp, cost)) throw new CommandError("Chưa đủ vật liệu để dựng doanh trại.");
      pay(camp, cost);
    } catch (error) {
      if (!(error instanceof CommandError)) throw error;
      army.task = { kind: "hold" };
      draft.reports.push(this.note(draft, unit, `${error.message} Quân đang đóng lại ở đây.`));
      return;
    }
    const outpost: StoredOutpost = { id: randomUUID(), owner: player.id, x, y, readyAt: now + (OUTPOST.minutes * 60_000) / this.pace, ...(fleet && { sea: true as const }) };
    draft.founded.push(outpost);
    army.task = { kind: "rest", outpost: outpost.id, since: outpost.readyAt };
    army.base = outpost.id;
  }

  /** Chủ tự nhổ doanh trại. Quân đang ở trong đóng lại tại chỗ. */
  strike(playerId: string, commandId: string, outpostId: string): Promise<void> {
    return this.command(playerId, commandId, { why: "strike", detail: { doanh_trai: outpostId } }, (draft, player) => {
      const outpost = this.outposts.get(outpostId);
      if (outpost?.owner !== playerId) throw new CommandError("Doanh trại này không còn.");
      const inside = [...player.units.values()].filter(({ army, march }) => !march && army && "outpost" in postOf(army) && (postOf(army) as { outpost: string }).outpost === outpostId);
      if (inside.some((u) => u.army!.task.kind === "duel")) throw new CommandError("Doanh trại đang bị đánh, chưa nhổ được.");
      for (const { id } of inside) {
        const army = this.draftUnit(draft, player, id).army!;
        army.task = { kind: "hold" };
        delete army.base;
      }
      pay(draft.camp, outpostRefund(draft.camp), 1);
      draft.struck.add(outpostId);
    });
  }

  private startGather({ camp, now }: Draft, player: Player, unitId: string, army: StoredArmy, task: Extract<Army["task"], { kind: "gather" }>, site: SiteState, resume?: true): void {
    const day = gameDay(now, this.pace);
    if (camp.gather.day !== day) camp.gather = { day, count: 0 };
    const { trip } = campRow(camp);
    const { armies } = campRow(camp);
    // Đào tiếp chuyến bị đánh ngắt thì không tính thêm một chuyến trong ngày.
    const round = resume && army.harvest ? army.harvest.round : Math.floor(camp.gather.count++ / armies) + 1;
    const share = GATHER.rounds.find(([last]) => round <= last)![1];
    const { resource } = task;
    // Của cướp được đang mang đã chiếm một phần sức khiêng.
    const points = Math.min(Math.floor(carryPoints(camp, army.troops) - loadPoints(army.load, resource)), freePoints(site) + (site.holders.get(unitId) ?? 0));
    const amount = isMaterial(resource) ? materialHaul(camp, points) : (points * this.gatherRate(camp, player, army, site, resource, now)) / POINTS[resource];
    army.harvest = {
      points, amount: amount * share, round,
      gems: site.mine ? RING[site.mine.ring].gems * (points / trip) * share : 0,
      land: this.alliances.landOfMember(player.id, site.x, site.y),
    };
    task.since = now;
    const faster = 1 + this.alliances.boost(player.id, "khai_thac", site);
    task.until = now + Math.max(1_000, Math.ceil(((points / trip) * tripMinutes(campScale(camp)) * 60_000) / this.pace / faster));
  }

  /** Hệ số cộng trừ khi lấy một tài nguyên ở bãi này. */
  private gatherRate(camp: CampState, player: Player, army: StoredArmy, site: SiteState, resource: Resource, now: number): number {
    return gatherBonus(camp, player.origin, landOwner(site.x, site.y), resource) * (site.mine ? RING[site.mine.ring].trip : 1 + SITES.depthGather * homeDepth(site.x, site.y))
      * (site.mine?.sea ? 1 + NAVY.fishing * shareOf(army.troops, "thuyen_khoet") : 1)
      * (resource === "luong" ? 1 - this.spiral.cut(camp, site.x, site.y, now) : 1);
  }

  /** Đạo quân lúc vào trận, đã tính đói, mỏi và tướng. */
  private sideOf(camp: CampState, army: StoredArmy, now: number): BattleSide & { power: number } {
    const force = campForce(camp);
    return {
      troops: army.troops, hungry: isHungry(camp), lead: leadSide(camp, army.leaders, now, this.pace, army.troops), ...force,
      power: force.power * vigorPower(meterAt(army.vigor, now, this.pace)),
    };
  }
  private chiefHp = (camp: CampState, { leaders }: StoredArmy, now: number) => (leaders ? leaderHp(camp, leaders.chief, now, this.pace) : 0);

  /** Sau mỗi trận: quân mỏi thêm, tướng mất máu và có thể tử trận. Trả về phần ghi vào nhật ký. */
  private afterBattle(draft: Draft, unit: UnitChange, army: StoredArmy, solo: boolean, troops: Troops): Pick<Extract<Report, { kind: "duel" }>, "solo" | "lost" | "grave"> {
    const { camp, now } = draft;
    const { won, loss, hp } = army.battle!;
    tireArmy(army, now, this.pace);
    const { dead, grave } = this.harmLeaders(draft, unit, army, { won, share: loss, solo, troops });
    return { ...(solo && { solo: { hp: Math.round(hp ?? 100), loss: Math.round((hp ?? 100) * loss) } }), ...(dead.length && { lost: dead }), ...(grave.length && { grave }) };
  }
  /** Tướng đi một mình mà tử trận thì không còn ai trên bản đồ nữa. */
  private vanished(draft: Draft, { id, army }: UnitChange): boolean {
    if (army!.leaders || countTroops(army!.troops) || countTroops(army!.wounded)) return false;
    draft.removed.add(id);
    return true;
  }

  private startFight(draft: Draft, player: Player, unit: UnitChange, army: StoredArmy, task: Extract<Army["task"], { kind: "fight" }>): boolean {
    const { camp, now } = draft;
    const whole = beastSide(task.beast, task.level, task.alpha);
    const health = this.beastHealth(task.site, now);
    const enemy = health < 1 ? { ...whole, troops: Object.fromEntries(Object.entries(whole.troops).map(([k, n]) => [k, Math.max(1, Math.ceil(n! * health))])) } : whole;
    const side = this.sideOf(camp, army, now);
    const ground = this.groundUnder(unit);
    army.battle = { ...fight(side, enemy, ground), hp: this.chiefHp(camp, army, now) };
    task.battle = { start: [countTroops(fighters(side)), countTroops(enemy.troops)], history: army.battle.history, orders: army.battle.orders, rage: army.battle.rage };
    task.since = now;
    task.until = now + Math.round(battleSeconds("beast", army.battle.beats, task.level) * 1_000);
    const entry = battleEntry(now, task.until, unit, ground, this.tuningVersion, "beast", army.battle, loggedArmy(this.loggedOwner(player, unit.id, army, now, 0), side, army.battle), {
      beast: task.beast, level: task.level, bandit: task.bandit === true, troops: enemy.troops, start: countTroops(enemy.troops), left: army.battle.enemyLeft,
    });
    army.battle.log = entry.id;
    army.battle.rally = { id: entry.id, since: now, foe: enemy, ground: ground ?? null, seats: [{ unit: unit.id, player: player.id, side, join: 0, log: entry.id, support: 0 }] };
    draft.battles.push(entry);
    return true;
  }

  /** Phần của người chơi trong sổ trận, ngoài đội hình và kết quả. */
  private loggedOwner(player: Player, unit: string, army: StoredArmy, now: number, support: number): Parameters<typeof loggedArmy>[0] {
    const ally = this.alliances.of(player.id);
    return { player: player.id, unit, faction: player.faction, alliance: ally ? { id: ally.id, tag: ally.tag } : null, vigor: Math.round(meterAt(army.vigor, now, this.pace)), support };
  }

  private groundUnder({ x, y }: UnitChange) {
    const [tx, ty] = [Math.floor(x), Math.floor(y)];
    return groundAt(this.terrain.tile(tx, ty), tx, ty);
  }

  private finishTask(draft: Draft, player: Player, unit: UnitChange): void {
    const army = unit.army!;
    const { task } = army;
    if (task.kind === "duel" && this.finishDuel(draft, player, unit, army, task)) return;
    if (task.kind === "gather") this.harvest(draft, army);
    if (task.kind === "fight") this.finishFight(draft, player, unit, army, task);
    if (this.vanished(draft, unit)) return;
    this.goHome(draft, player, unit);
  }

  /** Gọi về sớm thì được phần đã nhặt tới lúc đó. */
  private harvest(draft: Draft, army: StoredArmy): void {
    const { task, harvest } = army;
    if (task.kind !== "gather" || task.since === null || task.until === null || !harvest) return;
    const done = Math.min(1, (draft.now - task.since) / (task.until - task.since));
    const amount = Math.floor(harvest.amount * done);
    const gems = Math.floor((harvest.gems ?? 0) * done + 1e-6);
    const site = this.sites.get(task.site);
    // Kho liên minh được thêm một phần, không trừ của người khai thác.
    const share = harvest.land && !isMaterial(task.resource) ? Math.floor(amount * this.settings.get("lien_minh").phan) : 0;
    if (share > 0) draft.income.push({ alliance: harvest.land!, bag: { [task.resource]: share } });
    // Đi lấy tài nguyên thì nhặt kèm ít vật liệu của vùng, đi đánh cá thì vớt kèm xương cá lớn. Đi mỏ vật liệu thì cả chuyến đã là vật liệu.
    const material = site && !isMaterial(task.resource) ? (site.mine?.sea ? "xuong_ca" : regionMaterial(regionAt(site.x, site.y))) : null;
    const count = Math.floor((REGIONAL_TRAINING.perTrip * harvest.points * done) / campRow(draft.camp).trip);
    // Phần cướp được lúc chiếm mỏ về chung với phần tự đào.
    const carried = army.load?.resource === task.resource ? army.load : null;
    const total = amount + (carried?.amount ?? 0);
    const allGems = gems + (carried?.gems ?? 0);
    const extra = material ? count + (carried?.extra?.count ?? 0) : 0;
    army.load = total > 0 ? {
      resource: task.resource, amount: total, round: harvest.round, ...(allGems && { gems: allGems }), ...(material && extra > 0 && { extra: { material, count: extra } }),
    } : null;
    if (!site) return;
    if (site.mine && done >= 1) countInner(draft.camp, "mo", this.pace);
    // Một vòng là mọi đạo cùng đi một lượt, nên mỗi đạo được phần của mình. Đạo quá ít người thì điểm giảm theo.
    const { armies, capacity } = campRow(draft.camp);
    const crew = Math.min(1, countTroops(army.troops) / (capacity * DEED_LIMIT.crew));
    earn(draft.camp, "thu_thap", this.pace, { share: (done * crew) / armies });
    if (task.resource === "luong") this.spiral.harvested(site.x, site.y, (harvest.points * done) / campRow(draft.camp).trip);
    const taken = Math.round(harvest.points * done);
    const points = Math.max(0, site.points - taken);
    draft.sites.push({ site, taken, backAt: points > 0 ? draft.now + (SITES.idleHours * HOUR) / this.pace : this.nextGrowth(site, points, draft.now) });
  }

  /**
   * Một luật cho mọi trận: lính gục được đưa về Lều Lá Thuốc và các doanh trại, ở đâu cũng vậy. Người đang chữa, đang nằm và đang theo
   * đạo quân về đều giữ giường. Gọi ngay sau khi ghi thêm người bị thương vào một đạo: phần quá số giường chết. Trả về số chết.
   */
  fitBeds(draft: Draft, player: Player, army: StoredArmy): number {
    const { camp } = draft;
    const hurt = (a: StoredArmy) => countTroops(a.wounded) + countTroops(a.cargo?.wounded ?? {});
    let taken = countTroops(camp.wounded) + jobTroops(camp);
    for (const [id, unit] of player.units) {
      const other = draft.units.get(id)?.army ?? unit.army;
      if (other && other !== army && !draft.removed.has(id)) taken += hurt(other);
    }
    let excess = taken + hurt(army) - this.bedCount(draft, player);
    let dead = 0;
    for (const wounded of [army.wounded, army.cargo?.wounded ?? {}]) {
      for (const [key, count] of Object.entries(wounded)) {
        const gone = Math.max(0, Math.min(excess, count));
        if (!gone) continue;
        addTroops(wounded, { [key]: gone }, -1);
        excess -= gone;
        dead += gone;
      }
    }
    camp.away -= dead;
    return dead;
  }

  /** Rời trận trùm hoặc cửa ải: tướng mất máu theo phần quân đã gục, cùng công thức với sau một trận đánh quái thắng. */
  private settleToll(draft: Draft, player: Player, unit: UnitChange): void {
    const army = unit.army!;
    const { toll } = army;
    if (!toll) return;
    delete army.toll;
    const dead = toll.dead + this.fitBeds(draft, player, army);
    if (dead) draft.reports.push(this.note(draft, unit, noBeds(dead)));
    if (toll.fallen) this.harmLeaders(draft, unit, army, { won: true, share: Math.min(1, toll.fallen / Math.max(1, toll.sent)), solo: false, troops: army.troops });
    this.vanished(draft, unit);
  }

  private harmLeaders(draft: Draft, unit: UnitChange, army: StoredArmy, battle: { won: boolean; share: number; solo: boolean; troops: Troops }): Toll {
    const toll = hurtLeaders(draft.camp, army.leaders, { ...battle, war: ringAt(unit.x, unit.y) !== null }, draft.now, this.pace);
    for (const g of toll.dead) draft.reports.push(this.note(draft, unit, `${LEADER_NAME[g]} đã tử trận. Muốn có lại thì tuyển lại từ đầu bằng mảnh tướng.`));
    for (const g of toll.grave) draft.reports.push(this.note(draft, unit, `${LEADER_NAME[g]} trọng thương. Hãy rút về trại hoặc doanh trại, đánh thêm trận nữa ở vùng giữa là có thể mất tướng.`));
    if (toll.dead.length) {
      const left = leadAfter(army.leaders!, toll.dead);
      if (left) army.leaders = left;
      else delete army.leaders;
    }
    return toll;
  }

  private finishFight(draft: Draft, player: Player, unit: UnitChange, army: StoredArmy, task: Extract<Army["task"], { kind: "fight" }>): void {
    const { camp, now } = draft;
    const battle = army.battle!;
    const sent = { ...army.troops };
    const chief = army.leaders?.chief;
    const solo = isSolo(army);
    addTroops(army.troops, battle.fallen, -1);
    addTroops(army.wounded, battle.fallen);
    const died = this.fitBeds(draft, player, army);
    if (died) draft.reports.push(this.note(draft, unit, noBeds(died)));
    // Đầu đàn chỉ gục khi đủ người cùng đánh, một mình thắng thế thì nó vẫn chạy thoát.
    if (task.alpha && battle.won && new Set((battle.rally?.seats ?? []).map((s) => s.player)).size < ALPHA.players) {
      battle.won = false;
      draft.reports.push(this.note(draft, unit, `Chỉ có một mình bạn nên bầy đầu đàn chạy thoát. Cần ít nhất ${ALPHA.players} người trong liên minh cùng đánh.`));
    }
    const prize = beastReward(task.level, !task.alpha && task.level > camp.stats.bestBeast);
    // Đánh hội đồng thì thưởng chia theo số quân góp vào. Trận thắng chỉ tính một lần cho mỗi người, dù đem mấy đạo.
    const seats = battle.rally?.seats ?? [];
    const men = (s: Seat) => countTroops(fighters(s.side));
    const share = seats.length > 1 ? men(seats.find((s) => s.unit === unit.id)!) / seats.reduce((n, s) => n + men(s), 0) : 1;
    const first = seats.length < 2 || seats.find((s) => s.player === player.id)?.unit === unit.id;
    const reward = battle.won ? rewardBag(camp, prize.trips * (task.alpha ? ALPHA.trips : share), BEAST_REWARD.share) : {};
    const minutes = battle.won ? Math.round(prize.minutes * share) : 0;
    const shards = battle.won && first ? rewardWin(camp, army.leaders, now, this.pace, prize.scale) : null;
    if (shards && task.alpha && camp.leaders.alphaDay !== gameDay(now, this.pace)) {
      camp.leaders.alphaDay = gameDay(now, this.pace);
      for (const rarity of ["su_thi", "huyen_thoai"] as const) {
        shards[rarity] += ALPHA.shards[rarity];
        camp.leaders.shards[rarity] += ALPHA.shards[rarity];
      }
    }
    const toll = this.afterBattle(draft, unit, army, solo, sent);
    if (battle.won) {
      pay(camp, reward, 1);
      camp.speedupMinutes += minutes;
      if (first) {
        camp.stats.wins++;
        tally(camp, "wins", 1);
        earn(camp, task.bandit ? "dep_cuop" : "thang_thu", this.pace, { times: prize.scale });
      }
      if (!task.bandit) this.spiral.harvested(unit.x, unit.y, BEAST_REWARD.trips * (BEAST_REWARD.share.luong ?? 0));
      if (!task.alpha) camp.stats.bestBeast = Math.max(camp.stats.bestBeast, task.level);
      // Vừa mở được cấp mới thì đất quanh trại cũng đổi theo.
      this.adaptedAt = 0;
      const site = this.sites.get(task.site);
      if (first && site && ringAt(site.x, site.y)) countInner(camp, "san", this.pace);
      if (site) draft.sites.push({ site, taken: site.points, backAt: now + ((task.alpha ? ALPHA.backHours : SITES.beastBackHours) * HOUR) / this.pace });
    }
    draft.reports.push({
      ...this.place(draft, unit), kind: "battle", ...(battle.truce && { truce: true as const }), ...(battle.log && { battle: battle.log }), beast: task.beast, ...(task.bandit && { bandit: true as const }), ...(task.alpha && { alpha: true as const }), level: task.level, won: battle.won, ...(battle.broke && { end: battleEnd(battle) }), sent, fallen: battle.fallen, ...(battle.revived && { revived: battle.revived }),
      enemy: beastTroops(task.beast, task.level, task.alpha), history: battle.history, reward, minutes, orders: battle.orders, ...(chief && { chief }), ...toll,
      ...(shards && (shards.su_thi || shards.huyen_thoai) && { shards }),
    });
  }

  // ---------------------------------------------------------------- Đánh hội đồng

  /** Bầy thú mà mọi đạo đang đánh đều là của mình hoặc đồng minh, và còn chỗ nhập trận. */
  private huntOpen(player: Player, site: SiteState): boolean {
    if (site.content.kind !== "beast" || site.points <= 0 || site.holders.size >= tuning().rules.crew) return false;
    const ally = this.alliances.of(player.id)?.id;
    return [...site.holders.keys()].every((id) => {
      const owner = this.ownerOf(id)?.player;
      return owner === player || (ally !== undefined && owner !== undefined && this.alliances.of(owner.id)?.id === ally);
    });
  }

  /** Nhịp đang đánh của trận mà đạo này ở trong đó, null là trận đã ngã ngũ. */
  private beatNow(army: StoredArmy, now: number): number | null {
    const { task, battle } = army;
    if (!battle?.rally || (task.kind !== "duel" && task.kind !== "fight") || task.since === null || task.until === null || task.until <= now) return null;
    const beat = Math.floor((Math.max(0, now - task.since) / (task.until - task.since)) * battle.beats);
    return beat < battle.beats ? beat : null;
  }

  /** Đạo quân đã tới bầy thú đang có phe mình đánh: nhập trận, hoặc chờ, hoặc mở trận mới nếu trận kia đã xong. */
  private joinHunt(player: Player, unit: Unit): Promise<void> {
    const army = unit.army;
    if (army?.task.kind !== "fight") return Promise.resolve();
    const site = this.sites.get(army.task.site);
    const mates = [...(site?.holders.keys() ?? [])].filter((id) => id !== unit.id).flatMap((id) => this.ownerOf(id) ?? []);
    const host = mates.filter((m) => m.unit.army?.battle?.rally && m.unit.army.task.kind === "fight").sort((a, b) => taskEnd(b.unit) - taskEnd(a.unit))[0];
    const seated = host?.unit.army!.battle!.rally!.seats ?? [];
    const players = [...new Set([player, ...mates.map((m) => m.player), ...seated.flatMap((s) => this.players.get(s.player) ?? [])])];
    return this.holding(players, async () => {
      if (unit.army !== army || unit.march || unit.busy || !player.units.has(unit.id)) return;
      const now = Date.now();
      const gone = !site || site.points <= 0 || (mates.length > 0 && !this.huntOpen(player, site));
      const beat = host?.unit.army ? this.beatNow(host.unit.army, now) : null;
      // Trận kia vừa ngã ngũ mà chưa ghi xong thì chờ, thắng thì bầy không còn, thua thì mình đánh bầy còn nguyên.
      if (!gone && mates.length > 0 && beat === null) return;
      await this.changeMany(players, (drafts) => {
        const draft = drafts[0]!;
        const change = this.draftUnit(draft, player, unit.id);
        const mine = change.army!;
        const task = mine.task as Extract<Army["task"], { kind: "fight" }>;
        if (gone) {
          draft.reports.push(this.note(draft, change, "Tới nơi thì chỗ này đã hết phần. Quân đang quay về."));
          return this.goHome(draft, player, change);
        }
        if (!mates.length) {
          if (!this.startFight(draft, player, change, mine, task)) this.goHome(draft, player, change);
          return;
        }
        const rally = host!.unit.army!.battle!.rally!;
        const seat: Seat = { unit: unit.id, player: player.id, side: this.sideOf(draft.camp, mine, draft.now), join: beat!, log: randomUUID(), support: 0 };
        this.regroup(players, drafts, { ...rally, seats: [...rally.seats, seat] }, seat);
      }, { why: "vao_tran", detail: { dao: [unit.id] } });
    });
  }

  /** Đạo quân tới đánh một đạo đang bị đánh ngoài đồng thì nhập trận. Trận đủ đạo hoặc vừa ngã ngũ thì đứng chờ như trước. */
  private joinRaid(player: Player, unit: Unit): Promise<void> {
    const army = unit.army;
    if (army?.task.kind !== "raid") return Promise.resolve();
    const target = this.ownerOf(army.task.unit);
    const rally = target?.unit.army?.battle?.rally;
    if (!target || !rally || rally.seats.length >= tuning().rules.crew || rally.seats.some((s) => s.unit === unit.id)) return Promise.resolve();
    const players = [...new Set([player, target.player, ...rally.seats.flatMap((s) => this.players.get(s.player) ?? [])])];
    return this.holding(players, async () => {
      const held = target.unit.army;
      if (unit.army !== army || unit.march || unit.busy || !player.units.has(unit.id) || !target.player.units.has(target.unit.id) || held?.battle?.rally !== rally) return;
      const beat = this.beatNow(held, Date.now());
      if (beat === null || this.refusal(player, target.player)) return;
      await this.changeMany(players, (drafts) => {
        const draft = drafts[0]!;
        const change = this.draftUnit(draft, player, unit.id);
        const mine = change.army!;
        const at = players.indexOf(target.player);
        const foeArmy = this.draftUnit(drafts[at]!, target.player, target.unit.id);
        const shelling = isFleet(mine.troops) && !isFleet(foeArmy.army!.troops) && !isAirborne(foeArmy.army!.troops);
        const volley = !isFleet(mine.troops) && !isAirborne(mine.troops) && isFleet(foeArmy.army!.troops);
        const away = Math.max(0, Math.hypot(change.x - foeArmy.x, change.y - foeArmy.y) - 1.5);
        const support = this.support(player, change, draft.now);
        const side = this.sideOf(draft.camp, mine, draft.now);
        const troops = shelling ? shoreFleet(mine.troops, away) : volley ? shoreShooters(mine.troops) : mine.troops;
        const shore = shelling || volley ? { shore: { role: "attack" as const, power: isFleet(mine.troops) ? shorePower(mine.troops, mine.leaders) : NAVY.shorePower } } : {};
        const seat: Seat = { unit: unit.id, player: player.id, side: { ...side, ...shore, troops, power: side.power * (1 + support) }, join: beat, log: randomUUID(), support };
        this.regroup(players, drafts, { ...rally, seats: [...rally.seats, seat] }, seat);
      }, { why: "vao_tran", detail: { dao: [unit.id, target.unit.id] } });
    });
  }

  /** Tính lại cả trận khi có đạo nhập thêm: những nhịp đã đánh giữ nguyên, mọi đạo còn trong trận nhận kết quả và giờ xong mới. */
  private regroup(players: readonly Player[], drafts: Draft[], rally: Rally, joiner: Seat): void {
    const now = drafts[0]!.now;
    const ground = rally.ground ?? undefined;
    const result = fightGroup(rally.seats, rally.foe, ground);
    const { target } = rally;
    const level = (army: StoredArmy) => (army.task.kind === "fight" ? army.task.level : undefined);
    const inBattle = (id: string, playerId: string) => {
      const i = players.findIndex((p) => p.id === playerId);
      const live = players[i]?.units.get(id);
      if (!live?.army || (id !== joiner.unit && live.army.battle?.rally?.id !== rally.id)) return null;
      return { i, unit: this.draftUnit(drafts[i]!, players[i]!, id) };
    };
    const found = rally.seats.map((s) => inBattle(s.unit, s.player));
    const joined = found[rally.seats.indexOf(joiner)]!.unit.army!;
    // Đạo nhập sau cùng cần thấy được trận của mình, nên còn lại ít nhất vài giây.
    const lasts = target ? battleSeconds(target.kind, result.defender.beats) : battleSeconds("beast", result.defender.beats, level(joined)!);
    const until = Math.max(now + 3_000, rally.since + Math.round(lasts * 1_000));
    const counts = rally.seats.map((s) => countTroops(fighters(s.side)));
    const foeCount = countTroops(fighters(rally.foe));
    const prey = target && inBattle(target.unit, target.player);
    // Cướp hàng tính lại theo kết quả mới: bên bị đánh thua thì các đạo thắng chia nhau, đạo nào thua thì mất phần hàng của mình.
    const haul = prey && !result.defender.won ? plunder(prey.unit.army!.load, target.dug !== undefined ? 1 : LOOT.share) : null;
    const winners = result.parties.reduce((n, p, i) => n + (p.won && found[i] ? counts[i]! : 0), 0);
    const taken: Haul[] = [];
    rally.seats.forEach((seat, i) => {
      const at = found[i];
      if (!at) return;
      const { unit, i: who } = at;
      const army = unit.army!;
      const before = army.task;
      const outcome = result.parties[i]!;
      const old = army.battle;
      const { loot: _loot, robbed: _robbed, netted: _netted, darted: _darted, ...kept } = old ?? {};
      const part = haul && outcome.won && winners ? { resource: haul.resource, amount: Math.floor((haul.amount * counts[i]!) / winners), gems: Math.floor((haul.gems * counts[i]!) / winners) } : null;
      const lost = prey && !outcome.won ? plunder(army.load, LOOT.share) : null;
      if (lost) taken.push(lost);
      const foeTroops = fighters(rally.foe);
      const drafted = drafts[who]!;
      const hp = i === rally.seats.indexOf(joiner) ? this.chiefHp(drafted.camp, army, now) : old?.hp ?? 0;
      army.battle = {
        ...kept, ...outcome, rally, log: seat.log, hp,
        ...(prey && { sent: foeTroops, foeId: target!.unit, foePlayer: target!.player }),
        ...(part && part.amount > 0 && { loot: part }), ...(lost && { robbed: lost }),
        ...(target && !outcome.won && hasTrait(foeTroops, "tha_luoi") && { netted: true as const }),
        ...(target && (hasTrait(foeTroops, "thoi_ong") || hasTrait(foeTroops, "tha_chong")) && { darted: true as const }),
      };
      const battle = { start: [counts[i]!, foeCount] as [number, number], history: outcome.history, orders: outcome.orders, rage: outcome.rage };
      if (target) {
        army.task = before.kind === "duel" ? { ...before, until, battle }
          : { kind: "duel", foe: this.foe(players[prey!.i]!, prey!.unit.army!), since: rally.since, until, battle, after: { kind: "return" } };
      } else {
        army.task = { ...(before as Extract<Army["task"], { kind: "fight" }>), since: before.kind === "fight" && before.since !== null ? before.since : rally.since, until, battle };
      }
      const mine = loggedArmy(this.loggedOwner(players[who]!, unit.id, army, now, seat.support), seat.side, outcome);
      const foe = prey ? loggedArmy(this.loggedOwner(players[prey.i]!, prey.unit.id, prey.unit.army!, now, 0), rally.foe, result.defender) : {
        beast: (army.task as Extract<Army["task"], { kind: "fight" }>).beast, level: level(army)!, bandit: (army.task as Extract<Army["task"], { kind: "fight" }>).bandit === true,
        troops: rally.foe.troops, start: foeCount, left: outcome.enemyLeft,
      };
      drafted.battles.push({ ...battleEntry(rally.since, until, unit, ground, this.tuningVersion, target?.kind ?? "beast", outcome, mine, foe), id: seat.log });
    });
    if (prey) {
      const army = prey.unit.army!;
      const { loot: _loot, robbed: _robbed, ...kept } = army.battle!;
      const robbed = haul ?? null;
      army.battle = { ...kept, ...result.defender, rally, ...(robbed && { robbed }), ...(taken[0] && { loot: taken[0] }) };
      const task = army.task as Extract<Army["task"], { kind: "duel" }>;
      army.task = { ...task, until, battle: { start: [foeCount, rally.seats.reduce((n, _, i) => n + (found[i] ? counts[i]! : 0), 0)], history: result.defender.history, orders: result.defender.orders, rage: result.defender.rage } };
    }
    const newcomer = found[rally.seats.indexOf(joiner)]!;
    const draft = drafts[newcomer.i]!;
    draft.reports.push(this.note(draft, newcomer.unit, `Đạo quân nhập trận đánh hội đồng, cùng ${rally.seats.length - 1} đạo khác đánh một đối thủ.`));
  }

  // ---------------------------------------------------------------- Đánh nhau giữa người chơi

  /** Đã là đồng minh thì dừng mọi việc đang đánh nhau: trận dở tính tới lúc này, quân đang kéo tới thì quay về. */
  private async truce(): Promise<void> {
    for (const player of this.players.values()) {
      for (const unit of player.units.values()) {
        const army = unit.army;
        if (!army || !this.atOddsWithAlly(player, unit)) continue;
        await this.enqueue(player, async () => {
          if (unit.army !== army || unit.busy || !player.units.has(unit.id) || !this.atOddsWithAlly(player, unit)) return;
          await this.change(player, (draft) => {
            const change = this.draftUnit(draft, player, unit.id);
            const mine = change.army!;
            const { task } = mine;
            if (task.kind !== "duel") {
              draft.reports.push(this.note(draft, change, "Bên kia giờ là người cùng liên minh hoặc đồng minh. Quân đang quay về."));
              return this.goHome(draft, player, change);
            }
            const { loot: _l, robbed: _r, netted: _n, darted: _d, seize: _s, resume: _m, ...battle } = mine.battle!;
            const cut = cutBattle(battle, task.battle.start, (draft.now - task.since) / (task.until - task.since));
            mine.battle = { ...battle, ...cut, truce: true };
            mine.task = { ...task, until: draft.now, battle: { ...task.battle, history: cut.history, orders: cut.orders, rage: cut.rage } };
          }, { why: "vao_tran", detail: { dao: [unit.id] } });
        });
      }
    }
  }

  private atOddsWithAlly(player: Player, unit: Unit): boolean {
    const { army, march } = unit;
    if (!army) return false;
    const { task, battle } = army;
    const friend = (id: string | undefined) => id !== undefined && this.alliances.friends(player.id, id);
    if (task.kind === "duel") {
      if (!battle || battle.truce || task.until <= Date.now()) return false;
      // Bên bị đánh hội đồng chỉ dừng khi mọi đạo đang đánh đều đã là đồng minh.
      const rally = battle.rally;
      if (rally?.target?.unit === unit.id) return rally.seats.every((s) => friend(s.player));
      return friend(battle.foePlayer);
    }
    if (!march) return false;
    if (task.kind === "raid") return friend(this.ownerOf(task.unit)?.player.id);
    if (task.kind === "storm") return friend(this.outposts.get(task.outpost)?.owner);
    if (task.kind === "siege") return this.alliances.friendly(this.alliances.of(player.id)?.id, this.alliances.flag(task.flag)?.ally);
    return false;
  }

  /** Ghép trận cho những đạo đã tới nơi, đốt cờ không ai giữ, dập lửa khi quân đốt đã đi. */
  private async warStep(): Promise<void> {
    const now = Date.now();
    const at = { siege: new Map<string, [Player, Unit][]>(), guard: new Map<string, [Player, Unit][]>() };
    const fighting = { siege: new Set<string>(), guard: new Set<string>() };
    const hunters: [Player, Unit][] = [];
    const raids: [Player, Unit, string][] = [];
    const plunders: [Player, Unit, Extract<Army["task"], { kind: "plunder" }>][] = [];
    const storms = new Map<string, [Player, Unit][]>();
    const defended = new Map<string, [Player, Unit][]>();
    const besetting = new Set<string>();
    await this.truce();
    await this.sieges.step(now);
    await this.ferries.step(now);
    for (const player of this.players.values()) {
      for (const unit of player.units.values()) {
        const task = unit.army?.task;
        if (!task || unit.march) continue;
        if (task.kind === "camp") {
          // Đội ra giữ lúc bị cướp đánh xong tự về ở bước kết thúc trận, còn đứng đây là đang chờ vào trận.
          if (task.siege.startsWith(CAMP_GUARD)) {
            const raider = this.ownerOf(task.siege.slice(CAMP_GUARD.length))?.unit.army?.task.kind;
            if (raider !== "plunder" && raider !== "duel") await this.sendHome(player, unit, "Hết địch ở cổng trại. Đội giữ trại quay vào.");
            continue;
          }
          const siege = this.sieges.get(task.siege);
          if (!siege || !this.sieges.side(player, siege)) await this.sendHome(player, unit, "Cuộc vây ở đây đã kết thúc. Quân đang quay về.");
        } else if (task.kind === "storm") storms.set(task.outpost, [...(storms.get(task.outpost) ?? []), [player, unit]]);
        else if (task.kind === "rest") defended.set(task.outpost, [...(defended.get(task.outpost) ?? []), [player, unit]]);
        else if (task.kind === "duel" && task.after.kind === "rest") besetting.add(task.after.outpost);
        else if (task.kind === "raid") raids.push([player, unit, task.unit]);
        else if (task.kind === "plunder") plunders.push([player, unit, task]);
        else if (task.kind === "fight" && task.since === null) hunters.push([player, unit]);
        else if (task.kind === "siege" || task.kind === "guard") at[task.kind].set(task.flag, [...(at[task.kind].get(task.flag) ?? []), [player, unit]]);
        else if (task.kind === "duel" && "flag" in task.after) fighting[task.after.kind].add(task.after.flag);
      }
    }

    for (const [player, unit, targetId] of raids) {
      const target = this.ownerOf(targetId);
      const there = target?.unit.army && !target.unit.march && isWarLand(target.unit.x, target.unit.y)
        && Math.hypot(target.unit.x - unit.x, target.unit.y - unit.y) < this.strikeReach(unit.army!.troops, target.unit.army.troops) && !this.refusal(player, target.player)
        && !this.inFort(target.player, target.unit);
      if (!there || target.unit.army!.task.kind === "boss") await this.sendHome(player, unit, "Tới nơi thì đạo quân kia đã đi. Quân đang quay về.");
      else if (target.unit.army!.task.kind !== "duel") await this.duel([player, unit], [target.player, target.unit]);
      else if (target.unit.army!.battle?.rally?.target?.unit === targetId) await this.joinRaid(player, unit);
    }
    for (const [player, unit] of hunters) await this.joinHunt(player, unit);
    for (const [player, unit, task] of plunders) await this.strikeCamp(player, unit, task, now);

    for (const [id, attackers] of storms) {
      const outpost = this.outposts.get(id);
      const able: [Player, Unit][] = [];
      for (const [player, unit] of attackers) {
        const refusal = outpost ? this.outposts.refusal(player, outpost) : "Doanh trại ở đây không còn.";
        if (refusal) await this.sendHome(player, unit, `${refusal} Quân đang quay về.`);
        else able.push([player, unit]);
      }
      if (!outpost || !able.length) continue;
      const inside = defended.get(id) ?? [];
      for (let i = 0; i < Math.min(able.length, inside.length); i++) await this.duel(able[i]!, inside[i]!);
      if (!inside.length && !besetting.has(id)) await this.burnOutpost(outpost, able[0]!);
    }

    for (const flag of new Set([...at.siege.keys(), ...this.alliances.burning()])) {
      const state = this.alliances.flag(flag);
      const siege = (at.siege.get(flag) ?? []).filter(([p]) => state && this.alliances.canSiege(p, state));
      for (const [player, unit] of at.siege.get(flag) ?? []) {
        if (!siege.some(([, u]) => u === unit)) await this.sendHome(player, unit, state ? "Không hạ được cờ này nữa. Quân đang quay về." : "Cờ ở đây đã hạ xong. Quân đang quay về.");
      }
      if (!state) continue;
      const guards = (at.guard.get(flag) ?? []).filter(([p]) => this.alliances.of(p.id)?.id === state.ally);
      const pairs = Math.min(siege.length, guards.length);
      for (let i = 0; i < pairs; i++) await this.duel(siege[i]!, guards[i]!);
      const held = guards.length > 0 || fighting.guard.has(flag);
      if (siege.length === 0 && !fighting.siege.has(flag)) await this.alliances.putOut(state);
      else if (held) continue;
      else if (!state.burn && siege.length) await this.alliances.setFire(state, siege[0]![0]);
      else if (state.burn && state.burn.until <= now) await this.alliances.raze(state);
    }
  }

  /** Đạo đang đứng chờ lấy phần hàng này rồi mang về, trong sức chở. tell nhận bản nháp của người cướp, rồi của others. */
  async ambush(player: Player, unitId: string, { resource, amount }: { resource: Good; amount: number }, others: readonly Player[], tell: (drafts: Draft[], taken: Haul) => void, write: (tx: Transaction<Database>) => Promise<void>): Promise<void> {
    const all = [player, ...others];
    await this.holding(all, () => this.changeMany(all, (drafts) => {
      const draft = drafts[0]!;
      const unit = this.draftUnit(draft, player, unitId);
      const army = unit.army!;
      const room = Math.floor(carryPoints(draft.camp, army.troops) / goodPoints(resource));
      const taken = this.grab(army, { resource, amount: Math.min(amount, room), gems: 0 });
      if (!taken) throw new CommandError("Đạo này không còn khiêng thêm được.");
      this.goHome(draft, player, unit);
      tell(drafts, taken);
    }, { why: "cuop_hang", detail: { dao: unitId }, write }));
  }

  /** Không còn ai giữ: đốt doanh trại. Quân của chủ đang đi tới đó sẽ tự quay về trại. */
  private burnOutpost(outpost: StoredOutpost, [player, unit]: [Player, Unit]): Promise<void> {
    const owner = this.players.get(outpost.owner)!;
    const { army } = unit;
    return this.holding([player, owner], async () => {
      if (unit.army !== army || unit.march || unit.busy || !this.outposts.get(outpost.id)) return;
      // Vừa có quân của chủ về tới trong lúc chờ lượt thì để nhịp sau ghép trận.
      if ([...owner.units.values()].some((u) => !u.march && u.army && "outpost" in postOf(u.army) && (postOf(u.army) as { outpost: string }).outpost === outpost.id)) return;
      await this.changeMany([player, owner], ([mine, theirs]) => {
        const change = this.draftUnit(mine!, player, unit.id);
        const where = Outposts.where(outpost.x, outpost.y);
        mine!.reports.push(this.note(mine!, change, `Đã đốt doanh trại của ${owner.name} ở ${where}. Quân đang quay về.`));
        this.goHome(mine!, player, change);
        theirs!.struck.add(outpost.id);
        const lost = this.abandon(theirs!, owner, outpost.id);
        theirs!.reports.push({ id: randomUUID(), at: theirs!.now, x: outpost.x, y: outpost.y, kind: "note", text: `Doanh trại ở ${where} đã bị ${player.name} đốt mất.${lost ? ` ${lost} lính bị thương nằm ở đó không đi được, coi như mất.` : ""}` });
      }, { why: "danh_nguoi", detail: { doanh_trai: outpost.id } });
    });
  }

  /** Doanh trại bị phá: người bị thương nằm ở đó không đi được. Trả về số lính mất. */
  private abandon(draft: Draft, owner: Player, outpostId: string): number {
    const { camp } = draft;
    let lost = 0;
    for (const { id, army } of [...owner.units.values()]) {
      if (army?.fled !== outpostId) continue;
      const change = this.draftUnit(draft, owner, id);
      const gone = countTroops(change.army!.wounded);
      change.army!.wounded = {};
      delete change.army!.fled;
      camp.away -= gone;
      lost += gone;
      this.vanished(draft, change);
    }
    // Giường của doanh trại này không còn, người đang nằm quá số giường còn lại cũng mất.
    let excess = countTroops(camp.wounded) + jobTroops(camp) - this.bedCount(draft, owner);
    for (const [key, count] of Object.entries(camp.wounded)) {
      const gone = Math.max(0, Math.min(excess, count));
      if (!gone) continue;
      addTroops(camp.wounded, { [key]: gone }, -1);
      excess -= gone;
      lost += gone;
    }
    return lost;
  }

  /** Số giường cho người bị thương: Lều Lá Thuốc cộng các doanh trại ngoài đã dựng xong. */
  private bedCount({ camp, now, struck }: Draft, player: Player): number {
    const fields = this.outposts.of(player.id).filter((o) => o.readyAt <= now && !struck.has(o.id)).length;
    return wardCapacity(camp) + fields * outpostBeds(camp);
  }

  sendHome(player: Player, unit: Unit, text: string): Promise<void> {
    const { army } = unit;
    return this.enqueue(player, async () => {
      if (unit.army !== army || unit.march || unit.busy || !player.units.has(unit.id)) return;
      await this.change(player, (draft) => {
        const change = this.draftUnit(draft, player, unit.id);
        draft.reports.push(this.note(draft, change, text));
        this.goHome(draft, player, change);
      }, { why: "xong_viec_ngoai", detail: { dao: unit.id } });
    });
  }

  /** Hai đạo vào trận. Kết quả tính ngay và ghi cho cả hai trong một giao dịch, rồi mỗi bên tự kết thúc khi hết giờ. */
  duel(...sides: [[Player, Unit], [Player, Unit]]): Promise<void> {
    const armies = sides.map(([, unit]) => unit.army);
    return this.holding(sides.map(([p]) => p), async () => {
      if (sides.some(([p, u], i) => u.army !== armies[i] || u.march || u.busy || !p.units.has(u.id))) return;
      const players = sides.map(([p]) => p);
      await this.changeMany(players, (drafts) => {
        const units = sides.map(([p, u], i) => this.draftUnit(drafts[i]!, p, u.id));
        const [mine, theirs] = units.map((u) => u.army!) as [StoredArmy, StoredArmy];
        const { task } = theirs;
        const dug = task.kind === "gather" && task.until !== null ? task.site : undefined;
        if (dug !== undefined) this.harvest(drafts[1]!, theirs);
        const seize = mine.task.kind === "raid" ? dug : undefined;
        const ground = this.groundUnder(units[1]!);
        // Đánh qua mép nước. Thuyền đánh vào bờ: chỉ thuyền ném tới nơi mới tham gia. Quân bờ đánh xuống: chỉ quân bắn ném tham gia.
        const shelling = isFleet(mine.troops) && !isFleet(theirs.troops) && !isAirborne(theirs.troops);
        const volley = !isFleet(mine.troops) && !isAirborne(mine.troops) && isFleet(theirs.troops);
        const away = Math.max(0, Math.hypot(units[0]!.x - units[1]!.x, units[0]!.y - units[1]!.y) - 1.5);
        const support = players.map((p, i) => this.support(p, units[i]!, drafts[i]!.now));
        const force = [mine, theirs].map((a, i) => {
          const side = this.sideOf(drafts[i]!.camp, a, drafts[i]!.now);
          // Quân trong doanh trại có cọc và lều che chắn nên đánh trả mạnh hơn.
          const troops = i !== 0 ? a.troops : shelling ? shoreFleet(a.troops, away) : volley ? shoreShooters(a.troops) : a.troops;
          const shore = shelling || volley
            ? { shore: { role: i === 0 ? "attack" as const : "defend" as const, power: isFleet(a.troops) ? shorePower(a.troops, a.leaders) : NAVY.shorePower } } : {};
          return { ...side, ...shore, troops, power: side.power * (a.task.kind === "rest" ? 1 + OUTPOST.guard : a.task.kind === "guard" ? 1 + FLAG.guard : 1) * (1 + support[i]!)
            // Quắp Đá thả đá vào quân đang đứng ở rào trại.
            * (i === 0 && theirs.task.kind === "camp" && hasTrait(a.troops, "quap_da") ? 1 + AIR.walls : 1) };
        });
        const attack = fight(force[0]!, force[1]!, ground);
        const defend = { ...fight(force[1]!, force[0]!, ground), won: !attack.won };
        const now = drafts[0]!.now;
        // Đánh giành cờ hay vây trại thì đánh lâu hơn gặp nhau ngoài đồng, để đồng minh kịp tới.
        const held = mine.task.kind === "siege" || mine.task.kind === "camp" || mine.task.kind === "plunder";
        const kind = held ? "siege" : "field";
        const until = now + Math.round(battleSeconds(kind, attack.beats) * 1_000);
        const [attacker, defender] = [mine, theirs].map((army, i) => loggedArmy(this.loggedOwner(players[i]!, units[i]!.id, army, now, support[i]!), force[i]!, [attack, defend][i]!));
        const entry = battleEntry(now, until, units[1]!, ground, this.tuningVersion, kind, attack, attacker!, defender!);
        drafts[0]!.battles.push(entry);
        // Đánh ngoài đồng thì đạo khác tới sau còn nhập trận được. Giành cờ, phá doanh trại vẫn ghép từng cặp.
        const rally: Rally | undefined = mine.task.kind !== "raid" ? undefined : {
          id: entry.id, since: now, foe: force[1]!, ground: ground ?? null,
          seats: [{ unit: units[0]!.id, player: players[0]!.id, side: force[0]!, join: 0, log: entry.id, support: support[0]! }],
          target: { unit: units[1]!.id, player: players[1]!.id, kind, ...(dug !== undefined && { dug }) },
        };
        [mine, theirs].forEach((army, i) => {
          const foe = [theirs, mine][i]!;
          const result = [attack, defend][i]!;
          const before = army.task;
          // Đang khai thác mà thua thì mất hết phần đã đào, còn lại chỉ mất một nửa hàng đang mang.
          const loser = result.won ? foe : army;
          const haul = plunder(loser.load, dug !== undefined && loser === theirs ? 1 : LOOT.share);
          army.battle = {
            ...result, ...(rally && { rally }), log: entry.id, hp: this.chiefHp(drafts[i]!.camp, army, now), sent: foe.troops, foeId: units[1 - i]!.id, foePlayer: players[1 - i]!.id, ...(haul && { [result.won ? "loot" : "robbed"]: haul }), ...(i === 0 && seize !== undefined && { seize }), ...(i === 1 && dug !== undefined && { seize: dug, resume: true as const }),
            ...(!result.won && hasTrait(foe.troops, "tha_luoi") && { netted: true as const }), ...((hasTrait(foe.troops, "thoi_ong") || hasTrait(foe.troops, "tha_chong")) && { darted: true as const }),
          };
          army.task = {
            kind: "duel", foe: this.foe(players[1 - i]!, foe), since: now, until,
            battle: { start: [countTroops(fighters(force[i]!)), countTroops(fighters(force[1 - i]!))], history: result.history, orders: result.orders, rage: result.rage },
            after: before.kind === "guard" || before.kind === "siege" || before.kind === "camp" || before.kind === "rest" || before.kind === "storm" || before.kind === "hold" ? before : before.kind === "plunder" ? { ...before, cleared: true } : { kind: "return" },
          };
        });
      }, { why: "vao_tran", detail: { dao: sides.map(([, u]) => u.id) } });
    });
  }

  /** Chừng này ô là đủ gần để vào trận. Thuyền đánh lên bờ hoặc lên trời thì đứng xa hơn. */
  private strikeReach = (mine: Troops, theirs: Troops): number =>
    isFleet(mine) ? (isFleet(theirs) ? 3 : Math.max(shoreReach(mine), isAirborne(theirs) ? NAVY.reach : 0) + 1.5)
      : isFleet(theirs) && !isAirborne(mine) ? NAVY.reach + 1.5 : 3;

  /** Sức cộng thêm nhờ đội bay và thuyền ném của mình hoặc của liên minh đang đậu gần. Không cộng cho chính đội đó. */
  private support(player: Player, at: { id: string; x: number; y: number }, now: number): number {
    const ally = this.alliances.of(player.id)?.id;
    let [air, ships] = [0, 0];
    for (const other of this.players.values()) {
      if (other !== player && (!ally || this.alliances.of(other.id)?.id !== ally)) continue;
      for (const { id, x, y, march, army } of other.units.values()) {
        if (id === at.id || march || !army || army.task.kind !== "hold" || vigorState(meterAt(army.vigor, now, this.pace)) === "spent") continue;
        const away = Math.hypot(x - at.x, y - at.y);
        if (away <= JOINT.air.within && isAirborne(army.troops)) air = JOINT.air.power;
        if (away <= JOINT.ships.within && Object.keys(army.troops).some((key) => BRANCH[parseTroop(key).branch].role === "be_lao")) ships = JOINT.ships.power;
      }
    }
    return air + ships;
  }

  private foe = (player: Player, army: StoredArmy): Foe =>
    ({ name: player.name, tag: this.alliances.of(player.id)?.tag ?? null, faction: player.faction, look: mainBranch(army), ...(army.leaders && { leader: army.leaders.chief }), ...(isSolo(army) && { solo: true as const }) });

  /** Rút giữa trận đánh thú: người gục tính tới lúc này, bầy còn lại bao nhiêu máu thì giữ rồi lành dần. */
  private quitHunt(draft: Draft, player: Player, unit: UnitChange): void {
    const army = unit.army!;
    const task = army.task as Extract<Army["task"], { kind: "fight" }>;
    const battle = army.battle!;
    const cut = cutBattle(battle, task.battle!.start, (draft.now - task.since!) / (task.until! - task.since!));
    army.battle = { ...battle, ...cut, truce: true };
    const site = this.sites.get(task.site);
    // Còn đạo khác đang đánh thì trận của họ đã tính sẵn, không đụng tới máu bầy.
    if (site && [...site.holders.keys()].every((id) => id === unit.id)) {
      const whole = countTroops(beastTroops(task.beast, task.level, task.alpha));
      site.hurt = { left: cut.enemyLeft / Math.max(1, whole), at: draft.now };
    }
    this.finishFight(draft, player, unit, army, task);
    delete army.battle;
    site?.holders.delete(unit.id);
  }

  /** Bầy thú đang bị thương thì lúc này còn bao nhiêu phần. */
  private beastHealth(id: string, now: number): number {
    const hurt = this.sites.get(id)?.hurt;
    return hurt ? Math.min(1, hurt.left + ((now - hurt.at) * this.pace) / (BEAST_HEAL_SECONDS * 1_000)) : 1;
  }

  /** Trả về true khi đạo quân thắng và ở lại. */
  private finishDuel(draft: Draft, player: Player, unit: UnitChange, army: StoredArmy, task: Extract<Army["task"], { kind: "duel" }>): boolean {
    const battle = army.battle!;
    const sent = { ...army.troops };
    const chief = army.leaders?.chief;
    const solo = isSolo(army);
    const ring = ringAt(unit.x, unit.y);
    const lose = (from: Pick<Army, "troops" | "wounded">, fallen: Troops): void => {
      addTroops(from.troops, fallen, -1);
      addTroops(from.wounded, fallen);
    };
    lose(army, battle.fallen);
    // Thuyền chìm thì một phần quân đang chở cũng gục theo.
    if (army.cargo && !battle.won && !battle.truce) lose(army.cargo, scaled(army.cargo.troops, (NAVY.cargoLoss * countTroops(battle.fallen)) / Math.max(1, countTroops(sent))));
    const dead = this.fitBeds(draft, player, army);
    if (battle.darted) army.slowUntil = draft.now + (TRAIT.dartHours * HOUR) / this.pace;
    const toll = this.afterBattle(draft, unit, army, solo, sent);
    if (this.vanished(draft, unit)) {
      draft.reports.push({ ...this.place(draft, unit), kind: "duel", ...(battle.truce && { truce: true as const }), ...(battle.log && { battle: battle.log }), foe: task.foe, won: battle.won, ...(battle.broke && { end: battleEnd(battle) }), sent, fallen: battle.fallen, ...(battle.revived && { revived: battle.revived }), enemy: task.battle.start[1], enemyLeft: battle.enemyLeft, orders: battle.orders, ...(chief && { chief }), dead, ...toll });
      return true;
    }
    if (battle.won && ring && battle.foePlayer) earn(draft.camp, "thang_nguoi", this.pace, { once: `danh:${battle.foePlayer}` });
    const { robbed } = battle;
    if (robbed && army.load) {
      const { amount, gems = 0, ...load } = army.load;
      army.load = amount > robbed.amount || load.extra || load.spoils ? { ...load, amount: amount - robbed.amount, ...(gems > robbed.gems && { gems: gems - robbed.gems }) } : null;
    }
    const looted = battle.loot && !army.load && !solo && task.after.kind !== "rest" ? this.grab(army, battle.loot) : null;
    const seized = battle.won && battle.seize !== undefined && this.seize(draft, player, unit, army, battle.seize, battle.resume);
    draft.reports.push({
      ...this.place(draft, unit), kind: "duel", ...(battle.truce && { truce: true as const }), ...(battle.log && { battle: battle.log }), foe: task.foe, won: battle.won, ...(battle.broke && { end: battleEnd(battle) }), sent, fallen: battle.fallen, ...(battle.revived && { revived: battle.revived }), enemy: task.battle.start[1], enemyLeft: battle.enemyLeft,
      dead, orders: battle.orders, ...(chief && { chief }), ...toll, ...(looted && { looted }), ...(robbed && { robbed }), ...(seized && { seized: true as const }),
    });
    if (seized) {
      delete army.battle;
      return true;
    }
    const { after } = task;
    const stays = (battle.won || battle.truce) && !looted && after.kind !== "return"
      && (!("flag" in after) || this.alliances.flag(after.flag) !== undefined) && (after.kind !== "camp" || this.sieges.get(after.siege) !== undefined)
      && (!("outpost" in after) || this.outposts.get(after.outpost) !== undefined);
    // Thua ngay trong doanh trại thì chỗ đó sắp mất, phải rút về trại chính.
    if (!battle.won && !battle.truce && after.kind === "rest") {
      delete army.base;
      army.fled = after.outpost;
    }
    if (!stays) {
      // Đình chiến thì không tính là vỡ trận, đi về không bị chậm.
      if (battle.truce) delete army.battle;
      return false;
    }
    delete army.battle;
    army.task = after.kind === "rest" ? { ...after, since: draft.now } : after;
    return true;
  }

  /** Thắng trận ở mỏ thì đào tiếp, mang theo phần đang có, tới khi đủ sức khiêng của số lính còn lại. Không đào thêm được thì trả về false để đi về. */
  private seize(draft: Draft, player: Player, unit: UnitChange, army: StoredArmy, id: string, resume?: true): boolean {
    const site = this.sites.get(id);
    // Quân bay và tướng đi một mình không khiêng được, thuyền chỉ lấy được bãi trên biển, ném từ xa thì không đứng ở mỏ.
    if (!site || site.content.kind !== "node" || site.points <= 0 || isFull(site) || this.sites.opensAt(site, draft.now) !== null) return false;
    if (Math.floor(unit.x) !== site.x || Math.floor(unit.y) !== site.y) return false;
    if (!countTroops(army.troops) || isAirborne(army.troops) || isFleet(army.troops) !== Boolean(site.mine?.sea)) return false;
    const task = { kind: "gather" as const, site: id, resource: site.content.resource, since: null, until: null };
    // Một đạo chỉ mang được một loại hàng.
    if (army.load && army.load.resource !== task.resource) return false;
    if (carryPoints(draft.camp, army.troops) - loadPoints(army.load, task.resource) < 1) return false;
    army.task = task;
    this.startGather(draft, player, unit.id, army, task, site, resume);
    site.holders.set(unit.id, army.harvest!.points);
    return true;
  }

  /** Chất của cướp được lên đạo quân. */
  private grab(army: StoredArmy, { resource, amount, gems }: Haul): Haul | null {
    if (!amount && !gems) return null;
    army.load = { resource, amount, round: 1, ...(gems && { gems }) };
    return { resource, amount, gems };
  }

  /** Cử một đội trong trại ra giữ một mặt rào. Trả về mã đội vừa cử, null khi trong trại hết lính. */
  async postGuard(owner: Player, siege: string, face: number): Promise<string | null> {
    if (!countTroops(owner.state.troops)) return null;
    let sent: string | null = null;
    await this.holding([owner], () => this.change(owner, (draft) => {
      const { camp, now } = draft;
      const troops = pickGuard(camp, BATTLE.branches);
      const count = countTroops(troops);
      if (!count) return;
      const [x, y] = facePoint(owner.camp, face);
      addTroops(camp.troops, troops, -1);
      camp.away += count;
      const id = randomUUID();
      const chief = bestLeader(camp, leadersOut(owner), now, this.pace);
      draft.units.set(id, {
        id, kind: "army", x: x + 0.5, y: y + 0.5, march: null,
        army: { troops, wounded: {}, task: { kind: "camp", siege, face }, load: null, food: 0, vigor: fullMeter(now), garrison: true, ...(chief && { leaders: { chief } }) },
      });
      sent = id;
    }, { why: "giu_rao", detail: { vay: siege, mat: face } }));
    return sent;
  }

  // ---------------------------------------------------------------- Dời trại

  relocate(playerId: string, commandId: string, x: number, y: number, item = false): Promise<void> {
    return this.councilCommand(playerId, commandId, (player) => this.holding([player], async () => {
      const now = Date.now();
      const since = now - player.movedAt;
      if (!item && since * this.pace < RELOCATE.gapHours * HOUR) throw new CommandError(`Hai lần dời trại phải cách nhau ${RELOCATE.gapHours} giờ.`);
      if ([...player.units.values()].some((u) => u.army && (!u.army.ferry || u.army.cargo))) throw new CommandError("Hãy gọi hết các đạo quân về trước khi dời trại.");
      if (this.sieges.of(playerId)) throw new CommandError("Trại đang bị vây, không dời đi chỗ khác được.");
      this.nature.requireCalm(player, x, y, now);
      const land = landOwner(x, y);
      if (land && land !== player.faction) throw new CommandError("Đây là vùng nhà của phe khác.");
      if (!land) {
        this.requireOpen(x, y, now, player);
        if (ringAt(x, y) === "ron_nuoc") throw new CommandError("Không đặt trại trong Rốn Nước được.");
        if (player.state.war.exileUntil > now) throw new CommandError("Bạn vừa rời vùng giữa, chưa quay lại đặt trại được.");
      }
      if (!item && !this.alliances.holdsLand(playerId, x, y)) throw new CommandError("Hãy chọn một chỗ trong đất liên minh của bạn.");
      this.passes.requireClear(x, y);
      if (!this.hasRoomForCamp(x, y)) throw new CommandError("Chỗ này quá chật, vướng nước hoặc núi.");
      if ([...this.players.values()].some((p) => p !== player && Math.hypot(p.camp.x - x, p.camp.y - y) < RELOCATE.campGap)) throw new CommandError("Chỗ này sát trại người khác quá.");
      if (this.alliances.flagNear(x, y, FLAG.campGap)) throw new CommandError("Chỗ này sát cột cờ quá.");
      if (this.outposts.near(x, y, OUTPOST.gap)) throw new CommandError("Chỗ này sát doanh trại quá.");
      const near = this.sites.near(x, y, SITES.campClearing);
      if (near.some((s) => s.mine || s.content.kind === "ruin" || s.content.kind === "dock")) throw new CommandError("Chỗ này sát mỏ lớn, bến hoặc phế tích quá.");
      if (near.some((s) => s.holders.size)) throw new CommandError("Đang có quân làm việc ngay cạnh chỗ này.");
      const camp = { x, y };
      try {
        await this.change(player, (draft) => {
          if (item) {
            if (draft.camp.moveOrders < 1) throw new CommandError(`Bạn đã hết ${MOVE_ORDER.name}. Chế thêm trong Thùng đồ.`);
            draft.camp.moveOrders--;
          } else if (since * this.pace < RELOCATE.freeDays * DAY) {
            const cost = tripsToBag(draft.camp, RELOCATE.trips);
            if (!canPay(draft.camp, cost)) throw new CommandError(`Lượt miễn phí chưa hồi. Dời lúc này tốn ${RELOCATE.trips} chuyến tài nguyên, trại chưa đủ.`);
            pay(draft.camp, cost);
          }
          this.followCamp(draft, player, camp);
        }, { why: "relocate", detail: { x, y, ...(item && { lenh: 1 }) }, commandId, write: async (tx) => { await tx.updateTable("players").set({ camp_x: x, camp_y: y, ...(!item && { moved_at: new Date(now) }) }).where("id", "=", playerId).execute(); } });
      } catch (error) {
        if ((error as { constraint?: string }).constraint === "players_camp_x_camp_y_key") throw new CommandError("Chỗ này vừa có người dựng trại.");
        throw error;
      }
      if (!item) player.movedAt = now;
      this.settleCamp(player, camp, CAMP_VISION);
    }));
  }

  /** Đội đang ở trại thì dọn theo, đạo đang trên đường về thì đổi hướng tới trại mới. */
  private followCamp(draft: Draft, player: Player, camp: { x: number; y: number }): void {
    const region = regionAt(camp.x, camp.y);
    if (draft.camp.lore.region !== region) Object.assign(draft.camp.lore, { region, since: draft.now });
    let scouts = 0;
    for (const unit of player.units.values()) {
      if (!unit.army) {
        const { x, y } = this.newScout(player.id, camp, scouts++);
        if (!unit.march) draft.units.set(unit.id, { id: unit.id, kind: unit.kind, x, y, march: null, army: null });
      } else if (unit.army.task.kind === "return") this.goHome(draft, player, this.draftUnit(draft, player, unit.id), camp);
    }
  }

  private settleCamp(player: Player, camp: { x: number; y: number }, vision: number): void {
    player.camp = camp;
    player.version++;
    this.sendTo(player.id, { t: "moved", camp });
    this.showSites(this.sites.clearFor(camp.x, camp.y), true);
    this.adaptedAt = 0;
    this.reveal(player, camp.x, camp.y, vision);
    this.alliances.tell(this.alliances.of(player.id));
  }

  /** Đưa cả trại về một chỗ trống ở vùng nhà ngay lập tức, kể cả khi còn quân ở ngoài. `others` là những người cùng đổi trong giao dịch này. Phải đang ở trong inCouncil. */
  async sendCampHome(player: Player, others: readonly Player[], plan: (drafts: Draft[]) => void, write: (tx: Transaction<Database>) => Promise<void>, reason: Reason): Promise<void> {
    const all = [player, ...others];
    await this.holding(all, async () => {
      for (;;) {
        // Trại bị đẩy về thì luôn phải có chỗ, nên khi vùng nhà chật được đứng sát như lúc tự dời trại.
        const [x, y] = this.pickCampSite(player.faction, [...CAMP_SPACING, RELOCATE.campGap]);
        try {
          await this.changeMany(all, (drafts) => {
            this.followCamp(drafts[0]!, player, { x, y });
            plan(drafts);
          }, { ...reason, write: async (tx) => {
            await tx.updateTable("players").set({ camp_x: x, camp_y: y }).where("id", "=", player.id).execute();
            await write(tx);
          } });
          return this.settleCamp(player, { x, y }, START_REVEAL);
        } catch (error) {
          // Vừa có người mới được xếp đúng chỗ này: tìm chỗ khác.
          if ((error as { constraint?: string }).constraint !== "players_camp_x_camp_y_key") throw error;
        }
      }
    });
  }

  /** Mỗi ngày người có quân đứng giữ cờ được điểm Săn đánh một lần. */
  private rewardGuards(): void {
    for (const player of this.players.values()) {
      const guarding = [...player.units.values()].some(({ march, army }) => !march && army?.task.kind === "guard" && this.alliances.flag(army.task.flag));
      if (!guarding || doneToday({ ...player.state, at: Date.now() }, FLAG_KEY, this.pace)) continue;
      this.enqueue(player, () => this.change(player, ({ camp }) => { earn(camp, "giu_co", this.pace, { once: FLAG_KEY }); }, { why: "giu_co" })).catch(logError);
    }
  }

  /** Bỏ một chỗ khỏi bản đồ và báo cho người đang thấy nó. */
  dropSite(site: SiteState): void {
    this.sites.remove(site);
    this.showSites([site], true);
  }

  /** Chỗ cho Đám Cướp Đói đứng: đất trống gần đó, không sát trại, cờ hay bãi nào. */
  banditSpot(x: number, y: number, reach: number): [number, number] | null {
    const camps = [...this.players.values()].map((p) => p.camp);
    return this.terrain.nearest(Math.round(x), Math.round(y), (tx, ty) => regionAt(tx, ty) === regionAt(x, y) && this.sites.fits(this.terrain, tx, ty)
      && !this.alliances.flagNear(tx, ty, FLAG.campGap) && !this.outposts.near(tx, ty, OUTPOST.gap) && !camps.some((c) => Math.hypot(c.x - tx, c.y - ty) <= SITES.campClearing), reach);
  }

  addRuin(x: number, y: number, content: Extract<SiteState["content"], { kind: "ruin" }>): void {
    this.showSites([this.sites.addRuin(x, y, content)]);
  }

  /** Mở mây cho một người mà không cần quân đi tới, ví dụ quanh cờ liên minh. */
  reveal(player: Player, x: number, y: number, radius: number): void {
    const opened = player.explored.reveal(x + 0.5, y + 0.5, radius);
    if (opened.length) for (const session of player.sessions) this.sendCells(session, opened);
  }

  private enterCamp(draft: Draft, player: Player, unit: UnitChange): void {
    const { camp } = draft;
    const army = unit.army!;
    const { cargo } = army;
    camp.away -= countTroops(army.troops) + countTroops(army.wounded) + cargoCount(army);
    camp.resources.luong += Math.max(0, army.food);
    addTroops(camp.troops, army.troops);
    if (cargo) {
      addTroops(camp.troops, cargo.troops);
      addTroops(army.wounded, cargo.wounded);
    }
    // Lều Lá Thuốc và giường ở các doanh trại ngoài đều hết chỗ thì người bị thương không có chỗ nằm, không qua khỏi.
    let beds = Math.max(0, this.bedCount(draft, player) - countTroops(camp.wounded) - jobTroops(camp));
    let lost = 0;
    for (const [key, count] of Object.entries(army.wounded)) {
      const stay = Math.min(beds, count);
      beds -= stay;
      if (stay) addTroops(camp.wounded, { [key]: stay });
      lost += count - stay;
    }
    if (lost) draft.reports.push(this.note(draft, unit, noBeds(lost)));
    if (army.load) {
      pay(camp, { [army.load.resource]: army.load.amount }, 1);
      if (army.load.spoils) pay(camp, army.load.spoils, 1);
      camp.stats.trips++;
      tally(camp, "trips", 1);
      const gems = takeGems(camp, army.load.gems ?? 0, draft.now, this.pace);
      if (army.load.extra) addMaterial(camp, army.load.extra.material, army.load.extra.count);
      draft.reports.push({ ...this.place(draft, unit), kind: "gather", ...army.load, gems });
    }
    draft.removed.add(unit.id);
  }

  private place = (draft: Draft, { x, y }: UnitChange) => ({ id: randomUUID(), at: draft.now, x: Math.floor(x), y: Math.floor(y) });
  note = (draft: Draft, unit: UnitChange, text: string): Report => ({ ...this.place(draft, unit), kind: "note", text });

  enqueue<T>(player: Player, work: () => Promise<T>): Promise<T> {
    const result = player.queue.then(work);
    player.queue = result.catch(() => {});
    return result;
  }

  /** Ghi chung nhiều người trong một câu lệnh. Giữ lượt của họ trong lúc ghi, để lệnh chạy cùng lúc không bị bản cũ hơn ghi đè. */
  private async saveExplored(): Promise<void> {
    const dirty = [...this.players.values()].filter((p) => p.explored.isDirty);
    for (let i = 0; i < dirty.length; i += EXPLORED_BATCH) {
      const batch = dirty.slice(i, i + EXPLORED_BATCH);
      await this.inCouncil(() => this.holding(batch, async () => {
        const taken = batch.map((player) => ({ player, blocks: player.explored.takeDirty() }));
        try {
          await writeExplored(this.db, taken.flatMap(({ player, blocks }) => blocks.map((block) => ({ playerId: player.id, block }))));
        } catch (error) {
          // Ghi hỏng thì đánh dấu lại để lần sau ghi tiếp.
          for (const { player, blocks } of taken) player.explored.markDirty(blocks);
          throw error;
        }
      }));
    }
    await this.db.deleteFrom("commands").where("created_at", "<", new Date(Date.now() - DAY)).execute();
    // Trận thắng thú của tuần chưa chốt còn ở lại cho bảng đua, dropOldBattles lo phần đó.
    await this.db.deleteFrom("reports").where("created_at", "<", new Date(Date.now() - LOG_KEEP_DAYS * DAY))
      .where(sql<string>`body->>'kind'`, "not in", [...BATTLE_REPORTS]).execute();
    await dropOldBattles(this.db, this.ranks.weekOpened);
  }

  // ---------------------------------------------------------------- Bãi và bầy thú

  /** Bầy thú trở lại chỗ cũ. Mỏ lấy dở để lâu thì biến mất, mỏ đã hết thì mọc ở chỗ khác. */
  private async regrow(): Promise<void> {
    const now = Date.now();
    const campAt = this.campsAround();
    if (now - this.adaptedAt >= ADAPT_MS) {
      this.adaptedAt = now;
      this.showSites(this.sites.adapt(campAt));
    }
    this.showSites(this.sites.changedMines(now));
    for (const site of this.sites.spentMines(now)) await this.moveMine(site, now);
    const saves: (() => Promise<unknown>)[] = [];
    for (const site of this.sites.due(now)) {
      const { seed } = site;
      if (site.content.kind === "beast") {
        this.sites.refill(site);
        saves.push(() => this.db.deleteFrom("sites").where("x", "=", seed.x).where("y", "=", seed.y).execute());
      } else if (site.points > 0) {
        this.sites.deplete(site, 0, this.nextGrowth(site, site.points, now));
        saves.push(() => saveSite(this.db, site, 0, site.backAt));
      } else {
        const spot = this.findSpot(site);
        // Chưa có chỗ nào hợp thì để lần sau thử lại.
        if (!spot) continue;
        this.sites.move([{ site, ...spot }]);
        this.sites.refill(site);
        saves.push(() => saveSite(this.db, site, site.max, now));
      }
      // Chỗ vừa đầy lại hay vừa mọc ở nơi khác thì lấy cấp theo trại gần đó ngay.
      this.sites.adapt(campAt, [site]);
      this.showSites([site]);
    }
    for (const save of saves) await save();
  }

  /** Cỡ và bầy lớn nhất đã hạ của trại đứng gần một điểm nhất trong NEARBY.reach ô, đều là 0 khi quanh đó không có ai. */
  private campsAround(): (x: number, y: number) => { scale: number; best: number } {
    const { reach } = NEARBY;
    const cells = new Map<string, Player[]>();
    for (const player of this.players.values()) {
      const key = cellKey(Math.floor(player.camp.x / reach), Math.floor(player.camp.y / reach));
      const cell = cells.get(key);
      if (cell) cell.push(player);
      else cells.set(key, [player]);
    }
    return (x, y) => {
      let nearest: Player | undefined;
      let least: number = reach;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        for (const player of cells.get(cellKey(Math.floor(x / reach) + dx, Math.floor(y / reach) + dy)) ?? []) {
          const away = Math.hypot(player.camp.x - x, player.camp.y - y);
          if (away <= least) [nearest, least] = [player, away];
        }
      }
      return nearest ? { scale: campScale(nearest.state), best: nearest.state.stats.bestBeast } : { scale: 0, best: 0 };
    };
  }

  /** Giờ mỏ mới mọc lên, tính từ lúc mỏ cũ biến mất với chừng này điểm còn lại. */
  private nextGrowth({ content, max }: SiteState, points: number, now: number): number {
    const [from, to] = SITES.nodeBackHours;
    const overpicked = content.kind === "node" && content.resource === "luong" && points < max * (1 - SITES.overpickShare);
    return now + ((from + Math.random() * (to - from)) * (overpicked ? SITES.overpickSlow : 1) * HOUR) / this.pace;
  }

  /** Chỗ mới cho một mỏ đã cạn: trong cùng vùng, nơi đã có người mở mây, không sát trại hay cờ. */
  private findSpot(site: SiteState): { x: number; y: number } | null {
    const players = [...this.players.values()];
    const land = landOwner(site.x, site.y);
    const centers = [site, ...players.map((p) => p.camp).filter((c) => landOwner(c.x, c.y) === land)];
    for (let attempt = 0; attempt < 200; attempt++) {
      const center = centers[randomInt(centers.length)]!;
      const angle = Math.random() * 2 * Math.PI;
      const radius = 100 * Math.sqrt(Math.random());
      const x = Math.round(center.x + Math.cos(angle) * radius);
      const y = Math.round(center.y + Math.sin(angle) * radius);
      if (landOwner(x, y) !== land || Math.hypot(x - site.x, y - site.y) < SITES.moveFar || !this.sites.fits(this.terrain, x, y)) continue;
      if (this.alliances.flagNear(x, y, SITES.gap) || this.outposts.near(x, y, SITES.gap) || players.some((p) => Math.hypot(p.camp.x - x, p.camp.y - y) <= SITES.campClearing)) continue;
      if (players.some((p) => p.explored.hasTile(x, y))) return { x, y };
    }
    return null;
  }

  /** Mỏ lớn đã cạn hoặc bị bỏ dở quá lâu thì mọc lại ở chỗ khác trong cùng vùng. Mọi người có thời gian chờ như nhau, và chỗ mới được báo trước. */
  private async moveMine(site: SiteState, now: number): Promise<void> {
    const mine = site.mine!;
    const players = [...this.players.values()];
    const spot = this.sites.nextSpot(mine,
      (x, y) => !players.some((p) => Math.hypot(p.camp.x - x, p.camp.y - y) < MINE.campGap) && !this.alliances.flagNear(x, y, FLAG.campGap) && !this.outposts.near(x, y, OUTPOST.gap),
      (x, y) => players.some((p) => p.explored.hasTile(x, y)));
    if (!spot) return;
    const [x, y] = spot;
    const opensAt = now + (RING[mine.ring].backHours * HOUR) / this.pace;
    // Khóa chỗ cũ ngay, để không đạo nào tới lấy trong lúc chờ ghi.
    const { points } = site;
    site.points = 0;
    const values = { x, y, points: this.sites.fullPoints(mine, x, y), opens_at: new Date(opensAt), touched_at: null };
    try {
      await this.db.insertInto("mines").values({ slot: mine.slot, ...values }).onConflict((oc) => oc.column("slot").doUpdateSet(values)).execute();
    } catch (error) {
      site.points = points;
      throw error;
    }
    this.sites.moveMine(site, x, y, opensAt);
    this.showSites([site], true);
  }

  /** Bỏ giữ chỗ khi đạo quân không còn làm việc ở đó, và báo chỗ vừa bị giữ. */
  private releaseSites(unitId: string, army: StoredArmy | null): void {
    const task = army?.task;
    const held = task && "site" in task && task.until !== null ? this.sites.get(task.site) : undefined;
    const before = this.held.get(unitId);
    if (before && before !== held) {
      before.holders.delete(unitId);
      this.held.delete(unitId);
      this.showSites([before]);
    }
    if (held && before !== held) {
      held.holders.set(unitId, army!.harvest?.points ?? 0);
      this.held.set(unitId, held);
      this.showSites([held]);
    }
  }

  /** Báo tình trạng mới của các chỗ cho những ai đã khám phá phần đất đó. */
  showSites(sites: readonly SiteState[], removed = false): void {
    if (!sites.length) return;
    const known = new Map<Session, SiteState[]>();
    for (const site of sites) {
      const cell = cellKey(Math.floor(site.x / FOG_CELL), Math.floor(site.y / FOG_CELL));
      for (const session of this.watching.get(cellKey(Math.floor(site.x / CHUNK), Math.floor(site.y / CHUNK))) ?? []) {
        if (session.sentCells.has(cell)) known.set(session, [...(known.get(session) ?? []), site]);
      }
    }
    for (const [session, list] of known) this.sendSites(session, list, removed);
  }

  private sendSites(session: Session, sites: readonly SiteState[], removed = false): void {
    const now = Date.now();
    const shown = (s: SiteState) => !removed && this.sites.isShown(s, now);
    session.viewer.send({
      t: "sites",
      show: sites.filter(shown).map((s) => publicSite(s, this.sites.opensAt(s, now))),
      hide: sites.filter((s) => !shown(s)).map((s) => s.id),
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
      opened.push(...player.explored.reveal(x, y, visionOf(player, unit)));
      if (at >= end) break;
    }
    unit.revealedUntil = Math.max(unit.revealedUntil, end);
    unit.opened += opened.length;
    if (unit.kind === "scout") player.scouted += opened.length;
    if (opened.length) for (const session of player.sessions) this.sendCells(session, opened);
  }

  private tick(): void {
    const now = Date.now();
    if (now < this.openedAt) return;
    for (const player of this.players.values()) {
      for (const unit of player.units.values()) {
        if (unit.busy) continue;
        if (unit.march) {
          this.revealAlong(player, unit, now);
          if (now >= unit.march.arriveAt) this.milestone(player, unit);
          else if (unit.army && unit.army.vigor.rate !== vigorRate(exertion(unit.army, unit.march, false, now, vigorRecovery(player.state)), this.pace)) this.breathe(player, unit, unit.march);
        } else if (unit.army && this.isDue(player, unit, unit.army, now)) {
          this.milestone(player, unit);
        } else if (unit.army && healDue(unit.army, player.state, now, this.pace)) {
          this.tend(player, unit);
        }
      }
      if (!player.settling && (natureDue(player.state) <= now || player.state.jobs.some((j) => j.endAt <= now))) {
        player.settling = true;
        this.enqueue(player, () => this.change(player, () => {}, { why: "tu_nhien" })).catch(logError).finally(() => { player.settling = false; });
      }
    }
    this.alliances.tick(now);
    this.trades.tick(now);
    this.treaties.tick(now);
    this.nature.tick(now);
    this.spiral.tick(now);
    this.bosses.tick(now);
    this.passes.tick(now);
    this.countGarrisons();
    if (!this.warring && (this.hasWar() || this.alliances.hasTies() || this.ferries.busy(now))) {
      this.warring = true;
      this.inCouncil(() => this.warStep()).catch(logError).finally(() => { this.warring = false; });
    }
    if (this.sessions.size) {
      this.sieges.publish();
      this.updateSight(now);
    }
  }

  private countGarrisons(): void {
    const inside = new Map<string, number>();
    for (const player of this.players.values()) {
      for (const unit of player.units.values()) {
        const task = unit.army?.task;
        if (task?.kind === "guard" && this.inFort(player, unit)) inside.set(task.flag, (inside.get(task.flag) ?? 0) + 1);
      }
    }
    this.alliances.setGarrisons(inside);
  }

  private hasWar(): boolean {
    if (this.alliances.burning().length || this.sieges.due()) return true;
    for (const player of this.players.values()) {
      for (const { march, army } of player.units.values()) {
        if (march || !army) continue;
        const { task } = army;
        if (task.kind === "siege" || task.kind === "raid" || task.kind === "plunder" || task.kind === "storm" || (task.kind === "fight" && task.since === null)) return true;
        if (task.kind !== "camp") continue;
        const siege = this.sieges.get(task.siege);
        if (!siege || !this.sieges.side(player, siege)) return true;
      }
    }
    return false;
  }

  private isDue(player: Player, unit: Unit, army: StoredArmy, now: number): boolean {
    if ("until" in army.task) return army.task.until !== null && army.task.until <= now;
    // Đóng quân ngoài vùng nhà mà trại hết thức ăn quá lâu thì tự rút.
    if (this.isSupplied(player, unit.x, unit.y)) return false;
    return now - starvedFrom(player.state) > PEOPLE.starvedRetreatHours * HOUR;
  }

  /** Đạo đang đi vừa đứng lại nghỉ hay vừa đi tiếp: tính lại thể lực và báo vị trí cho mọi người. */
  private breathe(player: Player, unit: Unit, march: NonNullable<Unit["march"]>): void {
    unit.busy = true;
    this.enqueue(player, async () => {
      if (unit.march !== march || !player.units.has(unit.id)) return;
      await this.change(player, (draft) => { this.draftUnit(draft, player, unit.id); }, { why: "tu_nhien" });
    }).catch(logError).finally(() => { unit.busy = false; });
  }

  /** Ghi phần quân vừa lành trong doanh trại và báo cho chủ. */
  private tend(player: Player, unit: Unit): void {
    const { army } = unit;
    unit.busy = true;
    this.enqueue(player, async () => {
      if (unit.army !== army || !player.units.has(unit.id)) return;
      await this.change(player, (draft) => { this.draftUnit(draft, player, unit.id); }, { why: "tu_nhien" });
    }).catch(logError).finally(() => { unit.busy = false; });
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
        if (!change.army) {
          change.march = null;
          findRegion(draft.camp, regionAt(change.x, change.y), this.pace);
          this.recon(draft, player, change);
          this.spiral.scouted(draft, player, change.x, change.y);
          if (unit.opened >= DEED_LIMIT.cells) earn(draft.camp, "mo_may", this.pace);
        } else if (march) this.reach(draft, player, change);
        else this.finishTask(draft, player, change);
      }, outingReason(unit));
    }).catch(logError).finally(() => { unit.busy = false; });
  }

  /** Trinh sát tới một mỏ lớn thì báo về: ai phe khác đang đứng đó, bao nhiêu lính, đã đào được bao nhiêu. */
  private recon(draft: Draft, player: Player, unit: UnitChange): void {
    const [x, y] = [Math.floor(unit.x), Math.floor(unit.y)];
    const site = this.sites.get(siteId(x, y));
    if (!site?.mine || site.content.kind !== "node" || !this.sites.isShown(site, draft.now)) return;
    const armies: Extract<Report, { kind: "recon" }>["armies"] = [];
    for (const other of this.players.values()) {
      if (other === player || this.alliances.friends(player.id, other.id)) continue;
      for (const { army, march, x: ux, y: uy } of other.units.values()) {
        if (!army || march || Math.floor(ux) !== x || Math.floor(uy) !== y) continue;
        const { task, harvest, load } = army;
        const gathering = task.kind === "gather" && task.until !== null;
        const done = gathering && harvest ? Math.min(1, (draft.now - task.since!) / (task.until! - task.since!)) : 0;
        armies.push({
          name: other.name, tag: this.alliances.of(other.id)?.tag ?? null, faction: other.faction, soldiers: seenSoldiers(army.troops, army.leaders), gathering,
          held: Math.floor((harvest?.amount ?? 0) * done) + (load?.amount ?? 0),
        });
      }
    }
    draft.reports.push({ ...this.place(draft, unit), kind: "recon", resource: site.content.resource, armies });
  }

  // ---------------------------------------------------------------- Người xem

  async attach(viewer: Viewer): Promise<void> {
    const player = this.players.get(viewer.playerId)!;
    this.viewers.add(viewer);
    await this.enqueue(player, async () => {
      // Tính phần vắng mặt theo luật vắng mặt trước, rồi mới coi là đã có mặt.
      await this.change(player, ({ camp, now }) => {
        camp.seenAt = now;
        camp.stats[viewer.device]++;
      }, { why: "co_mat" });
      const { recovery_hash } = await this.db.selectFrom("accounts").select("recovery_hash").where("id", "=", player.id).executeTakeFirstOrThrow();
      if (!viewer.isOpen()) return;
      const session: Session = { viewer, player, view: null, sentCells: new Set(), chunks: new Set(), turn: this.turns++, seen: new Map(), flags: new Map(), sieges: NO_SIEGES };
      this.sessions.set(viewer, session);
      player.sessions.add(session);
      const { id, name, faction, origin, leader, camp } = player;
      viewer.send({
        t: "welcome", now: Date.now(), pace: this.pace,
        player: { id, name, faction, origin, leader, camp },
        units: [...player.units.values()].map(ownUnit), passes: this.passes.view(player), outposts: this.outposts.view(player.id), wharf: this.ferries.view(player.id), camp: player.state, reports: player.reports.filter((r) => r.at >= battlesSince() || !BATTLE_REPORTS.some((kind) => kind === r.kind)), tuning: tuning(), crafts: craftRules(), supply: supply(), flames: flameRules(), events: eventSetting(), adRef: `${this.number}.${player.id}`, openedAt: this.openedAt, rings: this.sites.ringOpensAt, regionalsAt: this.regionalsAt, seasonEndsAt: this.seasonEndsAt, nature: this.nature.view(), spiral: this.spiral.view(player), bosses: this.bosses.view(player),
        docks: this.terrain.docks.filter((d) => d.faction === faction).map(({ x, y }) => ({ x, y })), recoverable: recovery_hash !== null,
      });
      this.sendDevices(player);
      this.alliances.greet(viewer);
      this.trades.greet(viewer);
      const ally = this.alliances.of(player.id);
      if (ally) {
        this.alliances.tellOne(player.id);
        this.alliances.tellSoon(ally);
      }
      viewer.send(this.sendLimits(player.id));
      await Promise.all([this.chat.greet(viewer), this.moderation.greet(viewer)]);
    });
  }

  /** Đổi chỉ số trận cho mọi người. Trận đang đánh đã tính xong từ lúc bắt đầu nên giữ kết quả cũ. */
  retune(next: Tuning, version: number): void {
    applyTuning(next);
    this.tuningVersion = version;
    this.broadcast({ t: "tuning", tuning: next });
  }

  /** Ngắt mọi máy đang mở của một người, trừ máy đang dùng phiên `keep`. */
  kick(playerId: string, text: string, keep?: string): void {
    for (const viewer of [...this.viewers]) if (viewer.playerId === playerId && viewer.token !== keep) viewer.expel(text);
  }

  detach(viewer: Viewer): void {
    this.viewers.delete(viewer);
    const session = this.sessions.get(viewer);
    if (!this.sessions.delete(viewer) || !session) return;
    const { player } = session;
    player.sessions.delete(session);
    for (const chunk of session.chunks) this.watching.get(chunk)?.delete(session);
    this.sendDevices(player);
    if (this.stopped || this.isOnline(player)) return;
    this.alliances.tellSoon(this.alliances.of(player.id));
    this.enqueue(player, () => this.change(player, ({ camp, now }) => { camp.seenAt = now; }, { why: "co_mat" })).catch(logError);
  }

  /** Số người đang trực tuyến. Một người mở nhiều máy vẫn tính là một. */
  online = (): number => [...this.players.values()].filter(this.isOnline).length;
  private async watchLoad(): Promise<void> { await recordLoad(this.db, { online: this.online(), ...(await this.meter.measure()) }); }
  isOnline = (player: Player): boolean => player.sessions.size > 0;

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

  /** Tìm bầy thú, hoặc bãi tài nguyên khi có good, gần trại chính nhất. Chỗ còn mây không tính. Chỗ tìm thấy được gửi xuống kèm phần đất của nó, nếu máy này chưa có. */
  find(viewer: Viewer, level: number, good?: Good): void {
    const session = this.sessions.get(viewer);
    if (!session) return;
    const { camp, explored } = session.player;
    const now = Date.now();
    const site = this.sites.nearest(camp.x, camp.y, level, good, (s) => explored.hasTile(s.x, s.y) && this.sites.opensAt(s, now) === null);
    if (site) this.sendCells(session, [[Math.floor(site.x / FOG_CELL), Math.floor(site.y / FOG_CELL)]]);
    viewer.send({ t: "found", level, ...(good && { good }), id: site?.id ?? null });
  }

  /** Địa hình chỉ rời máy chủ qua hàm này, và chỉ cho khối người chơi đã khám phá. */
  private sendCells(session: Session, cells: readonly Cell[]): void {
    const fresh = cells.filter(([cx, cy]) => {
      const key = `${cx},${cy}`;
      return !session.sentCells.has(key) && session.sentCells.add(key);
    });
    for (const [cx, cy] of fresh) {
      const chunk = cellKey(Math.floor((cx * FOG_CELL) / CHUNK), Math.floor((cy * FOG_CELL) / CHUNK));
      if (session.chunks.has(chunk)) continue;
      session.chunks.add(chunk);
      const watchers = this.watching.get(chunk);
      if (watchers) watchers.add(session);
      else this.watching.set(chunk, new Set([session]));
    }
    for (let i = 0; i < fresh.length; i += CELLS_PER_MESSAGE) {
      session.viewer.send({
        t: "cells",
        cells: fresh.slice(i, i + CELLS_PER_MESSAGE).map(([cx, cy]) => [cx, cy, this.encodeCell(cx, cy)]),
      });
    }
    // Bãi và bầy thú cũng chỉ lộ ra cùng với phần đất của chúng.
    const sites = fresh.flatMap(([cx, cy]) => this.sites.inCell(cx, cy)).filter((s) => this.sites.isShown(s, Date.now()));
    if (sites.length) this.sendSites(session, sites);
    if (fresh.length) {
      this.alliances.showFlags(session);
      this.alliances.fogOpened(session.player, fresh);
    }
  }

  private encodeCell(cx: number, cy: number): string {
    const bytes = Buffer.alloc(FOG_CELL * FOG_CELL);
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = this.terrain.tile(cx * FOG_CELL + (i % FOG_CELL), cy * FOG_CELL + Math.floor(i / FOG_CELL));
    }
    return bytes.toString("base64");
  }

  private sightRound = 0;
  /** Mỗi nhịp chỉ xét một phần người xem: 1 là tất cả, 4 là mỗi người một lần một giây. Đông tới mức một nhịp không kịp thì chia nhiều phần hơn. */
  private sightParts = 1;

  /** Chạy bốn lần mỗi giây, nên đây là chỗ tốn máy nhất khi đông người. */
  private updateSight(now: number): void {
    /** hides: đang nấp, chỉ người cùng bên với chủ hoặc trinh sát tới gần mới thấy. checked: người xem gần nhất đã xét xong vật này. */
    interface Item { id: string; owner: string; version: number; x: number; y: number; hides: Player | undefined; entity: () => OtherEntity; vitals?: () => Pick<OtherEntity, "vitals">; /** Thấy được cả khi chỗ đó còn mây với họ. */ friends?: string[]; checked: Session | null }
    const began = performance.now();
    const round = ++this.sightRound;
    const parts = this.sightParts;
    const grid = new Map<number, Item[]>();
    const bucketOf = (bx: number, by: number) => by * 4_096 + bx;
    const place = (item: Item) => {
      const key = bucketOf(Math.floor(item.x / SIGHT_CELL), Math.floor(item.y / SIGHT_CELL));
      const bucket = grid.get(key);
      if (bucket) bucket.push(item);
      else grid.set(key, [item]);
    };
    for (const player of this.players.values()) {
      const { camp, faction, name } = player;
      const id = player.campId;
      place({
        id, owner: player.id, version: player.version, x: camp.x + 0.5, y: camp.y + 0.5, hides: undefined, checked: null,
        entity: () => ({ id, kind: "camp", name, faction, tag: this.alliances.of(player.id)?.tag ?? null, x: camp.x + 0.5, y: camp.y + 0.5, vx: 0, vy: 0, at: now, until: now, camp: { marks: marksOf(player.state), safeUntil: safeUntil(player.state.war), siege: this.sieges.of(player.id)?.stage ?? null }, ...(this.trades.isMarked(player.id) && { marked: true }) }),
      });
      for (const unit of player.units.values()) {
        const [x, y] = this.position(unit, now);
        if (this.inFort(player, unit)) continue;
        place({ id: unit.id, owner: player.id, version: unit.version, x, y, hides: this.isHidden(unit) ? player : undefined, checked: null, entity: () => this.describe(unit, player, now), vitals: () => vitalsOf(unit.army, this.chiefShare(player, unit.army, now)) });
      }
    }
    for (const { id, owner, x, y, readyAt } of this.outposts.each()) {
      const { name, faction, version } = this.players.get(owner)!;
      place({ id, owner, version, x: x + 0.5, y: y + 0.5, hides: undefined, checked: null, entity: () => ({ id, kind: "outpost", readyAt, name, faction, tag: this.alliances.of(owner)?.tag ?? null, x: x + 0.5, y: y + 0.5, vx: 0, vy: 0, at: now, until: now }) });
    }
    for (const wharf of this.ferries.each()) {
      const owner = this.players.get(wharf.owner)!;
      place({ id: wharf.id, owner: owner.id, version: owner.version + Math.ceil((wharf.hp / wharf.max) * 100), x: wharf.x + 0.5, y: wharf.y + 0.5, hides: undefined, checked: null, entity: () => this.ferries.describe(wharf, owner, this.alliances.of(owner.id)?.tag ?? null, now) });
    }
    for (const { id, x, y, entity } of this.spiral.onRoad(now)) place({ id, owner: "", version: 0, x, y, hides: undefined, checked: null, entity });
    for (const cart of this.alliances.onRoad(now)) place({ ...cart, owner: "", version: 0, hides: undefined, checked: null });

    const placed = performance.now();
    for (const session of this.sessions.values()) {
      if ((session.turn + round) % parts !== 0) continue;
      const { player, seen } = session;
      // Thanh máu và thể lực của người khác chỉ lộ cho ai đang đánh đạo đó.
      const aimed = new Set([...player.units.values()].flatMap(({ army }) => [army?.task.kind === "raid" ? army.task.unit : undefined, army?.task.kind === "duel" ? army.battle?.foeId : undefined]));
      const show: OtherEntity[] = [];
      const move: Motion[] = [];
      let visible = 0;
      // Chỗ đã mở mây thì ai đứng đó cũng hiện. Đạo đang nấp thì phải cùng bên, hoặc có trinh sát tới gần.
      const look = (item: Item, scout: boolean) => {
        if (item.checked === session || item.owner === player.id || (item.hides && !scout && !this.sharesCover(player, item.hides, item.x, item.y)) || (!item.friends?.includes(player.id) && !player.explored.hasTile(Math.floor(item.x), Math.floor(item.y)))) return;
        item.checked = session;
        visible++;
        const last = seen.get(item.id);
        const marked = aimed.has(item.id);
        if (last && last.version === item.version && last.marked === marked && now < last.until) {
          last.round = round;
          return;
        }
        const entity = marked ? { ...item.entity(), ...item.vitals?.() } : item.entity();
        const moving = entity.vx !== 0 || entity.vy !== 0;
        seen.set(item.id, { version: item.version, marked, until: moving ? entity.until - TICK_MS * parts : Infinity, round });
        if (last?.version === item.version && last.marked === marked) move.push([entity.id, entity.x, entity.y, entity.vx, entity.vy, entity.at, entity.until]);
        else show.push(entity);
      };
      for (const [ex, ey, radius, scout] of this.eyes(player, now)) {
        const reach = radius * radius;
        for (let by = Math.floor((ey - radius) / SIGHT_CELL); by <= Math.floor((ey + radius) / SIGHT_CELL); by++) {
          for (let bx = Math.floor((ex - radius) / SIGHT_CELL); bx <= Math.floor((ex + radius) / SIGHT_CELL); bx++) {
            for (const item of grid.get(bucketOf(bx, by)) ?? []) {
              const [dx, dy] = [item.x - ex, item.y - ey];
              if (dx * dx + dy * dy <= reach) look(item, scout === true);
            }
          }
        }
      }
      // Phần đang nằm trong khung bản đồ, kể cả xa mọi trại và quân của mình.
      if (session.view) {
        const { x0, y0, x1, y1 } = session.view;
        const [left, top, right, bottom] = [x0 * CHUNK, y0 * CHUNK, (x1 + 1) * CHUNK, (y1 + 1) * CHUNK];
        const inView = (item: Item) => item.x >= left && item.x < right && item.y >= top && item.y < bottom;
        const [bx0, by0, bx1, by1] = [left, top, right, bottom].map((n) => Math.floor(n / SIGHT_CELL)) as [number, number, number, number];
        // Thu nhỏ hết cỡ thì khung có nhiều ô lưới hơn số ô đang có người, nên duyệt theo bên ít hơn.
        if ((bx1 - bx0 + 1) * (by1 - by0 + 1) > grid.size) {
          for (const bucket of grid.values()) for (const item of bucket) if (inView(item)) look(item, false);
        } else {
          for (let by = by0; by <= by1; by++) for (let bx = bx0; bx <= bx1; bx++) for (const item of grid.get(bucketOf(bx, by)) ?? []) if (inView(item)) look(item, false);
        }
      }
      const hide: string[] = [];
      // Số vật còn thấy bằng số đang nhớ thì không có gì vừa khuất.
      if (visible !== seen.size) for (const [id, { round: last }] of seen) if (last !== round) hide.push(id);
      for (const id of hide) seen.delete(id);
      if (show.length || hide.length || move.length) session.viewer.send({ t: "others", show, hide, ...(move.length && { move }) });
    }
    // Đo ngay lượt vừa rồi để chọn số phần cho lượt sau. Đổi từ từ để một nhịp chậm lẻ loi không làm cả thế giới chậm theo.
    const whole = (performance.now() - placed) * parts;
    const wanted = Math.min(MAX_SIGHT_PARTS, Math.max(1, Math.ceil(whole / Math.max(5, SIGHT_BUDGET_MS - (placed - began)))));
    this.sightParts += Math.sign(wanted - parts);
  }

  /** Những vòng tròn người chơi đang nhìn thấy: quanh trại, quanh các đội quanh cờ liên minh và quanh trại đang bị vây mà mình tham gia. scout: mắt của trinh sát, thấy cả quân đang nấp. */
  private eyes(player: Player, now: number): Eye[] {
    return [
      [player.camp.x + 0.5, player.camp.y + 0.5, CAMP_VISION],
      ...[...player.units.values()].map((unit): Eye => [...this.position(unit, now), visionOf(player, unit), unit.kind === "scout"]),
      // Cưỡi Dơi thấy cả quân đang ẩn, nhưng chỉ ở gần.
      ...[...player.units.values()].filter((u) => u.army && hasTrait(u.army.troops, "cuoi_doi")).map((u): Eye => [...this.position(u, now), AIR.spot, true]),
      ...this.outposts.of(player.id).map((o): Eye => [o.x + 0.5, o.y + 0.5, OUTPOST.vision]),
      ...this.alliances.liveOf(player.id, now).map((f): Eye => [f.x + 0.5, f.y + 0.5, FLAG.radius]),
      ...this.sieges.watched(player).map(({ camp }): Eye => [camp.x + 0.5, camp.y + 0.5, SIEGE.sight]),
    ];
  }

  /** Còn mây che thì không thấy gì, dù có nằm trong tầm mắt. */
  seesPoint = (player: Player, x: number, y: number, now: number): boolean => player.explored.hasTile(Math.floor(x), Math.floor(y)) && this.eyes(player, now).some(([ex, ey, radius]) => Math.hypot(ex - x, ey - y) <= radius);

  /** Đã mở mây chỗ đạo đó đứng là thấy. Đạo đang nấp thì phải có trinh sát tới gần, trừ khi cùng bên. */
  private canSee(player: Player, owner: Player, unit: Unit, now: number): boolean {
    if (!player.explored.hasTile(Math.floor(unit.x), Math.floor(unit.y))) return false;
    if (this.sharesCover(player, owner, unit.x, unit.y) || !this.isHidden(unit)) return true;
    return this.eyes(player, now).some(([ex, ey, radius, scout]) => scout && Math.hypot(ex - unit.x, ey - unit.y) <= radius);
  }

  /** Người này thấy được đạo đang nấp của chủ đó mà không cần trinh sát. Ở vùng chiến tranh, cùng phe chưa chắc cùng bên. */
  private sharesCover = (player: Player, owner: Player, x: number, y: number): boolean =>
    player === owner || this.alliances.friends(player.id, owner.id) || (player.faction === owner.faction && !isWarLand(x, y));

  /** Đạo Leo Tán đứng yên trong rừng, hoặc đoàn Thuyền Sậy đậu sát bờ. Đang đánh nhau thì lộ. */
  private isHidden = ({ army, march, x, y }: Unit): boolean => {
    if (!army || march || army.task.kind === "duel") return false;
    const [tx, ty] = [Math.floor(x), Math.floor(y)];
    if (hasTrait(army.troops, "leo_tan", TRAIT.hideShare)) return this.terrain.tile(tx, ty) === Tile.Forest;
    return hasTrait(army.troops, "thuyen_say", TRAIT.hideShare) && this.terrain.nearest(tx, ty, (lx, ly) => this.terrain.passable(lx, ly), NAVY.hideShore) !== null;
  };

  /** Máu của tướng đi một mình, từ 0 đến 1. null: đạo có lính. */
  private chiefShare = ({ state }: Player, army: StoredArmy | null, now: number): number | null =>
    army?.leaders && isSolo(army) ? leaderHp(state, army.leaders.chief, now, this.pace) / 100 : null;

  private describe(unit: Unit, { id: owner, name, faction }: Player, now: number): OtherEntity {
    const base = { id: unit.id, kind: unit.kind as UnitKind, name, faction, tag: this.alliances.of(owner)?.tag ?? null, at: now, ...(unit.army && !unit.army.ferry && { look: mainBranch(unit.army) }), ...(unit.army?.ferry && { hull: Math.round((unit.army.ferry.hp / unit.army.ferry.max) * 100) / 100 }), ...(unit.army?.leaders && { leader: unit.army.leaders.chief }), ...(unit.army && isSolo(unit.army) && { solo: true as const }), ...duelOf(unit.army), ...(!unit.march && siegeOf(unit.army, this.chiefShare(this.players.get(owner)!, unit.army, now))) };
    if (!unit.march) return { ...base, x: unit.x, y: unit.y, vx: 0, vy: 0, until: now };
    const { x, y, vx, vy, segmentEndsAt, halted } = marchAt(unit.march, now);
    // Lẻ hơn một phần trăm ô thì mắt không thấy, mà số dài làm tin nặng thêm một phần tư.
    return { ...base, ...(halted && { halted }), x: round(x, 100), y: round(y, 100), vx: round(vx, 10_000), vy: round(vy, 10_000), until: Math.round(Math.min(segmentEndsAt, now + PREDICT_MS)) };
  }

  sendLimits(playerId: string): ServerMessage {
    const { chatLimit, feedbackLimit } = this.players.get(playerId)!;
    return { t: "sendLimits", chatUntil: chatLimit.until, feedbackUntil: feedbackLimit.until };
  }

  sendTo(playerId: string, message: ServerMessage): void {
    for (const { viewer } of this.players.get(playerId)?.sessions ?? []) viewer.send(message);
  }

  /** Gửi cùng một tin cho mọi người đang mở game. */
  broadcast(message: ServerMessage): void {
    const text = JSON.stringify(message);
    for (const viewer of this.sessions.keys()) viewer.sendText(text);
  }

  private sendDevices(player: Player): void {
    this.sendTo(player.id, { t: "devices", count: player.sessions.size });
  }
}

/** Đạo đang làm gì, để biết thể lực lên hay xuống nhanh chừng nào. */
const exertion = ({ task }: StoredArmy, march: Unit["march"], resting: boolean, now: number, recover: number): Exertion =>
  march ? (marchAt(march, now).halted ? { recover } : { march: march.speed }) : task.kind === "duel" || (task.kind === "fight" && task.until !== null) ? { fighting: true } : { resting, recover };

function siegeOf(army: StoredArmy | null, chief: number | null): Pick<OtherEntity, "siege"> {
  if (army?.task.kind !== "pass" || army.task.since === null) return {};
  const fit = countTroops(army.troops);
  const hurt = countTroops(army.wounded);
  return { siege: { health: chief ?? fit / Math.max(1, fit + hurt), hurt } };
}

function vitalsOf(army: StoredArmy | null, chief: number | null): Pick<OtherEntity, "vitals"> {
  if (!army) return {};
  const fit = countTroops(army.troops);
  return { vitals: { health: chief ?? fit / Math.max(1, fit + countTroops(army.wounded)), vigor: army.vigor } };
}

/** Đạo này vừa tới nơi, về nhà hay xong việc gì, để ghi vào sổ của cải. */
function outingReason({ id, army, march }: Unit): Reason {
  if (!army) return { why: "trinh_sat" };
  const { task, load, battle } = army;
  // Mã trận nối sang sổ trận, ai muốn xem trận đánh ra sao thì tra tiếp ở đó.
  const tran = battle?.log;
  const detail = { dao: id, ...(load && { mang_ve: load }), ...(tran && { tran }) };
  if (march) return { why: task.kind === "return" ? "ve_trai" : "toi_noi", detail };
  if (task.kind === "duel") return { why: "danh_nguoi", other: battle?.foePlayer, detail };
  return { why: task.kind === "fight" ? "danh_thu" : "xong_viec_ngoai", detail };
}

async function writeDraft(tx: Transaction<Database>, playerId: string, draft: Draft, blocks: readonly FogBlock[]): Promise<void> {
  const { player_id, ...camp } = campToRow(playerId, draft.camp);
  await tx.updateTable("camps").set(camp).where("player_id", "=", player_id).execute();
  for (const { id, kind, x, y, march, army } of draft.units.values()) {
    if (draft.removed.has(id)) continue;
    const values = { x, y, march: march && JSON.stringify(march), army: army && JSON.stringify(army) };
    await tx.insertInto("units").values({ id, player_id: playerId, kind, ...values })
      .onConflict((oc) => oc.column("id").doUpdateSet(values)).execute();
  }
  for (const { id, x, y, readyAt, sea } of draft.founded) await tx.insertInto("outposts").values({ id, player_id: playerId, x, y, ready_at: new Date(readyAt), sea: sea ?? false }).execute();
  if (draft.wharf === null) await tx.deleteFrom("wharves").where("player_id", "=", playerId).execute();
  else if (draft.wharf) {
    const { id, x, y, readyAt, hp, max } = draft.wharf;
    await tx.insertInto("wharves").values({ id, player_id: playerId, x, y, ready_at: new Date(readyAt), hp, max_hp: max })
      .onConflict((oc) => oc.column("player_id").doUpdateSet({ hp })).execute();
  }
  if (draft.struck.size) await tx.deleteFrom("outposts").where("id", "in", [...draft.struck]).execute();
  for (const { alliance, bag } of draft.income) await tx.insertInto("alliance_income").values({ alliance_id: alliance, bag: JSON.stringify(bag) }).execute();
  if (draft.removed.size) await tx.deleteFrom("units").where("id", "in", [...draft.removed]).execute();
  for (const { site, taken, backAt } of draft.sites) {
    if (site.content.kind === "beast" && site.content.band) {
      await tx.deleteFrom("wanderers").where("id", "=", site.content.band).execute();
      continue;
    }
    const points = Math.max(0, site.points - taken);
    if (site.mine) {
      const { slot, opensAt } = site.mine;
      const touched_at = new Date(draft.now);
      // Nhiều đội cùng lấy một mỏ, nên trừ trên số đang có trong bảng thay vì ghi đè.
      await tx.insertInto("mines").values({ slot, x: site.x, y: site.y, points, opens_at: new Date(opensAt), touched_at })
        .onConflict((oc) => oc.column("slot").doUpdateSet({ points: sql`greatest(0, mines.points - ${taken})`, touched_at })).execute();
      continue;
    }
    await saveSite(tx, site, points, backAt);
  }
  if (draft.reports.length) {
    await tx.insertInto("reports").values(draft.reports.map((r) => ({ id: r.id, player_id: playerId, created_at: new Date(r.at), body: JSON.stringify(r) }))).execute();
  }
  await logFights(tx, playerId, draft);
  await writeExplored(tx, blocks.map((block) => ({ playerId, block })));
}

async function saveSite(db: Db, { seed, x, y }: SiteState, points: number, backAt: number): Promise<void> {
  const moved = x !== seed.x || y !== seed.y;
  const values = { points, back_at: new Date(backAt), at_x: moved ? x : null, at_y: moved ? y : null };
  await db.insertInto("sites").values({ ...seed, ...values }).onConflict((oc) => oc.columns(["x", "y"]).doUpdateSet(values)).execute();
}

async function writeExplored(db: Db, blocks: readonly { playerId: string; block: FogBlock }[]): Promise<void> {
  if (blocks.length === 0) return;
  await db.insertInto("explored")
    .values(blocks.map(({ playerId, block: b }) => ({ player_id: playerId, bx: b.bx, by: b.by, bits: Buffer.from(b.bits) })))
    .onConflict((oc) => oc.columns(["player_id", "bx", "by"]).doUpdateSet({ bits: sql`excluded.bits` }))
    .execute();
}

function ownUnit({ id, kind, x, y, march, army }: Unit): OwnUnit {
  if (!army) return { id, kind, x, y, march, army };
  const { battle: _, harvest: __, ...shown } = army;
  return { id, kind, x, y, march, army: shown };
}

/** Phần trận đánh cho người đứng xem. */
function duelOf(army: StoredArmy | null): Pick<OtherEntity, "duel"> {
  if (army?.task.kind !== "duel" || !army.battle?.foeId) return {};
  const { foe, since, until, battle } = army.task;
  return { duel: { foeId: army.battle.foeId, foe, since, until, battle } };
}

/** Phần hàng bị lấy khi thua trận. */
function plunder(load: Army["load"], share: number): Haul | null {
  const haul = load && { resource: load.resource, amount: Math.floor(load.amount * share), gems: Math.floor((load.gems ?? 0) * share) };
  return haul && haul.amount > 0 ? haul : null;
}

/** Lúc trận của đạo này xong. */
const taskEnd = ({ army }: Unit): number => (army && "until" in army.task ? army.task.until ?? 0 : 0);

/** Những tướng đang dẫn quân ở ngoài trại, kể cả ở trên thuyền. back: những đạo vừa về tới trại. */
export const leadersOut = (player: Player, back: ReadonlySet<string> = new Set()): General[] => [...player.units.values()].filter(({ id }) => !back.has(id))
  .flatMap(({ army }) => [army?.leaders, army?.cargo?.leaders]).flatMap((l) => (l ? [l.chief, ...(l.deputy ? [l.deputy] : [])] : []));

const round = (n: number, per: number) => Math.round(n * per) / per;

/** Đạo đi trên nước: hạm đội hoặc thuyền chở quân. */
const afloat = ({ troops, wounded, ferry }: StoredArmy): boolean => ferry !== undefined || isFleet({ ...troops, ...wounded });

const visionOf = (player: Player, { kind, army }: Unit) => (army ? armyVision(army.troops) : UNIT_STATS[kind].vision) * (1 + quirk(player.state, "mat_cu"));

/** Hàng đang mang chiếm chừng này sức khiêng, tính theo điểm. */
const loadPoints = (load: Army["load"], resource: Good) => (load?.resource === resource ? load.amount * goodPoints(resource) : 0) + bagPoints(load?.spoils ?? {});

const branchesIn = (troops: Troops): Troop[] => [...new Set(Object.keys(troops).map((key) => parseTroop(key).branch))];

/** Một phần của mỗi loại quân, làm tròn xuống. */
const noBeds = (count: number): string => `Hết giường ở Lều Lá Thuốc và doanh trại, ${count} lính bị thương không qua khỏi.`;

const scaled = (troops: Troops, share: number): Troops =>
  Object.fromEntries(Object.entries(troops).map(([key, n]) => [key, Math.floor(n * share)] as const).filter(([, n]) => n > 0));

/** Việc của đạo này, hoặc việc sẽ quay lại làm khi trận đang đánh kết thúc. */
const postOf = ({ task }: StoredArmy) => (task.kind === "duel" ? task.after : task);

function mainBranch({ troops, wounded, leaders }: StoredArmy): Troop {
  const all = { ...wounded, ...troops };
  if (leaders && !Object.keys(all).length) return soloRole(leaders.chief);
  return parseTroop(Object.keys(all).sort((a, b) => all[b]! - all[a]!)[0]!).branch;
}

export function logError(error: unknown): void {
  console.error("Lỗi khi lưu thế giới:", error);
}
