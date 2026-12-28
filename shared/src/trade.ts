import { GOODS, goodPoints, type Bag, type Good, type Goods } from "./balance.ts";
import type { CampState } from "./camp.ts";
import { campRow, quirk } from "./craft.ts";
import type { Faction } from "./constants.ts";

/** Mọi con số của giao thương. Tất cả là ước đoán từ bản thiết kế, chờ chơi thử để chỉnh. */
export const TRADE = {
  /** Bậc Trại cần có để đổi hàng. */
  marks: 4,
  /** Mỗi người đổi tối đa chừng này chuyến một ngày. */
  trips: 3,
  /** Phí chợ, trừ vào phần mỗi bên nhận. Người mang Dấu Bội Ước chịu gấp đôi. */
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

export const bagPoints = (bag: Goods): number => GOODS.reduce((n, good) => n + (bag[good] ?? 0) * goodPoints(good), 0);
export const addBags = <B extends Goods>(...bags: B[]): B =>
  Object.fromEntries(GOODS.map((good) => [good, bags.reduce((n, b) => n + (b[good] ?? 0), 0)]).filter(([, n]) => n)) as B;

/** Phí chợ của người nhận. Nét riêng Chợ nhỏ làm phí thấp hơn. */
export const tradeFee = (camp: CampState, marked: boolean): number => (quirk(camp, "cho_nho") || TRADE.fee) * (marked ? 2 : 1);
/** Phần về tới trại sau khi trừ phí chợ. */
export const afterFee = (bag: Goods, fee: number): Goods =>
  Object.fromEntries(Object.entries(bag).map(([good, n]) => [good, Math.floor(n * (1 - fee))]));

/** Giá trị tính vào mức đổi trong ngày của cả hai bên. */
export const tradeValue = ({ give, want }: { give: Goods; want: Goods }): number => Math.max(bagPoints(give), bagPoints(want));
export const tradeLimit = (camp: CampState): number => campRow(camp).trip * TRADE.trips;

/** Vì sao không đổi được theo giá này. null là được. */
export function tradeFault(give: Goods, want: Goods): string | null {
  if (GOODS.some((good) => give[good] && want[good])) return "Hai bên phải đổi hai thứ khác nhau.";
  const [low, high] = [bagPoints(give), bagPoints(want)].sort((a, b) => a - b) as [number, number];
  return high > low * (1 + TRADE.tolerance) ? `Giá trị hai bên chỉ được lệch nhau tối đa ${TRADE.tolerance * 100}%.` : null;
}

export interface Trader { id: string; name: string; tag: string | null; faction: Faction; marked: boolean }

export interface TradeView {
  id: string;
  from: Trader;
  /** Người đã ký hiệp định. null: tin đang rao, ai nhận cũng được. */
  to: Trader | null;
  give: Goods;
  want: Goods;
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
  /** Tin mình đang rao. */
  offers: TradeView[];
  pacts: TradeView[];
  /** Số điểm đã dùng trong mức đổi hôm nay. */
  used: number;
  markUntil: number | null;
}
