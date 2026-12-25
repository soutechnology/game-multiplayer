// Bộ dụng cụ vẽ. Gốc toạ độ (0,0) là điểm chạm đất, y âm là lên cao.
// Quy tắc ánh sáng: mặt trái sáng, mặt phải tối.
// Hai loại ánh sáng: ĐÈN (vàng ấm) là nơi có người ở; NƯỚC (xanh ngọc) là thứ của thời trước khi ngập.
// Vạch nước: vật từng chìm mang một đường muối trắng, phần dưới đường đó ngả xanh.
export const THAN = '#2a2033', DAT = '#c4775a', MUOI = '#e9e2ea', NUOC = '#25c9bd', NUOC2 = '#cffff2', DEN = '#ff9d3f', DEN2 = '#ffe09a', GO = '#8a5a48', DA = '#a79fb0';
let uid = 0;
export const resetId = () => { uid = 0; };
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const dk = (c, t = .35) => mix(c, THAN, t);
export const lt = (c, t = .3) => mix(c, '#fff3dc', t);
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const n = v => +v.toFixed(2);
export const at = (x, y, s, k = 1, r = 0) => `<g transform="translate(${n(x)} ${n(y)})${r ? ` rotate(${r})` : ''}${k !== 1 ? ` scale(${Array.isArray(k) ? k.join(' ') : k})` : ''}">${s}</g>`;
export const P = (d, f, o = '') => `<path d="${d}" fill="${f}" ${o}/>`;
export const L = (d, c, w = 3, o = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
export const E = (x, y, rx, ry, f, o = '') => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${f}" ${o}/>`;
export const pts = a => 'M' + a.map(p => p.map(n).join(' ')).join('L') + 'Z';
// Khối: một đường viền, ba lớp sáng tối trượt sang trái và cắt theo chính nó.
export function form(d, c, w = 40, o = {}) {
  const id = 'c' + (++uid), { dy = -.06, s = .2, h = .74, inner = '' } = o;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${P(d, dk(c, .38))}${P(d, c, `transform="translate(${n(-w * s)} ${n(w * dy)})"`)}${P(d, lt(c, .28), `transform="translate(${n(-w * h)} ${n(w * dy)})"`)}${inner}</g>`;
}
export const shadow = (x, y, rx, ry = rx * .38) => E(x + rx * .22, y + ry * .16, rx * 1.12, ry, THAN, 'opacity=".28"');
export const glow = (x, y, r, c = DEN, a = .55) => { const id = 'g' + (++uid); return `<radialGradient id="${id}"><stop offset="0" stop-color="${lt(c, .5)}" stop-opacity="${a}"/><stop offset=".35" stop-color="${c}" stop-opacity="${a * .5}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>` + E(x, y, r, r, `url(#${id})`); };
const fireFill = (c1, c2) => { const id = 'f' + (++uid); return [`<linearGradient id="${id}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`, `url(#${id})`]; };
// Cửa lò: ô vòm phát sáng
export function door(x, y, w, h, c = DEN) { const [d, u] = fireFill(lt(c, .72), c); const p = (k, q) => `M${n(x - w / 2 * k)} ${n(y)}V${n(y - h * .5)}C${n(x - w / 2 * k)} ${n(y - h * q)} ${n(x + w / 2 * k)} ${n(y - h * q)} ${n(x + w / 2 * k)} ${n(y - h * .5)}V${n(y)}Z`; return glow(x, y - h * .4, h * 1.15, c, .5) + P(p(1.35, 1.3), dk(DAT, .7)) + d + P(p(1, 1.1), u); }
export function hole(x, y, r, c = DEN, ry = r) { const [d, u] = fireFill(lt(c, .72), c); return E(x, y, r * 1.32, ry * 1.32, dk(DAT, .72)) + d + E(x, y, r, ry, u); }
// Giọt sáng: giọt nước cổ lơ lửng, dấu hiệu chung của mọi khu ở và di tích
export function giot(x, y, s = 1, c = NUOC) { const d = k => `M0 ${-36 * k}C${3 * k} ${-24 * k} ${13 * k} ${-19 * k} ${13 * k} ${-9 * k}A13 13 0 0 1 ${-13 * k} ${-9 * k}C${-13 * k} ${-19 * k} ${-3 * k} ${-24 * k} 0 ${-36 * k}Z`.replace('A13 13', `A${13 * k} ${13 * k}`); return glow(x, y - 12 * s, 40 * s, c, .75) + at(x, y, P(d(1), c) + at(-1.5, -2.5, P(d(.68), lt(c, .5))) + E(-4.5, -9, 2.6, 4, '#fff'), s); }
const song = (y, a = 2.4, p = 13) => { let d = `M-260 ${y}`; for (let x = -260; x < 260; x += p * 2) d += `q${p / 2} ${-a} ${p} 0t${p} 0`; return d; };
export const vach = (y, o = .42) => P(song(y) + 'V400H-260Z', '#1d6f7c', `opacity="${o}"`) + L(song(y), '#fbfff6', 2.2) + L(song(y + 5, 1.6), '#fbfff6', 1, 'opacity=".5"');
// Hình tròn xoay
export const domeD = (w, h, b = .18) => `M${-w / 2} 0C${-w / 2} ${-h * .75} ${-w * .3} ${-h} 0 ${-h}S${w / 2} ${-h * .75} ${w / 2} 0C${w * .42} ${w * b} ${-w * .42} ${w * b} ${-w / 2} 0Z`;
export const cylD = (w, h, t = 1, b = .16) => { const k = w * t / 2; return `M${-w / 2} 0L${-k} ${-h}C${-k * .8} ${-h - k * b * 2} ${k * .8} ${-h - k * b * 2} ${k} ${-h}L${w / 2} 0C${w * .4} ${w * b} ${-w * .4} ${w * b} ${-w / 2} 0Z`; };
export const coneD = (w, h, b = .16, bend = 0) => `M${-w / 2} 0Q${-w * .16 + bend} ${-h * .45} ${bend} ${-h}Q${w * .16 + bend} ${-h * .45} ${w / 2} 0C${w * .4} ${w * b} ${-w * .4} ${w * b} ${-w / 2} 0Z`;
export const dome = (w, h, c, o) => form(domeD(w, h), c, w, o);
export const cyl = (w, h, c, t, o) => form(cylD(w, h, t), c, w, o);
export const cone = (w, h, c, o = {}) => form(coneD(w, h, .16, o.bend), c, w, o);
// Đĩa có bề dày: nền của mọi khu ở
export function disc(rx, h, c, top, k = .42) { const ry = rx * k; return form(`M${-rx} ${-h}V0A${rx} ${ry} 0 0 0 ${rx} 0V${-h}Z`, dk(c, .15), rx * 2) + E(0, -h, rx, ry, top || lt(c, .18)); }
export function blobD(r, rx, ry, k = 9, j = .22) { const a = []; for (let i = 0; i < k; i++) { const t = i / k * Math.PI * 2, q = 1 - j / 2 + r() * j; a.push([Math.cos(t) * rx * q, Math.sin(t) * ry * q]); } let d = ''; for (let i = 0; i < k; i++) { const p = a[i], q = a[(i + 1) % k], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; d += (i ? '' : `M${n((a[k - 1][0] + p[0]) / 2)} ${n((a[k - 1][1] + p[1]) / 2)}`) + `Q${n(p[0])} ${n(p[1])} ${n(m[0])} ${n(m[1])}`; } return d + 'Z'; }
// Tảng đá góc cạnh
export function rock(r, w, h, c, o = {}) { const a = []; const k = 5; for (let i = 0; i <= k; i++) { const t = Math.PI - i / k * Math.PI; a.push([Math.cos(t) * w / 2 * (.86 + r() * .2), -Math.sin(t) * h * (.8 + r() * .25)]); } a.push([w * .34, w * .1], [-w * .3, w * .1]); const top = a[2], mid = [w * (.02 + r() * .12), -h * .42]; return form(pts(a), c, w, { ...o, inner: P(pts([mid, a[3], a[4], a[5], a[6]]), dk(c, .5), 'opacity=".4"') + P(pts([a[1], top, a[3], mid]), lt(c, .4), 'opacity=".45"') + (o.inner || '') }); }
export const sortY = a => a.sort((p, q) => p[1] - q[1]).map(([x, y, s, k]) => at(x, y, s, k)).join('');
