import { LEFT_NAME, itemName, whyName, type Holdings, type Item, type Left, type SuspicionLine } from "@game/shared";
import { num } from "./format.ts";

const list = (changes: Holdings) => (Object.entries(changes) as [Item, number][]).map(([item, by]) => `${num(by)} ${itemName(item).toLowerCase()}`).join(", ");

/** Bằng chứng của một dấu hiệu, viết thành câu. */
export function evidence(s: SuspicionLine): string {
  switch (s.kind) {
    case "so_khong_khop": return (Object.entries(s.facts.lech) as [keyof Left, { theo_so: number; thuc_te: number }][]).map(([key, { theo_so, thuc_te }]) => `${LEFT_NAME[key]}: theo sổ là ${num(theo_so)}, thực tế là ${num(thuc_te)}`).join(". ");
    case "tang_sai_cho": return `“${whyName(s.facts.viec)}” mà lại được thêm ${list(s.facts.tang)}.`;
    case "tang_qua_lon": return `“${whyName(s.facts.viec)}” một lần được ${list(s.facts.tang)}, bằng ${num(s.facts.so_chuyen)} chuyến đầy.`;
    case "don_cua": return `Đã đưa cho ${s.other?.name ?? "người khác"} ${num(s.facts.da_dua)} điểm tài nguyên trong ${num(s.facts.so_lan)} lần, chỉ nhận lại ${num(s.facts.nhan_lai)}.${s.facts.chung_mang ? " Hai tài khoản vào game từ cùng một mạng." : ""}`;
    case "choi_lien_tuc": return `Có bấm lệnh ở ${num(s.facts.so_nua_gio_co_bam_lenh)} trên 48 nửa giờ của một ngày đêm.`;
    case "bam_deu": return `${num(s.facts.phan_tram_deu)}% trong ${num(s.facts.so_lenh)} lệnh gần nhất cách nhau đúng ${s.facts.cach_nhau_giay.toLocaleString("vi-VN")} giây.`;
    case "goi_tin_hong": return `Hôm nay gửi ${num(s.facts.so_tin_hong_hom_nay)} tin sai dạng hoặc dồn quá nhanh.`;
    case "lenh_bi_tu_choi": return `Hôm nay ${num(s.facts.bi_tu_choi_hom_nay)} lệnh bị từ chối, ${num(s.facts.lenh_hom_nay)} lệnh được nhận.`;
    case "giau_nhanh": return `Hôm nay được ${num(s.facts.diem_hom_nay)} điểm tài nguyên, người ở giữa trong ${num(s.facts.so_nguoi_so_sanh)} người cùng cỡ trại được ${num(s.facts.nguoi_o_giua)}.`;
  }
}
