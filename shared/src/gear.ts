import { GENERAL, type General } from "./balance.ts";
import type { CampState } from "./camp.ts";
import { tuning } from "./tuning.ts";

/** Trang bị của tướng, chỉ rớt từ trùm. Món cùng loại cùng bậc giống hệt nhau, nên kho chỉ cần đếm số món. */
export const GEAR_KINDS = ["vu_khi", "giap", "bua"] as const;
export type GearKind = (typeof GEAR_KINDS)[number];
export const GRADES = ["thuong", "tot", "quy"] as const;
export type Grade = (typeof GRADES)[number];

/** icon: biểu tượng của ô còn trống. Hình từng món nằm ở assets/trang_bi/<loại>_<bậc>.webp. */
export const GEAR: Record<GearKind, { name: string; effect: string; icon: string }> = {
  vu_khi: { name: "Vũ khí", effect: "Cả đạo đánh mạnh hơn", icon: "tan_cong" },
  giap: { name: "Giáp", effect: "Cả đạo chịu đòn nhẹ hơn", icon: "phong_thu" },
  bua: { name: "Bùa", effect: "Tướng mất máu ít hơn", icon: "diem_trieu" },
};
export const GRADE_NAME: Record<Grade, string> = { thuong: "Thường", tot: "Tốt", quy: "Quý" };
export const gearName = (kind: GearKind | null, grade: Grade): string => `${kind ? GEAR[kind].name : "Món tự chọn"} ${GRADE_NAME[grade]}`;

/** luck: nhận chừng này món liền mà chưa có Quý thì món kế tiếp chắc chắn Quý. pieces: tách một món được mấy mảnh. price: đổi một món tự chọn loại tốn mấy mảnh. */
export const GEAR_RULE = { luck: 4, pieces: { thuong: 1, tot: 3, quy: 9 }, price: { tot: 6, quy: 12 } } as const;
export type TradeGrade = keyof typeof GEAR_RULE.price;
export const TRADE_GRADES = ["tot", "quy"] as const satisfies readonly TradeGrade[];
/** Phần món Tốt và món Quý, còn lại là món Thường. */
export interface GearOdds { tot: number; quy: number }

export type GearKey = `${GearKind}:${Grade}`;
export type Worn = Partial<Record<GearKind, Grade>>;
export interface GearState {
  bag: Partial<Record<GearKey, number>>;
  worn: Partial<Record<General, Worn>>;
  /** Món được tự chọn loại mà chưa chọn. */
  choice: Partial<Record<Grade, number>>;
  pieces: number;
  /** Số món đã rớt liền nhau mà chưa có món Quý. */
  dry: number;
}
export const noGear = (): GearState => ({ bag: {}, worn: {}, choice: {}, pieces: 0, dry: 0 });

/** Thêm hoặc bớt, hết thì bỏ hẳn ô đó. */
function put<K extends string>(store: Partial<Record<K, number>>, key: K, by: number): void {
  const left = (store[key] ?? 0) + by;
  if (left > 0) store[key] = left;
  else delete store[key];
}

// ------------------------------------------------------------------ Rớt

/** roll: số ngẫu nhiên từ 0 tới dưới 1, càng nhỏ càng may. */
export const gradeOf = (roll: number, dry: number, { tot, quy }: GearOdds): Grade => (dry >= GEAR_RULE.luck || roll < quy ? "quy" : roll < quy + tot ? "tot" : "thuong");
/** Cho một món vào kho. kind là null thì người chơi tự chọn loại sau. */
export function dropGear({ leaders: { gear } }: CampState, kind: GearKind | null, roll: number, odds: GearOdds): Grade {
  const grade = gradeOf(roll, gear.dry, odds);
  gear.dry = grade === "quy" ? 0 : gear.dry + 1;
  if (kind) put(gear.bag, `${kind}:${grade}`, 1);
  else put(gear.choice, grade, 1);
  return grade;
}

// ------------------------------------------------------------------ Kho. Mỗi hàm trả về câu báo lỗi, hoặc null khi đã làm xong.

export function pickGear({ leaders: { gear } }: CampState, grade: Grade, kind: GearKind): string | null {
  if (!gear.choice[grade]) return "Bạn không có món tự chọn nào ở bậc này.";
  put(gear.choice, grade, -1);
  put(gear.bag, `${kind}:${grade}`, 1);
  return null;
}
/** Tướng ở ngoài trại hoặc đang bị bắt thì chưa đổi đồ được. busy: những tướng đang ở ngoài. */
export function gearLocked(camp: CampState, general: General, busy: readonly General[], now: number): string | null {
  const own = camp.leaders.owned[general];
  const { name } = GENERAL[general];
  if (!own) return "Bạn chưa có tướng này.";
  if (busy.includes(general)) return `${name} đang ở ngoài. Về trại mới đổi trang bị được.`;
  return own.heldUntil > now ? `${name} đang bị bắt.` : null;
}
/** grade là null thì tháo ra. Món đang đeo về lại kho. */
export function wearGear(camp: CampState, general: General, kind: GearKind, grade: Grade | null, busy: readonly General[], now: number): string | null {
  const { gear } = camp.leaders;
  const locked = gearLocked(camp, general, busy, now);
  if (locked) return locked;
  if (grade && !gear.bag[`${kind}:${grade}`]) return "Trong kho không có món này.";
  const { [kind]: old, ...rest } = gear.worn[general] ?? {};
  if (grade) put(gear.bag, `${kind}:${grade}`, -1);
  if (old) put(gear.bag, `${kind}:${old}`, 1);
  const worn: Worn = { ...rest, ...(grade && { [kind]: grade }) };
  if (Object.keys(worn).length) gear.worn[general] = worn;
  else delete gear.worn[general];
  return null;
}
/** Tướng không còn thì đồ về kho. */
export function returnGear({ leaders: { gear } }: CampState, general: General): void {
  for (const [kind, grade] of Object.entries(gear.worn[general] ?? {}) as [GearKind, Grade][]) put(gear.bag, `${kind}:${grade}`, 1);
  delete gear.worn[general];
}
export function breakGear({ leaders: { gear } }: CampState, kind: GearKind, grade: Grade): string | null {
  if (!gear.bag[`${kind}:${grade}`]) return "Trong kho không có món này.";
  put(gear.bag, `${kind}:${grade}`, -1);
  gear.pieces += GEAR_RULE.pieces[grade];
  return null;
}
export function tradeGear({ leaders: { gear } }: CampState, kind: GearKind, grade: TradeGrade): string | null {
  if (gear.pieces < GEAR_RULE.price[grade]) return "Chưa đủ mảnh trang bị.";
  gear.pieces -= GEAR_RULE.price[grade];
  put(gear.bag, `${kind}:${grade}`, 1);
  return null;
}

/** Phần cộng của món đang đeo: 0,03 là 3%. */
export const gearShare = (worn: Worn | undefined, kind: GearKind, t = tuning()): number => {
  const grade = worn?.[kind];
  return grade ? t.gear[kind][grade] : 0;
};
