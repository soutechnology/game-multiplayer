"""Cảnh vật riêng của bản đồ: núi, đồ theo từng loại đất, trại năm phe, ổ thú, bến, bãi cá, đoàn hàng. Thêm vào VAT của canh_vat."""
from do_vat import *
import canh_vat as cv
from canh_vat import them, da, bui
MUOI = '#f2ede2'
def nui(g, seed, dinh_ds, mau, dinh, co_, R=2.5, tuyet_tu=.66):
    """Cụm núi đẽo mặt phẳng: mỗi đỉnh là một chóp nhiều mặt, mặt sáng mặt tối, chóp phủ muối hay tuyết, chân viền cỏ và đá lăn."""
    n = 230; r = RS(seed); x, y = np.meshgrid(np.linspace(-R, R, n), np.linspace(-R, R, n), indexing='ij'); P = np.c_[x.ravel(), y.ravel(), 0 * x.ravel()]; w = nhieu(P, 2.2, seed)[:, None] * .05 + nhieu(P, 7, seed + 1)[:, None] * .018; Q = P[:, :2] + w; h = np.full(len(P), -.1); C = np.tile(hx(co_), (len(P), 1)) * (1 + .15 * nhieu(P, 5, seed))[:, None]; Hm = max(d[3] for d in dinh_ds)
    for cx, cy, rong, H in dinh_ds:
        m = 9; a = np.arange(m) / m * 6.283 + r.uniform(-.25, .25, m); D = np.c_[np.cos(a), np.sin(a)]; doc = H / rong * r.uniform(.82, 1.35, m); lech = r.uniform(0, .10, m) * H; q = Q - [cx, cy]; e = H + lech - (q @ D.T) * doc; e2 = H * .62 + r.uniform(0, .14, m) * H - (q @ (np.c_[np.cos(a + .33), np.sin(a + .33)]).T - rong * .22) * doc * 1.5; e2 = np.where(e2 > H * .5, 9, np.maximum(e2, H * .22 + 0 * e2)); ma = np.minimum(e, e2); i = ma.argmin(1); z = ma.min(1); chon = z > h
        g0 = r.uniform(.74, 1.18, m)[i][:, None]; v = nhieu(P + [0, 0, 0], 4.5, seed + 3)[:, None]; vet = .92 + .10 * np.sin(z * 13 + nhieu(P, 2, seed) * 2)[:, None]; c = hx(mau) * g0 * (1 + .10 * v) * vet * (.72 + .42 * np.clip(z / Hm, 0, 1))[:, None]; moc = tuyet_tu + .07 * np.sin(np.arctan2(q[:, 1], q[:, 0]) * 9 + seed) + .05 * v[:, 0]; k = np.clip((z / H - moc) * 26, 0, 1)[:, None]; c = c * (1 - k) + hx(dinh) * (.86 + .14 * g0) * k
        h = np.where(chon, z, h); C = np.where(chon[:, None], c, C)
    co_k = np.clip((.30 + .16 * nhieu(P, 3, seed + 6) - h) * 7, 0, 1)[:, None]; C = C * (1 - co_k) + hx(co_) * (1 + .2 * nhieu(P, 6, seed + 7))[:, None] * co_k; h = np.where(h < .05, h * 1.5 - .02, h); V = np.c_[P[:, :2], h + .012 * nhieu(P, 12, seed + 8)]
    i = np.arange(n * n).reshape(n, n); a, b, c2, d = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel(); T = np.r_[np.c_[a, b, c2], np.c_[a, c2, d]]; giu = (h[T] > -.02).any(1); luoi(V, T[giu], C.clip(0, 1), 'da_tang', g); return V
def chan_nui(g, V, seed, mau, cay, k=.36):
    """Đá lăn và cây nhỏ dưới chân núi, đặt theo độ cao thật."""
    r = RS(seed); ok = V[(V[:, 2] > .02) & (V[:, 2] < .5) & (V[:, 1] < .5)]; q = []
    for p in ok[r.permutation(len(ok))]:
        if len(q) >= 17: break
        if all(np.hypot(*(p[:2] - o[:2])) > .34 for o in q): q.append(p)
    for i, p in enumerate(q):
        if i % 4 == 0: tang(g, (p[0], p[1], p[2] + .04), r.uniform(.11, .22), seed + i, mau)
        else: m = khop('c', g, tuple(p - [0, 0, .04])); m.scale = [k * r.uniform(.8, 1.15)] * 3; cay(m, 60 + i % 3)
def nui_da(g): V = nui(g, 3, ((0, .25, 1.75, 3.1), (-1.15, -.1, 1.15, 1.75), (1.1, -.15, 1.25, 2.0), (.25, -.75, .95, 1.05)), '#8d86a3', '#f6f7fb', '#7fa355', tuyet_tu=.80); chan_nui(g, V, 2, '#8d86a3', lambda m, s: cv.cay_thap(m, s, 2.7))
def nui_dat(g): V = nui(g, 8, ((-.25, .25, 1.75, 2.35), (1.15, 0, 1.25, 1.6), (-1.3, -.2, 1.1, 1.25), (.3, -.75, .9, .8)), '#b57f58', '#f0dfb8', '#8fab58', tuyet_tu=.80); chan_nui(g, V, 5, '#a5785a', lambda m, s: cv.cay_tron(m, s, 2.0), .38)
them('nui_da', 5.6, 1.35, nui_da, px=62); them('nui_dat', 5.6, 1.0, nui_dat, px=62)
def lau(g, seed, n=16, cao=.95, mau=('#7fa65a', '#a9b862', '#5f8f58')):
    r = RS(seed); a = r.uniform(0, 6.28, n); d = r.uniform(0, .34, n); p = np.c_[np.cos(a) * d, np.sin(a) * d, 0 * a]; phien(np.repeat(p, 3, 0), np.repeat(np.c_[p[:, :2] * .5, np.ones(n)], 3, 0) + r.normal(size=(n * 3, 3)) * [.22, .22, 0], np.c_[r.normal(size=(n * 3, 2)), 0 * np.ones(n * 3)] + 1e-3, cao * r.uniform(.6, 1.1, n * 3), .055, pha(mau, n * 3, r), 'vai', .22, 0, g, 5)
    for i in range(0, n, 2): h = cao * r.uniform(.85, 1.15); dung(g, ong([p[i, 0], p[i, 1], h - .2], [p[i, 0] + .02, p[i, 1], h], .034, .03, '#8a5a34'), [p[i, 0] - .06, p[i, 1] - .06, h - .26], [p[i, 0] + .08, p[i, 1] + .06, h + .06], .011, 'long'); soi([(np.array([[p[i, 0], p[i, 1], 0], [p[i, 0], p[i, 1], h - .15]]), [.011, .010])], '#8f9f58', 'vai', g)
def oc(g, p, k, mau='#f3c9a8', van='#d9805e', z=0, seed=0):
    """Vỏ ốc xoắn nằm nghiêng."""
    o = khop_x('oc', g, p, y=62, z=z, k=k); f = []; n = 26
    for i in range(n): t = i / (n - 1); a = t * 19; R = .30 * (1 - t) ** 1.1; f.append(cau([math.cos(a) * R * .55, math.sin(a) * R * .55, t * .85], .27 * (1 - t) ** .95 + .018, mau if i % 3 else van))
    dung(o, gop(.035, *f), [-.5, -.5, -.3], [.5, .5, .95], .018, 'vo')
def so_diep(g, p, k, mau='#f29a86', z=0, nghieng=25):
    o = khop_x('sd', g, p, x=nghieng, z=z, k=k)
    def f(P): a = np.arctan2(P[:, 0], P[:, 2] + .02); r = np.hypot(P[:, 0], P[:, 2]); R = .30 * (1 + .04 * np.cos(a * 16)) * np.clip(1.15 - np.abs(a) ** 3 * .22, .2, 1.2); v = np.cos(a * 16); d = np.maximum(np.abs(P[:, 1] + .10 * (1 - (r / .3) ** 2) + .010 * v) - .022, r - R) * .6; return d, (hx(mau) * (1 + .16 * v)[:, None] * (.8 + .3 * np.clip(np.sin(r * 60), 0, 1))[:, None] * 1.0 + .05).clip(0, 1)
    dung(o, f, [-.36, -.2, -.2], [.36, .1, .36], .012, 'vo')
def san_ho(g, seed, mau, cao=.8, n=7, day=.07):
    r = RS(seed); f = []
    def nhanh(p, d, l, k, b):
        q = p + d * l; f.append(ong(p, q, k, k * .8, mau))
        if b: [nhanh(q, (lambda v: v / np.linalg.norm(v))(d + r.normal(size=3) * [.7, .5, .25]), l * r.uniform(.6, .85), k * .78, b - 1) for _ in range(2)]
    for i in range(n): a = i / n * 6.28; nhanh(np.array([math.cos(a) * .12, math.sin(a) * .12, 0]), (lambda v: v / np.linalg.norm(v))(np.array([math.cos(a) * .7, math.sin(a) * .6, 1.0])), cao * .38, day, 2)
    dung(g, to(gop(.03, *f), lambda P: (np.clip((P[:, 2] / cao - .55) * 2.2, 0, 1) * .6, '#fff0e2')), [-cao, -cao * .9, -.05], [cao, cao * .9, cao * 1.25], .024, 'da')
def cay_kho(g, seed, cao=1.7, mau='#8d7763'):
    r = RS(seed); f = []
    def nhanh(p, d, l, k, b):
        q = p + d * l; f.append(ong(p, q, k, k * .68, mau))
        if b: [nhanh(q, (lambda v: v / np.linalg.norm(v))(d + r.normal(size=3) * [.75, .5, .2] + [s * .35, 0, .1]), l * r.uniform(.55, .8), k * .66, b - 1) for s in (-1, 1)]
    nhanh(np.array([0, 0, -.03]), np.array([.08, 0, .99]), cao * .42, .12, 3); dung(g, gon(gop(.03, *f), .014, 12, seed, .16), [-cao * .8, -cao * .5, -.05], [cao * .8, cao * .5, cao * 1.35], .03, 'go'); [coc(g, (math.cos(a) * .05, math.sin(a) * .05, .06), (math.cos(a) * .36, math.sin(a) * .3, -.03), .05, mau, thon=.4) for a in (.5, 2.4, 4.0, 5.3)]
def tinh_the(g, ds, mau, seed=0):
    for i, (x, y, h, r, nx, ny) in enumerate(ds):
        o = khop_x('tt', g, (x, y, -.03), x=ny, y=nx, z=i * 37)
        def f(P, h=h, r=r): a = np.arange(6) * 1.0472; N = np.c_[np.cos(a), np.sin(a)]; q = P[:, :2] @ N.T; i = q.argmax(1); d = np.maximum(q.max(1) - r, (q.max(1) + (P[:, 2] - h) * .5) * .88 - .0); return np.maximum(d, -P[:, 2]), (hx(mau) * (np.array([.72, .9, 1.1, 1.18, .95, .8])[i] * (.75 + .4 * P[:, 2] / h))[:, None]).clip(0, 1)
        dung(o, f, [-r * 1.3, -r * 1.3, -.02], [r * 1.3, r * 1.3, h + .03], r / 7, 'da_tang')
def suon(g, x, cao, r=.055, day=.45): t = np.linspace(-1, 1, 21); p = np.c_[0 * t + x + .08 * (1 - t * t), t * day * (1.25 - .35 * t * t), cao * (1 - np.abs(t) ** 2.4)]; soi([(p, list(r * (1.15 - .75 * (1 - np.abs(t)) * 0 - .35 * np.abs(t))))], XUONG, 'xuong', g)
them('ben_1', 1.5, .45, lambda g: lau(g, 1)); them('ben_2', 1.2, .2, lambda g: (da(g, ((0, .05, .26, .4, .6), (.28, -.05, .15, .4, .6)), 21, '#9aa3a6'), so_diep(g, (-.22, -.22, .10), .55, z=20), oc(g, (.12, -.28, .08), .32, z=200)))
them('ben_3', 1.7, .2, lambda g: (coc(g, (-.6, .1, .10), (.55, -.08, .16), .10, '#b59a7a', seed=3), coc(g, (.05, 0, .14), (.28, .3, .42), .05, '#b59a7a', thon=.5), co(g, 6, .5, seed=2, cao=.18), so_diep(g, (.32, -.32, .09), .5, '#f3d9a8')))
them('cat_1', 2.0, .75, lambda g: (cay_kho(g, 2, 1.5, '#a08468'), co(g, 5, .55, ('#c9ab5e', '#b8984e'), .22, 2)))
them('cat_2', 1.5, .3, lambda g: (da(g, ((0, .05, .40, .5, .6), (.36, -.12, .2, .4, .6)), 33, '#d3a56c'), co(g, 6, .6, ('#c9ab5e', '#d8c27a'), .2, 3, trong=.6)))
def xuong_rong(g): r = RS(3); [dung(g, lambda P, c=c: (lambda q, a: ((np.linalg.norm(q / c[3:], axis=1) - 1) * min(c[3:]) * (1) + .012 * np.cos(a * 11), (hx('#5f9a62') * (1 + .22 * np.cos(a * 11))[:, None])))(P - c[:3], np.arctan2(P[:, 1] - c[1], P[:, 0] - c[0])), c[:3] - c[3:] * 1.2, c[:3] + c[3:] * 1.2, .016, 'vai') for c in map(np.array, ((0, 0, .32, .24, .22, .36), (.30, -.06, .20, .17, .16, .22), (-.27, -.08, .16, .15, .14, .18)))]; hoa(g, [(0, -.02), (.3, -.08)], ('#f2668a',), .72, .10, 1); co(g, 4, .5, ('#c9ab5e', '#d8c27a'), .16, 3, trong=.6)
them('cat_3', 1.4, .3, xuong_rong)
them('bien_1', 2.0, .8, lambda g: (cay_kho(g, 7, 1.7, '#5f5460'), tang(g, (.4, -.2, .06), .16, 3, '#6f6678')))
them('bien_2', 1.8, .5, lambda g: tinh_the(g, ((0, .05, 1.05, .20, -6, 0), (.30, 0, .72, .15, 18, 4), (-.28, -.02, .62, .14, -20, 4), (.1, -.24, .40, .11, 8, 20), (-.12, -.26, .30, .09, -14, 22)), '#6b4a86'))
them('bien_3', 1.4, .25, lambda g: (da(g, ((0, 0, .32, .45, .7), (.3, -.08, .18, .4, .7), (-.3, .04, .16, .4, .7)), 41, '#6d6577'), co(g, 5, .5, ('#7a6a86', '#94809a'), .2, 6, trong=.6)))
them('ron_1', 1.5, .4, lambda g: san_ho(g, 3, '#ef7f6e', .85)); them('ron_2', 1.3, .2, lambda g: (oc(g, (0, 0, .2), .85, z=30), so_diep(g, (-.34, -.22, .10), .55, '#f3d9a8', 10), co(g, 5, .5, ('#3f8f78', '#5fae8a'), .2, 6)))
them('ron_3', 1.7, .45, lambda g: (da(g, ((0, .1, .36, .5, .6), (.36, -.05, .2, .4, .6)), 51, '#7f9a96'), san_ho(khop('s', g, (-.3, -.18, 0)), 5, '#f2b45c', .5, 5, .05), lau(khop('l', g, (.2, -.25, 0)), 5, 7, .5, ('#3f8f78', '#5fae8a'))))
them('day_1', 1.9, .5, lambda g: (san_ho(g, 11, '#d96a9a', 1.1, 8, .08), san_ho(khop('s', g, (.5, -.25, 0)), 12, '#f2b45c', .5, 5, .05)))
them('day_2', 1.7, .4, lambda g: (tinh_the(g, ((0, .05, .85, .17, -8, 0), (.27, -.02, .60, .13, 20, 4), (-.25, 0, .5, .12, -20, 4), (.05, -.22, .3, .09, 6, 20)), '#dff0f2'), da(g, ((-.4, -.2, .13, .4, .6), (.42, -.2, .12, .4, .6)), 3, '#a7b9bc')))
them('day_3', 2.7, .6, lambda g: ([suon(g, x, c, day=d) for x, c, d in ((-.8, .75, .42), (-.42, 1.0, .52), (0, 1.08, .55), (.42, .98, .5), (.8, .7, .40))], soi([(np.array([[x, .02, .07 + .03 * math.sin(x * 9)] for x in np.linspace(-1.1, 1.1, 24)]), [.07] * 24)], XUONG, 'xuong', g)))
them('day_4', 1.5, .3, lambda g: (so_diep(g, (0, .12, .12), 1.6, '#c9a4d6', 0, 14), dung(g, cau([.02, -.1, .16], .11, '#fff6ea'), [-.12, -.24, .02], [.16, .04, .3], .012, 'men') if False else dung(g, cau([.02, -.1, .16], .11, '#fff6ea'), [-.12, -.24, .02], [.16, .04, .3], .012, 'vo'), da(g, ((.45, -.05, .15, .4, .6),), 6, '#8fa3a8')))
# trại năm phe trên bản đồ
def san_trai(g, r=2.0, mau='#b39a6c', vien='#8fa35a'): dat(g, r, mau, 3, .10, .92, vien)
def trai_lam_uoc(g):
    """Chòi mái lá trên thân cây, hàng rào mầm non."""
    san_trai(g, 2.05, '#9a8f62', '#6f9f55')
    for i, (x, y, k) in enumerate(((0, .55, 1.25), (-1.05, -.05, .85), (1.05, -.1, .9))):
        for a in (45, 135, 225, 315): coc(g, (x + math.cos(rad(a)) * .42 * k, y + math.sin(rad(a)) * .36 * k, 0), (x + math.cos(rad(a)) * .30 * k, y + math.sin(rad(a)) * .26 * k, 1.0 * k), .055 * k, GO, seed=i)
        dung(g, ong([x, y, .50 * k], [x, y, .62 * k], .52 * k, .52 * k, '#8a5a3e'), [x - .7 * k, y - .7 * k, .3 * k], [x + .7 * k, y + .7 * k, .8 * k], .03, 'go'); mai_ra(g, (x, y, .92 * k), .78 * k, .80 * k, i, mau=(LA2, LA, '#a9c767')); hoa(g, [(x, y)], ('#fff3dc',), 1.85 * k, .16 * k, i)
    [cv.bui(khop('b', g, (math.cos(a) * 1.75, math.sin(a) * 1.55, 0)), 40 + i, .55, hoa_='#fff3dc' if i % 2 else None) for i, a in enumerate(np.linspace(3.5, 5.9, 6)) if abs(a - 4.7) > .3]; co_phe(g, (.62, -.75, 0), 1.35, .5, .55); bep(g, (-.1, -.85, .08), .8)
def trai_thach_tran(g):
    """Tháp phiến đá chồng, khe đá sáng tím."""
    san_trai(g, 2.05, '#a49aa8', '#8f8f8a'); r = RS(2)
    for i, (x, y, n, R) in enumerate(((0, .5, 7, .78), (-1.1, -.05, 4, .52), (1.1, 0, 5, .5))):
        z = 0
        for j in range(n): h = .17 + .05 * r.rand(); k = R * (1 - j / n * .5); o = khop_x('p', g, (x + r.normal() * .04, y + r.normal() * .03, z + h / 2), z=r.uniform(-25, 25)); dung(o, gon(hop([0, 0, 0], [k, k * .8, h / 2], .04, ('#8f87a0', '#a59db2', '#7d7590')[j % 3]), .02, 6, j), [-k * 1.15, -k, -h], [k * 1.15, k, h], .032, 'da_tang'); z += h * .96
        tinh_the(khop('t', g, (x, y, z)), ((0, 0, .5 * R + .12, .10, 0, 0), (.14, 0, .25, .07, 20, 0), (-.13, .02, .22, .06, -20, 0)), '#a98be0')
    dung(g, hop([0, -.13, .26], [.22, .06, .28], .05, '#2b2130'), [-.3, -.25, -.05], [.3, 0, .6], .02, 'da'); [tang(g, (math.cos(a) * 1.75, math.sin(a) * 1.55, .10), .22, i, '#8f87a0') for i, a in enumerate(np.linspace(3.4, 6.0, 8)) if abs(a - 4.7) > .3]; co_phe(g, (.66, -.75, 0), 1.3, .5, .55); bep(g, (-.15, -.9, .08), .8)
def thuyen_up(g, p, k, z=0, mau='#a8703f'):
    o = khop_x('th', g, p, z=z, k=k)
    def f(P): t = np.clip(np.abs(P[:, 0]) / 1.05, 0, 1); w = .46 * (1 - t ** 2.6) + .02; h = .52 * (1 - .35 * t ** 2) ; q = np.hypot(P[:, 1] / w, np.maximum(P[:, 2], 0) / h) - 1; d = np.maximum(q * np.minimum(w, h) * .8, np.maximum(np.abs(P[:, 0]) - 1.05, -P[:, 2])); v = np.abs(((P[:, 2] / h * 5) % 1) - .5) < .07; return d, hx(mau) * np.where(v, .5, 1 + .12 * np.sin(P[:, 0] * 23 + np.floor(P[:, 2] / h * 5) * 3))[:, None]
    dung(o, f, [-1.1, -.52, -.02], [1.1, .52, .6], .026, 'go'); soi([(np.array([[x, 0, .54 - .16 * (x / 1.05) ** 2 + .02] for x in np.linspace(-1.15, 1.15, 24)]), [.045] * 24)], '#6d4526', 'go', o); return o
def trai_hai_dang(g):
    """Thuyền úp làm nhà, cột đèn vỏ ốc cao nhất trại."""
    san_trai(g, 2.05, '#c9b183', '#8fa35a')
    for p, k, z in (((-.25, .75, .42), 1.05, 6), ((-1.1, -.2, .30), .78, 62), ((1.15, .05, .30), .78, -58)): thuyen_up(g, p, k, z); [coc(g, (p[0] + x * k, p[1] + y * k, 0), (p[0] + x * k, p[1] + y * k, p[2] + .1), .06, GO) for x, y in ((-.6, -.3), (.6, -.3), (-.6, .3), (.6, .3))]
    dung(g, hop([-.25, .36, .24], [.30, .05, .22], .04, '#2f2018'), [-.6, .28, -.02], [.1, .46, .5], .02, 'go'); coc(g, (.45, -.1, 0), (.45, -.1, 1.9), .07, GO, day=(.5, .9)); coc(g, (.45, -.1, 1.82), (.95, -.1, 1.95), .045, GO); oc(g, (.98, -.1, 1.62), .42, '#ffe2a8', '#f2b45c', 90); DIEM['sang'].append((g, (.95, -.12, 1.55), .9)); sang(g, (.95, -.4, 1.5), 14); co_phe(g, (.45, -.1, .5), 1.3, .5, .5, phat=-1)
    coc(g, (-.9, -1.05, .1), (.1, -1.25, .1), .06, GO); [coc(g, (x, -1.12 - .05 * i, 0), (x, -1.12 - .05 * i, .5), .04, GO) for i, x in enumerate((-.8, -.35, .05))]; bep(g, (.75, -.95, .08), .75)
def trai_ky_nguyen(g):
    """Lều vỏ ốc lớn và cột gió xoắn ốc."""
    san_trai(g, 2.05, '#c79a78', '#9a9a5a')
    for i, (x, y, R, H) in enumerate(((0, .5, .85, 1.45), (-1.1, -.15, .52, .9), (1.1, -.1, .55, .95))):
        def f(P, R=R, H=H): z = np.clip(P[:, 2] / H, 0, 1); a = np.arctan2(P[:, 1], P[:, 0]); v = np.sin(a + z * 15); r = R * (1 - z) ** .72 * (1 + .075 * v) + .02; d = np.maximum((np.hypot(P[:, 0], P[:, 1]) - r) * .62, np.maximum(-P[:, 2], P[:, 2] - H)); k = np.clip(v * 1.4, 0, 1)[:, None]; return d, hx('#f6dcc6') * (1 - k) + hx('#e58a78') * k
        o = khop('v', g, (x, y, .02)); dung(o, khoet(.02, f, cau([0, -R, .16 * H], [R * .34, R * .7, H * .34], '#4a2430'), '#7a3a40'), [-R * 1.2, -R * 1.2, -.01], [R * 1.2, R * 1.2, H + .02], R / 22, 'vo'); sang(o, (0, -R * .75, .22 * H), 6 * R); DIEM['sang'].append((o, (0, -R * .8, .2 * H), R))
    for x, y, h in ((-.62, -.85, 1.25), (1.62, -.55, 1.05)): coc(g, (x, y, 0), (x, y, h), .04, GO); t = np.linspace(0, 1, 50); soi([(np.array([[x + math.cos(u * 14) * (.05 + .20 * u), y - .05, h + .22 + math.sin(u * 14) * (.05 + .20 * u)] for u in t]), [.028] * 50)], '#dd4668', 'vai', g)
    co_phe(g, (.62, -.75, 0), 1.3, .5, .55); bep(g, (.02, -.95, .08), .8)
def trai_sa_lu(g):
    """Nhà đào nửa chìm quanh giếng, mái đất phủ cỏ khô."""
    san_trai(g, 2.05, '#c2a27a', '#a59a60')
    for i, (x, y, R) in enumerate(((0, .72, .82), (-1.15, .05, .58), (1.15, .1, .6))):
        def f(P, R=R): r = np.hypot(P[:, 0], P[:, 1] / .92); d = np.maximum((np.hypot(r, P[:, 2] / .72) - R) * .8, -P[:, 2]); v = nhieu(P, 6, i)[:, None]; return d, hx('#c98f4a') * (1 + .16 * v)
        o = khop('n', g, (x, y, .02)); dung(o, khoet(.03, gon(f, .02, 6, i), hop([0, -R, .20 * R], [.24 * R + .04, .5 * R, .34 * R], .06, '#3a2418'), '#3a2418'), [-R * 1.15] * 2 + [-.01], [R * 1.15, R * 1.15, R * .85], R / 20, 'da_tang'); s = R * .3; [coc(o, (q * s * 1.15, -R * .92, 0), (q * s * 1.05, -R * .92, R * .60), .05, GO) for q in (-1, 1)]; coc(o, (-s * 1.6, -R * .92, R * .62), (s * 1.6, -R * .92, R * .62), .055, GO); sang(o, (0, -R * .8, .2), 4 * R)
        r = RS(i); n = 260; u = r.normal(size=(n, 3)); u[:, 2] = np.abs(u[:, 2]) + .35; u /= np.linalg.norm(u, axis=1, keepdims=True); u = u[(u[:, 1] > -.72)]; n = len(u); phien(u * [R, R * .92, R * .72], u * [1, 1, .1] + [0, 0, -.55], u, .24 * R + .05, .05, pha(('#d9b45e', '#c79f4a', '#e6c878'), n, r), 'long', .1, 0, o, 3)
    [tang(g, (.0 + math.cos(a) * .34, -.62 + math.sin(a) * .30, .12), .13, i, '#c9b08a') for i, a in enumerate(np.linspace(0, 6.28, 11)[:-1])]; dung(g, ong([0, -.62, .02], [0, -.62, .15], .27, .27, '#3fc0c0'), [-.4, -1, -.05], [.4, -.3, .25], .02, 'men' if False else 'vo'); coc(g, (-.42, -.62, 0), (-.42, -.62, .85), .04, GO); coc(g, (.42, -.62, 0), (.42, -.62, .85), .04, GO); coc(g, (-.52, -.62, .82), (.52, -.62, .82), .045, GO); co_phe(g, (.82, -.9, 0), 1.3, .5, .55); bep(g, (-.85, -1.0, .08), .7)
for p, f in dict(lam_uoc=trai_lam_uoc, thach_tran=trai_thach_tran, hai_dang=trai_hai_dang, ky_nguyen=trai_ky_nguyen, sa_lu=trai_sa_lu).items(): them(f'thanh_{p}_1', 5.0, 1.0, f, px=80)
# ổ thú, bến, bãi cá, hàng
def trai_oc(g): dat(g, 1.1, '#7f7466', 4, .10); oc(g, (0, .15, .42), 1.7, '#d9a98a', '#a8604a', 20); oc(g, (-.65, -.3, .18), .75, '#c9b08a', '#8a6a4a', 140); [dung(g, cau([x, y, .12], [.13, .13, .17], '#f3e6cc'), [x - .2, y - .2, -.05], [x + .2, y + .2, .35], .014, 'vo') for x, y in ((.45, -.45), (.66, -.3), (.30, -.62))]
def trai_reu(g): dat(g, 1.1, '#6f7f58', 5, .10); [tang(g, p, r, s, '#7f8a78') for p, r, s in (((0, .25, .42), .62, 3), ((-.6, -.05, .22), .36, 4), ((.62, 0, .2), .34, 5))]; tan(g, [(0, .22, .74, .52, .45, .20), (-.6, -.05, .42, .32, .3, .12), (.62, 0, .38, .3, .28, .12)], 420, (LA2, LA, LA3), .14, .09, 3); [nam(g, (x, y, .05), k, '#7d5fc7') for x, y, k in ((.3, -.6, 1.8), (.52, -.5, 1.2), (-.35, -.55, 1.4))]
them('trai_oc', 2.6, .4, trai_oc, px=80); them('trai_reu', 2.6, .45, trai_reu, px=80)
def ben_thuyen(g):
    r = RS(1)
    for x in np.arange(-1.75, 1.8, .19): coc(g, (x, -.42 + r.normal() * .03, .32), (x + r.normal() * .01, .42 + r.normal() * .03, .32), .085, ('#a8764a', '#96683f', '#b5854f')[r.randint(3)], seed=r.randint(9), phang=True)
    for x in (-1.6, -.55, .55, 1.6):
        for y in (-.42, .42): coc(g, (x, y, -.1), (x, y, .72 if y < 0 else .85), .075, '#7a4b35', day=(.75,))
    duoc(g, (1.6, .42, .8), .5); gio(g, (-1.1, .12, .40), 1.1, trong='#7fb6d6'); coc(g, (-.3, .2, .48), (.3, .25, .48), .12, GO)
them('ben_thuyen', 4.2, .4, ben_thuyen, px=80)
def ca(g, p, k, z, y=0, mau='#8fb6c9'):
    o = khop_x('ca', g, p, y=y, z=z, k=k); dung(o, gop(.03, cau([0, 0, 0], [.34, .10, .14], mau), ong([-.28, 0, 0], [-.44, 0, 0], .05, .03, mau)), [-.5, -.16, -.2], [.4, .16, .2], .014, 'vo'); phien(np.array([[-.42, 0, 0]] * 2 + [[.0, 0, .12]]), np.array([[-1, 0, .8], [-1, 0, -.8], [-.8, 0, .6]]), np.tile([0, 1., 0], (3, 1)), .20, .12, np.tile(hx('#5f8fae'), (3, 1)), 'vai', 0, 0, o); [dung(o, cau([.24, s * .075, .03], .022, '#14202a'), [.2, s * .075 - .04, 0], [.29, s * .075 + .04, .07], .006, 'men' if False else 'vo') for s in (-1, 1)]
def dan_ca(g): [ca(g, p, k, z, y, m) for p, k, z, y, m in (((-.6, .1, .15), 1.1, 20, -35, '#8fb6c9'), ((.25, .35, .32), 1.25, 200, -50, '#a9c9d6'), ((.7, -.15, .12), 1., 170, -20, '#7fa9c2'), ((-.1, -.35, .10), 1.15, 10, -30, '#b9d3dc'), ((-.95, -.25, .05), .8, 30, -10, '#8fb6c9'))]
them('bai_ca', 2.8, .3, dan_ca, px=80)
def doan_hang(g):
    """Bè kéo chở giỏ, hũ và bó da, buộc cờ phe."""
    [coc(g, (-.75, y, .10), (.95, y, .20), .055, GO, seed=i) for i, y in enumerate((-.34, .34))]; [coc(g, (x, -.42, .20), (x, .42, .20), .045, '#96683f') for x in (-.6, -.3, 0, .3, .55)]
    gio(g, (-.40, -.10, .24), 1.5, trong='#e2574a'); gio(g, (.12, -.14, .24), 1.3, trong='#e0a01f', seed=2); [coc(g, (-.5, y, .36), (.35, y, .36), .11, '#b87848', seed=2, day=(.3, .7)) for y in (.2,)]; dung(g, gop(.03, cau([.46, .05, .42], [.17, .17, .20], '#c9835a'), ong([.46, .05, .55], [.46, .05, .68], .08, .10, '#c9835a')), [.2, -.2, .15], [.72, .3, .75], .016, 'vo'); co_phe(g, (-.62, .3, .2), 1.05, .42, .42)
them('doan_hang', 2.2, .45, doan_hang)
