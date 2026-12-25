// Mây xám che vùng chưa khám phá.
// Cách ghép: chia vùng tối thành ô 150x93. Ô nằm sâu trong mây lấp bằng nen_may;
// ô ở mép đặt một cụm may_1..4 ở giữa ô. Cụm mây to hơn ô nên các mép tự liền, không cần bộ gạch.
// Khám phá xong: thay cụm bằng chuỗi may_tan_1..6 rồi bỏ ô đó đi.
import { P, L, E, at, form, rng } from './kit.mjs';
const X = '#a5a3b1';
const tronD = (x, y, r, k = .72) => `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${(r * k).toFixed(1)} 0 1 1 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${(r * k).toFixed(1)} 0 1 1 ${(-2 * r).toFixed(1)} 0Z`;
const cuon = (x, y, k, g = 1) => at(x, y, L('M-20 7C-22 -10 2 -16 9 -4C13 5 1 9 -1 1', '#8785a0', 3.4, 'opacity=".55"'), [k * g, k]);
const buong = r => { const a = [[0, 0, 62]]; for (let i = 0; i < 8; i++) { const t = i / 8 * Math.PI * 2 + r() * .4; a.push([Math.cos(t) * (56 + r() * 16), Math.sin(t) * (30 + r() * 9), 36 + r() * 14]); } return a; };
export const cum = (r, k = 1) => { const a = buong(r); return at(0, 0, form(a.map(q => tronD(...q)).join(''), X, 90, { s: .09, h: .3, dy: -.11 }) + cuon(-26, -6, 1) + cuon(34, 12, .85, -1), k); };
// Khung tan: các cụm con trôi ra ngoài, nhỏ dần rồi thành sợi
const tan = i => { const r = rng(4), a = buong(r), t = i / 6; return `<g opacity="${(1 - t * t * .75).toFixed(2)}">` + a.map(([x, y, R], j) => { const q = R * (1 - t * (.62 + (j % 3) * .16)); return q < 3 ? '' : at(x * (1 + t * .75), y * (1 + t * .7) - t * 16, form(tronD(0, 0, q, .72 - t * .3), X, q * 2, { s: .09, h: .34, dy: -.16 })); }).join('') + (i > 2 ? [[-70, -30], [66, -24], [-48, 34], [58, 36]].map(([x, y]) => L(`M${x - 18} ${y}q9 -7 18 0t18 0`, '#d5d3dc', 3.4)).join('') : '') + '</g>'; };
export const may = { ...Object.fromEntries([1, 2, 3, 4].map(i => ['may_' + i, () => cum(rng(i * 11))])), ...Object.fromEntries([1, 2, 3, 4, 5, 6].map(i => ['may_tan_' + i, () => tan(i)])) };
