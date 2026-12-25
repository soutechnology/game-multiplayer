import { DEED, DEEDS, DEFAULT_CRAFT_RULES, DISASTER, RING, RINGS, ZONES, ZONE_NAME, type Zone, type Setting, type SettingKey } from "@game/shared";

export const SETTING_NAME: Record<SettingKey, string> = { bao_ve_nguoi_moi: "Bảo vệ người mới", ngay_mo_vung: "Ngày mở vùng", ngay_quan_vung: "Ngày học quân vùng", vien_tro: "Viện trợ đồng minh", nghe: "Nghề và Bậc Trại", thien_tai: "Thiên tai", goi_thien_tai: "Gọi thử thiên tai" };

const number = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
const exact = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 6 });
const percent = (n: number) => `${exact.format(n * 100)}%`;
export const days = (n: number) => `${number.format(n)} ngày`;

/** Ô trống là chưa nhập, không phải số 0. */
export const typed = (text: string) => (text.trim() === "" ? NaN : Number(text));

/** Nhập thẳng số ngày được lưu thành tối thiểu bằng tối đa. */
export const fixedDays = ({ minDays, maxDays }: Setting<"bao_ve_nguoi_moi">) => (minDays === maxDays ? minDays : null);

export const zoneTitle = (zone: Zone) => ZONE_NAME[zone].charAt(0).toUpperCase() + ZONE_NAME[zone].slice(1);
const sayRow = ({ loai, cap, bao_bien }: Setting<"thien_tai">["lich"][number]) =>
  `${loai === null ? "yên" : loai === "dien_tap" ? "diễn tập" : `${DISASTER[loai].name} ${ZONES.map((z) => cap[z]).join("-")}`}${bao_bien ? " + bão" : ""}`;

const SAY: { [K in SettingKey]: (value: Setting<K>) => string } = {
  bao_ve_nguoi_moi: (s) => fixedDays(s) !== null ? `Luôn ${days(s.minDays)}`
    : `${number.format(s.share * 100)}% tuổi máy chủ, tối thiểu ${days(s.minDays)}, ${s.maxDays === null ? "không có trần" : `tối đa ${days(s.maxDays)}`}`,
  ngay_quan_vung: (s) => `Từ ngày ${s.ngay}`,
  vien_tro: (s) => s.trips === 0 ? "Tắt" : `${number.format(s.trips)} chuyến mỗi ngày, hao ${number.format(s.fee * 100)}%, Bậc Trại ${s.marks} mới được gửi`,
  nghe: (s) => [
    `Tính đủ ${exact.format(s.daily)} điểm mỗi nghề mỗi ngày`, `giá Bậc Trại ${percent(s.markPoints)} điểm và ${percent(s.markCost)} tài nguyên`,
    ...DEEDS.filter((d) => s.points[d] !== DEFAULT_CRAFT_RULES.points[d]).map((d) => `${DEED[d].name.split(",")[0]!.toLowerCase()} ${exact.format(s.points[d])} điểm`),
  ].join(", "),
  thien_tai: (s) => `${s.bat ? "Bật" : "Tắt"}, mức ${number.format(s.muc * 100)}%, trần ${number.format(s.tran_chuyen)} chuyến và ${number.format(s.tran_linh * 100)}% lính, miễn ${days(s.mien_ngay)}. Lịch: ${s.lich.map((r, i) => `${i + 1}. ${sayRow(r)}`).join("; ")}`,
  goi_thien_tai: (s) => (s ? `${DISASTER[s.loai].name} cấp ${s.cap}` : "Chưa gọi"),
  ngay_mo_vung: (s) => RINGS.map((r) => `${RING[r].name} ngày ${s[r]}`).join(", "),
};
export const said = <K extends SettingKey>(key: K, value: Setting<NoInfer<K>>) => SAY[key](value);

/** Dòng nhỏ dưới ô nhập ngày mở. */
export const opensIn = (day: number, age: number, opened: string) => (!(day >= 1) ? "Hãy nhập số ngày" : age >= day - 1 ? opened : `Còn ${Math.ceil(day - 1 - age)} ngày nữa thì mở`);
