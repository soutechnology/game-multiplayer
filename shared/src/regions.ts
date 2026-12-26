import { FLYER, GROUND_OF, REGIONAL, SHIP, SITES, isFlyer, isRegional, isShip, type Ground, type Source, type Troop, type Material } from "./balance.ts";
import { FACTIONS, Tile } from "./constants.ts";

/** Mỗi vùng có một loại đất. mix: trong 100 mỏ thường của vùng có bao nhiêu mỏ mỗi loại, thứ tự như RESOURCES. Vùng nào cũng có đủ bốn loại nhưng giàu một thứ. */
export const REGION = {
  moc_khe: { name: "Rừng Mộc Khê", land: "rung", mix: [42, 42, 9, 7] },
  thach_ban: { name: "Cao nguyên Thạch Bàn", land: "doi_nui", mix: [28, 16, 30, 26] },
  vinh_hai_dang: { name: "Vịnh Hải Đăng", land: "ven_nuoc", mix: [42, 38, 13, 7] },
  gio_ngua: { name: "Đồng cỏ Gió Ngựa", land: "dong_co", mix: [48, 25, 18, 9] },
  gio_kho: { name: "Sa mạc Gió Khô", land: "cat", mix: [22, 20, 38, 20] },
  co_thu: { name: "Đầm Cổ Thụ", land: "dam_bun", mix: [50, 32, 8, 10] },
  suong_lam: { name: "Đồi Sương Lam", land: "rung", mix: [32, 52, 10, 6] },
  bua_roi: { name: "Hẻm Búa Rơi", land: "doi_nui", mix: [15, 20, 45, 20] },
  co_dong: { name: "Mỏ Cổ Đồng", land: "doi_nui", mix: [25, 12, 25, 38] },
  song_muoi: { name: "Cửa Sông Muối", land: "ven_nuoc", mix: [55, 18, 16, 11] },
  tau_dam: { name: "Bến Tàu Đắm", land: "ven_nuoc", mix: [35, 45, 8, 12] },
  vo_da: { name: "Thung Vó Đá", land: "dong_co", mix: [52, 18, 18, 12] },
  co_rach: { name: "Đồi Cờ Rách", land: "dong_co", mix: [22, 28, 18, 32] },
  oc_dao_cam: { name: "Ốc Đảo Câm", land: "cat", mix: [48, 22, 22, 8] },
  cat_lun: { name: "Lũy Cát Lún", land: "cat", mix: [25, 15, 42, 18] },
  rung_san_ho: { name: "Rừng San Hô", land: "san_ho", mix: [30, 14, 42, 14] },
  guong_sot: { name: "Hồ Gương Sót", land: "ven_nuoc", mix: [52, 26, 10, 12] },
  dong_vo_oc: { name: "Đồng Vỏ Ốc", land: "san_ho", mix: [20, 26, 40, 14] },
  gio_man: { name: "Vực Gió Mặn", land: "doi_nui", mix: [20, 22, 22, 36] },
  pho_chim: { name: "Phố Chìm", land: "dam_bun", mix: [30, 46, 16, 8] },
  ron_nuoc: { name: "Rốn Nước", land: "ron", mix: [30, 25, 22, 23] },
} as const satisfies Record<string, { name: string; land: Ground; mix: readonly [number, number, number, number] }>;
export type Region = keyof typeof REGION;
export const REGIONS = Object.keys(REGION) as Region[];

/** Thứ tự theo FACTIONS. Biên viễn: nửa trái rồi nửa phải của mỗi phe. Đáy cạn nằm giữa một phe và phe kế bên phải. */
export const HOME: readonly Region[] = ["moc_khe", "thach_ban", "vinh_hai_dang", "gio_ngua", "gio_kho"];
export const FRONTIER: readonly Region[] = ["co_thu", "suong_lam", "bua_roi", "co_dong", "song_muoi", "tau_dam", "vo_da", "co_rach", "oc_dao_cam", "cat_lun"];
export const DRAINED: readonly Region[] = ["rung_san_ho", "guong_sot", "dong_vo_oc", "gio_man", "pho_chim"];

/** Bán kính ngoài của Rốn Nước và của Đáy cạn. */
export const CORE_RADIUS = 120;
export const DRAINED_RADIUS = 295;

/** Phần vòng tròn đã quay, từ 0 đến 1, cùng gốc với homeFaction. */
export const turnOf = (x: number, y: number) => (Math.atan2(y, x) / (2 * Math.PI) + 1.25) % 1;

export function regionAt(x: number, y: number): Region {
  const radius = Math.hypot(x, y);
  const turn = turnOf(x, y);
  const n = FACTIONS.length;
  if (radius >= SITES.homeRadius) return HOME[Math.floor(turn * n) % n]!;
  if (radius >= DRAINED_RADIUS) return FRONTIER[Math.floor(turn * n * 2) % (n * 2)]!;
  return radius >= CORE_RADIUS ? DRAINED[Math.floor(turn * n + n - 0.5) % n]! : "ron_nuoc";
}

/** Địa hình của một ô khi đánh nhau. Đất trơ ở vùng giữa theo loại đất của vùng, còn rừng, đá, bờ nước thì vẫn là chính nó. */
export function groundAt(tile: number | undefined, x: number, y: number): Ground | undefined {
  const bare = tile === Tile.Frontier || tile === Tile.Drained || tile === Tile.Basin;
  if (bare && Math.hypot(x, y) < SITES.homeRadius) return REGION[regionAt(x, y)].land;
  return tile === undefined ? undefined : GROUND_OF[tile];
}

/** Vật liệu của từng loại đất. Các vùng cùng loại đất có chung một thứ. Xương cá lớn chỉ có ngoài nước. */
export const LAND_MATERIAL: Record<Ground, Material | null> = {
  rung: "nhua_cay", doi_nui: "da_phien", ven_nuoc: "go_noi", dong_co: "sung_thu", cat: "cat_min", dam_bun: "bun_den", san_ho: "san_ho_nhon", ron: null,
};
export const regionMaterial = (region: Region): Material | null => LAND_MATERIAL[REGION[region].land];

/** Loại quân này tốn vật liệu của loại đất nào hay của biển, null là không tốn. */
export const needsOf = (troop: Troop): Source | null => (isRegional(troop) ? REGIONAL[troop].land : isShip(troop) ? SHIP[troop].needs : isFlyer(troop) ? FLYER[troop].needs : null);
/** Vật liệu để luyện một loại quân, null là không tốn. Gọi Triều sinh ở Rốn Nước, nơi không có vật liệu, nên dùng san hô của đáy cạn. */
export function troopMaterial(troop: Troop): Material | null {
  const from = needsOf(troop);
  return from && (from === "bien" ? "xuong_ca" : LAND_MATERIAL[from] ?? "san_ho_nhon");
}
/** Những vùng có vật liệu này. */
export const regionsWith = (material: Material): Region[] => REGIONS.filter((r) => regionMaterial(r) === material);
