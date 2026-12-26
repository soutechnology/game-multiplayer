"""Vùng nhà của năm phe, làm nền cho màn chọn phe trên trang web.
python vung_phe_web.py chup <phe> <tệp .exr> <rộng> <mẫu>
python vung_phe_web.py hoan <phe> <tệp .exr> <tên ra>     # ra <tên>.webp và <tên>_gan.webp

Tệp _gan là độ gần, trắng là sát máy, đen là xa: trang web xê dịch từng điểm theo nó để cảnh có chiều sâu khi rê chuột
hoặc nghiêng máy. Khoảng giữa phía trước để trống cho thủ lĩnh đứng."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ['KIEU'] = 'dem'
import numpy as np, bpy
import mau_trai as mt
THAT = mt.ngon_lua, mt.la_co  # bản có hình thật, trước khi cong_trinh_dem thay bằng bản chỉ ghi chỗ
import cong_trinh_dem as ct, canh_ban_do as cb, ban_do_dem as bd, canh, do_vat
from mathutils import Vector
from PIL import Image
from scipy.ndimage import gaussian_filter
from hinh_khoi import *
def ngon_lua(g, p, k, lech=0): THAT[0](g, p, k, lech)
def la_co(g, p, cao, rong, dai, s, lech=0, mau=None): THAT[1](g, p, cao, rong, dai, s, lech, canh.MAU_THU[0])
for m in (mt, ct, cb, bd): m.ngon_lua, m.la_co = ngon_lua, la_co
MAU = {'lam_uoc': '#3fa065', 'thach_tran': '#7d5fc7', 'hai_dang': '#2b8fd0', 'ky_nguyen': '#dd4668', 'sa_lu': '#e0a01f'}
RS = np.random.RandomState; TILE = 3 / 2; CHAN = .60; RONG = .92; K = ct.K
def srgb8(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
def dat(ham, x0=60, y1=90, n=560, m=520):
    """Mặt đất: ham(q, khoảng cách) trả về độ cao và màu. Lưới dày ở gần, thưa ở xa."""
    u = np.linspace(-1, 1, n); x = np.sign(u) * np.abs(u) ** 1.7 * x0; y = -8 + np.linspace(0, 1, m) ** 2.2 * (y1 + 8); X, Y = np.meshgrid(x, y, indexing='ij'); q = np.c_[X.ravel(), Y.ravel(), 0 * X.ravel()]; z, c = ham(q)
    i = np.arange(n * m).reshape(n, m); a, b, d, e = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel(); canh.luoi(np.c_[q[:, :2], z], np.r_[np.c_[a, b, d], np.c_[a, d, e]], np.asarray(c).clip(0, 1), 'da_tang')
def phang(q, xa=9, k=1.): return .05 * nhieu(q, .8, 3) + .018 * nhieu(q, 4, 4) + k * np.clip((np.abs(q[:, 0]) - 5) / 8, 0, 1) ** 2 * .5
def co_day(n, vung, cao, mau, seed=3, trong=2.2, nghieng=.0):
    """Cỏ đứng từng lá, chừa khoảng trống giữa cảnh."""
    r = RS(seed); x = r.uniform(-vung[0], vung[0], n); y = vung[1] + (vung[2] - vung[1]) * r.uniform(size=n) ** 1.6; giu = (np.hypot(x / 1.3, y + 1) > trong) & (nhieu(np.c_[x, y, 0 * x], .7, 5) > -.35); x, y = x[giu], y[giu]; n = len(x); h = cao * r.uniform(.5, 1.25, n); a = r.uniform(0, 6.28, n); w = .018 * (1 + h); ng = nghieng + r.normal(size=n) * .22
    B = np.c_[x, y, phang(np.c_[x, y, 0 * x])]; e = np.c_[np.cos(a), np.sin(a), 0 * a] * w[:, None]; T = B + np.c_[ng * h, r.normal(size=n) * .15 * h, h]; G = B + np.c_[ng * h * .3, 0 * h, h * .55]; V = np.stack([B - e, B + e, G + e * .7, G - e * .7, T], 1).reshape(-1, 3); j = np.arange(n)[:, None] * 5; F = np.concatenate([j + [0, 1, 2], j + [0, 2, 3], j + [3, 2, 4]]); c = np.stack([hx(q) for q in mau])[r.randint(0, len(mau), n)] * r.uniform(.7, 1.2, n)[:, None]; C = np.repeat(c, 5, 0) * np.tile([.35, .35, .8, .8, 1.25], n)[:, None]; canh.luoi(V, F, C.clip(0, 1), 'vai')
def trai(p, x, y, k, z=0):  g = K(None, x, y, z, k); bd.trai_2(p)(g); return g
def da_lon(x, y, r, s, z=0): mt.da(None, (x, y, r * .35 + z), r, s)
def cot(x, y, h, w, s, z0=-.3, mau='#6b6478'):
    """Trụ đá xếp nhiều khối, khối nào cũng lệch đi một chút."""
    r = RS(s); z = z0; k = w
    while z < h: d = r.uniform(.45, .8) * w; o = canh.khop('c', None, (x + r.normal() * .05 * w, y, z + d / 2)); o.rotation_euler = (r.normal() * .05, r.normal() * .05, r.uniform(0, 1.6)); f = hop([0, 0, 0], [k / 2, k / 2, d * .5], .06 * w, mau); mt.dung(o, lambda P: (f(P)[0] - .035 * w * nhieu(P / w, 2.6, s), hx(mau) * (1 + .3 * nhieu(P / w, 1.7, s + 2))[:, None]), [-k * .8] * 3, [k * .8] * 3, .055 * w, 'da_tang'); z += d * .97; k *= r.uniform(.88, 1.0)

def lam_uoc():
    def f(q): n = nhieu(q, .5, 9); c = hx('#4c3e2b') * (1 + .35 * nhieu(q, 2.2, 5))[:, None]; m = np.clip(n * 2 + (np.hypot(q[:, 0], q[:, 1] + 1) - 2.6) * .6, 0, 1)[:, None]; return phang(q), c * (1 - m) + hx('#2f4a2b') * (1 + .3 * nhieu(q, 3, 6))[:, None] * m
    dat(f); trai('lam_uoc', -4.4, 9.5, 1.15, 8); r = RS(3)
    for i, (x, y, w) in enumerate(((-6.6, 1.6, 1.05), (6.4, 2.6, 1.2), (3.4, 11, 1.15), (-9.6, 8.5, 1.4), (9.6, 9.5, 1.5), (-1.0, 19, 1.4), (6.2, 18, 1.5), (-7.5, 19, 1.5), (12.5, 21, 1.8), (-14, 18, 1.8), (1.9, 29, 1.7), (-4.5, 31, 1.8), (9, 33, 2), (-13, 34, 2), (18, 32, 2))):
        H = 21
        def than(P): a = np.arctan2(P[:, 1], P[:, 0]); R = np.hypot(P[:, 0], P[:, 1]); z = P[:, 2]; b = w * (.50 + .55 * np.exp(-z / (.55 * w)) * (.65 + .35 * np.cos(a * 5 + i)) + .03 * np.sin(a * 13 + z * .8 + i)); v = nhieu(P * [1, 1, .22], 3.2, i); reu = np.clip(1.2 - z / 2.4 + v, 0, 1)[:, None] * .75; return (R - b - .06 * v) * .7, hx('#5a4433') * (1 + .5 * v)[:, None] * (1 - reu) + hx('#3f6a38') * reu
        o = canh.khop('cay', None, (x, y, -.05)); mt.dung(o, than, [-w * 1.7, -w * 1.7, 0], [w * 1.7, w * 1.7, H], .085 * w, 'da_tang')
        for j in range(3 if i < 5 else 0):  # dây leo buông
            a = r.uniform(3.6, 5.8); p = np.array([math.cos(a) * w * .8, math.sin(a) * w * .8, 0]); mt.soi([(np.array([p * (1 + .15 * math.sin(t * 5)) + [0, 0, 8 - 6.5 * t] for t in np.linspace(0, r.uniform(.6, 1), 10)]), [.03] * 10)], '#3d5a30', 'long', o)
    for i in range(14): x = r.uniform(-9, 9); y = r.uniform(3, 15); x += np.sign(x) * 2.2; mt.bui_cay(K(None, x, y, i * 60), i, r.uniform(.9, 1.7), None)
    for i, (x, y, k) in enumerate(((-3.5, .8, 1.3), (-3.1, 1.1, .8), (4.1, 1.4, 1.4), (4.5, .9, .9), (-5.0, -1.0, 1.1), (5.2, -.7, 1.0), (2.8, 5.0, 1.2), (-2.2, 5.4, 1.1))):  # nấm phát sáng
        o = K(None, x, y, 0, k * .8); mt.dung(o, gop(.03, ong([0, 0, 0], [.03, 0, .42], .07, .05, '#cfd8c0'), cau([.03, 0, .44], [.27, .27, .14], '#63e0a0')), [-.32, -.32, -.02], [.36, .32, .62], .022, 'mat_lua' if i % 2 else 'vai'); do_vat.sang(o, (0, -.25, .35), 26 * k, (.25, 1, .55), .2)
    co_day(26000, (12, -4.5, 16), .34, ('#4d7a3c', '#3c6233', '#6a9448')); [da_lon(x, y, k, i + 3) for i, (x, y, k) in enumerate(((-4.4, -.2, .4), (5.6, .4, .5), (3.4, 3.8, .35)))]
def thach_tran():
    def f(q): R = np.hypot(q[:, 0], q[:, 1] + 1); v = np.abs(nhieu(q, .9, 6)); nut = np.clip(1 - v * 14, 0, 1); c = hx('#5d5870') * (1 + .30 * nhieu(q, 1.4, 5))[:, None]; return phang(q) - .05 * nut, c * (1 - .7 * nut)[:, None]
    dat(f); trai('thach_tran', -4.6, 10, 1.2, 8)
    def ban(x, y, r0, H, s):  # núi đỉnh phẳng, vách dựng nhiều bậc
        def g(P): a = np.arctan2(P[:, 1], P[:, 0]); R = np.hypot(P[:, 0], P[:, 1]); z = P[:, 2]; b = z / H * 5; bac = np.floor(b) + np.clip((b % 1 - .75) * 4, 0, 1); w = r0 * (1.32 - .085 * bac) * (1 + .09 * np.sin(a * 5 + s) + .05 * np.sin(a * 11 + s * 2)); d = np.maximum(R - w - .12 * r0 * nhieu(P / r0, 2.3, s), z - H); return d * .6, np.where((z > H - .35)[:, None], hx('#6d7f60'), hx('#7a7192') * (.75 + .3 * np.sin(z * 3.2 + nhieu(P / r0, 1.5, s)))[:, None])
        o = canh.khop('ban', None, (x, y, -.4)); mt.dung(o, g, [-r0 * 1.65, -r0 * 1.65, 0], [r0 * 1.65, r0 * 1.65, H + .3], r0 / 20, 'da_tang')
    for q in ((8.5, 13, 2.6, 7.0, 1), (15, 21, 4, 10, 2), (-13, 17, 3.4, 8.5, 3), (4, 30, 3.6, 9, 4), (-22, 32, 6, 13, 5), (26, 40, 7, 15, 6), (-7, 44, 5, 12, 7)): ban(*q)
    [cot(x, y, h, w, i + 2) for i, (x, y, h, w) in enumerate(((-5.9, 1.4, 4.6, 1.15), (6.0, 1.8, 5.2, 1.2), (4.9, 6.5, 3.4, .95)))]
    for i, (x, y, k) in enumerate(((-3.6, .6, .5), (4.1, .2, .55), (-6.2, -1.2, .8), (6.4, -.9, .9), (-4.9, -1.6, .35), (3.4, 4.2, .6), (5.2, -2.0, .4), (-2.7, 5.2, .5), (7.8, 4.8, 1.0))): da_lon(x, y, k, i + 20)
    for i, (x, y, k) in enumerate(((-4.3, 1.4, 1.2), (4.4, 1.7, 1.25), (-7.2, 4.6, 1.8), (7.0, 6.2, 2.0), (2.9, 7.6, 1.1))): o = K(None, x, y, i * 50, k); ct.quang(o, (0, 0, 0), 1.15, .17, i, .1); ct.quang(o, (.26, .06, 0), .75, .13, i + 9, .35); ct.quang(o, (-.24, -.04, 0), .62, .12, i + 5, -.4); do_vat.sang(o, (0, -.45, .5), 95 * k * k, (.62, .40, 1), .2)
    co_day(5000, (11, -4.5, 12), .2, ('#66705a', '#556048'), 5)
def hai_dang():
    def f(q): b = q[:, 1] - 3.6 - 1.2 * np.sin(q[:, 0] * .35 + .6) - .5 * nhieu(q, .5, 2); w = np.clip(b * .8, 0, 1); song = np.sin(q[:, 1] * 9 + 2 * nhieu(q, .9, 3)); c = hx('#8f7c5e') * (1 + .22 * nhieu(q, 2, 5) + .08 * song)[:, None]; am = np.clip(1 + b * .9, 0, 1)[:, None] * .55; return phang(q, k=.3) + .008 * song - .12 * np.clip(b + .6, 0, 9), c * (1 - am) + hx('#2f3a44') * am
    dat(f)
    def nuoc(q): return -.10 + .035 * nhieu(q * [.5, 1.6, 1], 1.3, 2) + .012 * nhieu(q * [.6, 2, 1], 5, 3), np.tile(hx('#0f3c58'), (len(q), 1))
    canh.LOAI['nuoc_dem'] = (.07, .0, 1, 1, 0); g0 = canh.luoi; canh.luoi = lambda v, t, c, l, *a, **k: g0(v, t, c, 'nuoc_dem', *a, **k); dat(nuoc); canh.luoi = g0
    o = K(None, 8.2, 22, 0, 1.95); mt.dung(o, lambda P: (lambda R, z: ((R - (.95 - .10 * z + .05 * np.sin(np.arctan2(P[:, 1], P[:, 0]) * 9)) - .04 * nhieu(P, 3, 2)) * .8, np.where((np.floor(z / .8) % 2 < 1)[:, None], hx('#d3c6a2'), hx('#2b6f9e')) * (1 + .2 * nhieu(P, 4, 1))[:, None]))(np.hypot(P[:, 0], P[:, 1]), P[:, 2]), [-1.2, -1.2, -.2], [1.2, 1.2, 4.6], .065, 'da_tang'); mt.dung(o, hop([0, 0, 4.7], [.78, .78, .10], .05, '#6b4a30'), [-.9, -.9, 4.5], [.9, .9, 4.9], .06, 'go'); [mt.khoi_go(o, (a * .55, b * .55, 4.7), (a * .5, b * .5, 5.9), .07, 2) for a in (-1, 1) for b in (-1, 1)]; mt.dung(o, lambda P: (np.maximum((np.hypot(P[:, 0], P[:, 1]) - (6.9 - P[:, 2]) * .95) * .7, 5.85 - P[:, 2]), np.tile(hx('#4a3a2a'), (len(P), 1))), [-1.1, -1.1, 5.8], [1.1, 1.1, 6.95], .05, 'go'); ngon_lua(o, (0, 0, 4.8), .85); do_vat.sang(o, (0, -.9, 5.3), 2600, (1, .60, .25), .5); [da_lon(8.2 + math.cos(a) * 2.4, 22 + math.sin(a) * 2.0, .9 + .3 * math.sin(a * 5), i + 40, -.35) for i, a in enumerate(np.linspace(0, 6.28, 12)[:-1])]
    trai('hai_dang', -5.2, 7.4, 1.05, 14)
    from thuyen import THUYEN
    for i, (L, x, y, z, k) in enumerate(zip(list(THUYEN.values()) * 2, (2.9, -1.2, 11.5), (8.6, 15, 11), (24, -20, 30), (1.25, 1.5, 1.4))): canh.MAU_THU[0] = MAU['hai_dang']; q = L(); q.goc.location = (x, y, -.08); q.goc.rotation_euler = (0, 0, math.radians(z)); q.goc.scale = [k] * 3; q.dat('dung', .2 * i)
    for i, (x, y, k) in enumerate(((-3.7, .3, 1.3), (4.2, .8, 1.5), (-5.6, -1.2, 1.8), (5.8, -1.0, 1.7))): cb.oc(K(None, x, y, i * 80), (0, 0, .2 * k), k * .7, '#d9b79a', '#b0674d', i * 40, i) if i % 2 else cb.so_diep(K(None, x, y, i * 30), (0, 0, .02), k, '#e08a78')
    [da_lon(x, y, k, i + 60) for i, (x, y, k) in enumerate(((-6.8, 1.0, 1.1), (6.9, 2.0, 1.2), (-7.9, 2.6, 1.5), (5.4, 2.9, .5), (-3.0, -2.2, .16), (3.3, -1.8, .2)))]; ct.duoc(None, -3.0, 2.6, .5, .95); ct.duoc(None, 3.6, 3.0, .5, .95)
def ky_nguyen():
    def f(q): c = hx('#5c4a35') * (1 + .3 * nhieu(q, 2, 5))[:, None]; m = np.clip((np.hypot(q[:, 0], q[:, 1] + 1) - 2.5) * .6 + nhieu(q, .6, 3), 0, 1)[:, None]; doi = np.clip((q[:, 1] - 18) / 30, 0, 1) ** 1.4 * (4.5 + 3.5 * nhieu(q, .09, 7)); return phang(q) + doi, c * (1 - m) + hx('#6e5f3a') * (1 + .3 * nhieu(q, 1.2, 8))[:, None] * m
    dat(f, 80, 100); trai('ky_nguyen', -4.6, 9.4, 1.2, 8)
    for i, (x, y, k) in enumerate(((6.2, 9.5, 1.3), (9.5, 14, 1.5), (3.4, 17, 1.4), (-10.5, 15, 1.5))): bd.trai_1('ky_nguyen')(K(None, x, y, -6, k))
    from danh_sach import TAT_CA
    for i, (ma, x, y, z, k) in enumerate((('cuoi_gio', 3.5, 5.4, -28, 1.5), ('cuoi_gio', 5.4, 6.4, -34, 1.5), ('cuoi_mai', -7.2, 4.2, 30, 1.5))): canh.MAU_THU[0] = MAU['ky_nguyen']; q = TAT_CA[ma](); q.goc.location = (x, y, 0); q.goc.rotation_euler = (0, 0, math.radians(z)); q.goc.scale = [k] * 3; q.dat('dung', .3 * i)
    for s, x, y in ((-1, -5.0, 1.0), (1, 5.3, 1.2)): mt.la_co(None, (x, y, 0), 5.2, 1.0, 2.3, -s, .2 * s); mt.la_co(None, (x + s * 1.5, y + 1.6, 0), 4.3, .8, 1.8, -s, .5)
    co_day(60000, (15, -4.8, 26), .62, ('#a08a4a', '#8a7440', '#b89c58', '#7d6a3c'), 3, 2.6, .28); [da_lon(x, y, k, i + 80) for i, (x, y, k) in enumerate(((-3.9, -.4, .32), (4.4, .1, .36), (-6.4, -.9, .6), (6.6, -.6, .55)))]; ct.duoc(None, -2.9, 2.4, .5, .95); ct.duoc(None, 3.0, 2.8, .5, .95)
def sa_lu():
    def f(q): R = np.hypot(q[:, 0], q[:, 1] + 1); xa = np.clip((R - 5) / 14, 0, 1); s = nhieu(q * [.6, 1, 1], .13, 4); con = (1 - np.abs(np.sin(q[:, 1] * .16 + q[:, 0] * .06 + 1.4 * s))) ** 1.5; song = np.sin(q[:, 1] * 11 + q[:, 0] * 3 + 3 * nhieu(q, .7, 3)); return phang(q, k=.2) + xa * con * (3.0 + .05 * np.clip(q[:, 1], 0, 80)) + .012 * song * np.clip(1.4 - R / 14, 0, 1), hx('#a87d48') * (1 + .16 * nhieu(q, 1.5, 5) + .10 * song * np.clip(1.4 - R / 14, 0, 1))[:, None]
    dat(f, 70, 100, 640, 640); trai('sa_lu', -4.6, 9.6, 1.2, 8); [cot(x, y, h, w, i + 30, -.6, '#9a7a52') for i, (x, y, h, w) in enumerate(((5.6, 3.2, 5.6, 1.15), (8.2, 5.4, 3.2, 1.2), (-6.4, 2.6, 4.2, 1.1), (6.4, 15, 9, 2.0), (10.8, 16, 7.5, 2.0), (-12, 22, 11, 2.6), (15, 30, 14, 3.4)))]
    o = canh.khop('da', None, (8.6, 15.5, 9.2)); o.rotation_euler = (0, .10, .1); mt.dung(o, hop([0, 0, 0], [3.4, 1.15, .7], .12, '#9a7a52'), [-3.7, -1.5, -1], [3.7, 1.5, 1], .14, 'da_tang')
    for i, y in enumerate((2.2, 3.6, 5.0)):  # sườn thú vùi trong cát
        for s in (-1, 1): t = np.linspace(0, 1, 26); H = 2.5 - .3 * i; mt.soi([(np.c_[4.0 + i * .1 + s * (1.0 * np.sin(np.pi * np.clip(t, 0, .97)) ** .8) * (1 - .12 * i), 0 * t + y, -.2 + H * t], .12 * (1 - .75 * t))], '#d8c8a0', 'xuong', None)
    for i, (x, y, k) in enumerate(((-4.1, .6, 1.5), (-7.8, .4, 2.2), (7.4, 1.2, 2.0), (3.1, 8.2, 1.7))): cb.xuong_rong(K(None, x, y, i * 70, k))
    [da_lon(x, y, k, i + 90) for i, (x, y, k) in enumerate(((-3.4, -.6, .3), (4.3, -.4, .35), (-5.6, -1.4, .5), (6.0, -1.3, .55)))]; ct.duoc(None, -2.9, 2.4, .5, .95); ct.duoc(None, 2.9, 2.6, .5, .95)

def chup(phe, ra, w, mau):
    h = round(w / TILE); canh.moi(w, h, mau); s = bpy.context.scene; canh.MAU_THU[0] = MAU[phe]; s.cycles.adaptive_threshold = .05; b = s.world.node_tree.nodes['Background']; c = srgb8(MAU[phe]); b.inputs[0].default_value = (*(np.array([.10, .20, .50]) * .75 + c * .18), 1); b.inputs[1].default_value = .50
    globals()[phe](); mt.KHOI.clear(); [f(.15) for f in mt.DONG]
    canh.den((.75, 1.0, .62), 4.4, tuple(np.array([.45, .64, 1]) * .8 + c * .2), 2); canh.den((-1, -1.3, .8), .55, (1, .62, .36), 20)
    for p, n, m, r in (((-4.2, -4.6, 2.4), 380, (1, .52, .22), .7), ((0, 7.0, 3.2), 340, (1, .5, .2), .6)): l = bpy.data.lights.new('l', 'POINT'); l.energy = n; l.color = m; l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); o.location = p; bpy.context.collection.objects.link(o)
    m = bpy.data.cameras.new('m'); o = bpy.data.objects.new('m', m); bpy.context.collection.objects.link(o); s.camera = o; o.location = (0, -9.6, 1.55); o.rotation_euler = (math.pi / 2, 0, 0); m.sensor_fit = 'HORIZONTAL'; m.sensor_width = 36; m.lens = 36 / RONG; m.shift_y = (CHAN - .5) / TILE; m.clip_end = 400
    bpy.context.view_layer.use_pass_z = True; canh.bat_mat_na(); s.render.image_settings.color_depth = '32'; canh.xuat(ra)
def hoan(phe, f, ra):
    L = {}; import OpenEXR
    for p in OpenEXR.File(f, separate_channels=True).parts:
        for k, v in p.channels.items(): L['.'.join(k.split('.')[-2:])] = v.pixels.astype('f4')
    A = L['Combined.A'][..., None].clip(0, 1); m = np.stack([L['Combined.' + k] for k in 'RGB'], -1); z = (L['Depth.Z'] if 'Depth.Z' in L else L['Depth.V']); H, W = z.shape; y, x = np.mgrid[:H, :W].astype('f4'); u, v = x / W, y / H; k = W / 1600; G = lambda a, s: np.stack([gaussian_filter(a[..., i], s) for i in range(3)], -1); c = srgb8(MAU[phe]); r = RS(7)
    t = np.clip(v / CHAN, 0, 1)[..., None]; N = (np.array([.020, .030, .085]) * .8 + c * .03) * (1 - t) + (np.array([.085, .170, .300]) * .62 + c * .26) * t ** 1.5; sao = np.zeros((H, W), 'f4'); n = 620; sao[(r.uniform(0, .55, n) * H).astype(int), r.randint(0, W, n)] = r.uniform(.2, 1, n) ** 4 * 9 * k ** 2; N = N + gaussian_filter(sao, .75 * k)[..., None]
    R, cx, cy = .085, .56, .26; d = np.hypot(x - cx * W, y - cy * H) / W; N = N + np.exp(-(d / (R * 1.4)) ** 2)[..., None] * (np.array([.20, .32, .46]) * .6 + c * .22) + np.exp(-(d / (R * 3.6)) ** 2)[..., None] * (np.array([.06, .11, .19]) * .6 + c * .10); g = gaussian_filter(r.normal(size=(H, W)), 26 * k); g = np.clip(g / g.std(), -1.4, .5); tr = np.clip((R - d) * W / 1.6, 0, 1)[..., None]; N = N * (1 - tr) + (np.array([.88, .91, .95]) * .75 + c * .25) * (.86 + .12 * g[..., None]) * (.80 + .2 * (d / R)[..., None] ** 2) * tr
    may = gaussian_filter(r.normal(size=(H, W)), (15 * k, 150 * k)); may = np.clip(.1 + .45 * may / may.std(), 0, 1) * np.clip(v * 3, 0, 1) * np.clip((CHAN - v) * 8, 0, 1) * (1 - .7 * tr[..., 0]); N = N * (1 - .55 * may[..., None]) + (np.array([.07, .12, .20]) + c * .10) * may[..., None] * .8
    v_ = m / np.maximum(A, 1e-4); v_ = mt.srgb((v_ * 1.25).clip(0, 8)); v_ = v_ / (1 + .32 * np.clip(v_ - .65, 0, 9)); l = v_.mean(-1, keepdims=True); v_ = l + (v_ - l) * 1.18; su = np.where(A > .02, 1 - np.exp(-np.clip(z[..., None] - 13, 0, 200) / 24), 0) * .92; mu = np.array([.075, .150, .255]) * .7 + c * .20 + np.exp(-((u - cx) / .22) ** 2)[..., None] * (np.array([.05, .08, .11]) + c * .08); v_ = v_ * (1 - su) + mu * su; o = N * (1 - A) + v_ * A
    s = np.clip(o - .72, 0, 1.2); o = o + G(s, 4 * k) * .3 + G(s, 18 * k) * .4 + G(s, 60 * k) * .38; dd = np.hypot((u - .5) * .9, (v - .5) * .8)[..., None]; o = o * (1 - .8 * np.clip(dd - .36, 0, 1)); Image.fromarray((o.clip(0, 1) * 255 + .5).astype('u1')).save(ra + '.webp', quality=82, method=6)
    gan = np.where(A[..., 0] > .5, np.clip(5.5 / np.maximum(z, 1), 0, 1), 0); Image.fromarray((gan * 255).astype('u1')).resize((W // 3, H // 3), Image.BOX).save(ra + '_gan.webp', quality=88)
if __name__ == '__main__':
    q = sys.argv
    if q[1] == 'chup': chup(q[2], os.path.abspath(q[3]), int(q[4]), int(q[5]))
    else: hoan(*q[2:5])
