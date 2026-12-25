"""Cây, đá, núi và đồ trang trí trên bản đồ, dựng khối. VAT: mã -> khung (đơn vị), tam, o (điểm ảnh), hàm dựng."""
from do_vat import *
from cong_trinh import cay_la
PX = 117  # điểm ảnh mỗi đơn vị, bằng công trình
VAT = {}
def them(ma, khung, tam, f, xoay=0, px=PX): VAT[ma] = {'khung': khung, 'tam': tam, 'o': int(round(khung * px / 4)) * 4, 'f': f, 'xoay': xoay}

def cay_tron(g, seed, cao=2.3, mau=(LA2, '#74a94f', LA), k=1.):
    r = RS(seed); n = than_cay(g, (0, 0, 0), cao * .55, .13 * k, (.10 * r.normal(), 0), seed=seed); cum = [(.05, 0, cao * .72, .62 * k, .6 * k, .50 * k)]
    for i in range(5): a = i * 1.256 + r.uniform(0, .6); cum.append((math.cos(a) * .50 * k, math.sin(a) * .45 * k, cao * (.60 + .13 * r.rand()), .36 * k * r.uniform(.85, 1.15)))
    tan(g, cum + [(.0, 0, cao * .90, .34 * k)], 1100, mau, .19, .125, seed)
def cay_thap(g, seed, cao=2.7, mau=('#3f7f55', '#357050', '#4c8f56')):
    """Cây lá kim nhiều tầng."""
    r = RS(seed); than_cay(g, (0, 0, 0), cao * .5, .10, seed=seed); G, H, P = [], [], []; T = 7
    for l in range(T):
        t = l / (T - 1); z = cao * (.30 + .62 * t); R = .80 * (1 - t) ** .85 + .10; n = int(110 * (1.1 - t)); a = r.uniform(0, 6.283, n); q = np.c_[np.cos(a), np.sin(a), 0 * a]; G.append(q * R * .12 + np.c_[0 * a, 0 * a, z + r.normal(size=n) * .03]); H.append(q * R + [0, 0, -.42 * R - .05]); P.append(q * .4 + [0, 0, 1])
        phien(G[-1], H[-1], P[-1], R * r.uniform(.8, 1.12, n), .15, pha(mau, n, r) * (.62 + .5 * t), 'vai', .12, .02, g, 5, .8)
    dung(g, lambda P: (np.maximum((np.hypot(P[:, 0], P[:, 1]) - .52 * np.clip(1 - (P[:, 2] - cao * .22) / (cao * .74), 0, 1)) * .7, cao * .24 - P[:, 2]), np.broadcast_to(hx('#1f4636'), P.shape)), [-.6, -.6, cao * .2], [.6, .6, cao], .05, 'vai')
def bui(g, seed, k=1., mau=(LA2, '#74a94f', LA), hoa_=None):
    r = RS(seed); tan(g, [(0, 0, .24 * k, .40 * k, .36 * k, .30 * k), (.30 * k, -.06, .16 * k, .24 * k), (-.30 * k, -.04, .18 * k, .26 * k)], 380, mau, .15, .095, seed)
    if hoa_: u = r.normal(size=(12, 3)); u[:, 1] = -abs(u[:, 1]); u[:, 2] = abs(u[:, 2]) + .3; u /= np.linalg.norm(u, axis=1, keepdims=True); qua(g, u * [.44 * k, .40 * k, .33 * k] + [0, 0, .24 * k], .04, hoa_)
for i in range(3): them(f'cay_tron_{i + 1}', 3.0, 1.15, lambda g, i=i: cay_tron(g, 11 + i, (2.2, 2.6, 1.9)[i], ((LA2, '#74a94f', LA), ('#6fae58', LA, '#4c8f56'), ('#a9c767', LA2, '#74a94f'))[i], (1, 1.08, .85)[i]))
for i in range(3): them(f'cay_bup_{i + 1}', 3.0, 1.2, lambda g, i=i: cay_la(g, (0, 0), (2.5, 2.9, 2.1)[i], (.62, .66, .55)[i], 21 + i, ((LA, LA3, '#4c8f56'), ('#4c8f56', LA3, '#357050'), (LA2, LA, LA3))[i]))
for i in range(2): them(f'cay_thap_{i + 1}', 3.3, 1.35, lambda g, i=i: cay_thap(g, 31 + i, (2.9, 2.4)[i]))
them('bui_1', 1.5, .25, lambda g: bui(g, 1)); them('bui_2', 1.5, .25, lambda g: bui(g, 2, 1.05, (LA, LA3, '#4c8f56'), '#f29ab0'))
def da(g, ds, seed, mau): [tang(g, (x, y, r * z), r, seed + i, mau, b) for i, (x, y, r, z, b) in enumerate(ds)]; co(g, 6, max(d[2] for d in ds) * 1.6, seed=seed, trong=.75, cao=.17)
them('da_1', 1.7, .3, lambda g: da(g, ((0, .1, .46, .55, .9), (.45, -.15, .24, .45, .75), (-.38, -.2, .17, .4, .8)), 5, '#a59db2')); them('da_3', 1.2, .15, lambda g: da(g, ((0, 0, .24, .5, .8), (.28, .04, .15, .45, .8), (-.2, -.14, .11, .4, .8)), 9, '#aaa3a6'))
them('co_1', 1.0, .15, lambda g: co(g, 7, .26, (LA2, '#a9c767', LA), .34, 3, rong=.04)); them('co_3', 1.0, .15, lambda g: (co(g, 5, .28, (LA2, LA), .24, 5), hoa(g, [(-.2, -.05), (.05, -.12), (.18, .05), (-.02, .12), (.28, -.08)], ('#f29ab0', '#fff3dc', '#ffd45a'), .3, .085, 2)))
them('goc_cay', 1.3, .2, lambda g: (coc(g, (0, 0, -.02), (.02, 0, .30), .22, '#8a5a3e', phang=True, seed=2), [coc(g, (math.cos(a) * .16, math.sin(a) * .16, .10), (math.cos(a) * .42, math.sin(a) * .42, -.03), .07, '#7a4b35', thon=.4, seed=i) for i, a in enumerate((.4, 1.9, 3.3, 5.0))], nam(g, (-.24, -.2, 0), .9, '#e08a3a'), co(g, 5, .5, seed=4, trong=.6)))
