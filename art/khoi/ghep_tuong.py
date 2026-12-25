"""Đặt chân dung (nền trong) lên nền màu phe: python ghep_tuong.py <thư mục chân dung> <thư mục ra> [cỡ]"""
import sys, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
PHE = {'do_thach_kien': '#7d63c9', 'kieu_thanh_moc': '#3fa06a', 'le_hai_trieu': '#2592c9', 'ma_phi_van': '#dc4a70', 'sa_nhuoc_lan': '#e3a21f',
       'lam_truc_vi': '#3fa06a', 'ho_ne_sinh': '#7d63c9', 'trinh_bach_lang': '#2592c9', 'quach_mai': '#dc4a70', 'cat_tham': '#e3a21f', 'vong_trieu': '#2a9d9a'}
CANH = {'lam_truc_vi': 'kieu_thanh_moc', 'ho_ne_sinh': 'do_thach_kien', 'trinh_bach_lang': 'song', 'quach_mai': 'ma_phi_van', 'cat_tham': 'sa_nhuoc_lan', 'vong_trieu': 'song'} # nền theo phe
S = 1024
def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
def la_(d, x, y, w, h, a, c):
    t = np.linspace(0, 1, 40); q = np.r_[np.c_[w * np.sin(np.pi * t ** .8), -h * t], np.c_[-w * np.sin(np.pi * t[::-1] ** .8), -h * t[::-1]]]; k = math.radians(a); q = q @ np.array([[math.cos(k), math.sin(k)], [-math.sin(k), math.cos(k)]]) + [x, y]; d.polygon([tuple(p) for p in q], fill=c)
def canh_vat(ma, d, lop, c):
    """Hình bóng phía sau, lop 0 xa, lop 1 gần."""
    ma = CANH.get(ma, ma)
    if ma == 'kieu_thanh_moc':
        for x, a, h in (((120, -18, 560), (330, -6, 640), (760, 8, 660), (930, 20, 560)) if lop == 0 else ((-10, -30, 620), (60, 12, 470), (990, -14, 480), (1040, 26, 640))): la_(d, x, 1060, h * .21, h, a, c)
    elif ma == 'do_thach_kien':
        for x, w, h in (((250, 150, 620), (430, 120, 760), (800, 150, 700)) if lop == 0 else ((40, 170, 560), (180, 110, 380), (900, 130, 430), (1010, 170, 640))): d.polygon([(x - w / 2, 1024), (x - w * .42, 1024 - h), (x + w * .3, 1024 - h - 30), (x + w / 2, 1024)], fill=c)
    elif ma in ('le_hai_trieu', 'song'):
        if lop == 0:
            for i, y in enumerate((610, 700, 800)): d.polygon([(0, 1024)] + [(x, y - 34 * abs(math.sin(x / 95 + i * 1.3)) ** .7) for x in range(0, 1030, 8)] + [(1024, 1024)], fill=c if i % 2 == 0 else tuple(int(v * .93) for v in c[:3]) + (255,))
        elif ma == 'le_hai_trieu': d.polygon([(862, 1024), (884, 330), (916, 330), (940, 1024)], fill=c); d.polygon([(840, 338), (960, 338), (930, 300), (870, 300)], fill=c)
    elif ma == 'ma_phi_van':
        r = np.random.RandomState(3 + lop)
        for i in range(70): x = r.uniform(-60, 1024); h = r.uniform(180, 420) * (1.25 if lop == 0 else .9); t = np.linspace(0, 1, 14); q = [(x + h * .75 * k ** 1.9, 1040 - h * k + h * .22 * k ** 3) for k in t]; d.line(q, fill=c, width=10 if lop else 7, joint='curve')
    else:
        if lop == 0: d.polygon([(60, 1024), (90, 520), (150, 400), (260, 350), (380, 400), (440, 520), (470, 1024), (380, 1024), (355, 580), (310, 480), (255, 455), (205, 485), (165, 590), (160, 1024)], fill=c); d.polygon([(500, 1024)] + [(x, 760 - 130 * math.sin((x - 500) / 524 * 2.4)) for x in range(500, 1030, 8)] + [(1024, 1024)], fill=c)
        else: d.polygon([(0, 1024)] + [(x, 850 - 60 * math.sin(x / 150 + .6)) for x in range(0, 1030, 8)] + [(1024, 1024)], fill=c)
def nen(ma):
    c = rgb(PHE[ma]); y, x = np.mgrid[0:S, 0:S] / S; r = np.hypot(x - .47, y - .40); w = np.clip(1 - r / .72, 0, 1)[..., None] ** 1.3; kem = rgb('#fff0cf')
    a = (c * .50) * (1 - w) + (c * .45 + kem * .55) * w; im = Image.fromarray(a.clip(0, 255).astype('u1')).convert('RGBA')
    for lop, (k, mo) in enumerate(((.62, 9), (.36, 5))):
        l = Image.new('RGBA', (S, S), (0, 0, 0, 0)); m = tuple(int(q) for q in (c * k + (kem * .22 if lop == 0 else 0))) + (255,); canh_vat(ma, ImageDraw.Draw(l), lop, m); l = l.filter(ImageFilter.GaussianBlur(mo)); l.putalpha(l.getchannel('A').point(lambda v: int(v * (.55 if lop == 0 else .8)))); im.alpha_composite(l)
    if ma == 'le_hai_trieu':
        g = np.exp(-((x - .878) ** 2 + (y - .30) ** 2) / .010)[..., None]; q = np.asarray(im).astype(float); q[..., :3] = q[..., :3] * (1 - .85 * g) + rgb('#ffd98a') * .85 * g; im = Image.fromarray(q.clip(0, 255).astype('u1'), 'RGBA')
    return im
def ghep(vao, ra, ma, co=512):
    n = nen(ma); t = Image.open(f'{vao}/{ma}.png').convert('RGBA').resize((S, S), Image.LANCZOS); a = t.getchannel('A')
    b = Image.new('RGBA', (S, S), (30, 18, 30, 0)); b.putalpha(a.filter(ImageFilter.GaussianBlur(26)).point(lambda v: int(v * .45))); n.alpha_composite(b, (0, 0)); n.alpha_composite(t)
    y = np.linspace(0, 1, S)[:, None]; q = np.asarray(n)[..., :3].astype(float); q = q * (1 - .34 * np.clip((y - .78) / .22, 0, 1) ** 1.5)[..., None]
    im = ImageEnhance.Color(Image.fromarray(q.clip(0, 255).astype('u1'))).enhance(1.06).resize((co, co), Image.LANCZOS); im.save(f'{ra}/{ma}.png', optimize=True)
if __name__ == '__main__':
    os.makedirs(sys.argv[2], exist_ok=True)
    for ma in PHE:
        if os.path.exists(f'{sys.argv[1]}/{ma}.png'): ghep(sys.argv[1], sys.argv[2], ma, int(sys.argv[3]) if len(sys.argv) > 3 else 512)
