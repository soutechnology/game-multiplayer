import { z } from "zod";
import { MATERIALS, MATERIAL_NAME, RESOURCES, RESOURCE_NAME, type Material, type Rarity, type Resource } from "./balance.ts";
import { pay, type CampState } from "./camp.ts";
import { MOVE_ORDER } from "./alliance.ts";
import { GEAR_KINDS, GRADES, gearName, type GearKey, type Grade } from "./gear.ts";

/** Mã quà tặng để quảng bá game: quản trị viên tick chọn vật phẩm, người chơi nhập mã để nhận, mỗi tài khoản một lần. */
export const COUPON = { minLength: 4, maxLength: 24, maxUses: 1_000_000, noteLength: 200 } as const;

/**
 * Mọi món quản trị viên tặng được, bằng quà cho một người hoặc bằng mã. Thêm món mới vào game thì thêm một dòng ở COUPON_CHOICES và cách cộng ở grantCoupon.
 */
export type CouponItem = Resource | "phut" | Material | GearKey | `chon:${Grade}` | `manh:${Rarity}` | "manh_trang_bi" | "lenh_doi" | "ngoc" | "lua" | "the_doi_ten";
export const COUPON_GROUPS = ["Tài nguyên", "Rút ngắn thời gian", "Đồ quý", "Vật liệu", "Trang bị tướng", "Mảnh tướng"] as const;
export interface CouponChoice { id: CouponItem; group: (typeof COUPON_GROUPS)[number]; name: string }
/** Quản trị viên nhập bao nhiêu tùy ý. Trần một nghìn tỷ chỉ để số không lớn tới mức máy tính cộng sai. */
export const ITEM_MAX = 1_000_000_000_000;

export const COUPON_CHOICES: readonly CouponChoice[] = [
  ...RESOURCES.map((id): CouponChoice => ({ id, group: "Tài nguyên", name: RESOURCE_NAME[id] })),
  { id: "phut", group: "Rút ngắn thời gian", name: "Phút rút ngắn" },
  { id: "ngoc", group: "Đồ quý", name: "Ngọc Triều" },
  { id: "lenh_doi", group: "Đồ quý", name: MOVE_ORDER.name },
  { id: "lua", group: "Đồ quý", name: "Lửa Thiêng" },
  { id: "the_doi_ten", group: "Đồ quý", name: "Thẻ đổi tên" },
  ...MATERIALS.map((id): CouponChoice => ({ id, group: "Vật liệu", name: MATERIAL_NAME[id] })),
  ...GEAR_KINDS.flatMap((kind) => GRADES.map((grade): CouponChoice => ({ id: `${kind}:${grade}`, group: "Trang bị tướng", name: gearName(kind, grade) }))),
  ...GRADES.map((grade): CouponChoice => ({ id: `chon:${grade}`, group: "Trang bị tướng", name: gearName(null, grade) })),
  { id: "manh_trang_bi", group: "Trang bị tướng", name: "Mảnh trang bị" },
  { id: "manh:su_thi", group: "Mảnh tướng", name: "Mảnh tướng sử thi" },
  { id: "manh:huyen_thoai", group: "Mảnh tướng", name: "Mảnh tướng huyền thoại" },
];
const CHOICE = new Map(COUPON_CHOICES.map((c) => [c.id, c]));

export type CouponItems = Partial<Record<CouponItem, number>>;

export const ItemsSchema = z.record(z.string(), z.number()).superRefine((items, ctx) => {
  for (const [id, n] of Object.entries(items)) {
    const choice = CHOICE.get(id as CouponItem);
    if (!choice) ctx.addIssue({ code: "custom", message: "Có vật phẩm không nằm trong danh sách." });
    else if (!Number.isInteger(n) || n < 1 || n > ITEM_MAX) ctx.addIssue({ code: "custom", message: `${choice.name}: nhập số nguyên từ 1 trở lên, nhiều nhất một nghìn tỷ.` });
  }
}).transform((items) => items as CouponItems);

/** Tách ra như sổ quà và thư báo lưu: tài nguyên, phút rút ngắn, và các món còn lại. */
export function splitItems(items: CouponItems): { bag: Partial<Record<Resource, number>>; minutes: number; rest: CouponItems } {
  const { phut = 0, ...others } = items;
  const isResource = (id: string) => (RESOURCES as readonly string[]).includes(id);
  return {
    bag: Object.fromEntries(Object.entries(others).filter(([id]) => isResource(id))),
    minutes: phut,
    rest: Object.fromEntries(Object.entries(others).filter(([id]) => !isResource(id))),
  };
}

/** Người chơi gõ thường hay hoa, thừa dấu cách đều được. */
export const readCode = (text: string): string => text.replace(/\s+/g, "").toUpperCase();
export const CODE_PATTERN = new RegExp(`^[A-Z0-9-]{${COUPON.minLength},${COUPON.maxLength}}$`);

export const CouponCreate = z.object({
  /** Bỏ trống thì máy chủ tự sinh. */
  code: z.string().max(60).transform(readCode).refine((c) => !c || CODE_PATTERN.test(c), `Mã dài ${COUPON.minLength} đến ${COUPON.maxLength} ký tự, chỉ gồm chữ không dấu, số và dấu gạch ngang.`),
  items: ItemsSchema.refine((items) => Object.keys(items).length > 0, "Hãy tick ít nhất một vật phẩm."),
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
  const { gear, shards } = camp.leaders;
  for (const [{ id }, n] of couponEntries(items)) {
    if (id === "phut") camp.speedupMinutes += n;
    else if (id === "lenh_doi") camp.moveOrders += n;
    else if (id === "ngoc") camp.gems += n;
    else if (id === "lua") camp.flames.held += n;
    else if (id === "the_doi_ten") camp.flames.renameCards += n;
    else if (id === "manh_trang_bi") gear.pieces += n;
    else if (id.startsWith("manh:")) shards[id.slice(5) as Rarity] += n;
    else if (id.startsWith("chon:")) gear.choice[id.slice(5) as Grade] = (gear.choice[id.slice(5) as Grade] ?? 0) + n;
    else if (id.includes(":")) gear.bag[id as GearKey] = (gear.bag[id as GearKey] ?? 0) + n;
    else pay(camp, { [id]: n }, 1);
  }
}
