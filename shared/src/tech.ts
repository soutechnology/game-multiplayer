import { levelRow, type Bag } from "./balance.ts";
import type { CampState } from "./camp.ts";

/** Phần thêm mà một nghiên cứu hay kỹ năng mang lại. 0,1 là thêm 10%. */
export type Perk = "yield" | "gather" | "build" | "train" | "attack" | "march" | "heal";

/** Kỹ năng của cả trại, học ở Hang Bí Truyền. Mỗi lúc học một thứ, học rồi giữ luôn. */
export const TECHS = ["hai_gom", "gui_dan", "buoc_leu", "tap_tran", "mai_vu_khi", "dau_chan", "la_thuoc"] as const;
export type Tech = (typeof TECHS)[number];
export const TECH: Record<Tech, { name: string; perk: Perk; step: number; use: string }> = {
  hai_gom: { name: "Dao đá hái gặt", perk: "yield", step: 0.03, use: "Bãi trong trại làm ra nhiều hơn" },
  gui_dan: { name: "Gùi đan chắc", perk: "gather", step: 0.02, use: "Đi thu thập mang về nhiều hơn mỗi giờ" },
  buoc_leu: { name: "Buộc dây dựng lều", perk: "build", step: 0.02, use: "Dựng và nâng cấp nhà nhanh hơn" },
  tap_tran: { name: "Tập trận", perk: "train", step: 0.02, use: "Luyện lính nhanh hơn" },
  mai_vu_khi: { name: "Mài vũ khí", perk: "attack", step: 0.01, use: "Quân đánh mạnh hơn" },
  dau_chan: { name: "Đọc dấu chân", perk: "march", step: 0.015, use: "Quân đi nhanh hơn" },
  la_thuoc: { name: "Biết lá thuốc", perk: "heal", step: 0.02, use: "Chữa thương rẻ và nhanh hơn" },
};
export const TECH_MAX = 10;
/** Bậc Trại để học được một cấp: cấp 1 cần bậc 6, cũng là lúc dựng được Hang Bí Truyền, cấp 10 cần bậc 24. */
export const techMarks = (level: number): number => 4 + 2 * level;
/** Giá và giờ học bằng chừng này phần của cỡ trại cùng bậc. */
export const TECH_SHARE = 0.4;
/** Giá gốc của một cấp, chưa tính Hang Bí Truyền và tay nghề làm nhanh. */
export function techBase(level: number): { cost: Partial<Bag>; seconds: number } {
  const row = levelRow(techMarks(level));
  return {
    cost: { luong: Math.round(row.food * TECH_SHARE), go: Math.round(row.food * TECH_SHARE), da: Math.round(row.stone * TECH_SHARE) },
    seconds: Math.round(row.seconds * TECH_SHARE),
  };
}

/** Kỹ năng liên minh: mỗi người tự luyện bằng công, chỉ có tác dụng khi còn ở trong một liên minh. */
export const OATHS = ["dong_long", "chung_suc", "tiep_buoc", "chung_tay", "che_cho"] as const;
export type Oath = (typeof OATHS)[number];
export const OATH: Record<Oath, { name: string; perks: readonly Perk[]; step: number; use: string }> = {
  dong_long: { name: "Đồng lòng ra trận", perks: ["attack"], step: 0.01, use: "Quân đánh mạnh hơn" },
  chung_suc: { name: "Chung sức gùi về", perks: ["gather"], step: 0.02, use: "Đi thu thập mang về nhiều hơn mỗi giờ" },
  tiep_buoc: { name: "Tiếp bước nhau", perks: ["march"], step: 0.015, use: "Quân đi nhanh hơn" },
  chung_tay: { name: "Chung tay", perks: ["build", "train"], step: 0.01, use: "Dựng nhà và luyện lính nhanh hơn" },
  che_cho: { name: "Che chở", perks: ["heal"], step: 0.02, use: "Chữa thương rẻ và nhanh hơn" },
};
export const OATH_MAX = 10;
/** dayLimit: công nhận được nhiều nhất trong một ngày. trip: công khi góp kho đúng một chuyến đầy của mình. help: công cho mỗi việc giúp đồng minh. */
export const MERIT = { dayLimit: 200, trip: 20, help: 2, perLevel: 50 } as const;
export const oathPrice = (level: number): number => MERIT.perLevel * level;
/** Liên minh càng lớn thì thành viên luyện được càng cao: cấp 1 cho tới cấp 2, cấp 5 trở lên cho tới cấp 10. */
export const oathCap = (allianceLevel: number): number => Math.min(OATH_MAX, 2 * allianceLevel);

/** cap: cấp cao nhất đang có tác dụng, 0 là không ở liên minh nào. Rời liên minh thì công và cấp đã luyện vẫn còn. */
export interface OathState { merit: number; skills: Partial<Record<Oath, number>>; cap: number; day: number; today: number }
const noOath = (): OathState => ({ merit: 0, skills: {}, cap: 0, day: 0, today: 0 });
export const oathOf = (camp: CampState): OathState => (camp.oath ??= noOath());

export type Learned = Partial<Pick<CampState, "tech" | "oath">>;
export function perk(camp: Learned, kind: Perk): number {
  let sum = 0;
  for (const id of TECHS) if (TECH[id].perk === kind) sum += (camp.tech?.[id] ?? 0) * TECH[id].step;
  const { oath } = camp;
  if (oath) for (const id of OATHS) if (OATH[id].perks.includes(kind)) sum += Math.min(oath.skills[id] ?? 0, oath.cap) * OATH[id].step;
  return sum;
}

/** Cộng công, không quá trần mỗi ngày. Trả về số công thật sự nhận. */
export function earnMerit(camp: CampState, amount: number, day: number): number {
  const oath = oathOf(camp);
  if (oath.day !== day) [oath.day, oath.today] = [day, 0];
  const got = Math.max(0, Math.min(Math.floor(amount), MERIT.dayLimit - oath.today));
  oath.today += got;
  oath.merit += got;
  return got;
}

export function oathBlocked(camp: CampState, id: Oath): string | null {
  const { skills = {}, cap = 0, merit = 0 } = camp.oath ?? {};
  const next = (skills[id] ?? 0) + 1;
  if (!cap) return "Phải ở trong một liên minh mới luyện được.";
  if (next > OATH_MAX) return "Kỹ năng này đã cao nhất.";
  if (next > cap) return "Liên minh cần lên cấp thì mới luyện cao hơn được.";
  return merit < oathPrice(next) ? "Chưa đủ công. Góp kho hoặc giúp đồng minh để có thêm." : null;
}
export function trainOath(camp: CampState, id: Oath): void {
  const oath = oathOf(camp);
  const next = (oath.skills[id] ?? 0) + 1;
  oath.merit -= oathPrice(next);
  oath.skills[id] = next;
}

