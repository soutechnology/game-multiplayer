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
# Vị trí hai con ngươi và miệng trên ảnh 1024, đọc bằng mắt. Tướng che miệng hoặc râu rậm thì không có miệng.
def _o(*q): return [(256 + x * 1.024, 205 + y * 1.024) for x, y in q]
MAT = {'cat_tham': _o((163, 350), (270, 350)), 'do_thach_kien': _o((262, 207), (355, 205)), 'ho_ne_sinh': _o((212, 283), (327, 281), (262, 372)), 'kieu_thanh_moc': _o((232, 318), (342, 315), (285, 403)),
       'lam_truc_vi': _o((163, 320), (272, 320), (222, 410)), 'le_hai_trieu': _o((153, 280), (272, 280), (212, 378)), 'ma_phi_van': _o((142, 278), (272, 275), (203, 380)), 'quach_mai': _o((223, 297), (332, 295), (275, 385)),
       'sa_nhuoc_lan': _o((157, 297), (272, 297), (218, 390)), 'trinh_bach_lang': _o((140, 277), (252, 277), (200, 368)), 'vong_trieu': _o((193, 296), (306, 296), (250, 385))}
def lay(v, X, Y):
    """Lấy mẫu song tuyến tính tại toạ độ (X, Y)."""
    X = X.clip(0, S - 1.01); Y = Y.clip(0, S - 1.01); i = X.astype(int); j = Y.astype(int); u = (X - i)[..., None]; w = (Y - j)[..., None]
    return (v[j, i] * (1 - u) + v[j, i + 1] * u) * (1 - w) + (v[j + 1, i] * (1 - u) + v[j + 1, i + 1] * u) * w
def mo(a, r): return np.asarray(Image.fromarray((a.clip(0, 1) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(r))).astype('f4') / 255
def trau(t, ma):
    """Trau chuốt trên ảnh dựng: mắt to hơn, má và môi hồng, đốm sáng trong mắt, viền sáng quanh người."""
    v = np.asarray(t).astype('f4') / 255; v[..., :3] *= v[..., 3:]; Y, X = np.mgrid[0:S, 0:S].astype('f4'); q = MAT[ma]; hai = q[:2]; cach = hai[1][0] - hai[0][0]; X2, Y2 = X.copy(), Y.copy()
    for x, y in hai: # phóng quanh mắt, tan dần ra ngoài nên không lộ mép
        R = cach * .54; r = np.hypot(X - x, (Y - y) * 1.12); k = .27 * np.clip(1 - (r / R) ** 2, 0, 1) ** 1.4; X2 -= (X - x) * k; Y2 -= (Y - y) * k
    v = lay(v, X2, Y2); A = v[..., 3]; c = v[..., :3] / np.maximum(A, 1e-3)[..., None]
    if len(q) > 2:
        mx, my = q[2]
        for x, y in hai: # má hồng
            g = np.exp(-(((X - (x + (x - mx) * .22)) / (cach * .24)) ** 2 + ((Y - (y * .42 + my * .58)) / (cach * .17)) ** 2)); c = c * (1 - .20 * g[..., None] * np.array([-.10, .62, .50]))
        g = np.exp(-(((X - mx) / (cach * .34)) ** 4 + ((Y - my) / (cach * .085)) ** 4)); c = c * (1 - .30 * g[..., None] * np.array([-.12, .55, .42]))
    for x, y in hai: # một đốm lớn trên trái, một vệt nhỏ dưới phải
        for dx, dy, r0, m in ((-.085, -.085, .050, 1), (.07, .085, .026, .6)): g = np.clip(1.6 - 1.6 * np.hypot(X - x - dx * cach, Y - y - dy * cach) / (r0 * cach) + .3, 0, 1) * m; c = c * (1 - g[..., None]) + g[..., None]
    trong = mo(A, 13); dx = np.roll(trong, -9, 1) - np.roll(trong, 9, 1); dy = np.roll(trong, -9, 0) - np.roll(trong, 9, 0); dx[:, :10] = dx[:, -10:] = 0; dy[:10] = dy[-10:] = 0; phe = rgb(PHE[ma]) / 255
    vien = np.clip(-dx * 1.1 + dy * .55, 0, 1) ** 1.3; vien2 = np.clip(dx * .9 + dy * .5, 0, 1) ** 1.3 # phải lạnh theo màu phe, trái ấm
    c = c + vien[..., None] * (phe * .6 + .5) * .95 + vien2[..., None] * np.array([1, .80, .50]) * .45
    l = c.mean(-1, keepdims=True); c = l + (c - l) * 1.10; c = np.clip(c, 0, 1.4); c = c / (1 + np.clip(c - .82, 0, 1) * .55); c = c.clip(0, 1); c = c * .72 + (c * c * (3 - 2 * c)) * .28
    return Image.fromarray((np.dstack([c, A]).clip(0, 1) * 255 + .5).astype('u1'))
def hat_sang(im, ma):
    """Đốm sáng mờ bay phía sau, nhiều cỡ."""
    r = np.random.RandomState(len(ma) * 7); l = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(l); c = tuple(int(x * .45 + 255 * .55) for x in rgb(PHE[ma]))
    for i in range(46): x, y, k = r.uniform(0, S), r.uniform(0, S * .8), r.choice([3, 5, 8, 15], p=[.4, .3, .2, .1]); d.ellipse([x - k, y - k, x + k, y + k], fill=c + (int(r.uniform(60, 190) / (1 + k * .09)),))
    im.alpha_composite(l.filter(ImageFilter.GaussianBlur(1.6)))
def ghep(vao, ra, ma, co=512):
    n = nen(ma); c = rgb(PHE[ma]); y, x = np.mgrid[0:S, 0:S] / S; g = np.exp(-(((x - .5) / .42) ** 2 + ((y - .36) / .40) ** 2))[..., None]; tia = (.5 + .5 * np.sin(np.arctan2(y - 1.15, x - .5) * 34))[..., None] * np.clip(1 - y * 1.1, 0, 1)[..., None]
    q = np.asarray(n).astype('f4'); q[..., :3] = q[..., :3] * (.70 + .55 * g) + (c * .4 + 120) * (.30 * g + .10 * tia); n = Image.fromarray(q.clip(0, 255).astype('u1')); hat_sang(n, ma)
    t = trau(Image.open(f'{vao}/{ma}.png').convert('RGBA').resize((S, S), Image.LANCZOS), ma); a = t.getchannel('A')
    b = Image.new('RGBA', (S, S), (20, 10, 26, 0)); b.putalpha(a.filter(ImageFilter.GaussianBlur(22)).point(lambda v: int(v * .55))); n.alpha_composite(b, (0, 10)) ; n.alpha_composite(t)
    q = np.asarray(n)[..., :3].astype('f4'); q = q * (1 - .42 * np.clip((y - .74) / .26, 0, 1) ** 1.5)[..., None]; q = q + mo(np.clip(q.mean(-1) / 255 - .72, 0, 1) * 2, 18)[..., None] * 34
    im = ImageEnhance.Color(Image.fromarray(q.clip(0, 255).astype('u1'))).enhance(1.08).resize((co, co), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 60, 2)); im.save(f'{ra}/{ma}.webp', quality=88, method=6)
if __name__ == '__main__':
    os.makedirs(sys.argv[2], exist_ok=True)
    for ma in PHE:
        if os.path.exists(f'{sys.argv[1]}/{ma}.png'): ghep(sys.argv[1], sys.argv[2], ma, int(sys.argv[3]) if len(sys.argv) > 3 else 512)
