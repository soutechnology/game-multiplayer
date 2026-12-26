import { LEFT_NAME, WATCH, itemName, whyName, type Holdings, type Item, type Left, type SuspicionLine } from "@game/shared";
import { num } from "./format.ts";

const list = (changes: Holdings) => (Object.entries(changes) as [Item, number][]).map(([item, by]) => `${num(by)} ${itemName(item).toLowerCase()}`).join(", ");

/** Bằng chứng của một dấu hiệu, viết thành câu. */
export function evidence(s: SuspicionLine): string {
  switch (s.kind) {
    case "so_khong_khop": return (Object.entries(s.facts.lech) as [keyof Left, { theo_so: number; thuc_te: number }][]).map(([key, { theo_so, thuc_te }]) => `${LEFT_NAME[key]}: theo sổ là ${num(theo_so)}, thực tế là ${num(thuc_te)}`).join(". ");
    case "tang_sai_cho": return `Việc “${whyName(s.facts.viec)}” không bao giờ cho thứ này, vậy mà được thêm ${list(s.facts.tang)}.`;
    case "tang_qua_lon": return `“${whyName(s.facts.viec)}” một lần được ${list(s.facts.tang)}, bằng ${num(s.facts.so_chuyen)} chuyến đầy.`;
    case "don_cua": return `Đưa của ${num(s.facts.so_lan)} lần cho ${s.other?.name ?? "người khác"}, ${s.facts.nhan_lai >= 1 ? "gần như không nhận lại" : "không nhận lại gì"}.${s.facts.chung_mang ? " Hai tài khoản vào game từ cùng một mạng." : ""}`;
    case "choi_lien_tuc": return `Trong 24 giờ, có tới ${(s.facts.so_nua_gio_co_bam_lenh / 2).toLocaleString("vi-VN")} giờ đang bấm lệnh, gần như không ngủ.`;
    case "bam_deu": return `${num(s.facts.phan_tram_deu)}% trong ${num(s.facts.so_lenh)} lệnh gần nhất cách nhau đúng ${s.facts.cach_nhau_giay.toLocaleString("vi-VN")} giây.`;
    case "goi_tin_hong": return `Hôm nay gửi ${num(s.facts.so_tin_hong_hom_nay)} tin sai dạng hoặc dồn quá nhanh.`;
    case "lenh_bi_tu_choi": return `Hôm nay ${num(s.facts.bi_tu_choi_hom_nay)} lệnh bị từ chối, ${num(s.facts.lenh_hom_nay)} lệnh được nhận.`;
    case "giau_nhanh": return `Hôm nay được ${num(s.facts.diem_hom_nay)} điểm tài nguyên, ${s.facts.nguoi_o_giua >= 1 ? `gấp ${num(s.facts.diem_hom_nay / s.facts.nguoi_o_giua)} lần` : "nhiều hơn hẳn"} mức thường của ${num(s.facts.so_nguoi_so_sanh)} người cùng cỡ trại.`;
  }
}

export interface Mark { label: string; value: number; text: string }
const hours = (halves: number) => `${(halves / 2).toLocaleString("vi-VN")} giờ`;
const mark = (label: string, value: number, text = num(value)): Mark => ({ label, value, text });

/** Hai con số đặt cạnh nhau để nhìn là thấy lệch: của người này trước, mức để so sau. */
export function compare(s: SuspicionLine): [Mark, Mark] {
  switch (s.kind) {
    case "so_khong_khop": {
      const [key, { theo_so, thuc_te }] = (Object.entries(s.facts.lech) as [keyof Left, { theo_so: number; thuc_te: number }][]).sort((a, b) => Math.abs(b[1].thuc_te - b[1].theo_so) - Math.abs(a[1].thuc_te - a[1].theo_so))[0]!;
      return [mark(`${LEFT_NAME[key]} đang có`, thuc_te), mark("Đáng lẽ phải có", theo_so)];
    }
    case "tang_sai_cho": return [mark("Được thêm", (Object.values(s.facts.tang) as number[]).reduce((a, b) => a + b, 0)), mark("Đáng lẽ được", 0)];
    case "tang_qua_lon": return [mark("Lần này được", s.facts.so_chuyen, `${num(s.facts.so_chuyen)} chuyến đầy`), mark("Mức bắt đầu báo", WATCH.trips, `${num(WATCH.trips)} chuyến đầy`)];
    case "don_cua": return [mark("Đã cho đi", s.facts.da_dua, `${num(s.facts.da_dua)} điểm`), mark("Nhận lại", s.facts.nhan_lai, `${num(s.facts.nhan_lai)} điểm`)];
    case "choi_lien_tuc": return [mark("Đang bấm lệnh", s.facts.so_nua_gio_co_bam_lenh, hours(s.facts.so_nua_gio_co_bam_lenh)), mark("Nghỉ", 48 - s.facts.so_nua_gio_co_bam_lenh, hours(48 - s.facts.so_nua_gio_co_bam_lenh))];
    case "bam_deu": return [mark("Lệnh cách đều nhau", s.facts.phan_tram_deu, `${num(s.facts.phan_tram_deu)}%`), mark("Lúc nhanh lúc chậm", 100 - s.facts.phan_tram_deu, `${num(100 - s.facts.phan_tram_deu)}%`)];
    case "goi_tin_hong": return [mark("Tin sai hôm nay", s.facts.so_tin_hong_hom_nay), mark("Mức bắt đầu báo", WATCH.broken)];
    case "lenh_bi_tu_choi": return [mark("Lệnh bị từ chối", s.facts.bi_tu_choi_hom_nay), mark("Lệnh được nhận", s.facts.lenh_hom_nay)];
    case "giau_nhanh": return [mark("Người này hôm nay", s.facts.diem_hom_nay, `${num(s.facts.diem_hom_nay)} điểm`), mark("Người cùng cỡ trại", s.facts.nguoi_o_giua, `${num(s.facts.nguoi_o_giua)} điểm`)];
  }
}
