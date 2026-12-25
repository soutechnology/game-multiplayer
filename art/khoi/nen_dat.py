"""Vẽ nền đất lặp liền mạch 1024px: python nen_dat.py <thư mục ra> [mã …]. Lớp màu loang, hạt đất, rồi nét cỏ, sỏi, vân sóng."""
import sys, math, os
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter
N = 1024
def hx(s): return np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], 'f4')
def on(co, seed, bep=1.):
    """Nhiễu mịn tuần hoàn, trung bình 0, lệch chuẩn 1. co là cỡ đốm theo điểm ảnh."""
    v = gaussian_filter(np.random.RandomState(seed).normal(size=(N, N)).astype('f4'), (co * bep, co), mode='wrap'); return (v - v.mean()) / v.std()
def loang(mau, seed, co=90):
    """Nhiều màu gần nhau loang vào nhau, có mảng lớn lẫn mảng nhỏ."""
    v = on(co, seed, .62) * .7 + on(co / 3, seed + 1, .62) * .45 + on(co / 10, seed + 2, .62) * .2; v = np.clip((v + 1.5) / 3, 0, .999) * (len(mau) - 1); i = v.astype(int); f = v - i; f = (f * f * (3 - 2 * f))[..., None]; m = np.stack([hx(c) for c in mau]); return m[i] * (1 - f) + m[np.minimum(i + 1, len(mau) - 1)] * f
def ve(c, ham):
    """Vẽ nét ở cỡ gấp đôi trên khung có viền bao rồi cuộn mép lại cho liền mạch."""
    B = 64; im = Image.new('RGBA', ((N + 2 * B) * 2, (N + 2 * B) * 2)); d = ImageDraw.Draw(im); ham(lambda x, y: (int((x + B) * 2), int((y + B) * 2)), d); a = np.asarray(im.resize((N + 2 * B, N + 2 * B), 1)).astype('f4')
    for dx in (0, -N, N):
        for dy in (0, -N, N):
            x0, y0 = max(0, -B + dx), max(0, -B + dy); x1, y1 = min(N, N + B + dx), min(N, N + B + dy)
            if x1 <= x0 or y1 <= y0: continue
            q = a[y0 + B - dy:y1 + B - dy, x0 + B - dx:x1 + B - dx]; k = q[..., 3:] / 255; c[y0:y1, x0:x1] = c[y0:y1, x0:x1] * (1 - k) + q[..., :3] * k
    return c
def co(mau, n, dai, seed, am=150, cum=6):
    g = np.random.RandomState(seed); mat = on(70, seed + 9, .62)
    def f(P, d):
        for _ in range(n):
            x, y = g.uniform(0, N, 2)
            if g.normal() > mat[int(y), int(x)] + .6: continue
            m = hx(mau[g.randint(len(mau))]) * g.uniform(.88, 1.1)
            for _ in range(cum): a = g.normal() * .55; l = dai * g.uniform(.5, 1.1); u = x + g.normal() * 5; v = y + g.normal() * 2.5; q = (u + math.sin(a) * l, v - math.cos(a) * l * .8); w = 1.5; d.polygon([P(u - w, v), P(u + w, v), P(*q)], fill=(*[int(k) for k in m.clip(0, 255)], am))
    return f
def soi(mau, n, r, seed, am=220):
    g = np.random.RandomState(seed)
    def f(P, d):
        for _ in range(n):
            x, y = g.uniform(0, N, 2); s = r * g.uniform(.35, 1.) ** 1.6; m = hx(mau[g.randint(len(mau))]) * g.uniform(.9, 1.08); a = np.linspace(0, 6.283, 9)[:-1]; k = g.uniform(.8, 1.1, 8); p = lambda dx, dy, z: [P(x + dx + math.cos(t) * s * q * z, y + dy + math.sin(t) * s * q * .62 * z) for t, q in zip(a, k)]
            d.polygon(p(s * .22, s * .25, 1.06), fill=(40, 34, 40, 90)); d.polygon(p(0, 0, 1), fill=(*[int(v) for v in (m * .84).clip(0, 255)], am)); d.polygon(p(-s * .12, -s * .14, .72), fill=(*[int(v) for v in (m * 1.06).clip(0, 255)], am))
    return f
def cham(mau, n, r, seed, am=230):
    g = np.random.RandomState(seed)
    def f(P, d):
        for _ in range(n): x, y = g.uniform(0, N, 2); s = r * g.uniform(.6, 1.2); m = mau[g.randint(len(mau))]; X, Y = P(x, y); d.ellipse([X - s * 2, Y - s * 1.4, X + s * 2, Y + s * 1.4], fill=(*[int(v) for v in hx(m)], am))
    return f
def hat(c, seed, k=5.): return c * (1 + k / 255 * on(1.1, seed)[..., None])
def nut(seed, co_=26, day=.10):
    """Lưới vết nứt đất khô kiểu Voronoi, tuần hoàn."""
    from scipy.spatial import cKDTree
    g = np.random.RandomState(seed); n = int((N / co_) ** 2 / .62 * .62); p = g.uniform(0, N, (n, 2)); q = np.concatenate([p + [a * N, b * N] for a in (-1, 0, 1) for b in (-1, 0, 1)]) * [1, 1 / .62]; y, x = np.mgrid[:N, :N]; w = on(9, seed + 1) * 4; d, _ = cKDTree(q).query(np.c_[(x + w).ravel(), ((y + w) / .62).ravel()], k=2); return np.clip(1 - (d[:, 1] - d[:, 0]).reshape(N, N) / (co_ * day), 0, 1)[..., None]
def nen_co():
    c = loang(['#7d9a45', '#8ea94c', '#9cb556', '#a9bd63'], 1); c = ve(c, co(['#6f8f3e', '#86a549', '#b3c96c'], 5200, 15, 2, 120)); c = ve(c, co(['#c2d47c', '#9ab954'], 1500, 17, 3, 130)); return hat(ve(c, cham(['#f3e9c8', '#f0b4c0', '#ffe08a'], 90, 1.5, 4)), 5)
def nen_rung():
    c = loang(['#4a6f3a', '#557c41', '#62894a', '#6c9150'], 11, 80); c = ve(c, co(['#3e6433', '#4f7a3d', '#76a052'], 6200, 16, 12, 140)); c = ve(c, soi(['#8a6a45', '#9c7a4a', '#6d5a38'], 260, 4.5, 13, 150)); return hat(ve(c, co(['#83ad5a'], 1100, 18, 14, 130)), 15)
def nen_da():
    c = loang(['#837c8c', '#918a99', '#a099a6', '#aaa4ad'], 21, 100); k = nut(22, 90, .045); c = c * (1 - .30 * k); c = ve(c, soi(['#b9b2bf', '#a29aac', '#8c8597'], 900, 9, 23)); return hat(ve(c, co(['#7f9455', '#92a563'], 420, 11, 24, 130)), 25)
def nen_cat():
    y, x = np.mgrid[:N, :N]; w = on(60, 31, .6) * 26 + on(20, 35, .6) * 6; g = np.sin((y * 2 * np.pi * 26 + w * 2 * np.pi * 3.2) / N + x * 2 * np.pi * 2 / N)[..., None]; c = loang(['#d9b87c', '#e2c58b', '#e9cf9a', '#efd9a8'], 32, 110) * (1 + .035 * g); return hat(ve(c, soi(['#c9a878', '#f0e2c4', '#b8946a'], 220, 5, 33)), 34, 6)
def nen_ben():
    c = loang(['#a9bd8a', '#b8c592', '#cfcf9f', '#dcd5a8'], 41, 90); c = ve(c, soi(['#f2ead6', '#d9c7a4', '#c4b39a', '#e8c7b8'], 520, 5, 42)); return hat(ve(c, co(['#8fae6c', '#7ba070'], 1500, 13, 43, 130)), 44)
def nen_nuoc():
    a = on(46, 51, .5); b = on(22, 52, .5); r = np.exp(-(a * 5) ** 2) * .5 + np.exp(-(b * 4) ** 2) * .32; c = loang(['#1f7f97', '#2690a4', '#33a1b0'], 53, 130); return hat(c + r[..., None] * np.array([70, 92, 86], 'f4') * .55, 54, 2)
def nen_bien_vien():
    c = loang(['#a48f72', '#b49e7e', '#c0ab8a', '#c9b697'], 61, 100); c = c * (1 - .20 * nut(62, 46, .06)); c = ve(c, soi(['#d8ccb2', '#a08c76', '#8f7f70'], 420, 6, 63)); return hat(ve(c, co(['#a59a5e', '#8f9258'], 700, 12, 64, 130)), 65)
def nen_ron_nuoc():
    c = loang(['#3f6d78', '#4a7c84', '#578c90', '#5f8f8a'], 71, 90); c = c * (1 - .28 * nut(72, 60, .05)) + nut(73, 150, .02) * np.array([40, 120, 110], 'f4') * .55; c = ve(c, soi(['#7fa9a8', '#56808a', '#9cc4bd'], 420, 6, 74)); return hat(ve(c, cham(['#6fe0d0', '#e9f4ea'], 130, 1.6, 75)), 76)
def nen_day_can():
    c = loang(['#a7988c', '#b5a798', '#c4b6a4', '#cdbfae'], 81, 100); c = c * (1 - .24 * nut(82, 58, .06)); c = ve(c, soi(['#e6ddcf', '#d9a99c', '#9aa8a4'], 480, 6, 83)); return hat(ve(c, co(['#7d9c8c', '#6f8f86'], 420, 11, 84, 130)), 85)
def nen_trai():
    """Đất nện trong trại: nâu ấm, có dấu chân, sỏi nhỏ và cọng rơm."""
    c = loang(['#a98658', '#b89566', '#c3a273', '#ccae80'], 91, 70); c = c * (1 + .035 * on(5, 92, .6)[..., None]); c = ve(c, soi(['#d6c3a0', '#97805f', '#b3a08a'], 420, 5, 93)); return hat(ve(c, co(['#d9bd78', '#a38a52'], 380, 12, 94, 120, 3)), 95)
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for k in sys.argv[2:] or [k for k in list(globals()) if k.startswith('nen_')]: Image.fromarray((globals()[k]().clip(0, 255) + .5).astype('u1')).save(f'{sys.argv[1]}/{k}.webp', quality=88, method=4); print(k)
