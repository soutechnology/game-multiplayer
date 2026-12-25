// node build.mjs  ->  ../assets  (cần playwright + chromium)
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, rmSync, existsSync, cpSync } from 'fs';
import { DANH_MUC, GOI } from './src/danh-muc.mjs';
import { resetId } from './src/kit.mjs';
import { nen } from './src/nen.mjs';
import { tuong } from './src/tuong.mjs';
import { ui } from './src/giao-dien.mjs';
const OUT = new URL('../assets/', import.meta.url).pathname;
for (const d of ['atlas', 'nen', 'svg', 'tuong', 'ui', 'danh-muc.json']) rmSync(`${OUT}/${d}`, { recursive: true, force: true }); // quan_khoi, tuong_khoi do art/khoi tạo, không xoá
for (const d of ['atlas', 'nen', 'tuong', 'ui', 'svg']) mkdirSync(OUT + d, { recursive: true });
const svg = (vb, w, h, s) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}" width="${w}" height="${h}">${s}</svg>`;
const luu = (f, url) => writeFileSync(OUT + f, Buffer.from(url.split(',')[1], 'base64'));
const br = await chromium.launch(), pg = await br.newPage();
await pg.evaluate(() => {
  const nap = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); });
  const cv = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  window.mot = async (s, w, h, type) => { const c = cv(w, h); c.getContext('2d').drawImage(await nap(s), 0, 0, w, h); return c.toDataURL(type || 'image/png', .92); };
  // Tìm phần có hình để cắt viền thừa (đơn vị: px gốc)
  window.vien = async (s, X, Y, W, H) => { const c = cv(W, H), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(await nap(s), 0, 0); const d = g.getImageData(0, 0, W, H).data; let a = W, b = H, e = 0, f = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 3) { if (x < a) a = x; if (x > e) e = x; if (y < b) b = y; if (y > f) f = y; } return [X + a - 1, Y + b - 1, e - a + 3, f - b + 3, a === 0 || b === 0 || e === W - 1 || f === H - 1]; };
  window.gop = async (it, W, H, k) => { const c = cv(W * k, H * k), g = c.getContext('2d'); for (const i of it) g.drawImage(await nap(i.svg), i.x * k, i.y * k, i.w * k, i.h * k); return c.toDataURL('image/png'); };
});
// Xếp theo tầng, đệm 2px chống lem màu
function xep(it, W) { it.sort((a, b) => b.h - a.h); let x = 2, y = 2, t = 0; for (const i of it) { if (x + i.w + 2 > W) { x = 2; y += t + 2; t = 0; } i.x = x; i.y = y; x += i.w + 2; t = Math.max(t, i.h); } return y + t + 2; }
const ds = { don_vi: 'px ở tỉ lệ 1x', hinh: {} };
for (const [goi, nhom] of Object.entries(GOI)) {
  const it = [];
  for (const nh of nhom) for (const [ma, [ten, ve]] of Object.entries(DANH_MUC[nh])) {
    resetId(); const s = ve(), R = 320;
    const [x, y, w, h, tran] = await pg.evaluate(a => vien(...a), [svg([-R, -R * 1.25, R * 2, R * 2], R * 2, R * 2, s), -R, -R * 1.25, R * 2, R * 2]);
    if (tran) throw Error('Hình tràn khung: ' + ma);
    const out = svg([x, y, w, h], w, h, s);
    writeFileSync(`${OUT}svg/${ma}.svg`, out);
    it.push({ ma, w, h, ax: +(-x / w).toFixed(4), ay: +(-y / h).toFixed(4), svg: out });
    ds.hinh[ma] = { ten, nhom: nh, goi, rong: w, cao: h };
  }
  const area = it.reduce((a, i) => a + (i.w + 2) * (i.h + 2), 0);
  let W = 256; while (W * W < area * 1.02 || it.some(i => i.w + 4 > W)) W += 128;
  let H = xep(it, W); while (H > W * 1.12 && W < 2048) { W += 64; H = xep(it, W); }
  if (Math.max(W, H) > 2048) throw Error(`Gói ${goi} quá 4096px ở bản 2x`);
  for (const k of [1, 2]) {
    const f = goi + (k === 2 ? '@2x' : '');
    luu(`atlas/${f}.png`, await pg.evaluate(a => gop(...a), [it, W, H, k]));
    const frames = {}; for (const i of it) frames[i.ma] = { frame: { x: i.x * k, y: i.y * k, w: i.w * k, h: i.h * k }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: i.w * k, h: i.h * k }, sourceSize: { w: i.w * k, h: i.h * k }, anchor: { x: i.ax, y: i.ay } };
    writeFileSync(`${OUT}atlas/${f}.json`, JSON.stringify({ frames, ...(goi === 'may' && { animations: { may_tan: [1, 2, 3, 4, 5, 6].map(i => 'may_tan_' + i) } }), meta: { image: f + '.png', format: 'RGBA8888', size: { w: W * k, h: H * k }, scale: String(k) } }));
  }
  console.log(goi, it.length, `${W}x${H}`);
}
for (const [k, f] of Object.entries(nen)) { resetId(); luu(`nen/${k}.png`, await pg.evaluate(a => mot(...a), [svg([0, 0, 512, 512], 512, 512, f()), 512, 512])); }
for (const [k, f] of Object.entries(tuong)) { resetId(); const s = svg([-128, -256, 256, 256], 512, 512, f()); writeFileSync(`${OUT}svg/tuong_${k}.svg`, s); luu(`tuong/${k}.png`, await pg.evaluate(a => mot(...a), [s, 512, 512])); }
if (existsSync(OUT + 'tuong_khoi/chan_dung')) cpSync(OUT + 'tuong_khoi/chan_dung', OUT + 'tuong', { recursive: true }); // tướng đã dựng khối thì dùng bản khối
ds.ui = {};
for (const [k, [w, h, vien, f]] of Object.entries(ui)) { const s = svg([0, 0, w, h], w, h, f()); writeFileSync(`${OUT}svg/${k}.svg`, s); luu(`ui/${k}@2x.png`, await pg.evaluate(a => mot(...a), [svg([0, 0, w, h], w * 2, h * 2, f()), w * 2, h * 2])); ds.ui[k] = { rong: w, cao: h, vien_9_manh: vien }; }
writeFileSync(OUT + 'danh-muc.json', JSON.stringify(ds, null, 1));
await br.close();
