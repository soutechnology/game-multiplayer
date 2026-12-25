import { z } from "zod";
import { RESOURCES, type Bag, type Origin } from "./balance.ts";
import { TuningBody, type Tuning } from "./tuning.ts";
import type { Faction } from "./constants.ts";
import { SETTINGS, type Setting, type SettingKey } from "./war.ts";

/** Trần của một lần tặng, để gõ thừa số không cũng không làm hỏng máy chủ. */
export const GIFT = { maxResource: 10_000_000, maxMinutes: 100_000, noteLength: 200 } as const;

export const AdminLoginBody = z.object({
  name: z.string().trim().min(1).max(40), password: z.string().min(1).max(200),
  /** Mã 6 số trong ứng dụng xác thực. */
  code: z.string().trim().regex(/^\d{6}$/),
});

export const GiftBody = z.object({
  /** Gửi lại cùng id thì chỉ cộng một lần. */
  id: z.uuid(),
  bag: z.partialRecord(z.enum(RESOURCES), z.number().int().min(1).max(GIFT.maxResource, "Mỗi loại tài nguyên tặng tối đa 10 triệu một lần.")),
  minutes: z.number().int().min(0).max(GIFT.maxMinutes, "Tặng tối đa 100.000 phút rút ngắn một lần."),
  note: z.string().trim().max(GIFT.noteLength, "Lời nhắn dài tối đa 200 ký tự."),
  reason: z.string().trim().min(3, "Hãy ghi lý do tặng, ít nhất 3 ký tự.").max(GIFT.noteLength, "Lý do dài tối đa 200 ký tự."),
}).refine((g) => g.minutes > 0 || Object.keys(g.bag).length > 0, "Hãy nhập ít nhất một thứ để tặng.");
export type GiftBody = z.infer<typeof GiftBody>;

export interface GiftLine {
  id: string; at: number; admin: string;
  /** null khi tài khoản người chơi đã bị xóa. */
  playerId: string | null; player: string;
  bag: Partial<Bag>; minutes: number; note: string; reason: string;
}

export interface PlayerRow {
  id: string; name: string; tag: string | null; faction: Faction; marks: number; power: number;
  online: boolean; seenAt: number;
}
export interface PlayerDetail extends PlayerRow {
  origin: Origin; resources: Bag; minutes: number; soldiers: number; people: number; gifts: GiftLine[];
}
export interface PlayerList { total: number; online: number; players: PlayerRow[] }

export const TuningChange = z.object({
  /** Bản mà người sửa đang nhìn. Ai đó đã áp dụng bản khác trong lúc đó thì lần này bị từ chối. */
  base: z.number().int().min(0),
  tuning: TuningBody,
  note: z.string().trim().max(GIFT.noteLength, "Ghi chú dài tối đa 200 ký tự."),
});
export interface TuningChange { base: number; tuning: Tuning; note: string }
/** version 0 là bộ số mặc định của game. */
export interface TuningVersion { version: number; tuning: Tuning; note: string; admin: string; at: number }
/** Mới nhất đứng đầu, phần tử đầu là bản đang dùng. */
export interface TuningList { live: number; versions: TuningVersion[] }

export const SettingChange = z.object({
  key: z.enum(Object.keys(SETTINGS) as [SettingKey, ...SettingKey[]]),
  /** Số bản của khóa này mà người sửa đang nhìn, 0 là chưa ai đổi. */
  base: z.number().int().min(0),
  /** Kiểm tra tiếp bằng SETTINGS[key]. */
  value: z.unknown(),
  note: z.string().trim().max(GIFT.noteLength, "Ghi chú dài tối đa 200 ký tự."),
});
export interface SettingChange<K extends SettingKey = SettingKey> { key: K; base: number; value: Setting<K>; note: string }
type SettingLineOf<K extends SettingKey> = { key: K; version: number; admin: string; note: string; before: Setting<K>; after: Setting<K>; at: number };
export type SettingLine = { [K in SettingKey]: SettingLineOf<K> }[SettingKey];
export interface ServerSettings {
  /** Số ngày máy chủ đã mở, tính theo tốc độ chơi thử. Ngày đầu tiên là 0. */
  age: number;
  /** Tuần của mùa, theo lịch thiên tai. */
  week: number;
  live: { [K in SettingKey]: { version: number; value: Setting<K> } };
  /** Mới nhất đứng đầu. */
  changes: SettingLine[];
}
