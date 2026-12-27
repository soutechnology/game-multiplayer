import { z } from "zod";
import { GENERAL, RESOURCES, POINTS, gameDay, type Bag, type General, type Rarity } from "./balance.ts";
import { studyPrice, type CampState, type Job } from "./camp.ts";
import { campRow } from "./craft.ts";
import { fullMeter, meterAt } from "./field.ts";
import { freshLeader } from "./leaders.ts";

/**
 * Lửa Thiêng: vật phẩm chỉ nhận được khi xem hết một quảng cáo, chỉ dùng để đỡ thời gian chờ.
 * Không tặng, không mua, không chuyển cho người khác, và không cộng sức đánh. Số ở đây là mặc định, quản trị viên chỉnh được.
 */
export const FLAME_NAME = "Lửa Thiêng";

const int = (min: number, max: number, what: string) => {
  const rule = `${what} phải là số nguyên từ ${min} đến ${max}.`;
  return z.number(rule).int(rule).min(min, rule).max(max, rule);
};
/**
 * bat: cho xem quảng cáo để nhận. Tắt thì không ai nhận thêm, ai đang có vẫn dùng được.
 * moi_lan: số Lửa mỗi lượt xem. toi_da_ngay: số lượt mỗi ngày. cach_phut: hai lượt cách nhau ít nhất. kho: giữ nhiều nhất.
 * phut: một Lửa rút được bao nhiêu phút chờ. nghien_cuu: một Lửa trả được giá bằng bao nhiêu chuyến hàng khi học bậc lính, 0 là không cho.
 * mau_tuong: một Lửa hồi bao nhiêu máu tướng, 0 là không cho. hoi_sinh: số Lửa gọi lại tướng tử trận theo độ hiếm, 0 là không cho.
 */
export const FlameRules = z.object({
  bat: z.boolean(),
  moi_lan: int(1, 20, "Số Lửa mỗi lượt"), toi_da_ngay: int(0, 30, "Số lượt mỗi ngày"), cach_phut: int(0, 240, "Phút giữa hai lượt"), kho: int(1, 1_000, "Sức chứa"),
  phut: int(1, 60, "Số phút mỗi Lửa"), nghien_cuu: int(0, 10, "Số chuyến mỗi Lửa"), mau_tuong: int(0, 100, "Máu mỗi Lửa"),
  hoi_sinh: z.object({ su_thi: int(0, 1_000, "Giá gọi tướng sử thi"), huyen_thoai: int(0, 1_000, "Giá gọi tướng huyền thoại") }),
});
export type FlameRules = z.infer<typeof FlameRules>;
export const DEFAULT_FLAME_RULES: FlameRules = {
  bat: false, moi_lan: 3, toi_da_ngay: 6, cach_phut: 5, kho: 90, phut: 10, nghien_cuu: 1, mau_tuong: 10, hoi_sinh: { su_thi: 30, huyen_thoai: 60 },
};

let live = DEFAULT_FLAME_RULES;
/** Luật đang dùng. Máy chủ giữ bản gốc, client nhận bản sao khi vào game và mỗi khi đổi. */
export const flameRules = (): FlameRules => live;
export function applyFlameRules(next: FlameRules): void { live = next; }

/** held: đang có. day, views: số lượt đã xem trong ngày game đó. last: lúc nhận lượt gần nhất. */
export interface Flames { held: number; day: number; views: number; last: number }
export const noFlames = (): Flames => ({ held: 0, day: 0, views: 0, last: 0 });

export const viewsToday = ({ flames }: CampState, now: number, pace: number): number => (flames.day === gameDay(now, pace) ? flames.views : 0);

/** Vì sao chưa xem thêm quảng cáo được, null là được. */
export function viewBlocked(camp: CampState, now: number, pace: number, rules = live): string | null {
  if (!rules.bat) return "Máy chủ đang tắt nhận thưởng qua quảng cáo.";
  if (viewsToday(camp, now, pace) >= rules.toi_da_ngay) return "Hôm nay bạn đã xem đủ số lượt.";
  if (camp.flames.held + rules.moi_lan > rules.kho) return `Kho chỉ giữ được ${rules.kho} ${FLAME_NAME}. Dùng bớt rồi xem tiếp.`;
  const wait = camp.flames.last + rules.cach_phut * 60_000 - now;
  return wait > 0 ? `Còn ${Math.ceil(wait / 60_000)} phút nữa mới xem tiếp được.` : null;
}
/** Cộng thưởng một lượt đã được mạng quảng cáo xác nhận. Trả về false khi quá giới hạn, lúc đó trại không đổi gì. */
export function grantView(camp: CampState, now: number, pace: number, rules = live): boolean {
  if (viewBlocked(camp, now, pace, rules)) return false;
  camp.flames = { held: camp.flames.held + rules.moi_lan, day: gameDay(now, pace), views: viewsToday(camp, now, pace) + 1, last: now };
  return true;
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
