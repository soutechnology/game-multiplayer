/**
 * Mọi con số cân bằng của mùa 1 nằm ở tệp này. Tất cả là ước đoán từ bản thiết kế, sửa ở đây rồi khởi động lại máy chủ.
 * Nguồn: thiet-ke-cay-cuoc/balance.json và thiet-ke-chien-tranh/chien-tranh.json trong tệp dự án.
 */
import { Tile, type Faction } from "./constants.ts";

export const RESOURCES = ["luong", "go", "da", "quang"] as const;
export type Resource = (typeof RESOURCES)[number];
export type Bag = Record<Resource, number>;
export const RESOURCE_NAME: Record<Resource, string> = { luong: "Thức ăn", go: "Gỗ", da: "Đá", quang: "Đá lửa" };
/** Một đơn vị tài nguyên bằng bao nhiêu điểm. Phần thưởng và sản lượng đều tính bằng điểm. */
export const POINTS: Bag = { luong: 1, go: 1, da: 1.5, quang: 2 };

// ------------------------------------------------------------------ Nhà

/** Từng cấp nhà chính: [thức ăn và gỗ, đá, số giây, số đạo quân, sức chứa mỗi đạo, điểm mỗi chuyến, sản lượng mỗi giờ]. */
const MAIN_ROWS: readonly (readonly [number, number, number, number, number, number, number])[] = [
  [0, 0, 0, 1, 300, 3000, 150],
  [800, 0, 72, 1, 400, 3600, 180],
  [1600, 0, 180, 1, 500, 4200, 210],
  [3200, 0, 780, 2, 650, 5000, 250],
  [5600, 2800, 1560, 2, 800, 5900, 290],
  [9600, 4800, 3120, 2, 1000, 7000, 340],
  [16000, 8000, 5400, 2, 1200, 8300, 400],
  [26000, 13000, 10800, 2, 1450, 9800, 480],
  [40000, 20000, 16200, 3, 1700, 12000, 560],
  [60000, 30000, 21600, 3, 2000, 14000, 670],
  [88000, 44000, 28800, 3, 2300, 16000, 790],
  [120000, 60000, 36000, 3, 2650, 19000, 930],
  [170000, 85000, 46800, 3, 3000, 23000, 1100],
  [230000, 120000, 57600, 4, 3400, 27000, 1300],
  [310000, 160000, 68400, 4, 3800, 32000, 1500],
  [400000, 200000, 82800, 4, 4300, 38000, 1800],
  [520000, 260000, 97200, 4, 4800, 45000, 2100],
  [670000, 340000, 111600, 4, 5300, 54000, 2500],
  [860000, 430000, 133200, 4, 5900, 64000, 3000],
  [1100000, 550000, 151200, 5, 6500, 75000, 3500],
  [1400000, 700000, 176400, 5, 7200, 89000, 4100],
  [1800000, 900000, 205200, 5, 7900, 110000, 4800],
  [2300000, 1200000, 244800, 5, 8600, 130000, 5700],
  [2900000, 1400000, 288000, 5, 9300, 150000, 6800],
  [3600000, 1800000, 345600, 5, 10000, 180000, 8000],
];
export const MAX_LEVEL = MAIN_ROWS.length;

export function levelRow(level: number) {
  const [food, stone, seconds, armies, capacity, trip, output] = MAIN_ROWS[Math.max(1, Math.min(MAX_LEVEL, level)) - 1]!;
  return { food, stone, seconds, armies, capacity, trip, output };
}

export const BUILDINGS = [
  "nha_chinh", "tuong", "ruong", "xuong_go", "mo_da", "mo_quang", "trai_bo", "trai_cung", "trai_ky",
  "benh_xa", "kho", "hoc_vien", "nha_lien_minh", "dai_tuong",
] as const;
export type Building = (typeof BUILDINGS)[number];

/** cost: hệ số nhân chi phí và thời gian so với nhà chính cùng cấp. size: số ô chiếm mỗi chiều trong trại. */
export const BUILDING: Record<Building, { name: string; cost: number; size: number; at: readonly [number, number]; use: string }> = {
  nha_chinh: { name: "Lều Thủ Lĩnh", cost: 1, size: 4, at: [8, 7], use: "Quyết định số đạo quân, sức chứa mỗi đạo và chỗ ở của dân." },
  tuong: { name: "Hàng Rào Cọc", cost: 0.4, size: 4, at: [8, 16], use: "Bảo vệ trại. Lều Thủ Lĩnh luôn cần rào cấp liền trước." },
  ruong: { name: "Bãi Hái Lượm", cost: 0.1, size: 3, at: [1, 1], use: "Cho thức ăn đều đặn, cả khi bạn thoát game." },
  xuong_go: { name: "Bãi Đốn Gỗ", cost: 0.1, size: 3, at: [5, 1], use: "Cho gỗ đều đặn, cả khi bạn thoát game." },
  mo_da: { name: "Bãi Đá", cost: 0.1, size: 3, at: [12, 1], use: "Cho đá đều đặn. Đá cần từ cấp 5 trở lên." },
  mo_quang: { name: "Hố Đá Lửa", cost: 0.1, size: 3, at: [16, 1], use: "Cho đá lửa, dùng luyện lính bậc 3 trở lên." },
  trai_bo: { name: "Bãi Tập Giáo", cost: 0.25, size: 3, at: [1, 12], use: "Luyện lính bộ. Cấp càng cao, mỗi mẻ càng nhiều lính." },
  trai_cung: { name: "Bãi Tập Ném", cost: 0.25, size: 3, at: [16, 12], use: "Luyện lính bắn và ném." },
  trai_ky: { name: "Bãi Thuần Thú", cost: 0.25, size: 3, at: [16, 8], use: "Luyện lính cưỡi thú." },
  benh_xa: { name: "Lều Lá Thuốc", cost: 0.2, size: 3, at: [1, 8], use: "Chỗ nằm cho lính bị thương sau trận." },
  kho: { name: "Hố Trữ", cost: 0.15, size: 3, at: [1, 5], use: "Phần của cải không ai cướp được khi có đánh nhau giữa người chơi." },
  hoc_vien: { name: "Vòng Kể Chuyện", cost: 0.5, size: 3, at: [16, 5], use: "Học bậc lính mới và cách thu thập giỏi hơn." },
  nha_lien_minh: { name: "Lửa Hội", cost: 0.15, size: 3, at: [4, 16], use: "Nơi đón đồng minh. Dùng được khi có liên minh ở bước sau." },
  dai_tuong: { name: "Đá Khắc Tên", cost: 0.15, size: 3, at: [13, 16], use: "Nơi rèn tướng. Dùng được khi có hệ thống tướng ở bước sau." },
};
/** Nhà phụ mà nhà chính cần có ở cấp liền trước, ngoài Hàng Rào Cọc. */
export const MAIN_NEEDS: Partial<Record<number, Building>> = {
  2: "ruong", 3: "trai_bo", 4: "benh_xa", 5: "nha_lien_minh", 6: "hoc_vien", 7: "trai_cung", 8: "kho", 9: "trai_ky", 10: "dai_tuong",
  11: "benh_xa", 12: "hoc_vien", 13: "trai_bo", 14: "kho", 15: "trai_cung", 16: "nha_lien_minh", 17: "hoc_vien", 18: "trai_ky",
  19: "benh_xa", 20: "dai_tuong", 21: "trai_bo", 22: "hoc_vien", 23: "trai_cung", 24: "kho", 25: "trai_ky",
};
export const PRODUCER: Partial<Record<Building, Resource>> = { ruong: "luong", xuong_go: "go", mo_da: "da", mo_quang: "quang" };
export const BUILDERS = 2;
/** Cạnh khu đất trong trại, tính bằng ô: cấp 1 là 20, mỗi cấp thêm 1. */
export const plotSize = (mainLevel: number) => 19 + mainLevel;

// ------------------------------------------------------------------ Lính

export const BRANCHES = ["vach_da", "sao_vot", "loi_bun", "bay_ho", "cung_bup", "lao_day", "quang_lua", "cuoi_gio", "cuoi_mai", "keo_luy"] as const;
export type Branch = (typeof BRANCHES)[number];
export type Barracks = "trai_bo" | "trai_cung" | "trai_ky";
export const BARRACKS: readonly Barracks[] = ["trai_bo", "trai_cung", "trai_ky"];
export type Ground = "rung" | "doi_nui" | "ven_nuoc" | "dong_co" | "cat" | "dam_bun" | "san_ho" | "ron";

interface BranchInfo {
  name: string; at: Barracks; attack: number; defense: number; speed: number;
  beats: readonly Branch[]; strong: readonly Ground[]; weak: readonly Ground[];
  /** Hợp hay kỵ mùa Xuân. */
  spring: -1 | 0 | 1;
}
export const BRANCH: Record<Branch, BranchInfo> = {
  vach_da: { name: "Vách Da", at: "trai_bo", attack: 80, defense: 125, speed: 0.9, beats: ["cung_bup", "cuoi_gio", "sao_vot"], strong: ["doi_nui", "ron"], weak: ["dam_bun", "cat"], spring: 0 },
  sao_vot: { name: "Sào Vót", at: "trai_bo", attack: 100, defense: 100, speed: 1, beats: ["cuoi_gio", "cuoi_mai", "loi_bun"], strong: ["dong_co", "san_ho"], weak: ["rung", "doi_nui"], spring: 0 },
  loi_bun: { name: "Lội Bùn", at: "trai_bo", attack: 105, defense: 95, speed: 1, beats: ["quang_lua", "bay_ho", "keo_luy"], strong: ["dam_bun", "ven_nuoc"], weak: ["cat", "doi_nui"], spring: 1 },
  bay_ho: { name: "Bẫy Hố", at: "trai_bo", attack: 110, defense: 91, speed: 0.9, beats: ["quang_lua", "cuoi_gio", "lao_day"], strong: ["cat", "dong_co"], weak: ["ven_nuoc", "ron"], spring: 0 },
  cung_bup: { name: "Cung Búp", at: "trai_cung", attack: 120, defense: 83, speed: 1.05, beats: ["sao_vot", "loi_bun", "bay_ho"], strong: ["rung", "san_ho"], weak: ["dong_co", "ron"], spring: 1 },
  lao_day: { name: "Lao Dây", at: "trai_cung", attack: 125, defense: 80, speed: 0.95, beats: ["vach_da", "cuoi_mai", "keo_luy"], strong: ["ven_nuoc", "ron"], weak: ["rung", "cat"], spring: 0 },
  quang_lua: { name: "Quăng Lửa", at: "trai_cung", attack: 130, defense: 77, speed: 0.7, beats: ["vach_da", "sao_vot", "lao_day"], strong: ["doi_nui", "cat"], weak: ["dam_bun", "ven_nuoc"], spring: -1 },
  cuoi_gio: { name: "Cưỡi Gió", at: "trai_ky", attack: 105, defense: 95, speed: 1.4, beats: ["quang_lua", "lao_day", "keo_luy"], strong: ["dong_co", "cat"], weak: ["dam_bun", "san_ho"], spring: -1 },
  cuoi_mai: { name: "Cưỡi Mai", at: "trai_ky", attack: 115, defense: 87, speed: 1.15, beats: ["cung_bup", "vach_da", "loi_bun"], strong: ["dam_bun", "san_ho"], weak: ["dong_co", "doi_nui"], spring: 1 },
  keo_luy: { name: "Kéo Lũy", at: "trai_ky", attack: 75, defense: 133, speed: 0.85, beats: ["cung_bup", "bay_ho", "cuoi_mai"], strong: ["rung", "ven_nuoc"], weak: ["san_ho", "ron"], spring: 0 },
};
/** Cấp trại để mở binh chủng thứ nhất, hai, ba, tư của trại đó. */
export const BRANCH_UNLOCK = [1, 4, 8, 12] as const;

export const TIERS = [1, 2, 3, 4, 5] as const;
export type Tier = (typeof TIERS)[number];
/** Chi phí luyện một lính theo bậc. food cũng là số gỗ. academy: cấp Vòng Kể Chuyện để học bậc này; study: hệ số chi phí so với nhà chính cùng cấp đó. */
export const TIER: Record<Tier, { food: number; flint: number; seconds: number; power: number; main: number; academy: number; study: number; name: string }> = {
  1: { food: 50, flint: 0, seconds: 10, power: 1, main: 1, academy: 0, study: 0, name: "" },
  2: { food: 90, flint: 0, seconds: 15, power: 2, main: 6, academy: 5, study: 1, name: "Ghè đá" },
  3: { food: 150, flint: 10, seconds: 25, power: 3, main: 12, academy: 11, study: 1.5, name: "Gắn cán" },
  4: { food: 240, flint: 25, seconds: 40, power: 5, main: 17, academy: 16, study: 2, name: "Keo nhựa cây" },
  5: { food: 360, flint: 60, seconds: 60, power: 7, main: 22, academy: 21, study: 2.5, name: "Mài đá" },
};
/** Mười bậc nghiên cứu đời sống. Bậc n cần Vòng Kể Chuyện cấp 2n. */
export const ECONOMY = {
  names: ["Giữ lửa", "Giỏ đan", "Phơi thịt", "Rìu ghè", "Dây bện", "Bẫy thú", "Cáng kéo", "Hun khói", "Thuyền độc mộc", "Lịch trăng"],
  cost: 0.6, gather: 0.03,
} as const;

export const TRAINING = { batch: 0.25, queue: 2 } as const;
export const HEALING = { cost: 0.1, time: 0.1 } as const;

// ------------------------------------------------------------------ Dân số và lương thực

export const PEOPLE = {
  housing: 5, growthPerDay: 0.04, workPerDay: 3, eatPerDay: 0.4, soldierEatsPerDay: 10,
  /** Vắng mặt quá 24 giờ thì lính trong trại ăn một nửa; quá 48 giờ thì bãi sản xuất ngừng. */
  awayHours: 24, awayEats: 0.5, producerStoresHours: 48,
  hungryWeakness: 0.1, warnHours: [24, 12],
  rationHours: 48, holdHours: 12, starvedRetreatHours: 12,
} as const;

export const STAMINA = { max: 240, perHour: 10, perFight: 10 } as const;

// ------------------------------------------------------------------ Trận đánh

/**
 * beatSeconds: số giây mỗi nhịp khi gặp nhau ngoài đồng, đánh thành hay cửa ải. Trận dài nhất maxBeats nhịp.
 * Đánh thú thì thời lượng theo cấp của bầy, xem beastSeconds, để bầy yếu luôn xong nhanh dù mang ít lính.
 * Chỉ đổi trận dài hay ngắn, không đổi thắng thua hay số lính mất.
 */
export const BATTLE = { beatSeconds: { field: 3, siege: 5 }, maxBeats: 10, damage: 0.06, breakAt: 0.5, counter: 0.3, ground: 0.15, season: 0.05, branches: 3, wagonHeals: 0.1 } as const;

/** Cả trận đánh thú dài bao nhiêu giây: cấp 1 là 3 giây, cấp 15 là 14,2 giây. */
export const beastSeconds = (level: number) => 2.2 + 0.8 * level;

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
export const BEAST: Record<Beast, { name: string; like: Branch; sprite: string }> = {
  oc_bun: { name: "Ốc bùn", like: "vach_da", sprite: "trai_oc" },
  quan_reu: { name: "Quân rêu", like: "sao_vot", sprite: "trai_reu" },
  cua_dat: { name: "Cua đất", like: "cuoi_mai", sprite: "cua_dat" },
  thu_gio: { name: "Thú gió", like: "cuoi_gio", sprite: "thu_gio" },
};
/** Số con và bậc của bầy thú cấp 1 đến 15. */
export const BEAST_LEVELS: readonly (readonly [count: number, tier: Tier])[] = [
  [20, 1], [50, 1], [90, 1], [150, 1], [220, 1], [240, 2], [320, 2], [420, 2], [540, 2], [680, 2],
  [840, 2], [820, 3], [980, 3], [1160, 3], [1360, 3],
];
export const BEAST_REWARD = { trips: 0.12, minutes: 2, share: { luong: 0.6, go: 0.4 } as Partial<Bag> } as const;

// ------------------------------------------------------------------ Bản đồ

export const SITES = {
  /** Vùng nhà nằm ngoài bán kính này. Các vành trong mở ở bước sau nên chưa có gì. */
  homeRadius: 470,
  tilesPerNode: 80, tilesPerBeast: 110,
  /** Không đặt gì sát trại người chơi. */
  campClearing: 5,
  /** Điểm chứa trong bãi tài nguyên cấp 1 đến 5. */
  nodePoints: [3_000, 8_000, 20_000, 45_000, 90_000],
  beastBackHours: 2,
  nodeBackHours: 24,
  /** Hái quá mức này thì bãi thức ăn mọc lại chậm. */
  overpickShare: 0.8, overpickHours: 72,
} as const;

/** Một đạo đầy mất chừng này giờ để nhặt đủ một chuyến. Vòng thứ 1 đến 3 trong ngày được đủ, 4 đến 6 được 60%, sau đó 20%. */
export const GATHER = { hours: 2.5, rounds: [[3, 1], [6, 0.6], [Infinity, 0.2]] as const, resetHourVietnam: 5 } as const;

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
  hai_luom: { name: "Người hái lượm", perk: "Thu thập thức ăn +3%", gather: { luong: 0.03 } },
  don_go: { name: "Người đốn gỗ", perk: "Thu thập gỗ +3%", gather: { go: 0.03 } },
  ghe_da: { name: "Người ghè đá", perk: "Thu thập đá và đá lửa +2%", gather: { da: 0.02, quang: 0.02 } },
  dung_leu: { name: "Người dựng lều", perk: "Xây nhanh hơn 2%", build: 0.02 },
  thay_la: { name: "Thầy lá", perk: "Chữa lính nhanh hơn 3%", heal: 0.03 },
  do_duong: { name: "Người dò đường", perk: "Quân đi thu thập nhanh hơn 3%", speed: 0.03 },
};

export const LEADERS = ["kieu_thanh_moc", "do_thach_kien", "le_hai_trieu", "ma_phi_van", "sa_nhuoc_lan"] as const;
export type Leader = (typeof LEADERS)[number];
export const LEADER_NAME: Record<Leader, string> = {
  kieu_thanh_moc: "Kiều Thanh Mộc", do_thach_kien: "Đỗ Thạch Kiên", le_hai_trieu: "Lê Hải Triều", ma_phi_van: "Mã Phi Vân", sa_nhuoc_lan: "Sa Nhược Lan",
};

/** Mọi người bắt đầu với cùng một trại. */
export const START = {
  resources: { luong: 3_000, go: 3_000, da: 500, quang: 200 } as Bag,
  troops: { "vach_da:1": 50 } as Partial<Record<string, number>>,
  speedupMinutes: 10,
} as const;
