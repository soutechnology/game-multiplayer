import { RESOURCES, RESOURCE_NAME, type ActKind, type Bag, couponText, type CouponItems } from "@game/shared";

const whole = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });
export const num = (n: number) => whole.format(Math.floor(n));
const clock = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" });
export const when = (at: number) => clock.format(at);

export function giftText(bag: Partial<Bag>, minutes: number, items: CouponItems = {}): string {
  const parts = RESOURCES.filter((r) => bag[r]).map((r) => `${num(bag[r]!)} ${RESOURCE_NAME[r].toLowerCase()}`);
  if (minutes) parts.push(`${num(minutes)} phút rút ngắn`);
  if (Object.keys(items).length) parts.push(couponText(items));
  return parts.join(", ");
}

export const until = (at: number | null) => (at === null ? "không có hạn" : `tới ${when(at)}`);
export const ACT_NAME: Record<ActKind, string> = { khoa: "Khóa tài khoản", cam_chat: "Cấm chat", mo_khoa: "Mở khóa", cho_chat: "Cho chat lại", cap_ma: "Cấp mã khôi phục" };

/** "5 phút trước", quá một tuần thì ghi ngày. */
export function ago(at: number, now = Date.now()): string {
  const minutes = Math.floor((now - at) / 60_000);
  if (minutes < 1) return "vừa mới đây";
  if (minutes < 60) return `${minutes} phút trước`;
  if (minutes < 1_440) return `${Math.floor(minutes / 60)} giờ trước`;
  return minutes < 7 * 1_440 ? `${Math.floor(minutes / 1_440)} ngày trước` : day.format(at);
}
const day = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" });
const soon = new Intl.DateTimeFormat("vi-VN", { weekday: "long", day: "numeric", month: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh" });
/** "Thứ Tư 30/12, 6:00", giờ Việt Nam. */
export function onDay(at: number): string {
  const part = Object.fromEntries(soon.formatToParts(at).map((p) => [p.type, p.value]));
  return `${part.weekday} ${part.day}/${part.month}, ${Number(part.hour)}:${part.minute}`;
}
