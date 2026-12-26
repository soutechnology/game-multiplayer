"""Năm trùm mùa 1 theo kiểu đêm lửa trại. Mỗi trùm một lớp như trong quai_dem.py, có động tác dung (thở, lặp liền) và danh (ra đòn)."""
from quai_bo import *
from quai_bo import tang
from quai_dem import SIN, CuaDat
NGOC = '#22e6d2'
def bien(f, z0, seed=0):
    """Dấu nước cũ: vạch muối trắng ở cao độ z0, phần dưới ngả xanh sẫm."""
    def h(P): d, c = f(P); z = P[:, 2] - z0 + .018 * nhieu(P, 9, seed); m = (np.abs(z) < .028)[:, None]; w = np.clip(-z * 9, 0, 1)[:, None]; return d - .010 * m[:, 0], np.where(c > 1.5, c, np.where(m, hx('#d9dcd6'), c * (1 - .55 * w) + hx('#17363c') * .55 * w))
    return h
def la(J, p, d, ngang, dai, rong, mau, ngon=None, loai='xuong', day_=.18, cong_=0.):
    """Lá mỏng nhọn: lông vũ, lưỡi vũ khí, vây. ngang là hướng bề rộng."""
    p, d, e = V(*p), V(*d), V(*ngang); d /= np.linalg.norm(d); e = e - d * (e @ d); e /= np.linalg.norm(e); n = np.cross(d, e); u = np.linspace(0, 1, 18); r = rong * np.sin(np.pi * u ** .72) ** .75 * (1 - .25 * u) + .002; Q = p + d * dai * u[:, None] + n * (cong_ * dai * u * u)[:, None]; a = V(0, 60, 120, 180, 240, 300) * np.pi / 180; P = (Q[:, None] + r[:, None, None] * (np.cos(a)[None, :, None] * e + day_ * np.sin(a)[None, :, None] * n)).reshape(-1, 3); i = np.arange(17 * 6).reshape(-1, 6); j = np.roll(i, -1, 1); t = np.r_[np.c_[i.ravel(), j.ravel(), (j + 6).ravel()], np.c_[i.ravel(), (j + 6).ravel(), (i + 6).ravel()]]
    m = hx(mau) if isinstance(mau, str) else mau; k = np.clip(u * 2.4 - 1.3, 0, 1)[:, None]; g = (hx(ngon) if isinstance(ngon, str) else ngon) if ngon is not None else m; luoi(P, t, np.repeat(m * (1 - k) * (.75 + .5 * u[:, None]) + g * k, 6, 0), loai, J)
def tinh_the(J, p, d, dai, r, mau='#cfe2ea', ruot=S('#58e8ff', .30), seed=0):
    """Tinh thể muối sáu cạnh, chân ánh xanh."""
    p, d = V(*p), V(*d); d /= np.linalg.norm(d); u = np.cross(d, [.3, .2, .9]); u /= np.linalg.norm(u); w = np.cross(d, u); a = np.linspace(0, 6.283, 7)[:-1] + seed; v = [p + d * dai * h + (np.cos(b) * u + np.sin(b) * w) * r * k for h, k in ((-.1, .85), (.32, 1.), (.72, .72)) for b in a] + [p + d * dai]; t = [(i * 6 + j, i * 6 + (j + 1) % 6, i * 6 + 6 + (j + 1) % 6) for i in range(2) for j in range(6)] + [(i * 6 + j, i * 6 + 6 + (j + 1) % 6, i * 6 + 6 + j) for i in range(2) for j in range(6)] + [(12 + j, 12 + (j + 1) % 6, 18) for j in range(6)]
    P = np.array([v[i] for f in t for i in f]); c = np.repeat(np.array([ruot if f[0] < 6 and f[1] < 6 and f[2] < 12 and False else hx(mau) * (.6 + .5 * ((i * 7) % 5) / 4) for i, f in enumerate(t)]), 3, 0); c = np.where((np.array([i < 6 for f in t for i in f]))[:, None], ruot, c); luoi(P, np.arange(len(P)).reshape(-1, 3), c, 'mai', J)

class TuongCanhNut:
    """Tượng Canh Nứt: lính canh đá cổ một mắt, ngực vỡ lộ lõi nước, giáo đá và khiên sứt."""
    ma, khung, tam, o = 'trum_tuong_canh_nut', 5.7, 1.25, 456
    def __init__(s, goc):
        A1, A2, L = '#5a5a5e', '#83807a', S(NGOC, .8); Hg = s.hong = K(goc, (0, 0, 1.12)); T = s.than = K(Hg, (0, 0, .10))
        def khoi(cha, f, lo, hi, sd, st=.017, z0=None, rong=.017):
            f = nut(go_(f, .008, 11, sd, .10), 4.6, .018, L, sd, rong); f = bien(f, z0, sd) if z0 is not None else f; return nan(cha, reu(f, .72, ('#2e4420', '#5f7436'), .02, sd), lo, hi, st, 'da_tang')
        def khac(f, k):  # hoa văn khắc chìm
            def h(P): d, c = f(P); m = k(P); return d + .020 * m, c * (1 - .72 * m[:, None])
            return h
        ng = tang([0, .02, .66], [.74, .46, .46], A1, 3, 22, quay(x=-8)); ng = khoet(.02, ng, tang([.20, -.36, .60], [.25, .26, .27], A1, 9, 12), '#101820'); v1 = khoi(T, ng, [-.82, -.54, .1], [.82, .58, 1.2], 2); nan(T, cau([.20, -.17, .60], [.20, .15, .21], S(NGOC, 1.)), [-.1, -.4, .3], [.5, .1, .9], .02, 'da_tang')
        g = RS(4); [nan(T, tang([0, 0, 0], g.uniform(.05, .085), A2, i, 10), [-.12] * 3, [.12] * 3, .012, 'da_tang')[0] is None or setattr(bpy.context.collection.objects[-1], 'location', (.20 + .27 * math.cos(a), -.46 - .06 * (i % 3), .60 + .27 * math.sin(a))) for i, a in enumerate(np.linspace(0, 6.283, 8)[:-1])]
        khoi(T, tang([-.30, -.34, .72], [.33, .17, .27], A2, 5, 14), [-.7, -.55, .4], [.08, -.1, 1.05], 5); khoi(T, tang([0, -.02, .14], [.40, .30, .24], A1, 7, 16), [-.46, -.38, -.14], [.46, .34, .42], 7)
        for i, z in enumerate((.02, .16, .30)): khoi(T, hop([0, -.24, z], [.30 + .02 * i, .10, .062], .02, A2, quay(x=6)), [-.4, -.42, z - .1], [.4, -.08, z + .1], 60 + i, .013)
        D = s.dau = K(T, (0, -.16, 1.14)); f = gop([.03, .02, .02], tang([0, .02, .12], [.29, .29, .29], A2, 11, 18), hop([0, -.18, .30], [.29, .10, .055], .02, A2, quay(x=-10)), hop([-.19, -.20, -.02], [.075, .10, .17], .02, A1), hop([.19, -.20, -.02], [.075, .10, .17], .02, A1)); f = khoet(.02, f, cau([0, -.30, .13], [.17, .15, .125], A1), '#06090d'); nan(D, reu(nut(go_(f, .007, 14, 4), 5, .014, L, 4, .025), .8, ('#2e4420', '#5f7436'), .015, 5), [-.36, -.42, -.24], [.36, .38, .46], .0125, 'da_tang')
        nan(D, cau([0, -.21, .13], [.092, .06, .080], S('#7ffff0')), [-.14, -.3, .02], [.14, -.12, .24], .008, 'da_tang'); nan(D, vong([0, -.265, .13], .122, .022, A2, quay(x=90)), [-.18, -.31, -.05], [.18, -.21, .31], .009, 'da_tang')
        for i, (y, h) in enumerate(((-.20, .22), (-.04, .36), (.12, .32), (.26, .20))): nan(D, go_(tang([0, y, .32 + h * .36], [.055, .095, h * .62], A2, 70 + i, 14), .005, 15, i), [-.1, y - .14, .1], [.1, y + .14, .9], .012, 'da_tang')
        for q in (-1, 1): vuot(D, (q * .24, .0, .22), (q, -.05, .25), .42, .085, (0, -.25, .55), '#b5ab98', '#4a4a4e', 'da_tang')
        s.tay, s.chan = [], []
        for q in (-1, 1):
            A = K(T, (q * .82, .02, .82)); B = K(A, (0, 0, -.56)); C = K(B, (0, 0, -.52), k=1.12); s.tay.append((A, B, C)); khoi(A, tang([0, 0, -.28], [.20, .20, .28], A1, 23 + q, 16), [-.26, -.26, -.62], [.26, .26, .06], 23 + q)
            for i, (r, z) in enumerate(((.40, .16), (.34, .02), (.27, -.10))): J = K(A, (q * .03, 0, z), quay(y=q * (16 + 10 * i))); khoi(J, khac(tang([0, 0, 0], [r, r * .92, .115], A2, 80 + i + q, 18), lambda P, r=r: ((np.abs(np.hypot(P[:, 0], P[:, 1]) - r * .70) < .016) & (P[:, 2] > 0)) * 1.), [-r - .05, -r, -.15], [r + .05, r, .15], 80 + i + q, .015)
            khoi(B, khac(tang([0, 0, -.24], [.27, .26, .31], A2, 26 + q, 18), lambda P: (np.abs((P[:, 2] / .16) % 1 - .5) < .10) * 1.), [-.33, -.33, -.60], [.33, .33, .1], 26 + q); nan(B, cau([0, 0, .02], .15, L * .6), [-.18] * 3, [.18] * 3, .025, 'da_tang')
            khoi(C, gop([.012] * 5, tang([0, 0, -.13], [.19, .19, .17], A2, 29 + q, 14), *[tang([-q * .05, -.17, -.02 - .085 * i], [.13, .085, .045], A2, 40 + i, 12) for i in range(4)], tang([q * .13, -.12, -.10], [.07, .12, .07], A1, 47, 12)), [-.28, -.32, -.38], [.28, .28, .12], 29 + q, .012, None, .012)
            A = K(Hg, (q * .30, .02, -.02)); B = K(A, (0, 0, -.50)); C = K(B, (0, 0, -.46)); s.chan.append((A, B, C)); khoi(A, tang([0, 0, -.22], [.24, .26, .31], A1, 32 + q, 16), [-.3, -.32, -.58], [.3, .32, .12], 32 + q); khoi(B, tang([0, 0, -.20], [.25, .27, .30], A2, 35 + q, 16), [-.3, -.33, -.54], [.3, .33, .12], 35 + q, .016, -.12); khoi(C, tang([0, -.08, -.01], [.28, .40, .15], A1, 38 + q, 16), [-.34, -.52, -.18], [.34, .36, .18], 38 + q, .016, .5)
        khoi(Hg, tang([0, 0, .0], [.40, .31, .20], A1, 50, 16), [-.46, -.38, -.26], [.46, .38, .26], 50); g = RS(2)
        for x, w, l in ((-.24, .13, .50), (0, .17, .66), (.24, .13, .46)): khoi(Hg, khac(hop([x, -.33, -.12 - l / 2], [w, .045, l / 2], .02, A2, quay(x=-7)), lambda P, x=x, w=w: ((np.abs(np.abs(P[:, 0] - x) - w * .72) < .014)) * 1.), [x - w - .04, -.5, -.2 - l], [x + w + .04, -.2, 0], 90 + int(x * 10), .013)
        v, t = v1; p, h = rai(v, t, 1500, 9, lambda P, N: (np.abs(N[:, 2]) < .5) * (P[:, 2] > .8) * 1.); long(T, p, h * .35 + V(0, 0, -1), .42, .0065, ('#26381a', '#3d5222', '#5a682f'), 6, .85, 60, .2)
        X = s.giao = K(goc); q_ = np.linspace(-1.75, 1.35, 40); day(X, np.c_[.012 * np.sin(q_ * 7), .012 * np.cos(q_ * 5), q_], .062 * (1 + .12 * np.sin(q_ * 19)), '#4a3626', 'go', 14)
        def luoi_(P): x, y, z = P.T; r = np.interp(z, [1.2, 1.32, 1.52, 1.78, 2.25], [.10, .20, .33, .27, .0]); r = r - .02 * np.abs(np.sin(z * 31 + x * 9)); w = np.abs(x) - r; d = np.maximum(w * .8, np.abs(y) - np.clip(-w * .30, .002, .075)); k = (np.abs(nhieu(np.c_[x, 0 * y, z], 7, 3)) < .06) & (w < -.05); c = hx(A2) * (.7 + .4 * np.clip(-w * 6, 0, 1))[:, None] * (.85 + .3 * (nhieu(np.c_[x, 0 * y, z], 12, 5) > 0))[:, None]; return d, np.where(k[:, None], L, c)
        nan(X, luoi_, [-.36, -.1, 1.15], [.36, .1, 2.3], .012, 'da_tang'); [day(X, np.c_[np.cos(u * 30) * .078, np.sin(u * 30) * .078, 1.08 + .22 * u], .018, '#8a6a42', 'vai', 8) for u in [np.linspace(0, 1, 80)]]; vuot(X, (.08, 0, 1.28), (1, 0, -.3), .32, .05, (0, 0, .35)); vuot(X, (-.08, 0, 1.28), (-1, 0, -.3), .32, .05, (0, 0, .35)); vuot(X, (0, 0, -1.72), (0, 0, -1), .2, .06, (0, 0, 0), '#b5ab98')
        Q = s.khien = K(goc); f = khoet(.02, tang([0, 0, 0], [.66, .13, .66], A2, 14, 60, bien=.05), tang([.52, 0, .46], [.36, .5, .32], A1, 3, 10), '#3a3a3e'); xoan = lambda P: ((np.abs((np.hypot(P[:, 0], P[:, 2]) * 7.5 - np.arctan2(P[:, 2], P[:, 0]) / 6.283) % 1 - .5) < .07) & (np.hypot(P[:, 0], P[:, 2]) < .46) & (P[:, 1] < 0)); khoi(Q, (lambda f: lambda P: (lambda d, c, m: (d + .02 * m, np.where(m[:, None], S(NGOC, .28), c)))(*f(P), xoan(P)))(khac(f, lambda P: ((np.abs(np.hypot(P[:, 0], P[:, 2]) - .56) < .018) & (P[:, 1] < 0)) * 1.)), [-.72, -.2, -.72], [.72, .2, .72], 15, .0135)
    def dat(s, dt, t):
        b = SIN(t); H, T = s.hong, s.than; G, R, ng, xo, dz, dx = V(-1.22, -.42, 1.77), quay(x=2, y=-4), 4, 0, 0, 0; Kh, Rk = V(.98, -.62, 1.22), quay(z=22, x=-6)
        if dt == 'danh': a, x, y, z, ng, xo, dz = noi([(0, (2, -1.22, -.42, 1.77, 4, 0, 0)), (.36, (48, -1.10, .28, 2.05, -12, -30, .04)), (.54, (100, -.62, -1.35, 1.22, 22, 26, -.12)), (.72, (99, -.64, -1.25, 1.22, 20, 24, -.11))], t); G = V(x, y, z); R = quay(x=a, y=-4 * (1 - min(1, a / 60))); Kh = Kh + V(.04, .3 * max(0, ng / 22), 0)
        else: G = G + V(0, 0, 0); Kh = Kh + V(0, 0, .02 * b)
        H.dat((0, 0, dz + .008 * b)); T.dat(R=quay(z=-xo * .8, x=ng + 1.2 * b)); s.dau.dat(R=quay(x=-ng * .6 - 16 + 2 * b, z=xo * .7 + (6 * SIN(t) if dt == 'dung' else 0))); s.giao.dat(p=G, R=R); s.khien.dat(p=Kh, R=Rk)
        for (A, B, C), v, q, r in zip(s.tay, (G + R @ V(.0, .0, -.05), Kh + V(-.04, .16, 0)), (-1, 1), (R, quay(z=22))): chi(A, B, .56, .52, v + (V(.02, .20, .13) if q < 0 else V(0, .10, .12)), (q * .9, .5, -.3), C, r)
        for (A, B, C), y, q in zip(s.chan, (-.22, .20), (-1, 1)): chi(A, B, .50, .46, V(q * .42, y, .17), (q * .3, -1, 0), C, quay(z=q * 12))

class CoMuoi:
    """Cò Muối: chim khổng lồ, lông là tinh thể muối, mỏ như mũi giáo, mắt đỏ rực."""
    ma, khung, tam, o = 'trum_co_muoi', 7.4, 2.15, 500
    def __init__(s, goc):
        W, W2, D, M = '#77708f', '#cfccdc', '#221b30', '#9c3f1c'; T = s.than = K(goc, (0, .10, 1.72)); f = gop([.14, .10, .12, .1], cau([0, -.12, .06], [.40, .52, .42], W), cau([0, .34, .02], [.30, .50, .28], W), cau([0, -.42, .10], [.32, .28, .36], W2), ong([0, -.55, .26], [0, -.74, .52], .22, .17, W), ong([0, .6, .04], [0, .95, .0], .2, .1, D)); v, t = nan(T, go_(f, .012, 13, 2), [-.52, -.98, -.45], [.52, 1.1, .75], .017, 'da')
        p, h = rai(v, t, 12000, 1, lambda P, N: 1. * (P[:, 1] < .7)); long(T, p, h * .35 + V(0, .75, -.35), .17, .0065, (W, W2, '#8f8aa6'), 2, .85, 330, .2); p, h = rai(v, t, 6000, 3, lambda P, N: (P[:, 1] < -.35) * (N[:, 1] < .2) * 1.); long(T, p, h * .5 + V(0, .1, -.8), .36, .007, (W2, W, '#8f8aa6'), 4, .85, 90, .3)
        g = RS(6); [tinh_the(T, (x, y, .40 - .25 * abs(y)), (x * 1.6, .35, 1), g.uniform(.26, .56), g.uniform(.05, .085), seed=i) for i, (x, y) in enumerate(((0, -.30), (-.18, -.12), (.18, -.10), (0, .10), (-.14, .32), (.15, .30), (0, .52), (-.26, .10), (.27, .12)))]
        for i in range(9): a = (i - 4) * .16; la(T, (math.sin(a) * .12, .78, .02), (math.sin(a) * 1.1, 1, -.10), (1, 0, 0), .95 - .10 * abs(i - 4), .085, W if i % 2 else D, W2)
        # Cổ chữ S, đầu và mỏ giáo
        N1 = s.co1 = K(T, (0, -.66, .42)); N2 = s.co2 = K(N1, (0, -.10, .62)); q = cong([[0, .02, -.08], [0, -.14, .16], [0, -.18, .40], [0, -.10, .62]], 24); v1 = day(N1, q, np.linspace(.20, .125, 24), W, 'da', 16); q2 = cong([[0, 0, 0], [0, .06, .18], [0, .0, .38], [0, -.14, .50]], 24); v2 = day(N2, q2, np.linspace(.128, .115, 24), W, 'da', 16)
        for J, (v, t), n in ((N1, v1, 5200), (N2, v2, 3600)): p, h = rai(v, t, n, 5); long(J, p, h * .45 + V(0, .30, -.85), .17, .0055, (W2, W, '#8f8aa6'), 6, .85, 130, .2)
        [tinh_the(N1, (0, .05 - .1 * i * 0, .1 + .17 * i), (0, 1, .7), .24, .042, seed=i) for i in range(3)]; [tinh_the(N2, (0, .10 - .05 * i, .06 + .15 * i), (0, 1, .7), .22, .038, seed=i) for i in range(3)]
        H = s.dau = K(N2, (0, -.16, .54), k=1.5); f = gop([.05, .03, .03], cau([0, 0, .03], [.145, .20, .15], W2), ong([0, -.12, .02], [0, -.30, .0], .11, .085, D), ong([-.03, -.24, .10], [-.13, .02, .13], .025, .045, D), ong([.03, -.24, .10], [.13, .02, .13], .025, .045, D))
        for q in (-1, 1): f = khoet(.012, f, cau([q * .125, -.09, .055], [.045, .065, .034], D), '#14060a'); nan(H, cau([q * .108, -.10, .055], [.030, .045, .024], S('#ff4a1c')), [q * .108 - .06, -.17, .01], [q * .108 + .06, -.03, .1], .007, 'mai')
        nan(H, go_(f, .005, 18, 3), [-.22, -.36, -.18], [.22, .26, .24], .0105, 'da'); u = np.linspace(0, 1, 30); day(H, np.c_[0 * u, -.20 - 1.05 * u, .025 - .10 * u ** 2], .088 * (1 - u ** 1.25) + .004, hx(D) * (1 - u[:, None]) + hx(M) * u[:, None], 'xuong', 10)
        [vuot(H, (qq * .055, -.42 - .13 * i, -.035 - .015 * i), (qq * .15, -.2, -1), .07, .016, (0, 0, 0)) for i in range(5) for qq in (-1, 1)]; J = s.mo = K(H, (0, -.14, -.05)); day(J, np.c_[0 * u, -.02 - .98 * u, -.03 - .02 * u], .066 * (1 - u ** 1.3) + .004, hx(D) * (1 - u[:, None]) + hx(M) * u[:, None], 'xuong', 10)
        for i, (x, a, l) in enumerate(((0, .9, .62), (-.05, .7, .50), (.05, .7, .50), (-.09, .45, .36), (.09, .45, .36))): tinh_the(H, (x, .06, .13), (x * 5, 1, a), l, .040, mau='#a9f0f4', seed=i)
        # Cánh: xương cánh và ba lớp tinh thể
        s.canh = []
        for q in (-1, 1):
            A = K(T, (q * .30, -.20, .24)); B = K(A, (q * .92, .06, .0)); s.canh.append((A, B, q)); nan(A, go_(gop(.05, ong([0, 0, 0], [q * .92, .06, 0], .17, .11, W), cau([q * .2, 0, 0], [.26, .18, .16], W)), .01, 13, 2), [min(0, q * 1.1) - .15, -.25, -.22], [max(0, q * 1.1) + .15, .3, .22], .018, 'da'); nan(B, go_(ong([0, 0, 0], [q * .85, .16, .02], .115, .045, W), .008, 13, 2), [min(0, q) - .12, -.16, -.16], [max(0, q) + .12, .35, .16], .016, 'da')
            for i in range(7): x = q * (.08 + .13 * i); la(A, (x, .06, -.03), (q * .10 * i / 3, 1, -.10), (1, 0, 0), .90 + .07 * i, .135, D if i % 2 else '#6a5f86', S('#58e8ff', .22)); la(A, (x, .02, .05), (q * .12, 1, .02), (1, 0, 0), .54, .115, W, W2)
            for i in range(9): u = i / 8; x = q * .85 * u; d = (q * (.12 + 1.5 * u ** 1.4), 1 - .75 * u, -.04); la(B, (x, .06 + .12 * u, -.02), d, (1, -q * u, 0), 1.24 + .34 * u, .140, D if i % 2 else '#6a5f86', S('#58e8ff', .22)); la(B, (x, .02 + .12 * u, .05), d, (1, -q * u, 0), .66, .11, W, W2)
            [tinh_the(A, (q * (.12 + .17 * i), -.02, .10), (q * .3, -.35, 1), .20 + .05 * (i % 3), .048, seed=i) for i in range(5)]; [tinh_the(B, (q * (.0 + .19 * i), .02 * i, .07), (q * .5, -.35, 1), .24 - .03 * i, .044, seed=i) for i in range(4)]; [vuot(B, (q * .84, .12, .02), (q * .9, -.9 + .5 * i, .2), .24, .035, (0, 0, -.2)) for i in range(2)]
        s.chan = []
        for q in (-1, 1):
            A = K(T, (q * .20, .16, -.20)); B = K(A, (0, 0, -.66)); C = K(B, (0, 0, -.76)); s.chan.append((A, B, C)); v, t = nan(A, gop(.05, ong([0, 0, 0], [0, 0, -.64], .17, .062, W), cau([0, 0, -.16], [.18, .22, .24], W)), [-.25, -.28, -.75], [.25, .28, .2], .017, 'da'); p, h = rai(v, t, 3000, 3, lambda P, N: 1. * (P[:, 2] > -.42)); long(A, p, h * .4 + V(0, .1, -1), .20, .006, (W2, W, '#8f8aa6'), 3, .85, 80, .2)
            nan(B, go_(gop([.03, .03], ong([0, 0, 0], [0, 0, -.76], .062, .050, M), cau([0, 0, 0], .088, M), cau([0, 0, -.76], .078, M)), .008, 25, 1), [-.12, -.12, -.88], [.12, .12, .12], .011, 'da'); [tinh_the(B, (.03 * math.cos(i * 2.2), .03 * math.sin(i * 2.2), -.18 - .15 * i), (math.cos(i * 2.2), math.sin(i * 2.2), .5), .15, .035, seed=i) for i in range(4)]
            for a in (-34, 0, 34): r = math.radians(a); d = V(math.sin(r), -math.cos(r), 0); day(C, [V(0, 0, 0), d * .17 + V(0, 0, .0), d * .34 + V(0, 0, -.05)], [.05, .046, .036], M, 'da', 10); vuot(C, d * .33 + V(0, 0, -.045), d + V(0, 0, .15), .20, .036, (0, 0, -.4))
            vuot(C, (0, .02, -.02), (0, 1, -.1), .22, .040, (0, 0, -.12))
    def dat(s, dt, t):
        b = SIN(t); T = s.than; vo, xo, n1, n2, n3, mo, y, z = 10 * SIN(t), 8 * SIN(t - .15), 0, 0, 0, 6 + 5 * b, 0, .05 * -b
        if dt == 'danh': vo, xo, n1, n2, n3, mo, y, z = noi([(0, (10, 6, 0, 0, 0, 6, 0, 0)), (.34, (52, 26, -26, -14, 8, 24, .20, .06)), (.54, (-20, -12, 52, 34, -30, 2, -.30, -.18)), (.70, (-14, -8, 48, 30, -28, 2, -.26, -.16))], t)
        T.dat((0, y, z), quay(x=-10 + n1 * .28)); s.co1.dat(R=quay(x=n1 + 3 * b)); s.co2.dat(R=quay(x=n2 - 3 * b)); s.dau.dat(R=quay(x=12 - n1 * .3 + n3, z=(5 * SIN(t + .2) if dt == 'dung' else 0))); s.mo.dat(R=quay(x=mo))
        for A, B, q in s.canh: A.dat(R=quay(z=-q * 6) @ quay(y=-q * (26 + vo))); B.dat(R=quay(z=q * 4) @ quay(y=q * (10 - xo)))
        for (A, B, C), y_, q in zip(s.chan, (-.14, .26), (-1, 1)): chi(A, B, .66, .76, V(q * .30, y_, .07), (0, 1, .1), C, quay(z=q * 10))

class CuaGanhCho(CuaDat):
    """Cua Gánh Chợ: cua đỏ khổng lồ cõng khu chợ chìm còn sáng đèn."""
    ma, khung, tam, o = 'trum_cua_ganh_cho', 4.3, .80, 440
    MAU = ('#6e1c14', '#a83a1e', '#d9b98a', '#26090a', '#ff7a1c')
    def __init__(s, goc):
        super().__init__(goc, False); T = s.than; g = RS(3); GO, RA, DEN = '#5b3d28', '#8f6a34', S('#ffb347', 1.)
        nan(T, go_(gop(.05, cau([0, .08, .36], [.80, .60, .26], '#6d6250'), cau([0, .12, .52], [.52, .40, .18], '#6d6250')), .03, 7, 2, .3), [-.9, -.62, .1], [.9, .78, .8], .02, 'dat')
        def nha(x, y, z, k, a, mai, kieu):
            J = K(T, (x, y, z), quay(z=a), k); [day(J, [V(u, w, -.10), V(u, w, .36)], .026, GO, 'go', 8) for u in (-.18, .18) for w in (-.15, .15)]; nan(J, hop([0, .02, .17], [.155, .12, .17], .02, '#7a5636'), [-.2, -.14, -.03], [.2, .18, .38], .014, 'go'); nan(J, hop([0, -.105, .15], [.066, .022, .11], .01, DEN), [-.1, -.15, .02], [.1, -.06, .29], .011, 'go')
            if kieu == 0:  # mái rạ chóp
                def f(P): r = np.hypot(P[:, 0], P[:, 1]); h = P[:, 2] - .34; tn = np.arctan2(P[:, 1], P[:, 0]); return np.maximum((r - .33 * np.clip(1 - h / .42, 0, 1) ** .85 - .018 * np.abs(np.sin(h * 24)) - .012 * np.sin(tn * 22)) * .7, np.maximum(-h, h - .42)), hx(mai) * (.65 + .5 * np.abs(np.sin(h * 24)))[:, None]
                nan(J, f, [-.4, -.4, .3], [.4, .4, .8], .013, 'vai'); vuot(J, (0, 0, .72), (0, 0, 1), .16, .03, (0, 0, 0))
            else:  # mái da căng sọc
                n = 18; u, w = (q.ravel() for q in np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n))); P = np.c_[u * .30, w * .28, .40 + .14 * (1 - w * w) - .05 * u * u + .02 * np.sin(u * 9)]; i = np.arange(n * n).reshape(n, n); a_, b_, c_, d_ = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); luoi(P, np.r_[np.c_[a_, b_, c_], np.c_[a_, c_, d_]], np.where((np.floor(u * 3.5) % 2 == 0)[:, None], hx(mai), hx('#cdb78c')), 'vai', J)
            nan(J, cau([.20, -.20, .27], [.040, .040, .052], DEN), [.13, -.27, .2], [.27, -.13, .34], .009, 'vai')
        for x, y, z, k, a, m, q in ((0, .16, .66, 1.15, 0, RA, 0), (-.40, .02, .50, .95, -24, '#8c2f3a', 1), (.42, .04, .50, .95, 22, '#2f6b74', 1), (-.20, .42, .52, .85, -10, '#5a4a86', 1), (.24, .44, .52, .85, 12, RA, 0), (0, -.24, .55, .82, 0, '#b8792a', 1), (-.68, .22, .34, .75, -50, RA, 0), (.68, .24, .34, .75, 48, '#8c2f3a', 1)): nha(x, y, z, k, a, m, q)
        C = [V(-.70, -.22, .82), V(.70, -.22, .82), V(.60, .52, 1.0), V(-.60, .52, 1.0)]; [day(T, [c - V(0, 0, .62), c], .030, GO, 'go', 8) for c in C]; [vuot(T, c, (0, 0, 1), .16, .032, (0, 0, 0)) for c in C]
        for i in range(4):
            a, b = C[i], C[(i + 1) % 4]; u = np.linspace(0, 1, 24)[:, None]; q = a + (b - a) * u - V(0, 0, .16) * (4 * u * (1 - u)); day(T, q, .009, '#3a2a1c', 'vai', 6)
            for j in (4, 9, 14, 19): p = q[j] - V(0, 0, .055); nan(T, cau(p, [.040, .040, .050], S(('#ffb347', '#ff7a3c', '#ffd27a')[(i + j) % 3], .9)), p - .07, p + .07, .009, 'vai')
        for x in (-.24, .24): vuot(T, (x, -.50, .34), (x * .6, -.7, .5), .42, .062, (-x * .8, 0, .5))

class SongTuongBun:
    """Song Tướng Bùn: hai tướng đắp bùn chảy, một đội sọ trâu cầm rìu, một đội vỏ ốc gai cầm chùy."""
    ma, khung, tam, o = 'trum_song_tuong_bun', 6.3, .95, 540
    def __init__(s, goc): s.hai = [s.mot(goc, V(-1.02, .10, 0), 0), s.mot(goc, V(1.02, -.02, 0), 1)]
    def mot(s, goc, p0, loai):
        B1, B2, X = ('#4a3524', '#33402a')[loai], ('#7a5a3a', '#5c6b3e')[loai], '#d9c08e'; L = S((NGOC, '#a8f03c')[loai], .8); g0 = K(goc, p0, quay(z=(8, -8)[loai])); T = K(g0, (0, 0, .70))
        def chay(f, sd):  # bùn chảy thành vệt
            def h(P): d, c = f(P); w = nhieu(P * [1, 1, .22], 15, sd); k = np.clip(w * 1.4 + .1, 0, 1)[:, None]; return d - .028 * w, c * (1 - k) + hx(B2) * k
            return h
        def vay(P): x, y, z = P.T; r = np.hypot(x, y * 1.15); a = np.arctan2(y, x); R = np.interp(z, [-.72, -.62, -.42, 0, .1], [1.02, .74, .53, .43, .40]) + .07 * nhieu(P * [1, 1, .4], 6, 4) * np.clip(-z * 2, 0, 1); return np.maximum((r - R) * .75, np.maximum(z - .1, -z - .70)), np.broadcast_to(hx(B1), P.shape)
        nan(g0, lambda P: (lambda d, c: (d, c))(*chay(lambda Q: vay(Q - V(0, 0, .70)), 3 + loai)(P)), [-1.25, -1.15, -.02], [1.25, 1.15, .85], .022, 'bun')
        f = gop([.10, .12, .08, .08, .1, .1], cau([0, .02, .34], [.50, .34, .38], B1), cau([0, 0, .02], [.40, .30, .24], B1), cau([-.20, -.22, .42], [.23, .14, .17], B2), cau([.20, -.22, .42], [.23, .14, .17], B2), ong([-.10, .02, .62], [-.52, .02, .56], .19, .20, B1), ong([.10, .02, .62], [.52, .02, .56], .19, .20, B1)); f = nut(chay(f, 5 + loai), 4.4, .020, L, 6 + loai, .026, lambda P: P[:, 1] < 0); v, t = nan(T, f, [-.82, -.52, -.24], [.82, .52, .90], .0165, 'bun')
        for i in range(4): x = -.24 + .16 * i; ong_ = cong([[x, -.30, .02], [x * 1.05, -.36, -.18], [x * 1.08, -.40, -.34 - .05 * (i % 2)]], 14); day(T, ong_, np.linspace(.05, .012, 14), X, 'xuong', 10)
        nan(T, vong([0, 0, .04], .43, .055, '#3a2416', bep=.80), [-.56, -.5, -.05], [.56, .5, .13], .014, 'go'); nan(T, khoet(.01, cau([0, -.38, .04], [.11, .07, .11], X), gop(.001, cau([-.04, -.44, .05], [.026, .04, .026], X), cau([.04, -.44, .05], [.026, .04, .026], X)), '#120a08'), [-.14, -.48, -.1], [.14, -.28, .18], .009, 'xuong')
        n = 9000; p, h = rai(v, t, n, 2, lambda P, N: (P[:, 2] > .52) * (N[:, 2] > -.1) * 1.); long(T, p, h * .6 + V(0, .15, -.7), .26, .0065, ('#241712', '#3b261b', '#5d3e2a') if not loai else ('#1c2414', '#34421f', '#57672f'), 3, .85, 190, .4)
        D = K(T, (0, -.24, .72), k=1.25)
        if not loai:  # mũ sọ trâu
            f = gop([.05, .04, .03, .03], cau([0, .02, .08], [.19, .20, .17], X), ong([0, -.12, .05], [0, -.34, -.12], .115, .080, X), ong([-.05, -.16, .13], [-.19, .0, .12], .034, .05, X), ong([.05, -.16, .13], [.19, .0, .12], .034, .05, X), cau([0, -.36, -.13], [.095, .06, .06], X))
            for q in (-1, 1): f = khoet(.012, f, cau([q * .115, -.17, .055], [.055, .08, .042], X, quay(z=q * 20)), '#0c0706'); f = khoet(.01, f, cau([q * .034, -.40, -.10], [.018, .05, .03], X), '#0c0706'); u = np.linspace(0, 1, 40); day(D, cong([[q * .15, .04, .14], [q * .40, .06, .18], [q * .60, -.02, .34], [q * .58, -.12, .58]], 40), (.082 * (1 - u) ** .8 + .003) * (1 + .09 * np.abs(np.sin(u * 34))), hx('#8a7354') * (1 - u[:, None]) + hx('#241712') * u[:, None], 'xuong', 16); [vuot(D, (q * (.04 + .025 * i), -.37 + .045 * i, -.17), (q * .1, -.1, -1), .09, .018, (0, 0, 0), X) for i in range(3)]
            nan(D, nut(go_(f, .006, 16, 3), 9, .010, '#2a1a12', 2, .04), [-.26, -.46, -.22], [.26, .26, .30], .0105, 'xuong')
        else:  # mũ vỏ ốc gai
            f = gop([.05, .03], cau([0, .0, .02], [.17, .18, .18], B1), hop([0, -.13, .10], [.17, .07, .035], .02, B1), cau([0, -.10, -.12], [.13, .12, .07], B1)); f = khoet(.015, f, hop([0, -.20, .035], [.14, .08, .036], .012, B1), '#07090a'); f = khoet(.01, f, hop([0, -.22, -.09], [.09, .06, .016], .005, B1), '#07090a'); nan(D, chay(f, 8), [-.24, -.28, -.24], [.24, .24, .24], .0105, 'nhot'); u = np.linspace(0, 1, 70); a = u * 15; e = 1 - .92 * u; q = np.c_[np.cos(a) * .10 * e, .04 + np.sin(a) * .10 * e + .10 * u, .10 + .62 * u]; nan(D, lambda P: (lambda dd: (lambda i: (dd[np.arange(len(P)), i] * .9, hx('#8c4a38') * (1 - u[i])[:, None] + hx(X) * u[i][:, None]))(dd.argmin(1)))(np.linalg.norm(P[:, None] - q[None], axis=2) - .165 * e), [-.34, -.32, -.04], [.34, .44, .86], .015, 'mai'); [vuot(D, (math.cos(b) * .20, .04 + math.sin(b) * .20, .16), (math.cos(b), math.sin(b), .5), .26, .045, (0, 0, .15)) for b in np.linspace(0, 6.283, 8)[:-1] - 1.57]
        for q in (-1, 1): nan(D, cau([q * (.108, .07)[loai], (-.155, -.145)[loai], (.052, .035)[loai]], [.040, .035, .022], L * 1.2, quay(y=q * 16)), [q * .1 - .1, -.22, -.02], [q * .1 + .1, -.08, .12], .007, 'mai')
        tay = []
        for q in (-1, 1):
            A = K(T, (q * .60, .0, .54)); B = K(A, (0, 0, -.40)); C = K(B, (0, 0, -.38)); tay.append((A, B, C)); nan(A, chay(gop([.05, .05], cau([q * .02, 0, 0], [.25, .24, .25], B1), ong([0, 0, 0], [0, 0, -.40], .18, .13, B1), cau([0, -.05, -.20], [.16, .17, .18], B1)), 12 + q), [-.34, -.32, -.56], [.34, .32, .32], .0165, 'bun'); nan(B, chay(gop(.05, ong([0, 0, 0], [0, 0, -.38], .14, .105, B1), cau([0, 0, -.13], [.18, .175, .19], B1)), 14 + q), [-.24, -.24, -.5], [.24, .24, .18], .015, 'bun'); day(B, np.c_[np.cos(np.linspace(0, 25, 80)) * .155, np.sin(np.linspace(0, 25, 80)) * .15, np.linspace(-.18, -.34, 80)], .020, '#4a2d20', 'vai', 8); nan(C, chay(gop([.02] * 5, cau([0, 0, -.08], [.125, .12, .13], B1), *[ong([-q * .10, -.12, -.01 - .055 * i], [q * .07, -.14, -.01 - .055 * i], .036, .034, B2) for i in range(4)], ong([q * .10, -.04, -.02], [q * .02, -.15, .03], .044, .034, B2)), 16 + q), [-.22, -.24, -.28], [.22, .2, .12], .012, 'nhot')
            if (q < 0) != bool(loai):  # giáp vai
                J = K(A, (q * .05, 0, .10), quay(y=q * 18)); nan(J, khoet(.01, (lambda P: (lambda d, c: (d - .012 * np.abs(np.sin(np.arctan2(P[:, 1], P[:, 0]) * 9)), c))(*cau([0, 0, 0], [.34, .32, .25], ('#b9a274', '#8c4a38')[loai])(P))), cau([0, 0, -.16], [.35, .33, .24], '#2a1a12'), '#2a1a12'), [-.4, -.38, -.12], [.4, .38, .32], .0145, 'xuong'); [vuot(J, (q * (.02 + .10 * i), -.02, .24 - .035 * i), (q * (.35 + .25 * i), 0, 1), .38 - .05 * i, .058, (0, 0, .1)) for i in range(3)]
        W = K(g0); z = np.linspace(-.95, .95, 30); day(W, np.c_[.012 * np.sin(z * 8), 0 * z, z], .046 * (1 + .1 * np.sin(z * 21)), '#4d3122', 'go', 12)
        if not loai:
            def luoi_(P): x, y, z = P.T; ax = np.abs(x); r = np.hypot(ax - .02, z / 1.05) - .50; w = np.maximum(np.maximum(r, -(np.hypot(ax - .10, z - .56) - .36)), -(np.hypot(ax - .10, z + .56) - .36)) + .012 * nhieu(np.c_[x, 0 * y, z], 26, 3); d = np.maximum(w * .8, np.abs(y) - np.clip(-w * .4, .002, .062)); k = (np.abs(nhieu(np.c_[x, 0 * y, z], 8, 5)) < .05) & (w < -.04); return d, np.where(k[:, None], L, hx('#3f3c4a') * (.7 + .5 * (nhieu(np.c_[x, 0 * y, z], 11, 7) > 0))[:, None] * (1 + 1.0 * np.clip(1 + w * 22, 0, 1))[:, None])
            v_ = K(W, (0, 0, .72), k=1.3); nan(v_, luoi_, [-.56, -.09, -.52], [.56, .09, .52], .0125, 'da_tang')
        else: v_ = K(W, (0, 0, .78), k=1.25); nan(v_, nut(go_(tang([0, 0, 0], [.33, .25, .25], '#6d6a72', 5, 18), .01, 12, 2), 5, .016, L, 4, .03), [-.38, -.3, -.3], [.38, .3, .3], .014, 'da_tang'); [vuot(v_, V(*d) * [.28, .21, .21], d, .22, .055, (0, 0, 0)) for d in ((1, 0, 0), (-1, 0, 0), (0, -1, 0), (0, 1, 0), (0, 0, 1), (.7, -.7, 0), (-.7, -.7, 0))]
        day(W, np.c_[np.cos(np.linspace(0, 40, 120)) * .062, np.sin(np.linspace(0, 40, 120)) * .062, np.linspace(.40, .56, 120)], .016, '#8a6238', 'vai', 6); return dict(T=T, D=D, tay=tay, W=W, q=(-1, 1)[loai], g=g0)
    def dat(s, dt, t):
        for i, h in enumerate(s.hai):
            u = t + .5 * i if dt == 'dung' else t; b = SIN(u); q = h['q']; T = h['T']; ng, xo, a, x, y, z, k = 6, 0, 14, .86, -.40, 1.08, 0
            if dt == 'danh': ng, xo, a, x, y, z = noi([(0, (6, 0, 14, .86, -.40, 1.08)), (.36, (-12, 26, -36, .62, .02, 1.66)), (.54, (30, -26, 104, .22, -.90, .62)), (.72, (28, -24, 103, .24, -.86, .64))], u)
            T.dat((0, 0, .014 * b), quay(z=q * xo, x=ng + 1.5 * b)); h['D'].dat(R=quay(x=-ng * .8 - 18 + 2 * b, z=-q * xo * .7 + (5 * SIN(u + .2) if dt == 'dung' else 0))); R = quay(y=q * 12) @ quay(x=a); p = V(q * x, y, z + .01 * b); h['W'].dat(p=p, R=R)
            for (A, B, C), qq in zip(h['tay'], (-1, 1)):
                if qq == q: chi(A, B, .40, .38, p + R @ V(0, .13, .06), (qq * .8, .6, -.2), C, R)
                elif dt == 'danh': chi(A, B, .40, .38, p + R @ V(0, .13, -.34), (qq * .8, .5, -.2), C, R)
                else: chi(A, B, .40, .38, V(qq * .82, -.34, .70 + .02 * b), (qq * .9, .5, 0), C, quay(x=-10))

class TuongKhien(SongTuongBun):
    """Một mình Tướng Khiên, vì trong trận hai tướng đứng ở hai đầu Rốn Nước. Cùng tỉ lệ với hình chung."""
    ma, khung, tam, o = 'trum_song_tuong_bun_0', 4.76, .95, 408
    def __init__(s, goc): s.hai = [s.mot(goc, V(0, 0, 0), 0)]

class TuongChuy(SongTuongBun):
    """Một mình Tướng Chùy."""
    ma, khung, tam, o = 'trum_song_tuong_bun_1', 4.76, .95, 408
    def __init__(s, goc): s.hai = [s.mot(goc, V(0, 0, 0), 1)]

class NguoiGiuDay:
    """Người Giữ Đáy: chúa đáy biển, mũ ốc gai, râu xúc tu, ngực có lỗ khóa phát sáng, thân dưới là cột nước xoáy."""
    ma, khung, tam, o = 'trum_nguoi_giu_day', 6.0, 1.85, 480
    def __init__(s, goc):
        N1, N2, X, L = '#123f4a', '#2a7f86', '#d8cba6', S(NGOC, .9); s.xoay = K(goc)
        def vay(P): x, y, z = P.T; r = np.hypot(x, y); a = np.arctan2(y, x) + z * 1.9; R = np.interp(z, [0, .12, .5, 1.1, 1.75], [1.36, 1.05, .74, .52, .46]); w = np.sin(a * 6); R = R + (.085 * w + .03 * np.sin(a * 17 + z * 6)) * np.clip(1.5 - z, .2, 1); bot = np.clip((w - .72) * 5 + .7 * nhieu(P, 11, 2), 0, 1)[:, None]; m = hx(N1) * (1 - np.clip(z / 1.6, 0, 1))[:, None] + hx(N2) * np.clip(z / 1.6, 0, 1)[:, None]; return np.maximum((r - R) * .7, np.maximum(z - 1.78, -z)), m * (1 - bot) + hx('#cfeef0') * bot
        nan(s.xoay, vay, [-1.55, -1.55, -.02], [1.55, 1.55, 1.85], .027, 'nuoc')
        for i in range(3): u = np.linspace(0, 1, 60); a = u * 2.6 + i * 2.094; day(s.xoay, np.c_[np.cos(a) * (1.42 - .62 * u), np.sin(a) * (1.42 - .62 * u), .06 + .55 * u], .055 * np.sin(np.pi * u) ** .6 + .004, hx('#cfeef0') * u[:, None] + hx(N2) * (1 - u[:, None]), 'nuoc', 10)
        T = s.than = K(goc, (0, 0, 1.72)); f = gop([.12, .08, .08, .10, .10, .05, .05], cau([0, .04, .52], [.64, .42, .46], N1), cau([0, 0, .10], [.46, .34, .30], N1), cau([-.28, -.27, .62], [.30, .17, .21], N2), cau([.28, -.27, .62], [.30, .17, .21], N2), ong([-.14, .04, .86], [-.70, .04, .78], .24, .26, N1), ong([.14, .04, .86], [.70, .04, .78], .24, .26, N1), *[cau([q * .10, -.33, .14], [.10, .06, .09], N2) for q in (-1, 1)])
        def vay_ca(f):
            def h(P): d, c = f(P); a = np.sin(P[:, 0] * 26 + (np.floor(P[:, 2] * 13) % 2) * 3.14) * np.sin(P[:, 2] * 82 / 2); return d - .010 * np.clip(a, 0, 1), c * (.8 + .45 * np.clip(a, 0, 1))[:, None]
            return h
        nan(T, nut(vay_ca(f), 4, .016, L * .6, 7, .018), [-1.05, -.55, -.25], [1.05, .55, 1.2], .0185, 'nhot')
        kh = K(T, (0, -.46, .40), quay(x=-12), 1.25); nan(kh, khoet(.008, tang([0, 0, 0], [.21, .07, .23], X, 3, 22, bien=.08), gop(.01, cau([0, -.05, .05], [.062, .10, .062], X), ong([0, -.05, .02], [0, -.05, -.11], .026, .046, X)), '#02100f'), [-.25, -.1, -.27], [.25, .1, .27], .0095, 'xuong'); nan(kh, gop(.01, cau([0, .0, .05], [.056, .03, .056], L), ong([0, 0, .02], [0, 0, -.11], .024, .042, L)), [-.08, -.05, -.17], [.08, .04, .13], .009, 'mai'); [vuot(kh, (math.cos(a) * .19, 0, math.sin(a) * .20), (math.cos(a), -.2, math.sin(a)), .15, .035, (0, 0, 0), X) for a in np.linspace(0, 6.283, 9)[:-1] + .39]
        D = s.dau = K(T, (0, -.30, 1.04), k=1.22); f = gop([.05, .03, .04], cau([0, .02, .06], [.25, .25, .25], N1), hop([0, -.18, .15], [.22, .08, .045], .03, N1, quay(x=-12)), cau([0, -.17, -.08], [.17, .14, .11], N2))
        for q in (-1, 1): f = khoet(.015, f, cau([q * .105, -.235, .065], [.075, .08, .042], N1, quay(y=q * 18)), '#020a0c'); nan(D, cau([q * .102, -.195, .062], [.058, .04, .028], S('#8ffff0'), quay(y=q * 18)), [q * .1 - .1, -.26, -.0], [q * .1 + .1, -.13, .13], .008, 'mai')
        nan(D, vay_ca(f), [-.34, -.40, -.26], [.34, .34, .38], .0125, 'nhot'); u = np.linspace(0, 1, 90); a = u * 17 + 1; e = 1 - .93 * u; q = np.c_[np.cos(a) * .15 * e, .25 + np.sin(a) * .13 * e + .30 * u ** 1.5, .20 + .86 * u]
        def oc(P): dd = np.linalg.norm(P[:, None] - q[None], axis=2) - .215 * e; i = dd.argmin(1); g = np.abs(np.sin(i * .55)); return (dd[np.arange(len(P)), i] - .012 * g) * .85, (hx('#a88c66') * (1 - u[i])[:, None] + hx('#e9dcc0') * u[i][:, None]) * (.7 + .4 * g)[:, None]
        nan(D, khoet(.03, oc, cau([0, -.26, .02], [.26, .34, .22], X), '#2a1c18'), [-.46, -.42, .0], [.46, .70, 1.22], .0175, 'mai'); [vuot(D, (math.cos(b) * .30, .16 + math.sin(b) * .28, .26), (math.cos(b), math.sin(b) + .1, .75), .46 - .10 * abs(math.sin(b)), .062, (0, 0, .2), X) for b in np.radians([-165, -140, -40, -15, 25, 65, 115, 155])]
        for sx in (-1, 1): 
            for i, (dy, dz, l) in enumerate(((.05, .9, .62), (.35, .5, .46))): p0 = V(sx * .26, .10, .20); d = V(sx, dy, dz); d /= np.linalg.norm(d); c = [p0, p0 + d * l * .5, p0 + d * l + V(0, 0, .12)]; day(D, cong(c, 14), np.linspace(.055, .012, 14), '#c2543a', 'xuong', 10); [day(D, [c[1] + d * l * .12 * j, c[1] + d * l * .12 * j + V(sx * .16, -.08 + .10 * j, -.05 + .14 * j)], [.032, .010], '#c2543a', 'xuong', 8) for j in range(3)]
        s.rau = []
        for i, x in enumerate((-.13, -.065, 0, .065, .13)): s.rau.append(s.xuc_tu(D, (x, -.24, -.14), quay(x=6, y=-x * 130), 4, .085 + .016 * (2 - abs(i - 2)), .046, N2, X, i))
        s.lung = [s.xuc_tu(T, (q * (.22 + .16 * j), .30, .62 - .26 * j), quay(y=q * (118 + 26 * j - 60 * (j == 0) * 0)) @ quay(x=(-38, -20, -8)[j]), 7, .36 - .03 * j, .205 - .02 * j, N1, X, j * 2 + (q > 0)) + [q] for q in (-1, 1) for j in range(3)]
        s.tay = []
        for q in (-1, 1):
            A = K(T, (q * .84, .02, .78)); B = K(A, (0, 0, -.58)); C = K(B, (0, 0, -.54), k=1.25); s.tay.append((A, B, C)); nan(A, vay_ca(gop([.06, .06], cau([q * .02, 0, 0], [.31, .29, .30], N1), ong([0, 0, 0], [0, 0, -.58], .20, .14, N1), cau([0, -.05, -.28], [.19, .20, .24], N1))), [-.4, -.36, -.74], [.4, .36, .36], .0185, 'nhot'); nan(B, vay_ca(gop(.06, ong([0, 0, 0], [0, 0, -.54], .15, .11, N1), cau([0, 0, -.18], [.20, .19, .24], N1))), [-.26, -.26, -.68], [.26, .26, .2], .0165, 'nhot'); [la(B, (q * .10, .06, -.10 - .12 * i), (q * .7, .7, .5), (0, 0, 1), .36 - .06 * i, .09, N2, L * .4, 'nhot', .12) for i in range(3)]
            nan(C, gop([.03] * 5, cau([0, 0, -.09], [.125, .10, .13], N1), *[ong([x, -.05, -.17], [x * 1.35, -.17, -.21], .042, .036, N2) for x in (-.095, -.032, .032, .095)], ong([-q * .1, -.02, -.05], [-q * .14, -.14, -.07], .044, .036, N2)), [-.24, -.26, -.3], [.24, .16, .1], .0125, 'nhot'); [vuot(C, (x * 1.35, -.17, -.21), (x * 1.5, -.9, .15), .21, .034, (0, .28, .1), X, N1) for x in (-.095, -.032, .032, .095)]; J = K(A, (q * .06, 0, .12), quay(y=q * 20)); nan(J, khoet(.01, lambda P: (lambda d, c: (d - .018 * np.abs(np.sin(np.arctan2(P[:, 1], P[:, 0] + .4 * q) * 13)), c))(*cau([0, 0, 0], [.42, .38, .27], '#a88c66')(P)), cau([0, 0, -.17], [.43, .39, .26], '#2a1c18'), '#2a1c18'), [-.48, -.44, -.12], [.48, .44, .34], .0165, 'xuong'); [vuot(J, (q * (-.06 + .14 * i), 0, .26 - .04 * i), (q * (.2 + .3 * i), .1, 1), .44 - .05 * i, .064, (0, 0, .1), X) for i in range(3)]
        W = s.gay = K(goc); z = np.linspace(-1.9, 1.35, 40); day(W, np.c_[.02 * np.sin(z * 5), .02 * np.cos(z * 4), z], .060 * (1 + .12 * np.sin(z * 15)), X, 'xuong', 14); [vuot(W, (x, 0, 1.30 - .1 * abs(x)), (x * .8, 0, 1), .80 - .5 * abs(x) * 2 * .5, .080, (-x * 1.1, 0, 0), '#efe3c4', '#7a6a4c') for x in (-.30, 0, .30)]; day(W, cong([[-.32, 0, 1.36], [-.18, 0, 1.18], [0, 0, 1.12], [.18, 0, 1.18], [.32, 0, 1.36]], 24), .075, '#a88c66', 'xuong', 12); nan(W, cau([0, -.05, 1.18], [.115, .10, .115], S('#8ffff0', .8)), [-.16, -.2, 1.02], [.16, .1, 1.34], .013, 'mai')
        s.giot = []; g = RS(5)
        for i in range(6): J = K(goc); s.giot.append(J); r = g.uniform(.035, .065); nan(J, gop(.03, cau([0, 0, 0], r, '#7fe9e6'), ong([0, 0, 0], [0, 0, r * 2.6], r * .75, .006, '#cffcf8')), [-r * 1.3] * 3, [r * 1.3, r * 1.3, r * 2.9], r / 7, 'nuoc')
    def xuc_tu(s, cha, p, R, n, l, r, mau, giac, pha):
        """Xúc tu nhiều đốt nối nhau, mặt dưới có giác hút."""
        ds = []; J = K(cha, p, R)
        for i in range(n):
            a, b = r * (1 - i / n) ** .85 + .008, r * (1 - (i + 1) / n) ** .85 + .008; nan(J, gop(.02, ong([0, 0, 0], [0, 0, -l], a, b, mau), *[cau([0, -(a * (1 - k) + b * k) * .92, -l * k], [a * .42, a * .22, a * .42], giac) for k in (.25, .75)]), [-a * 1.3, -a * 1.5, -l - b * 1.3], [a * 1.3, a * 1.3, a * 1.3], max(.007, a / 9), 'nhot'); ds.append(J); J = K(J, (0, 0, -l))
        return [ds, pha]
    def dat(s, dt, t):
        b = SIN(t); T = s.than; ng, xo, a, x, y, z, vx, vy, vz = -4, 0, 4, 1.42, -.50, 1.95, 1.30, -.62, 1.85
        if dt == 'danh': ng, xo, a, x, y, z, vx, vy, vz = noi([(0, (-4, 0, 4, 1.42, -.50, 1.95, 1.30, -.62, 1.85)), (.36, (-12, -22, 20, 1.36, .10, 2.65, 1.30, .10, 2.85)), (.54, (24, 24, 76, .70, -1.30, 1.75, 1.05, -1.05, 1.35)), (.72, (22, 22, 75, .72, -1.25, 1.75, 1.08, -1.0, 1.40))], t)
        s.xoay.dat(R=quay(z=60 * t)); T.dat((0, 0, .035 * b), quay(z=xo, x=ng + 1.5 * b)); s.dau.dat(R=quay(x=-ng * .7 - 34 + 2 * b, z=-xo * .7 + (5 * SIN(t + .25) if dt == 'dung' else 0))); W = V(-x, y, z + .03 * b); R = quay(x=a, y=-4); s.gay.dat(p=W, R=R)
        chi(*s.tay[0][:2], .58, .54, W + R @ V(0, .13, .06), (-.9, .5, -.2), s.tay[0][2], R @ quay(x=-60)); chi(*s.tay[1][:2], .58, .54, V(vx, vy, vz + .05 * b), (.9, .5, -.4), s.tay[1][2], quay(x=-70 - .5 * ng, z=-14))
        for ds, p in s.rau: [J.dat(R=quay(x=(5 if i else 0) + 9 * SIN(t + p * .17 - i * .16), y=8 * SIN(t + p * .23 - i * .14 + .25))) for i, J in enumerate(ds)]
        for ds, p, q in s.lung: [J.dat(R=quay(x=(-6 if i < 3 else 13) + 6 * SIN(t + p * .21 - i * .11), y=q * ((15 if i < 4 else -20) + 8 * SIN(t + p * .21 - i * .12)))) for i, J in enumerate(ds)]
        for i, J in enumerate(s.giot): c = i * 2.4; J.dat(p=V(math.cos(c) * (1.5 + .25 * (i % 3)), math.sin(c) * (1.1 + .2 * (i % 2)), 1.1 + .30 * i + .09 * SIN(t + i * .37)))
TRUM = {c.ma: c for c in (TuongCanhNut, CoMuoi, CuaGanhCho, SongTuongBun, NguoiGiuDay)}
# Hình phụ của trùm: chỉ dùng trong trận, không vào tấm hình chung của năm trùm.
TRUM_LE = {c.ma: c for c in (TuongKhien, TuongChuy)}
