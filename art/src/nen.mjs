// Nền đất 512px, lặp liền mạch theo cả hai chiều
import { P, L, E, at, blobD, rng, dk, lt, mix } from './kit.mjs';
import { cum } from './may.mjs';
const N = 512;
const rai = (r, k, m, f) => { let s = ''; for (let i = 0; i < k; i++) { const x = r() * N, y = r() * N, g = f(r, i); for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) if (x + dx > -m && x + dx < N + m && y + dy > -m && y + dy < N + m) s += at(x + dx, y + dy, g); } return s; };
const o = (b, s) => `<rect width="512" height="512" fill="${b}"/>` + s;
const mang = (r, k, c, a, R = 60) => rai(r, k, R * 1.6, r => P(blobD(r, R * (.6 + r() * .8), R * (.35 + r() * .4), 9, .4), c, `opacity="${a}"`));
const co = (c, h = 7) => r => L(`M-4 0Q-5 ${-h * .6} -7 ${-h}M0 0V${-h * 1.2}M4 0Q5 ${-h * .6} 7 ${-h}`, c, 2);
const song = (c, w, a) => r => { const l = 14 + r() * 22; return L(`M${-l} 0Q${-l / 2} ${-6 - r() * 4} 0 0T${l} 0`, c, w, `opacity="${a}"`); };
export const nen = {
  nen_rung: () => { const r = rng(1); return o('#7ba05b', mang(r, 13, '#6b9150', .75) + mang(r, 9, '#90b369', .6, 44) + rai(r, 46, 12, co('#5c8246')) + rai(r, 20, 6, () => E(0, 0, 3.6, 2.6, '#a9c57c'))); },
  nen_da: () => { const r = rng(2); return o('#a59db0', mang(r, 13, '#978ea4', .75) + mang(r, 9, '#b7b0c0', .65, 42) + rai(r, 16, 30, r => L(`M-18 ${r() * 8}L-5 -4L6 3L19 -6`, '#877e95', 2)) + rai(r, 26, 10, r => P(blobD(r, 6, 4, 6), '#c6c0cd'))); },
  nen_ben: () => { const r = rng(3); return o('#a3c09a', mang(r, 12, '#92b48e', .75) + mang(r, 8, '#dccfa3', .55, 46) + rai(r, 26, 40, song('#cfe3c5', 2.4, .7)) + rai(r, 24, 10, co('#6e9c7c'))); },
  nen_co: () => { const r = rng(4); return o('#c3bf6a', mang(r, 13, '#b4b05c', .75) + mang(r, 10, '#d5d17f', .65, 46) + rai(r, 62, 14, () => L('M-3 0Q-1 -8 7 -11M2 0Q5 -7 12 -8', '#99994a', 2)) + rai(r, 12, 6, () => E(0, 0, 2.6, 2.6, '#ff9fb5'))); },
  nen_cat: () => { const r = rng(5); return o('#ebc58d', mang(r, 12, '#e0b67c', .7) + mang(r, 9, '#f4d5a4', .7, 50) + rai(r, 40, 44, song('#d4a468', 2.4, .65))); },
  nen_bien_vien: () => { const r = rng(6); return o('#c2b394', mang(r, 13, '#b3a584', .75) + mang(r, 8, '#a9ad83', .6, 44) + rai(r, 20, 30, song('#f3ead6', 2.2, .75)) + rai(r, 26, 10, co('#8f8a62', 6)) + rai(r, 20, 8, r => P(blobD(r, 5, 3.4, 6), '#a3937a'))); },
  nen_day_can: () => { const r = rng(7); return o('#dcc3bd', mang(r, 12, '#cfb2b0', .75) + mang(r, 8, '#ead6cb', .7, 46) + rai(r, 24, 34, r => L(`M0 0L${-10 - r() * 8} ${-5 - r() * 6}M0 0L${10 + r() * 8} ${-3 - r() * 5}M0 0L${r() * 6 - 3} 12`, '#b7979c', 2)) + rai(r, 22, 8, () => at(0, 0, E(0, 0, 4, 3, '#fff4ea') + L('M-2 1Q0 -2 2 1', '#c9a9a4', 1))) + rai(r, 12, 40, song('#fbfff6', 2.2, .8))); },
  nen_ron_nuoc: () => { const r = rng(8); return o('#4f8f90', mang(r, 13, '#448284', .8) + mang(r, 9, '#62a5a0', .6, 46) + rai(r, 13, 40, r => { const w = 16 + r() * 18; return E(0, 0, w, w * .42, '#3bbdb2', 'opacity=".55"') + E(-w * .2, -w * .08, w * .5, w * .14, '#cffff2', 'opacity=".55"'); }) + rai(r, 22, 8, r => P(blobD(r, 5, 3.6, 6), '#366e74'))); },
  nen_nuoc: () => { const r = rng(9); return o('#2b9fae', mang(r, 12, '#2592a3', .8) + mang(r, 8, '#3bb3bb', .6, 50) + rai(r, 40, 44, song('#a9efe6', 2.4, .55))); },
  nen_may: () => { const r = rng(10); return o('#a5a3b1', rai(r, 34, 130, (r, i) => cum(rng(i * 3 + 1), .62 + r() * .3))); },
};
