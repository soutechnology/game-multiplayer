"""Chiến binh vạm vỡ của game: vai, tay và vũ khí phóng đại, đeo mặt nạ sọ thú, mắt cháy.
nguoi() trả về các khớp để binh_chung diễn hoạt. Mặt nhìn về -y, tay phải ở -x."""
import math
import numpy as np
from hinh_khoi import *
from canh import luoi, soi, khop
from mathutils import Vector
import voc_linh, dau_rieng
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
BO_LONG = {'gi': ('#8a2f20', '#a5482c', '#451610'), 'nau': LONG_THU, 'xam': ('#5c5a66', '#8b8890', '#34323c'), 'den': ('#2f272a', '#51444a', '#1a1417'), 'trang': ('#a3947a', '#cbbc9c', '#6d5f4c'), 'hung': ('#7d3f22', '#a8623a', '#4a2416'), 'bun': ('#4d4a33', '#6d6843', '#2f2c20'), 'cat': ('#8f6d40', '#b8945c', '#5b4326'), 'bien': ('#35505c', '#5b7c86', '#1f3038')}
def soi_cong(ds, mau, cha, loai='xuong'): soi([cong_ong(p, r0, r1, mau, n)[0] for p, r0, r1, n in ds], mau, loai, cha, tron=3)
def sung(cha, kieu, S='#cdb88e'):
    """Sừng và mào của từng loại quân, nhìn bóng dáng là nhận ra."""
    X = '#3a2a20'
    def doi(p, r0, r1=.004, mau=S, n=16):
        soi_cong([(v(p) * [g, 1, 1], r0, r1, n) for g in (-1, 1)], mau, cha)
    if kieu == 'bo': doi([[.10, .03, .12], [.28, .05, .12], [.43, .0, .22], [.44, -.08, .42]], .074); doi([[.12, .03, .12], [.19, .04, .115]], .082, .070, X, 6)
    elif kieu == 'cuu': doi([[.09, .04, .15], [.23, .12, .25], [.36, .12, .09], [.33, -.03, -.07], [.23, -.16, -.02], [.27, -.22, .09]], .088, mau='#a8906a', n=28)
    elif kieu == 'gac':
        doi([[.07, .04, .15], [.19, .08, .32], [.27, .04, .56]], .036); doi([[.15, .06, .25], [.31, -.02, .33], [.35, -.06, .44]], .026); doi([[.22, .06, .39], [.37, .08, .50], [.40, .06, .62]], .024); doi([[.25, .05, .48], [.17, .04, .60]], .018)
    elif kieu == 'nga': doi([[.09, -.11, -.07], [.19, -.25, -.12], [.23, -.36, .02], [.18, -.37, .19]], .052); doi([[.08, .05, .15], [.15, .10, .28], [.12, .10, .40]], .048, mau=X)
    elif kieu == 'mao':
        for i, a in enumerate(np.linspace(-.55, 2.0, 11)): d = v([0, math.sin(a - .3), math.cos(a - .3)]); o = v([0, .03, .04]) + d * .14; l = .40 - .016 * abs(i - 4); (q, r), _ = cong_ong([o, o + d * l * .5 + [0, .02, 0], o + d * l + [0, .10, 0]], .040, .004, S); soi([(q, r)], 'phe' if i % 3 else SO, 'vai', cha)
    elif kieu == 'gai': doi([[.09, .02, .15], [.16, .06, .27], [.15, .14, .40]], .046, mau=X); doi([[.13, .04, .08], [.24, .09, .16], [.27, .17, .27]], .038, mau=X)
def mat_chay(cha, z=.018, y=-.157, x=.068, mau='#ffb52e', k=1.):
    for g in (-1, 1): luoi(*duc(cau([g * x, y, z], v([.028, .016, .015]) * k, mau, quay(y=g * 22)), [g * x - .05, y - .035, z - .04], [g * x + .05, y + .035, z + .04], .005), 'mat_lua', cha)
def toc(cha, mau=SAM, n=190, dai=(.26, .40), seed=4, goc=1.8):
    g = R(seed); ds = []
    for i in range(n): t = g.uniform(-goc, goc); a = v([math.sin(t) * .145, .01 + math.cos(t) * .155, g.uniform(-.04, .10)]); h = v([math.sin(t) * .35, math.cos(t) * .5, 0]); l = g.uniform(*dai); ds.append((v([a, a + h * l * .5 - [0, 0, l * .4], a + h * l * .55 - [g.normal() * .03, 0, l]]), [.018, .020, .003]))
    soi(ds, mau, 'long', cha)
def rau(cha, mau=SAM, n=44, dai=.12):
    ds = []; g = R(7)
    for i in range(n): a = v([g.uniform(-.085, .085), -.15 + g.uniform(-.02, .03), -.15]); ds.append((v([a, a + [0, -.03, -.06], v([a[0] * .35, -.165, -.15 - dai - g.uniform(0, .05)])]), [.015, .014, .003]))
    soi(ds, mau, 'long', cha)
def mat_toi(cha, step, mat='#ffb52e'):
    """Khuôn mặt chìm trong bóng mũ, chỉ còn hai mắt cháy."""
    luoi(*duc(cau([0, .02, .0], [.145, .150, .165], '#120c0d'), [-.2, -.2, -.2], [.2, .2, .2], step), 'vai', cha); mat_chay(cha, .012, -.128, .058, mat, 1.15)
def trum(mau, ro=(.150, .19, .155)):
    """Mũ trùm: vỏ rỗng hở mặt."""
    return khoet(.02, cau([0, .035, .035], [.205, .225, .225], mau), gop(.03, cau([0, -.15, -.01], ro, mau), cau([0, -.02, -.22], [.17, .2, .14], mau)), SAM)
def dau_so(cha, kieu, step, long='nau', so=SO, mat='#ffb52e', da=(DA, DA2)):
    """Đầu người. Kiểu có sừng đeo mặt nạ sọ thú: hốc mắt sâu cháy vàng, mõm dài, nanh. Kiểu khác có mũ riêng."""
    L = BO_LONG[long]; DA, DA2 = da
    if kieu in dau_rieng.DAU: dau_rieng.DAU[kieu](cha, da, L); return
    if kieu == 'soi':  # trùm da sói: mõm sói che trán, tai dựng, răng trên trước mặt
        mat_toi(cha, step, mat); luoi(*duc(gop([.03], cau([0, -.085, -.10], [.092, .075, .06], DA), ong([-.045, -.115, -.12], [.045, -.115, -.12], .042, .042, DA)), [-.16, -.22, -.2], [.16, .03, -.02], step), 'da', cha)
        f = gop([.05, .04, .02, .02], trum(L[0]), ong([0, -.06, .205], [0, -.33, .130], .125, .062, L[0]), cau([0, -.375, .130], [.042, .035, .034], '#161012'), ong([-.03, -.17, .235], [-.12, -.05, .235], .032, .03, L[2]), ong([.03, -.17, .235], [.12, -.05, .235], .032, .03, L[2]))
        f = to(f, lambda P: (((np.abs(P[:, 0]) < .028) & (P[:, 2] > .17) & (P[:, 1] > -.31) & (P[:, 1] < .12)) * 1., 'phe')); luoi(*duc(gon(f, .008, 16, 3, .25), [-.27, -.45, -.22], [.27, .32, .36], .012), 'dathu', cha)
        for g in (-1, 1): luoi(*duc(gop(.01, ong([g * .125, .03, .20], [g * .185, .06, .40], .062, .006, L[0]), ong([g * .125, -.01, .23], [g * .175, .02, .34], .030, .006, '#c08a6a')), [min(g * .04, g * .26), -.08, .12], [max(g * .04, g * .26), .14, .43], .010), 'dathu', cha)
        mat_chay(cha, .215, -.195, .078, '#ff7a1e', .8); soi_cong([([[g * x, y, .10], [g * x * 1.02, y - .01, .10 - l]], .015, .002, 5) for g in (-1, 1) for x, y, l in ((.030, -.365, .10), (.055, -.30, .055), (.075, -.235, .065), (.100, -.17, .06))], '#efe3c4', cha)
        for i, m in enumerate(L): soi(tua(v([0, .05, .03 + .03 * i]), .185, .20, 80, .20, .017, 31 + i, .5, .5, .75), m, 'long', cha)
        rau(cha); return
    if kieu == 'dan':  # đầu trần: tóc búi, băng trán màu phe, râu rậm, mặt chìm dưới gờ mày
        f = gop([.04, .03, .03, .02, .02], cau([0, .01, .01], [.150, .162, .172], DA), cau([0, -.085, -.095], [.105, .085, .075], DA), ong([-.085, -.140, .048], [.085, -.140, .048], .024, .024, DA2), ong([0, -.165, .04], [0, -.205, -.025], .022, .036, DA2), cau([0, .02, -.02], [.172, .05, .05], DA)); f = to(f, lambda P: (((P[:, 2] > .092) & (P[:, 2] < .140)) * 1., 'phe'))
        for g in (-1, 1): f = khoet(.008, f, cau([g * .062, -.175, .018], [.036, .035, .020], SAM), SAM)
        luoi(*duc(f, [-.21, -.27, -.2], [.21, .22, .22], step * .8), 'da', cha)
        for g in (-1, 1): luoi(*duc(cau([g * .060, -.142, .018], [.016, .014, .012], '#e9dcc0'), [g * .06 - .03, -.17, -.01], [g * .06 + .03, -.12, .045], .004), 'mat', cha)
        toc(cha, SAM, 200, (.14, .24)); g = R(12); luoi(*duc(gop(.03, cau([0, .02, .10], [.145, .150, .095], SAM), cau([0, .09, .21], [.062, .062, .055], SAM)), [-.18, -.16, .02], [.18, .2, .3], .011), 'long', cha); soi([(v([[0, .09, .20], [g.normal() * .05, .20, .22], [g.normal() * .08, .27, .06 + g.normal() * .04]]), [.024, .022, .004]) for _ in range(16)], SAM, 'long', cha); rau(cha, SAM, 60, .10); return
    if kieu == 'khan':  # khăn quấn kín, khe mắt hẹp, gai sừng bọ cạp
        mat_toi(cha, step, mat); K = '#a07b46'
        def f(P): d, c = gop(.03, cau([0, .02, .06], [.185, .195, .19], K), cau([0, -.05, -.10], [.150, .150, .115], K))(P); w = np.abs(np.sin((P[:, 2] + .35 * P[:, 0] * np.sign(P[:, 1] + .02) + .1 * P[:, 1]) * 44)); k = np.clip(1 - w * 2.6, 0, 1)[:, None]; ph = ((P[:, 2] > .075) & (P[:, 2] < .150))[:, None]; c = np.where(ph, hx('phe'), c * (1 - .6 * k)); return d - .012 * w ** .5, c
        f = khoet(.010, f, hop([0, -.19, .015], [.125, .09, .030], .02, SAM), SAM); luoi(*duc(f, [-.24, -.27, -.25], [.24, .26, .29], .010), 'vai', cha)
        soi_cong([([[0, -.12, .21], [0, -.24, .33], [0, -.22, .50]], .048, .004, 14)] + [([[g * .12, -.02, .20], [g * .24, -.05, .29], [g * .26, -.10, .42]], .038, .004, 12) for g in (-1, 1)], '#4b3324', cha)
        soi([(v([[x, .17, .02], [x * 1.4, .30, -.10], [x * 1.8, .34, -.36 - .06 * i]]), [.030, .040, .022]) for i, x in enumerate((-.09, -.03, .04, .10))], 'phe', 'vai', cha); return
    if kieu == 'ca':  # hàm cá dữ ngoạm quanh mặt, vây dựng trên đỉnh
        mat_toi(cha, step, mat); C, C2 = '#3f5a66', '#a9b4ac'
        f = gop([.05, .02], trum(C, (.155, .20, .165)), ong([0, -.02, .20], [0, -.30, .235], .135, .040, C), cau([0, -.10, -.165], [.150, .135, .050], C2)); f = khoet(.02, f, cau([0, -.10, -.105], [.120, .105, .05], C2), '#5a2226')
        f2 = to(f, lambda P: ((P[:, 2] < .10 - .2 * P[:, 1] - .22) * 1., C2)); f2 = to(f2, lambda P: (((np.abs(np.abs(P[:, 0]) - .075) < .020) & (P[:, 2] > .18)) * 1., 'phe'))
        luoi(*duc(gon(f2, .004, 24, 3, .15), [-.26, -.38, -.25], [.26, .30, .36], .011), 'mai', cha); luoi(*duc(gop(.03, ong([0, .06, .22], [0, .26, .50], .05, .008, C), ong([0, .16, .20], [0, .26, .48], .05, .008, C), ong([0, .20, .12], [0, .30, .30], .04, .008, C)), [-.08, -.02, .08], [.08, .33, .54], .010), 'mai', cha)
        rang = [([[math.sin(a) * .150, -.02 - math.cos(a) * .165, .135], [math.sin(a) * .145, -.03 - math.cos(a) * .180, .055]], .022, .002, 5) for a in np.linspace(-1.35, 1.35, 9)] + [([[math.sin(a) * .135, -.10 - math.cos(a) * .115, -.135], [math.sin(a) * .135, -.10 - math.cos(a) * .125, -.070]], .018, .002, 5) for a in np.linspace(-1.3, 1.3, 7)]
        soi_cong(rang, '#efe3c4', cha); mat_chay(cha, .215, -.13, .125, '#ff7a1e', .7); return
    if kieu == 'oc':  # mũ vỏ ốc xoắn nhọn như ngọn giáo, gai quanh vành
        mat_toi(cha, step, mat); a, b = v([0, .0, .06]), v([0, .22, .62]); d_ = (b - a) / np.linalg.norm(b - a); C, C2 = '#a07c50', '#40302a'
        def f(P):
            h = (P - a) @ d_; r = np.linalg.norm(P - a - h[:, None] * d_, axis=1); L_ = np.linalg.norm(b - a); t = np.clip(h / L_, 0, 1); ang = np.arctan2(P[:, 0], P[:, 1]); w = np.abs(np.sin(t * 15 + ang / 2)); R0 = .215 * (1 - t) ** .85 + .006; d, c = trum(C)(P); e = np.maximum((r - R0 - .022 * w * (1 - t)) * .8, np.maximum(-h + .02, h - L_)); k = np.clip(1 - w * 2.4, 0, 1)[:, None]; k0 = np.clip(.5 + .5 * (d - e) / .03, 0, 1); q = d * (1 - k0) + e * k0 - .03 * k0 * (1 - k0); c2 = hx(C) * (1 - t[:, None]) + hx('#b9a98c') * t[:, None]; c2 = c2 * (1 - k) + hx(C2) * k; ph = ((t > .28) & (t < .42))[:, None]; c2 = np.where(ph, hx('phe'), c2); return q, np.where((k0 > .5)[:, None], c2, c)
        luoi(*duc(khoet(.012, f, cau([0, -.17, -.02], [.125, .14, .125], C), SAM), [-.28, -.28, -.22], [.28, .34, .70], .012), 'vo', cha)
        soi_cong([([[math.sin(t) * .20, .03 - math.cos(t) * .21, .10], [math.sin(t) * .29, .03 - math.cos(t) * .30, .13], [math.sin(t) * .33, .03 - math.cos(t) * .34, .23]], .032, .003, 9) for t in (-2.4, -1.7, -1.0, -.4, .4, 1.0, 1.7, 2.4)], '#d8c49a', cha); return
    if kieu in ('bong', 'bien'):  # mũ trùm sâu; 'bien' là tư tế biển sâu, mắt xanh nước cổ
        B = kieu == 'bien'; mat_toi(cha, step, '#4ff0e2' if B else mat); f = gon(gop(.06, trum('phe' if B else L[0]), ong([0, .10, .18], [0, .30, .22], .11, .02, 'phe' if B else L[0])), .006, 13, 3, .2 if not B else 0)
        luoi(*duc(f, [-.25, -.24, -.24], [.25, .36, .34], .012), 'vai', cha)
        if B:
            for g in (-1, 1): soi_cong([([[g * .10, -.06, .22], [g * .22, -.05, .40], [g * .20, -.01, .66]], .040, .004, 14), ([[g * .17, -.05, .33], [g * .33, -.08, .42], [g * .36, -.08, .54]], .026, .003, 10), ([[g * .04, -.13, .23], [g * .07, -.17, .38], [g * .04, -.14, .52]], .028, .003, 10)], '#8fa39c', cha)
            soi([(v([[x, -.13, -.09], [x * 1.3, -.20, -.22], [x * 1.1 + .03 * (i % 2), -.19, -.36 - .05 * (i % 3)]]), [.022, .018, .004]) for i, x in enumerate(np.linspace(-.10, .10, 7))], '#2c5a5c', 'mai', cha)
            for g in (-1, 1): luoi(*duc(cau([g * .20, -.01, .68], .030, '#4ff0e2'), [g * .20 - .05, -.06, .63], [g * .20 + .05, .04, .73], .008), 'mat_lua', cha)
        return
    luoi(*duc(gop([.04, .03], cau([0, .01, .01], [.15, .16, .165], DA2), cau([0, -.075, -.115], [.098, .085, .062], DA), ong([-.05, -.115, -.125], [.05, -.115, -.125], .045, .045, DA)), [-.2, -.24, -.24], [.2, .22, .22], step), 'da', cha)
    chim = kieu == 'mo'
    f = gop([.04, .03, .03, .03, .02, .02], cau([0, -.02, .062], [.160, .165, .125], so), ong([0, -.13, .02], [0, -.235, -.055], .070, .046, so), ong([-.02, -.165, .072], [-.135, -.105, .108], .034, .030, so), ong([.02, -.165, .072], [.135, -.105, .108], .034, .030, so), ong([-.135, -.06, .0], [-.075, -.175, -.055], .034, .030, so), ong([.135, -.06, .0], [.075, -.175, -.055], .034, .030, so))
    if chim: f = gop([.03, .02], f, ong([0, -.20, .0], [0, -.40, -.09], .062, .038, so), ong([0, -.40, -.09], [0, -.52, -.24], .038, .006, '#5b4630'))
    for g in (-1, 1):
        f = khoet(.010, f, cau([g * .072, -.175, .020], [.046, .075, .031], SAM, quay(y=g * 22)), SAM)
        if not chim: f = khoet(.006, f, cau([g * .019, -.275, -.035], [.013, .05, .024], SAM), SAM)
    f = to(f, lambda P: (((np.abs(P[:, 0]) < .030 + .16 * np.clip(P[:, 2] - .06, 0, 1)) & (P[:, 2] > .045) & (P[:, 1] < .05)) * 1., 'phe'))
    luoi(*duc(gon(f, .004, 22, 4, .16), [-.21, -.55 if chim else -.32, -.27 if chim else -.13], [.21, .17, .22], step * .62), 'xuong', cha); mat_chay(cha, mau=mat, k=1.1)
    if not chim: soi_cong([([[g * .040, -.235, -.075], [g * .048, -.255, -.125], [g * .038, -.235, -.170]], .020, .002, 8) for g in (-1, 1)] + [([[g * x, y, -.075], [g * x, y - .004, -.108]], .012, .002, 5) for g in (-1, 1) for x, y in ((.062, -.205), (.078, -.175))], so, cha)
    toc(cha, SAM if long != 'trang' else '#8f836e'); rau(cha)
    if chim:  # chùm lông gáy của chim lội
        g = R(9); soi([(v([[g.normal() * .05, .06, .17], [g.normal() * .08, .22, .26 + g.normal() * .04], [g.normal() * .12, .42, .22 + g.normal() * .08]]), [.020, .022, .004]) for i in range(26)], L[1], 'long', cha); soi([(v([[x, .05, .18], [x * 2, .25, .32], [x * 3, .50, .30]]), [.022, .026, .004]) for x in (-.05, 0, .05)], 'phe', 'vai', cha)
    sung(cha, kieu)
def choang(cha, dai=.92, rong=.30, long='nau'):
    """Áo choàng rách màu phe sau lưng. Khớp trả về để diễn cho tà áo bay."""
    o = khop('choang', cha, (0, .17, .50)); o.rotation_euler.x = math.radians(8)
    def f(P):
        x, y, z = P.T; t = np.clip(-z / dai, 0, 1); r = rong * (1 + .45 * t); d1 = dai * (.80 + .20 * np.abs(((x * 7 + 9.3) % 1) * 2 - 1)); y0 = .035 + .10 * t * t + .030 * np.sin(x * 26) * t - .55 * x * x * (1 - t); d = np.maximum.reduce([np.abs(y - y0) - .015, np.abs(x) - r, z - .02, -d1 - z]); mep = (np.minimum(r - np.abs(x), z + d1) < .030)[:, None]; return d * .7, np.where(mep, hx('#4b2f22'), hx('phe') * 1.)
    luoi(*duc(f, [-rong * 1.6, -.15, -dai - .03], [rong * 1.6, .26, .05], .013), 'vai', o); return o
def nguoi(cha, mau='phe', step=.012, kieu='bo', seed=0, long='nau', da=(DA, DA2), so=SO, to_=1., choang_=False, giap=1, mat='#ffb52e', dau_to=1.02, don=False, voc=None, ngoi=False):
    """to_: người to hay gọn; giap: số vai mang giáp mai ngà (0, 1, 2); don: dân thường, bỏ khăn lông, sọ và nanh. voc: tên hoặc bộ số vóc dáng trong voc_linh; ngoi: đang cưỡi hay chèo, giữ hông đúng chỗ ngồi."""
    DA, DA2 = da; L = BO_LONG[long]; Q = voc_linh.day_du(voc) if voc else {**voc_linh.MAC, 'to': to_, 'dau': dau_to / (.5 + .5 * to_)}; net, NU = Q['net'], Q['nu']
    def lt(cha, tam, rx, ry, n, dai, r, sd, xoe=.6, day=.35, ho=0):
        for i, m in enumerate(L): soi(tua(v(tam) + [0, 0, .012 * (1 - i)], rx, ry, n // 3, dai * (1 - .1 * i), r, sd + i, xoe, day, ho), m, 'long', cha)
    J = {'voc': Q}; be = J['be'] = khop('be', cha); hong = J['hong'] = khop('hong', be, (0, 0, .62)); than = J['than'] = khop('than', hong, (0, 0, .04)); J['tay'] = khop('tay', than); PHE = mau
    m = .45 + .55 * net; F = [cau([0, 0, .11], [.180, .140, .16], DA), cau([0, .02, .34], [.320, .200 * (.8 + .2 * net), .195], DA), ong([0, .0, .48], [0, -.07, .60], .130 - .03 * NU, .100 - .025 * NU, DA)]; k = [.05, .05]
    for g in (-1, 1):
        F += [cau([g * .235, .05, .28], [.105 * m, .130 * m, .19], DA, quay(y=g * -18)), ong([g * .05, .04, .59 - .05 * (1 - net)], [g * .36, .02, .50], .060 + .040 * net, .075 + .030 * net, DA)]; k += [.03, .04]
        if NU: F += [cau([g * .125, -.160, .365], [.128, .100, .105], DA, quay(y=g * 10))]; k += [.022]
        else: F += [cau([g * .135, -.160 + .02 * (1 - net), .400 - .03 * (1 - net)], [.148, .075 * m, .100], DA, quay(y=g * 16))]; k += [.014 + .02 * (1 - net)]
        if net > .4: F += [cau([g * .052, -.130 + .012 * i * (i > 1), .255 - .070 * i], [.048, .032 * m, .034], DA) for i in range(4)]; k += [.010] * 4
    than_ = gop(k, *F)
    def son(P):  # hai vạch sơn chiến trận chéo ngực, khe cơ tối
        d, c = than_(P); w = dau_rieng.son_minh(Q['son'], P); k_ = np.clip(np.sin(P[:, 0] * 13 + 9 * nhieu(P, 5, 7)) * 5 - 4.2, 0, 1)[:, None] if Q['nut'] else None; c = c if k_ is None else np.array(c) * (1 - k_) + hx('#ff7a1e') * k_; c = c * (1 - .30 * np.clip((.22 - P[:, 2]) * 3, 0, 1))[:, None]
        if NU: ao = np.abs(P[:, 2] - .355 - .04 * np.abs(P[:, 0])) < .095; return d - .012 * ao, np.where(ao[:, None], hx(PHE), c)
        return d, np.where(w[:, None], hx(PHE), c)
    luoi(*duc(son, [-.54, -.33, -.1], [.54, .32, .75], step * 1.1), 'da', than)
    # Đai to khoá sọ, khố dài màu phe trước sau
    luoi(*duc(gon(lambda P: (np.maximum(np.abs(np.hypot(P[:, 0] / .22, P[:, 1] / .175) - 1) * .19 - .034, np.abs(P[:, 2] - .035) - .058), np.broadcast_to(hx(THU2), P.shape)), .004, 18, 2, .2), [-.31, -.27, -.05], [.31, .27, .13], step), 'dathu', than)
    kh = gop(.02, cau([0, -.225, .045], [.080, .048, .070], SO), ong([0, -.24, .01], [0, -.26, -.055], .050, .032, SO))
    for g in (-1, 1): kh = khoet(.005, kh, cau([g * .032, -.275, .040], [.021, .03, .020], SAM), SAM)
    if not don and Q['khoa']: luoi(*duc(kh, [-.12, -.33, -.12], [.12, -.14, .14], .008), 'xuong', than)
    def kho(P, sau=1):
        x, y, z = P.T; t = np.clip(-z / .38, 0, 1); y0 = sau * (-.19 - .08 * t); r = .150 * (1 - .08 * t); day_ = -.38 + .06 * np.abs(((x * 13 + 9.5) % 1) * 2 - 1); d = np.maximum.reduce([np.abs(y - y0 - .008 * np.sin(x * 40)) - .014, np.abs(x) - r, z - .02, day_ - z]); mep = (np.minimum(r - np.abs(x), z - day_) < .020)[:, None]; return d * .8, np.where(mep, hx(SO), hx(PHE))
    def vay(P):  # váy lá da quấn quanh hông, từng dải
        x, y, z = P.T; a = np.arctan2(y / .8, x); t = np.clip((.02 - z) / .36, 0, 1); d1 = -.30 + .05 * np.abs(np.sin(a * 9)); d = np.maximum.reduce([np.abs(np.hypot(x, y / .82) - .215 - .10 * t - .010 * np.sin(a * 18)) - .014, z - .03, d1 - z]); mep = (z - d1 < .028)[:, None]; return d * .7, np.where(mep, hx(SO), hx(PHE) * 1.)
    if Q['vat'] == 'vay': luoi(*duc(vay, [-.36, -.30, -.34], [.36, .30, .06], .011), 'vai', than)
    if Q['vat'] == 'ngan': luoi(*duc(gon(lambda P: (lambda d, c: (np.maximum(d, -.27 + .04 * np.abs(np.sin(P[:, 0] * 30)) - P[:, 2]), c))(*kho(P, 1)), .002, 20, 2, 0), [-.18, -.32, -.30], [.18, -.10, .05], .010), 'vai', than)
    for sau in ((1, -1) if Q['vat'] in ('kho', 'dai') else ()): luoi(*duc(lambda P: kho(P, sau), [-.18, -.32, -.41], [.18, .32, .05], .010), 'vai', than)
    if Q['longh']: lt(than, (0, 0, .0), .205, .165, int(270 * Q['longh']), .21 * (.4 + .6 * Q['longh']), .018, seed + 20, .45, .1)
    # Khăn choàng lông trên vai và vòng nanh
    kh_ = Q['khan']
    if not don and kh_: lt(than, (0, .035, .565), .315, .165, int(480 * min(1, .35 + .65 * kh_)), .20 * (.35 + .65 * kh_), .0195, seed + 1, .85, .25, .85)
    if not don and Q['nanh']: soi([(v([[x, -.195 - .035 * (1 - abs(x) * 5), .47 - .06 * (1 - abs(x) * 5)], [x * 1.03, -.24, .40 - .06 * (1 - abs(x) * 5)], [x * 1.02, -.235, .335 - .06 * (1 - abs(x) * 5)]]), [.020, .018, .003]) for x in (-.15, -.09, -.03, .03, .09, .15)], SO, 'xuong', than)
    for m in Q['mac']: o_ = dau_rieng.MAC_DO[m](than); J.update({m: o_} if o_ else {})
    if choang_: J['choang'] = choang(than)
    co = J['co'] = khop('co', than, (0, -.105, .565)); co.rotation_euler.x = math.radians(-4); dau = J['dau'] = khop('dau', co, (0, -.02, .175)); dau_so(dau, kieu, step, long, so, mat, da)
    for ten, g in (('p', -1), ('t', 1)):
        vai = J['vai_' + ten] = khop('vai', than, (g * .400, .01, .465)); luoi(*duc(gop([.03, .02, .02], cau([g * .012, 0, .0], [.142, .140, .150], DA), ong([0, 0, -.05], [0, 0, -.235], .098, .080, DA), cau([0, -.045, -.150], [.082, .076, .095], DA), cau([0, .045, -.135], [.080, .072, .102], DA)), [-.20, -.20, -.36], [.20, .20, .19], step), 'da', vai)
        if giap > (g < 0) and Q['giapv'] != 'gai':
            if Q['giapv'] == 'da': [luoi(*duc(gon(khoet(.01, cau([g * (.03 + .035 * i), 0, .05 - .075 * i], [.175, .185, .115], ('#6b4630', '#54352a')[i % 2]), cau([g * (.0 + .035 * i), 0, -.03 - .075 * i], [.170, .180, .115], '#3a2420'), '#3a2420'), .007, 14, 5 + i, .3), [-.30, -.23, -.26], [.30, .23, .20], step), 'dathu', vai) for i in range(3)]; soi([(v([[g * .03 + math.cos(t) * .150, math.sin(t) * .160, .10] for t in np.linspace(0, 6.3, 30)]), [.018] * 30)], PHE, 'vai', vai)
            else: luoi(*duc(gon(gop([.012] * 3, hop([g * .04, 0, .09], [.150, .160, .055], .04, '#6a6c80'), hop([g * .09, -.04, .165], [.090, .095, .045], .03, '#7d7f92'), hop([g * -.02, .07, .16], [.080, .080, .040], .03, '#5b5d70'), hop([g * .15, .03, .02], [.060, .120, .070], .03, '#5b5d70')), .012, 11, 4, .3), [-.26, -.24, -.10], [.26, .24, .26], step), 'da_tang', vai)
        elif giap > (g < 0):  # giáp vai bằng mai và ngà
            luoi(*duc(gon(khoet(.012, cau([g * .025, 0, .045], [.192, .188, .145], '#b59c72'), cau([g * -.01, 0, -.04], [.182, .178, .145], THU2), THU2), .008, 13, 5, .3), [-.23, -.22, -.12], [.23, .22, .22], step), 'xuong', vai)
            soi_cong([([[g * (.02 + .12 * math.cos(a)), .135 * math.sin(a), .13], [g * (.02 + .23 * math.cos(a)), .24 * math.sin(a), .22], [g * (.02 + .24 * math.cos(a)), .26 * math.sin(a), .36]], .046, .003, 10) for a in (-1.15, -.35, .5, 1.3)], SO, vai)
        else: soi([(v([[math.cos(t) * .106, math.sin(t) * .112, -.140 - .007 * t] for t in np.linspace(0, 12.6, 40)]), [.016] * 40)], PHE, 'vai', vai)
        kh = J['khuyu_' + ten] = khop('khuyu', vai, (0, 0, -.235))
        tay = [ong([0, 0, .0], [0, 0, -.18], .088, .066, DA), cau([g * .016, .004, -.065], [.098, .094, .092], DA), cau([0, 0, -.250], [.084, .080, .076], DA)] + [ong([x, -.070, -.242], [x, -.050, -.302], .028, .027, DA) for x in (-.056, -.019, .019, .056)] + [ong([g * -.062, -.036, -.22], [g * -.028, -.092, -.256], .030, .026, DA)]
        luoi(*duc(gop([.02, .02] + [.008] * 5, *tay), [-.14, -.15, -.37], [.14, .14, .12], step * .85), 'da', kh)
        luoi(*duc(gon(ong([0, 0, -.085], [0, 0, -.180], .098, .083, THU2), .005, 20, 3, .2), [-.14, -.14, -.30], [.14, .14, .04], step), 'dathu', kh); soi([(v([[math.cos(t) * .098, math.sin(t) * .098, -.095 - t * .0048] for t in np.linspace(0, 18.8, 60)]), [.0135] * 60)], PHE, 'vai', kh); lt(kh, (0, 0, -.045), .092, .092, 100, .09, .014, seed + 5, .6)
        J['ban_' + ten] = khop('ban', kh, (0, -.014, -.255))
        dui = J['dui_' + ten] = khop('dui', hong, (g * .145, 0, 0)); luoi(*duc(gop(.03, ong([0, 0, .0], [0, 0, -.26], .130, .088, DA2), cau([g * .02, -.03, -.12], [.108, .100, .130], DA2)), [-.18, -.19, -.38], [.18, .19, .16], step), 'da', dui)
        goi = J['goi_' + ten] = khop('goi', dui, (0, 0, -.28))
        if not Q['ung']:  # chân trần quấn dây màu phe
            luoi(*duc(gop([.03, .03, .03, .01, .01], ong([0, 0, .01], [0, .01, -.27], .088, .058, DA2), cau([g * .012, .040, -.11], [.074, .070, .100], DA2), cau([0, -.055, .0], [.060, .045, .060], DA2), cau([0, -.050, -.300], [.080, .150, .042], DA2), *[cau([x, -.185, -.312], [.024, .045, .026], DA2) for x in (-.045, .010)]), [-.16, -.29, -.36], [.16, .18, .13], step), 'da', goi); soi([(v([[math.cos(t) * .084, .012 + math.sin(t) * .084, -.12 - t * .0062] for t in np.linspace(0, 18.8, 60)]), [.0135] * 60)], PHE, 'vai', goi); continue
        luoi(*duc(gon(gop([.03, .04], ong([0, 0, .01], [0, .01, -.24], .092, .082, THU2), cau([0, .03, -.09], [.094, .092, .100], THU2), cau([0, -.055, -.285], [.108, .170, .058], THU2)), .005, 20, 3, .2), [-.16, -.29, -.36], [.16, .18, .13], step), 'dathu', goi)
        if not don: luoi(*duc(gon(cau([0, -.070, .01], [.082, .050, .088], SO), .004, 20, 5, .2), [-.11, -.15, -.11], [.11, .01, .13], step * .8), 'xuong', goi); soi_cong([([[x, -.21, -.29], [x * 1.05, -.25, -.300], [x * 1.05, -.28, -.325]], .022, .003, 6) for x in (-.06, 0, .06)], SO, goi)
        lt(goi, (0, .0, -.05), .092, .092, 160, .125 * (.4 + .6 * Q['longh']), .015, seed + 9, .55)
    voc_linh.dat_khop(J, Vector); voc_linh.bop(J)
    if ngoi: be.location.z = .62 * (1 - be.scale.z)
    return J
