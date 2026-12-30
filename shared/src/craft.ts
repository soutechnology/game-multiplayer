import { z } from "zod";
import { perk, type Learned } from "./tech.ts";
import { BUILDING, BUILDINGS, PRODUCER, RESOURCES, gameDay, levelRow, type Bag, type Building } from "./balance.ts";
import type { CampState } from "./camp.ts";
import type { Region } from "./regions.ts";

/**
 * Trại lớn lên theo nghề: làm việc nào thì nghề đó được điểm, đủ điểm thì nghề lên một cấp và trại lên một Bậc Trại.
 * Bậc Trại (marks) là tổng cấp của năm nghề, quyết định cỡ trại: số đạo, sức chứa, chỗ ở và công suất nhà. Nguồn: docs/phat-trien-trai.md và docs/so-lieu/nghe.json.
 */
export const CRAFTS = ["hai_luom", "san_danh", "che_tac", "do_duong", "quay_quan"] as const;
export type Craft = (typeof CRAFTS)[number];
/** step: phần được thêm mỗi cấp nghề. */
export const CRAFT: Record<Craft, { name: string; step: number; gain: string; how: string }> = {
  hai_luom: { name: "Hái lượm", step: 0.015, gain: "Mang về nhiều hơn", how: "Cho quân đi thu thập và dọn bãi trong trại." },
  san_danh: { name: "Săn đánh", step: 0.005, gain: "Đánh mạnh hơn", how: "Thắng bầy thú, thắng người chơi ở vùng tranh chấp, giữ cờ liên minh." },
  che_tac: { name: "Chế tác", step: 0.015, gain: "Xây, luyện, học nhanh hơn", how: "Luyện lính, dựng và nâng cấp nhà, học ở Hang Bí Truyền." },
  do_duong: { name: "Dò đường", step: 0.01, gain: "Quân đi nhanh hơn", how: "Cử trinh sát mở mây, đưa quân tới vùng đất mới." },
  quay_quan: { name: "Quây quần", step: 0.01, gain: "Thêm chỗ ở cho dân và lính", how: "Giúp đồng minh và đổi hàng với người khác." },
};
export const RANK_MAX = 20;

/** Việc cho điểm nghề. points là số mặc định, quản trị viên chỉnh được. */
export const DEEDS = ["thu_thap", "don_bai", "thang_thu", "thang_nguoi", "giu_co", "luyen_me", "dung_nha", "hoc_xong", "mo_may", "vung_moi", "giup_dong_minh", "doi_hang", "cho_luong", "dua_thuoc", "giup_doan", "phong_chung", "dep_cuop", "bao_tin"] as const;
export type Deed = (typeof DEEDS)[number];
export const DEED: Record<Deed, { craft: Craft; name: string; points: number }> = {
  thu_thap: { craft: "hai_luom", name: "Một vòng thu thập, tính cho mọi đạo", points: 15 },
  don_bai: { craft: "hai_luom", name: "Dọn một bãi sản xuất, mỗi bãi mỗi ngày một lần", points: 5 },
  thang_thu: { craft: "san_danh", name: "Thắng một bầy thú", points: 4 },
  thang_nguoi: { craft: "san_danh", name: "Thắng một người chơi ở vùng tranh chấp, mỗi người mỗi ngày một lần", points: 15 },
  giu_co: { craft: "san_danh", name: "Giữ cờ liên minh, mỗi ngày một lần", points: 10 },
  luyen_me: { craft: "che_tac", name: "Luyện xong một mẻ lính", points: 10 },
  dung_nha: { craft: "che_tac", name: "Dựng hoặc nâng cấp xong một nhà", points: 20 },
  hoc_xong: { craft: "che_tac", name: "Học xong một bài", points: 20 },
  mo_may: { craft: "do_duong", name: "Một lượt trinh sát mở được mây", points: 10 },
  vung_moi: { craft: "do_duong", name: "Lần đầu tới một vùng đất", points: 20 },
  giup_dong_minh: { craft: "quay_quan", name: "Giúp một việc của đồng minh, tối đa 10 việc mỗi ngày", points: 2 },
  doi_hang: { craft: "quay_quan", name: "Nhận một chuyến đổi hàng, mỗi người mỗi ngày một lần", points: 10 },
  cho_luong: { craft: "quay_quan", name: "Chở lương cho một vùng đang thiếu", points: 10 },
  dua_thuoc: { craft: "quay_quan", name: "Đưa thuốc cho một vùng đang có bệnh", points: 10 },
  giup_doan: { craft: "quay_quan", name: "Đón hoặc cho một Đoàn Chạy Đói ăn", points: 10 },
  phong_chung: { craft: "che_tac", name: "Phòng một đợt thiên tai", points: 10 },
  dep_cuop: { craft: "san_danh", name: "Dẹp một Đám Cướp Đói", points: 10 },
  bao_tin: { craft: "do_duong", name: "Cử trinh sát báo tin một vùng đang đói hoặc có dịch, mỗi vùng mỗi ngày một lần", points: 10 },
};

export const DEED_LIMIT = {
  /** Một mẻ đủ điểm khi đông từ chừng này phần của mẻ lớn nhất, ít hơn thì điểm giảm theo. */
  batch: 0.5,
  /** Một đạo đi thu thập đủ điểm khi đông từ chừng này phần sức chứa. */
  crew: 0.25,
  /** Một lượt trinh sát phải mở được ít nhất chừng này khối mây. */
  cells: 5,
  helpsPerDay: 10,
  /** Người mới được điểm gấp đôi trong chừng này ngày. */
  doubleDays: 3,
} as const;
/** Mỗi lần giúp bớt chừng này phần thời gian của việc, và một việc nhận tối đa chừng này lần giúp. */
export const HELP = { share: 0.01, leastSeconds: 30, perJob: 10 } as const;

// ------------------------------------------------------------------ Luật quản trị viên chỉnh được

const POINT_RULE = "Điểm mỗi việc phải từ 0 đến 1.000.";
const DAILY_RULE = "Số điểm tính đủ mỗi ngày phải là số nguyên từ 10 đến 10.000.";
const PRICE_RULE = "Giá Bậc Trại phải từ 10% đến 1.000%.";
const price = z.number(PRICE_RULE).min(0.1, PRICE_RULE).max(10, PRICE_RULE);
/** daily: điểm mỗi nghề được tính đủ trong ngày, chừng ấy điểm nữa tính một nửa. markPoints, markCost: nhân vào giá Bậc Trại. */
export const CraftRules = z.object({
  points: z.object(Object.fromEntries(DEEDS.map((d) => [d, z.number(POINT_RULE).min(0, POINT_RULE).max(1_000, POINT_RULE).default(DEED[d].points)])) as Record<Deed, z.ZodDefault<z.ZodNumber>>),
  daily: z.number(DAILY_RULE).int(DAILY_RULE).min(10, DAILY_RULE).max(10_000, DAILY_RULE),
  markPoints: price, markCost: price,
});
export type CraftRules = z.infer<typeof CraftRules>;
export const DEFAULT_CRAFT_RULES: CraftRules = {
  points: Object.fromEntries(DEEDS.map((d) => [d, DEED[d].points])) as Record<Deed, number>, daily: 100, markPoints: 1, markCost: 1,
};
let live = DEFAULT_CRAFT_RULES;
/** Luật đang dùng. Máy chủ giữ bản gốc, client nhận bản sao khi vào game và mỗi khi đổi. */
export const craftRules = (): CraftRules => live;
export function applyCraftRules(next: CraftRules): void { live = next; }

// ------------------------------------------------------------------ Trạng thái

export interface CraftState {
  /** Vừa lên Bậc Trại, chưa làm thêm việc nào. Trại cũ không có ô này. */
  resting?: boolean;
  ranks: Record<Craft, number>;
  /** Điểm đang để dành của từng nghề. */
  points: Record<Craft, number>;
  /** Ngày chơi đang tính, điểm thô mỗi nghề đã làm trong ngày, những việc chỉ tính một lần, và số lần đã giúp. */
  day: number; today: Record<Craft, number>; once: string[]; helps: number;
  quirks: Quirk[];
  /** Đã đổi nét riêng trong mùa này. */
  swapped: boolean;
  /** Trại chuyển từ cách cũ sang: còn được chia lại cấp nghề một lần. */
  resplit: boolean;
  /** Những vùng đất đã tới. */
  found: Region[];
  doubleUntil: number;
}
const each = (n: number) => Object.fromEntries(CRAFTS.map((c) => [c, n])) as Record<Craft, number>;
export const newCraft = (doubleUntil = 0, found: Region[] = []): CraftState => ({
  ranks: each(0), points: each(0), day: 0, today: each(0), once: [], helps: 0, quirks: [], swapped: false, resplit: false, found, doubleUntil,
});

type Crafted = Pick<CampState, "craft">;
export const marksOf = ({ craft }: Crafted): number => CRAFTS.reduce((n, c) => n + craft.ranks[c], 0);
export const craftGain = ({ craft }: Crafted, id: Craft): number => craft.ranks[id] * CRAFT[id].step;

/** Cỡ trại từ 1 đến 25 theo Bậc Trại. Phần tử thứ n là Bậc Trại để trại đạt cỡ n + 1. */
export const SCALE_MARKS = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 57, 60] as const;
const scaleAt = (marks: number) => SCALE_MARKS.findLastIndex((need) => marks >= need) + 1;
export const campScale = (camp: Crafted): number => scaleAt(marksOf(camp));
/** Số đạo, sức chứa, điểm mỗi chuyến và sản lượng theo cỡ trại. */
export const campRow = (camp: Crafted) => levelRow(campScale(camp));

// ------------------------------------------------------------------ Được điểm

/** Điểm thật sự được tính khi đã làm chừng này điểm thô trong ngày. */
const credited = (raw: number, { daily }: CraftRules) => Math.min(raw, daily) + Math.max(0, Math.min(raw, 2 * daily) - daily) / 2;

/** Sang ngày mới, 5 giờ sáng giờ Việt Nam, thì tính lại từ đầu. */
function newDay(camp: CampState, pace: number): void {
  const day = gameDay(camp.at, pace);
  if (camp.craft.day !== day) Object.assign(camp.craft, { day, today: each(0), once: [], helps: 0 });
}
/** Việc này hôm nay đã tính rồi. */
export const doneToday = ({ craft, at }: CampState, once: string, pace: number): boolean => craft.day === gameDay(at, pace) && craft.once.includes(once);
/** Các bãi sản xuất hôm nay chưa dọn. */
export const untidyYards = (camp: CampState, pace: number): Building[] =>
  BUILDINGS.filter((b) => PRODUCER[b] && camp.buildings[b].level > 0 && !doneToday(camp, `don:${b}`, pace));
export const helpsLeft = ({ craft, at }: CampState, pace: number): number => DEED_LIMIT.helpsPerDay - (craft.day === gameDay(at, pace) ? craft.helps : 0);
/** Điểm thô hôm nay của một nghề, để vẽ mức Đủ Sức. */
export const pointsToday = ({ craft, at }: CampState, id: Craft, pace: number): number => (craft.day === gameDay(at, pace) ? craft.today[id] : 0);

/** Cộng điểm cho một việc vừa làm xong, tính theo giờ của trại. share: việc làm chưa trọn thì được một phần. once: khóa của việc chỉ tính một lần mỗi ngày. */
/** times: nhân điểm của việc, dùng cho bầy thú cấp cao. */
export function earn(camp: CampState, deed: Deed, pace: number, { share = 1, once, times = 1 }: { share?: number; once?: string; times?: number } = {}): number {
  newDay(camp, pace);
  const { craft } = camp;
  if (once) {
    if (craft.once.includes(once)) return 0;
    craft.once.push(once);
  }
  if (deed === "giup_dong_minh" && ++craft.helps > DEED_LIMIT.helpsPerDay) return 0;
  delete craft.resting;
  const { craft: id } = DEED[deed];
  const raw = craft.today[id] + live.points[deed] * Math.max(0, Math.min(1, share)) * times;
  const got = (credited(raw, live) - credited(craft.today[id], live)) * (camp.at < craft.doubleUntil ? 2 : 1);
  craft.today[id] = raw;
  craft.points[id] += got;
  return got;
}
/** Việc mỗi ngày của từng nghề: làm đủ chừng này điểm thô của nghề đó trong ngày thì nhận thưởng một lần. */
export const DAILY_GOAL: Record<Craft, number> = { hai_luom: 30, san_danh: 12, che_tac: 30, do_duong: 20, quay_quan: 10 };
export const DAILY_REWARD = { trips: 0.15, minutes: 5 } as const;
const dailyKey = (id: Craft) => `ngay:${id}`;
export const dailyClaimed = (camp: CampState, id: Craft, pace: number): boolean => doneToday(camp, dailyKey(id), pace);
export const dailyReady = (camp: CampState, id: Craft, pace: number): boolean => pointsToday(camp, id, pace) >= DAILY_GOAL[id] && !dailyClaimed(camp, id, pace);
/** Ghi đã nhận. Chỉ gọi khi dailyReady. */
export const markDaily = ({ craft }: CampState, id: Craft): void => { craft.once.push(dailyKey(id)); };

/** Việc vòng trong: làm ở Biên viễn, Đáy cạn hoặc Rốn Nước, mỗi việc nhận thưởng một lần một ngày. */
export const INNER_TASK_IDS = ["san", "mo", "trum"] as const;
export type InnerTask = (typeof INNER_TASK_IDS)[number];
export const INNER_TASKS: Record<InnerTask, { title: string; note: string; need: number; trips: number; minutes: number }> = {
  san: { title: "Hạ 3 bầy thú ở vòng trong", note: "Bầy cấp 16 trở lên ở Biên viễn, Đáy cạn, Rốn Nước.", need: 3, trips: 0.8, minutes: 15 },
  mo: { title: "Khai thác 2 chuyến ở mỏ vòng trong", note: "Mỏ lớn hoặc bãi cá bên trong ranh giới, đào xong không bị đánh bật.", need: 2, trips: 0.5, minutes: 10 },
  trum: { title: "Đánh một trùm ở vòng trong", note: "Bầy Cò Muối, Cua Gánh Chợ, Song Tướng Bùn, Người Giữ Đáy hoặc tàn ảnh của chúng. Đủ phần nhận thưởng trùm thì tính.", need: 1, trips: 0.8, minutes: 20 },
};
const innerKey = (task: InnerTask) => `vt:${task}`;
export const innerDone = ({ craft, at }: CampState, task: InnerTask, pace: number): number => (craft.day === gameDay(at, pace) ? craft.once.filter((k) => k === innerKey(task)).length : 0);
export const innerClaimed = (camp: CampState, task: InnerTask, pace: number): boolean => doneToday(camp, `${innerKey(task)}:nhan`, pace);
export const innerReady = (camp: CampState, task: InnerTask, pace: number): boolean => innerDone(camp, task, pace) >= INNER_TASKS[task].need && !innerClaimed(camp, task, pace);
export function countInner(camp: CampState, task: InnerTask, pace: number): void {
  newDay(camp, pace);
  if (innerDone(camp, task, pace) < INNER_TASKS[task].need) camp.craft.once.push(innerKey(task));
}
export const markInner = ({ craft }: CampState, task: InnerTask): void => { craft.once.push(`${innerKey(task)}:nhan`); };
/** Vùng này chưa tới bao giờ thì được điểm Dò đường. */
export function findRegion(camp: CampState, region: Region, pace: number): boolean {
  if (camp.craft.found.includes(region)) return false;
  camp.craft.found.push(region);
  earn(camp, "vung_moi", pace);
  return true;
}

// ------------------------------------------------------------------ Lên Bậc Trại

/** full: từ bậc này trở đi giá không tăng và trại không to thêm. */
export const MARK = { full: SCALE_MARKS.at(-1)!, points: 25_000, power: 2.5, least: 30, cost: 1.8 } as const;
/** Mốc Đuổi Kịp: từ ngày thứ mấy của thế giới thì những Bậc Trại thuộc cỡ trại nào được giảm nhiều. Hai cỡ liền trên được giảm ít hơn. */
export const CATCH_UP = { days: [[12, 10], [24, 14], [35, 16], [46, 18], [58, 20]], below: 0.6, near: 0.3 } as const;
/** worldDay: ngày thứ mấy của thế giới, ngày đầu là 1. */
export function catchUp(scale: number, worldDay: number): number {
  const mark = CATCH_UP.days.findLast(([day]) => worldDay >= day)?.[1];
  return mark === undefined || scale > mark + 2 ? 0 : scale > mark ? CATCH_UP.near : CATCH_UP.below;
}
export interface MarkPrice { points: number; cost: Partial<Bag>; off: number }
/** Giá lên Bậc Trại kế tiếp khi trại đang ở bậc này. Tính theo Bậc Trại nên nghề nào cũng như nhau. */
export function markPrice(marks: number, worldDay: number): MarkPrice {
  const nth = Math.min(marks + 1, MARK.full);
  const sum = (m: number) => MARK.points * (m / MARK.full) ** MARK.power;
  const scale = SCALE_MARKS.findIndex((need) => need >= nth) + 1;
  const inScale = SCALE_MARKS[scale - 1]! - SCALE_MARKS[scale - 2]!;
  const off = catchUp(scale, worldDay);
  const { food, stone } = levelRow(scale);
  const k = (MARK.cost * live.markCost * (1 - off)) / inScale;
  const cost = { luong: Math.round(food * k), go: Math.round(food * k), da: Math.round(stone * k) };
  return {
    points: Math.max(1, Math.round(Math.max(MARK.least, sum(nth) - sum(nth - 1)) * live.markPoints * (1 - off))),
    cost: Object.fromEntries(RESOURCES.filter((r) => r !== "quang" && cost[r]).map((r) => [r, cost[r as keyof typeof cost]])), off,
  };
}
/** Câu nhắc khi vừa lên bậc mà chưa làm thêm việc gì. */
export const NEED_DEED = "Vừa lên Bậc Trại. Làm thêm một việc bất kỳ rồi mới lên tiếp được, điểm dư vẫn giữ nguyên.";
/** Vì sao chưa nâng được nghề này, null là được. */
export function carveBlocked(camp: CampState, id: Craft, worldDay: number): string | null {
  if (camp.craft.ranks[id] >= RANK_MAX) return `${CRAFT[id].name} đã ở cấp cao nhất.`;
  const { points, cost } = markPrice(marksOf(camp), worldDay);
  if (camp.craft.points[id] < points) return `Cần ${points} điểm ${CRAFT[id].name}.`;
  if (camp.craft.resting) return NEED_DEED;
  return RESOURCES.some((r) => camp.resources[r] < (cost[r] ?? 0)) ? "Chưa đủ tài nguyên." : null;
}
/** Phải kiểm carveBlocked trước. */
export function carve(camp: CampState, id: Craft, worldDay: number): void {
  const { points, cost } = markPrice(marksOf(camp), worldDay);
  for (const r of RESOURCES) camp.resources[r] -= cost[r] ?? 0;
  camp.craft.points[id] -= points;
  camp.craft.ranks[id]++;
  camp.craft.resting = true;
}
/** Chia lại cấp nghề của trại cũ. */
export function resplitBlocked(camp: CampState, ranks: Record<Craft, number>): string | null {
  if (!camp.craft.resplit) return "Bạn đã chia lại cấp nghề rồi.";
  return CRAFTS.reduce((n, c) => n + ranks[c], 0) === marksOf(camp) ? null : `Tổng cấp nghề phải đúng bằng ${marksOf(camp)}.`;
}

// ------------------------------------------------------------------ Nét riêng

export const QUIRK_MARKS = [5, 15, 25, 35, 45, 55] as const;
export const QUIRKS = [
  "bep_lua", "ho_sau", "tay_kheo", "chan_nhanh", "mat_cu", "trong_suong", "lung_deo", "ban_thu", "tay_la",
  "rao_gai", "danh_up", "duong_ve", "cho_nho", "bai_rong", "gac_dem", "sao_dan", "kho_hai_tang", "loi_the",
] as const;
export type Quirk = (typeof QUIRKS)[number];
/** marks: mốc Bậc Trại được chọn nét này. value: phần được thêm hoặc bớt. */
export const QUIRK: Record<Quirk, { marks: (typeof QUIRK_MARKS)[number]; name: string; use: string; value: number }> = {
  bep_lua: { marks: 5, name: "Bếp lửa lớn", use: "Chỗ ở thêm 5%", value: 0.05 },
  ho_sau: { marks: 5, name: "Hố sâu", use: "Phần của cải Hố Trữ giữ được thêm 10%", value: 0.1 },
  tay_kheo: { marks: 5, name: "Tay khéo", use: "Nâng cấp nhà rẻ hơn 10%", value: 0.1 },
  chan_nhanh: { marks: 15, name: "Chân nhanh", use: "Quân đi nhanh hơn 5%", value: 0.05 },
  mat_cu: { marks: 15, name: "Mắt cú", use: "Quân và trinh sát nhìn xa hơn 15%", value: 0.15 },
  trong_suong: { marks: 15, name: "Trại trong sương", use: "Báo động của địch chỉ thấy số quân ước chừng", value: 1 },
  lung_deo: { marks: 25, name: "Lưng dẻo", use: "Mỗi chuyến mang về thêm 5%", value: 0.05 },
  ban_thu: { marks: 25, name: "Bạn của thú", use: "Thể lực của quân hồi nhanh hơn 15%", value: 0.15 },
  tay_la: { marks: 25, name: "Tay thầy lá", use: "Chữa lính rẻ hơn 20%", value: 0.2 },
  rao_gai: { marks: 35, name: "Rào gai", use: "Hàng Rào Trại bền hơn 10%", value: 0.1 },
  danh_up: { marks: 35, name: "Đánh úp", use: "Nhịp đầu mỗi trận đánh mạnh hơn 3%", value: 0.03 },
  duong_ve: { marks: 35, name: "Quen đường về", use: "Quân về trại nhanh hơn 20%", value: 0.2 },
  cho_nho: { marks: 45, name: "Chợ nhỏ", use: "Phí đổi hàng ở chợ thấp hơn 40%", value: 0.4 },
  bai_rong: { marks: 45, name: "Bãi rộng", use: "Mỗi mẻ luyện được thêm 10% lính", value: 0.1 },
  gac_dem: { marks: 45, name: "Người gác đêm", use: "Báo động cho biết địch mang những loại quân nào", value: 1 },
  sao_dan: { marks: 55, name: "Sao dẫn lối", use: "Đi nhanh hơn 5% ở vùng tranh chấp", value: 0.05 },
  kho_hai_tang: { marks: 55, name: "Kho hai tầng", use: "Phần của cải Hố Trữ giữ được thêm 10%", value: 0.1 },
  loi_the: { marks: 55, name: "Lời thề", use: "Quân vỡ trận muộn hơn 2%", value: 0.02 },
};
/** Phần thêm của một nét riêng, 0 nếu trại không có nét đó. */
export const quirk = ({ craft }: Crafted, id: Quirk): number => (craft.quirks.includes(id) ? QUIRK[id].value : 0);
export const quirkAt = ({ craft }: Crafted, marks: number): Quirk | undefined => craft.quirks.find((q) => QUIRK[q].marks === marks);
/** Các mốc đã tới mà chưa chọn nét. */
export const openQuirks = (camp: Crafted) => QUIRK_MARKS.filter((m) => marksOf(camp) >= m && !quirkAt(camp, m));
export function quirkBlocked(camp: CampState, id: Quirk): string | null {
  const { marks } = QUIRK[id];
  if (marksOf(camp) < marks) return `Cần Bậc Trại ${marks}.`;
  const own = quirkAt(camp, marks);
  if (own === id) return "Trại đã có nét này.";
  return own && camp.craft.swapped ? "Mỗi mùa chỉ đổi nét riêng được một lần." : null;
}
export function chooseQuirk(camp: CampState, id: Quirk): void {
  const own = quirkAt(camp, QUIRK[id].marks);
  if (own) camp.craft.swapped = true;
  camp.craft.quirks = [...camp.craft.quirks.filter((q) => q !== own), id];
}

// ------------------------------------------------------------------ Phần thêm dùng ở nhiều chỗ

/** Quân đi nhanh thêm bao nhiêu. war: đang ở vùng tranh chấp. */
export const marchBoost = (camp: Crafted & Learned, war: boolean): number => craftGain(camp, "do_duong") + quirk(camp, "chan_nhanh") + (war ? quirk(camp, "sao_dan") : 0) + perk(camp, "march");
/** Phần của trại trong một trận: sức đánh, nhịp đầu và lúc vỡ trận. */
export const campForce = (camp: Pick<CampState, "craft" | "nature"> & Learned) => ({ power: (1 + craftGain(camp, "san_danh")) * (1 + perk(camp, "attack")) * (camp.nature.meal === "de" ? 0.95 : 1), first: quirk(camp, "danh_up"), hold: quirk(camp, "loi_the") });

// ------------------------------------------------------------------ Ba cỡ nhà

export const SIZE_NAME = ["", "nhỏ", "vừa", "lớn"] as const;
export const SIZE_MAX = 3;
/** share: phần công suất. rank, marks: nghề liên quan tới bậc này, hoặc trại tới Bậc Trại này. row: giá nâng cấp lấy theo dòng này của bảng trại. */
export const SIZE: Record<number, { share: number; rank: number; marks: number; row: number }> = {
  0: { share: 0, rank: 0, marks: 0, row: 1 }, 1: { share: 0.5, rank: 0, marks: 0, row: 1 },
  2: { share: 0.75, rank: 3, marks: 15, row: 8 }, 3: { share: 1, rank: 7, marks: 36, row: 13 },
};
export const maxSize = (building: Building): number => (BUILDING[building].single ? 1 : SIZE_MAX);
/** Nhà này đang làm được bao nhiêu phần công suất của trại. */
export const buildingShare = (camp: Pick<CampState, "buildings">, building: Building): number => SIZE[camp.buildings[building].level]!.share;

/** Ngày thứ mấy của thế giới, ngày đầu là 1. Tính cả tốc độ chơi thử. */
export const worldDay = (now: number, openedAt: number, pace = 1): number => Math.floor(Math.max(0, (now - openedAt) * pace) / 86_400_000) + 1;
/** Số quân ước chừng, làm tròn về 1, 2 hoặc 5 rồi thêm số không. */
export function roughly(count: number): number {
  const ten = 10 ** Math.floor(Math.log10(Math.max(1, count)));
  return [1, 2, 5, 10].map((n) => n * ten).reduce((a, b) => (Math.abs(b - count) < Math.abs(a - count) ? b : a));
}
