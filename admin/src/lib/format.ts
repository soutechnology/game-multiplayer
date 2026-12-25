import { RESOURCES, RESOURCE_NAME, type Bag } from "@game/shared";

const whole = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });
export const num = (n: number) => whole.format(Math.floor(n));
const clock = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" });
export const when = (at: number) => clock.format(at);

export function giftText(bag: Partial<Bag>, minutes: number): string {
  const parts = RESOURCES.filter((r) => bag[r]).map((r) => `${num(bag[r]!)} ${RESOURCE_NAME[r].toLowerCase()}`);
  if (minutes) parts.push(`${num(minutes)} phút rút ngắn`);
  return parts.join(", ");
}
