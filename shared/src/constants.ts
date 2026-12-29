import { supply } from "./supply.ts";
/** Một mảnh bản đồ 40 × 40 ô, đơn vị tải của client. */
export const CHUNK = 40;
/** Mây xám được mở theo khối 10 × 10 ô. */
export const FOG_CELL = 10;
/** Bán kính lục địa lúc mở máy chủ, tính bằng ô. Tâm lục địa là (0, 0). */
export const START_RADIUS = 680;

export const FACTIONS = ["lam_uoc", "thach_tran", "hai_dang", "ky_nguyen", "sa_lu"] as const;
export type Faction = (typeof FACTIONS)[number];
export const FACTION_NAME: Record<Faction, string> = {
  lam_uoc: "Lâm Ước",
  thach_tran: "Thạch Trấn",
  hai_dang: "Hải Đăng",
  ky_nguyen: "Kỵ Nguyên",
  sa_lu: "Sa Lữ",
};

/** Mỗi phe một phần năm vành ngoài. */
export function homeFaction(x: number, y: number): Faction {
  const turn = (Math.atan2(y, x) / (2 * Math.PI) + 1.25) % 1;
  return FACTIONS[Math.floor(turn * 5) % 5]!;
}

export type UnitKind = "army" | "scout" | "ferry";
export const UNIT_NAME: Record<UnitKind, string> = { army: "Đội quân", scout: "Trinh sát", ferry: "Thuyền Chở Quân" };

/**
 * Nhân vào tốc độ của mọi đội trên bản đồ. Tăng để bớt chờ đi đường, tương quan nhanh chậm giữa các binh chủng giữ nguyên.
 * Chơi thử nhanh thì quân đi nhanh thêm tối đa 2 lần, để mắt còn theo kịp.
 */
export const MARCH_SPEED = 1;
export const marchPace = (pace: number) => MARCH_SPEED * Math.min(2, pace) * supply().di_duong;
/** Tốc độ của đội quân ở đây chỉ dùng khi chưa biết binh chủng. Số trong thiết kế, chờ chơi thử để chỉnh. */
export const UNIT_STATS: Record<UnitKind, { speed: number; vision: number }> = {
  army: { speed: 1, vision: 12 },
  scout: { speed: 2, vision: 10 },
  ferry: { speed: 1.2, vision: 10 },
};
/** Vòng luôn nhìn thấy quanh trại, và vòng mây mở sẵn lúc mới vào game. */
export const CAMP_VISION = 30;
export const START_REVEAL = 60;

export const Tile = {
  Water: 0,
  Shore: 1,
  Grass: 2,
  Forest: 3,
  Stone: 4,
  Sand: 5,
  Frontier: 6,
  Drained: 7,
  Basin: 8,
  Mountain: 9,
  /** Cầu ván bắc qua eo nước: quân bộ đi trên, thuyền chui dưới. */
  Bridge: 10,
} as const;

export function isPassable(tile: number): boolean {
  return tile !== Tile.Water && tile !== Tile.Mountain;
}
/** Thuyền đi được trên nước và dưới cầu. */
export const isSailable = (tile: number): boolean => tile === Tile.Water || tile === Tile.Bridge;
export const SCOUTS = 2;

/** Chat, sổ trận, Nhật ký của người chơi và nhật ký hệ thống chỉ giữ chừng này ngày. */
export const LOG_KEEP_DAYS = 1;
