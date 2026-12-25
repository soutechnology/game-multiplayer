import { z } from "zod";
import { BARRACKS, BRANCHES, BUILDINGS, LEADERS, ORIGINS, RESOURCES, type Beast, type Branch, type Leader, type Origin, type Resource } from "./balance.ts";
import { isTroopKey, type CampState, type Troops } from "./camp.ts";
import { FACTIONS, type Faction, type UnitKind } from "./constants.ts";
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
const chunk = z.number().int().min(-128).max(128);

export const ClientMessage = z.discriminatedUnion("t", [
  z.object({ t: z.literal("hello"), token: z.string().max(100), device: z.enum(["web", "mobile"]).optional() }),
  /** Khung nhìn hiện tại, tính bằng mảnh bản đồ. */
  z.object({ t: z.literal("view"), x0: chunk, y0: chunk, x1: chunk, y1: chunk }),
  /** id do client tạo: gửi lại cùng id thì máy chủ trả kết quả cũ, không chạy lệnh lần hai. */
  z.object({ t: z.literal("march"), id, unitId: id, x: tile, y: tile }),
  z.object({ t: z.literal("stop"), id, unitId: id }),
  /** Cho một đạo quân mới rời trại. Chỗ đến có bầy thú thì đánh, có bãi thì thu thập, không có gì thì đóng quân. */
  z.object({ t: z.literal("dispatch"), id, troops, x: tile, y: tile }),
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

export type Task =
  /** Đang đi tới để làm việc, hoặc đang làm khi `until` khác null. */
  | { kind: "gather"; site: string; resource: Resource; since: number | null; until: number | null }
  | { kind: "fight"; site: string; beast: Beast; level: number; since: number | null; until: number | null; battle: BattleView | null }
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
  | { kind: "gather"; resource: Resource; amount: number; round: number }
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
  | { t: "welcome"; now: number; player: PlayerInfo; units: OwnUnit[]; camp: CampState; reports: Report[]; pace: number }
  | { t: "unit"; unit: OwnUnit }
  | { t: "unitGone"; id: string }
  | { t: "camp"; camp: CampState }
  | { t: "sites"; show: Site[]; hide: string[] }
  | { t: "report"; report: Report }
  /** Mỗi phần tử là [cx, cy, 100 byte loại đất dạng base64]. */
  | { t: "cells"; cells: [number, number, string][] }
  | { t: "others"; show: OtherEntity[]; hide: string[] }
  | { t: "result"; id: string; error: string | null }
  | { t: "devices"; count: number }
  | { t: "pong"; c: number; now: number };

export interface AuthResult {
  token: string;
}
