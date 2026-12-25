// Danh mục: nhóm -> { mã: [tên tiếng Việt, hàm vẽ] }
import { PHE, thanh, co, huyHieu } from './phe.mjs';
import { quan, dich, trum } from './quan.mjs';
import { moc, mo, traiQuai, canh } from './ban-do.mjs';
import { congTrinh } from './cong-trinh.mjs';
import { icon } from './giao-dien.mjs';
const K = Object.keys(PHE), bac = ['', 'trại', 'trấn', 'thành lớn'];
const TEN = {
  bo_binh: 'Bộ binh', cung_thu: 'Cung thủ', ky_binh: 'Kỵ binh', vai_phong: 'Vại phóng (công thành)', hau_can: 'Xe hậu cần',
  quan_reu: 'Quân rêu', ve_canh: 'Vệ canh đá', oc_bun: 'Ốc bùn', tuong_canh_nut: 'Tượng Canh Nứt', co_muoi: 'Cò Muối', cua_ganh_cho: 'Cua Gánh Chợ', song_tuong_bun: 'Song Tướng Bùn', nguoi_giu_day: 'Người Giữ Đáy',
  thap_trieu_trong: 'Tháp Triều, quân rêu giữ', cua_ai_dong: 'Cửa ải đóng', cua_ai_mo: 'Cửa ải mở', cua_day: 'Cửa Đáy', bia_loi_the: 'Bia lời thề', pho_chim: 'Phố chìm', tram_doi_thanh: 'Trạm Dời Thành', trai_tien_phuong: 'Trại tiền phương', kho_co: 'Kho cổ', duong_co: 'Đường Cổ',
  mo_luong: 'Ruộng lương', mo_go: 'Bãi gỗ', mo_da: 'Mỏ đá', mo_quang: 'Mỏ quặng', trai_oc: 'Trại ốc bùn', trai_reu: 'Trại quân rêu', trai_ve_canh: 'Trại vệ canh',
  rung_1: 'Cây búp', rung_2: 'Cây tán đôi', rung_3: 'Mầm hoa', da_1: 'Tảng đá', da_2: 'Đá chồng', da_3: 'Rêu tím', ben_1: 'Cây cuộn', ben_2: 'Lau nước', ben_3: 'Thuyền cũ', co_1: 'Cỏ gió', co_2: 'Cây ngả gió', co_3: 'Hoa đồng', cat_1: 'Vòm cát', cat_2: 'Cây bầu nước', cat_3: 'Cồn cát', bien_1: 'Cây chết ngập', bien_2: 'Cột vỡ', bien_3: 'Bụi khô', day_1: 'San hô lớn', day_2: 'San hô hồng', day_3: 'San hô ống', day_4: 'Vỏ ốc', day_5: 'Vỏ sò', ron_1: 'Trụ nứt', ron_2: 'Tảo xoắn', ron_3: 'Nấm nước', nui_da: 'Núi đá', nui_dat: 'Núi đất', nui_day: 'Núi đáy',
  nha_chinh: 'Nhà chính', tuong: 'Tường thành', hoc_vien: 'Học viện', trai_bo: 'Trại bộ binh', trai_cung: 'Trại cung thủ', trai_ky: 'Trại kỵ binh', benh_xa: 'Bệnh xá', kho: 'Kho', nha_lien_minh: 'Nhà liên minh', dai_tuong: 'Đài tướng', ruong: 'Ruộng', xuong_go: 'Xưởng gỗ', mo_vang: 'Mỏ quặng',
  luong: 'Lương', go: 'Gỗ', da: 'Đá', quang: 'Quặng', muoi_co: 'Muối Cổ', diem_trieu: 'Điểm Triều', suc_ben: 'Sức Bền', tan_cong: 'Tấn công', phong_thu: 'Phòng thủ', toc_do: 'Tốc độ', hoi_quan: 'Hồi quân', do_tham: 'Do thám', hanh_quan: 'Hành quân', ban_do: 'Bản đồ', lien_minh: 'Liên minh', nhiem_vu: 'Nhiệm vụ', thu: 'Thư', cai_dat: 'Cài đặt', xay_dung: 'Xây dựng', nang_cap: 'Nâng cấp', thoi_gian: 'Thời gian', kinh_nghiem: 'Kinh nghiệm', tho_xay: 'Thợ xây', khoa: 'Khóa', trum: 'Trùm', kho_do: 'Kho đồ', dong: 'Đóng', tro_choi: 'Trò chơi',
};
for (const k of K) TEN['thap_trieu_' + k] = 'Tháp Triều, ' + PHE[k].ten;
const g = (o, tien = '') => Object.fromEntries(Object.entries(o).map(([k, f]) => [tien + k, [TEN[k] || k, f]]));
export const DANH_MUC = {
  thanh: Object.fromEntries(K.flatMap(k => [1, 2, 3].map(c => [`thanh_${k}_${c}`, [`${PHE[k].ten}, ${bac[c]}`, () => thanh(k, c)]]))),
  quan: Object.fromEntries(K.flatMap(k => Object.entries(quan).map(([q, f]) => [`${q}_${k}`, [`${TEN[q]}, ${PHE[k].ten}`, () => f(PHE[k].mau, k)]]))),
  dich: g(dich), trum: g(trum, 'trum_'), moc: g(moc), mo: g(mo), trai: g(traiQuai), canh: g(canh),
  cong_trinh: g(congTrinh, 'ct_'), icon: g(icon, 'icon_'),
  phe: Object.fromEntries(K.flatMap(k => [[`huy_hieu_${k}`, [`Huy hiệu ${PHE[k].ten}`, () => huyHieu(k)]], [`co_${k}`, [`Cờ ${PHE[k].ten}`, () => co(k)]]])),
};
// Mỗi gói là một tấm atlas nạp riêng
export const GOI = { ban_do: ['thanh', 'moc', 'mo', 'trai', 'canh', 'phe'], quan: ['quan', 'dich'], trum: ['trum'], trong_thanh: ['cong_trinh'], icon: ['icon'] };
