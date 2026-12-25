"""Chiến binh vạm vỡ của game: vai, tay và vũ khí phóng đại, đeo mặt nạ sọ thú, mắt cháy.
nguoi() trả về các khớp để binh_chung diễn hoạt. Mặt nhìn về -y, tay phải ở -x."""
import math
import numpy as np
from hinh_khoi import *
from canh import luoi, soi, khop
R = np.random.RandomState; v = np.array
DA, DA2, THU, THU2, SO, SAM = '#b9774f', '#94573a', '#7d5236', '#4b2f22', '#d8c49a', '#241712'
LONG_THU = ('#5d3e2a', '#8a6241', '#3b261b')
def tua(tam, rx, ry, n, dai, r, seed=0, xoe=.5, day=.35, ho=0):
    """Vòng lông. ho: nửa góc để hở phía trước ngực."""
    g, ds = R(seed), []
    for i in range(n):
        t = g.uniform(ho - math.pi / 2, 1.5 * math.pi - ho); k = g.uniform(.86, 1.06); a = v([math.cos(t) * rx * k, math.sin(t) * ry * k, g.uniform(-1, 1) * dai * day]); l = dai * g.uniform(.7, 1.2); ra = v([math.cos(t), math.sin(t), 0]); b = a + ra * l * xoe + [0, 0, -l * .45]; c = b + ra * l * xoe * .3 + [g.normal() * l * .15, g.normal() * l * .15, -l * .6]
        ds.append((v([a, b, c]) + tam, [r * g.uniform(.8, 1.2), r * .85, r * .12]))
    return ds
def long_thu(cha, tam, rx, ry, n, dai, r, seed, xoe=.6, day=.35, ho=0):
    """Lông thú ba sắc độ cho có chiều sâu."""
    for i, m in enumerate(LONG_THU): soi(tua(v(tam) + [0, 0, .012 * (1 - i)], rx, ry, n // 3, dai * (1 - .1 * i), r, seed + i, xoe, day, ho), m, 'long', cha)
def cong_ong(p, r0, r1, mau, n=16, mu=.8):  # ống thuôn cong qua ba bốn điểm: sừng, ngà, vuốt
    p = v(p, float); t = np.linspace(0, len(p) - 1, n); q = np.stack([np.interp(t, range(len(p)), p[:, i]) for i in range(3)], 1)
    for _ in range(3): q[1:-1] = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4
    u = np.linspace(0, 1, n); return (q, r0 * (1 - u) ** mu + r1), mau
def sung(cha, kieu):
    """Sừng và mào của từng loại quân, nhìn bóng dáng là nhận ra."""
    S, X = '#cdb88e', '#3a2a20'
    def doi(p, r0, r1=.004, mau=S, n=16):
        for g in (-1, 1): (q, r), m = cong_ong(v(p) * [g, 1, 1], r0, r1, mau, n); soi([(q, r)], m, 'xuong', cha, tron=3)
    if kieu == 'bo': doi([[.11, .03, .13], [.27, .03, .15], [.36, -.02, .25], [.34, -.07, .40]], .058)
    elif kieu == 'cuu': doi([[.10, .04, .15], [.22, .10, .22], [.31, .10, .08], [.27, -.03, -.03], [.20, -.13, .01], [.24, -.16, .08]], .066, mau='#a8906a', n=26)
    elif kieu == 'gac':
        doi([[.08, .04, .15], [.17, .07, .30], [.21, .03, .46]], .030); doi([[.145, .06, .25], [.26, .0, .32]], .022); doi([[.19, .05, .36], [.30, .06, .46]], .020)
    elif kieu == 'nga': doi([[.10, -.10, -.06], [.17, -.22, -.09], [.18, -.31, .02], [.14, -.33, .13]], .040); doi([[.08, .05, .15], [.13, .10, .27], [.10, .10, .36]], .045, mau=X)
    elif kieu == 'mao':
        for i, a in enumerate(np.linspace(-.45, 1.9, 9)): d = v([0, math.sin(a - .3), math.cos(a - .3)]); o = v([0, .03, .04]) + d * .15; (q, r), _ = cong_ong([o, o + d * .13 + [0, .02, 0], o + d * (.27 - .012 * abs(i - 3)) + [0, .07, 0]], .034, .003, S); soi([(q, r)], 'phe' if i % 2 else SO, 'vai', cha)
    elif kieu == 'trum':
        f = khoet(.03, cau([0, .035, .035], [.205, .225, .225], THU), gop(.03, cau([0, -.14, -.02], [.145, .20, .17], THU), cau([0, -.02, -.20], [.17, .2, .14], THU)), SAM); luoi(*duc(gon(gop(.05, f, ong([0, .12, .20], [0, .30, .19], .075, .02, THU)), .008, 14, 3, .2), [-.25, -.24, -.2], [.25, .36, .32], .013), 'dathu', cha); doi([[.09, -.02, .22], [.13, -.03, .31], [.11, -.07, .37]], .030)
def dau_so(cha, kieu, step):
    """Đầu người đeo mặt nạ sọ thú: hốc mắt sâu cháy vàng, mõm dài, nanh, hàm vuông."""
    luoi(*duc(gop([.04, .03], cau([0, .01, .01], [.15, .16, .165], DA2), cau([0, -.075, -.115], [.098, .085, .062], DA), ong([-.05, -.115, -.125], [.05, -.115, -.125], .045, .045, DA)), [-.2, -.24, -.24], [.2, .22, .22], step), 'da', cha)
    f = gop([.04, .03, .03, .03, .02, .02], cau([0, -.02, .062], [.160, .165, .125], SO), ong([0, -.13, .02], [0, -.235, -.055], .070, .046, SO), ong([-.02, -.165, .072], [-.135, -.105, .108], .034, .030, SO), ong([.02, -.165, .072], [.135, -.105, .108], .034, .030, SO), ong([-.135, -.06, .0], [-.075, -.175, -.055], .034, .030, SO), ong([.135, -.06, .0], [.075, -.175, -.055], .034, .030, SO))
    for g in (-1, 1): f = khoet(.010, f, cau([g * .072, -.175, .020], [.046, .075, .031], SAM, quay(y=g * 22)), SAM); f = khoet(.006, f, cau([g * .019, -.275, -.035], [.013, .05, .024], SAM), SAM)
    f = to(f, lambda P: (((np.abs(P[:, 0]) < .020 + .1 * np.clip(P[:, 2] - .06, 0, 1)) & (P[:, 2] > .045) & (P[:, 1] < .05)) * 1., 'phe'))
    luoi(*duc(gon(f, .004, 22, 4, .16), [-.21, -.32, -.13], [.21, .17, .22], step * .62), 'xuong', cha)
    for g in (-1, 1):
        luoi(*duc(cau([g * .068, -.157, .018], [.026, .016, .015], '#ffb52e', quay(y=g * 22)), [g * .068 - .04, -.19, -.02], [g * .068 + .04, -.12, .05], .005), 'mat_lua', cha)
        soi([cong_ong([[g * .040, -.235, -.075], [g * .048, -.255, -.125], [g * .038, -.235, -.170]], .020, .002, SO, 8)[0]] + [cong_ong([[g * x, y, -.075], [g * x, y - .004, -.108]], .012, .002, SO, 5)[0] for x, y in ((.062, -.205), (.078, -.175))], SO, 'xuong', cha)
    if kieu not in ('trum',):
        g = R(4); ds = []
        for i in range(150): t = g.uniform(-1.8, 1.8); a = v([math.sin(t) * .145, .01 + math.cos(t) * .155, g.uniform(-.04, .10)]); h = v([math.sin(t) * .35, math.cos(t) * .5, 0]); l = g.uniform(.24, .36); ds.append((v([a, a + h * l * .5 - [0, 0, l * .4], a + h * l * .55 - [g.normal() * .03, 0, l]]), [.018, .020, .003]))
        soi(ds, SAM, 'long', cha)
    ds = [];  g = R(7)  # râu tết
    for i in range(34): a = v([g.uniform(-.08, .08), -.15 + g.uniform(-.02, .03), -.15]); ds.append((v([a, a + [0, -.03, -.06], v([a[0] * .35, -.165, -.27 - g.uniform(0, .05)])]), [.014, .013, .003]))
    soi(ds, SAM, 'long', cha); sung(cha, kieu)
def nguoi(cha, mau='phe', step=.012, kieu='bo', seed=0):
    J = {}; hong = J['hong'] = khop('hong', cha, (0, 0, .62)); hong.scale = [1.1, 1.1, 1.]; than = J['than'] = khop('than', hong, (0, 0, .04)); PHE = mau
    F = [cau([0, 0, .11], [.165, .125, .16], DA), cau([0, .015, .33], [.265, .165, .185], DA), ong([0, .01, .46], [0, -.03, .60], .105, .088, DA)]; k = [.05, .05]
    for g in (-1, 1):
        F += [cau([g * .195, .045, .27], [.090, .115, .17], DA, quay(y=g * -16)), ong([g * .05, .03, .56], [g * .30, .02, .47], .080, .085, DA), cau([g * .110, -.135, .385], [.122, .062, .083], DA, quay(y=g * 16))]; k += [.03, .04, .016]
        F += [cau([g * .048, -.118 + .012 * i * (i > 1), .25 - .068 * i], [.044, .030, .032], DA) for i in range(4)]; k += [.012] * 4
    than_ = gop(k, *F); s_ = lambda P: P[:, 0] * .62 + (P[:, 2] - .33) * .8
    def son(P):  # hai vạch sơn chiến trận chéo ngực, khe cơ tối
        d, c = than_(P); w = (np.abs(np.abs(s_(P) + .02) - .045) < .020) & (P[:, 1] < .02) & (P[:, 2] < .50) & (P[:, 2] > .16); return d, np.where(w[:, None], hx(PHE), c * (1 - .30 * np.clip((.22 - P[:, 2]) * 3, 0, 1))[:, None])
    luoi(*duc(son, [-.44, -.27, -.1], [.44, .26, .72], step), 'da', than)
    # Đai to khoá sọ, khố da ba lớp trước sau
    luoi(*duc(gon(lambda P: (np.maximum(np.abs(np.hypot(P[:, 0] / .20, P[:, 1] / .155) - 1) * .17 - .030, np.abs(P[:, 2] - .035) - .052), np.broadcast_to(hx(THU2), P.shape)), .004, 18, 2, .2), [-.28, -.24, -.05], [.28, .24, .13], step), 'dathu', than)
    kh = gop(.02, cau([0, -.20, .045], [.068, .045, .060], SO), ong([0, -.215, .01], [0, -.235, -.045], .042, .028, SO))
    for g in (-1, 1): kh = khoet(.005, kh, cau([g * .028, -.245, .040], [.018, .03, .017], SAM), SAM)
    luoi(*duc(kh, [-.1, -.3, -.1], [.1, -.12, .13], .008), 'xuong', than)
    def kho(P, sau=1):
        x, y, z = P.T; t = np.clip(-z / .34, 0, 1); y0 = sau * (-.17 - .06 * t); r = .125 * (1 - .12 * t); day_ = -.33 + .05 * np.abs(((x * 17 + 9.5) % 1) * 2 - 1); d = np.maximum.reduce([np.abs(y - y0 - .008 * np.sin(x * 40)) - .014, np.abs(x) - r, z - .02, day_ - z]); mep = (np.minimum(r - np.abs(x), z - day_) < .022)[:, None]; return d * .8, np.where(mep, hx(SO), hx(PHE))
    for sau in (1, -1): luoi(*duc(lambda P: kho(P, sau), [-.15, -.28, -.36], [.15, .28, .05], .010), 'vai', than)
    long_thu(than, (0, 0, .0), .185, .145, 240, .20, .017, seed + 20, .45, .1)
    # Khăn choàng lông trên vai và vòng nanh
    long_thu(than, (0, .025, .535), .245, .135, 420, .165, .0175, seed + 1, .85, .25, .95)
    soi([(v([[x, -.155 - .035 * (1 - abs(x) * 5), .445 - .06 * (1 - abs(x) * 5)], [x * 1.03, -.20, .385 - .06 * (1 - abs(x) * 5)], [x * 1.02, -.195, .335 - .06 * (1 - abs(x) * 5)]]), [.017, .015, .003]) for x in (-.13, -.08, -.028, .028, .08, .13)], SO, 'xuong', than)
    co = J['co'] = khop('co', than, (0, -.045, .575)); co.rotation_euler.x = math.radians(-7); dau = J['dau'] = khop('dau', co, (0, -.015, .185)); dau.scale = [1.12] * 3; dau_so(dau, kieu, step)
    for ten, g in (('p', -1), ('t', 1)):
        vai = J['vai_' + ten] = khop('vai', than, (g * .325, .01, .445)); luoi(*duc(gop([.03, .02, .02], cau([g * .012, 0, -.005], [.112, .112, .125], DA), ong([0, 0, -.04], [0, 0, -.21], .078, .066, DA), cau([0, -.038, -.125], [.066, .060, .082], DA), cau([0, .036, -.115], [.064, .058, .090], DA)), [-.17, -.17, -.3], [.17, .17, .15], step), 'da', vai)
        if g > 0:  # giáp vai trái bằng mai và ngà
            luoi(*duc(gon(khoet(.012, cau([.02, 0, .035], [.158, .158, .125], '#c9b186'), cau([-.01, 0, -.035], [.150, .150, .125], THU2), THU2), .006, 13, 5, .3), [-.17, -.18, -.1], [.2, .18, .18], step), 'xuong', vai)
            soi([cong_ong([[.02 + .10 * math.cos(a), .115 * math.sin(a), .10], [.02 + .19 * math.cos(a), .20 * math.sin(a), .17], [.02 + .20 * math.cos(a), .22 * math.sin(a), .27]], .036, .003, SO, 10)[0] for a in (-1.15, -.35, .5, 1.3)], SO, 'xuong', vai, tron=3)
        else: soi([(v([[math.cos(t) * .088, math.sin(t) * .092, -.115 - .006 * t] for t in np.linspace(0, 12.6, 40)]), [.013] * 40)], PHE, 'vai', vai)
        kh = J['khuyu_' + ten] = khop('khuyu', vai, (0, 0, -.21))
        tay = [ong([0, 0, .0], [0, 0, -.17], .072, .054, DA), cau([g * .014, .004, -.055], [.078, .076, .078], DA), cau([0, 0, -.228], [.066, .064, .062], DA)] + [ong([x, -.056, -.222], [x, -.040, -.272], .023, .022, DA) for x in (-.044, -.015, .015, .044)] + [ong([g * -.05, -.03, -.20], [g * -.022, -.076, -.232], .025, .021, DA)]
        luoi(*duc(gop([.02, .02] + [.008] * 5, *tay), [-.12, -.12, -.33], [.12, .12, .1], step * .85), 'da', kh)
        luoi(*duc(gon(ong([0, 0, -.075], [0, 0, -.165], .080, .068, THU2), .005, 20, 3, .2), [-.12, -.12, -.27], [.12, .12, .03], step), 'dathu', kh); soi([(v([[math.cos(t) * .080, math.sin(t) * .080, -.085 - t * .0045] for t in np.linspace(0, 18.8, 60)]), [.012] * 60)], PHE, 'vai', kh); long_thu(kh, (0, 0, -.045), .076, .076, 90, .075, .012, seed + 5, .6)
        J['ban_' + ten] = khop('ban', kh, (0, -.012, -.232))
        dui = J['dui_' + ten] = khop('dui', hong, (g * .125, 0, 0)); luoi(*duc(gop(.03, ong([0, 0, .0], [0, 0, -.26], .112, .076, DA2), cau([g * .02, -.03, -.12], [.092, .086, .125], DA2)), [-.16, -.17, -.37], [.16, .17, .14], step), 'da', dui)
        goi = J['goi_' + ten] = khop('goi', dui, (0, 0, -.28)); luoi(*duc(gon(gop([.03, .04], ong([0, 0, .01], [0, .01, -.24], .080, .070, THU2), cau([0, .03, -.09], [.082, .080, .095], THU2), cau([0, -.05, -.285], [.092, .150, .058], THU2)), .005, 20, 3, .2), [-.14, -.26, -.36], [.14, .16, .12], step), 'dathu', goi)
        luoi(*duc(gon(cau([0, -.060, .01], [.070, .045, .075], SO), .004, 20, 5, .2), [-.09, -.13, -.09], [.09, .01, .11], step * .8), 'xuong', goi); soi([cong_ong([[x, -.19, -.29], [x * 1.05, -.225, -.300], [x * 1.05, -.25, -.325]], .018, .003, SO, 6)[0] for x in (-.05, 0, .05)], SO, 'xuong', goi)
        long_thu(goi, (0, .0, -.05), .080, .080, 150, .11, .014, seed + 9, .55); soi([(v([[math.cos(t) * .080, math.sin(t) * .080 + .005, -.15 - t * .0065] for t in np.linspace(0, 12.6, 40)]), [.011] * 40)], '#a98558', 'long', goi)
    return J
