import { Kysely, PostgresDialect, type ColumnType, type Generated, type Selectable } from "kysely";
import pg from "pg";
import type { StoredGate } from "./passes.ts";
import { BUILDING, calmNature, fullMeter, newLeaders, noFlames, canPlace, peacefulWar, type ActKind, type AllyLevels, type AllyNews, type AllyRank, type AllyLine, type Bag, type CampState, type Facts, type Faction, type FeedbackKind, type Holdings, type Leader, type Left, type Level, type March, type NatureEvent, type Origin, type PenaltyKind, type PlayerDay, type Region, type Report, type SuspicionKind, type Tier, type Tuning, type UnitKind, type Verdict, type WeekBoard, type Why, type CouponItems, type Ring, type RankRow } from "@game/shared";
import type { BattleEntry, BossEvent, SeenArmy } from "./battleLog.ts";
import type { StoredSiege } from "./sieges.ts";
import type { StoredRegion, StoredWanderer } from "./spiral.ts";
import type { StoredBoss } from "./bosses.ts";
import type { StoredArmy } from "./world.ts";
import { worldUrl } from "./worlds.ts";

type Json<T> = ColumnType<T, string | null, string | null>;

type JsonOf<T> = ColumnType<T, string, string>;

interface CampRow {
  player_id: string; at: Date; seen_at: Date;
  food: number; wood: number; stone: number; flint: number;
  people: number; away: number; hungry_hours: Generated<number>; speedup_minutes: number; move_orders: number; tier: Tier;
  buildings: JsonOf<CampState["buildings"]>; troops: JsonOf<CampState["troops"]>; wounded: JsonOf<CampState["wounded"]>;
  jobs: JsonOf<CampState["jobs"]>; stats: JsonOf<CampState["stats"]>; claimed: JsonOf<string[]>; events: JsonOf<Partial<CampState["events"]>>; gather: JsonOf<CampState["gather"]>;
  flames: JsonOf<Partial<CampState["flames"]>>; gems: number; war: JsonOf<Partial<CampState["war"]>>; lore: JsonOf<Partial<CampState["lore"]>>; leaders: JsonOf<Partial<CampState["leaders"]>>; craft: JsonOf<CampState["craft"]>; nature: JsonOf<Partial<CampState["nature"]>>;
  tech: JsonOf<NonNullable<CampState["tech"]>>; oath: ColumnType<CampState["oath"] | null, string | null, string | null>;
}

export interface Database {
  accounts: { terms_version: Generated<string | null>; terms_accepted_at: Generated<Date | null>; id: Generated<string>; name: string; nickname: Generated<string>; password_hash: string; created_at: Generated<Date>; recovery_hash: Generated<Buffer | null> };
  penalties: { player_id: string; kind: PenaltyKind; until: Date | null; reason: string };
  player_acts: { id: string; admin_id: string | null; admin_name: string; player_id: string; act: ActKind; until: Date | null; reason: string; at: Date };
  feedback: { id: string; player_id: string; kind: FeedbackKind; text: string; device: string; at: Generated<Date>; closed_at: Generated<Date | null>; closed_by: Generated<string | null>; reply: Generated<string> };
  sessions: { token_hash: Buffer; account_id: string; expires_at: Date };
  lands: { id: number; seed: number; inner_radius: number; outer_radius: number; opened_at: Generated<Date> };
  players: { id: string; faction: Faction; camp_x: number; camp_y: number; origin: Origin; leader: Leader; moved_at: Generated<Date | null> };
  units: { id: Generated<string>; player_id: string; kind: UnitKind; x: number; y: number; march: Json<March | null>; army: Json<StoredArmy | null> };
  camps: CampRow;
  sites: { x: number; y: number; points: number; back_at: Date; at_x: number | null; at_y: number | null };
  reports: { id: string; player_id: string; created_at: Date; body: ColumnType<Report, string, string> };
  battle_log: Omit<BattleEntry, "at" | "ends_at" | "attacker" | "defender"> & { at: Date; ends_at: Date; attacker: JsonOf<BattleEntry["attacker"]>; defender: JsonOf<BattleEntry["defender"]> };
  battle_ends: { battle_id: string; unit: string; player: string; at: Date; before: JsonOf<SeenArmy>; after: Json<SeenArmy | null>; report: Json<Report | null> };
  boss_log: { seq: Generated<string>; boss_id: string; at: Date; event: BossEvent["event"]; player: string | null; unit: string | null; data: JsonOf<object> };
  explored: { player_id: string; bx: number; by: number; bits: Buffer };
  alliance_income: { id: Generated<string>; alliance_id: string; bag: JsonOf<Partial<Bag>> };
  alliances: {
    id: string; name: string; tag: string; color: number; faction: Faction; open: boolean;
    treasury: JsonOf<Bag>; levels: JsonOf<AllyLevels>; study: Json<{ line: AllyLine; startAt: number; endAt: number } | null>; created_at: Generated<Date>;
    bloc: Generated<string | null>; bloc_leave_at: Generated<Date | null>;
    emblem: Generated<number>; intro: Generated<string>; notice: Generated<string>; min_marks: Generated<number>;
  };
  alliance_members: { player_id: string; alliance_id: string; rank: AllyRank; given: number; joined_at: Generated<Date>; helped: Generated<number>; week: Generated<number>; week_given: Generated<number>; week_helped: Generated<number> };
  alliance_offers: { from_id: string; to_id: string };
  alliance_requests: { alliance_id: string; player_id: string };
  flags: { id: string; alliance_id: string; x: number; y: number; first: boolean; anchor: boolean; ready_at: Date; burn: Json<{ by: string; until: number } | null> };
  flag_ruins: { x: number; y: number; alliance_id: string; until: Date };
  alliance_news: { id: string; alliance_id: string; at: Date; body: JsonOf<AllyNews> };
  aid: { id: string; from_id: string; to_id: string; bag: JsonOf<Partial<Bag>>; points: number; day: number; arrive_at: Date; delivered: Generated<boolean> };
  trades: {
    id: string; from_id: string; to_id: string | null; give: JsonOf<Partial<Bag>>; want: JsonOf<Partial<Bag>>; days: number; deposit: JsonOf<Partial<Bag>>;
    stage: "offer" | "pact" | "done"; sent: number; day: number; next_at: Date; ends_at: Date | null; late_at: Date | null;
  };
  convoys: { id: string; from_id: string; to_id: string; bag: JsonOf<Partial<Bag>>; arrive_at: Date; march: Json<March>; robbed: Generated<boolean> };
  trade_marks: { player_id: string; until: Date };
  rank_weeks: { player_id: string; week: number; base: number; peak: number; bracket: number | null };
  season_boards: { days: number; board: string; rows: ColumnType<Omit<RankRow, "rank">[], string, never>; closed_at: ColumnType<Date, never, never> };
  rank_winners: { week: number; board: WeekBoard; bracket: number; place: number; player_id: string; score: number };
  chat_groups: { id: string; name: string; owner_id: string };
  chat_group_members: { group_id: string; player_id: string; joined_at: Generated<Date> };
  chat_lines: { id: string; seq: Generated<string>; scope: string; player_id: string | null; tag: string | null; at: Date; text: string };
  chat_blocks: { player_id: string; blocked_id: string };
  chat_reports: { line_id: string; reporter_id: string; player_id: string; text: string; at: Generated<Date>; scope: string | null; closed_at: Generated<Date | null>; closed_by: Generated<string | null>; verdict: Generated<Verdict | null> };
  admins: { id: Generated<string>; name: string; password_hash: string; totp_secret: Buffer; totp_step: Generated<string>; created_at: Generated<Date>; notices_seen_at: Generated<Date> };
  admin_events: { id: Generated<string>; at: Date; kind: "he_thong" | "bao_mat" | "dang_nhap"; level: 1 | 2 | 3; title: string; detail: string; times: Generated<number> };
  admin_sessions: { token_hash: Buffer; admin_id: string; expires_at: Date };
  gifts: {
    id: string; admin_id: string | null; admin_name: string; player_id: string | null; player_name: string;
    bag: JsonOf<Partial<Bag>>; minutes: number; items: JsonOf<CouponItems>; note: string; reason: string; at: Date;
  };
  passes: { gate: Faction; ring: Ring; body: JsonOf<StoredGate> };
  coupons: { code: string; items: JsonOf<CouponItems>; note: string; max_uses: number; expires_at: Date; active: Generated<boolean>; admin_name: string; created_at: Generated<Date> };
  coupon_uses: { code: string; player_id: string; at: Date };
  invite_gate: { id: Generated<boolean>; required: boolean };
  invite_codes: { code: string; note: string; max_uses: number; active: Generated<boolean>; admin_name: string; created_at: Generated<Date> };
  invite_uses: { id: Generated<string>; code: string; name: string; at: Generated<Date> };
  ad_views: { network: string; tx: string; player_id: string; flames: number; at: Date };
  server_settings: { key: string; value: JsonOf<unknown>; updated_at: Date };
  setting_changes: { key: string; version: number; admin_id: string | null; admin_name: string; note: string; before: JsonOf<unknown>; after: JsonOf<unknown>; at: Date };
  disasters: { strike_at: Date; called: number | null; body: JsonOf<NatureEvent> };
  regions: { region: Region; body: JsonOf<StoredRegion> };
  wanderers: { id: string; body: JsonOf<StoredWanderer> };
  bosses: { id: string; key: string; opens_at: Date; done: Generated<boolean>; body: JsonOf<StoredBoss> };
  boss_rewards: { player_id: string; boss_id: string; key: string | null };
  wharves: { id: string; player_id: string; x: number; y: number; ready_at: Date; hp: number; max_hp: number };
  outposts: { id: string; player_id: string; x: number; y: number; ready_at: Date; sea: Generated<boolean> };
  mines: { slot: number; x: number; y: number; points: number; opens_at: Date; touched_at: Date | null };
  sieges: { id: string; owner_id: string; alliance_id: string; body: JsonOf<StoredSiege> };
  tributes: { id: string; player_id: string; alliance_id: string; takers: JsonOf<string[]>; paid: number; next_at: Date };
  ruins: { x: number; y: number; name: string; faction: Faction; by_name: string; at: Date };
  tunings: { id: number; admin_id: string | null; admin_name: string; note: string; body: JsonOf<Tuning>; at: Date };
  commands: { player_id: string; id: string; created_at: Generated<Date> };
  ledger: {
    id: Generated<string>; player_id: string; at: Date; why: Why; other_id: string | null; command_id: string | null; up: number; down: number;
    changes: JsonOf<Holdings>; remains: JsonOf<Left>; detail: Json<Record<string, unknown> | null>;
  };
  player_days: {
    day: ColumnType<string, string, string>; player_id: string; up: JsonOf<PlayerDay["up"]>; down: JsonOf<PlayerDay["down"]>; soldiers_up: number; soldiers_down: number;
    commands: number; refused: number; broken: number; half_hours: string;
  };
  economy_days: { day: ColumnType<string, string, string>; why: Why; item: string; up: number; down: number };
  server_loads: { at: Date; online: number; cpu: number; busy: number; ram: number; disk: number };
  wealth_days: { day: ColumnType<string, string, string>; players: number; active: number; commands: number; held: JsonOf<Left>; median: number; top_share: number };
  suspicions: {
    id: string; player_id: string; other_id: string | null; kind: SuspicionKind; level: Level; facts: JsonOf<Facts[SuspicionKind]>;
    first_at: Date; last_at: Date; times: number; closed_at: Date | null; closed_by: string | null; note: Generated<string>;
  };
  network_key: { id: Generated<number>; secret: string };
  player_networks: { player_id: string; network: string; first_at: Generated<Date>; last_at: Generated<Date> };
}

export type Db = Kysely<Database>;

export function connect(databaseUrl: string, world = 1): Db {
  const pool = new pg.Pool({ connectionString: worldUrl(databaseUrl, world), max: 10 });
  // Mất kết nối lúc rảnh: pool tự nối lại, chỉ cần không để tiến trình chết vì lỗi không ai bắt.
  pool.on("error", (error) => console.error("Mất kết nối PostgreSQL:", error.message));
  return new Kysely<Database>({ dialect: new PostgresDialect({ pool }) });
}

export function campToRow(playerId: string, camp: CampState) {
  return {
    player_id: playerId, at: new Date(camp.at), seen_at: new Date(camp.seenAt),
    food: camp.resources.luong, wood: camp.resources.go, stone: camp.resources.da, flint: camp.resources.quang,
    people: camp.people, away: camp.away, hungry_hours: camp.hungryHours, speedup_minutes: camp.speedupMinutes, move_orders: camp.moveOrders, flames: JSON.stringify(camp.flames), tier: camp.tier,
    buildings: JSON.stringify(camp.buildings), troops: JSON.stringify(camp.troops), wounded: JSON.stringify(camp.wounded),
    jobs: JSON.stringify(camp.jobs), stats: JSON.stringify(camp.stats), claimed: JSON.stringify(camp.claimed), events: JSON.stringify(camp.events), gather: JSON.stringify(camp.gather),
    gems: camp.gems, war: JSON.stringify(camp.war), lore: JSON.stringify(camp.lore), leaders: JSON.stringify(camp.leaders), craft: JSON.stringify(camp.craft), nature: JSON.stringify(camp.nature),
    tech: JSON.stringify(camp.tech ?? {}), oath: camp.oath ? JSON.stringify(camp.oath) : null,
  };
}

/** before: chỗ ở, tướng và ngày lập của trại lưu từ bản chưa có vật liệu, tướng và thiên tai. */
const withHp = (leaders: CampState["leaders"], at: number): CampState["leaders"] => {
  // Tướng lưu từ bản chưa có máu tướng thì coi như đang khỏe.
  for (const own of Object.values(leaders.owned)) own.hp ??= fullMeter(at);
  return leaders;
};
/** Trại có từ trước khi thêm nhà mới thì nhà đó coi như chưa dựng. */
const NEW_HOMES = { vach_to: { level: 0, x: BUILDING.vach_to.at[0], y: BUILDING.vach_to.at[1] } };
/** Đá Khắc Tên còn đứng ở chỗ mặc định cũ, sát dưới Vách Tổ, thì dời xuống một ô nếu trống, kẻo tên hai nhà đè nhau. Chỉ đổi chỗ đứng trên hình. */
function makeRoom(camp: CampState): CampState {
  const stone = camp.buildings.dai_tuong;
  if (stone.x === 12 && stone.y === 14 && canPlace(camp, "dai_tuong", 12, 15)) camp.buildings.dai_tuong = { ...stone, y: 15 };
  return camp;
}
export function rowToCamp(row: Selectable<CampRow>, before: { region: Region; since: number; leader: Leader; bornAt: number }): CampState {
  return makeRoom({
    at: row.at.getTime(), seenAt: row.seen_at.getTime(),
    resources: { luong: row.food, go: row.wood, da: row.stone, quang: row.flint },
    people: row.people, away: row.away, hungryHours: row.hungry_hours, speedupMinutes: row.speedup_minutes, moveOrders: row.move_orders, flames: { ...noFlames(), ...row.flames }, tier: row.tier,
    buildings: { ...NEW_HOMES, ...row.buildings }, troops: row.troops, wounded: row.wounded, jobs: row.jobs, stats: row.stats, claimed: row.claimed, events: { got: {}, used: {}, ...row.events }, gather: row.gather,
    gems: row.gems, war: { ...peacefulWar(), ...row.war },
    lore: { region: before.region, since: before.since, materials: {}, ...row.lore }, leaders: withHp({ ...newLeaders(before.leader), ...row.leaders }, row.at.getTime()), craft: row.craft,
    nature: { ...calmNature(before.bornAt), ...row.nature },
    tech: row.tech, ...(row.oath && { oath: row.oath }),
  });
}
