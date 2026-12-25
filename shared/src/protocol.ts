import { z } from "zod";
import { BARRACKS, BRANCHES, BUILDINGS, LEADERS, ORIGINS, RESOURCES, type Beast, type Branch, type Leader, type Origin, type Resource } from "./balance.ts";
import { ALLY_COLORS, ALLY_LINES, CHAT, type AllyListing, type AllyNews, type AllyState, type ChatGroup, type ChatLine, type FlagView } from "./alliance.ts";
import { RANKS, RANK_BOARDS, type RankBoard, type RankRow } from "./rank.ts";
import { TRADE, type TradeState, type TradeView } from "./trade.ts";
import { isTroopKey, type CampState, type Troops } from "./camp.ts";
import { FACTIONS, type Faction, type UnitKind } from "./constants.ts";
import type { Tuning } from "./tuning.ts";
import type { March } from "./geometry.ts";

export const RegisterBody = z.object({
  name: z.string().trim().min(3, "Tên cần ít nhất 3 ký tự.").max(20, "Tên dài tối đa 20 ký tự.")
    .regex(/^[\p{L}\p{M}\p{N}_ ]+$/u, "Tên chỉ gồm chữ, số, dấu cách và gạch dưới."),
  password: z.string().min(8, "Mật khẩu cần ít nhất 8 ký tự.").max(200),
  faction: z.enum(FACTIONS),
  origin: z.enum(ORIGINS).default("hai_luom"),
  leader: z.enum(LEADERS).default("kieu_thanh_moc"),
});
export const LoginBody = z.object({ name: z.string().trim().min(1).max(20), password: z.string().min(1).max(200) });

const tile = z.number().int().min(-4096).max(4096);
const id = z.uuid();
const count = z.number().int().min(1).max(1_000_000);
const troops = z.record(z.string().refine(isTroopKey), count).refine((t) => Object.keys(t).length > 0 && Object.keys(t).length <= 15);
/** Tài nguyên góp hoặc gửi đi. */
const bag = z.partialRecord(z.enum(RESOURCES), count).refine((b) => Object.keys(b).length > 0);
const label = (min: number, max: number) => z.string().trim().min(min).max(max).regex(/^[\p{L}\p{M}\p{N}_ ]+$/u);
const channel = z.union([z.literal("the_gioi"), z.literal("lien_minh"), id]);
const chunk = z.number().int().min(-128).max(128);

export const ClientMessage = z.discriminatedUnion("t", [
  z.object({ t: z.literal("hello"), token: z.string().max(100), device: z.enum(["web", "mobile"]).optional() }),
  /** Khung nhìn hiện tại, tính bằng mảnh bản đồ. */
  z.object({ t: z.literal("view"), x0: chunk, y0: chunk, x1: chunk, y1: chunk }),
  /** id do client tạo: gửi lại cùng id thì máy chủ trả kết quả cũ, không chạy lệnh lần hai. */
  z.object({ t: z.literal("march"), id, unitId: id, x: tile, y: tile, raid: id.optional() }),
  z.object({ t: z.literal("stop"), id, unitId: id }),
  /** Cho một đạo quân mới rời trại. Chỗ đến có bầy thú thì đánh, có bãi thì thu thập, có cờ thì giữ hoặc hạ, không có gì thì đóng quân. raid: đánh đạo quân này của người khác. */
  z.object({ t: z.literal("dispatch"), id, troops, x: tile, y: tile, raid: id.optional() }),
  z.object({ t: z.literal("recall"), id, unitId: id }),
  z.object({ t: z.literal("upgrade"), id, building: z.enum(BUILDINGS) }),
  z.object({ t: z.literal("build"), id, building: z.enum(BUILDINGS), x: tile, y: tile }),
  z.object({ t: z.literal("finish"), id, jobId: z.uuid() }),
  z.object({ t: z.literal("place"), id, building: z.enum(BUILDINGS), x: tile, y: tile }),
  z.object({ t: z.literal("train"), id, barracks: z.enum(BARRACKS), branch: z.enum(BRANCHES), tier: z.number().int().min(1).max(5), count }),
  z.object({ t: z.literal("cancel"), id, jobId: id }),
  z.object({ t: z.literal("speedup"), id, jobId: id, minutes: count }),
  /** Cho lính về làm dân. */
  z.object({ t: z.literal("dismiss"), id, troops }),
  z.object({ t: z.literal("heal"), id }),
  z.object({ t: z.literal("study"), id, study: z.enum(["bac_linh", "doi_song"]) }),
  z.object({ t: z.literal("claim"), id, quest: z.string().max(40) }),
  z.object({ t: z.literal("allyCreate"), id, name: label(3, 24), tag: label(2, 4), color: z.number().int().min(0).max(ALLY_COLORS.length - 1) }),
  z.object({ t: z.literal("allyJoin"), id, ally: id }),
  z.object({ t: z.literal("allyAnswer"), id, player: id, accept: z.boolean() }),
  z.object({ t: z.literal("allyLeave"), id }),
  z.object({ t: z.literal("allyKick"), id, player: id }),
  z.object({ t: z.literal("allyRank"), id, player: id, rank: z.enum(["chu", "pho", "thanh_vien"]) }),
  z.object({ t: z.literal("allyOpen"), id, open: z.boolean() }),
  z.object({ t: z.literal("allyGive"), id, bag }),
  z.object({ t: z.literal("allyAid"), id, player: id, bag }),
  z.object({ t: z.literal("allyStudy"), id, line: z.enum(ALLY_LINES) }),
  z.object({ t: z.literal("flagBuild"), id, x: tile, y: tile }),
  z.object({ t: z.literal("relocate"), id, x: tile, y: tile }),
  /** Đổi hàng. days từ 2 trở lên là hiệp định, mỗi ngày đổi một lần. to: tên người nhận, bỏ trống là treo ở chợ. */
  z.object({ t: z.literal("tradeOffer"), id, give: bag, want: bag, days: z.number().int().min(1).max(TRADE.maxDays), to: z.string().trim().min(1).max(20).optional() }),
  z.object({ t: z.literal("tradeAccept"), id, trade: id }),
  /** Rút lời đề nghị của mình hoặc từ chối lời gửi cho mình. */
  z.object({ t: z.literal("tradeDrop"), id, trade: id }),
  /** Thôi hiệp định. now: hủy ngang ngay và chịu phạt, thay vì báo trước. */
  z.object({ t: z.literal("tradeEnd"), id, trade: id, now: z.boolean() }),
  z.object({ t: z.literal("say"), id, channel, text: z.string().max(CHAT.maxLength * 2) }),
  z.object({ t: z.literal("groupCreate"), id, name: label(2, 24) }),
  z.object({ t: z.literal("groupAdd"), id, group: id, name: z.string().trim().min(1).max(20) }),
  z.object({ t: z.literal("groupRemove"), id, group: id, player: id }),
  z.object({ t: z.literal("block"), id, player: id, on: z.boolean() }),
  z.object({ t: z.literal("reportLine"), id, line: id }),
  /** Xem danh sách liên minh của phe mình. */
  z.object({ t: z.literal("browse") }),
  /** Xem chợ. */
  z.object({ t: z.literal("market") }),
  z.object({ t: z.literal("ranks"), board: z.enum(RANK_BOARDS), faction: z.enum(FACTIONS).nullable(), bracket: z.number().int().min(0).max(RANKS.brackets.length - 1).nullable().default(null) }),
  z.object({ t: z.literal("ping"), c: z.number() }),
]);
export type ClientMessage = z.infer<typeof ClientMessage>;

export type Command = Extract<ClientMessage, { id: string }>;

/** Diễn biến trận do máy chủ tính sẵn. Mọi thiết bị vẽ lại từ cùng số này theo giờ máy chủ, nên thấy giống hệt nhau. */
export interface BattleView {
  /** Quân lúc vào trận: [mình, địch]. */
  start: [number, number];
  /** Quân còn đứng sau từng nhịp. */
  history: [number, number][];
}

export interface Foe { name: string; tag: string | null; faction: Faction; look: Branch }

export type Task =
  /** Đang đi tới để làm việc, hoặc đang làm khi `until` khác null. */
  | { kind: "gather"; site: string; resource: Resource; since: number | null; until: number | null }
  | { kind: "fight"; site: string; beast: Beast; level: number; since: number | null; until: number | null; battle: BattleView | null }
  /** Tới giữ cờ của liên minh mình, hoặc tới hạ cờ của phe khác. */
  | { kind: "guard"; flag: string }
  | { kind: "siege"; flag: string }
  /** Tới đánh đạo quân của người khác. */
  | { kind: "raid"; unit: string }
  /** Đang đánh với quân của người chơi khác. after: thắng thì làm gì tiếp. */
  | { kind: "duel"; foe: Foe; since: number; until: number; battle: BattleView; after: "guard" | "siege" | "hold" | "return"; flag: string | null }
  | { kind: "hold" }
  | { kind: "return" };

/** Phần riêng của đạo quân. Trinh sát không có. */
export interface Army {
  troops: Troops;
  wounded: Troops;
  task: Task;
  /** round: vòng thu thập thứ mấy trong ngày. */
  load: { resource: Resource; amount: number; round: number } | null;
  /** Thức ăn mang theo, tính từ `fedAt`. */
  food: number;
  fedAt: number;
}

export interface OwnUnit {
  id: string;
  kind: UnitKind;
  x: number;
  y: number;
  march: March | null;
  army: Army | null;
}

/** Một bãi tài nguyên hoặc bầy thú trên phần đất đã khám phá. */
export type Site = { id: string; x: number; y: number; level: number; busy: boolean } & (
  | { kind: "node"; resource: Resource; points: number; max: number }
  | { kind: "beast"; beast: Beast }
);

export type Report = { id: string; at: number; x: number; y: number } & (
  | { kind: "battle"; beast: Beast; level: number; won: boolean; sent: Troops; fallen: Troops; enemy: Troops; history: [number, number][]; reward: Partial<Record<Resource, number>>; minutes: number }
  | { kind: "duel"; foe: Foe; won: boolean; sent: Troops; fallen: Troops; enemy: number; enemyLeft: number }
  | { kind: "gather"; resource: Resource; amount: number; round: number }
  /** Quà do quản trị viên tặng. */
  | { kind: "gift"; bag: Partial<Record<Resource, number>>; minutes: number; note: string }
  | { kind: "note"; text: string }
);

export interface PlayerInfo {
  id: string;
  name: string;
  faction: Faction;
  origin: Origin;
  leader: Leader;
  camp: { x: number; y: number };
}

/**
 * Vật của người khác. Chỉ có vị trí và hướng trong vài giây tới,
 * không có điểm đến, để không lộ đường đi nằm dưới mây.
 */
export interface OtherEntity {
  id: string;
  kind: UnitKind | "camp";
  name: string;
  faction: Faction;
  tag: string | null;
  /** Trại này đang mang Dấu Bội Ước. */
  marked?: true;
  /** Binh chủng đông nhất trong đạo, để vẽ đúng hình. */
  look?: Branch;
  x: number;
  y: number;
  vx: number;
  vy: number;
  at: number;
  until: number;
}

/** pace: máy chủ chạy nhanh gấp bao nhiêu lần, chỉ khác 1 khi chơi thử. */
export type ServerMessage =
  | { t: "welcome"; now: number; player: PlayerInfo; units: OwnUnit[]; camp: CampState; reports: Report[]; pace: number; tuning: Tuning }
  /** Quản trị viên vừa đổi chỉ số trận. */
  | { t: "tuning"; tuning: Tuning }
  | { t: "unit"; unit: OwnUnit }
  | { t: "unitGone"; id: string }
  | { t: "camp"; camp: CampState }
  | { t: "sites"; show: Site[]; hide: string[] }
  | { t: "report"; report: Report }
  /** Mỗi phần tử là [cx, cy, 100 byte loại đất dạng base64]. */
  | { t: "cells"; cells: [number, number, string][] }
  | { t: "others"; show: OtherEntity[]; hide: string[] }
  /** Trại vừa dời chỗ. */
  | { t: "moved"; camp: { x: number; y: number } }
  | { t: "alliance"; state: AllyState | null }
  | { t: "alliances"; list: AllyListing[] }
  /** Chuyện vừa xảy ra với liên minh, để hiện ngay. */
  | { t: "news"; news: AllyNews }
  | { t: "flags"; show: FlagView[]; hide: string[] }
  /** Toàn bộ các dòng gần nhất khi mới vào hoặc vừa có thêm kênh. */
  | { t: "chat"; lines: ChatLine[] }
  | { t: "groups"; groups: ChatGroup[]; blocked: { id: string; name: string }[] }
  | { t: "trade"; state: TradeState }
  | { t: "market"; list: TradeView[] }
  /** mine: dòng của mình, kể cả khi nằm ngoài các dòng đầu. total: số người hoặc số liên minh được xếp hạng. */
  | { t: "ranks"; board: RankBoard; faction: Faction | null; bracket: number; own: number | null; rows: RankRow[]; mine: RankRow | null; total: number;
      /** Chỉ có ở bảng tuần: lúc chốt, và ba người đứng đầu tuần vừa rồi. own ở trên là nhóm của mình trong bảng tăng trưởng. */
      closesAt?: number; last?: { place: number; name: string; score: number }[] }
  | { t: "result"; id: string; error: string | null }
  | { t: "devices"; count: number }
  | { t: "pong"; c: number; now: number };

export interface AuthResult {
  token: string;
}
