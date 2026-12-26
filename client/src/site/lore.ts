import type { Faction, Leader } from "@game/shared";

export const MOTTO: Record<Faction, string> = {
  lam_uoc: "Đất tự lành nếu người biết chờ.",
  thach_tran: "Cái gì xây được thì giữ được.",
  hai_dang: "Ai cũng cần một ngọn đèn để về.",
  ky_nguyen: "Đứng yên là chết.",
  sa_lu: "Quá khứ nằm dưới cát, đào lên là thấy.",
};
/** Thủ lĩnh biểu tượng của từng phe, chọn sẵn khi người chơi chọn phe. */
export const LEADER_OF: Record<Faction, Leader> = { lam_uoc: "kieu_thanh_moc", thach_tran: "do_thach_kien", hai_dang: "le_hai_trieu", ky_nguyen: "ma_phi_van", sa_lu: "sa_nhuoc_lan" };
/** Thứ tự đứng trong cảnh mở đầu, trái sang phải. */
export const LINE_UP: readonly Faction[] = ["lam_uoc", "ky_nguyen", "hai_dang", "thach_tran", "sa_lu"];
