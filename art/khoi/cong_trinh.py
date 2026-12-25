"""Công trình trong trại, dựng khối. Mỗi nhà ba cỡ: nhỏ, vừa, lớn, cỡ sau thêm đồ chứ không chỉ phóng to.
Mặt trước quay về -y. Bán kính nền chừng 1,5 đơn vị; nhà 4 ô rộng hơn."""
from do_vat import *

def nha_chinh(g, c):
    dat(g, 2.0, '#b89c74', 3, .12); R, H = (1.0, 1.55) if c == 1 else (1.12, 1.8) if c == 2 else (1.22, 2.05)
    leu(g, (0, .25, .08), R, H, 5, cot=7); oc(g, (0, .25, H * 1.06 + .1), .75 + .12 * c)
    for s in (-1, 1): nga(g, (s * (R + .16), -.12, .05), H * 1.02, -.36, .085 + .01 * c, .25, s); duoc(g, (s * .62, -1.12, .1), .72, .62)
    dung(g, khoet(.02, cau([0, -1.3, .10], [.34, .22, .10], '#cfd6dc'), cau([0, -1.3, .20], [.27, .16, .10], '#cfd6dc'), '#8fb7bb'), [-.4, -1.6, -.02], [.4, -1.0, .24], .018, 'da_tang'); dung(g, cau([0, -1.3, .125], [.26, .155, .02], '#2fd2c4'), [-.3, -1.5, .08], [.3, -1.1, .16], .012, 'lua'); DIEM['sang'].append((g, (0, -1.3, .16), .6))
    if c > 1:
        leu(g, (-1.32, .55, .05), .52, .85, 8, cua=-30, vien=None, cot=4); [co_phe(g, (s * 1.62, -.55, .04), 1.35, .4, .55, i, phat=s) for i, s in enumerate((-1, 1))]; gio(g, (.95, -1.02, .1), 1.1, trong='#d8344a')
    if c > 2:
        leu(g, (1.38, .62, .05), .56, .95, 9, cua=30, vien=None, cot=4); [duoc(g, (s * 1.25, -1.32, .06), .85, .7) for s in (-1, 1)]; hang_rao(g, [(-1.9, .5), (-1.55, 1.25), (-.8, 1.75), (0, 1.9), (.8, 1.75), (1.55, 1.25), (1.9, .5)], .85, .06, 4)
    kho_xuong(g, (-.95, -1.25, .09), .4, .03, 25); co(g, 16, 2.05, seed=2, trong=.93)
def oc(cha, p, k=1.):
    """Vỏ ốc lớn dựng trên đỉnh lều."""
    t = np.linspace(0, 1, 60); th = .4 - t * 11; e = np.exp(-t * 2.1); q = np.c_[np.cos(th) * .20 * e, 0 * t, .20 + np.sin(th) * .20 * e]; o = khop('oc', cha, p); o.scale = [k] * 3
    dung(o, gop([.008] * 58, *[ong(q[i], q[i + 1], .15 * e[i], .15 * e[i + 1], '#f3e3cd' if i % 5 else '#c98f7a') for i in range(59)]), [-.42, -.2, -.12], [.42, .2, .56], .014, 'vo')
def tuong(g, c):
    r = 1.9; dat(g, 1.55, '#b39a6c', 11, .06, .62); H = .72 + .14 * c
    for s in (-1, 1):
        ds = [(s * .62, -.1), (s * 1.3, -.02), (s * r, .22)]; hang_rao(g, ds, H, .062, 3 + s, .2); coc(g, (s * .48, -.12, -.05), (s * .48, -.12, H * 1.5), .105, '#7a4b35', .22, 5, (.45, .82)); 
        if c > 1: [coc(g, (s * x, -.48, .02), (s * (x + .1), -.02, H * .75), .045, '#97684a', .12, i) for i, x in enumerate((.85, 1.2, 1.5))]; duoc(g, (s * .48, -.42, .02), .78, .55)
        if c > 2:  # chòi canh hai bên
            for x in (1.28, 1.72):
                for y in (.25, .65): coc(g, (s * x, y, 0), (s * (x * .97 + .04), y * .96, 1.32), .05, '#8a5a3e', seed=2)
            dung(g, gon(hop([s * 1.5, .45, 1.32], [.34, .3, .04], .02, '#a8744e'), .008, 18, 2, .2), [s * 1.5 - .4, .1, 1.24], [s * 1.5 + .4, .8, 1.42], .02, 'go'); mai_ra(g, (s * 1.5, .45, 1.72), .5, .42, 4); [coc(g, (s * 1.5 + x, .45 + y, 1.33), (s * 1.5 + x, .45 + y, 1.82), .03) for x in (-.27, .27) for y in (-.22, .22)]
    coc(g, (-.72, -.14, H * 1.24), (.72, -.14, H * 1.24), .07, GO, day=(.17, .83)); so(g, (0, -.2, H * 1.24 + .1), .9 + .1 * c)
    for s in (-1, 1): [coc(g, (s * (.12 + .11 * i), -.02, .02), (s * (.12 + .11 * i), -.02, H * 1.06), .05, ('#8a5a3e', '#97684a')[i % 2], seed=i) for i in range(3)] if c == 1 else None
    co(g, 12, 1.7, seed=4, trong=.7)
def so(cha, p, k=1.):
    """Sọ thú có sừng treo trên cổng."""
    o = khop_x('so', cha, p, x=-14, k=k); X = '#efe2c6'; f = gop([.05, .04, .04, .03], cau([0, 0, .08], [.13, .11, .11], X), ong([0, -.06, .03], [0, -.11, -.22], .085, .055, X), cau([-.10, -.05, .07], [.05, .05, .04], X), cau([.10, -.05, .07], [.05, .05, .04], X), cau([0, -.12, -.24], [.062, .05, .045], X))
    f = khoet(.012, f, gop(.004, cau([-.075, -.12, .035], [.036, .06, .042], X), cau([.075, -.12, .035], [.036, .06, .042], X), cau([-.022, -.17, -.20], [.012, .04, .035], X), cau([.022, -.17, -.20], [.012, .04, .035], X)), '#2c1d1a'); dung(o, f, [-.2, -.24, -.34], [.2, .16, .24], .0095, 'xuong')
    for s in (-1, 1): t = np.linspace(0, 1, 11); q = np.c_[s * (.10 + .34 * np.sin(t * 1.9)), -.02 * t, .10 + .02 * t + .34 * t ** 2.4]; dung(o, gop([.01] * 9, *[ong(q[i], q[i + 1], .05 * (1 - t[i]) + .005, .05 * (1 - t[i + 1]) + .005, '#d8c39a' if i < 6 else '#6b4a38') for i in range(10)]), q.min(0) - .07, q.max(0) + .07, .011, 'xuong')
def bui_qua(g, p, r, seed, mau='#d8344a', nq=14):
    x, y = p; tan(g, [(x, y, r * .75, r, r, r * .8), (x + r * .5, y - r * .2, r * .5, r * .6), (x - r * .55, y - r * .1, r * .5, r * .6)], 260, (LA2, LA, LA3), .13, .085, seed); u = RS(seed + 5).normal(size=(nq, 3)); u[:, 1] = -np.abs(u[:, 1]) - .3; u[:, 2] = np.abs(u[:, 2]); u /= np.linalg.norm(u, axis=1, keepdims=True); qua(g, u * [r * 1.12, r * 1.1, r * .92] + [x, y, r * .74], .042, mau)
def ruong(g, c):
    dat(g, 1.5, '#8f8a52', 21, .07); bui_qua(g, (-.85, .55), .40, 1); bui_qua(g, (.1, .85), .44, 2, '#e0567a'); bui_qua(g, (.95, .45), .36, 3); gio(g, (.12, -.38, .06), 1.5, trong=('#d8344a', '#e0567a'))
    [nam(g, (x, y, .05), k, m, i) for i, (x, y, k, m) in enumerate(((.62, -.55, 1.5, '#d9573a'), (.82, -.42, 1.1, '#e08a3a'), (-.38, -.75, 1.2, '#e08a3a'), (.72, -.75, .9, '#d9573a')))]; co(g, 26, 1.5, seed=5, trong=.3)
    if c > 1: bui_qua(g, (-1.05, -.32), .32, 4, '#7a4fb8'); gio(g, (-.35, -.42, .06), 1.15, '#b0804c', ('#7a4fb8',)); [hoa(g, [(1.2, -.2), (1.05, -.35), (-.6, -.9), (-.2, .2)], ('#f29ab0', '#ffd45a'), .2, .06)]
    if c > 2:  # giàn phơi quả khô
        for s in (-1, 1): coc(g, (.55 + s * .62, -.02, 0), (.55 + s * .55, .08, 1.12), .042); coc(g, (.55 + s * .62, .2, 0), (.55 + s * .55, .08, 1.12), .042)
        coc(g, (-.12, .08, 1.06), (1.22, .08, 1.06), .036, day=(.1, .9)); [(soi([(np.array([[x, .06, 1.05], [x, .05, .8], [x + .01, .05, .55]]), [.008] * 3)], DAY, 'long', g), qua(g, [(x, .04, .95 - .085 * j) for j in range(5)], .045, ('#c23a4a', '#d98a3a', '#7a4fb8')[i % 3])) for i, x in enumerate(np.linspace(.1, 1.02, 6))]
def xuong_go(g, c):
    dat(g, 1.5, '#a08a5c', 31, .07); cay_la(g, (-.75, .85), 1.75, .52, 1); cay_la(g, (.0, 1.0), 1.45, .44, 2) if c < 3 else None
    def dong(x, y, n, L=1.1):
        k = 0
        for h in range(n):
            for i in range(n - h): coc(g, (x - L / 2, y + (i + h / 2) * .235, .15 + h * .20), (x + L / 2, y + (i + h / 2) * .235, .15 + h * .20), .115, ('#8a5a3e', '#7a4b35', '#97684a')[(i + h) % 3], seed=k, thon=.95, phang=True); k += 1
    dong(.62, -.35, 1 + c); coc(g, (-.55, -.5, -.02), (-.55, -.5, .32), .20, '#8a5a3e', phang=True); riu(g, (-.5, -.52, .34), 1.15, -28); [coc(g, (-.95 + .16 * i, -.85 + .05 * i, .09), (-.75 + .16 * i, -1.1 + .05 * i, .08), .055, '#c99a68', seed=i) for i in range(3)]; co(g, 18, 1.5, seed=6, trong=.75)
    if c > 1: coc(g, (-1.25, -.05, 0), (-1.05, .2, .62), .04); coc(g, (-1.0, -.05, 0), (-1.2, .2, .62), .04); coc(g, (-.45, -.05, 0), (-.25, .2, .62), .04); coc(g, (-.2, -.05, 0), (-.42, .2, .62), .04); coc(g, (-1.35, .1, .5), (-.1, .1, .5), .09, '#c99a68')
    if c > 2: [coc(g, (x, y, 0), (x, y, 1.0 + .25 * (y > .8)), .05) for x in (-.05, 1.25) for y in (.45, 1.15)]; o = khop_x('m', g, (.6, .8, 1.0), x=0); mai_ra(o, (0, 0, 0), 1, .5, 8, (1.7, 1.15)); 
def cay_la(g, p, cao, r, seed, mau=(LA, LA3, '#4c8f56')):
    """Cây tán hình búp, dáng riêng của rừng Lâm Ước."""
    x, y = p; than_cay(g, (x, y, 0), cao * .5, .085 * cao / 1.6 + .03, seed=seed); z = cao * .36; h = cao - z; tan(g, [(x, y, z + h * .28, r, r, h * .30), (x + .03, y, z + h * .52, r * .82, r * .82, h * .28), (x, y, z + h * .76, r * .5, r * .5, h * .24)], 620, mau, .17 * cao / 1.6, .10 * cao / 1.6, seed)
def riu(cha, p, k=1., nghieng=0):
    o = khop_x('riu', cha, p, y=nghieng, z=20, k=k); coc(o, (0, 0, -.05), (0, 0, .62), .028, '#c08a5a'); f = gop(.03, hop([0, -.02, .52], [.04, .10, .085], .02, '#8a829c'), hop([0, -.17, .52], [.014, .06, .13], .012, '#c9c2d6')); dung(khop('r', o), gon(f, .006, 14, 2, .15), [-.08, -.28, .36], [.08, .12, .68], .012, 'da_tang'); soi([(np.array([[-.045, -.06, .45], [.045, .04, .59], [-.045, .04, .59], [.045, -.06, .45], [-.045, -.06, .45]]), [.013] * 5)], DAY, 'long', o)
def mo_da(g, c):
    dat(g, 1.5, '#a59d9c', 41, .07, vien='#8b8f72'); tang(g, (-.55, .55, .42), .80, 3, '#a59db2', .95); tang(g, (.55, .75, .34), .60, 5, '#b3abc0', .95); tang(g, (.05, 1.05, .5), .62, 6, '#978fa6', 1.1); g0 = RS(3)
    [tang(g, (g0.uniform(-.3, 1.05), g0.uniform(-.75, .0), .08), g0.uniform(.09, .17), i, '#cfc8d8') for i in range(9 + 4 * c)]; o = khop_x('r', g, (-.75, -.55, .06), x=62, z=-40, k=1.25); riu(o, (0, 0, 0), 1); co(g, 12, 1.5, seed=7, trong=.85)
    if c > 1: tang(g, (1.05, .2, .22), .36, 8, '#a59db2', .9); gio(g, (-.15, -.8, .05), 1.4, trong='#cfc8d8')
    if c > 2:  # giá đỡ ba chân kéo đá
        t = (.2, -.05, 1.55); [coc(g, p, t, .05, '#8a5a3e', seed=i) for i, p in enumerate(((-.45, -.35, 0), (.85, -.35, 0), (.25, .55, 0)))]; soi([(np.array([t, (.2, -.05, 1.1), (.2, -.05, .72)]), [.016] * 3)], DAY, 'long', g); tang(g, (.2, -.05, .55), .22, 12, '#c4bccf'); soi([(np.array([[.2 + .2 * math.cos(a), -.05 + .02 * math.sin(a), .55 + .2 * math.sin(a)] for a in np.linspace(0, 6.4, 20)]), [.014] * 20)], DAY, 'long', g)
def tinh_the(g, p, h, r, seed, nghieng=0):
    o = khop_x('tt', g, p, y=nghieng, z=seed * 47); a = np.linspace(0, 6.283, 7)[:-1] + .3; N = np.c_[np.cos(a), np.sin(a), 0 * a]
    def f(P):
        q = P @ N.T; q = q - r * np.clip(1 - np.clip(P[:, 2:3] / h - .55, 0, 1) * 2.2, .02, 1) * (.8 + .2 * np.cos(a * 2)); i = q.argmax(1); vg = np.clip((P[:, 2] / h - .62) * 4 + .8 * np.sin(i * 2.), 0, 1)[:, None] * (i % 3 == 0)[:, None]; return np.maximum(q.max(1) * .7, -P[:, 2] - .05), hx('#4a4264') * (.8 + .16 * (i % 3))[:, None] * (1 - vg) + hx('#ffab52') * vg
    dung(o, gon(f, .006, 9, seed), [-r * 1.4, -r * 1.4, -.06], [r * 1.4, r * 1.4, h * 1.05], max(.014, r * .1), 'mai')
def mo_quang(g, c):
    dat(g, 1.5, '#766a80', 51, .07, vien='#8b8f72'); dung(g, lambda P: (np.maximum(np.abs(np.hypot(P[:, 0], P[:, 1] / .8) - .95) * .6 - .14 - .03 * nhieu(P, 6, 2), np.abs(P[:, 2] - .06) - .12), (hx('#6a5f78') * (1 + .2 * nhieu(P, 9, 1))[:, None]).clip(0, 1)), [-1.4, -1.2, -.05], [1.4, 1.2, .24], .034, 'da_tang')
    dung(g, cau([0, 0, .075], [.86, .68, .03], '#2b2336'), [-.95, -.75, .02], [.95, .75, .13], .025, 'da_tang')
    for i, (x, y, h, r, q) in enumerate(((-.62, .28, 1.0, .19, -8), (.28, .42, 1.35, .23, 5), (-.12, .05, .62, .14, 3), (.72, .05, .6, .14, 14), (-.95, -.3, .5, .13, -14), (.1, .62, .8, .15, -4))[:4 + c - (c == 3)] + (((1.0, .45, .95, .18, 12), (-.35, .7, 1.15, .2, -9)) if c > 2 else ())): tinh_the(g, (x, y, .02), h, r, i + 1, q)
    o = khop_x('c', g, (.35, -.62, .1), x=66, z=48, k=1.35); coc(o, (0, 0, 0), (0, 0, .75), .03, '#a8744e'); t = np.linspace(-1, 1, 11); q = np.c_[.34 * t, 0 * t, .72 - .16 * t * t]; dung(o, gop([.01] * 9, *[ong(q[i], q[i + 1], .045 * (1 - .8 * abs(t[i])), .045 * (1 - .8 * abs(t[i + 1])), XUONG) for i in range(10)]), [-.42, -.07, .48], [.42, .07, .8], .013, 'xuong'); DIEM['sang'].append((g, (.28, .42, 1.1), .45)); sang(g, (0, .1, .35), 9, (1, .5, .25)); gio(g, (-.45, -.95, .04), 1.2, trong='#4a4264') if c > 1 else None
def nguoi_rom(g, p, seed=0):
    x, y = p; coc(g, (x, y, 0), (x, y, .95), .045); coc(g, (x - .34, y, .72), (x + .34, y, .72), .034); dung(g, gon(gop(.05, cau([x, y, .62], [.19, .15, .25], RA2), cau([x, y, 1.02], .135, RA)), .015, 20, seed, .25), [x - .3, y - .25, .3], [x + .3, y + .25, 1.2], .018, 'long'); soi([(np.array([[x + math.cos(a) * r, y + math.sin(a) * r * .8, z] for a in np.linspace(0, 6.4, 20)]), [.016] * 20) for r, z in ((.18, .5), (.19, .72), (.09, .90))], DAY, 'long', g)
    dung(g, to(cau([x, y - .16, .64], [.09, .02, .09], '#fff3dc'), lambda P: ((np.hypot(P[:, 0] - x, P[:, 2] - .64) < .045) * 1., '#d8344a')), [x - .11, y - .2, .53], [x + .11, y - .12, .75], .011, 'vai')
def gia_giao(g, p, n=4, z=0, cao=1.35):
    o = khop_x('gia', g, (*p, 0), z=z); [coc(o, (s * .42, .0, 0), (s * .42, .05, .72), .038) for s in (-1, 1)]; coc(o, (-.5, .02, .62), (.5, .02, .62), .032, day=(.1, .9)); [coc(o, (x, -.2, .02), (x + .02, .06, cao), .021, '#b07f52', seed=i) and mui(o, (x + .02, .06, cao), i) for i, x in enumerate(np.linspace(-.33, .33, n))]
def mui(o, p, i): dung(o, gop(.008, ong([p[0], p[1], p[2] - .02], [p[0], p[1] + .02, p[2] + .24], .045, .003, ('#e9dcc0', '#9a93b4')[i % 2])), [p[0] - .07, p[1] - .07, p[2] - .08], [p[0] + .07, p[1] + .1, p[2] + .28], .011, 'xuong'); return True
def trai_bo(g, c):
    dat(g, 1.5, '#b89c74', 61, .07); [coc(g, (x, y, 0), (x, y, .95 + .12 * (y > .5)), .06) for x in (-1.15, .35) for y in (.3, 1.0)]; mai_da(g, (-.4, .62, .95), 1.9, 1.15, .42, 3); gia_giao(g, (-.4, .15), 5 if c > 1 else 4); nguoi_rom(g, (.85, -.35), 1); khien(g, (-1.05, -.25, .02), .95, 12)
    if c > 1: nguoi_rom(g, (.2, -.8), 2); khien(g, (-.62, -.42, .02), .85, -10); co_phe(g, (1.25, .55, 0), 1.45, .4, .55, 2)
    if c > 2: gia_giao(g, (-.95, -.72), 3, 18, 1.15); co_phe(g, (-1.38, .5, 0), 1.45, .4, .55, 3, phat=-1); duoc(g, (.5, .1, 0), .7, .5)
    co(g, 14, 1.5, seed=8, trong=.88)
def mai_da(g, p, L, S, H, seed=0):
    """Mái da căng trên khung, mép răng cưa, có viền màu phe."""
    o = khop('maida', g, p); m = [hx(c) for c in ('#c98a5a', '#d79c6a', '#b87848')]
    def f(P):
        x, y, z = P.T; u = y / (S / 2); h = H * (1 - np.abs(u)) + .05 * np.cos(x * 5 + seed) * (1 - u * u) - .05 * (1 - (2 * x / L) ** 2); mep = S / 2 + .05 * np.abs(np.sin(x * 9)); d = np.maximum.reduce([np.abs(z - h) - .022, np.abs(y) - mep, np.abs(x) - L / 2]) * .7; i = np.floor((x / L + .5) * 4 + .12 * np.sin(y * 8)).astype(int).clip(0, 3); c = np.stack([m[0], m[1], m[2], m[1]])[i]
        e = np.abs((x / L + .5) * 4 + .12 * np.sin(y * 8) - i); k = ((np.minimum(e, 1 - e) < .03) & (np.sin(y * 60) > -.2))[:, None]; c = np.where(k, hx('#f3deb4'), c); v = (np.abs(np.abs(y) - S / 2 + .10) < .05)[:, None]; return d, np.where(v, mau_phe(), c * (.8 + .3 * (1 - np.abs(u)))[:, None])
    dung(o, gon(f, .005, 10, seed), [-L / 2 - .04, -S / 2 - .1, -.12], [L / 2 + .04, S / 2 + .1, H + .1], .024, 'dathu'); coc(o, (-L / 2 - .08, 0, H + .03), (L / 2 + .08, 0, H + .03), .042, day=(.1, .9))
def khien(g, p, k=1., z=0):
    o = khop_x('khien', g, p, x=-18, z=z, k=k); f = lambda P: (np.maximum(np.sqrt((P[:, 0] / .30) ** 2 + ((P[:, 2] - .42) / .42) ** 2) - 1, 0) * .3 + np.maximum(np.abs(P[:, 1] + .12 * (P[:, 0] / .3) ** 2 * -1) - .03, 0) - .012, np.where((np.sqrt((P[:, 0] / .30) ** 2 + ((P[:, 2] - .42) / .42) ** 2) < .55)[:, None], mau_phe(), hx('#b87848')))
    dung(o, gon(f, .004, 12, 1), [-.36, -.2, -.04], [.36, .22, .9], .016, 'dathu'); soi([(np.array([[math.cos(a) * .30, .1, .42 + math.sin(a) * .42] for a in np.linspace(0, 6.3, 40)]), [.024] * 40)], XUONG, 'xuong', o)
def bia(g, p, r, z=0):
    o = khop_x('bia', g, p, z=z); [coc(o, (s * r * .55, .25, 0), (s * r * .3, .02, r * 1.9), .045) for s in (-1, 1)]; coc(o, (0, .55, 0), (0, .04, r * 1.7), .04); q = khop_x('b', o, (0, -.04, r * 1.25), x=-12); f = to(to(to(ong([0, -.05, 0], [0, .05, 0], .02, .02, RA), lambda P: (0 * P[:, 0], RA)), lambda P: (0 * P[:, 0], RA)), lambda P: (0 * P[:, 0], RA))
    def f(P): R = np.hypot(P[:, 0], P[:, 2]); d = np.maximum(R - r, np.abs(P[:, 1]) - .055) - .015; v = np.sin(R * 95 + np.arctan2(P[:, 2], P[:, 0])); c = np.where((R < r * .28)[:, None], hx('#fff3dc'), np.where((R < r * .62)[:, None], hx('#d8493e'), hx(RA))); return d - .007 * v, (c * (1 + .12 * v)[:, None]).clip(0, 1)
    dung(q, f, [-r * 1.1, -.1, -r * 1.1], [r * 1.1, .1, r * 1.1], .018, 'long')
    for x, y, a in ((.06, .05, 12), (-.22, .16, -8)): t = khop_x('t', q, (x * r * 2, -.04, y * r * 2), x=80, y=a); coc(t, (0, 0, -.05), (0, 0, .62), .014, '#d9b27c'); phien(np.tile([0, 0, .46], (3, 1)), [[.4, 0, 1], [-.3, .3, 1], [-.3, -.3, 1]], [[0, 1, 0], [1, 1, 0], [1, -1, 0]], .17, .10, np.tile(hx('#e0486a'), (3, 1)), 'vai', 0, 0, t)
def trai_cung(g, c):
    dat(g, 1.5, '#a9a468', 71, .07); bia(g, (.45, .45, 0), .58, -10); gia_giao(g, (-.75, .2), 4, 10, 1.2); [coc(g, (-1.0 + .1 * i, -.62, .07), (-.55 + .1 * i, -.85, .07), .018, '#d9b27c', .06, i) for i in range(3)]
    if c > 1: bia(g, (-.35, 1.0, 0), .42, 8); gio(g, (.05, -.72, .04), 1.2, trong='#8a829c'); co_phe(g, (1.32, .2, 0), 1.45, .4, .55, 4)
    if c > 2:  # chòi bắn
        [coc(g, (x, y, 0), (x * .95 + .04, y, 1.25), .05) for x in (.75, 1.35) for y in (.75, 1.25)]; dung(g, gon(hop([1.05, 1.0, .9], [.42, .36, .04], .02, '#a8744e'), .008, 18, 2, .2), [.55, .55, .8], [1.55, 1.45, 1.0], .022, 'go'); mai_ra(g, (1.05, 1.0, 1.3), .62, .5, 4); bia(g, (1.0, -.55, 0), .32, -22)
    co(g, 20, 1.5, seed=9, trong=.7)
def trai_ky(g, c):
    dat(g, 1.5, '#a99a5e', 81, .07); a = np.linspace(rad(-62), rad(242), 15); r = 1.28; hang_rao(g, [(math.cos(t) * r, .08 + math.sin(t) * r * .92) for t in a], .55, .045, 6, .08, .34, False); [soi([(np.array([[math.cos(t) * r, .08 + math.sin(t) * r * .92, z + .03 * math.sin(t * 9)] for t in np.linspace(a[0], a[-1], 60)]), [.034] * 60)], '#a8744e', 'go', g) for z in (.24, .46)]
    thu(g, (-.1, .3, 0), 1.0, 60); dung(g, cau([.68, -.35, .08], [.3, .2, .12], RA), [.3, -.6, -.03], [1.05, -.1, .24], .02, 'long'); gio(g, (-.75, -.35, .04), 1.2, trong='#8dbb5a')
    if c > 1: thu(g, (.55, .72, 0), .72, -40); co_phe(g, (-1.35, -.45, 0), 1.35, .4, .5, 5, phat=-1)
    if c > 2: [coc(g, (x, y, 0), (x, y, 1.05), .05) for x in (-1.1, -.2) for y in (.75, 1.35)]; mai_ra(g, (-.65, 1.05, 1.02), 1, .42, 6, (1.3, 1.0))
    co(g, 14, 1.2, seed=10)
def thu(g, p, k=1., z=0):
    """Thú gió đứng trong chuồng: mình thon, cổ cao, tai dài."""
    o = khop_x('thu', g, p, z=z, k=k); M, S = '#cf9058', '#f0d3a4'; f = gop([.09, .08, .05, .04, .04], cau([0, .1, .62], [.20, .36, .20], M), ong([0, -.16, .70], [0, -.40, 1.08], .13, .075, M), cau([0, -.47, 1.14], [.085, .15, .085], M), ong([0, -.55, 1.12], [0, -.67, 1.08], .055, .035, S), ong([0, .40, .66], [0, .78, .40], .09, .03, S), cau([0, -.05, .55], [.14, .26, .13], S))
    f = gop([.05] * 4, f, *[ong([s * .12, y, .52], [s * .13, y + d, .02], .068, .038, M) for s in (-1, 1) for y, d in ((-.12, -.04), (.28, .06))]); f = to(f, lambda P: (((np.sin(P[:, 1] * 24) > .72) & (P[:, 2] > .62) & (P[:, 1] > -.12) & (P[:, 1] < .42)) * .85, '#7c4f35'))
    dung(o, f, [-.32, -.76, -.04], [.32, .86, 1.3], .021, 'dathu'); phien([[-.05, -.42, 1.18], [.05, -.42, 1.18]], [[-.35, .35, 1], [.35, .35, 1]], [[0, -1, .3], [0, -1, .3]], .46, .15, np.tile(hx('#f0a08c'), (2, 1)), 'dathu', .05, .1, o, 6); [dung(o, cau([s * .072, -.52, 1.17], .024, '#1c1410'), [s * .072 - .04, -.56, 1.13], [s * .072 + .04, -.48, 1.21], .007, 'mat') for s in (-1, 1)]
def la_lon(g, ds, seed=0, loai='vai', mau=(LA2, LA, LA3)):
    """Lá lớn dựng đứng ghép thành vách lều."""
    ds = np.array(ds, float); gr = RS(seed); phien(ds[:, :3], ds[:, 3:6], ds[:, 6:9], ds[:, 9], ds[:, 10], pha(mau, len(ds), gr, .1), loai, .10, .10, g, 9, .9)
def benh_xa(g, c):
    dat(g, 1.5, '#9fb09a', 91, .07); R = .82; n = 13; ds = []
    for v, (rr, zz, L, W) in enumerate(((R, .0, 1.55, .62), (R * .82, .35, 1.45, .58), (R * .5, .85, 1.0, .5))):
        for a in np.linspace(0, 6.283, n - v * 2)[:-1] + v * .25:
            if v < 2 and abs((a - 4.712 + math.pi) % 6.283 - math.pi) < .42: continue
            q = np.array([math.cos(a), math.sin(a), 0]); ds.append([*(q * rr + [-.25, .3, zz]), *(-q * .42 + [0, 0, 1]), *(q + [0, 0, .42]), L, W])
    dung(g, lambda P: (np.maximum((np.hypot(P[:, 0] + .25, P[:, 1] - .3) - R * .86 * np.clip(1 - P[:, 2] / 1.75, 0, 1) ** .7) * .7, -P[:, 2]), np.broadcast_to(hx('#2f5a40'), P.shape)), [-1.2, -.7, -.02], [.75, 1.3, 1.8], .035, 'vai'); la_lon(g, ds, 3); dung(g, cau([-.25, -.42, .32], [.24, .10, .42], '#ff9a3c'), [-.55, -.56, 0], [.05, -.28, .8], .02, 'lua'); sang(g, (-.25, -.75, .35), 9); t = np.linspace(0, math.pi, 20); soi([(np.c_[-.25 + np.cos(t) * .27, -.50 + 0 * t, .02 + np.sin(t) * .76], [.036] * 20)], XUONG, 'xuong', g)
    [coc(g, (x, -.25, 0), (x, -.22, .98), .042) for x in (.72, 1.32)]; coc(g, (.62, -.22, .92), (1.42, -.22, .92), .035, day=(.12, .88)); la_lon(g, [[x, -.25, .90, .02, 0, -1, 0, -1, 0, .46, .2] for x in (.82, 1.02, 1.22)], 5, mau=(LA2, '#d98ab8', LA3)); dung(g, khoet(.02, cau([.55, -.85, .12], [.20, .20, .15], '#a59db2'), cau([.55, -.85, .26], [.15, .15, .13], '#a59db2'), '#7fae5c'), [.3, -1.1, -.02], [.8, -.6, .26], .016, 'da_tang'); coc(g, (.52, -.84, .16), (.72, -.72, .46), .035, XUONG, loai='xuong')
    if c > 1: giuong(g, (-1.05, -.72), 24); hoa(g, [(1.25, -.7), (1.1, -.9), (.95, -1.0), (1.3, .3)], ('#d98ab8', '#fff3dc'), .24, .07)
    if c > 2: giuong(g, (1.0, .72), -60); bep(g, (-.1, -1.05, .05), .62); co_phe(g, (-1.4, .25, 0), 1.3, .36, .5, 6, phat=-1)
    co(g, 20, 1.5, seed=11, trong=.7)
def giuong(g, p, z):
    o = khop_x('gi', g, (*p, .02), z=z); [coc(o, (s * .17, -.42, .12), (s * .17, .42, .12), .032) for s in (-1, 1)]; [coc(o, (-.2, y, .06), (.2, y, .06), .035) for y in (-.35, .35)]; dung(o, gon(gop(.03, hop([0, 0, .16], [.18, .38, .035], .03, '#e2cda6'), cau([0, .28, .22], [.13, .08, .05], '#f7ecd6')), .008, 12, 1), [-.25, -.45, .08], [.25, .45, .32], .016, 'dathu')
def kho(g, c):
    dat(g, 1.5, '#b89c74', 101, .07); r = .92; dung(g, lambda P: (np.maximum(np.abs(np.hypot(P[:, 0], P[:, 1]) - r) * .6 - .09 - .02 * nhieu(P, 7, 3), np.abs(P[:, 2] - .10) - .12), (hx('#a98660') * (1 + .2 * nhieu(P, 8, 1))[:, None]).clip(0, 1)), [-1.25, -1.25, -.04], [1.25, 1.25, .26], .032, 'da_tang'); dung(g, cau([0, 0, .07], [.85, .85, .03], '#33241f'), [-.9, -.9, .02], [.9, .9, .12], .03, 'da_tang')
    [gio(g, (x, y, .08), 1.55, ('#c9975c', '#b0804c')[i % 2], m, i) for i, (x, y, m) in enumerate(((-.42, -.18, '#d8344a'), (.02, .12, RA), (.42, -.2, '#e08a3a'), (-.05, -.42, '#8dbb5a')))]; [coc(g, (math.cos(a) * 1.0, math.sin(a) * 1.0, 0), (math.cos(a) * .96, math.sin(a) * .96, 1.28), .06, seed=i, day=(.9,)) for i, a in enumerate(rad(45) + np.linspace(0, 6.283, 5)[:-1])]; mai_ra(g, (0, 0, 1.12), 1.42, .85, 3); binh(g, (1.1, -.62), 1.1); kho_xuong(g, (-1.05, -.82, .05), .5, .035, 30)
    if c > 1: binh(g, (.82, -.95), .85, '#a8603e'); binh(g, (1.35, -.2), .8); tui(g, (-1.2, -.35), .9)
    if c > 2: tui(g, (-.85, -1.0), 1.0); tui(g, (-1.32, .1), .8); co_phe(g, (1.35, .5, 0), 1.7, .4, .55, 7); [coc(g, (-1.45 + .13 * i, .45, .0), (-1.38 + .13 * i, .75, .95), .02, '#b07f52', .1) for i in range(3)]
    co(g, 14, 1.5, seed=12, trong=.85)
def binh(g, p, k=1., mau='#c98348'):
    f = khoet(.015, gop(.05, cau([0, 0, .19], [.17, .17, .19], mau), ong([0, 0, .32], [0, 0, .44], .07, .10, mau)), ong([0, 0, .36], [0, 0, .55], .055, .08, mau), '#4a2c20'); o = khop('binh', g, (*p, .03)); o.scale = [k] * 3; dung(o, to(f, lambda P: (((np.abs(P[:, 2] - .20 - .018 * np.sin(np.arctan2(P[:, 1], P[:, 0]) * 9)) < .016) | (np.abs(P[:, 2] - .29) < .010)) * 1., '#f3deb4')), [-.21, -.21, -.02], [.21, .21, .5], .013, 'da')
def tui(g, p, k=1.): o = khop('tui', g, (*p, .02)); o.scale = [k] * 3; dung(o, gon(gop(.05, cau([0, 0, .17], [.21, .18, .18], '#c9a878'), ong([0, 0, .33], [.02, 0, .42], .05, .09, '#c9a878')), .014, 9, 4, .12), [-.26, -.23, -.03], [.26, .23, .54], .016, 'dathu'); soi([(np.array([[math.cos(a) * .065, math.sin(a) * .065, .335] for a in np.linspace(0, 12.6, 40)]), [.014] * 40)], DAY, 'long', o)
def hoc_vien(g, c):
    dat(g, 1.5, '#aca3b0', 111, .07); [coc(g, (s * .85, .85, 0), (s * .68, .8, 1.85), .06, day=(.86,)) for s in (-1, 1)]; coc(g, (-1.0, .8, 1.68), (1.0, .8, 1.68), .05)
    def f(P):  # tấm da vẽ chuyện kể: núi, người, sóng, mặt trời
        x, y, z = P.T; w = .60 + .04 * np.sin(z * 7); d = np.maximum.reduce([np.abs(y - .02 * np.sin(x * 6)) - .016, np.abs(x) - w, np.abs(z) - .52 - .03 * np.sin(x * 11)]) * .8; c = hx('#ecd3a2') * (1 + .06 * nhieu(P, 6, 2) - .3 * np.clip(np.abs(x) / w * 3 - 2.3, 0, 1))[:, None]
        v = lambda k, m: np.where(k[:, None], hx(m), c); c = v(np.abs(z + .30 - .05 * np.sin(x * 16)) < .022, '#2a93a6'); c = v(np.abs(z + .40 - .05 * np.sin(x * 16 + 1)) < .022, '#2a93a6'); c = v(np.hypot(x - .36, z - .30) < .10, '#e59a1f'); c = v(np.abs(z - (.22 - np.abs(((x + .18) * 1.6 + 1.2) % .6 - .3) * 1.0)) * (x < .22) + (x >= .22) < .022, '#b8432f')
        for a in (-.33, -.08, .16): c = v((np.hypot(x - a, z + .02) < .036) | ((np.abs(x - a) < .015) & (np.abs(z + .10) < .07)), '#7c2f26')
        return d, c.clip(0, 1)
    dung(khop('tranh', g, (0, .76, 1.10)), f, [-.7, -.06, -.58], [.7, .06, .58], .0125, 'dathu'); [soi([(np.array([[x, .76, 1.60], [x * 1.03, .78, 1.72]]), [.014] * 2)], DAY, 'long', g) for x in (-.5, -.2, .2, .5)]
    for a, L in ((205, .85), (335, .85)) + (((270, .8),) if c > 2 else ()): x, y = math.cos(rad(a)) * 1.02, .0 + math.sin(rad(a)) * .98; t = rad(a + 90); u = np.array([math.cos(t), math.sin(t), 0]) * L / 2; coc(g, np.array([x, y, .14]) - u, np.array([x, y, .14]) + u, .13, '#8a5a3e', seed=a)
    bep(g, (0, -.35, .05), .85)
    if c > 1: tang(g, (-1.15, .55, .2), .26, 4, '#b3abc0'); gio(g, (1.1, .5, .04), 1.2, trong='#ecd3a2'); duoc(g, (-1.2, 1.0, 0), .95, .5); duoc(g, (1.2, 1.0, 0), .95, .5)
    if c > 2: [co_phe(g, (s * 1.35, .3, 0), 1.4, .34, .5, i, phat=s) for i, s in enumerate((-1, 1))]
    co(g, 12, 1.5, seed=13, trong=.9)
def nha_lien_minh(g, c):
    dat(g, 1.5, '#aca3b0', 121, .07); bep(g, (0, -.05, .05), 1.75, 13, 60); [co_phe(g, (math.cos(rad(a)) * 1.18, .15 + math.sin(rad(a)) * .95, 0), 1.45, .30, .62, i, m, 1 if a < 95 else -1) for i, (a, m) in enumerate(((172, '#3fa065'), (132, '#7d5fc7'), (92, '#2b8fd0'), (50, '#dd4668'), (8, '#e0a01f')))]
    for i, a in enumerate((212, 250, 290, 328)): tang(g, (math.cos(rad(a)) * 1.12, math.sin(rad(a)) * 1.0, .10), .18, i + 3, '#b3abc0')
    co(g, 14, 1.5, seed=14, trong=.9)
def dai_tuong(g, c):
    dat(g, 1.4, '#a8a28c', 131, .07); dung(g, gon(lambda P: (np.maximum.reduce([np.abs(P[:, 0]) - .95 + .1 * np.sin(P[:, 1] * 4), np.abs(P[:, 1] - .25) - .68, np.abs(P[:, 2] - .09) - .09]) - .02, np.broadcast_to(hx('#9a92a6'), P.shape)), .02, 6, 3, .16), [-1.1, -.55, -.02], [1.1, 1.1, .26], .03, 'da_tang')
    def f(P):  # bia đá khắc vòng xoáy và các vạch tên
        x, y, z = P.T; w = .56 - .05 * z * .5; dinh = 2.12 - .75 * (x / .56) ** 2; d = np.maximum.reduce([np.abs(x) - w, np.abs(y) - .17, (z - dinh) * .7, -z]) - .02; r = np.hypot(x, z - 1.62); a = np.arctan2(z - 1.62, x); xoan = (np.abs(((r / .075 - a / 6.283) % 1) - .5) < .16) & (r < .24); vach = (np.abs(((z - .32) / .26) % 1 - .5) < .10) & (z > .34) & (z < 1.30) & (np.abs(x) < .36 - .08 * np.sin(np.floor((z - .32) / .26) * 5)); k = ((xoan | vach) & (y < 0)) * 1.; return d + .022 * k, hx('#a59db2') * (1 + .10 * nhieu(P, 4, 3))[:, None] * (1 - k[:, None]) + hx('#2ec4b6') * k[:, None]
    dung(khop('bia', g, (0, .35, .16)), gon(f, .010, 6, 8, .1), [-.68, -.26, -.05], [.68, .26, 2.2], .0155, 'da_tang'); DIEM['sang'].append((g, (0, .1, 1.75), .6)); sang(g, (0, -.5, 1.3), 5, (.3, 1, .9))
    for s in (-1, 1): tang(g, (s * .95, -.28, .22), .24, 5 + s, '#b3abc0', 1.4); dung(g, gop(.03, cau([s * .95, -.28, .66], [.075, .075, .09], '#4fe6d6'), ong([s * .95, -.28, .68], [s * .95, -.28, .86], .05, .004, '#4fe6d6')), [s * .95 - .12, -.4, .54], [s * .95 + .12, -.16, .9], .014, 'lua'); DIEM['sang'].append((g, (s * .95, -.28, .7), .5)); sang(g, (s * .95, -.45, .75), 3, (.2, 1, .9))
    hoa(g, [(-.35, -.62), (-.12, -.7), (.12, -.66), (.35, -.6), (.0, -.85)], ('#f29ab0', '#ffd45a', '#fff3dc'), .16, .08); co(g, 14, 1.4, seed=15, trong=.85)
NHA = {k: globals()[k] for k in ('nha_chinh', 'tuong', 'ruong', 'xuong_go', 'mo_da', 'mo_quang', 'trai_bo', 'trai_cung', 'trai_ky', 'benh_xa', 'kho', 'hoc_vien', 'nha_lien_minh', 'dai_tuong')}
MOT_CO = {'nha_lien_minh', 'dai_tuong'}
