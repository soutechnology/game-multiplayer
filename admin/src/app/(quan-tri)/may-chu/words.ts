import { RESOURCES, RESOURCE_NAME, PASS_NAME, BOSS, BOSSES, BOSS_RULE, DEED, DEEDS, DEFAULT_CRAFT_RULES, DISASTER, DISASTERS, EVENT_GOAL, FACTIONS, FACTION_NAME, RING, RINGS, SPIRAL, ZONES, ZONE_NAME, type Zone, type Setting, type SettingKey } from "@game/shared";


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
  quang_cao: (s) => `${s.bat ? "Bật" : "Tắt"}, ${s.toi_da_ngay} lượt mỗi ngày, cách nhau ${s.cach_phut} phút. Đặt lại nét riêng tốn ${s.gia_dat_lai} Lửa Thiêng. Mỗi lượt: ${s.lua} Lửa Thiêng; ${RESOURCES.map((r) => `${RESOURCE_NAME[r].toLowerCase()} ${s.san_xuat[r]} phút sản lượng, ít nhất ${number.format(s.toi_thieu[r])}`).join("; ")}`,
  ngay_quan_vung: (s) => `Từ ngày ${s.ngay}`,
  vien_tro: (s) => s.trips === 0 ? "Tắt" : `${number.format(s.trips)} chuyến mỗi ngày, hao ${number.format(s.fee * 100)}%, Bậc Trại ${s.marks} mới được gửi`,
  cho: (s) => `Phí chợ ${percent(s.phi)}`,
  lien_minh: (s) => `Liên minh hưởng ${percent(s.phan)} tài nguyên khai thác trên đất mình`,
  tai_nguyen: (s) => `Sản xuất ${RESOURCES.map((r) => `${RESOURCE_NAME[r].toLowerCase()} ${percent(s.san_xuat[r])}`).join(", ")}; khai thác ${percent(s.khai_thac)}; phần thưởng ${percent(s.thuong)}; quà người mới ${percent(s.khoi_dau)}; tốc độ đi đường ${percent(s.di_duong)}; giường doanh trại ${percent(s.giuong_trai)}, lành ${percent(s.chua_trai)}; mất sức khi đi ${percent(s.met_di)}, hồi sức ${percent(s.hoi_suc)}; tầm cứu ${percent(s.tam_cuu)}`,
  nghe: (s) => [
    `Tính đủ ${exact.format(s.daily)} điểm mỗi nghề mỗi ngày`, `giá Bậc Trại ${percent(s.markPoints)} điểm và ${percent(s.markCost)} tài nguyên`,
    ...DEEDS.filter((d) => s.points[d] !== DEFAULT_CRAFT_RULES.points[d]).map((d) => `${DEED[d].name.split(",")[0]!.toLowerCase()} ${exact.format(s.points[d])} điểm`),
  ].join(", "),
  su_kien: (s) => `${s.bat ? "Bật" : "Tắt"}, săn kho ${s.hang_ngay.bat ? percent(s.hang_ngay.he_so) : "tắt"}, trần mỗi tuần ${number.format(s.tran.chuyen)} chuyến, ${s.tran.phut} phút, ${s.tran.manh} mảnh. ${s.danh_sach.map((e) => `${e.ten}${e.bat ? "" : " (tắt)"}: ${EVENT_GOAL[e.viec].todo(exact.format(e.moc)).toLowerCase()}, ngày ${e.ngay} kéo dài ${e.so_ngay} ngày, thưởng ${number.format(e.chuyen)} chuyến ${e.phut} phút ${e.manh} mảnh`).join("; ")}`,
  thien_tai: (s) => `${s.bat ? "Bật" : "Tắt"}, mức ${number.format(s.muc * 100)}%, trần ${number.format(s.tran_chuyen)} chuyến và ${number.format(s.tran_linh * 100)}% lính, miễn ${days(s.mien_ngay)}. Lịch: ${s.lich.map((r, i) => `${i + 1}. ${sayRow(r)}`).join("; ")}`,
  vong_xoay: (s) => [
    s.bat ? "Bật" : "Tắt", `lương hồi ${exact.format(s.hoi.luong)}, sức khỏe hồi ${exact.format(s.hoi.khoe)}`, `giúp tối đa ${exact.format(s.giup.luong)} và ${exact.format(s.giup.khoe)}`,
    `hái quá tay ${exact.format(s.hai_qua_tay)}, đói ${exact.format(s.doi.luong)} và ${exact.format(s.doi.khoe)}, lây ${exact.format(s.lay)}, ốm ${percent(s.om)}, Nai Rêu ${exact.format(s.nai)}`,
    `${s.doan} đoàn mỗi ngày, ${percent(s.cuop)} thành cướp`, `phòng chung đỡ ${percent(s.giam_phong)}`,
    `trừ ${DISASTERS.map((d) => `${DISASTER[d].name} ${exact.format(s.trung[d].luong)}/${exact.format(s.trung[d].khoe)}`).join(", ")}`,
    `lịch ${FACTIONS.map((f) => `${FACTION_NAME[f]}: ${s.lich_nha[f].map((r) => `${r.tuan}. ${DISASTER[r.loai].name} ${r.cap}`).join(", ") || "yên"}`).join("; ")}`,
  ].join(". "),
  trum: (s) => `${s.bat ? "Bật" : "Tắt"}, mở lúc ${s.gio.map((h) => `${h} giờ`).join(", ")}, trùm dạo ${s.gio_dao.map((h) => `${h} giờ`).join(", ") || "tắt"}, máu ${percent(s.mau)}, trang bị Tốt ${percent(s.ti_le.tot)}, Quý ${percent(s.ti_le.quy)}`,
  goi_trum: (s) => (s ? BOSS[s.trum].name : "Chưa gọi"),
  goi_thien_tai: (s) => (s ? `${DISASTER[s.loai].name} cấp ${s.cap}` : "Chưa gọi"),
  ngay_mo_vung: (s) => `Mùa dài ${s.mua} ngày, ${RINGS.map((r) => `${RING[r].name} ngày ${s[r]}`).join(", ")}`,
  cua_ai: (s) => `${s.bat ? "Bật" : "Tắt"}, ít nhất ${s.nguoi} người, ${s.khung_gio ? "theo Khung Giờ Chiến" : "công lúc nào cũng được"}, ${RINGS.map((r) => `${PASS_NAME[r]} ${number.format(s.phut[r])} phút`).join(", ")}`,
};
export const said = <K extends SettingKey>(key: K, value: Setting<NoInfer<K>>) => SAY[key](value);

/** Dòng nhỏ dưới ô nhập ngày mở. */
export const opensIn = (day: number, age: number, opened: string) => (!(day >= 1) ? "Hãy nhập số ngày" : age >= day - 1 ? opened : `Còn ${Math.ceil(day - 1 - age)} ngày nữa thì mở`);

/** Các nhóm trên trang cài đặt, theo thứ tự hiện. */
export const GROUPS = ["Người chơi", "Ngày mở", "Sự kiện"] as const;
export interface Page<K extends SettingKey> {
  name: string;
  group: (typeof GROUPS)[number];
  /** Một câu trong danh sách, rồi phần giải thích đầy đủ ở trang của mục. */
  short: string; about: string;
  /** Mục có nút bật tắt thì trả về đang bật hay không. */
  on?: (value: Setting<K>) => boolean;
  /** Số đang dùng, viết thật ngắn. */
  brief: (value: Setting<K>) => string;
  page?: undefined;
}
/** Việc gọi thử không có trang riêng, nằm trong trang của mục cùng loại. */
interface Call { name: string; page: PageKey }
export type PageKey = Exclude<SettingKey, "goi_thien_tai" | "goi_trum">;
type Pages = { [K in PageKey]: Page<K> };

export const PAGE: Pages = {
  bao_ve_nguoi_moi: {
    name: "Bảo vệ người mới", group: "Người chơi", short: "Bao nhiêu ngày đầu không ai đánh được trại của họ", brief: SAY.bao_ve_nguoi_moi,
    about: "Trong thời gian này không ai đánh được trại của họ. Tự đi đánh người khác thì mất bảo vệ ngay. Đổi ở đây chỉ tính cho người vào sau.",
  },
  tai_nguyen: {
    name: "Tài nguyên và đi đường", group: "Người chơi", short: "Nhận tài nguyên nhiều hay ít, quân đi nhanh hay chậm", brief: (s) => `Sản xuất ${[...new Set(RESOURCES.map((r) => percent(s.san_xuat[r])))].join(", ")}, thưởng ${percent(s.thuong)}, đi ${percent(s.di_duong)}`,
    about: "100% là số gốc của game, 70% là chỉ còn bảy phần. Giá xây và luyện giữ nguyên. Số mới áp dụng ngay, kể cả cho phần sản lượng chưa cộng của người đang vắng mặt. Tài nguyên đã có trong kho không bị trừ. Đội đang trên đường giữ tốc độ cũ cho tới khi tới nơi.",
  },
  quang_cao: {
    name: "Thưởng xem quảng cáo", group: "Người chơi", short: "Được gì, bao nhiêu, mấy lượt một ngày", on: (s) => s.bat, brief: (s) => `${s.toi_da_ngay} lượt mỗi ngày`,
    about: "Mỗi lượt nhận 1 Thẻ đổi tên, tài nguyên và Lửa Thiêng để đặt lại nét riêng của trại. Mặc định tắt: bật lên khi đã có tài khoản mạng quảng cáo, đã đặt AD_CALLBACK_SECRET cho máy chủ và đã gắn SDK vào web hay app.",
  },
  vien_tro: {
    name: "Viện trợ đồng minh", group: "Người chơi", short: "Mỗi ngày nhận được bao nhiêu hàng từ đồng minh", on: (s) => s.trips > 0, brief: (s) => `${number.format(s.trips)} chuyến mỗi ngày`,
    about: "Giới hạn này để chặn nick phụ nuôi nick chính. Một chuyến là số tài nguyên một đạo quân mang về được, tính theo Bậc Trại của người nhận.",
  },
  cho: {
    name: "Chợ rao vặt", group: "Người chơi", short: "Đổi hàng ở chợ thì mất bao nhiêu phí", brief: (s) => `Phí ${percent(s.phi)}`,
    about: "Phí trừ vào phần mỗi bên nhận. Trại có nét riêng Chợ nhỏ trả ít hơn 40%, người mang Dấu Bội Ước trả gấp đôi. Số mới áp dụng ngay, kể cả cho tin đang rao và hiệp định đang chạy.",
  },
  lien_minh: {
    name: "Đất liên minh", group: "Người chơi", short: "Liên minh được hưởng bao nhiêu từ việc khai thác", brief: (s) => `${number.format(s.phan * 100)}%`,
    about: "Thành viên khai thác ở bãi nằm trên đất liên minh thì kho liên minh được thêm phần này. Người khai thác vẫn mang về đủ. Đổi số chỉ tính cho chuyến về sau lúc đổi.",
  },
  nghe: {
    name: "Nghề và Bậc Trại", group: "Người chơi", short: "Lên nghề, lên Bậc Trại nhanh hay chậm", brief: (s) => `Cần ${percent(s.markPoints)} điểm, ${percent(s.markCost)} tài nguyên`,
    about: "Người chơi làm việc nào thì nghề đó được điểm, đủ điểm thì trại lên một Bậc Trại. Đổi số ở đây không làm mất cấp nghề hay điểm ai đang có.",
  },
  ngay_mo_vung: {
    name: "Lịch mùa", group: "Ngày mở", short: "Mùa dài mấy ngày, ngày nào mở ải vào vùng giữa", brief: (s) => `${s.mua} ngày, mở ${RINGS.map((r) => s[r]).join(", ")}`,
    about: "Trước ngày này không ai đưa quân vào được và chưa thấy mỏ lớn ở đó. Đáy cạn và Rốn Nước nằm dưới biển, tới ngày mở thì nước rút và đất lộ ra. Ngày 1 là mở ngay từ đầu. Đổi số ngày mùa giữa chừng thì có tác dụng ngay: hết mùa thì không công ải mới và ngừng phát cống, ải đã chiếm giữ nguyên. Game chưa tự làm lại từ đầu khi hết mùa.",
  },
  cua_ai: {
    name: "Cửa ải", group: "Ngày mở", short: "Hội phải công ải mới vào được vùng giữa, khó hay dễ", on: (s) => s.bat, brief: (s) => `${s.nguoi} người, ${RINGS.map((r) => s.phut[r]).join(", ")} phút`,
    about: "Tới ngày mở vùng, một hội còn phải công và chiếm ải thì cả phe mới vào được. Số người là số người ít nhất cùng đánh, thiếu thì cổng tự vá. Độ bền tính bằng số phút một đạo đầy phải đánh, ba đạo thì nhanh gấp ba. Đổi số thì có hiệu lực ngay, ải đã chiếm không đóng lại.",
  },
  ngay_quan_vung: {
    name: "Ngày học quân vùng", group: "Ngày mở", short: "Ngày nào bắt đầu học được quân riêng của từng vùng", brief: SAY.ngay_quan_vung,
    about: "Trước ngày này chưa ai học được quân riêng của từng vùng. Ngày 1 là học được ngay từ đầu.",
  },
  su_kien: {
    name: "Sự kiện theo mùa", group: "Sự kiện", short: "Lịch mùa Xuân, tạo sự kiện mới, trần thưởng mỗi tuần", on: (s) => s.bat, brief: (s) => `${s.danh_sach.filter((e) => e.bat).length} sự kiện`,
    about: "Người chơi làm đủ mốc trong những ngày sự kiện mở thì tự bấm nhận thưởng. Thưởng tính bằng chuyến nên trại lớn nhỏ đều nhận đúng phần. Trần mỗi tuần áp cho từng người, nên thêm bao nhiêu sự kiện cũng không vượt được. Chỉ việc làm trong lúc sự kiện đang mở mới được đếm.",
  },
  thien_tai: {
    name: "Thiên tai", group: "Sự kiện", short: "Lịch mười tuần, nặng hay nhẹ, gọi thử một đợt", on: (s) => s.bat, brief: (s) => `Mức ${number.format(s.muc * 100)}%`,
    about: "Mỗi tuần tối đa một đợt, ập tới từ 6 giờ sáng tới 6 giờ chiều thứ Tư, còi báo lúc 8 giờ tối thứ Ba. Còi đã kêu rồi thì đợt đó giữ nguyên, đổi lịch chỉ có tác dụng từ đợt sau. Tắt thì đợt đang chờ cũng thôi.",
  },
  vong_xoay: {
    name: "Đói, dịch và loạn", group: "Sự kiện", short: "Lương và sức khỏe của từng vùng lên xuống ra sao", on: (s) => s.bat, brief: (s) => `${s.doan} đoàn chạy đói mỗi ngày`,
    about: `Mỗi vùng có lương và sức khỏe từ 0 đến 100. Từ ${SPIRAL.good} là xanh, từ ${SPIRAL.poor} là vàng, dưới nữa là đỏ. Các mức cộng trừ tính cho mỗi ngày, lúc 5 giờ sáng.`,
  },
  trum: {
    name: "Trùm thứ Bảy", group: "Sự kiện", short: "Giờ mở, máu trùm, gọi thử một trùm", on: (s) => s.bat, brief: (s) => `${s.gio.join(", ")} giờ, máu ${percent(s.mau)}`,
    about: `Trùm tới vào thứ Bảy các tuần ${BOSSES.map((b) => BOSS[b].week).join(", ")}, báo trước ${BOSS_RULE.notice} phút. Trận đang diễn ra thì giữ nguyên, đổi ở đây chỉ có tác dụng từ lượt sau.`,
  },
};
export const SETTING: Pages & Record<Exclude<SettingKey, PageKey>, Call> = {
  ...PAGE, goi_thien_tai: { name: "Gọi thử thiên tai", page: "thien_tai" }, goi_trum: { name: "Gọi thử trùm", page: "trum" },
};
export const PAGES = Object.keys(PAGE) as PageKey[];
export const findPage = (text: string) => PAGES.find((k) => k === text);
export const pageOf = (key: SettingKey): PageKey => SETTING[key].page ?? (key as PageKey);
