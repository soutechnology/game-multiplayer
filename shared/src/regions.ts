import { FLYER, GROUND_OF, REGIONAL, SHIP, SITES, isFlyer, isRegional, isShip, type Ground, type Source, type Troop } from "./balance.ts";
import { FACTIONS, Tile } from "./constants.ts";

/** Mỗi vùng có một loại đất và một đặc sản. Các vùng cùng loại đất dùng thay đặc sản cho nhau được. */
export const REGION = {
  moc_khe: { name: "Rừng Mộc Khê", land: "rung", special: "Nhựa cây dính" },
  thach_ban: { name: "Cao nguyên Thạch Bàn", land: "doi_nui", special: "Đá phiến nhẹ" },
  vinh_hai_dang: { name: "Vịnh Hải Đăng", land: "ven_nuoc", special: "Gỗ nổi" },
  gio_ngua: { name: "Đồng cỏ Gió Ngựa", land: "dong_co", special: "Lông bờm" },
  gio_kho: { name: "Sa mạc Gió Khô", land: "cat", special: "Cát mịn" },
  co_thu: { name: "Đầm Cổ Thụ", land: "dam_bun", special: "Bùn đen" },
  suong_lam: { name: "Đồi Sương Lam", land: "rung", special: "Rêu tỏa sương" },
  bua_roi: { name: "Hẻm Búa Rơi", land: "doi_nui", special: "Đá tròn" },
  co_dong: { name: "Mỏ Cổ Đồng", land: "doi_nui", special: "Đồng thô" },
  song_muoi: { name: "Cửa Sông Muối", land: "ven_nuoc", special: "Muối hạt" },
  tau_dam: { name: "Bến Tàu Đắm", land: "ven_nuoc", special: "Ván thuyền cổ" },
  vo_da: { name: "Thung Vó Đá", land: "dong_co", special: "Sừng thú" },
  co_rach: { name: "Đồi Cờ Rách", land: "dong_co", special: "Vải cờ cũ" },
  oc_dao_cam: { name: "Ốc Đảo Câm", land: "cat", special: "Sậy hút tiếng" },
  cat_lun: { name: "Lũy Cát Lún", land: "cat", special: "Đất sét dẻo" },
  rung_san_ho: { name: "Rừng San Hô", land: "san_ho", special: "San hô nhọn" },
  guong_sot: { name: "Hồ Gương Sót", land: "ven_nuoc", special: "Vỏ trai bóng" },
  dong_vo_oc: { name: "Đồng Vỏ Ốc", land: "san_ho", special: "Vỏ ốc lớn" },
  gio_man: { name: "Vực Gió Mặn", land: "doi_nui", special: "Xương cánh" },
  pho_chim: { name: "Phố Chìm", land: "dam_bun", special: "Chuông gốm" },
  ron_nuoc: { name: "Rốn Nước", land: "ron", special: null },
} as const satisfies Record<string, { name: string; land: Ground; special: string | null }>;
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

/** Nơi ra đặc sản: một vùng, hoặc ngoài biển. */
export type SpecialFrom = Region | "bien";
export const SEA_SPECIAL = "Xương cá lớn";
export const specialName = (from: SpecialFrom): string | null => (from === "bien" ? SEA_SPECIAL : REGION[from].special);
export const originName = (from: SpecialFrom): string => (from === "bien" ? "các bãi cá" : REGION[from].name);
/** Loại quân này tốn đặc sản của loại đất nào, null là không tốn. */
export const needsOf = (troop: Troop): Source | null => (isRegional(troop) ? REGIONAL[troop].land : isShip(troop) ? SHIP[troop].needs : isFlyer(troop) ? FLYER[troop].needs : null);
/** Những nơi có đặc sản dùng được cho một loại quân. Gọi Triều dùng đặc sản của bất kỳ vùng đáy cạn nào. */
export function specialsFor(troop: Troop): SpecialFrom[] {
  const needs = needsOf(troop);
  if (needs === null) return [];
  if (needs === "bien") return ["bien"];
  return troop === "goi_trieu" ? [...DRAINED] : REGIONS.filter((r) => REGION[r].land === needs && REGION[r].special);
}
