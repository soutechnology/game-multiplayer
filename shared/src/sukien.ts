import { z } from "zod";
import { gameDay, type Bag } from "./balance.ts";
import { rewardBag, type CampState } from "./camp.ts";

/**
 * Sự kiện theo mùa: trong vài ngày, làm đủ một số việc game đã đếm sẵn thì tự bấm nhận thưởng.
 * Quản trị viên tạo, sửa, bật tắt ở trang Cài đặt máy chủ. Trần mỗi tuần giữ cho tạo bao nhiêu sự kiện cũng không lạm phát.
 */
export const EVENT_GOALS = ["wins", "trips", "trained", "healed", "scouted", "tidied", "friends"] as const;
export type EventGoal = (typeof EVENT_GOALS)[number];
export const EVENT_GOAL: Record<EventGoal, { name: string; todo: (n: string) => string }> = {
  wins: { name: "Thắng bầy thú", todo: (n) => `Thắng ${n} bầy thú` },
  trips: { name: "Đưa chuyến tài nguyên về", todo: (n) => `Đưa ${n} chuyến tài nguyên về trại` },
  trained: { name: "Luyện lính", todo: (n) => `Luyện xong ${n} lính` },
  healed: { name: "Chữa lính bị thương", todo: (n) => `Chữa khỏi ${n} lính bị thương` },
  scouted: { name: "Trinh sát mở mây", todo: (n) => `Cử trinh sát mở ${n} khối mây` },
  tidied: { name: "Dọn bãi", todo: (n) => `Dọn bãi trong trại ${n} ngày` },
  friends: { name: "Giúp đồng minh, đổi hàng", todo: (n) => `Giúp đồng minh hoặc đổi hàng ${n} lần` },
};

/** Trần cao nhất quản trị viên đặt được cho mỗi người mỗi tuần. */
export const EVENT_MAX = { chuyen: 30, phut: 240, manh: 30, lenh: 5, list: 100, days: 14 } as const;
/** Nhận thưởng được tới hết chừng này ngày sau khi sự kiện đóng. */
export const EVENT_GRACE = 1;

const range = (label: string, min: number, max: number) => {
  const rule = `${label} phải từ ${min} đến ${max}.`;
  return z.number(rule).min(min, rule).max(max, rule);
};
const Reward = z.object({ chuyen: range("Số chuyến thưởng", 0, EVENT_MAX.chuyen), phut: range("Số phút thưởng", 0, EVENT_MAX.phut).int("Số phút phải là số nguyên."), manh: range("Số mảnh thưởng", 0, EVENT_MAX.manh).int("Số mảnh phải là số nguyên."), lenh: range("Số Lệnh Dời Trại", 0, EVENT_MAX.lenh).int("Số lệnh phải là số nguyên.").default(0) });
export type EventReward = z.infer<typeof Reward>;

export const SeasonEvent = Reward.extend({
  id: z.string().regex(/^[a-z0-9_-]{1,40}$/),
  ten: z.string().trim().min(1, "Sự kiện phải có tên.").max(60, "Tên dài tối đa 60 ký tự."),
  viec: z.enum(EVENT_GOALS),
  moc: range("Mốc phải đạt", 1, 1_000_000).int("Mốc phải là số nguyên."),
  /** Ngày thứ mấy của máy chủ thì mở, mỗi ngày bắt đầu lúc 5 giờ sáng. */
  ngay: range("Ngày mở", 1, 365).int("Ngày mở phải là số nguyên."),
  so_ngay: range("Số ngày kéo dài", 1, EVENT_MAX.days).int("Số ngày phải là số nguyên."),
  bat: z.boolean(),
});
export type SeasonEvent = z.infer<typeof SeasonEvent>;

export const SEASONS = ["xuan", "ha", "thu", "dong"] as const;
export type Season = (typeof SEASONS)[number];
export const SEASON_NAME: Record<Season, string> = { xuan: "Xuân", ha: "Hạ", thu: "Thu", dong: "Đông" };

/**
 * Lịch có sẵn của bốn mùa, tuần 1 đến 9. Mỗi tuần một cặp: ngày 3 đến 4 và ngày 5 đến 6 của tuần, cặp sau thêm mảnh tướng.
 * Tuần 10 không có, để không ai dồn của trước khi chốt hạng.
 */
type Week = readonly [string, EventGoal, number, string, EventGoal, number];
const CALENDAR: Record<Season, readonly Week[]> = {
  xuan: [
    ["Mưa Ngược", "wins", 5, "Dọn Bãi Đón Tiệc", "tidied", 2],
    ["Gom Của Đầu Mùa", "trips", 5, "Dò Đường Cổ", "scouted", 30],
    ["Đoàn Buôn Lạc", "trips", 6, "Mưa Ngược", "wins", 8],
    ["Thao Luyện Sân Muối", "trained", 150, "Bãi Đá Lửa Lộ", "trips", 6],
    ["Dò Phố Chìm", "scouted", 40, "Săn Kho Cổ", "wins", 8],
    ["Thao Luyện Sân Muối", "trained", 200, "Cổng Vọng", "wins", 10],
    ["Chợ Phiên Trên Mai", "friends", 3, "Săn Kho Cổ", "trips", 8],
    ["Đoàn Buôn Lạc", "trips", 8, "Cổng Vọng", "wins", 10],
    ["Tiếng Dưới Đáy", "trained", 200, "Đấu Sân Muối", "wins", 10],
  ],
  ha: [
    ["Hội Đào Giếng", "trips", 5, "Thuần Thú Con", "wins", 6],
    ["Đêm Đom Đóm", "scouted", 20, "Đua Thuyền Đêm", "trips", 5],
    ["Hội Đào Giếng", "trips", 6, "Thuần Thú Con", "wins", 8],
    ["Đêm Đom Đóm", "scouted", 30, "Đua Thuyền Đêm", "trips", 6],
    ["Hội Đào Giếng", "trips", 6, "Thuần Thú Con", "wins", 10],
    ["Đêm Đom Đóm", "scouted", 30, "Đua Thuyền Đêm", "trips", 8],
    ["Hội Đào Giếng", "trips", 8, "Thuần Thú Con", "trained", 200],
    ["Đêm Đom Đóm", "scouted", 20, "Đua Thuyền Đêm", "trips", 8],
    ["Hội Mưa Đầu", "trained", 250, "Săn Đàn Cuối Hạ", "wins", 10],
  ],
  thu: [
    ["Hội Hạt Giống", "trips", 5, "Đêm Hun Khói", "trained", 150],
    ["Chợ Đổi Mùa", "friends", 3, "Tiếng Trong Sương", "scouted", 20],
    ["Hội Hạt Giống", "trips", 6, "Đêm Hun Khói", "trained", 200],
    ["Chợ Đổi Mùa", "friends", 3, "Tiếng Trong Sương", "scouted", 30],
    ["Hội Hạt Giống", "trips", 6, "Đêm Hun Khói", "wins", 8],
    ["Chợ Đổi Mùa", "friends", 4, "Tiếng Trong Sương", "scouted", 30],
    ["Hội Hạt Giống", "trips", 8, "Đêm Hun Khói", "trained", 250],
    ["Chợ Đổi Mùa", "friends", 4, "Tiếng Trong Sương", "scouted", 20],
    ["Gom Kho Cuối Thu", "trips", 8, "Săn Trước Ngày Rét", "wins", 10],
  ],
  dong: [
    ["Đêm Sưởi Chung", "tidied", 2, "Câu Dưới Băng", "trips", 5],
    ["Đua Xe Trượt", "wins", 6, "Tìm Người Lạc", "scouted", 20],
    ["Đêm Sưởi Chung", "trained", 150, "Câu Dưới Băng", "trips", 6],
    ["Đua Xe Trượt", "wins", 8, "Tìm Người Lạc", "scouted", 30],
    ["Đêm Sưởi Chung", "healed", 30, "Câu Dưới Băng", "trips", 6],
    ["Đua Xe Trượt", "wins", 10, "Tìm Người Lạc", "scouted", 30],
    ["Đêm Sưởi Chung", "trained", 200, "Câu Dưới Băng", "trips", 8],
    ["Đua Xe Trượt", "wins", 10, "Tìm Người Lạc", "scouted", 20],
    ["Giữ Lửa Cuối Đông", "trained", 250, "Phá Băng Đón Xuân", "wins", 10],
  ],
};
/** Ngày đầu mùa trễ nhất còn xếp đủ lịch trong phạm vi ngày được nhập. */
export const SEASON_LAST_START = 365 - 7 * 8 - 4;
/** Lịch của một mùa bắt đầu vào ngày thứ `start` của máy chủ. */
export const seasonEvents = (season: Season, start = 1): SeasonEvent[] => CALENDAR[season].flatMap(([ten, viec, moc, ten2, viec2, moc2], i) => {
  const common = { so_ngay: 2, chuyen: 3, phut: 20, bat: true };
  // Tuần lẻ, sự kiện sau thưởng thêm một Lệnh Dời Trại.
  return [
    { ...common, id: `${season}_${i + 1}a`, ten, viec, moc, ngay: start + 7 * i + 2, manh: 0, lenh: 0 },
    { ...common, id: `${season}_${i + 1}b`, ten: ten2, viec: viec2, moc: moc2, ngay: start + 7 * i + 4, manh: 3, lenh: i % 2 ? 0 : 1 },
  ];
});

const EVENT_CAP = { chuyen: 6, phut: 40, manh: 3, lenh: 1 };
export const EventSetting = z.object({
  bat: z.boolean(),
  /** Trần mỗi người mỗi tuần, cộng mọi sự kiện. */
  /** Trần cũ lưu từ trước chưa có ô lệnh thì được một cái mỗi tuần. */
  tran: Reward.extend({ lenh: Reward.shape.lenh.unwrap().default(EVENT_CAP.lenh) }),
  danh_sach: z.array(SeasonEvent).max(EVENT_MAX.list, `Tối đa ${EVENT_MAX.list} sự kiện.`)
    .refine((list) => new Set(list.map((e) => e.id)).size === list.length, "Hai sự kiện đang trùng mã."),
}).refine((s) => s.danh_sach.every((e) => e.chuyen <= s.tran.chuyen && e.phut <= s.tran.phut && e.manh <= s.tran.manh && e.lenh <= s.tran.lenh), "Thưởng của một sự kiện không được vượt trần mỗi tuần.")
  .default({ bat: true, tran: EVENT_CAP, danh_sach: seasonEvents("xuan") });
export type EventSetting = z.infer<typeof EventSetting>;

/** Tiến độ và phần đã nhận của một người. got theo mã sự kiện kèm ngày mở, used theo tuần của máy chủ. */
export interface EventProgress { got: Record<string, { have: number; claimed?: true }>; used: Record<string, EventReward> }

let live: { setting: EventSetting; openedAt: number; pace: number } = { setting: { bat: false, tran: EVENT_CAP, danh_sach: [] }, openedAt: 0, pace: 1 };
/** Máy chủ và máy người chơi gọi khi khởi động và mỗi khi quản trị viên đổi. */
export function applyEvents(setting: EventSetting, openedAt: number, pace: number): void { live = { setting, openedAt, pace }; }
export const eventSetting = (): EventSetting => live.setting;
/** Ngày thứ mấy của máy chủ, ngày mở máy là 1. */
export const eventDay = (now: number): number => gameDay(now, live.pace) - gameDay(live.openedAt, live.pace) + 1;

const keyOf = (e: SeasonEvent) => `${e.id}@${e.ngay}`;
const weekOf = (e: SeasonEvent) => String(Math.ceil(e.ngay / 7));
const running = (e: SeasonEvent, day: number) => day >= e.ngay && day < e.ngay + e.so_ngay;

/** Gọi ở mọi chỗ một chỉ số của trại tăng, để các sự kiện đang mở cùng đếm. */
export function tally(camp: CampState, goal: EventGoal, count: number, at = camp.at): void {
  if (!live.setting.bat || count <= 0) return;
  const day = eventDay(at);
  for (const e of live.setting.danh_sach) {
    if (!e.bat || e.viec !== goal || !running(e, day)) continue;
    const entry = (camp.events.got[keyOf(e)] ??= { have: 0 });
    entry.have = Math.min(e.moc, entry.have + count);
  }
}

export interface EventView {
  event: SeasonEvent; have: number; claimed: boolean;
  state: "sap_toi" | "dang_mo" | "da_dong";
  /** Phần còn nhận được sau khi trừ trần tuần. */
  reward: EventReward;
}
function viewOf(camp: CampState, event: SeasonEvent, day: number): EventView {
  const entry = camp.events.got[keyOf(event)];
  const used = camp.events.used[weekOf(event)] ?? { chuyen: 0, phut: 0, manh: 0, lenh: 0 };
  // Trại lưu từ trước chưa có ô lệnh trong phần đã nhận.
  const left = (k: keyof EventReward) => Math.max(0, Math.min(event[k], live.setting.tran[k] - (used[k] ?? 0)));
  return {
    event, have: Math.min(event.moc, entry?.have ?? 0), claimed: entry?.claimed ?? false,
    state: day < event.ngay ? "sap_toi" : running(event, day) ? "dang_mo" : "da_dong",
    reward: { chuyen: left("chuyen"), phut: left("phut"), manh: left("manh"), lenh: left("lenh") },
  };
}
/** Sự kiện đang mở, vừa đóng mà còn thưởng chưa nhận, và vài sự kiện sắp tới. */
export function eventsFor(camp: CampState, now: number, upcoming = 2): EventView[] {
  if (!live.setting.bat) return [];
  const day = eventDay(now);
  const all = live.setting.danh_sach.filter((e) => e.bat).sort((a, b) => a.ngay - b.ngay).map((e) => viewOf(camp, e, day));
  return [
    ...all.filter((v) => v.state === "dang_mo" || (v.state === "da_dong" && !v.claimed && v.have >= v.event.moc && day < v.event.ngay + v.event.so_ngay + EVENT_GRACE)),
    ...all.filter((v) => v.state === "sap_toi").slice(0, upcoming),
  ];
}
export const eventReady = (v: EventView): boolean => !v.claimed && v.state !== "sap_toi" && v.have >= v.event.moc && (v.reward.chuyen > 0 || v.reward.phut > 0 || v.reward.manh > 0 || v.reward.lenh > 0);
export const eventBag = (camp: CampState, trips: number): Partial<Bag> => (trips > 0 ? rewardBag(camp, trips) : {});

/** Nhận thưởng. Trả về câu báo lỗi, null là đã nhận. */
export function claimEvent(camp: CampState, id: string, now: number): string | null {
  const found = eventsFor(camp, now, 0).find((v) => v.event.id === id);
  if (!found) return "Sự kiện này không còn mở.";
  if (found.claimed) return "Bạn đã nhận thưởng sự kiện này rồi.";
  if (found.have < found.event.moc) return "Bạn chưa đạt mốc của sự kiện này.";
  const { event, reward } = found;
  if (!eventReady(found)) return "Tuần này bạn đã nhận đủ thưởng sự kiện.";
  for (const [r, n] of Object.entries(eventBag(camp, reward.chuyen))) camp.resources[r as keyof Bag] += n;
  camp.speedupMinutes += reward.phut;
  camp.leaders.shards.su_thi += reward.manh;
  camp.moveOrders += reward.lenh;
  camp.events.got[keyOf(event)]!.claimed = true;
  const used = (camp.events.used[weekOf(event)] ??= { chuyen: 0, phut: 0, manh: 0, lenh: 0 });
  used.chuyen += reward.chuyen;
  used.phut += reward.phut;
  used.manh += reward.manh;
  used.lenh = (used.lenh ?? 0) + reward.lenh;
  return null;
}
