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

// ------------------------------------------------------------------ Nhà

/** Từng cấp nhà chính: [thức ăn và gỗ, đá, số giây, số đạo quân, sức chứa mỗi đạo, điểm mỗi chuyến, sản lượng mỗi giờ]. */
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
  "benh_xa", "kho", "hoc_vien", "nha_lien_minh", "dai_tuong",
] as const;
export type Building = (typeof BUILDINGS)[number];

/**
 * opens: cấp Lều Thủ Lĩnh để dựng được nhà này; after: nhà phải có trước.
 * cost: hệ số nhân chi phí và thời gian so với nhà chính cùng cấp. size: số ô chiếm mỗi chiều trong trại.
 * at: chỗ gợi ý khi dựng. */
export const BUILDING: Record<Building, { name: string; opens: number; after?: Building; cost: number; size: number; at: readonly [number, number]; use: string }> = {
  nha_chinh: { name: "Lều Thủ Lĩnh", opens: 1, cost: 1, size: 4, at: [8, 7], use: "Quyết định số đạo quân, sức chứa mỗi đạo và chỗ ở của dân." },
  tuong: { name: "Hàng Rào Cọc", opens: 1, after: "xuong_go", cost: 0.4, size: 4, at: [8, 16], use: "Bảo vệ trại. Lều Thủ Lĩnh luôn cần rào cấp liền trước." },
  ruong: { name: "Bãi Hái Lượm", opens: 1, cost: 0.1, size: 3, at: [1, 1], use: "Cho thức ăn đều đặn, cả khi bạn thoát game." },
  xuong_go: { name: "Bãi Đốn Gỗ", opens: 1, after: "ruong", cost: 0.1, size: 3, at: [5, 1], use: "Cho gỗ đều đặn, cả khi bạn thoát game." },
  mo_da: { name: "Bãi Đá", opens: 3, after: "xuong_go", cost: 0.1, size: 3, at: [12, 1], use: "Cho đá đều đặn. Đá cần từ cấp 5 trở lên." },
  mo_quang: { name: "Hố Đá Lửa", opens: 10, after: "hoc_vien", cost: 0.1, size: 3, at: [16, 1], use: "Cho đá lửa, dùng luyện lính bậc 3 trở lên." },
  trai_bo: { name: "Bãi Tập Giáo", opens: 2, after: "ruong", cost: 0.25, size: 3, at: [1, 12], use: "Luyện lính bộ. Cấp càng cao, mỗi mẻ càng nhiều lính." },
  trai_cung: { name: "Bãi Tập Ném", opens: 6, after: "trai_bo", cost: 0.25, size: 3, at: [16, 12], use: "Luyện lính bắn và ném." },
  trai_ky: { name: "Bãi Thuần Thú", opens: 8, after: "trai_cung", cost: 0.25, size: 3, at: [16, 8], use: "Luyện lính cưỡi thú." },
  benh_xa: { name: "Lều Lá Thuốc", opens: 3, after: "trai_bo", cost: 0.2, size: 3, at: [1, 8], use: "Chỗ nằm cho lính bị thương sau trận." },
  kho: { name: "Hố Trữ", opens: 7, after: "mo_da", cost: 0.15, size: 3, at: [1, 5], use: "Phần của cải không ai cướp được khi có đánh nhau giữa người chơi." },
  hoc_vien: { name: "Vòng Kể Chuyện", opens: 5, after: "benh_xa", cost: 0.5, size: 3, at: [16, 5], use: "Học bậc lính mới và cách thu thập giỏi hơn." },
  nha_lien_minh: { name: "Lửa Hội", opens: 4, after: "tuong", cost: 0.15, size: 3, at: [4, 16], use: "Nơi gặp gỡ đồng minh. Bấm nút Liên minh ở cuối màn hình để lập hoặc vào liên minh." },
  dai_tuong: { name: "Đá Khắc Tên", opens: 9, after: "trai_ky", cost: 0.15, size: 3, at: [13, 16], use: "Nơi rèn tướng. Dùng được khi có hệ thống tướng ở bước sau." },
};
/** Nhà phụ mà Lều Thủ Lĩnh cần để lên từng cấp, ngoài Hàng Rào Cọc ở cấp liền trước: [nhà, cấp]. */
export const MAIN_NEEDS: Partial<Record<number, readonly [Building, number]>> = {
  2: ["ruong", 1], 3: ["trai_bo", 2], 4: ["benh_xa", 3], 5: ["nha_lien_minh", 3], 6: ["hoc_vien", 5],
  7: ["trai_cung", 3], 8: ["kho", 3], 9: ["trai_ky", 3], 10: ["dai_tuong", 3], 11: ["benh_xa", 10],
  12: ["hoc_vien", 11], 13: ["trai_bo", 12], 14: ["kho", 13], 15: ["trai_cung", 14], 16: ["nha_lien_minh", 15],
  17: ["hoc_vien", 16], 18: ["trai_ky", 17], 19: ["benh_xa", 18], 20: ["dai_tuong", 19], 21: ["trai_bo", 20],
  22: ["hoc_vien", 21], 23: ["trai_cung", 22], 24: ["kho", 23], 25: ["trai_ky", 24],
};
/** Dựng một nhà mới tốn như nhau cho mọi nhà. */
export const NEW_BUILDING = { cost: { luong: 50, go: 150 } as Partial<Bag>, seconds: 10 } as const;
/** Xây hoặc học còn dưới chừng này phút thì chạm là xong, không tốn gì. Không áp dụng cho nhà mới dựng, để thấy cảnh dựng. */
export const FREE_FINISH_MINUTES = 5;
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

/**
 * Chỉ số của một người lính hay một con thú ở bậc 1.
 * attack: tấn công mỗi đòn; rate: số đòn mỗi nhịp; armor: giáp; pierce: xuyên giáp, trừ thẳng vào giáp của đối thủ; hp: máu.
 */
export interface CombatStats { attack: number; rate: number; armor: number; pierce: number; hp: number }

interface BranchInfo extends CombatStats {
  name: string; at: Barracks; speed: number;
  beats: readonly Branch[]; strong: readonly Ground[]; weak: readonly Ground[];
  /** Hợp hay kỵ mùa Xuân. */
  spring: -1 | 0 | 1;
}
export const BRANCH: Record<Branch, BranchInfo> = {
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
/** Cấp trại để mở binh chủng thứ nhất, hai, ba, tư của trại đó. */
export const BRANCH_UNLOCK = [1, 4, 8, 12] as const;

export const TIERS = [1, 2, 3, 4, 5] as const;
export type Tier = (typeof TIERS)[number];
/** Chi phí luyện một lính theo bậc. stat: hệ số nhân tấn công, giáp, xuyên giáp và máu, không nhân tốc độ đánh; power: điểm lực chiến. food cũng là số gỗ. academy: cấp Vòng Kể Chuyện để học bậc này; study, studyTime: hệ số chi phí và thời gian so với nhà chính cùng cấp đó. */
export const TIER: Record<Tier, { food: number; flint: number; seconds: number; power: number; stat: number; main: number; academy: number; study: number; studyTime: number; name: string }> = {
  1: { food: 50, flint: 0, seconds: 2, power: 1, stat: 1, main: 1, academy: 0, study: 0, studyTime: 0, name: "" },
  2: { food: 90, flint: 0, seconds: 4, power: 2, stat: 1.3, main: 6, academy: 5, study: 1, studyTime: 1, name: "Ghè đá" },
  3: { food: 150, flint: 10, seconds: 8, power: 3, stat: 1.6, main: 12, academy: 11, study: 1.5, studyTime: 1, name: "Gắn cán" },
  4: { food: 240, flint: 25, seconds: 12, power: 5, stat: 1.95, main: 17, academy: 16, study: 2, studyTime: 1.25, name: "Keo nhựa cây" },
  5: { food: 360, flint: 60, seconds: 16, power: 7, stat: 2.3, main: 22, academy: 21, study: 2.5, studyTime: 1.5, name: "Mài đá" },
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
  hungryWeakness: 0.1,
  /** Hết thức ăn mà lính nhiều hơn dân: cứ demobHours giờ có demobShare số lính trong trại về làm dân, bậc thấp đi trước. */
  demobHours: 6, demobShare: 0.05,
  warnHours: [24, 12],
  rationHours: 48, holdHours: 12, starvedRetreatHours: 12,
} as const;

export const STAMINA = { max: 240, perHour: 10, perFight: 10 } as const;

// ------------------------------------------------------------------ Trận đánh

/**
 * beatSeconds: số giây mỗi nhịp khi đánh thú, gặp nhau ngoài đồng, đánh thành hay cửa ải. Trận dài nhất maxBeats nhịp.
 * Một đòn gây attack² / (attack + giáp còn lại sau khi trừ xuyên giáp). counter, ground, season cộng thêm vào sức đánh.
 */
export const BATTLE = { beatSeconds: { beast: 1.5, field: 3, siege: 5 }, maxBeats: 10, breakAt: 0.5, counter: 0.3, ground: 0.15, season: 0.05, branches: 3, wagonHeals: 0.1 } as const;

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
  oc_bun: { name: "Ốc bùn", like: "vach_da", sprite: "trai_oc", attack: 30, rate: 0.5, armor: 14, pierce: 2, hp: 400 },
  quan_reu: { name: "Quân rêu", like: "sao_vot", sprite: "trai_reu", attack: 20, rate: 1.2, armor: 2, pierce: 4, hp: 400 },
  cua_dat: { name: "Cua đất", like: "cuoi_mai", sprite: "cua_dat", attack: 44, rate: 0.5, armor: 10, pierce: 8, hp: 300 },
  thu_gio: { name: "Thú gió", like: "cuoi_gio", sprite: "thu_gio", attack: 17, rate: 2, armor: 0, pierce: 3, hp: 300 },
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
/** Mỏ cạn thì sau chừng này giờ, ngẫu nhiên trong khoảng, một mỏ cùng loại cùng cấp mọc ở chỗ khác trong cùng vùng. */
  nodeBackHours: [1, 3],
  /** Mỏ lấy dở mà chừng này giờ không ai tới thì cũng biến mất rồi mọc chỗ khác. */
  idleHours: 24,
  /** Bãi thức ăn bị hái quá mức này thì mọc lại chậm gấp overpickSlow lần. */
  overpickShare: 0.8, overpickSlow: 3,
  /** Mỏ mới cách mỏ khác, bầy thú khác và cột cờ ít nhất chừng này ô, và cách chỗ cũ ít nhất moveFar ô. */
  gap: 4, moveFar: 15,
} as const;

/** minutes: số phút để một đạo đầy nhặt đủ một chuyến, theo cấp Lều Thủ Lĩnh. Vòng thứ 1 đến 3 trong ngày được đủ, 4 đến 6 được 60%, sau đó 20%. */
export const GATHER = { minutes: [[5, 10], [10, 20], [15, 40], [20, 60], [25, 90]], rounds: [[3, 1], [6, 0.6], [Infinity, 0.2]] as const, resetHourVietnam: 5 } as const;

/** Ngày chơi, tính cả tốc độ chơi thử: nhanh gấp 10 thì lượt thu thập trong ngày cũng làm mới nhanh gấp 10. */
export const gameDay = (now: number, pace = 1) => Math.floor(((now + (7 - GATHER.resetHourVietnam) * 3_600_000) * pace) / 86_400_000);

export const tripMinutes = (mainLevel: number): number => GATHER.minutes.find(([last]) => mainLevel <= last)![1];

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

/** Mọi người bắt đầu với cùng một trại: chỉ có Lều Thủ Lĩnh, ít người cầm vũ khí và nguyên liệu tặng để dựng những nhà đầu tiên. */
export const START = {
  resources: { luong: 3_000, go: 3_000, da: 500, quang: 200 } as Bag,
  troops: { "vach_da:1": 50 } as Partial<Record<string, number>>,
  speedupMinutes: 10,
} as const;

/** Quà nhiệm vụ khi Lều Thủ Lĩnh lần đầu đạt từng cấp. Tới cấp 6 thì đủ cho mọi thứ cần để lên cấp kế, sau đó giảm dần để người chơi tự đi lấy. */
export const MAIN_GIFTS: Partial<Record<number, Partial<Bag>>> = {
  2: { luong: 2_000, go: 2_000 },
  3: { luong: 2_000, go: 2_200 },
  4: { luong: 3_200, go: 3_300, da: 1_200 },
  5: { luong: 7_500, go: 7_500, da: 3_100 },
  6: { luong: 8_700, go: 8_800, da: 4_200 },
  7: { luong: 5_800, go: 5_800, da: 2_900 },
  8: { luong: 6_500, go: 6_500, da: 3_200 },
  9: { luong: 10_500, go: 10_500, da: 5_100 },
};
