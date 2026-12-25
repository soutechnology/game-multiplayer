import { z } from "zod";
import { FACTIONS, type Faction, type UnitKind } from "./constants.ts";
import type { March } from "./geometry.ts";

export const RegisterBody = z.object({
  name: z.string().trim().min(3, "Tên cần ít nhất 3 ký tự.").max(20, "Tên dài tối đa 20 ký tự.")
    .regex(/^[\p{L}\p{M}\p{N}_ ]+$/u, "Tên chỉ gồm chữ, số, dấu cách và gạch dưới."),
  password: z.string().min(8, "Mật khẩu cần ít nhất 8 ký tự.").max(200),
  faction: z.enum(FACTIONS),
});
export const LoginBody = z.object({ name: z.string().trim().min(1).max(20), password: z.string().min(1).max(200) });

const tile = z.number().int().min(-4096).max(4096);
const chunk = z.number().int().min(-128).max(128);

export const ClientMessage = z.discriminatedUnion("t", [
  z.object({ t: z.literal("hello"), token: z.string().max(100) }),
  /** Khung nhìn hiện tại, tính bằng mảnh bản đồ. */
  z.object({ t: z.literal("view"), x0: chunk, y0: chunk, x1: chunk, y1: chunk }),
  /** id do client tạo: gửi lại cùng id thì máy chủ trả kết quả cũ, không chạy lệnh lần hai. */
  z.object({ t: z.literal("march"), id: z.uuid(), unitId: z.uuid(), x: tile, y: tile }),
  z.object({ t: z.literal("stop"), id: z.uuid(), unitId: z.uuid() }),
  z.object({ t: z.literal("ping"), c: z.number() }),
]);
export type ClientMessage = z.infer<typeof ClientMessage>;

export interface OwnUnit {
  id: string;
  kind: UnitKind;
  x: number;
  y: number;
  march: March | null;
}

export interface PlayerInfo {
  id: string;
  name: string;
  faction: Faction;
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
  x: number;
  y: number;
  vx: number;
  vy: number;
  at: number;
  until: number;
}

export type ServerMessage =
  | { t: "welcome"; now: number; player: PlayerInfo; units: OwnUnit[] }
  | { t: "unit"; unit: OwnUnit }
  /** Mỗi phần tử là [cx, cy, 100 byte loại đất dạng base64]. */
  | { t: "cells"; cells: [number, number, string][] }
  | { t: "others"; show: OtherEntity[]; hide: string[] }
  | { t: "result"; id: string; error: string | null }
  | { t: "devices"; count: number }
  | { t: "pong"; c: number; now: number };

export interface AuthResult {
  token: string;
}
