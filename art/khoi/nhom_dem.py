"""Hai nhóm người đi trên bản đồ: chay_doi (đoàn chạy đói) và cuop_doi (đám cướp đói). Mỗi khung hình là cả nhóm, có đứng và đi. Đuốc do game vẽ thêm."""
from quai_bo import *
from quai_bo import tang
from quai_dem import SIN
X, SAM, DA = '#d8c49a', '#170e0a', '#a8693f'
class Nguoi:
    """Một người khoác áo rách: ao là màu áo, kieu là non (nón lá), trum (khăn trùm) hoặc so (mặt nạ sọ của cướp)."""
    def __init__(s, goc, p, k, ao, kieu, pha=0., z=0, to=1.):
        s.g = K(goc, p, quay(z=z), k); s.p, s.pha, s.cuop = V(*p), pha, kieu == 'so'; T = s.than = K(s.g, (0, 0, .52)); A2 = hx(ao) * .55
        def rach(P): x, y, z_ = P.T; a = np.arctan2(y, x); r = np.hypot(x / to, y * 1.2); R = np.interp(z_, [-.34, -.05, .25, .46, .56], [.30, .235, .215, .20, .09]) + .02 * np.sin(a * 8 + z_ * 5); mep = -.13 - .08 * np.abs(np.sin(a * 4.5)); d = np.maximum.reduce([(r - R) * .8, mep - z_, z_ - .58]); return d, hx(ao) * (.65 + .55 * np.clip(.5 + .5 * np.sin(a * 8 + z_ * 5), 0, 1) - .25 * (nhieu(P, 9, 3) > .45))[:, None]
        nan(T, go_(rach, .008, 18, 2), [-.42, -.36, -.38], [.42, .36, .62], .015, 'vai'); nan(T, vong([0, 0, .06], .215, .030, '#3b261b', bep=.84), [-.32, -.3, 0], [.32, .3, .12], .012, 'go'); D = s.dau = K(T, (0, -.07, .66), k=1.12 if s.cuop else 1.)
        if kieu != 'so':
            f = gop([.03, .02], cau([0, 0, .02], [.115, .125, .135], DA), cau([0, -.115, -.01], [.026, .035, .03], DA)); f = khoet(.01, f, cau([-.045, -.125, .035], [.028, .03, .018], DA), SAM); f = khoet(.01, f, cau([.045, -.125, .035], [.028, .03, .018], DA), SAM); nan(D, f, [-.16, -.2, -.15], [.16, .16, .2], .010, 'da'); g = RS(3); n = 700; a = g.uniform(-1.9, 1.9, n); long(D, np.c_[np.sin(a) * .11, np.cos(a) * .11, g.uniform(0, .1, n)], np.c_[np.sin(a) * .3, np.cos(a) * .3, -np.ones(n)], .20, .005, (SAM, '#2c1c14', '#5a5048'), 2, .7, 30, .3)
        if kieu == 'non':
            def non(P): r = np.hypot(P[:, 0], P[:, 1]); h = P[:, 2] - .09; return np.maximum((r - .30 * np.clip(1 - h / .23, 0, 1) - .006 * np.sin(np.arctan2(P[:, 1], P[:, 0]) * 26)) * .6, -h), hx('#b8914e') * (.7 + .4 * np.abs(np.sin(r * 60)))[:, None]
            nan(D, non, [-.34, -.34, .06], [.34, .34, .36], .012, 'vai')
        elif kieu == 'trum': nan(D, khoet(.02, gop(.05, cau([0, .02, .03], [.16, .17, .18], A2 * 1.5), cau([0, .06, -.14], [.17, .15, .12], A2 * 1.5)), cau([0, -.16, .0], [.10, .14, .13], DA), SAM), [-.22, -.22, -.3], [.22, .24, .26], .012, 'vai')
        else:
            f = gop([.04, .03, .02, .02], cau([0, .0, .05], [.155, .165, .14], X), ong([0, -.10, .0], [0, -.22, -.06], .075, .05, X), ong([-.03, -.14, .08], [-.13, -.05, .11], .025, .03, X), ong([.03, -.14, .08], [.13, -.05, .11], .025, .03, X))
            for q in (-1, 1): f = khoet(.01, f, cau([q * .066, -.15, .025], [.045, .07, .034], X, quay(z=q * 18)), SAM); nan(D, cau([q * .066, -.125, .025], [.028, .02, .017], S('#ff7a1a')), [q * .066 - .05, -.17, -.01], [q * .066 + .05, -.09, .06], .006, 'mai'); vuot(D, (q * .035, -.22, -.08), (0, -.1, -1), .09, .016, (0, 0, 0), X); vuot(D, (q * .11, .02, .15), (q, .05, .6), .26, .036, (0, -.1, .2), '#8a7354', '#3b2a1c')
            nan(D, f, [-.22, -.3, -.14], [.22, .2, .22], .010, 'xuong'); g = RS(5); n = 2200; a = g.uniform(0, 6.283, n); long(T, np.c_[np.cos(a) * .22, np.sin(a) * .16, .48 + g.normal(size=n) * .02], np.c_[np.cos(a), np.sin(a) * .8, -.6 * np.ones(n)], .20, .0055, ('#3b261b', '#5d3e2a', '#8a6241'), 3, .7, 70, .5); [vuot(T, (q * .22, 0, .50), (q * .8, 0, 1), .22, .04, (0, 0, .1), X) for q in (-1, 1)]
        s.chan, s.tay = [], []; r = .062 if s.cuop else .046
        for q in (-1, 1): A = K(T, (q * .10, 0, -.16)); B = K(A, (0, 0, -.18)); C = K(B, (0, 0, -.17)); s.chan.append((A, B, C)); nan(A, ong([0, 0, 0], [0, 0, -.18], r * 1.2, r, '#4b2f22'), [-.1, -.1, -.26], [.1, .1, .1], .012, 'vai'); nan(B, ong([0, 0, 0], [0, 0, -.16], r, r * .85, DA), [-.09, -.09, -.24], [.09, .09, .09], .011, 'da'); nan(C, cau([0, -.045, .0], [.052, .10, .042], '#3b261b'), [-.08, -.17, -.06], [.08, .08, .07], .011, 'go')
        for q in (-1, 1): A = K(T, (q * .205, 0, .42)); B = K(A, (0, 0, -.19)); s.tay.append((A, B)); nan(A, gop(.03, cau([0, 0, 0], r * 1.55, ao), ong([0, 0, 0], [0, 0, -.19], r * 1.3, r * 1.05, ao)), [-.14, -.14, -.28], [.14, .14, .14], .012, 'vai'); nan(B, gop(.02, ong([0, 0, 0], [0, 0, -.17], r, r * .85, DA), cau([0, 0, -.20], r * 1.05, DA)), [-.09, -.09, -.29], [.09, .09, .09], .011, 'da')
        s.cam = [None, None]
    def dat(s, dt, t, gu=0.):
        u = t + s.pha; b = SIN(u); di = dt == 'di'; c = math.cos(4 * math.pi * u); s.than.dat((0, 0, (.012 * c if di else .006 * b)), quay(x=gu + (5 if di else 0), z=4 * b if di else 0)); s.dau.dat(R=quay(x=-gu * .5 + 2 * b, z=0 if di else 8 * SIN(u * 1 + .3)))
        for (A, B, C), q, f in zip(s.chan, (-1, 1), (0, .5)): y, z = buoc(u + f, .15, .09) if di else (q * .03, 0); s.chan_(A, B, C, V(q * .10, y, .045 + z), z)
        for (A, B), q, d in zip(s.tay, (-1, 1), s.cam): v = (V(q * .27, -.06 + (.12 * SIN(u + (.5 if q > 0 else 0)) if di else 0), .62)) if d is None else V(*d) + V(0, .02 * b, .012 * c if di else 0); s.tay_(A, B, v, q)
    def chan_(s, A, B, C, v, z): cha = s.than.cha; s.than.cha = None; chi(A, B, .18, .17, v, (0, -1, .1), C, quay(x=-120 * z)); s.than.cha = cha
    def tay_(s, A, B, v, q): cha = s.than.cha; s.than.cha = None; chi(A, B, .19, .20, v, (q * .7, .7, -.3)); s.than.cha = cha
def gio(J, p, r, mau='#8a6236'):
    """Giỏ đan gần cạn."""
    f = khoet(.01, lambda P: (lambda d, c: (d - .006 * np.sin(P[:, 2] * 90) * np.sin(np.arctan2(P[:, 1] - p[1], P[:, 0] - p[0]) * 14), c))(*cau(p, [r, r, r * .85], mau)(P)), cau([p[0], p[1], p[2] + r * .75], [r * .86, r * .86, r * .8], mau), SAM); nan(J, f, V(*p) - r * 1.2, V(*p) + r * 1.2, r / 11, 'go')
class ChayDoi:
    ma, khung, tam, o, gu = 'chay_doi', 3.0, .55, 176, 16
    def __init__(s, goc):
        s.ds = [Nguoi(goc, (0, -.36, 0), 1.0, '#6e5a44', 'non', 0, 6), Nguoi(goc, (-.52, .02, 0), .96, '#5a6450', 'trum', .35, -8), Nguoi(goc, (.50, .02, 0), 1.0, '#7a4f38', 'non', .6, 4), Nguoi(goc, (-.12, .50, 0), .98, '#54505e', 'trum', .2, -4), Nguoi(goc, (.30, -.62, 0), .66, '#8a7048', 'trum', .8, 10)]; a, b, c, d, e = s.ds
        day(a.than, [V(-.52, -.02, .56), V(0, -.03, .60), V(.52, -.02, .56)], .020, '#5b3d28', 'go', 8); a.cam[0] = (-.22, -.12, 1.05)  # đòn gánh hai giỏ
        for q in (-1, 1): [day(a.than, [V(q * .50, -.02, .56), V(q * .50 + x, -.02 + y, .16)], .007, X, 'vai', 5) for x, y in ((-.09, 0), (.09, 0), (0, -.09))]; gio(a.than, (q * .50, -.02, .10), .125)
        for h, q in ((b, -1), (d, 1)): J = K(h.than, (q * .30, -.20, .05)); day(J, [V(0, 0, -.56), V(.01, 0, .1), V(0, 0, .56)], .020, '#5b3d28', 'go', 8); h.cam[(q + 1) // 2] = (q * .30, -.23, .72)
        J = K(c.than, (0, .24, .34)); nan(J, go_(gop(.05, cau([0, 0, 0], [.20, .14, .20], '#7d6444'), cau([0, .02, .18], [.13, .11, .10], '#7d6444')), .014, 13, 3, .2), [-.27, -.22, -.26], [.27, .22, .34], .015, 'vai'); [day(J, [V(x, .15, -.18), V(x, .17, 0), V(x, .13, .2)], .012, X, 'vai', 5) for x in (-.07, .07)]; nan(d.than, go_(cau([0, -.24, .26], [.12, .10, .13], '#9c8054'), .010, 14, 1), [-.18, -.38, .1], [.18, -.1, .42], .013, 'vai')
    def dat(s, dt, t): [h.dat(dt, t, s.gu) for h in s.ds]
class CuopDoi(ChayDoi):
    ma, gu, khung, tam, o, le = 'cuop_doi', 8, 3.2727, .60, 192, .042
    def __init__(s, goc):
        D = '#7a2018'; s.ds = [Nguoi(goc, (0, -.42, 0), 1.18, D, 'so', 0, 0, 1.15), Nguoi(goc, (-.58, .02, 0), 1.02, '#4b2f22', 'so', .35, -10), Nguoi(goc, (.58, .0, 0), 1.04, '#5c1a16', 'so', .6, 8), Nguoi(goc, (.02, .50, 0), 1.06, '#3d2a2a', 'so', .2, 0)]
        for i, (h, q) in enumerate(zip(s.ds, (-1, -1, 1, 1))):
            J = K(h.than, (q * .34, -.22, .22), quay(x=16, y=q * 10)); h.cam[(q + 1) // 2] = (q * .33, -.25, .72); nan(J, vong([0, 0, 0], .001, .02, D), [-.03] * 3, [.03] * 3, .01, 'go')
            if i % 2 == 0: day(J, [V(0, 0, -.30), V(0, 0, .1), V(0, 0, .52)], [.028, .034, .055], '#4d3122', 'go', 10); nan(J, tang([0, 0, .58], [.12, .10, .16], '#5c5866', i, 14), [-.15, -.13, .4], [.15, .13, .77], .012, 'da_tang'); [vuot(J, V(*d) * .09 + V(0, 0, .58), d, .13, .032, (0, 0, 0), X) for d in ((1, 0, .1), (-1, 0, .1), (0, -1, .1), (.6, -.6, .5))]
            else: day(J, [V(0, 0, -.55), V(0, 0, .2), V(0, 0, .80)], .020, '#4d3122', 'go', 8); nan(J, lambda P: (np.maximum(np.abs(P[:, 0]) - np.interp(P[:, 2], [.74, .84, 1.12], [.02, .075, 0]), np.abs(P[:, 1]) - np.interp(P[:, 2], [.74, .84, 1.12], [.02, .028, 0])) * .7, hx('#8f8aa0') * (.7 + .5 * (nhieu(P, 22, 2) > 0))[:, None]), [-.1, -.05, .7], [.1, .05, 1.14], .009, 'da_tang')
NHOM = {c.ma: c for c in (ChayDoi, CuopDoi)}
