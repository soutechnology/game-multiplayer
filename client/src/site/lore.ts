import type { Faction, Leader } from "@game/shared";

/** Thủ lĩnh biểu tượng của từng phe, chọn sẵn khi người chơi chọn phe. */
export const LEADER_OF: Record<Faction, Leader> = { lam_uoc: "kieu_thanh_moc", thach_tran: "do_thach_kien", hai_dang: "le_hai_trieu", ky_nguyen: "ma_phi_van", sa_lu: "sa_nhuoc_lan" };
/** Thứ tự đứng trong cảnh mở đầu, trái sang phải. */
export const LINE_UP: readonly Faction[] = ["lam_uoc", "ky_nguyen", "hai_dang", "thach_tran", "sa_lu"];
