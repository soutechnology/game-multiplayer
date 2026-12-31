import { z } from "zod";
import { GENERAL, RESOURCES, POINTS, gameDay, type Bag, type General, type Rarity } from "./balance.ts";
import { pay, ratesPerHour, studyPrice, type CampState, type Job } from "./camp.ts";
import { campRow } from "./craft.ts";
import { fullMeter, meterAt } from "./field.ts";
import { freshLeader } from "./leaders.ts";

/**
 * Thưởng xem quảng cáo gồm Thẻ đổi tên, tài nguyên và Lửa Thiêng, dùng để đặt lại nét riêng của trại. Loại nào, bao nhiêu và mấy lượt một ngày đều chỉnh được trong quản trị, số ở đây là mặc định.
 * Lửa cũng hồi máu được cho tướng. Công dụng cũ còn lại (rút ngắn giờ, học lính, gọi lại tướng) đang tắt bằng `dung_khac`, giá vẫn nằm trong luật này.
 */
export const FLAME_NAME = "Lửa Thiêng";

const int = (min: number, max: number, what: string) => {
  const rule = `${what} phải là số nguyên từ ${min} đến ${max}.`;
  return z.number(rule).int(rule).min(min, rule).max(max, rule);
};
const perResource = (value: z.ZodNumber) => z.object({ luong: value, go: value, da: value, quang: value });
/**
 * bat: cho xem quảng cáo để nhận. toi_da_ngay: số lượt mỗi ngày. cach_phut: hai lượt cách nhau ít nhất.
 * Mỗi lượt, mỗi loại tài nguyên được `san_xuat` phút sản lượng của chính trại đó, nhưng không dưới `toi_thieu`. Cả hai là 0 thì không tặng loại đó.
 * lua: số Lửa mỗi lượt xem. gia_dat_lai: số Lửa cho một lần đặt lại nét riêng. dung_khac: Lửa có dùng được vào việc khác ngoài đặt lại không.
 * phut, nghien_cuu, mau_tuong, hoi_sinh: giá dùng Lửa Thiêng còn lại, xem flamesToFinish, flamesToStudy và leaderAid.
 */
export const FlameRules = z.object({
  bat: z.boolean(),
  toi_da_ngay: int(0, 30, "Số lượt mỗi ngày"), cach_phut: int(0, 240, "Phút giữa hai lượt"),
  san_xuat: perResource(int(0, 1_440, "Số phút sản lượng")).default({ luong: 180, go: 180, da: 180, quang: 180 }),
  toi_thieu: perResource(int(0, 10_000_000, "Mức tối thiểu")).default({ luong: 2_000, go: 2_000, da: 800, quang: 300 }),
  lua: int(0, 10, "Số Lửa mỗi lượt").default(1), gia_dat_lai: int(1, 100, "Giá đặt lại nét riêng").default(3), dung_khac: z.boolean().default(false),
  phut: int(1, 60, "Số phút mỗi Lửa"), nghien_cuu: int(0, 10, "Số chuyến mỗi Lửa"), mau_tuong: int(0, 100, "Máu mỗi Lửa"),
  hoi_sinh: z.object({ su_thi: int(0, 1_000, "Giá gọi tướng sử thi"), huyen_thoai: int(0, 1_000, "Giá gọi tướng huyền thoại") }),
});
export type FlameRules = z.infer<typeof FlameRules>;
export const DEFAULT_FLAME_RULES: FlameRules = {
  bat: false, toi_da_ngay: 5, cach_phut: 5,
  san_xuat: { luong: 180, go: 180, da: 180, quang: 180 }, toi_thieu: { luong: 2_000, go: 2_000, da: 800, quang: 300 },
  lua: 1, gia_dat_lai: 3, dung_khac: false,
  phut: 10, nghien_cuu: 1, mau_tuong: 10, hoi_sinh: { su_thi: 30, huyen_thoai: 60 },
};

let live = DEFAULT_FLAME_RULES;
/** Luật đang dùng. Máy chủ giữ bản gốc, client nhận bản sao khi vào game và mỗi khi đổi. */
export const flameRules = (): FlameRules => live;
export function applyFlameRules(next: FlameRules): void { live = next; }

/** held: đang có. day, views: số lượt đã xem trong ngày game đó. last: lúc nhận lượt gần nhất. */
export interface Flames { renameCards: number; renamed: boolean; held: number; day: number; views: number; last: number }
export const noFlames = (): Flames => ({ renameCards: 0, renamed: false, held: 0, day: 0, views: 0, last: 0 });

export const viewsToday = ({ flames }: CampState, now: number, pace: number): number => (flames.day === gameDay(now, pace) ? flames.views : 0);

/** Vì sao chưa xem thêm quảng cáo được, null là được. */
export function viewBlocked(camp: CampState, now: number, pace: number, rules = live): string | null {
  if (!rules.bat) return "Máy chủ đang tắt nhận thưởng qua quảng cáo.";
  if (viewsToday(camp, now, pace) >= rules.toi_da_ngay) return "Hôm nay bạn đã xem đủ số lượt.";
  const wait = camp.flames.last + rules.cach_phut * 60_000 - now;
  return wait > 0 ? `Còn ${Math.ceil(wait / 60_000)} phút nữa mới xem tiếp được.` : null;
}
/** Tài nguyên được mỗi lượt, theo sản lượng của trại người xem. */
export function viewBag(camp: CampState, rules = live): Partial<Bag> {
  const { income } = ratesPerHour(camp);
  return Object.fromEntries(RESOURCES.map((r) => [r, Math.max(rules.toi_thieu[r], Math.round((income[r] * rules.san_xuat[r]) / 60))] as const).filter(([, n]) => n > 0));
}
/** Cộng thưởng một lượt đã được mạng quảng cáo xác nhận. Trả về false khi quá giới hạn, lúc đó trại không đổi gì. */
export function grantView(camp: CampState, now: number, pace: number, rules = live): boolean {
  if (viewBlocked(camp, now, pace, rules)) return false;
  pay(camp, viewBag(camp, rules), 1);
  camp.flames = { ...camp.flames, renameCards: camp.flames.renameCards + 1, held: camp.flames.held + rules.lua, day: gameDay(now, pace), views: viewsToday(camp, now, pace) + 1, last: now };
  return true;
}

/** Vì sao chưa đặt lại được nét riêng, null là được. */
export function resetBlocked(camp: CampState, rules = live): string | null {
  if (!camp.craft.quirks.length) return "Trại chưa chọn nét riêng nào.";
  const short = rules.gia_dat_lai - camp.flames.held;
  return short > 0 ? `Còn thiếu ${short} ${FLAME_NAME}.` : null;
}
/** Bỏ hết nét đã chọn để chọn lại từ đầu, lượt đổi của mùa cũng được trả lại. */
export function resetQuirks(camp: CampState, rules = live): void {
  camp.flames.held -= rules.gia_dat_lai;
  camp.craft.quirks = [];
  camp.craft.swapped = false;
}

/** Số Lửa để việc này xong ngay. */
export const flamesToFinish = (job: Job, now: number, rules = live): number => Math.max(1, Math.ceil((job.endAt - now) / (rules.phut * 60_000)));

/** Số Lửa trả thay toàn bộ tài nguyên của bài học kế, null là không mua được. Trại to chở được nhiều hơn nên một Lửa cũng đáng hơn. */
export function flamesToStudy(camp: CampState, rules = live): number | null {
  const price = studyPrice(camp);
  if (!price || !rules.nghien_cuu) return null;
  const points = RESOURCES.reduce((n, r) => n + ((price.cost as Partial<Bag>)[r] ?? 0) * POINTS[r], 0);
  return Math.max(1, Math.ceil(points / (campRow(camp).trip * rules.nghien_cuu)));
}

export interface LeaderAid { kind: "heal" | "revive"; cost: number }
/** Lửa giúp được gì cho tướng này: hồi đầy máu, hoặc gọi lại sau khi tử trận. null là không có gì để làm. */
export function leaderAid(camp: CampState, general: General, now: number, pace: number, rules = live): LeaderAid | null {
  const own = camp.leaders.owned[general];
  if (own) {
    const missing = 100 - meterAt(own.hp, now, pace);
    return rules.mau_tuong && missing >= 1 ? { kind: "heal", cost: Math.ceil(missing / rules.mau_tuong) } : null;
  }
  const cost = rules.hoi_sinh[GENERAL[general].rarity as Rarity];
  return camp.leaders.fallen[general] && cost ? { kind: "revive", cost } : null;
}
/** Tướng được gọi lại bắt đầu từ cấp 1, như khi tuyển lại bằng mảnh. */
export function aidLeader(camp: CampState, general: General, now: number): void {
  const own = camp.leaders.owned[general];
  if (own) own.hp = { ...fullMeter(now), rate: own.hp.rate };
  else {
    delete camp.leaders.fallen[general];
    camp.leaders.owned[general] = freshLeader();
  }
}
