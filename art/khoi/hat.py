"""Hạt hiệu ứng: lửa 20 khung, khói, bụi, tia, quầng sáng, lá, giọt nước, vệt chém. python hat.py <thư mục ra> <thư mục hình của lua_that.py>. Ra hat@2x và no@2x."""
import sys, json
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
def luoi_(w, h): y, x = np.mgrid[:h, :w]; return (x + .5) / w * 2 - 1, (y + .5) / h * 2 - 1
def that(d, ten, i): return Image.open(f'{d}/{ten}_{i:02d}.png').convert('RGBA')  # hình dựng bằng lua_that.py
def tan_mep(im): v = np.asarray(im).astype(float).copy(); h, w = v.shape[:2]; x, y = luoi_(w, h); v[..., 3] *= np.clip((1 - np.hypot(x, y)) * 4, 0, 1); return Image.fromarray(v.astype('u1'))  # mờ dần ra mép ô
def nhieu_lap(w, h, co, seed): v = gaussian_filter(np.random.RandomState(seed).normal(size=(h, w)), co, mode='wrap'); return v / v.std()
def anh(rgb, a): return Image.fromarray((np.dstack([np.broadcast_to(rgb, (*a.shape, 3)), a]).clip(0, 1) * 255 + .5).astype('u1'), 'RGBA')
def bac(v, moc): x = [m[0] for m in moc]; return np.stack([np.interp(v, x, [m[1][i] for m in moc]) for i in range(3)], -1)
def cum(s, seed, mem=1.4):
    x, y = luoi_(s, s); r = np.hypot(x, y); n = nhieu_lap(s, s, s / 11, seed) * .16 + nhieu_lap(s, s, s / 26, seed + 1) * .07; a = np.clip((.80 - r + n) * mem, 0, 1); sang = .78 + .22 * np.clip(-(x * .5 + y) * .8 + n * 1.2, -1, 1); return a, sang[..., None]
def main(ra, d):
    H = {f'lua_{i:02d}': (that(d, 'lua', i), (.5, .955)) for i in range(20)}; g = lambda a, c=(1, 1, 1): (anh(np.array(c), a), (.5, .5))
    for i in range(4): H[f'khoi_{i}'] = (that(d, 'khoi', i), (.5, .5))
    for i in range(3): a, s = cum(80, 30 + i, 2.2); H[f'bui_{i}'] = (anh(s, a * .9), (.5, .5))
    x, y = luoi_(192, 192); r = np.hypot(x, y); H['quang'] = g(np.clip(1 - r, 0, 1) ** 2.2); x, y = luoi_(48, 48); r = np.hypot(x, y); H['dom'] = g(np.clip(1.15 * np.exp(-(r * 2.6) ** 2) + .8 * np.exp(-(r * 7) ** 2), 0, 1) * (r < 1)); H['tia'] = g(np.clip(np.exp(-(np.abs(x) * 9) ** 1.2) * np.exp(-(np.abs(y) * 2.1) ** 2) + np.exp(-(np.abs(y) * 9) ** 1.2) * np.exp(-(np.abs(x) * 2.1) ** 2), 0, 1) * (r < 1))
    x, y = luoi_(24, 96); H['vet'] = g(np.clip(1 - np.abs(x) / (.9 * np.sqrt(np.clip((y + 1) / 2, 0, 1)) + .01), 0, 1) * np.clip((y + 1) / 2, 0, 1) * np.clip((1 - y) * 6, 0, 1))
    x, y = luoi_(256, 256); r = np.hypot(x, y); H['vong'] = g(np.exp(-((r - .82) / .055) ** 2) + .35 * np.clip((r - .35) / .5, 0, 1) ** 2 * (r < .82)); a = np.arctan2(y, x); H['chop'] = g(np.clip((.5 + .5 * np.cos(a * 8)) ** 6 * (1 - r) * 1.7 + np.clip(1 - r * 2.4, 0, 1) * 1.2, 0, 1) * (r < 1))
    a2 = (np.arctan2(y, x) + np.pi * .5) / np.pi; k = np.clip(1 - np.abs(a2 - .5) * 2, 0, 1); ngoai, trong = .92, .92 - .42 * k; H['chem'] = g(np.clip((r - trong) / .10, 0, 1) * np.clip((ngoai - r) / .035, 0, 1) * k ** .5 * np.clip(.35 + 1.1 * (r - trong) / (ngoai - trong + 1e-3), 0, 1))
    for i, (c1, c2) in enumerate((((.45, .68, .28), (.70, .84, .38)), ((.85, .55, .20), (.95, .75, .35)), ((.95, .60, .70), (1, .84, .88)))): x, y = luoi_(40, 24); w = .8 * np.sqrt(np.clip(1 - x * x, 0, 1)) * (1 - .3 * x); k = np.clip((w - np.abs(y)) * 8, 0, 1); H[f'la_{i}'] = (anh(np.where((y < 0)[..., None], np.array(c2), np.array(c1)) * (1 - .3 * (np.abs(y) < .09))[..., None], k), (.5, .5))
    x, y = luoi_(24, 40); H['giot'] = g(np.clip((.72 - np.hypot(x * (1.15 + .9 * np.clip(-y, 0, 1)), np.where(y > 0, y * 1.25, y * .78))) * 7, 0, 1) * .9, (.78, .95, 1))
    A = Image.new('RGBA', (648, 486)); [A.paste(tan_mep(that(d, 'no', i)), (i % 4 * 162 + 1, i // 4 * 162 + 1)) for i in range(12)]; A.save(f'{ra}/no@2x.webp', quality=88, method=6)
    json.dump({'frames': {f'no_{i:02d}': {'frame': {'x': i % 4 * 162 + 1, 'y': i // 4 * 162 + 1, 'w': 160, 'h': 160}, 'sourceSize': {'w': 160, 'h': 160}, 'spriteSourceSize': {'x': 0, 'y': 0, 'w': 160, 'h': 160}} for i in range(12)}, 'animations': {'no': [f'no_{i:02d}' for i in range(12)]}, 'meta': {'image': 'no@2x.webp', 'scale': '2', 'size': {'w': 648, 'h': 486}}}, open(f'{ra}/no@2x.json', 'w'), separators=(',', ':'))
    W = 1024; X = Y = cao = 0; vt = {}
    for k, (im, _) in sorted(H.items(), key=lambda q: -q[1][0].height):
        if X + im.width + 4 > W: X, Y, cao = 0, Y + cao, 0
        vt[k] = (X + 2, Y + 2); X += im.width + 4; cao = max(cao, im.height + 4)
    A = Image.new('RGBA', (W, Y + cao)); [A.paste(im, vt[k]) for k, (im, _) in H.items()]; A.save(f'{ra}/hat@2x.webp', quality=92, method=6, alpha_quality=95)
    json.dump({'frames': {k: {'frame': {'x': vt[k][0], 'y': vt[k][1], 'w': im.width, 'h': im.height}, 'sourceSize': {'w': im.width, 'h': im.height}, 'spriteSourceSize': {'x': 0, 'y': 0, 'w': im.width, 'h': im.height}, 'anchor': {'x': n[0], 'y': n[1]}} for k, (im, n) in H.items()}, 'meta': {'image': 'hat@2x.webp', 'scale': '2', 'size': {'w': W, 'h': Y + cao}}}, open(f'{ra}/hat@2x.json', 'w'), separators=(',', ':')); print(A.size)
if __name__ == '__main__': main(*sys.argv[1:3])
