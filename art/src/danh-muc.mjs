// Danh mục: nhóm -> { mã: [tên tiếng Việt, hàm vẽ] }
import { PHE, thanh, co, huyHieu } from './phe.mjs';
import { quan, dich, trum } from './quan.mjs';
import { moc, mo, traiQuai, canh } from './ban-do.mjs';
import { congTrinh } from './cong-trinh.mjs';
import { icon } from './giao-dien.mjs';
import { quanDa, congTrinhDa, moDa, danThu } from './do-da.mjs';
import { iconDa } from './bieu-tuong-da.mjs';
import { quanVung, thuyen, iconVai, TEN_VUNG } from './quan-vung.mjs';
import { may } from './may.mjs';
const K = Object.keys(PHE), bac = ['', 'trại', 'trấn', 'thành lớn'];
const TEN = {
  bo_binh: 'Bộ binh', cung_thu: 'Cung thủ', ky_binh: 'Kỵ binh', vai_phong: 'Vại phóng (công thành)', hau_can: 'Xe hậu cần',
  quan_reu: 'Quân rêu', ve_canh: 'Vệ canh đá', oc_bun: 'Ốc bùn', tuong_canh_nut: 'Tượng Canh Nứt', co_muoi: 'Cò Muối', cua_ganh_cho: 'Cua Gánh Chợ', song_tuong_bun: 'Song Tướng Bùn', nguoi_giu_day: 'Người Giữ Đáy',
  thap_trieu_trong: 'Tháp Triều, quân rêu giữ', cua_ai_dong: 'Cửa ải đóng', cua_ai_mo: 'Cửa ải mở', cua_day: 'Cửa Đáy', bia_loi_the: 'Bia lời thề', pho_chim: 'Phố chìm', tram_doi_thanh: 'Trạm Dời Thành', trai_tien_phuong: 'Trại tiền phương', kho_co: 'Kho cổ', duong_co: 'Đường Cổ',
  mo_luong: 'Ruộng lương', mo_go: 'Bãi gỗ', mo_da: 'Mỏ đá', mo_quang: 'Mỏ quặng', trai_oc: 'Trại ốc bùn', trai_reu: 'Trại quân rêu', trai_ve_canh: 'Trại vệ canh',
  rung_1: 'Cây búp', rung_2: 'Cây tán đôi', rung_3: 'Mầm hoa', da_1: 'Tảng đá', da_2: 'Đá chồng', da_3: 'Rêu tím', ben_1: 'Cây cuộn', ben_2: 'Lau nước', ben_3: 'Thuyền cũ', co_1: 'Cỏ gió', co_2: 'Cây ngả gió', co_3: 'Hoa đồng', cat_1: 'Vòm cát', cat_2: 'Cây bầu nước', cat_3: 'Cồn cát', bien_1: 'Cây chết ngập', bien_2: 'Cột vỡ', bien_3: 'Bụi khô', day_1: 'San hô lớn', day_2: 'San hô hồng', day_3: 'San hô ống', day_4: 'Vỏ ốc', day_5: 'Vỏ sò', ron_1: 'Trụ nứt', ron_2: 'Tảo xoắn', ron_3: 'Nấm nước', nui_da: 'Núi đá', nui_dat: 'Núi đất', nui_day: 'Núi đáy',
  nha_chinh: 'Nhà chính', tuong: 'Tường thành', hoc_vien: 'Học viện', trai_bo: 'Trại bộ binh', trai_cung: 'Trại cung thủ', trai_ky: 'Trại kỵ binh', benh_xa: 'Bệnh xá', kho: 'Kho', nha_lien_minh: 'Nhà liên minh', dai_tuong: 'Đài tướng', ruong: 'Ruộng', xuong_go: 'Xưởng gỗ',
  luong: 'Lương', go: 'Gỗ', da: 'Đá', quang: 'Quặng', muoi_co: 'Muối Cổ', diem_trieu: 'Điểm Triều', suc_ben: 'Sức Bền', tan_cong: 'Tấn công', phong_thu: 'Phòng thủ', toc_do: 'Tốc độ', hoi_quan: 'Hồi quân', do_tham: 'Do thám', hanh_quan: 'Hành quân', ban_do: 'Bản đồ', lien_minh: 'Liên minh', chat: 'Trò chuyện', nhiem_vu: 'Nhiệm vụ', thu: 'Thư', cai_dat: 'Cài đặt', xay_dung: 'Xây dựng', nang_cap: 'Nâng cấp', thoi_gian: 'Thời gian', kinh_nghiem: 'Kinh nghiệm', tho_xay: 'Thợ xây', khoa: 'Khóa', trum: 'Trùm', kho_do: 'Kho đồ', dong: 'Đóng', tro_choi: 'Trò chơi',
};
// Tên mùa 1, trùng ten_mua_1 trong bảng cân bằng và ten trong chien-tranh.json
const TEN_DA = { vach_da: 'Vách Da', sao_vot: 'Sào Vót', loi_bun: 'Lội Bùn', bay_ho: 'Bẫy Hố', cung_bup: 'Cung Búp', lao_day: 'Lao Dây', quang_lua: 'Quăng Lửa', cuoi_gio: 'Cưỡi Gió', cuoi_mai: 'Cưỡi Mai', keo_luy: 'Kéo Lũy',
  nha_chinh: 'Lều Thủ Lĩnh', tuong: 'Hàng Rào Trại', ruong: 'Bãi Hái Lượm', xuong_go: 'Bãi Đốn Gỗ', mo_da: 'Bãi Đá', mo_quang: 'Hố Đá Lửa', trai_bo: 'Bãi Tập Giáo', trai_cung: 'Bãi Tập Ném', trai_ky: 'Bãi Thuần Thú', benh_xa: 'Lều Lá Thuốc', kho: 'Hố Trữ', nha_lien_minh: 'Lửa Hội', dai_tuong: 'Đá Khắc Tên', hoc_vien: 'Vòng Kể Chuyện', ap: 'Trại Con',
  mo_luong: 'Bãi hái lượm', thu_gio: 'Thú gió', cua_dat: 'Cua đất', luong: 'Thức ăn', quang: 'Đá lửa', mua_xuan: 'Mùa xuân', mua_ha: 'Mùa hạ', mua_thu: 'Mùa thu', mua_dong: 'Mùa đông', tt_giong_set: 'Giông sét', tt_lu_tuyet_tan: 'Lũ tuyết tan', tt_ret_muon: 'Rét muộn', tt_sat_lo: 'Sạt lở', tt_mua_dam: 'Mưa dầm', benh: 'Bệnh tật', kham_pha: 'Khám phá', hiep_dinh: 'Hiệp định', giao_thuong: 'Giao thương', dau_hang: 'Đầu hàng' };
for (const i of [1, 2, 3, 4]) TEN_DA['may_' + i] = 'Mây che, kiểu ' + i;
for (const i of [1, 2, 3, 4, 5, 6]) TEN_DA['may_tan_' + i] = 'Mây tan, khung ' + i;
for (const k of K) TEN['thap_trieu_' + k] = 'Tháp Triều, ' + PHE[k].ten;
const g = (o, tien = '', T = {}) => Object.fromEntries(Object.entries(o).map(([k, f]) => [tien + k, [T[k] || TEN[k] || k, f]]));
const chi = (o, ks) => Object.fromEntries(Object.entries(o).filter(([k]) => ks.includes(k)));
const linh = (o, tien, T) => Object.fromEntries(K.flatMap(k => Object.entries(o).map(([q, f]) => [`${tien}${q}_${k}`, [`${T[q]}, ${PHE[k].ten}`, () => f(PHE[k].mau, k)]])));
const thanhCua = (ks, tien, da) => Object.fromEntries(ks.flatMap(k => [1, 2, 3].map(c => [`${tien}thanh_${k}_${c}`, [`${PHE[k].ten}, ${bac[c]}`, () => thanh(k, c, da)]])));
export const DANH_MUC = {
  // ---- Mùa 1, thời đồ đá
  thanh: thanhCua(K, '', true), quan: linh(quanDa, '', TEN_DA), quan_vung: linh(quanVung, '', TEN_VUNG), thuyen: linh(thuyen, '', TEN_VUNG), thu: g(danThu, '', TEN_DA), may: g(may, '', TEN_DA),
  dich: g(dich), trum: g(trum, 'trum_'), moc: g(moc), mo: g({ ...mo, ...moDa }, '', TEN_DA), trai: g(traiQuai), canh: g(canh),
  cong_trinh: g(congTrinhDa, 'ct_', TEN_DA), icon: g({ ...icon, ...iconDa, ...iconVai }, 'icon_', { ...TEN_DA, ...TEN_VUNG }),
  phe: Object.fromEntries(K.flatMap(k => [[`huy_hieu_${k}`, [`Huy hiệu ${PHE[k].ten}`, () => huyHieu(k)]], [`co_${k}`, [`Cờ ${PHE[k].ten}`, () => co(k)]]])),
  // ---- Để dành cho các thời đại sau
  sau_thanh: thanhCua(['hai_dang', 'ky_nguyen'], 'sau_', false), sau_quan: linh(quan, 'sau_', TEN), sau_cong_trinh: g(congTrinh, 'sau_ct_'), sau_mo: g(chi(mo, Object.keys(moDa)), 'sau_'), sau_icon: g(chi(icon, Object.keys(iconDa)), 'sau_icon_'),
};
// Mỗi gói là một tấm atlas nạp riêng. thoi_dai_sau không cần nạp trong mùa 1.
export const GOI = { ban_do: ['thanh', 'moc', 'mo', 'trai', 'canh', 'phe'], quan: ['quan', 'dich', 'thu'], quan_vung: ['quan_vung', 'thuyen'], may: ['may'], trum: ['trum'], trong_thanh: ['cong_trinh'], icon: ['icon'], thoi_dai_sau: ['sau_thanh', 'sau_quan', 'sau_cong_trinh', 'sau_mo', 'sau_icon'] };
