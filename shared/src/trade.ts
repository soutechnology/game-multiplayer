import { POINTS, RESOURCES, levelRow, type Bag } from "./balance.ts";
import { mainLevel, type CampState } from "./camp.ts";
import type { Faction } from "./constants.ts";

/** Mọi con số của giao thương. Tất cả là ước đoán từ bản thiết kế, chờ chơi thử để chỉnh. */
export const TRADE = {
  /** Cấp Lều Thủ Lĩnh cần có để đổi hàng. */
  level: 3,
  /** Mỗi người đổi tối đa chừng này chuyến một ngày. */
  trips: 3,
  /** Hao dọc đường. Người mang Dấu Bội Ước chịu gấp đôi. */
  fee: 0.05,
  /** Bên lời được lời tối đa chừng này, để không ai giả buôn bán mà cho không tài nguyên. */
  tolerance: 0.2,
  offerHours: 24, maxOffers: 5,
  /** Đổi từ hai ngày trở lên là hiệp định: mỗi ngày đổi một lần theo giá đã chốt, hai bên cùng đặt cọc. */
  maxDays: 7, depositTrips: 1,
  /** Tới giờ mà thiếu hàng thì có chừng này giờ để gom cho đủ. */
  graceHours: 6,
  noticeHours: 12, markDays: 7,
} as const;

export const bagPoints = (bag: Partial<Bag>): number => RESOURCES.reduce((n, r) => n + (bag[r] ?? 0) * POINTS[r], 0);
export const addBags = (...bags: Partial<Bag>[]): Partial<Bag> =>
  Object.fromEntries(RESOURCES.map((r) => [r, bags.reduce((n, b) => n + (b[r] ?? 0), 0)]).filter(([, n]) => n)) as Partial<Bag>;

/** Phần tới nơi sau khi trừ hao dọc đường. */
export const afterFee = (bag: Partial<Bag>, marked: boolean): Partial<Bag> =>
  Object.fromEntries(Object.entries(bag).map(([r, n]) => [r, Math.floor(n * (1 - TRADE.fee * (marked ? 2 : 1)))])) as Partial<Bag>;

/** Giá trị tính vào mức đổi trong ngày của cả hai bên. */
export const tradeValue = ({ give, want }: { give: Partial<Bag>; want: Partial<Bag> }): number => Math.max(bagPoints(give), bagPoints(want));
export const tradeLimit = (camp: CampState): number => levelRow(mainLevel(camp)).trip * TRADE.trips;

/** Vì sao không đổi được theo giá này. null là được. */
export function tradeFault(give: Partial<Bag>, want: Partial<Bag>): string | null {
  if (RESOURCES.some((r) => give[r] && want[r])) return "Hai bên phải đổi hai thứ khác nhau.";
  const [low, high] = [bagPoints(give), bagPoints(want)].sort((a, b) => a - b) as [number, number];
  return high > low * (1 + TRADE.tolerance) ? `Giá trị hai bên chỉ được lệch nhau tối đa ${TRADE.tolerance * 100}%.` : null;
}

export interface Trader { id: string; name: string; tag: string | null; faction: Faction; marked: boolean }

export interface TradeView {
  id: string;
  from: Trader;
  /** null: treo ở chợ, ai nhận cũng được. */
  to: Trader | null;
  give: Partial<Bag>;
  want: Partial<Bag>;
  days: number;
  /** Mỗi bên đặt cọc chừng này. Rỗng khi chỉ đổi một lần. */
  deposit: Partial<Bag>;
  signed: boolean;
  /** Đã đổi mấy lần. */
  sent: number;
  /** Lúc lời đề nghị hết hạn, hoặc lúc đổi lần kế. */
  nextAt: number;
  endsAt: number | null;
  /** Đang thiếu hàng: tới giờ này mà chưa đủ thì tính là bội ước. */
  lateUntil: number | null;
}

/** Chuyện buôn bán của riêng một người. */
export interface TradeState {
  /** Lời đề nghị của mình và lời gửi riêng cho mình. */
  offers: TradeView[];
  pacts: TradeView[];
  incoming: { id: string; from: string; bag: Partial<Bag>; arriveAt: number }[];
  /** Số điểm đã dùng trong mức đổi hôm nay. */
  used: number;
  markUntil: number | null;
}
