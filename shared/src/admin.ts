import { ITEM_MAX, ItemsSchema, type CouponItems } from "./coupon.ts";
import { z } from "zod";
import { CHAT } from "./alliance.ts";
import { RESOURCES, type Bag, type Origin } from "./balance.ts";
import { TuningBody, type Tuning } from "./tuning.ts";
import type { Boss } from "./boss.ts";
import type { Disaster } from "./nature.ts";
import type { FeedbackKind } from "./account.ts";
import type { Faction } from "./constants.ts";
import { MAX_SETTING_DAYS, SETTINGS, type Setting, type SettingKey } from "./war.ts";

export const GIFT = { noteLength: 200 } as const;

export const AdminLoginBody = z.object({
  name: z.string().trim().min(1).max(40), password: z.string().min(1).max(200),
  /** Mã 6 số trong ứng dụng xác thực. */
  code: z.string().trim().regex(/^\d{6}$/),
});

/** Đăng nhập khi máy chủ đặt ADMIN_PASSWORD. */
export const AdminPasswordBody = z.object({ password: z.string().min(1).max(200) });
export interface AdminLoginMode { passwordOnly: boolean }

export const GiftBody = z.object({
  /** Gửi lại cùng id thì chỉ cộng một lần. */
  id: z.uuid(),
  bag: z.partialRecord(z.enum(RESOURCES), z.number().int().min(1).max(ITEM_MAX, "Số quá lớn.")),
  minutes: z.number().int().min(0).max(ITEM_MAX, "Số quá lớn."),
  /** Các món ngoài tài nguyên và phút rút ngắn. */
  items: ItemsSchema.refine((items) => !["phut", ...RESOURCES].some((id) => id in items), "Tài nguyên và phút rút ngắn gửi ở ô riêng.").default({}),
  note: z.string().trim().max(GIFT.noteLength, "Lời nhắn dài tối đa 200 ký tự."),
  reason: z.string().trim().min(3, "Hãy ghi lý do tặng, ít nhất 3 ký tự.").max(GIFT.noteLength, "Lý do dài tối đa 200 ký tự."),
}).refine((g) => g.minutes > 0 || Object.keys(g.bag).length > 0 || Object.keys(g.items).length > 0, "Hãy nhập ít nhất một thứ để tặng.");
export type GiftBody = z.infer<typeof GiftBody>;

/** Thông báo hệ thống gửi lên kênh thế giới. id do trang quản trị sinh, nên gửi lại không thành hai dòng. */
export const AnnouncementBody = z.object({
  id: z.string().uuid(),
  text: z.string().trim().min(1, "Hãy viết nội dung thông báo.").max(CHAT.noticeLength, `Thông báo dài tối đa ${CHAT.noticeLength} ký tự.`),
});
export type AnnouncementBody = z.infer<typeof AnnouncementBody>;
export interface Announcement { id: string; at: number; text: string }
/** missed: các thế giới chưa nhận được, gửi lại thì chỉ tới những nơi đó thêm một lần. */
export interface AnnouncementResult { missed: number[] }

export interface GiftLine {
  id: string; at: number; admin: string;
  /** null khi tài khoản người chơi đã bị xóa. */
  playerId: string | null; player: string;
  bag: Partial<Bag>; minutes: number; note: string; reason: string;
  /** items: quà tay thì là các món ngoài `bag` và `minutes`. Lượt nhập mã (có code) thì là cả mã, còn `bag` và `minutes` để trống. */
  code?: string; items?: CouponItems;
}

export interface PlayerRow {
  id: string; name: string; tag: string | null; faction: Faction; marks: number; power: number;
  online: boolean; seenAt: number;
  locked: boolean; muted: boolean;
}
export interface PlayerDetail extends PlayerRow {
  origin: Origin; resources: Bag; minutes: number; flames: number; soldiers: number; people: number; gifts: GiftLine[];
  /** Hình phạt đang có hiệu lực. */
  penalties: Penalty[];
  recoverable: boolean;
  /** Mọi việc quản trị viên đã làm với người này, mới nhất đứng đầu. */
  acts: ActLine[];
}
/** Một thế giới trong ô chọn của trang quản trị. waiting: báo cáo chat và góp ý chưa xử lý. */
export interface WorldRow { world: number; up: boolean; /** Ngày thứ mấy của thế giới, 0 khi chưa mở hoặc đang ngừng. */ day: number; total: number; online: number; waiting: number }
/** Cách lọc danh sách người chơi. */
export const PLAYER_FILTERS = ["tat_ca", "dang_choi", "bi_phat"] as const;
export type PlayerFilter = (typeof PLAYER_FILTERS)[number];
/** found: số người khớp ô tìm và cách lọc, players chỉ là những người đứng đầu. */
export interface PlayerList { found: number; total: number; online: number; players: PlayerRow[] }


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

/** Tua máy chủ tới ngày thứ mấy, ngày mở là 1. */
export const SkipDayBody = z.object({ day: z.number().int().min(2).max(MAX_SETTING_DAYS, "Số ngày quá lớn.") });

/** Một tuần trong lịch mùa. */
export interface SeasonWeek { week: number; disaster: Disaster | "dien_tap" | null; storm: boolean; boss: Boss | null; opens: string[] }
export interface Upcoming { at: number; kind: "thien_tai" | "trum" | "mo_cua"; name: string }
export interface SeasonPlan {
  /** Ngày thứ mấy của máy chủ, ngày mở là 1. */
  day: number;
  /** Tuần đang chơi của mùa. */
  week: number;
  weeks: SeasonWeek[];
  /** Sự kiện sắp tới, gần nhất đứng đầu. */
  upcoming: Upcoming[];
}

// ---------------------------------------------------------------- Xử lý người chơi

export const PENALTIES = ["khoa", "cam_chat"] as const;
export type PenaltyKind = (typeof PENALTIES)[number];
/** until: null là không có hạn. */
export interface Penalty { kind: PenaltyKind; until: number | null; reason: string }

/** Lý do phạt được hiện cho người chơi. Lý do gỡ và lý do cấp mã chỉ quản trị viên thấy. */
const why = z.string().trim().min(3, "Hãy ghi lý do, ít nhất 3 ký tự.").max(GIFT.noteLength, "Lý do dài tối đa 200 ký tự.");
const days = z.number().int().min(1).max(365).nullable();
export const PlayerAct = z.discriminatedUnion("act", [
  z.object({ act: z.enum(PENALTIES), days, reason: why }),
  z.object({ act: z.enum(["mo_khoa", "cho_chat"]), reason: why }),
  /** Cấp mã khôi phục mới cho người mất cả mật khẩu lẫn mã. */
  z.object({ act: z.literal("cap_ma"), reason: why }),
]);
export type PlayerAct = z.infer<typeof PlayerAct>;
export type ActKind = PlayerAct["act"];
export interface ActLine { id: string; at: number; admin: string; act: ActKind; until: number | null; reason: string }

export const ReportAnswer = z.discriminatedUnion("verdict", [
  z.object({ verdict: z.enum(["bo_qua", "xoa"]) }),
  z.object({ verdict: z.literal("cam_chat"), days, reason: why }),
]);
export type ReportAnswer = z.infer<typeof ReportAnswer>;
export type Verdict = ReportAnswer["verdict"];
/** Mọi báo cáo về cùng một dòng chat gộp làm một. */
export interface ReportLine {
  line: string; text: string; at: number; playerId: string; player: string;
  channel: "the_gioi" | "lien_minh" | "nhom" | null;
  reporters: string[];
  /** Số dòng khác của người này từng bị xử lý. */
  before: number;
  closed: { at: number; admin: string; verdict: Verdict } | null;
}

export const FeedbackAnswer = z.object({ reply: z.string().trim().max(500, "Lời trả lời dài tối đa 500 ký tự.") });
export type FeedbackAnswer = z.infer<typeof FeedbackAnswer>;
export interface FeedbackLine {
  id: string; at: number; kind: FeedbackKind; text: string; device: string; playerId: string; player: string;
  closed: { at: number; admin: string; reply: string } | null;
}
/** total: số mục có tất cả, rows chỉ là các mục đầu. */
export interface Listing<T> { total: number; rows: T[] }
export interface Inbox { reports: number; feedback: number }
