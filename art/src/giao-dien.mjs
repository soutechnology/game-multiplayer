// Biểu tượng 64px (gốc giữa) và khung giao diện kéo giãn 9 mảnh
import { P, L, E, at, form, giot, rock, rng, dk, lt, THAN, MUOI, NUOC, NUOC2, DEN2, GO, DA } from './kit.mjs';
const W = '#fff6e4', V = '#f2b93a', X = '#3fa06a', H = '#dc4a70', B = '#4a86c9';
const tron = (r, c) => form(`M${-r} 0A${r} ${r} 0 1 1 ${r} 0A${r} ${r} 0 1 1 ${-r} 0Z`, c, r * 2);
export const icon = {
  luong: () => L('M-2 25Q-4 0 0 -12M-2 12Q-12 4 -15 -6M-2 12Q8 4 13 -4', '#b98a2c', 3.4) + [[0, -18, 0], [-17, -12, -26], [15, -10, 26], [-10, 2, -32], [9, 4, 32]].map(([x, y, a]) => at(x, y, form('M0 -11Q8 -2 0 11Q-8 -2 0 -11Z', '#ffcf4d', 13), 1, a)).join(''),
  go: () => [[-7, 11], [-1, -8]].map(([x, y]) => at(x, y, form('M-18 -9H22Q27 0 22 9H-18Z', '#9b6748', 44) + E(-18, 0, 6.4, 9, '#e8bd8a') + L('M-18 -4A3 4 0 1 0 -17 4', '#b98558', 2))).join(''),
  da: () => at(-4, 20, rock(rng(12), 40, 40, '#b9b0c0')) + at(14, 22, rock(rng(7), 22, 20, '#cfc7d4')),
  quang: () => [[-10, 22, 32, 8], [12, 20, 26, 7], [1, 25, 48, 10]].map(([x, y, h, w]) => at(x, y, form(`M${-w} 0L${-w * .8} ${-h * .7}L0 ${-h}L${w * .9} ${-h * .66}L${w} 0Z`, '#ffbf3f', w * 2.2))).join(''),
  muoi_co: () => form('M0 -24L22 -8L18 18L-6 25L-23 8L-16 -15Z', MUOI, 44, { inner: P('M0 -24L-3 -2L18 18L22 -8Z', '#cbbfd6', 'opacity=".7"') }) + L('M-3 -2L-23 8M-3 -2L-6 25', '#fff', 2),
  diem_trieu: () => at(0, 22, giot(0, 0, 1.25)) + L('M-24 21q6 -5 12 0t12 0t12 0t12 0', W, 4),
  suc_ben: () => form('M6 -27L-18 5H-2L-7 27L19 -6H3Z', '#8ad04f', 36),
  tan_cong: () => at(0, 0, form('M-4 14L-5 -16L0 -28L5 -16L4 14Z', MUOI, 12) + L('M-9 14H9M0 16V25', GO, 5), 1, 42) + at(0, 0, form('M-4 14L-5 -16L0 -28L5 -16L4 14Z', MUOI, 12) + L('M-9 14H9M0 16V25', GO, 5), 1, -42),
  phong_thu: () => form('M0 -26Q13 -18 24 -18Q26 12 0 27Q-26 12 -24 -18Q-13 -18 0 -26Z', B, 50) + L('M-15 -5q3.7 -6 7.5 0t7.5 0t7.5 0t7.5 0M-13 7q3.2 -6 6.5 0t6.5 0t6.5 0t6.5 0', W, 4),
  toc_do: () => form('M-6 -20L22 0L-6 20L0 0Z', NUOC, 30) + L('M-26 -10H-12M-28 0H-9M-26 10H-12', W, 4),
  hoi_quan: () => form('M-15 6Q-20 -8 -8 -12V-20H8V-12Q20 -8 15 6Q22 26 0 26Q-22 26 -15 6Z', H, 40) + form('M-10 -27H10V-19H-10Z', GO, 20) + at(0, 17, L('M0 3Q-1 -9 -1 -14M-1 -4Q-9 -5 -10 -13M0 -1Q8 -2 9 -10', W, 3.8)),
  do_tham: () => form('M-28 0Q0 -30 28 0Q0 30 -28 0Z', W, 56) + E(0, 0, 11, 11, NUOC) + E(0, 0, 5, 5, THAN) + E(-3, -3, 2.4, 2.4, '#fff'),
  hanh_quan: () => L('M-20 22Q-24 6 -8 4T8 -10', V, 5, 'stroke-dasharray="1 9"') + form('M4 -28H8Q22 -32 26 -22Q16 -20 22 -10Q12 -14 8 -8V8H4Z', H, 24),
  ban_do: () => form('M-26 -16L-9 -22V16L-26 22Z', '#f3dfb4', 60) + P('M-9 -22L9 -16V22L-9 16Z', '#d8bd88') + form('M9 -16L26 -22V16L9 22Z', '#f3dfb4', 60) + L('M-19 8Q-8 -8 2 4T19 -8', H, 3.4, 'stroke-dasharray="5 5"'),
  lien_minh: () => [[-12, X], [12, B], [0, H]].map(([x, c], i) => at(x, i === 2 ? 6 : -2, form('M-14 20Q-14 2 0 2Q14 2 14 20Z', c, 28) + at(0, -8, tron(9, '#f0dcc6')))).join(''),
  chat: () => form('M-4 -10H28V12H18L20 22L8 12H-4Z', B, 34) + form('M-28 -24H14V4H-8L-20 16L-18 4H-28Z', W, 44) + L('M-20 -14H6M-20 -6H-2', dk('#f3dfb4', .4), 3.4),
  nhiem_vu: () => form('M-18 -22H16V20Q16 26 8 26H-12Q-18 26 -18 18Z', '#f3dfb4', 36) + form('M-22 -26H20V-18H-22Z', GO, 40) + L('M-10 -6L-7 -3L-2 -9M-10 9L-7 12L-2 6', X, 3.4) + L('M4 -5H10M4 10H10', GO, 3.4),
  thu: () => form('M-26 -16H26V18H-26Z', '#f3dfb4', 52) + L('M-26 -16L0 6L26 -16', dk('#f3dfb4', .4), 3.4) + at(0, 5, tron(7, H)),
  cai_dat: () => [0, 45, 90, 135].map(a => at(0, 0, `<rect x="-5.5" y="-27" width="11" height="54" rx="3" fill="${dk(DA, .1)}"/>`, 1, a)).join('') + tron(19, DA) + E(0, 0, 8, 8, THAN),
  xay_dung: () => at(0, 0, L('M0 -8V26', GO, 7) + form('M-19 -24H13L20 -15L13 -6H-19Z', DA, 40), 1, 38),
  nang_cap: () => form('M0 -26L23 0H10V10H-10V0H-23Z', X, 46) + form('M-10 15H10V24H-10Z', X, 20),
  thoi_gian: () => tron(25, '#f3dfb4') + E(0, 0, 18, 18, W) + L('M0 -11V0L8 6', THAN, 4),
  kinh_nghiem: () => form('M0 -27L8 -9L27 -7L12 6L17 25L0 15L-17 25L-12 6L-27 -7L-8 -9Z', V, 54),
  tho_xay: () => form('M-20 6Q-20 -20 0 -20Q20 -20 20 6Z', V, 40) + form('M-27 4H27V11Q0 18 -27 11Z', V, 54) + L('M0 -20V4', dk(V, .3), 4),
  khoa: () => L('M-11 -4V-13A11 11 0 0 1 11 -13V-4', DA, 6) + form('M-19 -5H19V20Q0 27 -19 20Z', V, 38) + P('M-3.5 15L-2 7A5 5 0 1 1 2 7L3.5 15Z', THAN),
  trum: () => form('M-20 -4L-28 -26L-10 -16Q0 -20 10 -16L28 -26L20 -4Q22 16 8 20L4 26H-4L-8 20Q-22 16 -20 -4Z', '#6d5a86', 54) + P('M-13 -2L-3 3L-11 7ZM13 -2L3 3L11 7Z', NUOC2) + L('M-7 14H7', NUOC2, 3),
  kho_do: () => form('M-24 -4H24V20Q0 26 -24 20Z', GO, 48) + form('M-26 -4Q-26 -24 0 -24Q26 -24 26 -4Z', '#c9948b', 52) + E(0, -2, 6, 6.6, MUOI) + E(0, -2, 3.2, 3.6, NUOC),
  dong: () => at(0, 0, `<rect x="-5" y="-23" width="10" height="46" rx="4" fill="${H}"/>`, 1, 45) + at(0, 0, `<rect x="-5" y="-23" width="10" height="46" rx="4" fill="${H}"/>`, 1, -45),
  tro_choi: () => at(0, 2, form('M-28 4Q-30 -18 -14 -16H14Q30 -18 28 4Q26 24 12 10H-12Q-26 24 -28 4Z', B, 56) + L('M-14 -7V5M-20 -1H-8', W, 4) + E(12, -5, 3, 3, W) + E(18, 1, 3, 3, W)),
};
const khung = (w, h, c, vien) => { const s = 14, d = k => `M${s + k} ${k}H${w - s - k}Q${w - s - k} ${s} ${w - k} ${s + k}V${h - s - k}Q${w - s} ${h - s} ${w - s - k} ${h - k}H${s + k}Q${s} ${h - s} ${k} ${h - s - k}V${s + k}Q${s} ${s} ${s + k} ${k}Z`; return P(d(0), vien) + P(d(4), c) ; };
export const ui = {
  ui_khung: [160, 160, 28, () => khung(160, 160, '#fbf0dc', '#5a3f4c')],
  ui_khung_toi: [160, 160, 28, () => khung(160, 160, '#33283e', '#8c6f73')],
  ui_nut: [160, 64, 24, () => khung(160, 64, '#1fa89f', '#125a63') + P('M18 8H142V24Q80 30 18 24Z', '#fff', 'opacity=".22"')],
  ui_nut_phu: [160, 64, 24, () => khung(160, 64, '#e9d3ab', '#8a6048') + P('M18 8H142V24Q80 30 18 24Z', '#fff', 'opacity=".35"')],
  ui_nut_khoa: [160, 64, 24, () => khung(160, 64, '#a79fb0', '#6b6175')],
  ui_thanh_nen: [160, 32, 16, () => `<rect width="160" height="32" rx="16" fill="#33283e"/>`],
  ui_thanh: [160, 24, 12, () => `<rect width="160" height="24" rx="12" fill="#25c9bd"/><rect x="8" y="4" width="144" height="6" rx="3" fill="#fff" opacity=".4"/>`],
};
