import { DEED, DEEDS, DEFAULT_CRAFT_RULES, RING, RINGS, type Setting, type SettingKey } from "@game/shared";

export const SETTING_NAME: Record<SettingKey, string> = { bao_ve_nguoi_moi: "Bảo vệ người mới", ngay_mo_vung: "Ngày mở vùng", ngay_quan_vung: "Ngày học quân vùng", vien_tro: "Viện trợ đồng minh", nghe: "Nghề và Bậc Trại" };

const number = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
const exact = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 6 });
const percent = (n: number) => `${exact.format(n * 100)}%`;
export const days = (n: number) => `${number.format(n)} ngày`;

/** Ô trống là chưa nhập, không phải số 0. */
export const typed = (text: string) => (text.trim() === "" ? NaN : Number(text));

/** Nhập thẳng số ngày được lưu thành tối thiểu bằng tối đa. */
export const fixedDays = ({ minDays, maxDays }: Setting<"bao_ve_nguoi_moi">) => (minDays === maxDays ? minDays : null);

const SAY: { [K in SettingKey]: (value: Setting<K>) => string } = {
  bao_ve_nguoi_moi: (s) => fixedDays(s) !== null ? `Luôn ${days(s.minDays)}`
    : `${number.format(s.share * 100)}% tuổi máy chủ, tối thiểu ${days(s.minDays)}, ${s.maxDays === null ? "không có trần" : `tối đa ${days(s.maxDays)}`}`,
  ngay_quan_vung: (s) => `Từ ngày ${s.ngay}`,
  vien_tro: (s) => s.trips === 0 ? "Tắt" : `${number.format(s.trips)} chuyến mỗi ngày, hao ${number.format(s.fee * 100)}%, Bậc Trại ${s.marks} mới được gửi`,
  nghe: (s) => [
    `Tính đủ ${exact.format(s.daily)} điểm mỗi nghề mỗi ngày`, `giá Bậc Trại ${percent(s.markPoints)} điểm và ${percent(s.markCost)} tài nguyên`,
    ...DEEDS.filter((d) => s.points[d] !== DEFAULT_CRAFT_RULES.points[d]).map((d) => `${DEED[d].name.split(",")[0]!.toLowerCase()} ${exact.format(s.points[d])} điểm`),
  ].join(", "),
  ngay_mo_vung: (s) => RINGS.map((r) => `${RING[r].name} ngày ${s[r]}`).join(", "),
};
export const said = <K extends SettingKey>(key: K, value: Setting<NoInfer<K>>) => SAY[key](value);

/** Dòng nhỏ dưới ô nhập ngày mở. */
export const opensIn = (day: number, age: number, opened: string) => (!(day >= 1) ? "Hãy nhập số ngày" : age >= day - 1 ? opened : `Còn ${Math.ceil(day - 1 - age)} ngày nữa thì mở`);
