/**
 * Mọi con số cân bằng của mùa 1 nằm ở tệp này. Riêng chỉ số quân, thú và thời gian trận chỉnh được trên trang quản trị,
 * số ở đây là mặc định (xem tuning.ts). Tất cả là ước đoán từ bản thiết kế, sửa ở đây rồi khởi động lại máy chủ.
 * Nguồn: thiet-ke-cay-cuoc/balance.json và thiet-ke-chien-tranh/chien-tranh.json trong tệp dự án.
 */
import { Tile, type Faction } from "./constants.ts";

export const RESOURCES = ["luong", "go", "da", "quang"] as const;
export type Resource = (typeof RESOURCES)[number];
export type Bag = Record<Resource, number>;
export const RESOURCE_NAME: Record<Resource, string> = { luong: "Thức ăn", go: "Gỗ", da: "Đá", quang: "Đá lửa" };
/** Một đơn vị tài nguyên bằng bao nhiêu điểm. Phần thưởng và sản lượng đều tính bằng điểm. */
export const POINTS: Bag = { luong: 1, go: 1, da: 1.5, quang: 2 };

/** Vật liệu theo loại đất, để luyện quân đặc biệt. Cất ở kho riêng, không ai cướp được khi còn trong trại. */
export const MATERIALS = ["nhua_cay", "da_phien", "go_noi", "sung_thu", "cat_min", "bun_den", "san_ho_nhon", "xuong_ca"] as const;
export type Material = (typeof MATERIALS)[number];
export const MATERIAL_NAME: Record<Material, string> = {
  nhua_cay: "Nhựa cây", da_phien: "Đá phiến", go_noi: "Gỗ nổi", sung_thu: "Sừng thú",
  cat_min: "Cát mịn", bun_den: "Bùn đen", san_ho_nhon: "San hô nhọn", xuong_ca: "Xương cá lớn",
};
/** Mọi thứ khai thác, chở và đổi được: bốn tài nguyên và tám vật liệu. */
export type Good = Resource | Material;
export const GOODS = [...RESOURCES, ...MATERIALS] as const;
export type Goods = Partial<Record<Good, number>>;
export const GOOD_NAME: Record<Good, string> = { ...RESOURCE_NAME, ...MATERIAL_NAME };
export const isMaterial = (good: Good): good is Material => good in MATERIAL_NAME;
/** Giá trị một món khi đổi hàng và khi bị cướp dọc đường. */
export const MATERIAL_POINTS = 400;
export const goodPoints = (good: Good): number => (isMaterial(good) ? MATERIAL_POINTS : POINTS[good]);

// ------------------------------------------------------------------ Nhà

/** Từng cỡ trại từ 1 đến 25, tính theo Bậc Trại (xem craft.ts): [thức ăn và gỗ, đá, số giây, số đạo quân, sức chứa mỗi đạo, điểm mỗi chuyến, sản lượng mỗi giờ]. */
const MAIN_ROWS: readonly (readonly [number, number, number, number, number, number, number])[] = [
  [0, 0, 0, 1, 300, 3000, 150],
  [280, 0, 10, 1, 400, 3600, 180],
  [560, 0, 20, 1, 500, 4200, 210],
  [1100, 0, 60, 2, 650, 5000, 250],
  [2000, 980, 120, 2, 800, 5900, 290],
  [3400, 1700, 300, 2, 1000, 7000, 340],
  [5600, 2800, 600, 2, 1200, 8300, 400],
  [9100, 4600, 1200, 2, 1450, 9800, 480],
  [22000, 11000, 2100, 3, 1700, 12000, 560],
  [33000, 16000, 3600, 3, 2000, 14000, 670],
  [48000, 24000, 5400, 3, 2300, 16000, 790],
  [66000, 33000, 7200, 3, 2650, 19000, 930],
  [140000, 68000, 10800, 3, 3000, 23000, 1100],
  [180000, 96000, 14400, 4, 3400, 27000, 1300],
  [310000, 160000, 18000, 4, 3800, 32000, 1500],
  [400000, 200000, 21600, 4, 4300, 38000, 1800],
  [600000, 300000, 25200, 4, 4800, 45000, 2100],
  [770000, 390000, 28800, 4, 5300, 54000, 2500],
  [1100000, 560000, 36000, 4, 5900, 64000, 3000],
  [1400000, 720000, 43200, 5, 6500, 75000, 3500],
  [2000000, 980000, 50400, 5, 7200, 89000, 4100],
  [2500000, 1300000, 57600, 5, 7900, 110000, 4800],
  [3700000, 1900000, 64800, 5, 8600, 130000, 5700],
  [4600000, 2200000, 75600, 5, 9300, 150000, 6800],
  [5800000, 2900000, 86400, 5, 10000, 180000, 8000],
];
export const MAX_LEVEL = MAIN_ROWS.length;

export function levelRow(level: number) {
  const [food, stone, seconds, armies, capacity, trip, output] = MAIN_ROWS[Math.max(1, Math.min(MAX_LEVEL, level)) - 1]!;
  return { food, stone, seconds, armies, capacity, trip, output };
}

export const BUILDINGS = [
  "nha_chinh", "tuong", "ruong", "xuong_go", "mo_da", "mo_quang", "trai_bo", "trai_cung", "trai_ky",
  "benh_xa", "kho", "hoc_vien", "nha_lien_minh", "dai_tuong", "vach_to",
] as const;
export type Building = (typeof BUILDINGS)[number];

/**
 * craft: nghề liên quan, nghề lên cấp thì nâng cấp được nhà. marks: Bậc Trại để dựng được, bỏ trống là dựng được ngay từ đầu. Nhiệm vụ dựng nhà phải đứng sau nhiệm vụ lên tới bậc đó (có kiểm thử).
 * single: chỉ có một cỡ. cost: hệ số nhân giá và thời gian nâng cấp nhà. size: số ô chiếm mỗi chiều trong trại. at: chỗ gợi ý khi dựng.
 */
export const BUILDING: Record<Building, { name: string; craft?: "hai_luom" | "san_danh" | "che_tac" | "do_duong" | "quay_quan"; marks?: number; single?: true; cost: number; size: number; at: readonly [number, number]; use: string }> = {
  nha_chinh: { name: "Lều Thủ Lĩnh", single: true, cost: 1, size: 4, at: [8, 7], use: "Nơi nâng Bậc Trại. Bậc càng cao thì trại càng to: thêm đạo quân, thêm lính mỗi đạo và thêm chỗ ở." },
  tuong: { name: "Hàng Rào Trại", craft: "san_danh", marks: 3, cost: 0.4, size: 4, at: [8, 16], use: "Giữ trại khi bị vây. Rào càng lớn thì địch phá càng lâu." },
  ruong: { name: "Bãi Hái Lượm", craft: "hai_luom", cost: 0.1, size: 3, at: [1, 1], use: "Cho thức ăn đều đặn, cả khi bạn thoát game." },
  xuong_go: { name: "Bãi Đốn Gỗ", craft: "hai_luom", cost: 0.1, size: 3, at: [6, 1], use: "Cho gỗ đều đặn, cả khi bạn thoát game." },
  mo_da: { name: "Bãi Đá", craft: "hai_luom", marks: 4, cost: 0.1, size: 3, at: [11, 1], use: "Cho đá đều đặn. Từ Bậc Trại 7 thì cần đá." },
  mo_quang: { name: "Hố Đá Lửa", craft: "hai_luom", marks: 18, cost: 0.1, size: 3, at: [16, 1], use: "Cho đá lửa, dùng luyện lính bậc 3 trở lên." },
  trai_bo: { name: "Bãi Tập Giáo", craft: "san_danh", cost: 0.25, size: 3, at: [1, 16], use: "Luyện lính bộ. Bãi càng lớn, mỗi mẻ càng nhiều lính." },
  trai_cung: { name: "Bãi Tập Ném", craft: "san_danh", marks: 6, cost: 0.25, size: 3, at: [16, 16], use: "Luyện lính bắn và ném." },
  trai_ky: { name: "Bãi Thuần Thú", craft: "san_danh", marks: 10, cost: 0.25, size: 3, at: [16, 11], use: "Luyện lính cưỡi thú." },
  benh_xa: { name: "Lều Lá Thuốc", craft: "quay_quan", marks: 2, cost: 0.2, size: 3, at: [1, 11], use: "Chỗ nằm cho lính bị thương sau trận." },
  kho: { name: "Hố Trữ", craft: "hai_luom", marks: 5, cost: 0.15, size: 3, at: [1, 6], use: "Phần của cải không ai cướp được khi có đánh nhau giữa người chơi." },
  hoc_vien: { name: "Hang Bí Truyền", craft: "che_tac", marks: 6, cost: 0.5, size: 3, at: [16, 6], use: "Học bậc lính và nghiên cứu kỹ năng tăng sức mạnh. Hang càng lớn thì học càng nhanh." },
  nha_lien_minh: { name: "Lửa Hội", craft: "quay_quan", marks: 4, single: true, cost: 0.15, size: 3, at: [5, 14], use: "Nơi gặp gỡ đồng minh. Bấm nút Liên minh ở cuối màn hình để lập hoặc vào liên minh." },
  dai_tuong: { name: "Đá Khắc Tên", craft: "do_duong", marks: 8, single: true, cost: 0.15, size: 3, at: [12, 15], use: "Nơi chiêu mộ tướng và rèn kỹ năng cho họ." },
  vach_to: { name: "Vách Tổ", craft: "san_danh", marks: 24, cost: 0.25, size: 3, at: [12, 10], use: "Vách đá cho thú bay làm tổ. Luyện quân bay ở đây." },
};
/** Dựng một nhà mới tốn như nhau cho mọi nhà. */
export const NEW_BUILDING = { cost: { luong: 50, go: 150 } as Partial<Bag>, seconds: 10 } as const;
/** Xây hoặc học còn dưới chừng này phút thì chạm là xong, không tốn gì. Không áp dụng cho nhà mới dựng, để thấy cảnh dựng. */
export const FREE_FINISH_MINUTES = 5;
export const PRODUCER: Partial<Record<Building, Resource>> = { ruong: "luong", xuong_go: "go", mo_da: "da", mo_quang: "quang" };
export const BUILDERS = 2;
/** Cạnh khu đất trong trại, tính bằng ô: trại cỡ 1 là 20, mỗi cỡ thêm 1. */
export const plotSize = (scale: number) => 19 + scale;

// ------------------------------------------------------------------ Lính

export const BRANCHES = ["vach_da", "sao_vot", "loi_bun", "bay_ho", "cung_bup", "lao_day", "quang_lua", "cuoi_gio", "cuoi_mai", "keo_luy"] as const;
export type Branch = (typeof BRANCHES)[number];
export const REGIONALS = ["leo_tan", "lan_da", "tha_luoi", "lua_bay", "vui_cat", "thoi_ong", "vo_oc", "goi_trieu"] as const;
/** Quân chỉ học được ở một loại đất, đánh theo vai của một binh chủng chung. */
export type Regional = (typeof REGIONALS)[number];
/** Ba vai trên nước, gọi tên theo chiếc cơ bản của mỗi vai: nhanh, ném, nặng. */
export const SHIP_ROLES = ["thuyen_khoet", "be_lao", "be_huc"] as const;
export type ShipRole = (typeof SHIP_ROLES)[number];
export const SHIP_ROLE_NAME: Record<ShipRole, string> = { thuyen_khoet: "Nhanh", be_lao: "Ném", be_huc: "Nặng" };
export const SHIPS = [...SHIP_ROLES, "thuyen_da", "be_cung", "be_doi", "thuyen_say", "be_lua", "be_moc", "tho_lan", "be_da", "thuyen_mai"] as const;
export type Ship = (typeof SHIPS)[number];
/** Ba vai trên trời, gọi tên theo loại cơ bản của mỗi vai: săn, thả, đỡ. */
export const FLYER_ROLES = ["cuoi_en", "quap_da", "cuoi_ken"] as const;
export type FlyerRole = (typeof FLYER_ROLES)[number];
export const FLYER_ROLE_NAME: Record<FlyerRole, string> = { cuoi_en: "Săn", quap_da: "Thả", cuoi_ken: "Đỡ" };
export const FLYERS = [...FLYER_ROLES, "cuoi_cat", "rai_cat", "bo_nong", "cuoi_doi", "tha_chong", "canh_da", "cuoi_cu", "rai_ong", "dieu_lon"] as const;
export type Flyer = (typeof FLYERS)[number];
/** Vai trong bảng khắc chế. */
export type Role = Branch | ShipRole | FlyerRole;
/** Quân chủng: bộ binh, thủy binh, không binh. Mỗi đạo chỉ mang một quân chủng. */
export type Force = "bo" | "thuy" | "khong";
export const TROOPS = [...BRANCHES, ...REGIONALS, ...SHIPS, ...FLYERS] as const;
export type Troop = (typeof TROOPS)[number];
export const isShip = (troop: Troop): troop is Ship => (SHIPS as readonly Troop[]).includes(troop);
export const isShipRole = (role: Role): role is ShipRole => (SHIP_ROLES as readonly Role[]).includes(role);
export const isFlyer = (troop: Troop): troop is Flyer => (FLYERS as readonly Troop[]).includes(troop);
export const isFlyerRole = (role: Role): role is FlyerRole => (FLYER_ROLES as readonly Role[]).includes(role);
export const forceOfRole = (role: Role): Force => (isShipRole(role) ? "thuy" : isFlyerRole(role) ? "khong" : "bo");
/** Tên vai của thuyền và quân bay, null với quân bộ vì quân bộ gọi thẳng tên binh chủng. */
export const roleName = (role: Role): string | null => (isShipRole(role) ? SHIP_ROLE_NAME[role] : isFlyerRole(role) ? FLYER_ROLE_NAME[role] : null);
export const isRegional = (troop: Troop): troop is Regional => (REGIONALS as readonly Troop[]).includes(troop);

export type Barracks = "trai_bo" | "trai_cung" | "trai_ky" | "vach_to";
export const BARRACKS: readonly Barracks[] = ["trai_bo", "trai_cung", "trai_ky", "vach_to"];
/** Nơi luyện quân: bốn trại, và Bến Thuyền nằm ngoài bản đồ. */
export const YARDS = [...BARRACKS, "ben"] as const;
export type Yard = Barracks | "ben";
export const GROUNDS = ["rung", "doi_nui", "ven_nuoc", "dong_co", "cat", "dam_bun", "san_ho", "ron"] as const;
export type Ground = (typeof GROUNDS)[number];

/**
 * Chỉ số của một người lính hay một con thú ở bậc 1.
 * attack: tấn công mỗi đòn; rate: số đòn mỗi nhịp; armor: giáp; pierce: xuyên giáp, trừ thẳng vào giáp của đối thủ; hp: máu.
 */
export interface CombatStats { attack: number; rate: number; armor: number; pierce: number; hp: number }

interface BranchInfo extends CombatStats {
  name: string; at: Yard; speed: number;
  beats: readonly Role[]; strong: readonly Ground[]; weak: readonly Ground[];
  /** Hợp hay kỵ mùa Xuân. */
  spring: -1 | 0 | 1;
}
const COMMON: Record<Branch, BranchInfo> = {
  vach_da: { name: "Vách Da", at: "trai_bo", attack: 19, rate: 0.9, armor: 10, pierce: 4, hp: 430, speed: 0.9, beats: ["cung_bup", "cuoi_gio", "sao_vot"], strong: ["doi_nui", "ron"], weak: ["dam_bun", "cat"], spring: 0 },
  sao_vot: { name: "Sào Vót", at: "trai_bo", attack: 20, rate: 1.1, armor: 7, pierce: 4, hp: 380, speed: 1, beats: ["cuoi_gio", "cuoi_mai", "loi_bun"], strong: ["dong_co", "san_ho"], weak: ["rung", "doi_nui"], spring: 0 },
  loi_bun: { name: "Lội Bùn", at: "trai_bo", attack: 21, rate: 1.2, armor: 6, pierce: 5, hp: 330, speed: 1, beats: ["quang_lua", "bay_ho", "keo_luy"], strong: ["dam_bun", "ven_nuoc"], weak: ["cat", "doi_nui"], spring: 1 },
  bay_ho: { name: "Bẫy Hố", at: "trai_bo", attack: 35, rate: 0.8, armor: 5, pierce: 5, hp: 300, speed: 0.9, beats: ["quang_lua", "cuoi_gio", "lao_day"], strong: ["cat", "dong_co"], weak: ["ven_nuoc", "ron"], spring: 0 },
  cung_bup: { name: "Cung Búp", at: "trai_cung", attack: 25, rate: 1.5, armor: 2, pierce: 4, hp: 230, speed: 1.05, beats: ["sao_vot", "loi_bun", "bay_ho"], strong: ["rung", "san_ho"], weak: ["dong_co", "ron"], spring: 1 },
  lao_day: { name: "Lao Dây", at: "trai_cung", attack: 36, rate: 0.8, armor: 1, pierce: 6, hp: 290, speed: 0.95, beats: ["vach_da", "cuoi_mai", "keo_luy"], strong: ["ven_nuoc", "ron"], weak: ["rung", "cat"], spring: 0 },
  quang_lua: { name: "Quăng Lửa", at: "trai_cung", attack: 59, rate: 0.5, armor: 0, pierce: 8, hp: 280, speed: 0.7, beats: ["vach_da", "sao_vot", "lao_day"], strong: ["doi_nui", "cat"], weak: ["dam_bun", "ven_nuoc"], spring: -1 },
  cuoi_gio: { name: "Cưỡi Gió", at: "trai_ky", attack: 22, rate: 1.4, armor: 5, pierce: 5, hp: 270, speed: 1.4, beats: ["quang_lua", "lao_day", "keo_luy"], strong: ["dong_co", "cat"], weak: ["dam_bun", "san_ho"], spring: -1 },
  cuoi_mai: { name: "Cưỡi Mai", at: "trai_ky", attack: 32, rate: 0.8, armor: 6, pierce: 4, hp: 320, speed: 1.15, beats: ["cung_bup", "vach_da", "loi_bun"], strong: ["dam_bun", "san_ho"], weak: ["dong_co", "doi_nui"], spring: 1 },
  keo_luy: { name: "Kéo Lũy", at: "trai_ky", attack: 26, rate: 0.7, armor: 8, pierce: 3, hp: 430, speed: 0.85, beats: ["cung_bup", "bay_ho", "cuoi_mai"], strong: ["rung", "ven_nuoc"], weak: ["san_ho", "ron"], spring: 0 },
};

/**
 * land: loại đất học được quân này và đánh mạnh hơn. trait: tài riêng, luật nằm ở battle.ts và phía máy chủ.
 * faction: lính riêng của phe này, chỉ người trong phe luyện được, trại ở đâu cũng luyện được. hp: máu bậc 1, bỏ trống thì như binh chủng cùng vai.
 * Máu và tài của lính riêng cân theo mô phỏng mọi đội hình năm phe đánh lẫn nhau, xem docs/binh-chung-chien-tranh.md.
 */
export const REGIONAL: Record<Regional, { name: string; role: Branch; land: Ground; who: string; trait: string; spring?: 0; faction?: Faction; hp?: number }> = {
  leo_tan: { name: "Leo Tán", role: "cung_bup", land: "rung", who: "Thợ săn sống trên cây, bắn từ tán lá", faction: "lam_uoc", hp: 215, trait: "Nhịp đầu bắn mạnh hơn 20%. Đứng yên trong rừng thì phe khác không thấy, trừ khi cử trinh sát tới, nếu Leo Tán chiếm ít nhất nửa đạo." },
  lan_da: { name: "Lăn Đá", role: "quang_lua", land: "doi_nui", who: "Người đẩy đá tròn từ sườn dốc", faction: "thach_tran", hp: 275, trait: "Đánh loại quân đông nhất của địch mạnh hơn 15%. Mùa Xuân ẩm ướt không làm yếu.", spring: 0 },
  tha_luoi: { name: "Thả Lưới", role: "lao_day", land: "ven_nuoc", who: "Người quăng lưới đánh cá có buộc đá", faction: "hai_dang", hp: 280, trait: "Lưới trùm làm địch đánh yếu đi 10% trong 2 nhịp đầu. Địch thua trận rút về chậm hơn 20%." },
  lua_bay: { name: "Lùa Bầy", role: "cuoi_gio", land: "dong_co", who: "Người cưỡi thú, lùa cả bầy lao lên trước", faction: "ky_nguyen", hp: 290, trait: "Nhịp đầu đánh mạnh hơn 20%." },
  vui_cat: { name: "Vùi Cát", role: "bay_ho", land: "cat", who: "Người nằm vùi dưới cát chờ địch", faction: "sa_lu", hp: 290, trait: "Nhịp đầu chịu đòn nhẹ hơn 20%. Báo động của địch chỉ đếm được một nửa số quân này." },
  thoi_ong: { name: "Thổi Ống", role: "loi_bun", land: "dam_bun", who: "Người thổi kim tẩm nhựa cây", trait: "Địch đánh với đạo này đi chậm 10% trong 1 giờ." },
  vo_oc: { name: "Vỏ Ốc", role: "vach_da", land: "san_ho", who: "Người mang giáp ghép từ vỏ ốc lớn", trait: "Nhịp đầu chịu đòn nhẹ hơn 10%." },
  goi_trieu: { name: "Gọi Triều", role: "keo_luy", land: "ron", who: "Người thổi tù và ốc giữ tinh thần quân", trait: "Đạo mình còn 45% quân mới vỡ trận, thay vì 50%." },
};
/** Lính riêng của từng phe. */
export const SIGNATURE = Object.fromEntries(REGIONALS.flatMap((r) => (REGIONAL[r].faction ? [[REGIONAL[r].faction, r]] : []))) as Record<Faction, Regional>;
/** Quân vùng đánh trên đất của mình mạnh hơn, ở đất khác yếu đi chừng này. own: lính riêng của phe trên đất của mình, ở đất khác thì không bị trừ. */
export const LAND_EDGE = { home: 0.05, away: 0.05, own: 0.1 } as const;
export const TRAIT = {
   /** Tài riêng của cả đạo chỉ có tác dụng khi loại quân đó chiếm ít nhất chừng này phần đạo. */
  minShare: 0.1, firstBeat: 0.1, breakAt: 0.45, volley: 0.2, crush: 0.15, net: 0.1, netBeats: 2, charge: 0.2, burrow: 0.2, slowReturn: 0.2, dart: 0.1, dartHours: 1, hideShare: 0.5, buried: 0.5,
} as const;

/** Vật liệu riêng của một loại quân: vật liệu của loại đất này, hoặc thứ vớt được ngoài biển. null là chỉ tốn tài nguyên thường. */
export type Source = Ground | "bien";
/**
 * Thuyền chỉ đánh với thuyền. Mười hai loại chia vào ba vai: nhanh khắc ném, ném khắc nặng, nặng khắc nhanh.
 * carry: mỗi thủy thủ chở thêm được mấy lính bộ. marks: Bậc Trại để đóng được. use: tài riêng, luật nằm ở battle.ts, squad.ts và phía máy chủ.
 * Máu cân theo mô phỏng mọi đội hình ba loại đánh lẫn nhau, xem docs/binh-chung-chien-tranh.md.
 */
export const SHIP: Record<Ship, BranchInfo & { role: ShipRole; carry: number; marks: number; needs: Source | null; who: string; use: string }> = {
  thuyen_khoet: { name: "Thuyền Khoét", role: "thuyen_khoet", at: "ben", attack: 23, rate: 1.4, armor: 4, pierce: 5, hp: 280, speed: 1.75, beats: ["be_lao"], strong: [], weak: [], spring: 0, carry: 1, marks: 14, needs: null, who: "Thân cây khoét rỗng", use: "Nhìn xa hơn 50% và đánh cá được nhiều hơn 25%." },
  be_lao: { name: "Bè Lao", role: "be_lao", at: "ben", attack: 36, rate: 0.8, armor: 4, pierce: 6, hp: 320, speed: 1.5, beats: ["be_huc"], strong: [], weak: [], spring: 0, carry: 1, marks: 14, needs: null, who: "Bè có giàn ném lao", use: "Ném lao được vào quân đứng sát bờ, sức bằng một nửa." },
  be_huc: { name: "Bè Húc", role: "be_huc", at: "ben", attack: 30, rate: 0.8, armor: 8, pierce: 4, hp: 350, speed: 1.3, beats: ["thuyen_khoet"], strong: [], weak: [], spring: 0, carry: 4, marks: 14, needs: null, who: "Bè nặng, mũi gắn sừng", use: "Giáp dày, mũi sừng húc thuyền nhanh." },
  thuyen_da: { name: "Thuyền Da", role: "thuyen_khoet", at: "ben", attack: 20, rate: 1.6, armor: 2, pierce: 4, hp: 290, speed: 1.9, beats: ["be_lao"], strong: [], weak: [], spring: 0, carry: 1, marks: 18, needs: "dong_co", who: "Khung sừng căng da thú", use: "Đi nhanh nhất trên nước. Thua trận thì rút về nhanh hơn 30%." },
  be_cung: { name: "Bè Cung", role: "be_lao", at: "ben", attack: 24, rate: 1.4, armor: 2, pierce: 4, hp: 285, speed: 1.55, beats: ["be_huc"], strong: [], weak: [], spring: 0, carry: 1, marks: 18, needs: "cat", who: "Bè chở tay cung", use: "Bắn dày, đánh quân bay mạnh thêm 15%." },
  be_doi: { name: "Bè Đôi", role: "be_huc", at: "ben", attack: 20, rate: 0.9, armor: 7, pierce: 3, hp: 500, speed: 1.4, beats: ["thuyen_khoet"], strong: [], weak: [], spring: 0, carry: 6, marks: 18, needs: "ven_nuoc", who: "Hai thân ghép sàn rộng", use: "Máu dày nhất trong các thuyền, nhưng đánh yếu." },
  thuyen_say: { name: "Thuyền Sậy", role: "thuyen_khoet", at: "ben", attack: 27, rate: 1.1, armor: 3, pierce: 5, hp: 305, speed: 1.6, beats: ["be_lao"], strong: [], weak: [], spring: 0, carry: 1, marks: 24, needs: "dam_bun", who: "Bó sậy trát bùn, thấp sát mặt nước", use: "Đậu sát bờ thì phe khác không thấy, trừ khi cử trinh sát tới. Thuyền Sậy phải chiếm ít nhất nửa đoàn." },
  be_lua: { name: "Bè Lửa", role: "be_lao", at: "ben", attack: 58, rate: 0.5, armor: 2, pierce: 8, hp: 315, speed: 1.35, beats: ["be_huc"], strong: [], weak: [], spring: 0, carry: 1, marks: 24, needs: "rung", who: "Bè ném bầu nhựa cháy", use: "Loại thuyền đông nhất của địch chịu đòn nặng thêm 10%." },
  be_moc: { name: "Bè Móc", role: "be_huc", at: "ben", attack: 28, rate: 1, armor: 6, pierce: 5, hp: 315, speed: 1.35, beats: ["thuyen_khoet"], strong: [], weak: [], spring: 0, carry: 4, marks: 24, needs: "bien", who: "Bè có móc xương và dây kéo", use: "Trong 2 nhịp đầu, địch dù vỡ trận cũng không rút được." },
  tho_lan: { name: "Thợ Lặn", role: "thuyen_khoet", at: "ben", attack: 34, rate: 0.9, armor: 1, pierce: 8, hp: 290, speed: 1.4, beats: ["be_lao"], strong: [], weak: [], spring: 0, carry: 0, marks: 30, needs: "san_ho", who: "Người lặn cầm đục san hô", use: "Nhịp đầu đục thủng đáy, bỏ qua giáp của địch." },
  be_da: { name: "Bè Đá", role: "be_lao", at: "ben", attack: 68, rate: 0.4, armor: 5, pierce: 9, hp: 330, speed: 1.2, beats: ["be_huc"], strong: [], weak: [], spring: 0, carry: 1, marks: 30, needs: "doi_nui", who: "Bè nặng có cần quăng đá", use: "Ném được vào quân đứng cách tới 6 ô, sức bằng một nửa." },
  thuyen_mai: { name: "Thuyền Mai", role: "be_huc", at: "ben", attack: 24, rate: 0.9, armor: 11, pierce: 3, hp: 370, speed: 1.25, beats: ["thuyen_khoet"], strong: [], weak: [], spring: 0, carry: 4, marks: 30, needs: "bien", who: "Thuyền úp mai cua", use: "Nhịp đầu chịu đòn nhẹ hơn 10%." },
};
export const NAVY = {
  /** Bậc Trại để đóng được chiếc thuyền đầu tiên. */
  marks: 14,
  /** Lên thuyền, đổ bộ và ném lao vào bờ đều phải trong tầm này, tính bằng ô. Bè Đá ném xa hơn. */
  reach: 4, farReach: 6,
  shorePower: 0.5, vision: 0.5, fishing: 0.25,
  /** Thua trận thì quân bộ trên thuyền gục theo tỷ lệ bằng chừng này lần tỷ lệ thuyền mất. */
  cargoLoss: 0.5,
  /** Thuyền Da rút nhanh hơn. Bè Lửa đánh đau hơn vào loại đông nhất. Bè Móc giữ địch chừng này nhịp. Thuyền Sậy ẩn khi cách bờ không quá chừng này ô. */
  quickReturn: 0.3, blaze: 0.1, hookBeats: 2, hideShore: 3,
} as const;

/**
 * Đánh qua mép nước: một bên là thuyền, một bên là quân bộ.
 * Chỉ thuyền vai Ném và quân bắn ném (shooters) đánh đủ sức, còn lại chỉ đánh được weak phần sức vì không với tới nhau.
 * surprise: thuyền đánh vào bờ mạnh thêm ở nhịp đầu. height: quân bờ bắn xuống thuyền mạnh thêm suốt trận.
 * shield: Vách Da đỡ được chừng này phần đòn từ thuyền. beats: cặp khắc chế chỉ có ở mép nước, cộng thêm như khắc chế thường.
 */
export const SHORE = {
  weak: 0.15, surprise: 0.25, height: 0.2, shield: 0.3,
  shooters: ["cung_bup", "lao_day", "quang_lua"],
  beats: { cung_bup: ["thuyen_khoet"], lao_day: ["be_lao"], quang_lua: ["be_huc"], be_lao: ["cuoi_gio", "cuoi_mai", "keo_luy"] } as Partial<Record<Role, readonly Role[]>>,
} as const;
/** Quân bộ loại này bắn hoặc ném được xuống thuyền. */
export const isShooter = (role: Role): boolean => (SHORE.shooters as readonly Role[]).includes(role);

/**
 * Quân bay chia vào ba vai: săn khắc thả, thả khắc đỡ, đỡ khắc săn. Bay qua cả đất, nước và núi.
 * carry, marks, needs, use: như ở SHIP. Máu cân cùng một lần mô phỏng với thuyền.
 */
export const FLYER: Record<Flyer, BranchInfo & { role: FlyerRole; carry: number; marks: number; needs: Source | null; who: string; use: string }> = {
  cuoi_en: { name: "Cưỡi Én", role: "cuoi_en", at: "vach_to", attack: 19, rate: 1.6, armor: 1, pierce: 4, hp: 225, speed: 2.8, beats: ["quap_da", "quang_lua", "cuoi_gio", "thuyen_khoet"], strong: [], weak: [], spring: 0, carry: 0, marks: 24, needs: null, who: "Người nhẹ cưỡi én lớn", use: "Bay nhanh nhất và nhìn xa hơn 50%." },
  quap_da: { name: "Quắp Đá", role: "quap_da", at: "vach_to", attack: 60, rate: 0.5, armor: 3, pierce: 8, hp: 230, speed: 1.9, beats: ["cuoi_ken", "vach_da", "sao_vot", "bay_ho", "keo_luy", "be_huc"], strong: [], weak: [], spring: 0, carry: 0, marks: 24, needs: null, who: "Chim to quắp đá tảng", use: "Đánh quân đang đứng ở rào trại mạnh hơn 10%." },
  cuoi_ken: { name: "Cưỡi Kền", role: "cuoi_ken", at: "vach_to", attack: 24, rate: 1.1, armor: 6, pierce: 4, hp: 250, speed: 1.9, beats: ["cuoi_en"], strong: [], weak: [], spring: 0, carry: 0, marks: 24, needs: null, who: "Người cưỡi kền kền", use: "10% quân gục hồi lại ngay sau trận." },
  cuoi_cat: { name: "Cưỡi Cắt", role: "cuoi_en", at: "vach_to", attack: 24, rate: 1.4, armor: 2, pierce: 5, hp: 200, speed: 2.6, beats: ["quap_da", "quang_lua", "cuoi_gio", "thuyen_khoet"], strong: [], weak: [], spring: 0, carry: 0, marks: 30, needs: "dong_co", who: "Tay lao cưỡi chim cắt", use: "Nhịp đầu bổ nhào, đánh mạnh hơn 10%." },
  rai_cat: { name: "Rải Cát", role: "quap_da", at: "vach_to", attack: 52, rate: 0.6, armor: 1, pierce: 7, hp: 220, speed: 2, beats: ["cuoi_ken", "vach_da", "sao_vot", "bay_ho", "keo_luy", "be_huc"], strong: [], weak: [], spring: 0, carry: 0, marks: 30, needs: "cat", who: "Người trút cát nóng", use: "Nhịp đầu địch lóa mắt, đánh yếu đi 10%." },
  bo_nong: { name: "Bồ Nông", role: "cuoi_ken", at: "vach_to", attack: 20, rate: 0.9, armor: 6, pierce: 3, hp: 375, speed: 1.7, beats: ["cuoi_en"], strong: [], weak: [], spring: 0, carry: 2, marks: 30, needs: "ven_nuoc", who: "Chim to mang giỏ gỗ nổi", use: "Mỗi con chở được 2 lính bộ bay qua núi và nước. Chỉ thả quân xuống được ở vùng giữa." },
  cuoi_doi: { name: "Cưỡi Dơi", role: "cuoi_en", at: "vach_to", attack: 26, rate: 1.2, armor: 3, pierce: 4, hp: 215, speed: 2.3, beats: ["quap_da", "quang_lua", "cuoi_gio", "thuyen_khoet"], strong: [], weak: [], spring: 0, carry: 0, marks: 36, needs: "doi_nui", who: "Người cưỡi dơi hang", use: "Thấy được quân đang ẩn trong vòng 15 ô." },
  tha_chong: { name: "Thả Chông", role: "quap_da", at: "vach_to", attack: 34, rate: 0.8, armor: 3, pierce: 5, hp: 255, speed: 2, beats: ["cuoi_ken", "vach_da", "sao_vot", "bay_ho", "keo_luy", "be_huc"], strong: [], weak: [], spring: 0, carry: 0, marks: 36, needs: "san_ho", who: "Người rải chông san hô", use: "Địch đánh với đội này đi chậm 10% trong 1 giờ." },
  canh_da: { name: "Cánh Da", role: "cuoi_ken", at: "vach_to", attack: 28, rate: 0.9, armor: 8, pierce: 4, hp: 250, speed: 1.8, beats: ["cuoi_en"], strong: [], weak: [], spring: 0, carry: 0, marks: 36, needs: "bien", who: "Thú cánh da mang giáp xương", use: "Giáp dày nhất trong quân bay. Nhịp đầu chịu đòn nhẹ hơn 10%." },
  cuoi_cu: { name: "Cưỡi Cú", role: "cuoi_en", at: "vach_to", attack: 30, rate: 1, armor: 2, pierce: 6, hp: 220, speed: 2.3, beats: ["quap_da", "quang_lua", "cuoi_gio", "thuyen_khoet"], strong: [], weak: [], spring: 0, carry: 0, marks: 42, needs: "dam_bun", who: "Người bôi bùn đen cưỡi cú", use: "Báo động của địch chỉ đếm được một nửa số quân của đội." },
  rai_ong: { name: "Rải Ong", role: "quap_da", at: "vach_to", attack: 28, rate: 1.1, armor: 1, pierce: 9, hp: 225, speed: 2.1, beats: ["cuoi_ken", "vach_da", "sao_vot", "bay_ho", "keo_luy", "be_huc"], strong: [], weak: [], spring: 0, carry: 0, marks: 42, needs: "rung", who: "Người thả tổ ong dán nhựa", use: "Đòn xuyên giáp mạnh nhất trong quân bay." },
  dieu_lon: { name: "Diều Lớn", role: "cuoi_ken", at: "vach_to", attack: 22, rate: 1, armor: 5, pierce: 4, hp: 305, speed: 1.6, beats: ["cuoi_en"], strong: [], weak: [], spring: 0, carry: 0, marks: 42, needs: "rung", who: "Người treo dưới diều khung gỗ", use: "Đội mình còn 45% quân mới vỡ trận, thay vì 50%." },
};
export const AIR = {
  /** Bậc Trại để luyện được loại đầu tiên, cũng là bậc dựng được Vách Tổ. */
  marks: 24,
  /** Chỉ bay được tới chỗ cách trại hoặc doanh trại của mình không quá chừng này ô. */
  range: 150,
  /** Quân đánh gần đánh quân bay chỉ được chừng này phần sức. */
  melee: 0.5,
  /** Bè Cung bắn quân bay mạnh thêm. */
  bows: 0.15,
  vision: 0.5, walls: 0.1, heal: 0.1, blind: 0.1, breakAt: 0.45, seen: 0.5, spot: 15,
  /** Thả quân từ trên trời phải cách trại người khác ít nhất chừng này ô. */
  dropGap: 5,
} as const;
/** Ba quân chủng đánh cùng nhau: có đội bay của mình hoặc đồng minh đậu gần thì mạnh thêm, có thuyền ném đậu gần cũng vậy. */
export const JOINT = { air: { within: 10, power: 0.05 }, ships: { within: 4, power: 0.05 } } as const;

/** Mọi loại quân. role: vai trong bảng khắc chế, quân vùng mượn vai của quân chung. */
export type TroopInfo = BranchInfo & { role: Role };
const infoOf = (troop: Troop): TroopInfo => {
  if (isShip(troop)) return SHIP[troop];
  if (isFlyer(troop)) return FLYER[troop];
  if (!isRegional(troop)) return { ...COMMON[troop], role: troop };
  const { name, role, spring, hp } = REGIONAL[troop];
  return { ...COMMON[role], name, role, ...(spring !== undefined && { spring }), ...(hp !== undefined && { hp }) };
};
export const BRANCH = Object.fromEntries(TROOPS.map((t) => [t, infoOf(t)])) as Record<Troop, TroopInfo>;
/**
 * Sức chở khi đi thu thập và khuân đồ cướp được, tính theo vai. Vai không ghi ở đây là 1. Đạo mang đầy một chuyến khi tổng sức chở bằng sức chứa của đạo,
 * nên không loại nào chở ít hơn trước, và một đạo không bao giờ mang quá một chuyến: loại chở khỏe chỉ cần ít người hơn.
 */
const LOAD: Partial<Record<Role, number>> = { keo_luy: 1.5, cuoi_mai: 1.4, bay_ho: 1.3, vach_da: 1.2, sao_vot: 1.1, loi_bun: 1.1, be_huc: 1.5, be_lao: 1.2 };
export const loadOf = (troop: Troop): number => LOAD[BRANCH[troop].role] ?? 1;
/** Bậc Trại để mở binh chủng thứ nhất, hai, ba, tư của mỗi bãi tập. */
export const BRANCH_UNLOCK = [0, 6, 14, 22] as const;

export const TIERS = [1, 2, 3, 4, 5] as const;
export type Tier = (typeof TIERS)[number];
/** Chi phí luyện một lính theo bậc. stat: hệ số nhân tấn công, giáp, xuyên giáp và máu, không nhân tốc độ đánh; power: điểm lực chiến mỗi lính, bám theo stat để lực chiến đúng với sức đánh thật. food cũng là số gỗ. marks: Bậc Trại để học bậc này; craft: Săn đánh hoặc Chế tác phải tới cấp này; row: giá học lấy theo dòng này của bảng trại, nhân study và studyTime. */
export const TIER: Record<Tier, { food: number; flint: number; seconds: number; power: number; stat: number; marks: number; craft: number; row: number; study: number; studyTime: number; name: string }> = {
  1: { food: 50, flint: 0, seconds: 2, power: 1, stat: 1, marks: 0, craft: 0, row: 1, study: 0, studyTime: 0, name: "" },
  2: { food: 68, flint: 0, seconds: 3, power: 1.4, stat: 1.4, marks: 10, craft: 0, row: 6, study: 1, studyTime: 1, name: "Ghè đá" },
  3: { food: 88, flint: 8, seconds: 4, power: 1.9, stat: 1.9, marks: 22, craft: 0, row: 12, study: 1.5, studyTime: 1, name: "Gắn cán" },
  4: { food: 112, flint: 16, seconds: 5, power: 2.5, stat: 2.5, marks: 36, craft: 7, row: 17, study: 2, studyTime: 1.25, name: "Keo nhựa cây" },
  5: { food: 140, flint: 30, seconds: 6, power: 3.2, stat: 3.2, marks: 51, craft: 10, row: 22, study: 2.5, studyTime: 1.5, name: "Mài đá" },
};
/** Bầy thú giữ hệ số bậc riêng, để chỉnh lính bậc cao đáng tiền hơn không làm bầy thú mạnh theo. */
export const BEAST_TIER: Record<Tier, number> = { 1: 1, 2: 1.3, 3: 1.6, 4: 1.95, 5: 2.3 };
export const TRAINING = { batch: 0.25, queue: 2 } as const;
/**
 * Học lên quân vùng từ lính chung cùng vai. material: số vật liệu cho mỗi lính, cả khi luyện mới lẫn khi học lên.
 * campPerDay: vật liệu của vùng trại đang ở có thêm mỗi ngày. perTrip: phần nhặt kèm một chuyến lấy tài nguyên. perMine: một chuyến ở mỏ vật liệu.
 */
export const REGIONAL_TRAINING = { marks: 14, campDays: 3, learn: 0.3, refund: 0.5, material: 0.1, campPerDay: 20, perTrip: 10, perMine: 30 } as const;
export const HEALING = { cost: 0.1, time: 0.1 } as const;

// ------------------------------------------------------------------ Dân số và lương thực

export const PEOPLE = {
  housing: 5, growthPerDay: 0.04, workPerDay: 3, eatPerDay: 0.4, soldierEatsPerDay: 10,
  /** Vắng mặt quá 24 giờ thì lính trong trại ăn một nửa; quá 48 giờ thì bãi sản xuất ngừng. */
  awayHours: 24, awayEats: 0.5, producerStoresHours: 48,
  hungryWeakness: 0.1,
  /** Hết thức ăn mà lính nhiều hơn dân: cứ demobHours giờ có demobShare số lính trong trại về làm dân, bậc thấp đi trước. */
  demobHours: 6, demobShare: 0.05,
  warnHours: [24, 12],
  starvedRetreatHours: 12,
} as const;


// ------------------------------------------------------------------ Trận đánh

/**
 * beatSeconds: số giây mỗi nhịp khi đánh thú, gặp nhau ngoài đồng, đánh thành hay cửa ải. Trận dài nhất maxBeats nhịp.
 * Một đòn gây attack² / (attack + giáp còn lại sau khi trừ xuyên giáp). counter, ground, season cộng thêm vào sức đánh.
 */
export const BATTLE = { beatSeconds: { beast: 0.75, field: 1.5, siege: 2.5 }, maxBeats: 16, breakAt: 0.5, counter: 0.3, ground: 0.15, season: 0.05, crew: 5, branches: 3, wagonHeals: 0.1 } as const;

/**
 * Thanh nộ từ 0 tới 1, đầy thì chủ tướng tự ra tuyệt chiêu. Mỗi nhịp được beat, cộng loss nhân phần quân (so với lúc vào trận)
 * mình mất và phần quân địch mình hạ. Tính theo phần trăm nên đạo to hay nhỏ như nhau, đánh càng ác nộ lên càng nhanh.
 */
export const RAGE = { beat: 0.08, loss: 1.2 } as const;

export const GROUND_NAME: Record<Ground, string> = {
  rung: "rừng", doi_nui: "đồi núi", ven_nuoc: "ven nước", dong_co: "đồng cỏ", cat: "cát", dam_bun: "đầm bùn", san_ho: "san hô", ron: "Rốn Nước",
};
export const GROUND_OF: Partial<Record<number, Ground>> = {
  [Tile.Forest]: "rung", [Tile.Stone]: "doi_nui", [Tile.Shore]: "ven_nuoc", [Tile.Grass]: "dong_co", [Tile.Sand]: "cat",
  [Tile.Drained]: "dam_bun", [Tile.Basin]: "ron",
};

/** Mỗi loài thú đánh theo lối của một binh chủng, nên khắc chế học ở đây dùng được khi đánh người. */
export const BEASTS = ["oc_bun", "quan_reu", "cua_dat", "thu_gio"] as const;
export type Beast = (typeof BEASTS)[number];
export const BEAST: Record<Beast, CombatStats & { name: string; like: Branch; sprite: string }> = {
  oc_bun: { name: "Ốc bùn", like: "vach_da", sprite: "o_oc_bun", attack: 30, rate: 0.5, armor: 14, pierce: 2, hp: 400 },
  quan_reu: { name: "Quân rêu", like: "sao_vot", sprite: "o_quan_reu", attack: 20, rate: 1.2, armor: 2, pierce: 4, hp: 400 },
  cua_dat: { name: "Cua đất", like: "cuoi_mai", sprite: "o_cua_dat", attack: 44, rate: 0.5, armor: 10, pierce: 8, hp: 300 },
  thu_gio: { name: "Thú gió", like: "cuoi_gio", sprite: "o_thu_gio", attack: 17, rate: 2, armor: 0, pierce: 3, hp: 300 },
};
/** Bầy ở vùng nhà và Đám Cướp Đói cao nhất tới cấp này. Các cấp trên chỉ có ở ba vành trong. */
export const HOME_BEAST_MAX = 15;
/** Số con và bậc của bầy thú cấp 1 đến 40. */
export const BEAST_LEVELS: readonly (readonly [count: number, tier: Tier])[] = [
  [20, 1], [50, 1], [90, 1], [150, 1], [220, 1], [240, 2], [320, 2], [420, 2], [540, 2], [680, 2],
  [840, 2], [820, 3], [980, 3], [1160, 3], [1360, 3],
  // Biên viễn: cấp 16 đến 25.
  [1600, 3], [1900, 3], [2200, 3], [2500, 3], [2800, 3], [2600, 4], [2900, 4], [3200, 4], [3600, 4], [4000, 4],
  // Đáy cạn: cấp 26 đến 35.
  [4400, 4], [4800, 4], [5200, 4], [5600, 4], [6000, 4], [5500, 5], [6000, 5], [6500, 5], [7000, 5], [7500, 5],
  // Rốn Nước: cấp 36 đến 40, thường phải đánh hội đồng.
  [8500, 5], [9500, 5], [10500, 5], [11500, 5], [12500, 5],
];
/** Thưởng thắng bầy cấp 1. Mỗi cấp thêm rich phần tài nguyên của cấp 1, điểm nghề và kinh nghiệm tăng thêm growth mỗi cấp. Lần đầu hạ một cấp mới được gấp đôi tài nguyên và thêm firstMinutes phút. */
export const BEAST_REWARD = { trips: 0.12, minutes: 2, share: { luong: 0.6, go: 0.4 } as Partial<Bag>, rich: 0.9, innerRich: 0.5, growth: 0.25, firstMinutes: 5 } as const;
/** Phần thưởng của một bầy. scale: nhân vào điểm nghề và kinh nghiệm tướng. */
export const beastReward = (level: number, first: boolean) => ({
  // Trên cấp vùng nhà, mỗi cấp thêm ít hơn để bầy vòng trong không làm lạm phát tài nguyên.
  trips: BEAST_REWARD.trips * (1 + (Math.min(level, HOME_BEAST_MAX) - 1) * BEAST_REWARD.rich + Math.max(0, level - HOME_BEAST_MAX) * BEAST_REWARD.innerRich) * (first ? 2 : 1),
  minutes: BEAST_REWARD.minutes + Math.floor(level / 3) + (first ? BEAST_REWARD.firstMinutes : 0),
  scale: 1 + (level - 1) * BEAST_REWARD.growth,
});

// ------------------------------------------------------------------ Bản đồ

/**
 * Bầy thú và bãi ở vùng nhà đổi theo trại đứng gần nhất, trong reach ô.
 * Bầy quanh một mức vừa sức (huntCentre): weak phần số bầy yếu hơn 2 đến 3 cấp, strong phần mạnh hơn 2 đến 3 cấp, còn lại lệch tối đa 1 cấp.
 * Trại dưới cỡ from và chưa hạ được bầy cấp proven thì đất giữ nguyên. Bãi chỉ lên cấp: một cấp cho mỗi node cỡ trại, lệch tối đa 1, chừa lại keep phần ở cấp gốc.
 */
export const NEARBY = { reach: 150, from: 8, proven: 5, weak: 0.15, strong: 0.15, beast: 0.6, node: 5, keep: 0.15 } as const;

/** Mức bầy mà cỡ trại này được coi là đánh được, 0 với trại còn nhỏ. */
const campCentre = (scale: number) => (scale < NEARBY.from ? 0 : Math.round(scale * NEARBY.beast));
/** Cấp bầy vừa sức: theo cỡ trại, hoặc theo bầy lớn nhất đã hạ nếu cao hơn. */
export const huntCentre = (scale: number, best: number) => Math.max(campCentre(scale), best);
/** Cấp bầy lớn nhất được phép đánh: hơn bầy lớn nhất đã hạ một cấp. Trại lớn được mở sẵn tới mức vừa sức. */
export const huntLimit = (scale: number, best: number) => Math.max(best + 1, campCentre(scale));

/** Cấp bầy thấp nhất và cao nhất của từng vành trong, theo docs/ban-do.md. */
export const RING_BEASTS = { bien_vien: [16, 25], day_can: [26, 35], ron_nuoc: [36, 40] } as const;
/** Ô trung bình cho mỗi bầy ở từng vành trong. */
export const RING_TILES_PER_BEAST = { bien_vien: 80, day_can: 60, ron_nuoc: 90 } as const;
/** Phần bầy vòng trong là bầy đầu đàn: đông gấp ba, phải đánh cùng liên minh, thưởng gấp ba. */
export const RING_ALPHA_SHARE = 0.08;

/** Cấp của một chỗ theo trại gần nhất. keep và roll là hai số ngẫu nhiên cố định của chỗ đó, từ 0 tới dưới 1. */
export function nearbyLevel(kind: "beast" | "node", base: number, scale: number, best: number, keep: number, roll: number): number {
  if (kind === "node") {
    if (scale < NEARBY.from || keep < NEARBY.keep) return base;
    return Math.max(base, Math.min(SITES.nodePoints.length, Math.ceil(scale / NEARBY.node) - 1 + Math.floor(roll * 3)));
  }
  if (scale < NEARBY.from && best < NEARBY.proven) return base;
  const [from, count] = keep < NEARBY.weak ? [-3, 2] : keep >= 1 - NEARBY.strong ? [2, 2] : [-1, 3];
  return Math.max(1, Math.min(HOME_BEAST_MAX, huntCentre(scale, best) + from + Math.floor(roll * count)));
}

/**
 * Bầy đầu đàn: share phần số bầy ở vùng nhà, đông gấp troops lần, chỉ hội viên liên minh đánh được và thắng khi có ít nhất players người cùng đánh.
 * Người thắng được trips lần thưởng tài nguyên, và trận đầu trong ngày được thêm mảnh tướng.
 */
export const ALPHA = { share: 0.03, troops: 3, level: 8, above: 2, players: 2, trips: 3, shards: { su_thi: 6, huyen_thoai: 2 }, backHours: 8 } as const;

/** Vùng nhà càng vào gần tâm càng giàu: 0 ở mép ngoài, 1 ở ranh giới với vùng giữa. */
export const homeDepth = (x: number, y: number) => Math.max(0, Math.min(1, (SITES.outerRadius - Math.hypot(x, y)) / (SITES.outerRadius - SITES.homeRadius)));
export const SITES = {
  /** Vùng nhà nằm ngoài bán kính này. Các vành trong mở ở bước sau nên chưa có gì. */
  homeRadius: 470,
  /** Mép ngoài của vùng nhà ban đầu, dùng để tính độ sâu. */
  outerRadius: 680,
  /** Ở mép trong của vùng nhà, cấp bầy và bãi nghiêng về cao hơn chừng này, và mỗi chuyến thu thập được thêm phần này. */
  depthLevel: 0.25, depthGather: 0.25,
  tilesPerNode: 80, tilesPerBeast: 110,
  /** Không đặt gì sát trại người chơi. */
  campClearing: 5,
  /** Điểm chứa trong bãi tài nguyên cấp 1 đến 5. */
  nodePoints: [3_000, 8_000, 20_000, 45_000, 90_000],
  beastBackHours: 2,
/** Mỏ cạn thì sau chừng này giờ, ngẫu nhiên trong khoảng, một mỏ cùng loại cùng cấp mọc ở chỗ khác trong cùng vùng. */
  nodeBackHours: [1, 3],
  /** Mỏ lấy dở mà chừng này giờ không ai tới thì cũng biến mất rồi mọc chỗ khác. */
  idleHours: 24,
  /** Bãi thức ăn bị hái quá mức này thì mọc lại chậm gấp overpickSlow lần. */
  overpickShare: 0.8, overpickSlow: 3,
  /** Mỏ mới cách mỏ khác, bầy thú khác và cột cờ ít nhất chừng này ô, và cách chỗ cũ ít nhất moveFar ô. */
  gap: 4, moveFar: 15,
} as const;

/** minutes: số phút để một đạo đầy nhặt đủ một chuyến, theo cỡ trại. Vòng thứ 1 đến 3 trong ngày được đủ, 4 đến 6 được 60%, sau đó 20%. */
export const GATHER = { minutes: [[5, 10], [10, 20], [15, 40], [20, 60], [25, 90]], rounds: [[3, 1], [6, 0.6], [Infinity, 0.2]] as const, resetHourVietnam: 5 } as const;

/** Ngày chơi, tính cả tốc độ chơi thử: nhanh gấp 10 thì lượt thu thập trong ngày cũng làm mới nhanh gấp 10. */
export const gameDay = (now: number, pace = 1) => Math.floor(((now + (7 - GATHER.resetHourVietnam) * 3_600_000) * pace) / 86_400_000);

export const tripMinutes = (scale: number): number => GATHER.minutes.find(([last]) => scale <= last)![1];

/** Thế mạnh và điểm yếu của vùng nhà trong mùa Xuân. */
export const HOME_LAND: Record<Faction, { name: string; strong: Resource; weak: Resource }> = {
  lam_uoc: { name: "Rừng Mộc Khê", strong: "luong", weak: "da" },
  thach_tran: { name: "Cao nguyên Thạch Bàn", strong: "quang", weak: "go" },
  hai_dang: { name: "Vịnh Hải Đăng", strong: "go", weak: "quang" },
  ky_nguyen: { name: "Đồng cỏ Gió Ngựa", strong: "luong", weak: "quang" },
  sa_lu: { name: "Sa mạc Gió Khô", strong: "da", weak: "luong" },
};
export const LAND_BONUS = { strong: 0.3, weak: -0.2 } as const;

// ------------------------------------------------------------------ Nhân vật

export const ORIGINS = ["hai_luom", "don_go", "ghe_da", "dung_leu", "thay_la", "do_duong"] as const;
export type Origin = (typeof ORIGINS)[number];
export const ORIGIN: Record<Origin, { name: string; perk: string; gather?: Partial<Bag>; build?: number; heal?: number; speed?: number }> = {
  hai_luom: { name: "Người hái lượm", perk: "Hái thức ăn được thêm 3%", gather: { luong: 0.03 } },
  don_go: { name: "Người đốn gỗ", perk: "Đốn gỗ được thêm 3%", gather: { go: 0.03 } },
  ghe_da: { name: "Người ghè đá", perk: "Đào đá, đá lửa được thêm 2%", gather: { da: 0.02, quang: 0.02 } },
  dung_leu: { name: "Người dựng lều", perk: "Xây nhanh hơn 2%", build: 0.02 },
  thay_la: { name: "Thầy lá", perk: "Chữa lính nhanh hơn 3%", heal: 0.03 },
  do_duong: { name: "Người dò đường", perk: "Quân đi thu thập nhanh hơn 3%", speed: 0.03 },
};

/** Năm tướng chọn được lúc tạo nhân vật. */
export const LEADERS = ["kieu_thanh_moc", "do_thach_kien", "le_hai_trieu", "ma_phi_van", "sa_nhuoc_lan"] as const;
export type Leader = (typeof LEADERS)[number];
/** Ô cài cặp tướng thứ i mở khi Bậc Trại tới mức này. */
export const PAIR_SLOT_MARKS = [0, 5, 10, 15, 20, 30] as const;
export const GENERALS = [...LEADERS, "lam_truc_vi", "ho_ne_sinh", "trinh_bach_lang", "quach_mai", "cat_tham", "vong_trieu", "dang_yen_ba", "bui_cu_moc", "mac_ung_phong", "dinh_lac_nham", "ta_nhiet_van"] as const;
export type General = (typeof GENERALS)[number];
export type Rarity = "su_thi" | "huyen_thoai";
export const RARITY_NAME: Record<Rarity, string> = { su_thi: "sử thi", huyen_thoai: "huyền thoại" };
/**
 * power, beats: sức của lệnh tướng ở kỹ năng cấp 5 và số nhịp có hiệu lực, chỉnh được trên trang quản trị. beats bằng 0 là lệnh không tính theo nhịp.
 * order: mô tả lệnh, {p} là phần trăm, {b} là số nhịp. branch: quân ruột, null là không chuyên binh chủng nào. also: vai thuyền cũng là quân ruột.
 * pair: tài cặp ruột, có khi quân ruột chiếm nửa đạo trở lên, luật nằm ở battle.ts, squad.ts và phía máy chủ. seasonal: chỉ có qua sự kiện mùa.
 */
export const GENERAL: Record<General, { name: string; faction: Faction | null; branch: Role | null; also?: ShipRole; pair: string | null; rarity: Rarity; order: string; text: string; power: number; beats: number; nen?: { name: string; text: string; power: number }; seasonal?: true }> = {
  kieu_thanh_moc: { name: "Kiều Thanh Mộc", faction: "lam_uoc", branch: "cung_bup", pair: "Quân bắn và ném đánh quân bay mạnh thêm 15%.", rarity: "su_thi", order: "Mưa Lá", text: "Quân mình đánh mạnh hơn {p}% trong {b} nhịp.", power: 0.2, beats: 2 },
  do_thach_kien: { name: "Đỗ Thạch Kiên", faction: "thach_tran", branch: "vach_da", pair: "Quân bắn và ném đi cùng chịu đòn nhẹ hơn 5%.", rarity: "su_thi", order: "Dựng Vách", text: "Quân mình chịu đòn nhẹ hơn {p}% trong {b} nhịp.", power: 0.2, beats: 2 },
  le_hai_trieu: { name: "Lê Hải Triều", faction: "hai_dang", branch: "keo_luy", pair: "Thêm 5% lính gục hồi lại ngay sau trận.", rarity: "su_thi", order: "Đèn Về", text: "{p}% số quân gục đứng dậy lại ngay trong trận, trong {b} nhịp.", power: 0.3, beats: 2, nen: { name: "Đưa Về", text: "{p}% lính gục hồi lại ngay sau trận.", power: 0.1 } },
  ma_phi_van: { name: "Mã Phi Vân", faction: "ky_nguyen", branch: "cuoi_gio", pair: "Địch thua chạy thì gục thêm 3% số quân còn lại.", rarity: "su_thi", order: "Thúc Gió", text: "Quân mình đánh mạnh hơn {p}%, địch càng mất quân càng mạnh, tới gấp đôi, trong {b} nhịp.", power: 0.15, beats: 2, nen: { name: "Quen Gió", text: "Rời trại đi nhanh hơn {p}% trong 10 phút đầu.", power: 0.3 } },
  sa_nhuoc_lan: { name: "Sa Nhược Lan", faction: "sa_lu", branch: "quang_lua", pair: "Phá rào nhanh thêm 10%.", rarity: "su_thi", order: "Bầu Lửa", text: "Đánh mạnh hơn {p}% vào binh chủng địch đông nhất trong {b} nhịp, và phá rào nhanh hơn {p}%.", power: 0.3, beats: 2 },
  lam_truc_vi: { name: "Lam Trúc Vĩ", faction: "lam_uoc", branch: "sao_vot", pair: "Nhịp đầu cả đạo chịu đòn nhẹ hơn 10%.", rarity: "huyen_thoai", order: "Rừng Sào", text: "Cưỡi Gió và Cưỡi Mai của địch đánh yếu đi {p}% trong {b} nhịp.", power: 0.3, beats: 2 },
  ho_ne_sinh: { name: "Hồ Nê Sinh", faction: "thach_tran", branch: "loi_bun", pair: "Cả đạo không bị trừ sức ở địa hình kỵ.", rarity: "huyen_thoai", order: "Kéo Lún", text: "Địch mất {p}% lợi thế địa hình trong {b} nhịp.", power: 1, beats: 2 },
  trinh_bach_lang: { name: "Trình Bạch Lãng", faction: "hai_dang", branch: "lao_day", also: "be_lao", pair: "Thuyền ném vào bờ được 60% sức thay vì 50%.", rarity: "huyen_thoai", order: "Thả Neo", text: "Địch không rút được trong {b} nhịp, dù đã vỡ trận.", power: 1, beats: 3 },
  quach_mai: { name: "Quách Mai", faction: "ky_nguyen", branch: "cuoi_mai", pair: "Nhịp đầu cả đạo đánh mạnh hơn 10%.", rarity: "huyen_thoai", order: "Húc Đổ", text: "Quân mình đánh mạnh hơn {p}% trong {b} nhịp.", power: 0.4, beats: 1 },
  cat_tham: { name: "Cát Thâm", faction: "sa_lu", branch: "bay_ho", pair: "Địch chỉ đếm được ba phần tư số quân của đạo.", rarity: "huyen_thoai", order: "Sập Hố", text: "Binh chủng địch đông nhất đánh yếu đi {p}% trong {b} nhịp.", power: 1, beats: 1 },
  vong_trieu: { name: "Vọng Triều", faction: null, branch: null, pair: null, rarity: "huyen_thoai", order: "Thuận Mùa", text: "Quân mình bớt {p}% điểm trừ do mùa trong {b} nhịp.", power: 1, beats: 3, seasonal: true },
  dang_yen_ba: { name: "Đặng Yến Ba", faction: "hai_dang", branch: "thuyen_khoet", pair: "Thua trận thì rút về nhanh hơn 20%.", rarity: "huyen_thoai", order: "Tạt Mạn", text: "Đòn của quân mình bỏ qua {p}% giáp của địch trong {b} nhịp.", power: 1, beats: 2 },
  bui_cu_moc: { name: "Bùi Cự Mộc", faction: "lam_uoc", branch: "be_huc", pair: "Quân ném đi cùng chịu đòn nhẹ hơn 5%.", rarity: "huyen_thoai", order: "Khóa Bè", text: "Thuyền nhanh của địch đánh yếu đi {p}% trong {b} nhịp.", power: 0.3, beats: 2 },
  mac_ung_phong: { name: "Mạc Ưng Phong", faction: "ky_nguyen", branch: "cuoi_en", pair: "Bay được xa hơn 15% tính từ trại.", rarity: "huyen_thoai", order: "Bổ Nhào", text: "Quân bắn và ném của địch đánh yếu đi {p}% trong {b} nhịp.", power: 0.3, beats: 2 },
  dinh_lac_nham: { name: "Đinh Lạc Nham", faction: "thach_tran", branch: "quap_da", pair: "Đánh trúng loại mình khắc thì mạnh thêm 5%.", rarity: "huyen_thoai", order: "Đá Dồn", text: "Quân mình đánh mạnh hơn {p}% trong {b} nhịp.", power: 0.5, beats: 1 },
  ta_nhiet_van: { name: "Tạ Nhiệt Vân", faction: "sa_lu", branch: "cuoi_ken", pair: "Thêm 5% lính gục hồi lại ngay sau trận.", rarity: "huyen_thoai", order: "Nâng Cánh", text: "Quân mình chịu thêm được {p}% quân gục rồi mới vỡ trận, trong {b} nhịp.", power: 0.1, beats: 3 },
};
export const LEADER_NAME = Object.fromEntries(GENERALS.map((g) => [g, GENERAL[g].name])) as Record<General, string>;

export const SKILLS = ["Tuyệt chiêu", "Sở trường", "Quen đất", "Phối hợp"] as const;
export const SKILL_MAX = 5;
/**
 * Mức cộng khi kỹ năng đạt cấp 5. own: quân ruột. kin: loại khác nhưng cùng quân chủng, bộ hoặc thủy. pair: phó tướng cho đạo quân chừng này phần sở trường của mình.
 * cap: trần tổng của sở trường, quen đất và phối hợp. Lệnh tướng chỉ có hiệu lực vài nhịp nên không tính vào trần.
 */
export const LEAD = { own: 0.1, kin: 0.04, land: 0.05, pair: 0.5, cap: 0.2 } as const;
/**
 * Quân tăng cho tướng. Quân ruột chiếm từ share đạo trở lên: lệnh mạnh thêm order, tướng mất máu ít hơn hurt, và có tài cặp ruột.
 * Tướng dẫn khác quân chủng thì lệnh chỉ còn foreign phần sức.
 */
export const BOND = {
  share: 0.5, order: 0.25, hurt: 0.15, foreign: 0.5,
  opening: 0.1, antiAir: 0.15, counter: 0.05, range: 0.15, cover: 0.05, heal: 0.05, chase: 0.03, breach: 0.1, shore: 0.6, buried: 0.75, quickReturn: 0.2, carry: 1,
} as const;
/** Mảnh cho tướng huyền thoại: mở khóa, rồi từng kỹ năng lên cấp 2, 3, 4, 5. Tướng sử thi cần một nửa. */
export const SHARDS = {
  unlock: 40, skills: [[5, 10, 15, 20], [10, 15, 20, 25], [15, 20, 30, 35], [20, 30, 40, 50]],
  epicShare: 0.5,
  /** Bao nhiêu trận thắng thú được một mảnh sử thi. */
  winsPerEpic: 8,
  /** Quà trận thắng thú đầu tiên mỗi ngày. Tạm thay cho hộp nhiệm vụ ngày và tuần, tới khi hai thứ đó có trong game. */
  daily: { su_thi: 6, huyen_thoai: 3 } as Record<Rarity, number>,
} as const;
export const GENERAL_LEVEL = {
  max: 50, base: 100, power: 1.8, perFight: 60, deputyShare: 0.5,
  /** Kỹ năng lên cấp n cần tướng cấp (n - 1) × 10. */
  perSkill: 10,
  heldHours: 48, rushMinutes: 10,
} as const;

/** Mọi người bắt đầu với cùng một trại: chỉ có Lều Thủ Lĩnh, ít người cầm vũ khí và nguyên liệu tặng để dựng những nhà đầu tiên. */
export const START = {
  resources: { luong: 3_000, go: 3_000, da: 500, quang: 200 } as Bag,
  troops: { "vach_da:1": 50 } as Partial<Record<string, number>>,
  speedupMinutes: 10,
} as const;
