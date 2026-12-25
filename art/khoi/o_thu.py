"""Ổ của bốn loài thú trên bản đồ. Phía trước để trống chỗ cho con thú cử động đứng vào, nên hình ổ không có thú.
Khai báo như canh_vat để xuat_dem.py chụp được: o_oc_bun o_quan_reu o_cua_dat o_thu_gio."""
from quai_bo import *
from quai_bo import tang
from quai_dem import VL, S
from trum_dem import tinh_the
import canh_vat
X, SAM = '#d8c49a', '#140b08'
def goc_(g): VL.clear(); k = K(); k.o.parent = g; return k
def nen(J, r, mau, seed, bong=False):
    """Nền đất tan dần ở mép, giữa trũng xuống."""
    def f(P): n = nhieu(P * [1, 1, 0], 4, seed); R = np.hypot(P[:, 0], P[:, 1] * 1.15) / (r * (1 + .16 * n)); h = .11 * np.clip(1.15 - R, 0, 1) ** .7 + .05 * np.exp(-((R - .74) / .14) ** 2) + .014 * nhieu(P * [1, 1, 0], 17, seed + 1); return (P[:, 2] - h) * .8 + .5 * np.clip(R - 1.02, 0, 1), hx(mau) * np.clip(1 + .35 * nhieu(P, 9, seed + 2) + .25 * n, .4, 1.6)[:, None]
    nan(J, f, [-r * 1.3, -r * 1.2, -.05], [r * 1.3, r * 1.2, .26], .021, 'bun' if bong else 'dat')
def so(J, p, k, z=0, x=0):
    """Sọ thú."""
    J = K(J, p, quay(z=z, x=x), k); f = gop([.05, .04, .03, .03], cau([0, .02, .12], [.17, .19, .15], X), ong([0, -.12, .08], [0, -.32, .03], .10, .07, X), ong([-.05, -.15, .16], [-.17, -.02, .16], .03, .04, X), ong([.05, -.15, .16], [.17, -.02, .16], .03, .04, X))
    for q in (-1, 1): f = khoet(.012, f, cau([q * .10, -.16, .10], [.05, .07, .04], X), SAM); f = khoet(.008, f, cau([q * .028, -.39, .04], [.016, .04, .022], X), SAM)
    nan(J, go_(f, .006, 15, 3), [-.24, -.42, -.05], [.24, .24, .3], .014, 'xuong'); [vuot(J, (q * (.03 + .02 * i), -.36 + .05 * i, .02), (0, -.1, -1), .09, .017, (0, 0, 0), X) for q in (-1, 1) for i in range(3)]; [vuot(J, (q * .14, .06, .20), (q, .1, .5), .30, .045, (0, -.15, .2), '#8a7354', '#3b2a1c') for q in (-1, 1)]
def da_(J, p, r, seed, mau, reu_=None, st=.02): r = np.array(r if np.ndim(r) else [r] * 3); f = go_(tang(p, r, mau, seed, 18), .012, 9, seed); f = reu(f, .6, reu_, .02, seed) if reu_ else f; return nan(J, f, V(*p) - r * 1.15, V(*p) + r * 1.15, st, 'da_tang')
def co_dai(J, ds, mau, dai=.3, seed=0):
    g = RS(seed); q = []
    for x, y, n in ds: q.append(np.c_[x + g.normal(size=n) * .07, y + g.normal(size=n) * .07, np.full(n, .05)])
    q = np.concatenate(q); long(J, q, np.c_[g.normal(size=(len(q), 2)) * .3, np.ones(len(q))], dai, .009, mau, seed, .3, 0, .25)
def ruc(J, p, manh, mau, r=.18):
    """Quầng sáng của ổ. xuat_dem chụp riêng thành lớp _den nên game cho bập bùng được."""
    l = bpy.data.lights.new('ruc', 'POINT'); l.energy = manh; l.color = mau; l.shadow_soft_size = r; o = bpy.data.objects.new('ruc', l); bpy.context.collection.objects.link(o); o.parent = J.o; o.location = p
RU = ('#2e4420', '#5f7436')
def o_oc_bun(g):
    J = goc_(g); nen(J, 1.35, '#3b2c1e', 4, True); r = RS(4); ruc(J, (.62, -.12, .60), 60, (.65, 1, .12)); ruc(J, (-.5, -1.0, 1.0), 50, (1, .55, .25), .3)
    for i, a in enumerate(np.radians([25, 60, 95, 130, 160])): x, y = math.cos(a) * 1.02, math.sin(a) * .85; h = (.42, .62, .74, .60, .40)[i]; nan(J, go_(gop(.12, cau([x, y, 0], [.34, .30, h * .8], '#4a3726'), cau([x * .95, y * .95, h * .55], [.20, .18, h * .55], '#5a4430')), .035, 7, i, .25), [x - .45, y - .42, -.03], [x + .45, y + .42, h * 1.3], .024, 'bun')
    def vo(p, k, R, m1, m2):  # vỏ ốc rỗng cỡ lớn, đầy gai
        H = K(J, p, R, k); u = np.linspace(0, 1, 90); a = u * 17.5; e = np.exp(-u * 2.5); q = np.c_[-.55 * u ** .8, np.cos(a) * .45 * e, .45 + np.sin(a) * .45 * e]; rr = .30 * e
        def f(P): dd = np.linalg.norm((P[:, None] - q[None]) * [.75, 1, 1], axis=2) - rr; i = dd.argmin(1); s = np.abs(np.sin(np.arctan2(P[:, 2] - .45, P[:, 1]) * 9)); return dd[np.arange(len(P)), i] - .04 * s ** .6 * (1 - u[i]) ** 2, (hx(m1) * (1 - u[i])[:, None] + hx(m2) * u[i][:, None]) * (.6 + .6 * s)[:, None]
        nan(H, khoet(.03, f, cau([.16, .45, .40], [.22, .22, .25], m1), SAM), [-.85, -.85, -.42], [.45, .85, 1.3], .024 / k, 'mai'); [vuot(H, q[i] + V(0, math.cos(a[i]), math.sin(a[i])) * rr[i] * .9, (0, math.cos(a[i]), math.sin(a[i])), .42 * e[i], .09 * e[i] ** .7, (0, .1, .1), X, '#4a2a1c') for i in range(4, 60, 7) if q[i][2] + math.sin(a[i]) * rr[i] > .2]
    vo((.18, .62, .10), .86, quay(z=-62, x=-14), '#7a4424', '#4c2538'); vo((-.78, .20, .04), .50, quay(z=-120, y=24), '#6b4a2c', '#54243a')
    for i in range(11): a = r.uniform(-.5, 1.1); x, y = .70 + .27 * math.cos(i * 2.4) * (i / 11) ** .5 * 1.1, .02 + .24 * math.sin(i * 2.4) * (i / 11) ** .5 * 1.1; k = r.uniform(.8, 1.15); nan(J, lambda P, x=x, y=y, k=k: (lambda d, c: (d, np.where((nhieu(P, 13, i) > .2)[:, None], S('#b8e81e', .16), hx('#8f9a4a'))))(*cau([x, y, .16], V(.095, .095, .125) * k, X)(P)), [x - .13, y - .13, .0], [x + .13, y + .13, .33], .011, 'nhot')
    so(J, (-.70, -.42, .06), .85, 28); [day(J, cong([[x, y, .02], [x * .97, y, .16], [x * .92 + .05, y - .04, .28]], 10), .02 * np.linspace(1, .3, 10), X, 'xuong', 8) for x, y in ((.98, -.36), (.86, -.42), (-.30, -.66))]; co_dai(J, [(1.05, .40, 40), (-1.10, .10, 44), (-.98, .48, 40), (.60, .95, 40), (-.35, -.80, 16), (1.12, -.12, 24)], ('#3a4a20', '#5d6d33', '#7a7a3c'), .42, 3)
def o_quan_reu(g):
    J = goc_(g); nen(J, 1.35, '#3d4632', 5); A = '#626773'; L = S('#22e6d2', .5); ruc(J, (0, -.05, .55), 90, (.10, .95, .85)); ruc(J, (-.6, -1.1, 1.0), 40, (1, .6, .3), .3)
    for i, (a, h, w, ng) in enumerate(((22, .95, .20, 10), (56, 1.30, .24, 4), (90, 1.55, .27, -2), (124, 1.22, .24, -6), (158, .90, .20, -13))):
        a = math.radians(a); H = K(J, (math.cos(a) * 1.02, math.sin(a) * .88, 0), quay(z=math.degrees(a) - 90) @ quay(y=ng))
        def f(P, h=h, w=w, i=i):
            d, c = go_(hop([0, 0, h / 2 - .1], [w, w * .55, h / 2 + .1], .03, A), .014, 7, i)(P); d = np.maximum(d, (P[:, 2] - h * .84) * .85 + P[:, 0] * (.5, -.4, .3, -.5, .45)[i]); v = P[:, 2] / .17; r = (np.abs(P[:, 0]) < w * .5) & (np.abs(v % 1 - .5) < .13) & (P[:, 2] > .28) & (P[:, 2] < h * .74) & (np.abs(P[:, 0] + .3 * w * np.sin(np.floor(v) * 2.4 + i)) < w * .34) & (P[:, 1] < 0); return d + .02 * r, np.where(r[:, None], L, c * (.8 + .3 * (nhieu(P, 6, i) > 0))[:, None])
        nan(H, reu(f, .5, RU, .025, i, lambda P: (.18 - P[:, 2]) * 4), [-w - .1, -w, -.06], [w + .1, w, h + .12], .017, 'da_tang')
    v, t = da_(J, (-.02, .66, .22), (.52, .30, .24), 6, '#454a55', RU); p, h = rai(v, t, 900, 3, lambda P, N: (N[:, 2] > .5) * 1.); long(J, p, h, .13, .007, ('#2e4219', '#4c6428', '#6f8038'), 2, .6, 60, .8); nan(J, lambda P: (lambda d, r: (d, np.where((np.abs((r * 8 - np.arctan2(P[:, 1] + .02, P[:, 0]) / 6.283) % 1 - .5) < .14)[:, None], L * .8, hx('#2c3436') * np.ones((len(P), 1)))))(np.maximum(np.hypot(P[:, 0], P[:, 1] + .02) - .52, np.abs(P[:, 2] - .12) - .02), np.hypot(P[:, 0], P[:, 1] + .02)), [-.56, -.58, .08], [.56, .54, .16], .013, 'da_tang')
    [da_(J, p, r, i + 9, '#5c616d', RU, .016) for i, (p, r) in enumerate((((-.92, -.25, .10), .17), ((.95, -.20, .11), .19), ((.72, -.52, .07), .11), ((-.66, -.58, .06), .10)))]; so(J, (.42, -.66, .05), .62, -24); co_dai(J, [(-1.08, .10, 40), (1.10, .12, 40), (.42, .95, 40), (-.48, .95, 40), (-.92, -.42, 26), (.95, -.42, 26), (-.2, -.86, 14)], ('#3a5222', '#5a7430', '#7d8f42'), .26, 3)
def o_cua_dat(g):
    J = goc_(g); nen(J, 1.35, '#4a4038', 8); M = '#4a3d5a'; ruc(J, (0, .10, .45), 80, (1, .32, .08)); ruc(J, (-.6, -1.1, 1.1), 45, (1, .55, .3), .3)
    f = gop([.10] * 4, tang([0, .72, .30], [.74, .42, .60], M, 3, 26), tang([-.78, .42, .20], [.42, .40, .44], M, 5, 20), tang([.80, .42, .22], [.42, .40, .48], M, 6, 20), tang([.28, .86, .72], [.36, .30, .36], M, 7, 18), tang([-.34, .84, .60], [.32, .30, .32], M, 8, 18)); f = khoet(.05, f, cau([0, .32, .18], [.44, .42, .40], M), '#0c0710'); nan(J, nut(go_(f, .02, 7, 4), 3.4, .02, S('#ff5a18', .42), 6, .028, lambda P: P[:, 2] > .12), [-1.3, -.05, -.02], [1.3, 1.25, 1.2], .024, 'da_tang')
    for x, y, z, k, m, sd in ((-.98, .16, .30, .55, '#b03a4a', 1), (1.02, .14, .34, .62, '#c2612a', 2), (.02, .98, .95, .42, '#b03a4a', 3), (.60, .74, .86, .34, '#7a3f8c', 4)):  # san hô
        r = RS(sd)
        for i in range(7): d = V(r.normal() * .45, r.normal() * .35 - .1, 1); q = V(x, y, z - .12); a = q + d * k * .55; b = a + (d + r.normal(size=3) * .35) * k * .4; day(J, cong([q, a, b], 10), np.linspace(.055, .022, 10) * k ** .5, hx(m) * np.linspace(.6, 1.5, 10)[:, None], 'xuong', 8); nan(J, cau(b, .034 * k ** .5, hx(m) * 1.6), b - .05, b + .05, .010, 'xuong')
    for q in (-1, 1): [vuot(J, (q * (.44 - .10 * i), .10 + .03 * i, .56 + .10 * i), (q * .1, -.7, -.5), .22, .05, (0, .1, -.2), X) for i in range(3)]
    so(J, (-.62, -.52, .05), .8, 26); so(J, (.92, -.36, .05), .55, -50); H = K(J, (.46, -.68, .08), quay(z=-60, x=80), .8); nan(H, gop(.05, cau([0, 0, 0], [.16, .10, .20], '#6a3a8c'), ong([.05, 0, .14], [.10, 0, .40], .08, .01, X), ong([-.07, 0, .14], [-.04, 0, .34], .05, .01, X)), [-.25, -.15, -.25], [.25, .15, .45], .014, 'mai')
    r = RS(5); [da_(J, (r.uniform(-1.1, 1.1), r.uniform(-.85, -.2) if abs(i - 3) > 1 else -.8, .05), r.uniform(.05, .10), i + 20, M, None, .014) for i in range(7)]; co_dai(J, [(-1.15, -.12, 24), (1.18, -.10, 24), (.55, 1.1, 20)], ('#4a3d5a', '#6a5a7a', '#3a5a52'), .28, 3)
def o_thu_gio(g):
    J = goc_(g); nen(J, 1.35, '#5a4128', 9); r = RS(3); ruc(J, (0, .30, .75), 80, (1, .50, .16)); ruc(J, (-.6, -1.1, 1.1), 50, (1, .6, .3), .3)
    for q in (-1, 1):  # xương sườn thú khổng lồ chụm thành mái
        for i in range(4): y = .10 + .27 * i; h = (1.05, 1.28, 1.22, .92)[i]; day(J, cong([[q * .92, y, -.04], [q * 1.08, y + .02, h * .45], [q * .72, y + .05, h * .92], [q * .20, y + .06, h * 1.04]], 30), .075 * np.sin(np.linspace(.9, 2.95, 30)) + .008, hx(X) * np.linspace(.65, 1.1, 30)[:, None], 'xuong', 12)
    day(J, cong([[0, .02, 1.02], [0, .35, 1.32], [0, .70, 1.28], [0, 1.02, .92]], 40), .085 * (1 + .25 * np.sin(np.linspace(0, 50, 40))), '#c4ae82', 'xuong', 14); [vuot(J, (0, .10 + .22 * i, 1.12 + .22 * math.sin(.4 + i * .7)), (0, .3, 1), .26, .05, (0, .1, 0), X) for i in range(4)]
    n = 60; a = r.uniform(0, 6.283, n)  # tổ cành cây và rơm
    for i in range(n): p = V(math.cos(a[i]) * .82, .34 + math.sin(a[i]) * .62, .08 + r.uniform(0, .16)); d = V(-math.sin(a[i]) + r.normal() * .35, math.cos(a[i]) + r.normal() * .35, r.normal() * .22); day(J, cong([p - d * .28, p, p + d * .28], 8), .026 * r.uniform(.6, 1.2), ('#5b3d28', '#7a5636', '#3d291b')[i % 3], 'go', 7)
    n = 2600; b = r.uniform(0, 6.283, n); k = r.uniform(.2, 1.05, n) ** .5; long(J, np.c_[np.cos(b) * .80 * k, .34 + np.sin(b) * .60 * k, np.full(n, .10)], np.c_[-np.sin(b) + r.normal(size=n) * .5, np.cos(b) + r.normal(size=n) * .5, np.full(n, .35)], .24, .008, ('#a5813c', '#7d5c2a', '#c9a050', '#bd5218'), 4, .3, 200, .4)
    so(J, (-.78, -.46, .05), .95, 30); so(J, (.80, -.50, .05), .70, -34); [day(J, [V(x, y, .07), V(x + .22 * math.cos(z), y + .22 * math.sin(z), .06)], [.028, .024], X, 'xuong', 8) for x, y, z in ((-.25, -.72, .4), (.30, -.76, 2.6), (.05, -.62, 1.2))]; [da_(J, p, r_, i + 40, '#6a5344', None, .018) for i, (p, r_) in enumerate((((-1.10, -.05, .16), .24), ((1.12, -.02, .14), .22), ((1.02, .95, .22), .30), ((-1.0, .98, .20), .28)))]; co_dai(J, [(-1.2, .30, 30), (1.22, .32, 30), (0, 1.15, 40)], ('#7d6a34', '#a5813c', '#5d5026'), .34, 5)
for ma, f, tam in (('o_oc_bun', o_oc_bun, .50), ('o_quan_reu', o_quan_reu, .62), ('o_cua_dat', o_cua_dat, .55), ('o_thu_gio', o_thu_gio, .58)): canh_vat.them(ma, 3.2, tam, f, px=80)
