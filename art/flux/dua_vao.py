"""Đưa tranh vẽ đã tách nền vào game: python dua_vao.py <thư mục tranh đã tách> <thư mục assets cũ> <thư mục assets mới> [nha|canh|nho]
Mỗi tranh được khớp vào đúng chỗ hình cũ nên điểm neo, chỗ lửa, khói, cờ giữ nguyên, code game không phải đổi. Bóng đổ mượn từ hình cũ.
Tranh vẽ sáng ban ngày: hình chính được hạ về ánh trăng, còn _den là chính tranh đó dưới ánh lửa, tính từ chỗ có lửa và đèn. Hình cho bảng, thẻ giữ màu ban ngày."""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../khoi'))
from xep import xep, be_rong
TRANG = np.array([.66, .74, .90], 'f4'); LUA = np.array([1., .62, .26], 'f4')  # ánh trăng, ánh lửa
PHE = {'lam_uoc': 0x3fa065, 'thach_tran': 0x7d5fc7, 'hai_dang': 0x2b8fd0, 'ky_nguyen': 0xdd4668, 'sa_lu': 0xe0a01f}
BAI = {'mo_luong': 'ruong', 'mo_go': 'xuong_go', 'mo_da': 'mo_da', 'mo_quang': 'mo_quang'}  # bãi trên bản đồ dùng lại hình bãi trong trại
TREO = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'treo_co.json')))  # chỗ treo cờ trên tranh, điểm ảnh gốc
mang = lambda i: np.asarray(i.convert('RGBA')).astype('f4') / 255
anh = lambda v: Image.fromarray((v.clip(0, 1) * 255).round().astype('u1'))
hop = lambda a, n=.02: (lambda y, x: (x.min(), y.min(), x.max() + 1, y.max() + 1))(*np.nonzero(a > n))
la_bong = lambda v: (v[..., 3] < .82) & (v[..., :3].max(-1) < .28)
def co_anh(v, w, h):
    """Đổi cỡ, nhân sẵn độ trong để viền không lem."""
    b = np.dstack([v[..., :3] * v[..., 3:], v[..., 3]]); b = np.dstack([np.asarray(Image.fromarray(b[..., i]).resize((w, h), 3)) for i in range(4)]).clip(0, 1); b[..., :3] = np.where(b[..., 3:] > .004, b[..., :3] / np.maximum(b[..., 3:], .004), 0); return b.clip(0, 1)
def khop(moi, cu):
    """Tỉ lệ và chỗ đặt để hình mới chồng khít hình cũ nhất (phần chung trên phần gộp)."""
    q = 200 / max(cu.shape[:2]); A = np.asarray(Image.fromarray(((cu[..., 3] > .5) & ~la_bong(cu)).astype('f4')).resize((round(cu.shape[1] * q), round(cu.shape[0] * q)), 2)); x0, y0, x1, y1 = hop(moi[..., 3], .3); m = moi[y0:y1, x0:x1, 3]; ax, ay, bx, by = hop(A, .5); goc = ((bx - ax) / m.shape[1] + (by - ay) / m.shape[0]) / 2; N = 512; FA = np.fft.rfft2(A, (N, N)); tot = (-1,)
    for k in np.linspace(.78, 1.35, 58):
        s = goc * k; w, h = round(m.shape[1] * s), round(m.shape[0] * s)
        if max(w, h) > 300: continue
        B = np.asarray(Image.fromarray(m).resize((w, h), 2)); C = np.fft.irfft2(FA * np.conj(np.fft.rfft2(B, (N, N))), (N, N)); i = C.argmax(); g = C.flat[i]; iou = g / (A.sum() + B.sum() - g)
        if iou > tot[0]: dy, dx = divmod(i, N); tot = (iou, s, dx - N * (dx > N // 2), dy - N * (dy > N // 2))
    iou, s, dx, dy = tot; return iou, s / q, dx / q - x0 * s / q, dy / q - y0 * s / q
def dat(moi, cu, le):
    """Hình mới đặt lên khung cũ, mỗi bên nới thêm le điểm."""
    iou, s, dx, dy = khop(moi, cu); H, W = cu.shape[0] + 2 * le, cu.shape[1] + 2 * le; g = co_anh(moi, round(moi.shape[1] * s), round(moi.shape[0] * s)); R = np.zeros((H, W, 4), 'f4'); x, y = round(dx) + le, round(dy) + le; a, b = max(0, x), max(0, y); c, d = min(W, x + g.shape[1]), min(H, y + g.shape[0]); R[b:d, a:c] = g[b - y:d - y, a - x:c - x]; return iou, R, (s, x, y)
def treo(t, dt, co):
    """Cờ dời về đúng thanh ngang trong tranh. Thanh nào chưa đo thì giữ chỗ cũ."""
    k, x, y = dt; co = [list(p) for p in co]
    for a, b in TREO.get(t, []) if co else []: a, b = a * k + x, b * k + y; i = min(range(len(co)), key=lambda i: abs(co[i][0] - a) + abs(co[i][1] - b)); co[i] = [a, b, co[i][2]]
    return co
def dat_nen(R):
    """Bầu dục ôm vạt đất của tranh: (tâm x, tâm y, bán trục x, bán trục y), hoặc None nếu tranh không có vạt đất."""
    v, a = R[..., :3], R[..., 3]; dac = a > .5; vien = dac & ~nd.binary_erosion(dac, iterations=2); ys, xs = np.nonzero(vien & (la_co(v) > .5)); x0, y0, x1, y1 = hop(a, .5); m = ys > y0 + (y1 - y0) * .45; ys, xs = ys[m].astype(float), xs[m].astype(float)
    if len(xs) < 40 or np.ptp(xs) < (x1 - x0) * .45: return None
    cx, cy, k = xs.mean(), ys.mean(), (x1 - x0) / 2; x, y = (xs - cx) / k, (ys - cy) / k; g = np.ones(len(x), bool)
    for _ in range(6):
        c = np.linalg.lstsq(np.stack([x[g] ** 2, y[g] ** 2, x[g], y[g]], 1), np.ones(g.sum()), rcond=None)[0]
        if c[0] <= 0 or c[1] <= 0: return None
        u, w = -c[2] / 2 / c[0], -c[3] / 2 / c[1]; f = 1 + c[0] * u * u + c[1] * w * w; r = np.sqrt((c[0] * (x - u) ** 2 + c[1] * (y - w) ** 2) / f); g = np.abs(r - 1) < max(.05, np.percentile(np.abs(r - 1), 70))
    e = (cx + u * k, cy + w * k, float(np.sqrt(f / c[0])) * k, float(np.sqrt(f / c[1])) * k); return e if .35 < e[3] / e[2] < .95 and e[2] < (x1 - x0) * .75 else None
def la_co(v):
    """Màu cỏ và đất cát: ngả xanh ô liu tới vàng, không phải gỗ hay đá."""
    mx, mn = v.max(-1), v.min(-1); d = np.maximum(mx - mn, .01); hue = np.where(v[..., 0] >= v[..., 1], (v[..., 1] - v[..., 2]) / d, 2 + (v[..., 2] - v[..., 0]) / d); return np.clip((hue - .52) / .12, 0, 1) * np.clip((2.1 - hue) / .2, 0, 1) * np.clip((d / np.maximum(mx, .01) - .22) / .1, 0, 1)
def tan_mep(R, rong, t, dt):
    """Mép vạt đất tan dần vào cỏ của game, đồ đạc đứng trên mép vẫn nguyên."""
    e = dat_nen(t)
    if e is None: return R
    k, x, y = dt; e = (e[0] * k + x, e[1] * k + y, e[2] * k, e[3] * k)
    a = R[..., 3]; H, W = a.shape; y, x = np.mgrid[:H, :W]; r = np.hypot((x - e[0]) / e[2], (y - e[1]) / e[3]); vao = nd.distance_transform_edt(a > .5); n = nd.gaussian_filter(np.random.default_rng(7).random((H, W)), 2.2); n = (n - n.mean()) / n.std()
    co = nd.gaussian_filter(nd.grey_closing(la_co(R[..., :3]) * (a > .3), (5, 5)), 1.2); lan = nd.grey_dilation(co, (17, 17)); co = np.where(vao < rong * .4, np.maximum(co, nd.gaussian_filter(lan, 2)), co); dai = np.clip((r - .74) / .08, 0, 1) * np.clip((1.22 - r) / .06, 0, 1); k = np.clip(vao / rong + n * .16 - .08, 0, 1); k = k * k * (3 - 2 * k); return np.dstack([R[..., :3], a * (1 - co * dai * (1 - k))])
def den_len(R, cu, le, lua, sang, tu_sang=0):
    """(hình dưới trăng có bóng, ánh lửa, chỗ lửa đã dời về đúng ngọn lửa trong tranh)"""
    v, a = R[..., :3], R[..., 3]; H, W = a.shape; y, x = np.mgrid[:H, :W].astype('f4'); ruc = np.clip((v[..., 0] - .88) / .1, 0, 1) * np.clip((v[..., 1] - .42) / .15, 0, 1) * np.clip((.62 - v[..., 2]) / .2, 0, 1) * a; moi = []; L = np.zeros((H, W), 'f4'); giu = np.zeros((H, W), 'f4')
    for ds, laLua in ((lua, True), (sang, False)):
        for px, py, c in ds:
            px, py = px + le, py + le; w = ruc * (v[..., 1] > .55) * ((np.abs(x - px) < c * .8) & (np.abs(y - (py - c * .35)) < c * .95))
            if laLua and w.sum() > c * c * .012: ys, xs = np.nonzero(w > .3) if (w > .3).any() else (np.array([py]), np.array([px])); px, py = float(np.median(xs)), float(np.clip(np.percentile(ys, 80), py - c * .5, py + c * .2))
            if laLua: moi.append([px, py, c])
            r = c * (3.1 if laLua else 2.3); d2 = ((x - px) ** 2 + ((y - py + c * .3) * 1.35) ** 2) / (r * r); L += np.exp(-d2 * 2.2) * (1. if laLua else .7) + .35 * np.exp(-d2 * 14); giu = np.maximum(giu, np.exp(-((x - px) ** 2 + (y - py + c * .4) ** 2) / (c * .9) ** 2))
    k = (ruc * np.maximum(giu, .5))[..., None]; trang = v * TRANG * (1 - k) + v * k
    den = v * LUA * np.minimum(L, 1.25)[..., None] * .62 * a[..., None] + v * v * tu_sang * a[..., None]
    C = np.pad(cu, ((le, le), (le, le), (0, 0))); B = nd.grey_opening(np.where(la_bong(C), C[..., 3], 0), (9, 9)); than = (C[..., 3] > .5) & ~la_bong(C); D = nd.gaussian_filter(nd.grey_dilation(B, (7, 7)), 1.5); B = np.where(than, D * (nd.distance_transform_edt(than) < 9), B); lon, _ = nd.label((B > .04) | (a > .3)); B = np.where(np.isin(lon, np.unique(lon[a > .5])), B, 0); A = a + B * (1 - a); return np.dstack([trang * (a / np.maximum(A, .004))[..., None], A]), den.clip(0, 1), moi
def mat_na(R, cu_mau, le):
    """Chỗ nhuộm màu phe: phần đỏ của tranh nằm quanh lớp nhuộm cũ, trả về lớp xám để game nhân màu."""
    v, a = R[..., :3], R[..., 3]; mx, mn = v.max(-1), v.min(-1); do = np.clip(((mx - mn) / np.maximum(mx, .01) - .5) / .15, 0, 1) * np.clip((v[..., 0] - .22) / .1, 0, 1) * np.clip((.17 - (v[..., 1] - v[..., 2]) / np.maximum(mx - mn, .01)) / .08, 0, 1); q = np.pad(cu_mau[..., 3], le) > .3; q = nd.maximum_filter(q.astype('u1'), 19) > 0; m = nd.gaussian_filter(do * q, .5); m[m < .12] = 0; s = np.clip(v.max(-1) * 1.12, 0, 1); return np.dstack([np.repeat(s[..., None], 3, -1) * TRANG, np.minimum(m, 1) * a])
def nhuom(R, m, mau):
    k = m[..., 3:] / np.maximum(R[..., 3:], .01); c = np.array([mau >> 16, mau >> 8 & 255, mau & 255], 'f4') / 255; return np.dstack([R[..., :3] * (1 - k) + m[..., :3] / TRANG * c * k, R[..., 3]])
def ghi(i, f, q=85):
    os.makedirs(os.path.dirname(f), exist_ok=True); i.save(f, quality=q, method=6, **({'alpha_quality': 72} if i.mode == 'RGBA' else {}))
def nho_lai(R, co):
    x0, y0, x1, y1 = hop(R[..., 3], .3); i = R[y0:y1, x0:x1]; k = co / max(i.shape[:2]); return anh(co_anh(i, round(i.shape[1] * k), round(i.shape[0] * k)))
def vach_to(vao, cu, M):
    """Vách Tổ chưa từng có hình cũ: lấy vạt đất của Bãi Thuần Thú cỡ lớn làm thước, tự tạo bóng đổ."""
    s = M['trai_ky_3']; g = mang(Image.open(f'{cu}/cong_trinh/trai_ky_3.webp')); _, R, _ = dat(mang(Image.open(f'{vao}/trai_ky_3.png')), g, 0); A = dat_nen(R)
    for c in (1, 2, 3):
        t = mang(Image.open(f'{vao}/vach_to_{c}.png')); B = dat_nen(mang(Image.open(f'{vao}/vach_to_3.png'))); k = A[2] / B[2] * 1.03; v = co_anh(t, round(t.shape[1] * k), round(t.shape[0] * k)); a = v[..., 3]; H, W = a.shape; than = np.array(a > .5); b = nd.gaussian_filter(nd.shift(nd.zoom(a, (.55, 1), order=1), (0, 0)), 7); bong = np.zeros((H, W)); y1 = hop(a, .5)[3]; d = y1 - b.shape[0] - 4; d0 = max(0, d); bong[d0:d + b.shape[0], :W - 46] = b[d0 - d:, 46:]
        v = np.dstack([np.where(than[..., None], v[..., :3], 0), np.where(than, a, bong * .6)]); q = lambda x, y, z: [x * k, y * k, z]; lua = [q(763, 671, s['lua'][0][2])]
        M[f'vach_to_{c}'] = {'px': s['px'], 'x': B[0] * k + s['x'] - A[0], 'y': B[1] * k + s['y'] - A[1], 'mau': c > 1, 'hinh': v, 'lua': lua, 'khoi': [[lua[0][0], lua[0][1] - lua[0][2] * .7, lua[0][2] * .67]], **({'co': [q(966, 432, s['co'][0][2])]} if c == 3 else {})}
def co_bay(tranh, rong=96):
    """Lá cờ phất 12 khung từ một tranh cờ trắng: lớp vải có hình sọ trắng ngà, lớp _mau là phần vải nhuộm màu phe. Điểm neo ở giữa mép trên."""
    v = np.asarray(Image.open(tranh).convert('RGB')).astype('f4') / 255; l = v.mean(-1); nen = nd.label(l < .4)[0]; ngoai = nen == nen[2, 2]; vai = nd.gaussian_filter((~ngoai).astype('f4'), .8); x0, y0, x1, y1 = hop(vai, .5); so = nd.gaussian_filter((l < .55) & ~ngoai & (nd.distance_transform_edt(~ngoai) > 24), .8); cat = lambda m: np.asarray(Image.fromarray(m[y0:y1, x0:x1].astype('f4')).resize((rong, cao), 3)); cao = round(rong * (y1 - y0) / (x1 - x0)); l = np.where(nd.maximum_filter(so, 9) > .05, .92, l); L, A, S = cat(l), cat(vai).clip(0, 1), cat(so).clip(0, 1); p = 14; H, W = cao + p, rong + 2 * p; y, x = np.mgrid[:H, :W].astype('f4'); u, t = (x - p) / rong, y / cao; ra = {}
    for i in range(12):
        f = 2 * np.pi * i / 12; bien = np.clip(t, 0, 1) ** 1.25; pha = 2 * np.pi * (t * .85 + u * .35) - f; dx = np.sin(pha) * bien * .085 * rong; dy = np.sin(2 * np.pi * u * .8 - f) * bien * .03 * cao; m = lambda q: nd.map_coordinates(q, [y - dy + bien * 2, x - p - dx], order=1); sang = 1 + np.cos(pha) * bien * .2; g = np.clip(m(L) * sang * 1.06, 0, 1); a, k = m(A), m(S)
        ra[f'co_bay_{i:02d}'] = (anh(np.dstack([np.repeat((g * np.where(k > .5, 1.05, .8))[..., None], 3, -1) * np.array([1, .95, .84]), a])), 0.); ra[f'co_bay_{i:02d}_mau'] = (anh(np.dstack([np.repeat(g[..., None], 3, -1), a * (1 - k)])), 0.)
    return ra
def nha(vao, cu, ra):
    M = json.load(open(f'{cu}/cong_trinh/cong_trinh.json')); le = 40; vach_to(vao, cu, M); TEN = {'dai_tuong_1': 'dai_tuong_3', 'nha_lien_minh_1': 'nha_lien_minh_3'}
    for k, s in M.items():
        if k.startswith('tuong_'): continue  # tường trại do goi_rao.py đóng gói
        t = mang(Image.open(f'{vao}/{TEN.get(k, k)}.png')); c = s.pop('hinh') if 'hinh' in s else mang(Image.open(f'{cu}/cong_trinh/{k}.webp')); iou, R, dt = dat(t, c, le); R = tan_mep(R, 26, t, dt); tr, den, lua = den_len(R, c, le, s.get('lua', []), s.get('sang', []), .22 if k.startswith('mo_quang') else 0); b = hop(tr[..., 3]); o = lambda p: [round(p[0] - b[0], 1), round(p[1] - b[1], 1), p[2]]; cu_lua = s.get('lua', [])
        ghi(anh(tr[b[1]:b[3], b[0]:b[2]]), f'{ra}/cong_trinh/{k}.webp')
        if s['mau']:
            m = mat_na(R, c if k.startswith('vach_to') else mang(Image.open(f'{cu}/cong_trinh/{k}_mau.webp')), le); s['mau'] = bool((m[..., 3] > .3).sum() > 60); f = f'{ra}/cong_trinh/{k}_mau.webp'
            if s['mau']: ghi(anh(m[b[1]:b[3], b[0]:b[2]]), f)
            elif os.path.exists(f): os.remove(f)
        n = hop(den.max(-1), .02); d = anh(den[n[1]:n[3], n[0]:n[2]]); d = d.resize(((d.width + 1) // 2, (d.height + 1) // 2), 3); ghi(d, f'{ra}/cong_trinh/{k}_den.webp', 80); s['den'] = [round(float(n[0] - b[0]), 1), round(float(n[1] - b[1]), 1), 2.0]
        khoi = [([p[0] + lua[i][0] - le - cu_lua[i][0], p[1] + lua[i][1] - le - cu_lua[i][1], p[2]] if i < len(cu_lua) else p) for i, p in enumerate(s.get('khoi', []))]
        for q, ds in (('lua', lua), ('khoi', [[p[0] + le, p[1] + le, p[2]] for p in khoi]), ('sang', [[p[0] + le, p[1] + le, p[2]] for p in s.get('sang', [])]), ('co', treo(TEN.get(k, k), dt, [[p[0] + le, p[1] + le, p[2]] for p in s.get('co', [])]))):
            if q in s: s[q] = [[float(z) for z in o(p)] for p in ds]
        s.update(w=int(b[2] - b[0]), h=int(b[3] - b[1]), x=round(float(s['x'] + le - b[0]), 1), y=round(float(s['y'] + le - b[1]), 1)); print(k, round(float(iou), 2), flush=True)
        if f'{k[:-1]}{int(k[-1]) + 1}' not in M: ghi(nho_lai(t, 288), f'{ra}/cong_trinh/icon_{k[:-2]}.webp', 86)
    json.dump(M, open(f'{ra}/cong_trinh/cong_trinh.json', 'w'), separators=(',', ':'))
class Tam:
    """Một tấm gộp cũ: lấy từng khung ra nguyên cỡ."""
    def __init__(s, f): s.d = json.load(open(f + '.json')); s.i = Image.open(f + '.webp').convert('RGBA')
    def lay(s, k): q = s.d['frames'][k]; f, o, z = q['frame'], q['spriteSourceSize'], q['sourceSize']; c = Image.new('RGBA', (z['w'], z['h'])); c.paste(s.i.crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h'])), (o['x'], o['y'])); return c, q['anchor']['y']
def gop(ten, hinh, ra, che, q, ti_le, chung={}):
    b = {k: tuple(int(z) for z in hop(np.asarray(i).max(-1) if che == 'RGB' else np.asarray(i)[..., 3], 4)) for k, (i, _) in hinh.items()}; cd = {k: (x[2] - x[0], x[3] - x[1]) for k, x in b.items()}; W = be_rong(cd, 2048); vt, H = xep(cd, W); assert H <= 4096, H; A = Image.new(che, (W, H)); f = {}
    for k, (i, neo) in hinh.items(): (x, y), (w, h) = vt[k], cd[k]; A.paste(i.crop(b[k]), (x, y)); f[k] = {'frame': {'x': x, 'y': y, 'w': w, 'h': h}, 'rotated': False, 'trimmed': True, 'spriteSourceSize': {'x': b[k][0], 'y': b[k][1], 'w': w, 'h': h}, 'sourceSize': {'w': i.width, 'h': i.height}, 'anchor': {'x': .5, 'y': neo}}
    for k, g in chung.items(): f[k] = f[g]
    ghi(A, f'{ra}/{ten}@2x.webp', q); json.dump({'frames': f, 'meta': {'image': f'{ten}@2x.webp', 'format': 'RGBA8888', 'size': {'w': W, 'h': H}, 'scale': str(ti_le)}}, open(f'{ra}/{ten}@2x.json', 'w'), separators=(',', ':')); print(ten, W, H, os.path.getsize(f'{ra}/{ten}@2x.webp') // 1024, 'KB', flush=True)
def nguon(k):
    for c in (1, 3):
        n = k if c == 1 else k[:-4]
        if (c == 1 or k.endswith('_lon')) and n in BAI: return f'{BAI[n]}_{c}'
    return k
def canh(vao, cu, ra):
    C = f'{cu}/canh'; R_ = f'{ra}/canh'
    for ten, q in (('trai', 88), ('ban_do', 88), ('vat_lieu', 88), ('o_thu', 88), ('co_lm', 88), ('doanh_trai', 88)):
        T = Tam(f'{C}/{ten}@2x'); D = Tam(f'{C}/{ten}_den@2x') if os.path.exists(f'{C}/{ten}_den@2x.json') else None; fd = f'{C}/{ten}_diem.json'; diem = json.load(open(fd)) if os.path.exists(fd) else {}; hinh, den, chung = {}, {}, {}
        for k in T.d['frames']:
            if k.startswith('co_bay'): continue
            c, neo = T.lay(k); t = f'{vao}/{nguon(k)}.png'
            if k.startswith('doan_hang_'):
                if any(g.startswith('doan_hang_') for g in hinh): chung[k] = next(g for g in hinh if g.startswith('doan_hang_')); continue
                t = f'{vao}/doan_hang.png'
            if not os.path.exists(t): hinh[k] = (c, neo); print('giữ', k) if '_bay_' not in k and '_ca_' not in k else None; continue
            le = 8 * max(1, round(c.width * .06 / 8)); W, H = c.size; cx, cy = W / 2, neo * H; toi = lambda ds: [[p[0] * 2 + cx, p[1] * 2 + cy, p[2] * 2] for p in ds]; s = diem.get(k, {}); v = mang(c); cd_ = D is not None and k in D.d['frames']; iou, R, dt = dat(tranh := mang(Image.open(t)), v, le); R = tan_mep(R, 26 * c.width / 1000 + 6, tranh, dt) if s or k.startswith(('co_lm', 'doanh', 'o_', 'trai_')) else R; tr, dn, lua = den_len(R, v, le, toi(s.get('lua', [])), toi(s.get('sang', [])), (.22 if 'quang' in k else 0 if s else .3) if cd_ else 0); n = (cy + le) / (H + 2 * le)
            if 'co' in s: s['co'] = [[round((a - le - cx) / 2, 1), round((b - le - cy) / 2, 1), round(c_ / 2, 1)] for a, b, c_ in treo(nguon(k), dt, [[a + le, b + le, c_] for a, b, c_ in toi(s['co'])])]
            hinh[k] = (anh(tr), n)
            if cd_: d = anh(dn); den[k] = (d.resize((d.width // 2, d.height // 2), 3), n)
            if lua:
                g = toi(s['lua']); s['khoi'] = [[round(p[0] + (lua[i][0] - le - g[i][0]) / 2, 1), round(p[1] + (lua[i][1] - le - g[i][1]) / 2, 1), p[2]] if i < len(g) else p for i, p in enumerate(s.get('khoi', []))]; s['lua'] = [[round((p[0] - le - cx) / 2, 1), round((p[1] - le - cy) / 2, 1), round(p[2] / 2, 1)] for p in lua]
            if iou < .72: print('  khớp kém', k, round(float(iou), 2), flush=True)
        if ten in ('trai', 'ban_do'): hinh.update(co_bay(f'{vao}/co-phe.png'))
        gop(ten, hinh, R_, 'RGBA', q, 2, chung)
        if D: gop(f'{ten}_den', den, R_, 'RGB', 80, 1)
        if diem: json.dump(diem, open(f'{R_}/{ten}_diem.json', 'w'), separators=(',', ':'))
def nho(vao, cu, ra):
    """Hình cho thẻ và biểu tượng vật phẩm, giữ màu ban ngày."""
    lay = lambda t: mang(Image.open(f'{vao}/{t}.png'))
    for t in ('luong', 'go', 'da', 'quang', 'muoi_co', 'bun_den', 'cat_min', 'da_phien', 'go_noi', 'nhua_cay', 'san_ho_nhon', 'sung_thu', 'xuong_ca'): i = nho_lai(lay(t), 116); o = Image.new('RGBA', (120, 120)); o.paste(i, ((120 - i.width) // 2, (120 - i.height) // 2)); ghi(o, f'{ra}/bieu_tuong/{t}.webp', 90)
    for t in [f[:-5] for f in os.listdir(f'{cu}/hinh') if f.startswith('mo_')]: ghi(nho_lai(lay(nguon(t)), 200), f'{ra}/hinh/{t}.webp')
if __name__ == '__main__':
    for v in sys.argv[4:] or ('nha', 'canh', 'nho'): {'nha': nha, 'canh': canh, 'nho': nho}[v](*sys.argv[1:4])
