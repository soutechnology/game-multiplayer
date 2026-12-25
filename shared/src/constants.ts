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

export type UnitKind = "army" | "scout";
export const UNIT_NAME: Record<UnitKind, string> = { army: "Đội quân", scout: "Trinh sát" };

/** Tốc độ và tầm nhìn đều là số tạm, chờ chơi thử để chỉnh. */
export const UNIT_STATS: Record<UnitKind, { speed: number; vision: number }> = {
  army: { speed: 1, vision: 12 },
  scout: { speed: 3, vision: 18 },
};
export const CAMP_VISION = 30;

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
} as const;

export function isPassable(tile: number): boolean {
  return tile !== Tile.Water && tile !== Tile.Mountain;
}
