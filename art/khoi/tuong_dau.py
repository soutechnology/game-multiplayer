"""Đầu tướng: mặt người, sọ thú, mắt cháy, tóc, râu, sừng, mũ. Toạ độ đầu: mặt nhìn về -y, mắt ở (±.05, -.11, .02)."""
from tuong_than import *
X1, X2, TOI = '#d9c7a0', '#b89f74', '#120a08'
def dau_dung(f, lo, hi, step, loai): nhan('dau'); r = dung_o(f, V(*lo), V(*hi), step, loai, td.dau, td.Rd, td.qd); return r
def don(q, r, mau, loai, n=12): nhan('dau'); ong_cong(D(q), np.asarray(r) * td.qd, mau, loai, n)
def dnga(o, h, dai, r, uon=(0, 0, .1), mau='#e6d6b0', n=22, loai='xuong'):
    o, h = V(*o), V(*h); h = h / np.linalg.norm(h); don(cong([o - h * dai * .08, o + h * dai * .5 + V(*uon) * dai * .25, o + h * dai + V(*uon) * dai], n), np.linspace(1, .04, n) ** .8 * r, mau, loai)
def dla(ds): nhan('dau', None); la([(D(g), Dh(h), Dh(n), d * td.qd, r * td.qd, ru, m) for g, h, n, d, r, ru, m in ds])
def dlong(goc, huong, dai, r, mau, *a, bay=True, **kw): nhan('dau'); long(D(goc), Dh(huong), np.asarray(dai) * td.qd, r, mau, *a, **kw)
def mat_chay(x=.047, y=-.112, z=.021, mau='#ff9a2e', to_=1., xech=20):
    nhan('dau')
    for s in (-1, 1): v, t, c = duc(cau([0, 0, 0], V(.0165, .009, .0078) * to_, mau, quay(y=-s * xech)), [-.03 * to_] * 3, [.03 * to_] * 3, .0016 * to_); luoi(v * td.qd @ td.Rd.T + D([s * x, y, z]), t, c, 'sang')
def nut(P, d, c, muc=.0035): n = np.abs(nhieu(P, 20, 7)); m = (n < .028) & (nhieu(P, 8, 9) > .1); return d + muc * m, np.where(m[:, None], hx('#3a2415'), c)
def son_vach(P, kieu):
    """Vệt sơn màu phe trên sọ hoặc mặt."""
    x, y, z = P.T; a = np.abs(x)
    if kieu == 'giua': return ((a < .013 + .010 * (z > .03)) & (z > .012) & (y < 0)) | ((np.abs(a - .050 - .10 * (z - .02)) < .0085) & (y < -.02) & (np.abs(z - .02) > .024) & (z > -.055) & (z < .12))
    if kieu == 'ma': return (y < -.02) & (a > .035) & (z < .0) & (z > -.075) & (np.abs(((z + a * .45) / .024) % 1 - .5) < .22)
    if kieu == 'tran': return (y < .02) & (z > .052) & (np.abs(((z - a * .5) / .030) % 1 - .5) < .24)
    if kieu == 'ngang': return (y < 0) & (np.abs(z - .022) < .030)
    if kieu == 'nua': return (y < .03) & (x > .004 + .010 * np.sin(z * 90)) & (z < .16)
    return np.zeros(len(P), bool)
def so_thu(mui=1., rong=1., ha=0., son='giua', nanh=.10, rang=6, mau=X1, sam=X2, mau_son=None, mat='#ff9a2e', trum=1.):
    """Sọ thú làm mặt nạ. mui: mõm dài bao nhiêu, rong: bề ngang mõm, ha: mõm chúi xuống, nanh: nanh dài."""
    y1 = -.090 - .125 * mui; z1 = -.060 - ha; F = [cau([0, .035, .065], [.100 * trum, .125, .092], mau), cau([0, -.055, .070], [.078, .060, .060], mau), ong([0, -.090, .010], [0, y1, z1], .050 * rong, .034 * rong, mau)]
    for s in (-1, 1): F += [ong([s * .008, -.134, .040], [s * .102, -.070, .088], .025, .021, mau), ong([s * .104, -.020, .000], [s * .060, -.140, -.045], .025, .021, mau), ong([s * .104, -.020, 0], [s * .092, .06, .02], .024, .018, mau), ong([s * .030 * rong, -.120, -.030], [s * .030 * rong, y1, z1 - .010], .024, .020, mau), cau([s * .018, -.120, .100], [.016, .030, .012], mau)]
    f = gop([.026, .030] + [.014, .018, .020, .016, .02] * 2, *F)
    for s in (-1, 1): f = khoet(.007, f, cau([s * .050, -.128, .020], [.032, .058, .0190], mau, quay(y=-s * 24)), TOI); f = khoet(.006, f, cau([s * .012 * rong, y1 - .030, z1 + .030], [.0095, .040, .020], mau, quay(y=s * 14)), TOI); f = khoet(.008, f, cau([s * .080, -.085, -.050], [.010, .030, .012], mau), '#2a1a12')
    f = khoet(.012, f, cau([0, .03, -.075], [.088, .16, .085], mau), '#1c110d')
    def ve(P): d, c = f(P); t = c.max(1, keepdims=True) < .03; o = np.clip(.5 + .6 * nhieu(P, 13, 3) - P[:, 2] * 5, 0, 1)[:, None] * .55; m = c * (1 - o) + hx(sam) * .7 * o; d, m = nut(P, d, m); m = np.where((son_vach(P, son) & (nhieu(P, 45, 6) > -.7))[:, None], hx(mau_son or td.PHE), m); return d, np.where(t, c, m)
    dau_dung(ve, (-.15, y1 - .07, z1 - .08), (.15, .19, .18), .0042, 'xuong'); b = y1 + .010
    for s in (-1, 1):
        if nanh: don(cong([[s * .030 * rong, b, z1 - .010], [s * .036 * rong, b - .015, z1 - .010 - nanh * .4], [s * .035 * rong, b - .007, z1 - .010 - nanh * .75], [s * .031 * rong, b + .009, z1 - .010 - nanh]], 24), np.linspace(1, .05, 24) ** .8 * .0150, '#efe3c4', 'xuong')
        for i in range(rang): a = V(s * (.036 + .004 * i) * rong, b + .015 + .020 * i * mui, z1 - .006 + .003 * i); don(np.linspace(a, a + [0, -.004, -.026 - .004 * (i % 2)], 6), np.linspace(.0075, .0012, 6), '#dccba4', 'xuong', 8)
    mat_chay(mau=mat)
def mat_nguoi(da=None, son='', mau_son=None, mat='#ffb52e', gian=1., mieng=True, bun=None, mui=1.):
    """Mặt người dữ: gờ mày nặng, gò má cao, hàm vuông, hốc mắt tối."""
    da = da or td.DA; F = [cau([0, .015, .045], [.092, .112, .105], da), cau([0, -.040, .000], [.080, .070, .085], da), hop([0, -.052, -.078], [.056, .050, .034], .026, da)]; so = [.03, .03]
    for s in (-1, 1): F += [ong([s * .014, -.114, .046 - .006 * gian], [s * .080, -.074, .066], .0190, .0150, da), cau([s * .062, -.070, -.012], [.026, .030, .020], da, quay(y=s * 24)), cau([s * .058, -.040, -.080], [.026, .040, .030], da), cau([s * .097, .010, .008], [.012, .024, .034], da), cau([s * .021, -.119, -.048], [.022, .020, .020], da)]; so += [.010, .014, .022, .010, .020]
    F += [ong([0, -.112, .040], [0, -.146 * mui, -.018], .0125, .0185, da), cau([.017, -.124, -.022], [.012, .014, .010], da), cau([-.017, -.124, -.022], [.012, .014, .010], da), cau([0, -.106, -.108], [.026, .018, .018], da), cau([0, -.122, -.0560], [.030, .012, .0065], '#7a3d30'), cau([0, -.121, -.0705], [.026, .013, .0080], '#7a3d30')]; so += [.010, .007, .007, .014, .004, .004]; f = gop(so, *F)
    for s in (-1, 1): f = khoet(.008, f, cau([s * .043, -.122, .0205], [.0260, .036, .0140], da, quay(y=-s * 14)), '#1a0d0a')
    if mieng: f = khoet(.004, f, cau([0, -.135, -.0632], [.033, .018, .0028], da), '#1a0d0a')
    def ve(P):
        d, c = f(P); t = c.max(1, keepdims=True) < .03; x, y, z = P.T; c = c * (1 + .10 * nhieu(P, 14, 4))[:, None]
        if bun: w = np.clip((nhieu(P, 9, 6) * .035 - z - .005 + x * .25) * 60, 0, 1)[:, None]; nt = (np.abs(nhieu(P, 34, 12)) < .10)[:, None]; c = c * (1 - w) + np.where(nt, hx(bun) * .35, hx(bun)) * w; d = d - .0015 * w[:, 0] * (1 - nt[:, 0])
        m = son_vach(P, son) & (nhieu(P, 45, 6) > -.75); return d - .0008 * nhieu(P, 70, 3), np.where((m[:, None]) & ~t, hx(mau_son or td.PHE), c)
    dau_dung(ve, (-.125, -.18, -.145), (.125, .14, .165), .0038, 'da')
    if mat: mat_chay(.043, -.106, .0205, mat, 1.0, 14)
def may_ram(mau=('#1d1310', '#2c1c14'), dai=.030, day=1.):
    for s in (-1, 1): g = RS(4 + s); n = 900; u = g.uniform(size=n); long_p = np.c_[s * (.016 + .064 * u), -.134 + .046 * u ** 1.6 + g.normal(size=n) * .003, .052 + .018 * u + g.normal(size=n) * .004 * day]; dlong(long_p, np.c_[s * (.3 + u), -.6 - 0 * u, .45 - .3 * u], dai, .0013, mau, 3, .5, 40, .3)
def rau(mau, dai=.26, n=9000, r=.0013, rong=1., seed=3, xoan=.0):
    g = RS(seed); a = g.uniform(-1.75, 1.75, n); h = g.uniform(size=n); goc = np.c_[np.sin(a) * (.066 + .012 * h) * rong, -.045 - np.cos(a) * .070, -.055 - .055 * h * np.cos(a * .5)]; dlong(goc, np.c_[np.sin(a) * .35, -np.cos(a) * .60, -.9 + 0 * a], dai * (.55 + .45 * np.cos(a * .8)), r, mau, 4, .72, 90, .35, 8, xoan)
    for s in (-1, 1): q = g.uniform(size=n // 6); dlong(np.c_[s * (.006 + .040 * q), -.143 + .030 * q, -.040 - .010 * q + g.normal(size=len(q)) * .003], np.c_[s * (.8 + 0 * q), -.45 - 0 * q, -.75 - 0 * q], dai * .42, r, mau, 5 + s, .7, 24, .4)
def toc(mau, dai=.34, n=9000, r=.0013, huong=(0, .5, -.7), tren=-.25, truoc_=0., seed=8, chum=.7, n_chum=90, xoan=.0, phinh=1., cong_=.75):
    """Tóc mọc quanh sọ. truoc_: 1 là phủ cả trán, 0 là chỉ phía sau."""
    g = RS(seed); u = g.normal(size=(n * 3, 3)); u /= np.linalg.norm(u, axis=1, keepdims=True); u = u[(u[:, 2] > tren) & (u[:, 1] > .25 - truoc_ * 1.05 - .5 * np.clip(u[:, 2], 0, 1))][:n]; dlong(u * V(.096, .118, .110) * phinh + V(0, .015, .045), u * V(.6, .9, .4) + V(*huong), dai, r, mau, seed, chum, n_chum, cong_, 9, xoan)
def dau_ran(mau, n=26, dai=.34, r=.012, seed=2, hat='#d9c7a0', truoc_=False):
    """Lọn tóc bết, tết dày."""
    g = RS(seed)
    for i in range(n): a = g.uniform(-.25, math.pi + .25) if not truoc_ else g.uniform(0, 6.283); e = g.uniform(.05, 1.1); u = V(math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)); o = u * V(.094, .115, .108) + V(0, .015, .045); l = dai * g.uniform(.7, 1.15); q = cong([o, o + u * .05 + V(0, 0, .010), o + u * V(.085, .085, 0) + V(0, .01, -l * .4), o + u * V(.095, .10, 0) + V(g.normal() * .02, .01, -l)], 26); don(q, r * (1 + .18 * np.sin(np.linspace(0, 40, 26))) * np.linspace(1, .5, 26), hx(mau) * (.7 + .5 * np.abs(np.sin(np.linspace(0, 40, 26))))[:, None], 'da_thu', 10); don(q[-9:-6], r * 1.25, hat, 'xuong', 10)
def sung_(diem, r0, mau0='#6d5a44', mau1='#1c1310', gon_=46, n=90, doi=True):
    for s in ((-1, 1) if doi else (1,)): u = np.linspace(0, 1, n); H = cong(V(*np.ravel(diem)).reshape(-1, 3) * [s, 1, 1], n); don(H, (r0 * (1 - u) ** .75 + .0025) * (1 + .10 * np.abs(np.sin(u * gon_)) * (1 - u)), hx(mau0) * (1 - u)[:, None] + hx(mau1) * u[:, None] + hx('#8a7354') * (.25 * np.abs(np.sin(u * gon_)))[:, None], 'xuong', 18)
def bang_tran(z=.075, r=.010, mau=None, loai='vai'): a = np.linspace(0, 6.4, 50); don(np.c_[np.sin(a) * .097, .012 - np.cos(a) * .124, z + .012 * np.cos(a * 3) * .3 + .02 * (1 - np.cos(a)) * .5], r, mau or td.PHE, loai, 10)
def mu_chom(mau, loai, r=(.108, .130, .118), tam=(0, .015, .055), z0=.055, day=.012, ve=None, go=0., step=.0046, truoc_z=None):
    """Mũ chỏm úp trên đầu, vành ở độ cao z0."""
    r, tam = V(*r), V(*tam); a = cau(tam, r, mau); b = cau(tam, r - day, mau)
    def f(P): d = np.maximum(a(P)[0], -b(P)[0]); zz = z0 if truoc_z is None else np.where(P[:, 1] < -.02, truoc_z, z0); d = np.maximum(d, zz - P[:, 2]) - .003 - go * nhieu(P, 24, 4); c = np.broadcast_to(hx(mau), P.shape) * (1 + .2 * nhieu(P, 11, 3))[:, None]; return ve(P, d, c) if ve else (d, c)
    m = .03; dau_dung(f, tam - r - m, tam + r + m, step, loai)
