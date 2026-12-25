import { POINTS, RESOURCES, SITES, type Bag, type Resource } from "./balance.ts";
import type { CampState } from "./camp.ts";
import { campRow, quirk } from "./craft.ts";
import type { Faction } from "./constants.ts";
import type { Point } from "./geometry.ts";

/** Mọi con số của giao thương. Tất cả là ước đoán từ bản thiết kế, chờ chơi thử để chỉnh. */
export const TRADE = {
  /** Bậc Trại cần có để đổi hàng. */
  marks: 4,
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
  /** Đạo quân đứng chờ ở vùng giữa, cách đường đi không quá reach ô, thì chặn được và lấy tối đa share số hàng. */
  robReach: 4, robShare: 0.5,
  /** Đường vòng đi ngoài vùng giữa, cách ranh giới chừng này ô. */
  detourGap: 15,
} as const;

/** thang: đi thẳng, có thể qua vùng giữa. vong: đi vòng theo vùng rìa, lâu hơn mà yên. */
export const ROUTES = ["thang", "vong"] as const;
export type Route = (typeof ROUTES)[number];

/** Khoảng cách từ p tới đoạn thẳng nối a với b. */
export function gapTo([px, py]: Point, [ax, ay]: Point, [bx, by]: Point): number {
  const [dx, dy] = [bx - ax, by - ay];
  const k = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / Math.max(1e-9, dx * dx + dy * dy)));
  return Math.hypot(ax + dx * k - px, ay + dy * k - py);
}

export function convoyPath(from: { x: number; y: number }, to: { x: number; y: number }, route: Route): Point[] {
  const [a, b]: [Point, Point] = [[from.x + 0.5, from.y + 0.5], [to.x + 0.5, to.y + 0.5]];
  if (route === "thang" || gapTo([0, 0], a, b) >= SITES.homeRadius) return [a, b];
  const edge = SITES.homeRadius + TRADE.detourGap;
  const [ra, rb] = [a, b].map(([x, y]) => Math.max(edge, Math.hypot(x, y))) as [number, number];
  const start = Math.atan2(a[1], a[0]);
  let turn = Math.atan2(b[1], b[0]) - start;
  if (Math.abs(turn) > Math.PI) turn -= Math.sign(turn) * 2 * Math.PI;
  const steps = Math.max(1, Math.ceil(Math.abs(turn) / (Math.PI / 18)));
  const arc = Array.from({ length: steps + 1 }, (_, i): Point => {
    const [angle, radius] = [start + (turn * i) / steps, ra + ((rb - ra) * i) / steps];
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
  return [a, ...arc, b];
}

/** Phần bị cướp: tối đa share số hàng của thứ đáng giá nhất trong đoàn. */
export function robbable(bag: Partial<Bag>, share: number = TRADE.robShare): { resource: Resource; amount: number } {
  const resource = RESOURCES.reduce((best, r) => ((bag[r] ?? 0) * POINTS[r] > (bag[best] ?? 0) * POINTS[best] ? r : best));
  return { resource, amount: Math.floor((bag[resource] ?? 0) * share) };
}

export const bagPoints = (bag: Partial<Bag>): number => RESOURCES.reduce((n, r) => n + (bag[r] ?? 0) * POINTS[r], 0);
export const addBags = (...bags: Partial<Bag>[]): Partial<Bag> =>
  Object.fromEntries(RESOURCES.map((r) => [r, bags.reduce((n, b) => n + (b[r] ?? 0), 0)]).filter(([, n]) => n)) as Partial<Bag>;

/** Phần hao dọc đường của người nhận. Nét riêng Chợ nhỏ làm hao ít hơn. */
export const tradeFee = (camp: CampState, marked: boolean): number => (quirk(camp, "cho_nho") || TRADE.fee) * (marked ? 2 : 1);
/** Phần tới nơi sau khi trừ hao dọc đường. */
export const afterFee = (bag: Partial<Bag>, fee: number): Partial<Bag> =>
  Object.fromEntries(Object.entries(bag).map(([r, n]) => [r, Math.floor(n * (1 - fee))])) as Partial<Bag>;

/** Giá trị tính vào mức đổi trong ngày của cả hai bên. */
export const tradeValue = ({ give, want }: { give: Partial<Bag>; want: Partial<Bag> }): number => Math.max(bagPoints(give), bagPoints(want));
export const tradeLimit = (camp: CampState): number => campRow(camp).trip * TRADE.trips;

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
  route: Route;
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
