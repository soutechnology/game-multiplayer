"""Mười một tướng vạm vỡ, mỗi người một mũ, mặt nạ, vũ khí, giáp và màu phe riêng.
Mỗi hàm tự đặt dáng, nặn thân rồi mặc đồ; nua=True thì bỏ phần dưới thắt lưng cho ảnh chân dung."""
from tuong_nguoi import *
from tuong_dem import _huong
PHE = {'lam_uoc': '#3fa065', 'thach_tran': '#7d5fc7', 'hai_dang': '#2b8fd0', 'ky_nguyen': '#dd4668', 'sa_lu': '#e0a01f', None: '#2fb8b0'}
DEN_VAT = []  # đèn thật đi kèm vật cháy: (chỗ, công suất, màu)
# ---------- Vũ khí ----------
def can(d, duoi, tren, r=.024, mau='#4d3122', cong_=0., loai='go'):
    """Cán tay phải nắm. Trả về đầu cán và khung (ngang, mặt trước, dọc)."""
    nhan('vu_khi'); c, d = td.NAM, V(*d) / np.linalg.norm(d); t = np.linspace(0, 1, 60); a = c - d * duoi; a[2] = max(a[2], .03); b = c + d * tren; x = V(-1, 0, 0) - d * -d[0]; x /= np.linalg.norm(x); y = np.cross(d, x)
    H = a + (b - a) * t[:, None] + np.c_[.006 * np.sin(t * 9), .006 * np.cos(t * 7), 0 * t] + x * (cong_ * np.sin(t * np.pi))[:, None]; ong_cong(H, r * (1 + .05 * np.sin(t * 23)), mau, loai, 16); nhan('tay'); td.ban_tay(c, d, td.CP - c, -1, r / td.TL['tay'] + .001); nhan('vu_khi'); return b, np.stack([x, y, d], 1)
def tay_trai():
    """Nắm đấm trái, luôn thẳng theo cẳng tay."""
    nhan('tay'); e = td.CT - td.KT; e /= np.linalg.norm(e); td.ban_tay(td.CT + e * .108, V(0, -.95, .35) if abs(e[1]) < .55 else V(1, 0, .3), -e, 1, .010)
def tua_dai(p, h, dai, mau, n=1400, r=.0014, seed=0): g = RS(seed); nhan('vai_bay', lambda P: np.clip(np.linalg.norm(P - V(*p), axis=1) / .25, 0, 1) * .6); long(V(*p) + g.normal(size=(n, 3)) * .010, np.tile(V(*h), (n, 1)) + g.normal(size=(n, 3)) * .22, dai, r, mau, seed, .6, 26, .55, 8); nhan('than')
def dai_lua(p, h, dai, rong, mau=None, seed=0, song=.05):
    """Dải lụa bay ngang."""
    nhan('vai_bay', lambda P: np.clip(np.linalg.norm(P - V(*p), axis=1) / .4, 0, 1.4)); h = V(*h) / np.linalg.norm(h); U, W = np.meshgrid(np.linspace(-1, 1, 9), np.linspace(0, 1, 60)); u, w = U.ravel(), W.ravel(); up = np.cross(h, [0, 1, 0]); up /= np.linalg.norm(up); P = V(*p) + h * (w * dai)[:, None] + up * (u * rong * (.6 + .5 * w) * (1 - .55 * (w > .93) * (np.abs(u) < .4)) + song * np.sin(w * 8 + seed) * w ** .6)[:, None] + V(0, 1, 0) * (.05 * np.sin(w * 9 + seed + u) * w)[:, None]; tam(P, 9, 60, hx(mau or td.PHE) * (.75 + .35 * np.cos(w * 9 + seed))[:, None], 'vai'); nhan('than')
def khan(mau, vong_=3, r=.052, seed=1, them=0.):
    """Khăn quấn dày quanh cổ."""
    nhan('than'); c = td.co_ + V(-.005, -.085, .0 + them); F = [vong(c + V(0, -.010 * i, -.055 + .044 * i), .205 - .016 * i, r * (1 - .08 * i), mau, quay(x=-14 + 9 * i, y=8 * (-1) ** i), 1.12) for i in range(vong_)]; f = gop(.012, *F); dung(lambda P: (f(P)[0] - .006 * np.sin(np.arctan2(P[:, 1] - c[1], P[:, 0]) * 9 + P[:, 2] * 130) - .003 * nhieu(P, 24, seed), f(P)[1] * (1 + .35 * np.sin(np.arctan2(P[:, 1] - c[1], P[:, 0]) * 9 + P[:, 2] * 130) + .12 * nhieu(P, 15, 2))[:, None]), c - [.30, .32, .16], c + [.30, .32, .20], .0058, 'vai')
def giap_lop(ben, ds, mau, loai='da_tang', gon_=0., vien=True, step=.0062):
    """Giáp vai nhiều lớp úp chồng. ds: (lệch từ vai, bán kính)."""
    nhan('than'); c0 = td.VT if ben > 0 else td.VP; q = td.k ** .7
    for i, (o, r) in enumerate(ds):
        c = c0 + V(o[0] * ben, o[1], o[2]) * q; r = V(*r) * q; f0 = khoet(.008, cau(c, r, mau), cau(c + V(-.02 * ben, 0, -.045) * q, r * 1.02, mau), mau)
        def f(P): d, m = f0(P); a = np.arctan2(P[:, 1] - c[1], (P[:, 0] - c[0]) * ben); s = np.abs(np.sin(a * 5)); d = d + gon_ * s; vi = (P[:, 2] - c[2]) < .012 + .012 * np.sin(a * 5); m = m * (1 + .22 * nhieu(P, 12, i) - .5 * gon_ * 60 * (s < .12))[:, None]; return d - .002 * nhieu(P, 28, i), np.where((vi & vien)[:, None], m * 1.35 + .02, m)
        dung(f, c - r - .02, c + r + .02, step, loai)
def day_thung(n=4, mau='#c9ae78', r=.016, tu=1):
    """Dây chão to bện, vắt chéo ngực."""
    nhan('than')
    for j in range(n):
        C = duong_cheo(j, .044, tu, r * .5, 130)
        for q in range(3): a = np.linspace(0, 42, 130) + q * 2.094; ong_cong(C + np.c_[0 * a, np.cos(a) * r * .5, np.sin(a) * r * .5], r * .58, np.tile(hx(mau) * (.8 + .15 * q), (130, 1)), 'vai', 8)
def co_la(mau, hang=3, n=17, dai=.20, rong=.055, r=.20, seed=1, cao=.055, o=None, ry=.135, xoe=1.):
    """Cổ áo bằng lá xếp lớp."""
    g = RS(seed); ds = []
    for h in range(hang):
        for i in range(n + h * 3): a = i / (n + h * 3) * 6.283 + h * .2; e = V(math.cos(a), math.sin(a), 0); R_ = V(r + (td.s_ * .75 if o is None else 0) + .055 * h * xoe, ry + .030 * h * xoe, 0) * (1, 1, 0); p = (td.co_ if o is None else V(*o)) + e * R_ + V(0, .035 if o is None else 0, -.045 - .045 * h + cao * .5 - .05 * abs(e[0])); ds.append((p, e * (1, .8, 0) + V(0, 0, -.55 - .25 * abs(e[1])), e * .5 + V(0, 0, 1), dai * g.uniform(.85, 1.2), rong * g.uniform(.85, 1.1), .22, mau[g.randint(len(mau))]))
    nhan('than', lambda P: np.zeros(len(P)) + .10); la(ds); nhan('than')
def ngon_lua(p, cao, r, seed=0):
    """Lửa thật: nhiều lưỡi phát sáng, kèm đèn hắt lên người."""
    g = RS(seed); nhan('lua', lambda P: np.clip((P[:, 2] - p[2]) / cao, 0, 1) ** 1.2 * .9)
    for i in range(9): a = g.uniform(0, 6.283); o = V(*p) + V(math.cos(a), math.sin(a), 0) * r * g.uniform(.1, .6); l = cao * g.uniform(.5, 1.05); q = cong([o, o + V(0, 0, l * .35) + g.normal(size=3) * r * .18, o + V(0, 0, l * .7) + g.normal(size=3) * r * .25, V(p[0], p[1], p[2]) * .3 + o * .7 + V(0, 0, l)], 24); u = np.linspace(0, 1, 24); ong_cong(q, r * .55 * np.sin(np.clip(u * 1.02 + .16, 0, 1) * np.pi) ** .8 * (1 - .55 * u) + .001, hx('#ffb03a') * (1 - u)[:, None] + hx('#ff4a0c') * u[:, None], 'sang', 12)
    DEN_VAT.append((V(*p) + V(.02, -.10, cao * .5), 9., (1, .45, .13))); nhan('than')
def dau_gan(d_, dai, r, mau='#e0d0aa'): nga(d_[0], d_[1], dai, r, (0, 0, 0), mau)
def than(nua, son=None): co_the(son)
def duoi(nua, **k):
    if not nua: dai_lung(**k); boc()
    else: boc(chan=False)
# ---------- Lâm Ước ----------
LA = ('#2f7d46', '#3fa065', '#57b56f', '#286b3b', '#7cc265')
def dau_kieu():
    so_thu(.80, .82, 0, 'ma', .045, 4, mau_son='#3fa065', mat='#d8ff5a')
    # Sừng là nhánh cây đâm lộc
    N = [[.066, .030, .115], [.150, .050, .200], [.215, .020, .300], [.205, -.020, .410]]; sung_(N, .026, '#5b4630', '#3d2c1c', 60)
    for s in (-1, 1):
        for o, h, l in (((.150, .050, .200), (.9, -.1, .45), .13), ((.205, .025, .285), (.95, -.2, .6), .13), ((.190, .035, .250), (-.5, -.3, .9), .10), ((.214, .0, .345), (-.55, -.2, .8), .09)): dnga(V(*o) * (s, 1, 1), V(*h) * (s, 1, 1), l, .013, (0, 0, .18), '#4d3a26', loai='go'); e = V(*o) * (s, 1, 1) + V(*h) * (s, 1, 1) / np.linalg.norm(h) * l + V(0, 0, .18 * l); dla([(e, V(s * .5, -.3, .8), V(0, -1, .3), .070, .026, .1, LA[4]), (e, V(-s * .6, -.3, .6), V(0, -1, .3), .060, .023, .1, LA[1])])
    dla([(V(.0, -.085, .150), V(0, .15 * j, 1) + V(.45 * j, 0, 0), V(0, -1, .2), .12, .034, .12, LA[4]) for j in (-1, 1)])
    # Mũ trùm lá quanh đầu
    g = RS(3); ds = []
    for h in range(3):
        for i in range(11): a = -.30 + i / 10 * (math.pi + .60); e = V(math.cos(a), 0, math.sin(a)); ds.append((e * (.070 + .012 * h, 0, .075 + .012 * h) + V(0, .02 + .045 * h, .055), e * (1, 0, .9) + V(0, -.30 + .28 * h, -.12), V(0, -1, .1), .150 * g.uniform(.9, 1.15), .046, -.10, LA[(i + h) % 4]))
    dla(ds)
def kieu_thanh_moc(nua):
    """Cao gầy, trẻ, đang giương cung."""
    voc(PHE['lam_uoc'], '#b07a55', '#875636', hz=1.00, lung=.98, vai=.265, nguc=(.195, .125, .20), eo=(.128, .092), hong=(.142, .105), k=.84, kc=.86, net=.75, dau=.98, tay=1.2, nghieng=(3, 0, -30),
        KP=(-.57, -.04, 1.50), NAM=(-.86, -.26, 1.54), KT=(.58, .03, 1.60), CT=(.25, -.24, 1.545), GT=(.27, -.06, .54), BT=(.38, .06, .09), GP=(-.25, -.12, .54), BP=(-.34, -.05, .09)); than_voc()
    ao_om(td.hong[2] - .03, td.VT[2] - .015, '#2f5f38', .014, 'vai', ho=.045, ve=lambda P, c: np.where((np.abs(((P[:, 2] * 9 + np.abs(P[:, 0]) * 5) % 1) - .5) < .07)[:, None], hx('#7cc265'), c)); co_la(LA, 3, 13, .24, .056, .125, 4, 0., td.hong + V(0, 0, .06), .095, .5); that_lung('#6b4a2c', td.hong[2] + .05, .022, .030, False, 'da_thu'); ao_choang('#2b5a35', '#7cc265', dai=.62, lech=.60, rong=.62, van=lambda u, w: np.abs(((w * 6 - np.abs(u) * 2) % 1) - .5) < .05); dau_kieu(); co_la(LA, 2, 13, .16, .046, .135)
    can((.03, 0, 1), .12, .12, .022, '#5b4028'); c, d, tr = td.NAM, V(.03, 0, 1.), V(-1, 0, 0); tay = V(.135, -.300, 1.535)
    for s in (-1, 1): q = cong([c + d * s * .10, c + d * s * .30 + tr * .05, c + d * s * .54 - tr * .07, c + d * s * .68 - tr * .26, c + d * s * .77 - tr * .26], 60); u = np.linspace(0, 1, 60); nhan('vu_khi'); ong_cong(q, .027 * (1 - u) ** .5 + .006, hx('#6b4a2c') * (1 - u)[:, None] + hx('#d9c7a0') * u[:, None], 'go', 14); [day_quan(q[i], q[i + 1] - q[i], .026, .05, 4, .005, '#3fa065') for i in (14, 32)]; la([(q[40], tr * .6 + d * s, V(0, -1, 0), .11, .028, .1, LA[4]), (q[22], tr + d * s * .6, V(0, -1, 0), .10, .026, .1, LA[1])]); nhan('vu_khi'); ong_cong(np.stack([q[48], tay]), .0035, '#e8dcc0', 'vai', 6)
    ong_cong(np.linspace(tay + V(.05, 0, 0), c + V(-.09, 0, .02), 30), .0085, '#8a6a46', 'go', 8); dau_gan((c + V(-.07, 0, .02), (-1, 0, .02)), .13, .022); la([(tay + V(.03, 0, 0), V(1, 0, .45 * s), V(0, -1, 0), .12, .026, 0, LA[4]) for s in (-1, 1)])
    nhan('than'); a = td.VT + V(-.06, .17, -.04); h = V(.30, .10, 1.); h /= np.linalg.norm(h); ong_cong(np.linspace(a - h * .35, a + h * .16, 30), .062, '#5b3a24', 'da_thu', 18); day_quan(a + h * .13, h, .064, .05, 3, .008, '#d9c7a0'); g = RS(5)
    for i in range(6): e = a + h * .16 + np.r_[g.normal(size=2) * .025, 0]; k_ = h + g.normal(size=3) * .05; ong_cong(np.linspace(e - h * .1, e + k_ * .22, 10), .006, '#8a6a46', 'go', 8); la([(e + k_ * .10, k_ + V(s * .22, 0, 0), V(0, -1, 0), .13, .022, 0, LA[i % 5]) for s in (-1, 1)])
    tay_trai(); boc(chan=not nua)
def lam_truc_vi(nua):
    """Võ tướng cao lớn vai rộng eo thon, đứng thẳng chống sào, nắm tay đặt lên ngực."""
    voc(PHE['lam_uoc'], '#b07a52', '#875636', hz=.92, lung=1.0, vai=.385, nguc=(.275, .160, .22), eo=(.150, .108), hong=(.170, .125), k=1.30, kc=1.1, dau=1.02, tay=1.5, nghieng=(3, 0, -12),
        KP=(-.68, -.04, 1.36), NAM=(-.74, -.32, 1.48), KT=(.68, -.14, 1.16), CT=(.38, -.33, 1.26), GT=(.18, -.06, .50), BT=(.24, .03, .09), GP=(-.17, -.05, .50), BP=(-.22, .02, .09)); than_voc(); vay(td.hong[2] + .08, .15, (.185, .145), (.42, .34), '#1f4a2c', '#7cc265', ho=12, nep=11, van=lambda a, w: np.abs(((w * 7 - np.abs((a * 7 / np.pi) % 2 - 1) * .5) % 1) - .5) < .05); vay(td.hong[2] + .10, .62, (.20, .16), (.32, .26), '#6b4a2c', '#e6d6b0', ho=62, nep=5, loai='da_thu', rach=.1); that_lung('#3fa065', td.hong[2] + .09, .024, .040)
    mat_nguoi(son='ma', mieng=False, mat='#d8ff5a'); may_ram(); toc(('#15100e', '#221a16', '#30241c'), .10, 9000, huong=(0, .7, .6), truoc_=.62, phinh=1.02, cong_=-.2, n_chum=60)
    nhan('dau'); f = gop(.018, cau([0, .035, .205], [.050, .050, .056], '#1b1411'), cau([0, .03, .165], [.034, .034, .03], '#1b1411')); dau_dung(lambda P: (f(P)[0] + .004 * np.abs(np.sin(np.arctan2(P[:, 1] - .03, P[:, 0]) * 7 + P[:, 2] * 40)), f(P)[1]), (-.07, -.03, .12), (.07, .10, .28), .004, 'da_thu'); a = np.linspace(0, 19, 60); don(np.c_[np.cos(a) * .037, .03 + np.sin(a) * .037, .150 + a * .0012], .0075, '#3fa065', 'vai', 8); don(np.linspace([-.17, .02, .185], [.17, .04, .225], 20), np.linspace(.004, .010, 20), '#e6d6b0', 'xuong'); dla([(V(.165, .04, .225), V(.6, -.2, 1), V(0, -1, .2), .11, .030, .15, LA[4]), (V(.165, .04, .225), V(1, -.2, .15), V(0, -1, .2), .10, .028, .1, LA[1])]); bang_tran(.074, .012)
    # Hàm nạ gỗ ghép nanh heo rừng
    W = '#6b4a2c'; f = khoet(.004, cau([0, -.035, -.062], [.092, .108, .064], W), cau([0, -.025, -.055], [.080, .092, .075], W)); dau_dung(lambda P: (np.maximum.reduce([f(P)[0], P[:, 2] + .030 - .35 * np.abs(P[:, 0]), P[:, 1] - .02]) - .003 + .003 * (np.abs((P[:, 2] / .020) % 1 - .5) < .10), np.where((np.abs(P[:, 0]) < .014)[:, None], hx('#3fa065'), hx(W) * (.75 + .35 * nhieu(P * [1, 1, .3], 50, 2))[:, None])), (-.11, -.16, -.14), (.11, .04, .02), .0038, 'go')
    for s in (-1, 1): dnga((s * .050, -.112, -.070), (s * .75, -.75, .30), .135, .021, (-s * .30, -.05, .75)); dnga((s * .026, -.132, -.050), (s * .1, -.6, .8), .045, .010, (0, 0, .2))
    # Bó sào vót nhọn xoè sau lưng
    for i, a in enumerate(np.linspace(-62, 62, 7)): a = math.radians(a + 4); d = V(math.sin(a), .10, math.cos(a)); o = td.VT * [0, 1, 1] + V(.0, .24 + .01 * i, -.18); L = .92 - .10 * abs(math.sin(a)); nhan('than'); ong_cong(np.linspace(o, o + d * L, 40), .020 * (1 + .12 * (np.arange(40) % 9 == 0)), '#8d9a52' if i % 2 else '#7a8443', 'go', 12); nga(o + d * L * .99, d, .15, .020, (0, 0, 0), '#e8d9a8', loai='go'); day_quan(o + d * L * .93, d, .022, .05, 4, .0055, '#3fa065'); la([(o + d * L * .86, d + V(.7, 0, .1), V(0, -1, 0), .11, .024, .15, LA[i % 5])])
    ao_long(('#1f4a2c', '#2f7d46', '#286b3b', '#57b56f', '#17351f'), '#17351f', .12, 30000, .85); giap_lop(1, [((.05, -.01, .01), (.150, .145, .115)), ((.02, -.01, .055), (.125, .125, .095))], '#6b4a2c', 'go', .004); giap_lop(-1, [((.05, -.01, .01), (.150, .145, .115)), ((.02, -.01, .055), (.125, .125, .095))], '#6b4a2c', 'go', .004); vong_co('vuot', 11, .13); day_cheo('#2f7d46', 2)
    b, H = can((.0, .02, 1), 1.6, .64, .026, '#8d9a52'); nga(b, H[:, 2], .26, .028, (0, 0, 0), '#e8d9a8', loai='go'); day_quan(b - H[:, 2] * .03, H[:, 2], .030, .09, 6, .007, '#3fa065'); la([(b - H[:, 2] * .10, V(s, -.2, .1), V(0, -1, 0), .15, .034, .25, LA[(s + 1) % 5]) for s in (-1, 1)]); tay_trai(); boc(chan=not nua)
# ---------- Thạch Trấn ----------
DA_T = '#7c7788'
def tuong_da(o, R, w, h, day, hang, mau, seed=0):
    """Mảng tường đá xếp so le, khe hở nhỏ. o: chân giữa mảng tường."""
    g = RS(seed); z = 0.; cao = h / hang
    for i in range(hang):
        n = 2 + (i % 2); r = g.uniform(.8, 1.2, n); r = r / r.sum() * w; x = -w / 2; hh = cao * .5 - .006
        for j in range(n): c = x + r[j] / 2; x += r[j]; da_khoi(V(*o) + R @ V(c, g.uniform(-.012, .006), z + cao / 2), R @ quay(y=g.uniform(-1.5, 1.5), z=g.uniform(-4, 4)), (r[j] / 2 - .007, day * g.uniform(.85, 1.1), hh), mau[g.randint(len(mau))], seed * 50 + i * 7 + j, step=.0066, vien=(lambda P, i=i, j=j: np.abs(np.abs(P[:, 0]) + np.abs(P[:, 2]) - .034) < .009) if (i, j) in ((2, 1), (4, 0)) else None)
        z += cao
def do_thach_kien(nua):
    """Người dựng vách: ông thợ đá già to như tảng núi. Tay chống mảng tường đá, vai vác thêm một tảng, tạp dề da thợ, chân trần bám đất. Không giáp, không vuốt."""
    voc(PHE['thach_tran'], '#a08069', '#8c6d58', hz=.60, lung=.98, vai=.46, nguc=(.37, .235, .25), eo=(.33, .22), hong=(.29, .19), bung=(.060, .255, .03), k=1.85, kc=1.70, net=.45, dau=1.06, tay=2.0, nghieng=(4, -5, 8), xam=False,
        KP=(-.72, .02, .78), NAM=(-.50, -.42, .92), KT=(.80, -.05, 1.15), CT=(.785, -.16, 1.40), GT=(.36, -.10, .36), BT=(.42, .04, .09), GP=(-.33, -.08, .36), BP=(-.38, .03, .09)); than_voc()
    XAM = ('#8d8a86', '#a39e97', '#77757a', '#b0a898'); BAC = ('#d9d6cf', '#bdb9b2', '#efece4', '#9a968f')
    # Mặt ông lão: đầu hói, mày bạc rậm, râu bạc tết ba bím cột đá
    mat_nguoi(mat=None, gian=.35, mui=1.12); mat_that(mau='#5a6b78', nhin=(-.12, .05), mi=.45, xech=-14); may_ram(BAC, .062, 2.2); toc(BAC, .17, 7000, huong=(0, .4, -1.0), tren=-.35, truoc_=0, phinh=1.02); rau(BAC, .30, 13000, .0014, 1.12, 3)
    a = np.linspace(0, 6.283, 40); don(np.c_[np.cos(a) * .040, -.150 + np.sin(a) * .030, -.300 + 0 * a], .013, '#7d5fc7', 'da_tang', 10)
    bang_tran(.082, .013, '#7d5fc7')
    # Tạp dề da thợ đá, dây thừng, dùi đục và quả dọi
    ao_om(td.hong[2] - .02, td.VT[2] - .06, '#7a4e30', .024, 'da_thu', ve=lambda P, c: np.where((np.abs(np.abs(P[:, 0]) - .20) < .005)[:, None], hx('#d2b588'), c * np.where((np.abs(P[:, 0]) > .215) & (P[:, 1] < 0), .72, 1.)[:, None])); quan('#5d5560', 1.22, 1.25, .30, .012)
    vay(td.hong[2] + .02, .22, (.32, .235), (.36, .29), '#7a4e30', '#5a3722', ho=0, nep=4, sau=.010, loai='da_thu', mem=.25, day_=1.); nhan('than'); a = np.linspace(0, 6.283, 90)
    for i in range(3): ong_cong(td.hong + V(0, -.045, .045 + .030 * i) + np.c_[np.cos(a) * (.352 + .004 * i), np.sin(a) * (.300 + .008 * i), .006 * np.sin(a * 24)], .0165, '#cdb27c', 'vai', 8)
    f = THAN['f']
    for s in (-1, 1): z = np.linspace(td.VT[2] - .20, td.VT[2] + .075, 24); x = s * np.linspace(.15, .25, 24); y = np.minimum(ngoai(x, z, .012), .03); ong_cong(np.c_[x, y, z], .022, '#5a3722', 'da_thu', 10)
    for x, l, m in ((-.22, .16, '#8d8a86'), (-.165, .13, '#6b4a30')): p = V(x, td.hong[1] - .315, td.hong[2] - .03); nhan('vay', lambda P: np.zeros(len(P)) + .1); ong_cong(np.linspace(p, p - V(0, 0, l), 14), np.interp(np.linspace(0, 1, 14), [0, .55, .6, 1], [.017, .017, .026, .024]), m, 'go' if m != '#8d8a86' else 'da_tang', 12)
    p = V(.20, td.hong[1] - .320, td.hong[2] + .02); ong_cong(np.stack([p, p - V(0, 0, .20)]), .005, '#e6d9b8', 'vai', 6); da_khoi(p - V(0, 0, .235), quay(z=20), (.028, .028, .042), '#7d5fc7', 9, step=.004); nhan('than')
    # Đệm vai bện cỏ và tảng đá vác trên vai trái, rêu bám
    g = RS(3); c = td.VT + V(.065, .0, .085)
    for i in range(3): ong_cong(c + np.c_[np.cos(a) * (.150 - .02 * i), np.sin(a) * (.155 - .02 * i), 0 * a + .022 * i - .10 * np.abs(np.cos(a)) * .5], .024, '#b79a5c', 'vai', 10)
    nhan('tay'); T = td.VT + V(.09, .02, .325); da_khoi(T, quay(y=-7, z=10), (.235, .20, .175), '#98938c', 21, step=.0075); [da_khoi(T + V(*q), quay(z=z), h, m, 30 + i, step=.0065) for i, (q, z, h, m) in enumerate((((-.02, .0, .235), 24, (.15, .13, .062), '#a9a297'),))]
    n = 5200; w = g.uniform(-1, 1, (n, 2)); w = w[nhieu(np.c_[w * .2, 0 * w[:, 0]], 9, 3) > np.median(nhieu(np.c_[w * .2, 0 * w[:, 0]], 9, 3))]; long(T + np.c_[w[:, 0] * .21, w[:, 1] * .18, .168 - .02 * w[:, 0]], np.c_[w * .5, 1 + 0 * w[:, 0]], .026, .0016, ('#5f7d3a', '#7f9a48', '#48632e'), 4, .3, 60, .3); nhan('than')
    # Mảng tường: khung gỗ, dây chão, đá xếp so le
    nhan('vach'); R = quay(z=13, x=-3); o = V(-.755, -.42, .035); tuong_da(o + R @ V(0, 0, .03), R, .50, 1.20, .072, 7, XAM, 5)
    G = lambda *q: V(*o) + R @ V(*q)
    for x in (-.285, .285): ong_cong(np.linspace(G(x, 0, -.02), G(x, 0, 1.40), 40), .036 * (1 + .05 * np.sin(np.arange(40) * .8)), '#6b4a30', 'go', 14)
    for z in (.02, 1.265): ong_cong(np.linspace(G(-.36, -.012, z), G(.36, -.012, z), 30), .030, '#7a5638', 'go', 14); [day_quan(G(x, -.006, z), R @ V(.4 * s, 0, 1), .048, .06, 4, .010, '#cdb27c', 'vai') for x in (-.285, .285) for s in (-1, 1)]
    nhan('tay'); d = R @ V(0, 0, 1); td.NAM = G(.285, 0, .90); td.ban_tay(td.NAM, d, td.CP - td.NAM, -1, .024); tay_xoe(td.CT + V(-.01, -.01, .10), (-.35, .10, 1), (-1, .1, -.2), 1, None, .5)
    day_boc(td.KP, td.CP, .45, .92, .100, .078, '#cdb27c', .013, 7); day_boc(td.KT, td.CT, .50, .92, .098, .078, '#cdb27c', .013, 6)
    if not nua: [ban_chan(b, (s * .30, -1, 0), k=1.42) for b, s in ((td.BT, 1), (td.BP, -1))]
def ho_ne_sinh(nua):
    """Gã bùn gầy nhom, lưng gù, bụng ỏng, tay dài lòng thòng, ngồi xổm."""
    voc(PHE['thach_tran'], '#7d5a43', '#5d3f2e', hz=.62, lung=.88, vai=.285, nguc=(.200, .150, .17), eo=(.145, .115), hong=(.150, .115), bung=(.060, .150, .05), k=.84, kc=.84, net=.35, dau=1.16, tay=1.45, nga=.15, nghieng=(-6, 0, 20),
        KP=(-.60, -.24, .88), NAM=(-.80, -.50, 1.06), KT=(.58, -.20, .82), CT=(.60, -.46, .52), GT=(.42, -.22, .44), BT=(.30, .02, .09), GP=(-.42, -.20, .44), BP=(-.32, .04, .09)); BUN = '#6d6270'; than_voc(lambda P: (hx(BUN)[None] * np.where(np.abs(nhieu(P, 26, 12)) < .10, .35, 1)[:, None], (nhieu(P, 6, 4) + P[:, 0] * 2.5 > .35).astype(float))); vay(td.hong[2] + .05, .36, (.165, .130), (.22, .19), '#54562c', '#8b8a4a', ho=0, nep=11, rach=.5, seed=9); that_lung('#7d5fc7', td.hong[2] + .04, .018, .028); mat_nguoi(bun=BUN, mat='#ffb52e', gian=1.4); dau_ran('#3d2b22', 30, .40, .013)
    # Hàm trên cá sấu làm mũ, răng chìa xuống trán
    X = '#cfc2a0'; F = [cau([0, .04, .110], [.118, .130, .070], X), ong([0, -.06, .118], [0, -.300, .098], .074, .050, X), cau([0, -.300, .118], [.050, .040, .032], X)]
    for s in (-1, 1): F += [cau([s * .060, -.075, .172], [.034, .046, .032], X), cau([s * .026, -.312, .140], [.016, .018, .014], X), ong([s * .10, .05, .10], [s * .066, -.29, .088], .024, .020, X)]
    f0 = gop([.03, .03] + [.012, .010, .02] * 2, *F); f0 = khoet(.010, f0, hop([0, -.12, .040], [.075, .26, .045], .02, X), '#2a1a12')
    for s in (-1, 1): f0 = khoet(.006, f0, cau([s * .066, -.105, .180], [.020, .030, .016], X), TOI)
    def ve(P): d, c = f0(P); g = np.maximum(0, np.sin(P[:, 1] * 130)) * np.maximum(0, np.cos(P[:, 0] * 95)) * (P[:, 2] > .12); d = d - .0045 * g; d, c = nut(P, d, c * (1 + .3 * nhieu(P, 14, 3) - .25 * (g < .1))[:, None]); return d, np.where(((np.abs(P[:, 0]) < .014) & (P[:, 2] > .13))[:, None], hx(td.PHE), c)
    dau_dung(ve, (-.16, -.36, .03), (.16, .19, .23), .0048, 'xuong')
    for s in (-1, 1):
        for i in range(9): y = -.315 + .034 * i; l = (.052, .075, .040, .058, .034, .060, .040, .034, .030)[i]; x = .050 + .040 * (i / 8); dnga((s * x, y, .085), (s * .12, -.08, -1), l, .0105, (0, .05, 0), '#efe3c4')
        for i in range(5): dnga((s * .035, -.02 + .045 * i, .175 - .008 * i), (s * .3, .3, 1), .045, .014, (0, .2, 0), '#8a7a60')
    # Áo tơi lá cói
    nhan('than'); g = RS(6)
    for h, (r1, r2, z, l, n) in enumerate(((.23, .18, .02, .24, 8000), (.19, .15, .05, .20, 7000), (.14, .12, .08, .16, 6000))): a = g.uniform(-1.15, 4.29, n); e = np.c_[np.cos(a), np.sin(a), 0 * a]; o = e * [r1 + td.s_ * (1 - .2 * h), r2, 1] + td.VT * [0, 1, 1] + V(0, -.09, z) - np.c_[0 * a, 0 * a, .10 * np.abs(e[:, 0]) ** 3]; long(o, e * [.65, .55, 1] + V(0, 0, -.75), l, .0024, ('#6f7038', '#8b8a4a', '#54562c', '#a39c58', '#3f4122'), 3 + h, .6, 130, .4)
    vong_co('hat', 11, .16, ('#7d5fc7', '#cbb58a', '#4b4458'), .10); b, H = can((.06, .06, 1), 1.1, .66, .026, '#3d2a1e', .02); q, x = H[:, 2], H[:, 0]; h = cong([b - q * .04, b + q * .14 - x * .02, b + q * .26 + x * .09, b + q * .20 + x * .24, b + q * .04 + x * .25, b + q * -.04 + x * .17], 60); ong_cong(h, .036 * (1 - np.linspace(0, 1, 60)) ** .6 + .003, '#dccba4', 'xuong', 16); day_quan(b, q, .034, .12, 7, .009, '#7d5fc7', 'vai'); nhan('vu_khi')
    for i in range(3): nga(h[14 + i * 9], h[14 + i * 9] - (b + q * .10 + x * .12), .06, .012, (0, 0, .1), '#cbb58a')
    tua_dai(b - q * .06 + H[:, 1] * -.03, (.1, -.1, -1), .24, ('#7d5fc7', '#5a42a0', '#cbb58a')); tay_trai(); boc(chan=not nua)
# ---------- Hải Đăng ----------
def dau_trieu():
    so_thu(.55, 1.35, .01, 'ma', .19, 3, mat='#ffd257'); TOC = ('#10202f', '#1a3448', '#0c1620'); toc(TOC, .36, 9000)
    for s in (-1, 1): g = RS(9); n = 700; dlong(np.c_[s * g.uniform(.02, .055, n), -.150 + g.normal(size=n) * .006, -.055 + g.normal(size=n) * .010], np.c_[np.full(n, s * 1.), np.full(n, -.4), g.uniform(-.8, .2, n)], .10, .0013, ('#e8dcc0', '#cbb58a'), 1, .2, 30, .4)
    # Mũ thân thuyền úp, sống thuyền và hai mũi ngà
    B = '#2b6f9e'; c = V(0, .0, .105)
    def f(P):
        x, y, z = (P - c).T; t = np.clip(np.abs(x) / .33, 0, 1); w = .165 * (1 - t ** 2.2) + .012; h = .155 * (1 - .45 * t ** 2) + .02; nang_ = .075 * t ** 2.2; r = np.hypot(y / w, np.maximum(z - nang_, 0) / h); d = (r - 1) * .085; d = np.maximum(d, np.abs(x) - .33); d = np.maximum(d, nang_ - z); d = np.maximum(d, -((r - .86) * .085)) ; a = np.arctan2(np.maximum(z - nang_, 0) / h, y / w); van = np.abs(((a / .42) % 1) - .5); d = d + .006 * (van > .44); m = hx(B) * (.8 + .3 * nhieu(P * [.25, 1, 1], 60, 3) - .55 * (van > .44))[:, None]; vi = (z - nang_) < .022; return d * .8, np.where(vi[:, None], hx('#d9c7a0'), m)
    dau_dung(f, (-.35, -.19, .09), (.35, .19, .30), .0052, 'go'); u = np.linspace(-1, 1, 50); don(np.c_[u * .34, 0 * u, .105 + .180 - .070 * np.abs(u) ** 2 + .035 * np.abs(u) ** 5], .014, '#d9c7a0', 'xuong')
    for s in (-1, 1): dnga((s * .33, 0, .215), (s * 1, -.1, .25), .20, .026, (-s * .15, -.1, .75)); nhan('dau'); day_quan(D([s * .322, 0, .212]), Dh([s, 0, .3]), .045, .05, 4, .008, '#c9ae78', 'vai')
def le_hai_trieu(nua):
    """Cao to, bụng phệ, khoác áo dài da hải cẩu, giơ cao đèn vỏ sò."""
    voc(PHE['hai_dang'], '#a87458', '#7f5039', hz=.84, lung=1.08, vai=.36, nguc=(.30, .21, .22), eo=(.29, .21), hong=(.27, .185), bung=(.135, .285, .03), k=1.55, kc=1.25, net=.10, dau=1.08, tay=1.5, nghieng=(5, 0, 6),
        KP=(-.70, -.04, 1.36), NAM=(-.72, -.32, 1.66), KT=(.68, .0, 1.14), CT=(.47, -.38, 1.00), GT=(.20, -.06, .46), BT=(.24, .04, .09), GP=(-.19, -.10, .46), BP=(-.23, -.01, .09)); than_voc(); dau_trieu()
    ao_om(td.hong[2] + .02, td.VT[2] + .035, '#1d4a6e', .020, 'da_thu', ho=.17, ve=lambda P, c: np.where((np.abs(((P[:, 2] * 11) % 1) - .5) < .06)[:, None], hx('#d9c7a0') * .8, c)); vay(td.hong[2] + .10, .22, (.33, .27), (.50, .38), '#1d4a6e', '#d9c7a0', ho=33, nep=8, tam=td.hong + V(0, -.02, 0), loai='da_thu', van=lambda a, w: np.abs(((w * 5 + .10 * np.sin(a * 9)) % 1) - .5) < .05); vay(td.hong[2] + .06, .42, (.28, .20), (.335, .275), '#5f7480', ho=0, nep=12, loai='da_thu', mem=.3); that_lung('#c9ae78', td.hong[2] + .02, .026, .034); ao_long(('#8fa2ad', '#c3ccd0', '#5f7480', '#e3e6e4', '#3f515c'), '#33434d', .13, 34000, 1.05); vong_co('hat', 9, .14, ('#e8dcc0', '#7fb4d4'), .12)
    b, H = can((.03, .02, 1), 1.70, .40, .026, '#6b4a30'); q, x = H[:, 2], H[:, 0]; h = cong([b - q * .02, b + q * .12, b + q * .16 + x * .08 + V(0, -.04, 0), b + q * .10 + x * .17 + V(0, -.06, 0)], 40); ong_cong(h, np.linspace(.022, .008, 40), '#d9c7a0', 'xuong', 12); p = h[-1] - V(0, 0, .16); ong_cong(np.stack([h[-1], h[-1] - V(0, 0, .06)]), .005, '#c9ae78', 'vai', 6); nhan('vu_khi')
    v, t, cc = duc(cau([0, 0, 0], [.040, .040, .052], '#ffc04a'), [-.06] * 3, [.06] * 3, .005); luoi(v + p, t, cc, 'sang'); DEN_VAT.append((p + V(.02, -.10, 0), 7., (1, .62, .25)))
    for i in range(8): a = i / 8 * 6.283; e = V(math.cos(a), math.sin(a), 0); ong_cong(cong([p + V(0, 0, .085), p + e * .062 + V(0, 0, .045), p + e * .072 - V(0, 0, .02), p - V(0, 0, .080)], 20), .0085, '#e8dcc0' if i % 2 else '#7fb4d4', 'xuong', 8)
    f = lambda P: (lambda d: (d * .7, np.broadcast_to(hx('#e8dcc0'), P.shape) * (1 - .3 * (np.abs(np.sin(np.arctan2(P[:, 1], P[:, 0]) * 7)) < .2))[:, None]))(np.maximum(np.abs(np.linalg.norm(P * [1, 1, 1.1], axis=1) - .085) - .008, .030 - P[:, 2])); dung_o(f, V(-.1, -.1, .02), V(.1, .1, .1), .004, 'xuong', p + V(0, 0, .01))
    tay_trai(); boc(chan=not nua)
def trinh_bach_lang(nua):
    """Tay ném lao: vai và tay khổng lồ, eo nhỏ, chân mảnh, giơ lao quá đầu."""
    voc(PHE['hai_dang'], '#96664c', '#6f4431', hz=.80, lung=1.02, vai=.47, nguc=(.35, .215, .25), eo=(.190, .145), hong=(.170, .130), k=1.72, kc=.88, net=.9, dau=1.04, tay=1.75, nga=.05, nghieng=(5, 0, -20),
        KP=(-.86, .06, 1.50), NAM=(-.52, -.12, 1.92), KT=(.82, -.10, 1.18), CT=(.62, -.42, 1.24), GT=(.36, -.02, .46), BT=(.52, .14, .09), GP=(-.30, -.20, .48), BP=(-.44, -.14, .09)); than_voc(); vay(td.hong[2] + .06, .50, (.185, .145), (.29, .24), '#2a4256', '#86a6bb', ho=0, nep=8, rach=.35, loai='da_thu', seed=7); that_lung('#c9ae78', td.hong[2] + .06, .020, .034); mat_nguoi(son='ma', mat='#8fe6ff', gian=1.3); TOC = ('#b9c4d2', '#93a3b8', '#6d8099', '#dbe3ea'); toc(TOC, .36, 10000, huong=(0, .5, -.6), xoan=.6, chum=.8, n_chum=60, phinh=1.02); may_ram(TOC, .040, 1.4); rau(TOC, .13, 5000, .0013, .95, 4)
    # Đầu cá mập trùm lên trán, răng tam giác, vây lưng
    C = '#4a6f8c'; F = [cau([0, .045, .095], [.122, .150, .092], C), cau([0, -.115, .125], [.088, .130, .050], C)]; f0 = gop(.04, *F); f0 = khoet(.010, f0, cau([0, -.05, .030], [.100, .185, .070], C), '#c78a86')
    for s in (-1, 1): f0 = khoet(.004, f0, cau([s * .090, -.110, .140], [.012, .014, .012], C), TOI)
    def ve(P): d, c = f0(P); x, y, z = P.T; mang = (np.abs(x) > .08) & (y > .02) & (np.abs(((y + z * .3) / .026) % 1 - .5) < .10) & (y < .13) & (z > .05); bung = np.clip((.105 - z + .008 * nhieu(P, 30, 2)) * 60, 0, 1)[:, None] * (y < -.02)[:, None]; hong_ = (c[:, 0] > .35)[:, None]; m = np.where(hong_, c, hx(C) * (1 + .15 * nhieu(P, 12, 2))[:, None] * (1 - bung) + hx('#cfd9dc') * bung); return d + .004 * mang - .0012 * nhieu(P, 70, 1), np.where(mang[:, None], hx('#1c2d3a'), m)
    dau_dung(ve, (-.15, -.27, .02), (.15, .22, .21), .0045, 'da_thu')
    for h, (l, z) in enumerate(((.036, .078), (.026, .088))):
        for i in range(15): a = -1.32 + i * .1886; o = V(math.sin(a) * (.094 - .012 * h), -.075 - math.cos(a) * (.150 - .02 * h), z); dnga(o, (0, .10, -1), l * (1 - .3 * abs(a) / 1.3), .0105, (0, 0, 0), '#f4eeda', 10)
    f = lambda P: (np.maximum.reduce([np.abs(P[:, 0]) - .016 * np.clip((.36 - P[:, 2]) / .2, .15, 1), np.hypot(P[:, 1] - .20, P[:, 2] - .15) - .205, .115 - np.hypot(P[:, 1] - .235, P[:, 2] - .285), -(P[:, 2] - .14)]) * .8 - .003, hx(C) * (.8 + .9 * np.clip(P[:, 2] - .2, 0, 1) * 3)[:, None]); dau_dung(f, (-.03, -.03, .13), (.03, .26, .37), .0045, 'da_thu')
    ao_long(('#3b5a72', '#5b7f9a', '#2a4256', '#86a6bb', '#1c2d3a'), '#1c2d3a', .11, 30000, .9); giap_lop(1, [((.06, 0, .0), (.150, .150, .115)), ((.03, 0, .055), (.125, .130, .095))], '#4a6f8c', 'da_thu', .003)
    for i in range(5): nhan('than'); a = -.9 + .45 * i; nga(td.VT + V(.105 + .02 * math.cos(a), math.sin(a) * .13, .125), (.55, math.sin(a) * .6, .9), .10, .026, (0, 0, .1), '#f4eeda')
    day_thung(4); vong_co('vuot', 11, .13, ('#f4eeda', '#cfd9dc'), .075)
    b, H = can((-.90, -.32, -.16), 1.0, .26, .024, '#5b3d28'); q, x, y = H[:, 2], H[:, 0], H[:, 1]; nga(b - q * .02, q, .34, .036, (0, 0, 0), '#efe3c4')
    for i in range(3):
        for s in (-1, 1): nga(b + q * (.03 + .085 * i), x * s * .75 - q * .75, .11 - .018 * i, .017, tuple(-q * .25), '#efe3c4')
    day_quan(b - q * .03, q, .032, .12, 7, .010, '#2b8fd0', 'vai'); nhan('vu_khi'); a = np.linspace(0, 6.283 * 4, 160); o = td.NAM - q * .20 + y * .0; ong_cong(o + x * (np.cos(a) * .095 * (1 + .22 * np.sin(a * .27)))[:, None] + V(0, -1, 0) * (.05 + .012 * np.sin(a * .25))[:, None] - V(0, 0, 1) * ((1 - np.sin(a)) * .16 + .01 * a / 6)[:, None], .011, '#c9ae78', 'vai', 8); tay_trai(); boc(chan=not nua)
# ---------- Kỵ Nguyên ----------
def dau_van():
    """Mặt trần, hai vệt đỏ trên má, băng trán có hình xoáy, tóc dài bay ngang."""
    mat_nu(lambda P: (P[:, 1] < -.03) & (np.abs(((P[:, 2] + .30 * np.abs(P[:, 0]) + .012) / .026) % 1 - .5) < .24) & (np.abs(P[:, 0]) > .034) & (P[:, 2] < -.008) & (P[:, 2] > -.046), '#d8283f', '#7a4a1c', '#b04a44', (-.12, .0), 1.); T = ('#1a0c0c', '#34150f', '#5a1f18', '#7c2a20')
    toc(T, .26, 9000, .0014, (1.1, .5, -.05), tren=-.1, truoc_=.52, phinh=1.02, cong_=.12, n_chum=70); g = RS(5); n = 9000
    for i, (dz, l) in enumerate(((.02, .80), (.0, .70), (-.03, .56))): o = V(.02, .115, .115) + g.normal(size=(n // 3, 3)) * [.016, .012, .016]; dlong(o, np.tile(V(1.0, .16, .10 + dz * 5), (n // 3, 1)) + g.normal(size=(n // 3, 3)) * .08, l, .0017, T, 11 + i, .82, 34, .26, 12, .25)
    a = np.linspace(0, 6.283 * 2, 50); don(np.c_[.03 + np.cos(a) * .024, .115 + np.sin(a) * .006 + .012 * a / 12, .115 + np.sin(a) * .026], .008, '#f3e2c8', 'vai', 8); bang_tran(.068, .0105, '#d8283f'); bang_tran(.055, .0050, '#f3e2c8'); a = np.linspace(0, 6.283 * 1.9, 60); don(np.c_[np.cos(a) * .0026 * a, -.124 - .001 * a * 0, .070 + np.sin(a) * .0026 * a], .0046, '#f3e2c8', 'xuong', 8)
    for s in (-1, 1): don(np.c_[s * .100 + 0 * a, np.cos(a / 1.9) * .020 + .0, -.050 + np.sin(a / 1.9) * .024], .0032, '#f3e2c8', 'xuong', 8)
def ma_phi_van(nua):
    """Ngọn gió: cô gái chạy hết tốc lực, một chân rời đất, mọi thứ trên người đều bay ngang. Áo gọn, quần cưỡi ngựa, chân trần, không giáp, không lông thú."""
    voc(PHE['ky_nguyen'], '#c98d63', '#bd8058', hz=.92, lung=.90, vai=.232, nguc=(.165, .118, .17), eo=(.106, .084), hong=(.152, .118), nu=True, k=.70, kc=.98, net=.35, dau=.98, tay=1.02, lech=(.15, .02), nga=.05, xeo=-.03, nghieng=(-2, -6, -17), xam=False,
        KP=(-.44, -.16, 1.16), NAM=(-.52, -.40, 1.34), KT=(.42, .14, 1.20), CT=(.64, .02, 1.02), GT=(.46, .04, .58), BT=(.76, .20, .30), GP=(-.16, -.30, .82), BP=(-.24, -.16, .42)); than_voc(); dau_van(); DO, KEM = '#b3122f', '#f3e2c8'
    ao_om(td.hong[2] + .17, td.VT[2] - .02, DO, .019, 'vai', ve=lambda P, c: np.where(((P[:, 2] > td.VT[2] - .040) | (P[:, 2] < td.hong[2] + .187))[:, None], hx(KEM), c)); quan('#4a1a2c', 1.26, 1.22, .50, .0035, day=62); that_lung(DO, td.hong[2] + .085, .016, .040, False)
    nhan('than'); a = np.linspace(0, 6.283, 60); H = _huong(td.KP - td.VP); ong_cong(td.VP + (td.KP - td.VP) * .34 + (np.cos(a)[:, None] * H[:, 0] + np.sin(a)[:, None] * H[:, 1]) * .068, .0115, '#efe3c8', 'xuong', 12)
    # Lụa và cờ đuôi én bay về sau
    for i, (p, h, l, r, m) in enumerate((((.04, .10, 1.44), (1, .10, .50), .80, .070, DO), ((.02, .12, 1.40), (1, .16, .24), .84, .052, KEM), ((.20, .08, 1.02), (1, .10, .10), .68, .050, DO), ((.19, .06, .99), (1, .05, -.20), .56, .040, '#e8872e'))): dai_lua(p, h, l, r, m, i * 1.7, .055)
    # Lông chim ở cổ tay, cổ chân
    LC = ('#f3e2c8', '#e8872e', '#d8283f')
    for b, q, l in ((td.BT, .045, .15), (td.BP, .045, .15), (td.CT, .034, .10), (td.CP, .032, .10)): nhan('chan' if l > .12 else 'tay'); la([(b + V(math.cos(t) * q, math.sin(t) * q, .045), V(1.1, .15 + .3 * math.sin(t), .25 * math.cos(t * 2)), V(0, -1, .2), l * (1 - .2 * (j % 2)), .017, -.12, LC[j % 3]) for j, t in enumerate(np.linspace(0, 5.6, 8))])
    day_boc(td.GT, td.BT, .55, .97, .054, .044, KEM, .0085, 7, nd='chan', cheo=True); day_boc(td.GP, td.BP, .55, .97, .054, .044, KEM, .0085, 7, nd='chan', cheo=True); day_boc(td.KT, td.CT, .30, .92, .046, .034, DO, .0075, 9); day_boc(td.KP, td.CP, .30, .92, .046, .034, DO, .0075, 9)
    if not nua: ban_chan(td.BT, (.18, -.45, -.88), (-.4, -.8, .3), .98); ban_chan(td.BP, (-.72, -.62, -.30), (-.3, -.1, 1), .98)
    # Giáo nhẹ cầm ngang như xé gió
    b, H = can((-.96, -.10, .16), .95, .30, .0125, '#d9b27a'); q = H[:, 2]; nga(b - q * .01, q, .17, .024, (0, 0, 0), '#f3ead2'); day_quan(b, q, .018, .07, 6, .006, DO, 'vai'); dai_lua(b - q * .03, (1, .05, .32), .42, .026, DO, 2, .04)
    # Vệt gió xoáy quanh chân
    g = RS(14)
    for i in range(9): r, z = g.uniform(.30, .60), g.uniform(.08, .80); t = np.linspace(0, g.uniform(1.4, 2.6), 60) + g.uniform(2.4, 4.2); u = np.linspace(0, 1, 60); nhan('vay', lambda P: np.zeros(len(P)) + .9); ong_cong(V(.25, .02, z) + np.c_[np.cos(t) * r * (1 + .5 * u), np.sin(t) * r * .6, .14 * u + .02 * np.sin(t * 3)], .0052 * np.sin(np.pi * u) ** .7 + .0003, (KEM, '#ffffff', '#f0a08a')[i % 3], 'vai', 6)
    tay_xoe(td.CT + (td.CT - td.KT) * .12, td.CT - td.KT + V(.05, .02, .06), (0, 1, .3), 1, None, .3)
def quach_mai(nua):
    """Nữ lực sĩ khổng lồ đứng tấn, hai tay hai càng cua."""
    M, M2 = '#9c2438', '#d98a68'; voc(PHE['ky_nguyen'], '#9c6244', '#74412c', hz=.74, lung=1.12, vai=.42, nguc=(.31, .215, .24), eo=(.25, .19), hong=(.31, .215), bung=(.050, .235, .02), nu=True, k=1.62, kc=1.75, net=.35, dau=1.06, tay=1.6, nghieng=(6, 0, 0),
        KP=(-.80, -.04, 1.22), NAM=(-.76, -.36, 1.46), KT=(.80, -.04, 1.22), CT=(.70, -.34, 1.40), GT=(.50, -.14, .44), BT=(.56, .02, .09), GP=(-.50, -.14, .44), BP=(-.56, .02, .09)); than_voc(); ao_om(td.hong[2] + .30, td.VT[2] - .02, '#7c1a2e', .018, 'da_thu', ve=lambda P, c: np.where((np.abs(((P[:, 2] * 10 + np.abs(P[:, 0]) * 4) % 1) - .5) < .07)[:, None], hx('#f0a08a'), c)); vay(td.hong[2] + .06, .44, (.31, .225), (.44, .36), '#7c1a2e', '#f0a08a', ho=0, nep=10, rach=.2, seed=4); that_lung('#d98a68', td.hong[2] + .06, .030, .046); ao_choang('#4b2030', '#f0a08a', lech=.2)
    # Mặt nạ mai cua: khe mắt xếch, gai hàm
    f0 = gop(.02, cau([0, -.030, .004], [.118, .104, .108], M), cau([0, -.075, -.070], [.070, .050, .046], M), ong([.012, -.140, .040], [.092, -.095, .078], .017, .013, M), ong([-.012, -.140, .040], [-.092, -.095, .078], .017, .013, M)); f0 = khoet(.010, f0, cau([0, .02, -.01], [.090, .100, .125], M), '#2a1014')
    for s in (-1, 1): f0 = khoet(.005, f0, cau([s * .046, -.125, .018], [.034, .050, .0135], M, quay(y=-s * 26)), TOI); f0 = khoet(.004, f0, ong([s * .018, -.15, -.055], [s * .052, -.13, -.105], .0045, .0035, M), TOI)
    def ve(P): d, c = f0(P); t = c.max(1, keepdims=True) < .03; x, y, z = P.T; g = np.maximum(0, nhieu(P, 42, 3)) ** 2; w = np.clip((-z - .035 + .25 * np.abs(x)) * 22, 0, 1)[:, None]; return d - .0045 * g, np.where(t, c, (hx(M) * (1 - w) + hx(M2) * w) * (1 + .5 * g + .15 * nhieu(P, 15, 5))[:, None])
    dau_dung(ve, (-.14, -.18, -.15), (.14, .06, .14), .0042, 'xuong'); [dnga((s * (.030 + .026 * i), -.146 + .017 * i, .050 + .013 * i), (s * .25, -.8, .55), .034, .0085, (0, 0, .2), '#f4d9b8', 10) for s in (-1, 1) for i in range(3)]; mat_chay(.046, -.112, .019, '#ffb52e', 1.05, 24)
    for s in (-1, 1):
        for i in range(4): q = cong([[s * (.098 - .010 * i), -.045 - .012 * i, -.010 - .026 * i], [s * (.150 - .018 * i), -.110 - .010 * i, -.040 - .030 * i], [s * (.120 - .020 * i), -.175 - .004 * i, -.075 - .030 * i], [s * (.046 - .010 * i), -.190 + .004 * i, -.092 - .026 * i]], 30); don(q, .0150 * (1 - np.linspace(0, 1, 30)) ** .55 + .0018, hx(M) * (1 - np.linspace(0, 1, 30))[:, None] ** .8 + hx('#f4d9b8') * np.linspace(0, 1, 30)[:, None] ** 1.3, 'xuong', 12)
    toc(('#1d1013', '#33181d', '#4b2030'), .44, 9000)
    mu_chom(M, 'xuong', (.158, .165, .108), (0, .015, .080), .072, .014, lambda P, d, c: (d - .010 * np.exp(-((np.hypot(P[:, 0] % .056 - .028, P[:, 1] % .056 - .028)) / .011) ** 2) * (P[:, 2] > .10), np.where((P[:, 2] < .092)[:, None], hx(M2), c)), .003, .005)
    for i in range(13): a = -2.0 + i * .333; dnga((math.sin(a) * .155, .015 - math.cos(a) * .162, .082), (math.sin(a), -math.cos(a), .12), .050, .016, (0, 0, .3), '#f4d9b8', 12)
    def cang(o, h, n_, k_, nd):  # một chiếc càng cua: đốt, gọng to, gọng nhỏ, răng
        h = V(*h) / np.linalg.norm(h); n_ = V(*n_); n_ = n_ - h * (h @ n_); n_ /= np.linalg.norm(n_); y_ = np.cross(h, n_); R_ = np.stack([n_, y_, h], 1); dep = V(1, .62, 1)
        def gong(q, r): q = cong(q, 9); u = np.linspace(0, 1, 9); w = r * (1 - u) ** .7 + .004; g = [ong(q[i] / dep, q[i + 1] / dep, w[i], w[i + 1], M) for i in range(8)]; t = gop(.012, *g); return lambda P: t(P / dep)
        f1 = gop(.022, cau([.004, 0, .050], [.062, .042, .070], M), gong([[.030, 0, .085], [.070, 0, .140], [.058, 0, .205], [.006, 0, .250]], .038)); f2 = gong([[-.030, 0, .085], [-.066, 0, .125], [-.060, 0, .180], [-.022, 0, .222]], .026); f = gop(.006, f1, f2)
        nhan(nd); dung_o(lambda P: (lambda d, c: (d - .003 * np.maximum(0, nhieu(P, 40, 3)), c * (1 + .2 * nhieu(P, 20, 3))[:, None] * (1 - np.clip((P[:, 2] - .17) * 9, 0, .8))[:, None] + hx('#2a1014') * np.clip((P[:, 2] - .17) * 9, 0, .8)[:, None]))(*f(P)), V(-.11, -.06, -.04), V(.13, .06, .28), .0050, 'xuong', V(*o), R_, k_)
        for i in range(3): P_ = [((.036, .040, .030)[i], 0, .135 + .030 * i), ((-.044, -.044, -.038)[i], 0, .125 + .028 * i)]; [nga(V(*o) + R_ @ V(*p) * k_, R_ @ V(s, 0, 0), .022 * k_, .009 * k_, (0, 0, 0), '#f4d9b8', 8) for p, s in zip(P_, (-1, 1))]
    for s in (-1, 1): don(cong([[s * .11, .02, .150], [s * .165, .01, .185], [s * .185, -.01, .225]], 16), .024, M, 'xuong'); cang(D([s * .185, -.01, .215]), Dh([s * .30, -.15, 1]), Dh([s, 0, 0]), 1.05 * td.qd * .8, 'dau')
    ao_long(('#4b2030', '#6b2d40', '#2a1014', '#93344a'), '#2a1014', .11, 26000, .85)
    for s in (-1, 1):
        giap_lop(s, [((.095, -.005, -.045), (.135, .150, .105)), ((.060, -.005, .005), (.150, .160, .115)), ((.020, -.005, .060), (.135, .145, .100))], M, 'xuong', .004)
        for i in range(4): a = -1. + .66 * i; nga((td.VT if s > 0 else td.VP) + V(s * .13, math.sin(a) * .15, .10), (s * .75, math.sin(a) * .6, .7), .085, .022, (0, 0, .2), '#f4d9b8')
    vong_co('vuot', 13, .14, dai=.095); nhan('than')
    b, H = can((-.10, .0, 1), .20, .26, .028, '#4a2a20'); day_quan(b, H[:, 2], .034, .14, 8, .010, '#dd4668', 'vai'); cang(b - H[:, 2] * .02, H[:, 2], -H[:, 0], 1.75, 'vu_khi'); tua_dai(b - H[:, 2] * .08 - V(0, .03, 0), (.2, -.1, -1), .22, ('#dd4668', '#7c1a2e', '#f0a08a')); tay_trai(); nhan('tay'); e = td.CT - td.KT; e /= np.linalg.norm(e); o = td.CT + e * .17; ong_cong(np.linspace(o - V(0, 0, .08), o + V(.02, 0, .20), 20), .030, '#4a2a20', 'go', 14); cang(o + V(.02, 0, .18), (.12, 0, 1), (1, 0, 0), 1.75, 'vu_khi_t'); boc(chan=not nua)
# ---------- Sa Lữ ----------
VANG = '#e0a01f'
def dau_lan():
    mat_nguoi(mieng=False, mat='#58f0e0')
    toc(('#1d1310', '#33221a', '#4a2f1e'), .40, 6000, huong=(0, .2, -.9))
    # Diềm xoè như thằn lằn cát: màng da căng trên gai xương
    m_, nv = 91, 16; A, W = np.meshgrid(np.linspace(-.50, math.pi + .50, m_), np.linspace(0, 1, nv)); a, w = A.ravel(), W.ravel(); g_ = np.abs(np.sin((a + .50) / (math.pi + 1.) * math.pi * 10)); R_ = .10 + w * (.235 - .040 * g_); P = np.c_[np.cos(a) * R_, .065 - .075 * w + .030 * g_ * w, .045 + np.sin(a) * R_]; nhan('dau', lambda P: np.zeros(len(P)) + .08); c = hx('#e0a01f') * (.55 + .6 * w)[:, None]; c = np.where(((np.abs(w - .62) < .07) | (w > .93))[:, None], hx('#c2481f'), c); c = np.where((np.abs(w - .40) < .035)[:, None], hx('#2fb8b0') * .8, c); tam(D(P), m_, nv, c, 'da_thu'); nhan('dau')
    for i in range(11): a = -.50 + i * (math.pi + 1.) / 10; e = V(math.cos(a), 0, math.sin(a)); dnga(V(0, .060, .045) + e * .10, e + V(0, -.32, 0), .285, .0105, (0, -.05, 0), '#efe0bd')
    mu_chom(VANG, 'vai', (.116, .138, .128), z0=-.03, day=.012, go=.003, truoc_z=.066); bang_tran(.080, .010, '#c2481f')
    # Kính xương khe hẹp che mắt, ánh mắt cháy qua khe
    f0 = khoet(.004, hop([0, -.105, .020], [.094, .032, .032], .016, '#efe6cf', None), cau([0, -.02, .02], [.088, .108, .09], '#efe6cf'), '#2a1a12')
    for s in (-1, 1): f0 = khoet(.003, f0, hop([s * .045, -.12, .020], [.030, .05, .0065], .004, '#efe6cf', quay(y=s * 8)), TOI)
    dau_dung(lambda P: (lambda d, c: (d, np.where(((np.abs(P[:, 2] - .020) > .0215) & (np.abs((np.abs(P[:, 0]) / .012) % 1 - .5) < .22) & (c.max(1) > .3))[:, None], hx('#c2481f'), c)))(*f0(P)), (-.11, -.15, -.02), (.11, -.02, .06), .0034, 'xuong')
    for s in (-1, 1): nhan('dau'); v, t, c = duc(hop([0, 0, 0], [.026, .004, .0050], .003, '#58f0e0', quay(y=s * 8)), [-.04] * 3, [.04] * 3, .0018); luoi(v * td.qd @ td.Rd.T + D([s * .045, -.116, .020]), t, c, 'sang')
def sa_nhuoc_lan(nua):
    """Nữ, dáng đồng hồ cát, váy quấn dài, chống hông, vung bầu lửa trên đầu."""
    voc(VANG, '#8a5638', '#6b4028', hz=.93, lung=.90, vai=.248, nguc=(.182, .132, .18), eo=(.112, .090), hong=(.205, .145), nu=True, k=.80, kc=1.16, net=.25, dau=1.0, tay=1.15, lech=(.045, 0), xeo=-.015, nghieng=(4, 6, 10),
        KP=(-.55, -.04, 1.45), NAM=(-.76, -.26, 1.67), KT=(.56, .05, 1.20), CT=(.33, -.09, 1.03), GT=(.14, -.03, .52), BT=(.15, -.03, .09), GP=(-.08, -.01, .52), BP=(-.11, .03, .09)); than_voc(); dau_lan()
    ao_om(1.17, td.VT[2] - .045, '#a8541c', .014, 'vai', ve=lambda P, c: np.where((np.abs(((P[:, 2] * 12 - np.abs(P[:, 0]) * 7) % 1) - .5) < .08)[:, None], hx('#f3cf7a'), c)); vay(td.hong[2] + .075, .10, (.205, .165), (.335, .285), '#8a3a1a', '#f3cf7a', ho=0, nep=9, tam=td.hong + V(-.03, 0, 0), bay=(-.02, .06), van=lambda a, w: (np.abs(((w * 6 + np.abs((a * 5 / np.pi) % 2 - 1) * .35) % 1) - .5) < .06) & (w > .25)); vay(td.hong[2] + .085, .62, (.215, .165), (.42, .35), '#e0a01f', '#c2481f', ho=34, nep=7, tam=td.hong + V(.02, 0, 0), rach=.25, seed=6); that_lung('#c2481f', td.hong[2] + .085, .018, .036)
    khan(VANG, 3, .044, them=.0); vong_co('vuot', 7, .10, ('#efe0bd', '#c2481f'), .045, td.VT[2] + .01); nhan('than')
    for j in range(3): a = np.linspace(0, 6.283, 40); d = td.CT - td.KT; d /= np.linalg.norm(d); H = _huong(d); ong_cong(td.KT + d * (.10 + .05 * j) + (np.cos(a)[:, None] * H[:, 0] + np.sin(a)[:, None] * H[:, 1]) * (.046 - .002 * j), .008, ('#efe0bd', '#c2481f', '#2fb8b0')[j], 'xuong', 8)
    c = td.NAM; nhan('tay'); td.ban_tay(c, V(.05, -.1, 1), td.CP - c, -1, .012); nhan('vu_khi'); p = c + V(-.02, -.05, .34); [ong_cong(cong([c - V(0, 0, .05), c + V(0, -.01, .08), p + V(s * .075, 0, -.05), p + V(s * .088, 0, .02)], 30), .0075, '#8a6238', 'da_thu', 8) for s in (-1, 1)]; ong_cong(cong([c + V(0, 0, .0), c + V(.01, -.02, -.12), c + V(-.03, -.02, -.26), c + V(.0, -.02, -.36)], 30), .0075, '#8a6238', 'da_thu', 8)
    f0 = khoet(.008, cau([0, 0, 0], [.098, .098, .088], '#8a3d22'), cau([0, 0, .070], [.060, .060, .055], '#ff8a24'), '#2a1008'); dung_o(lambda P: (f0(P)[0] - .002 * nhieu(P, 40, 3), np.where((np.abs(np.abs((np.arctan2(P[:, 1], P[:, 0]) * 1.9) % 1 - .5) - .25 + P[:, 2] * 2.4) < .05)[:, None], hx('#e0a01f'), f0(P)[1])), V(-.11, -.11, -.10), V(.11, .11, .10), .0048, 'da_tang', p); ngon_lua(p + V(0, 0, .030), .30, .070, 2)
    tay_trai(); boc(chan=not nua)
def cat_tham(nua):
    """Thợ đào lùn chắc nịch, khom gối, áo choàng tơi dài, vác xẻng sừng trên vai."""
    voc(VANG, '#8f5a3b', '#683d27', hz=.52, lung=.86, vai=.35, nguc=(.27, .19, .20), eo=(.24, .17), hong=(.23, .165), k=1.35, kc=1.4, net=.35, dau=1.14, tay=1.7, nga=.08, nghieng=(6, 0, 6),
        KP=(-.62, -.26, .84), NAM=(-.42, -.50, .98), KT=(.64, -.20, .80), CT=(.50, -.46, .62), GT=(.36, -.20, .34), BT=(.36, .02, .09), GP=(-.36, -.20, .34), BP=(-.36, .02, .09)); than_voc(); vay(td.VT[2] + .11, .34, (.17, .15), (.50, .36), '#7a4a1c', '#f3cf7a', ho=14, nep=8, rach=.18, tam=td.nguc + V(0, .03, 0), mem=.55, van=lambda a, w: (np.abs(((w * 6 + np.abs((a * 6 / np.pi) % 2 - 1) * .4) % 1) - .5) < .07) & (w > .3)); that_lung(VANG, td.hong[2] + .06, .020, .036, False)
    mat_nguoi(mieng=False, gian=1.4, mat='#ffb52e'); may_ram(); toc(('#1d1310', '#33221a'), .34, 7000)
    mu_chom('#6b4026', 'da_thu', (.116, .136, .122), z0=-.045, day=.014, go=.003, truoc_z=.056, ve=lambda P, d, c: (d, np.where((np.abs(np.abs(P[:, 0]) - .066) < .006)[:, None], hx('#2a170e'), c)))
    for i in range(6): a = .10 + i * .36; o = V(0, .015 - math.cos(a) * .138, .055 + math.sin(a) * .126); dnga(o, (0, -math.cos(a) - .2, math.sin(a) + .5), .062 - .004 * i, .017, (0, .35, .0), '#d9c7a0', 12)
    for s in (-1, 1):
        for i in range(7): a = .15 + i * .27; o = V(s * .066, .015 - math.cos(a) * .118, .055 + math.sin(a) * .106); don(np.linspace(o + [-.014, -.004, .006], o + [.014, -.004, -.006], 6), .0036, '#c9ae78', 'vai', 8)
    don([[-.118, -.03, .066], [-.09, -.105, .060], [0, -.140, .064], [.09, -.105, .060], [.118, -.03, .066]], .0095, '#d9c7a0', 'xuong')
    def xeng(o, R_, k_, nd, s=1, mau='#bfa980'):  # bản sừng dẹt như xẻng, mép nhiều ngạnh
        T = [(.02 + .062 * i, .235 + .035 * math.sin(i * 1.1)) for i in range(5)]
        def f(P):
            x, y, z = P.T; x = x * s; y = y + .9 * (x - .10) ** 2 + .5 * (z - .12) ** 2 * 0; d = gop(.03, lambda Q: (np.hypot((Q[:, 0] - .125) / 1.25, (Q[:, 2] - .125)) - .105, _z(Q)), lambda Q: (np.linalg.norm(Q[:, [0, 2]] - np.clip(Q[:, [0, 2]] @ V(.70, .714), 0, .15)[:, None] * V(.70, .714), axis=1) - .024, _z(Q)))(np.c_[x, y, z])[0]
            for i, (a_, l) in enumerate(((95, .150), (70, .165), (46, .165), (22, .155), (-4, .140))): e = V(math.cos(math.radians(a_)), math.sin(math.radians(a_))); q_ = np.c_[x - .125, z - .125]; t = np.clip(q_ @ e, 0, l + .03); r = np.linalg.norm(q_ - t[:, None] * e, axis=1) - .024 * (1 - t / (l + .045)) ; h = np.clip(.5 + .5 * (d - r) / .018, 0, 1); d = d * (1 - h) + r * h - .018 * h * (1 - h)
            day = .013 + .010 * np.clip(1 - np.hypot(x, z) / .12, 0, 1); return np.maximum(d, np.abs(y) - day) * .8 - .004, hx(mau) * (1 + .18 * nhieu(P, 12, 3) - .35 * (np.abs(nhieu(P * [1, .2, 1], 22, 5)) < .08))[:, None]
        nhan(nd); dung_o(f, V(-.02 if s > 0 else -.36, -.12, -.06), V(.36 if s > 0 else .02, .07, .33), .0052, 'xuong', V(*o), R_, k_)
    _z = lambda Q: np.zeros((len(Q), 3))
    for s in (-1, 1): don(cong([[s * .085, .02, .115], [s * .125, .02, .145], [s * .160, .005, .160]], 16), .026, '#8a7354', 'xuong'); xeng(D([s * .150, .005, .150]), td.Rd @ quay(z=s * 12), td.qd * .92, 'dau', s)
    khan(VANG, 4, .052, them=.0); ao_long(('#6b4a24', '#8f6a34', '#4a3018', '#b88d4a', '#2f1f12'), '#2f1f12', .09, 20000, .75)
    vong_co('vuot', 11, .15, z0=td.VT[2] - .02)
    b, H = can((-.54, .42, .72), .36, .74, .027); q, x = H[:, 2], H[:, 0]; R_ = np.stack([x, H[:, 1], q], 1) @ quay(y=-45); xeng(b - q * .04, R_, 1.30, 'vu_khi', 1, '#cdbb92'); day_quan(b + q * .02, q, .036, .14, 8, .010, VANG, 'vai'); tua_dai(b - q * .08 - V(0, .03, 0), (.2, -.1, -1), .22, (VANG, '#b87a12', '#efe0bd')); tay_trai(); boc(chan=not nua)
# ---------- Không thuộc phe nào ----------
def vong_trieu(nua):
    """Pháp sư biển cao lêu nghêu, áo dài phủ kín chân như lơ lửng, dang hai tay gọi nước."""
    N = PHE[None]; voc(N, '#5f8c92', '#3f666e', hz=1.06, lung=1.0, vai=.265, nguc=(.185, .125, .19), eo=(.122, .090), hong=(.142, .108), k=.80, kc=.8, net=.5, dau=.92, tay=1.15, nghieng=(6, 0, 4),
        KP=(-.56, -.02, 1.46), NAM=(-.86, -.18, 1.60), KT=(.56, -.02, 1.48), CT=(.74, -.24, 1.56), GT=(.09, -.05, .62), BT=(.06, .05, .28), GP=(-.09, -.03, .62), BP=(-.07, .07, .28)); than_voc(lambda P: (np.broadcast_to(hx('#8ff5ea'), P.shape), .75 * ((np.abs(nhieu(P, 11, 9)) < .035) & (P[:, 1] < .0) & (P[:, 2] > 1.0)).astype(float))); ao_om(td.hong[2] - .02, td.VT[2] - .03, '#12525a', .014, 'vai', ho=.05, ve=lambda P, c: np.where((np.abs(((P[:, 2] * 9 + .3 * np.sin(P[:, 0] * 30)) % 1) - .5) < .06)[:, None], hx('#8ff5ea') * .8, c)); vay(td.hong[2] + .06, .06, (.150, .118), (.40, .33), '#12525a', '#8ff5ea', nep=9, rach=.28, sau=.04, van=lambda a, w: np.abs(((w * 8 + .3 * np.sin(a * 6)) % 1) - .5) < .05); vay(td.hong[2] + .08, .50, (.162, .13), (.36, .30), '#1fa39c', '#e9d9c8', ho=40, nep=6, rach=.35, seed=8); that_lung('#e9d9c8', td.hong[2] + .07, .018, .030); ao_choang('#12525a', '#e9d9c8', lech=.15, rach=.30, van=lambda u, w: np.abs(((w * 6 + .22 * np.sin(u * 8)) % 1) - .5) < .07)
    # Vỏ xoắn lớn sau đầu
    u = np.linspace(0, 1, 320); a = u * 6.283 * 2.35 + 2.7; r = .018 + .175 * u ** 1.25; t = .006 + .070 * u ** 1.2; P = np.c_[np.cos(a) * r * 1.0, .150 + .02 * (1 - u), .075 + np.sin(a) * r]; soc = np.abs(np.sin(u ** .8 * 95)); c = hx('#f0dfcc') * (.75 + .35 * soc)[:, None]; c = np.where((soc < .42)[:, None], hx('#b5654a'), c); don(P, t * (1 + .05 * soc), c, 'xuong', 26)
    for i in range(12): a = -.45 + i * (math.pi + .90) / 11; e = V(math.cos(a), 0, math.sin(a)); dnga(V(0, .15, .075) + e * .13, e, .185 + .035 * (i % 2), .021, (0, 0, .0), '#f0dfcc')
    # Mặt nạ ngọc trai, khe mắt sáng, vằn nước
    K = '#d9e8e2'; f0 = gop(.018, cau([0, -.028, -.005], [.094, .102, .128], K), ong([0, -.122, .055], [0, -.140, -.030], .010, .016, K)); f0 = khoet(.010, f0, cau([0, .02, -.01], [.082, .100, .130], K), '#10292e')
    for s in (-1, 1): f0 = khoet(.005, f0, cau([s * .043, -.125, .018], [.030, .050, .0110], K, quay(y=-s * 18)), TOI)
    def ve(P): d, c = f0(P); x, y, z = P.T; s_ = ((np.abs(np.abs(x) - .043 - .018 * np.sin((z + .02) * 55)) < .0062) & (z < .0)) | ((np.abs(x) < .008) & (z > .05)) | (np.abs(np.hypot(x, z - .088) - .020) < .0045); return d + .0025 * s_, np.where((s_ & (c.max(1) > .3) & (y < 0))[:, None], hx('#159a94'), c)
    dau_dung(ve, (-.11, -.17, -.15), (.11, .06, .14), .0038, 'xuong'); mat_chay(.043, -.112, .018, '#5ffff0', 1.1, 18)
    don([[-.10, -.03, .075], [-.075, -.105, .090], [0, -.135, .108], [.075, -.105, .090], [.10, -.03, .075]], .0085, '#e9d9c8', 'xuong')
    for i in range(7): a = -.9 + .3 * i; o = V(math.sin(a) * .098, .0 - math.cos(a) * .130, .100 + .006 * (3 - abs(i - 3))); dnga(o, (math.sin(a) * .5, -.25, 1), .11 - .020 * abs(i - 3), .012, (0, .1, 0), '#ff8f7a' if i % 2 else '#e9d9c8')
    TOC = ('#1fa39c', '#2fc4bb', '#0f6f74', '#7ff0e2'); toc(TOC, .50, 13000, .0015, (0, .5, -.8), chum=.85, n_chum=60, xoan=.35, truoc_=.05)
    for s in (-1, 1): g = RS(20 + s); n = 2600; dlong(np.c_[s * .100 + g.normal(size=n) * .008, -.055 + g.normal(size=n) * .02, .06 + g.normal(size=n) * .03], np.tile(V(s * .55, -.25, -1), (n, 1)), .36, .0015, TOC, 5, .9, 5, .55, 9, .35)
    for s in (-1, 1): giap_lop(s, [((.05, 0, .0), (.155, .150, .115)), ((.02, 0, .055), (.130, .130, .095))], '#e9d9c8', 'xuong', .008); [nga((td.VT if s > 0 else td.VP) + V(s * .11, .09 * j, .10), (s * .6, .5 * j, .9), .13, .020, (s * .1, 0, .2), '#ff8f7a') for j in (-1, 0, 1)]
    vong_co('hat', 11, .13, ('#8ff5ea', '#e9d9c8'), .10); b, H = can((.0, .0, 1), 1.7, .36, .024, '#e9d9c8', loai='xuong'); q, x = H[:, 2], H[:, 0]
    for e, l in ((0, .36), (-1, .28), (1, .28)): h = cong([b - q * .02, b + q * .06 + x * e * .10, b + q * l * .6 + x * e * .125, b + q * l + x * e * .10], 40); ong_cong(h, .025 * (1 - np.linspace(0, 1, 40)) ** .6 + .002, '#ff8f7a', 'xuong', 12); [nga(h[14 + 9 * i], q * .8 + x * (e or (-1) ** i) * .8, .055, .010, (0, 0, .1), '#ff8f7a', 10) for i in range(2)]
    day_quan(b - q * .01, q, .030, .10, 6, .009, '#1fa39c', 'vai'); nhan('vu_khi'); v, t, c = duc(cau([0, 0, 0], [.034] * 3, '#5ffff0'), [-.04] * 3, [.04] * 3, .004); luoi(v + b + q * .125 - V(0, .045, 0), t, c, 'sang'); DEN_VAT.append((b + q * .12 - V(0, .16, 0), 5., (.25, 1, .92)))
    for i in range(7): g = RS(60 + i); p = V(g.uniform(.25, .62) * (-1 if i % 3 == 0 else 1), -.25 - .1 * i / 7, g.uniform(1.42, 2.05)); r = g.uniform(.011, .020); nhan('giot'); v, t, c = duc(gop(.02, cau([0, 0, 0], [1, 1, 1], '#5ffff0'), ong([0, 0, .5], [0, 0, 2.0], .55, .05, '#5ffff0')), [-1.2] * 3, [1.2, 1.2, 2.3], .14); luoi(v * r + p, t, c, 'sang')
    tay_trai(); nhan('vu_khi_t'); o = td.CT + V(.05, -.06, .27); v, t, c = duc(cau([0, 0, 0], [.075] * 3, '#5ffff0'), [-.09] * 3, [.09] * 3, .006); luoi(v + o, t, c, 'sang'); [ong_cong(o + np.c_[np.cos(np.linspace(0, 6.283, 40)) * .125, np.sin(np.linspace(0, 6.283, 40)) * .125, .05 * g * np.sin(np.linspace(0, 6.283, 40))], .006, '#8ff5ea', 'sang', 6) for g in (-1.6, 1.6)]; boc(chan=False)
TUONG = {  # mã: (hàm, phe, tâm và bề rộng khung chân dung)
    'kieu_thanh_moc': (kieu_thanh_moc, 'lam_uoc', (-.02, 1.66, 1.18)), 'lam_truc_vi': (lam_truc_vi, 'lam_uoc', (-.02, 1.62, 1.18)), 'do_thach_kien': (do_thach_kien, 'thach_tran', (-.08, 1.60, 1.34)), 'ho_ne_sinh': (ho_ne_sinh, 'thach_tran', (-.03, 1.56, 1.18)),
    'le_hai_trieu': (le_hai_trieu, 'hai_dang', (-.03, 1.62, 1.20)), 'trinh_bach_lang': (trinh_bach_lang, 'hai_dang', (-.03, 1.63, 1.20)), 'ma_phi_van': (ma_phi_van, 'ky_nguyen', (.0, 1.66, 1.16)), 'quach_mai': (quach_mai, 'ky_nguyen', (-.06, 1.62, 1.32)),
    'sa_nhuoc_lan': (sa_nhuoc_lan, 'sa_lu', (-.06, 1.64, 1.24)), 'cat_tham': (cat_tham, 'sa_lu', (-.06, 1.63, 1.36)), 'vong_trieu': (vong_trieu, None, (-.02, 1.64, 1.20))}
