import { z } from "zod";
import { MATERIALS, MATERIAL_NAME, RESOURCES, RESOURCE_NAME, type Material, type Rarity, type Resource } from "./balance.ts";
import { pay, type CampState } from "./camp.ts";
import { MOVE_ORDER } from "./alliance.ts";
import { GEAR_KINDS, GRADES, gearName, type GearKey } from "./gear.ts";

/** Mã quà tặng để quảng bá game: quản trị viên tick chọn vật phẩm, người chơi nhập mã để nhận, mỗi tài khoản một lần. */
export const COUPON = { minLength: 4, maxLength: 24, maxUses: 1_000_000, noteLength: 200 } as const;

/** Không có Lửa Thiêng (không còn phát) và Ngọc Triều (có trần tuần). */
export type CouponItem = Resource | "phut" | "lenh_doi" | Material | GearKey | `manh:${Rarity}`;
export const COUPON_GROUPS = ["Tài nguyên", "Rút ngắn thời gian", "Vật liệu", "Trang bị tướng", "Mảnh tướng", "Đồ đặc biệt"] as const;
export interface CouponChoice { id: CouponItem; group: (typeof COUPON_GROUPS)[number]; name: string; /** Nhiều nhất trong một mã. */ max: number }

export const COUPON_CHOICES: readonly CouponChoice[] = [
  ...RESOURCES.map((id): CouponChoice => ({ id, group: "Tài nguyên", name: RESOURCE_NAME[id], max: 100_000 })),
  { id: "phut", group: "Rút ngắn thời gian", name: "Phút rút ngắn", max: 10_000 },
  ...MATERIALS.map((id): CouponChoice => ({ id, group: "Vật liệu", name: MATERIAL_NAME[id], max: 1_000 })),
  ...GEAR_KINDS.flatMap((kind) => GRADES.map((grade): CouponChoice => ({ id: `${kind}:${grade}`, group: "Trang bị tướng", name: gearName(kind, grade), max: 5 }))),
  { id: "manh:su_thi", group: "Mảnh tướng", name: "Mảnh tướng sử thi", max: 100 },
  { id: "manh:huyen_thoai", group: "Mảnh tướng", name: "Mảnh tướng huyền thoại", max: 100 },
  { id: "lenh_doi", group: "Đồ đặc biệt", name: MOVE_ORDER.name, max: 20 },
];
const CHOICE = new Map(COUPON_CHOICES.map((c) => [c.id, c]));

export type CouponItems = Partial<Record<CouponItem, number>>;

/** Người chơi gõ thường hay hoa, thừa dấu cách đều được. */
export const readCode = (text: string): string => text.replace(/\s+/g, "").toUpperCase();
export const CODE_PATTERN = new RegExp(`^[A-Z0-9-]{${COUPON.minLength},${COUPON.maxLength}}$`);

export const CouponCreate = z.object({
  /** Bỏ trống thì máy chủ tự sinh. */
  code: z.string().max(60).transform(readCode).refine((c) => !c || CODE_PATTERN.test(c), `Mã dài ${COUPON.minLength} đến ${COUPON.maxLength} ký tự, chỉ gồm chữ không dấu, số và dấu gạch ngang.`),
  items: z.record(z.string(), z.number()).superRefine((items, ctx) => {
    const entries = Object.entries(items);
    if (!entries.length) ctx.addIssue({ code: "custom", message: "Hãy tick ít nhất một vật phẩm." });
    for (const [id, n] of entries) {
      const choice = CHOICE.get(id as CouponItem);
      if (!choice) ctx.addIssue({ code: "custom", message: "Có vật phẩm không nằm trong danh sách." });
      else if (!Number.isInteger(n) || n < 1 || n > choice.max) ctx.addIssue({ code: "custom", message: `${choice.name}: nhập số nguyên từ 1 đến ${choice.max.toLocaleString("vi-VN")}.` });
    }
  }).transform((items) => items as CouponItems),
  maxUses: z.number().int().min(1, "Số lượt ít nhất là 1.").max(COUPON.maxUses, "Số lượt nhiều nhất là 1.000.000."),
  /** Hết hạn lúc này, mili giây. */
  expiresAt: z.number().int().refine((at) => at > Date.now(), "Hạn dùng phải ở sau lúc này."),
  note: z.string().trim().max(COUPON.noteLength, "Lời nhắn dài tối đa 200 ký tự."),
});
export type CouponCreate = z.infer<typeof CouponCreate>;
export const CouponSwitch = z.object({ active: z.boolean() });

export interface CouponLine {
  code: string; items: CouponItems; note: string; maxUses: number; used: number; expiresAt: number; active: boolean; admin: string; createdAt: number;
}

/** Món đã bị bỏ khỏi game thì bỏ qua, để mã cũ không làm hỏng máy chủ. */
export const couponEntries = (items: CouponItems): [CouponChoice, number][] =>
  COUPON_CHOICES.flatMap((c) => (items[c.id] ? [[c, items[c.id]!] as [CouponChoice, number]] : []));
export const couponText = (items: CouponItems): string => couponEntries(items).map(([c, n]) => `${n.toLocaleString("vi-VN")} ${c.name.toLowerCase()}`).join(", ");

export function grantCoupon(camp: CampState, items: CouponItems): void {
  for (const [{ id }, n] of couponEntries(items)) {
    if (id === "phut") camp.speedupMinutes += n;
    else if (id === "lenh_doi") camp.moveOrders += n;
    else if (id.startsWith("manh:")) camp.leaders.shards[id.slice(5) as Rarity] += n;
    else if (id.includes(":")) camp.leaders.gear.bag[id as GearKey] = (camp.leaders.gear.bag[id as GearKey] ?? 0) + n;
    else pay(camp, { [id]: n }, 1);
  }
}
