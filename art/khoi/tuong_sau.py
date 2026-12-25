"""Sáu tướng chiêu mộ: Lam Trúc Vĩ, Hồ Nê Sinh, Trịnh Bạch Lãng, Quách Mai, Cát Thâm, Vọng Triều."""
import numpy as np, math
from hinh_khoi import *
from canh import luoi, soi, khop
from nhan_vat import tua, R, DATHU, DATHU2, DAY, XUONG, GO
from binh_chung import la, huong, coc_nhon, moc_xuong
from tuong_tre import than_tuong, dau_tuong, mai_toc, mai_truoc, soi_toc, v, rad
def chum_toc(dau, mau, lo=(-.17, -.17, .095), hi=(.17, .26, .27)):
    """Lớp tóc sát da đầu, để không hở da giữa các sợi."""
    luoi(*duc(gon(cau([0, .045, .055], [.160, .178, .192], mau), .004, 30, 2, .25), lo, hi, .008), 'long', dau)
def toc_om(dau, mau, n=170, seed=1, r0=.0095, ve=(.02, .16, .2), z0=.10):
    """Tóc chải từ viền trán, gom về điểm ve phía sau đầu."""
    r = R(seed)
    for m in mau:
        ds = []
        for t in r.uniform(-2.5, 2.5, n // len(mau)):
            a = v([math.sin(t) * .152, .035 - math.cos(t) * .180, z0 + r.uniform(-.012, .012) - .10 * (abs(t) > 1.3) * r.uniform(0, 1)]); e = v(ve) + r.normal(size=3) * .012; g = (a + e) / 2; o = g - v([0, .04, .04]); g = v([0, .04, .04]) + o / np.linalg.norm(o) * .198; ds.append((v([a, a * .55 + g * .45 + [0, 0, .025], g, e]), [r0 * .5, r0, r0, r0 * .8]))
        soi_toc(dau, ds, m)
def vong_day(cha, p, r, n, dz=.012, day=.006, mau=DAY): soi([(v([[math.cos(t) * r, math.sin(t) * r, dz * t / 6.28] for t in np.linspace(0, 6.28 * n, 14 * n)]) + v(p), [day] * (14 * n))], mau, 'long', cha)
def vet_ma(ben, mau, dz=-.032, n=2):
    def ve(P):
        x, y, z = P.T; ax = np.abs(x); w = np.zeros(len(P))
        for i in range(n): w = np.maximum(w, np.clip(.5 - np.maximum(np.abs(z - dz + i * .019 - (ax - .075) * .35) - .0052, np.maximum(.060 - ax, ax - .112 + i * .012)) / .004, 0, 1) * (y < 0) * (x * ben >= 0 if ben else 1))
        return w, mau
    return ve
def lam_truc_vi(cha):
    D, D2, C, T = '#e3b08a', '#c68b66', '#3f9a62', ['#262430', '#34313f']
    def ao(P): x, y, z = P.T; return ((z - .40 + (x + .05) * .95 > 0) & (x < .16) | (x < -.14)) * 1., C
    than = than_tuong(cha, D, '#c39561', ao, w=.27); dau = dau_tuong(than, D, D2, '#3f9158', T[0], cam=.058, ham=.090, xoay=(1, 0, 10), nu=True, ve=vet_ma(-1, C, n=3), moi='#b25f58', day_may=.9, cuoi=.007)
    chum_toc(dau, T[0]); toc_om(dau, T, 260, 2, .010, (0, .07, .262))
    luoi(*duc(gon(gop(.02, cau([0, .07, .32], [.080, .080, .072], T[0]), cau([.02, .06, .372], [.045, .045, .032], T[0])), .004, 40, 3, .3), [-.11, -.04, .22], [.11, .18, .44], .007), 'long', dau); vong_day(dau, (0, .068, .262), .062, 3, .012, .009, C)
    soi([(v([[-.19, .03, .285], [0, .05, .32], [.17, .06, .36]]), [.010, .010, .007])], XUONG, 'xuong', dau); la(dau, (.165, .06, .355), (.9, -.1, .45), .13, '#a5cf63', .6, .008); la(dau, (.165, .06, .355), (.6, -.3, -.5), .09, '#86b558', .6, .008)
    for g in (-1, 1): soi_toc(dau, [(v([[g * .135, -.085, .10], [g * .150, -.115, .03], [g * .140, -.11, -.05 - .015 * i]]) + R(i).normal(size=3) * .005, [.007, .008, .001]) for i in range(3)], T[1])
    for i, (x, a, h) in enumerate(((-.42, 9, .98), (-.335, 4, .88), (.33, -4, .94), (.42, -9, 1.04), (.50, -14, .9))): o = khop('sao', than, (x * .8, .22, .1)); o.rotation_euler = (rad(6), rad(-a), 0); coc_nhon(o, -.2, h - .16, .020, '#8f6a45', XUONG, .17); la(o, (0, 0, h - .3), (.5 * (-1) ** i, -.4, .7), .13, '#5fb574', .4, .008)
    soi([(v([[-.21, -.11, .55], [-.08, -.205, .43], [.08, -.215, .28], [.22, -.17, .12]]), [.018] * 4)], '#e8cfa0', 'vai', than); vong_day(than, (0, .0, .60), .115, 2, .02, .010, DATHU2)
    for g in (-1, 0, 1): la(than, (g * .06 - .16, -.12, .56 - abs(g) * .02), (-.35 + g * .5, -.75, -.5), .17, ('#4fae6e', '#61bb76', '#3c9460')[g + 1], .6, .010)
    luoi(*duc(gop([.01] * 2, cau([0, -.15, .52], [.03, .014, .034], '#f6ead2'), cau([-.022, -.15, .565], [.024, .009, .011], '#f6ead2', quay(0, 26, 0)), cau([.022, -.15, .565], [.024, .009, .011], '#f6ead2', quay(0, -26, 0))), [-.06, -.18, .47], [.06, -.12, .6], .004), 'xuong', than, (0, -.04, -.015))
def ho_ne_sinh(cha):
    D, D2, C, B = '#ad7450', '#8d5a3c', '#6d52b8', '#9a8c7c'
    than = than_tuong(cha, D, '#7e7d47', w=.31)
    def bun(P): x, y, z = P.T; vn = .010 * np.sin(x * 60) + .006 * np.sin(x * 130 + 1); return np.clip(.5 + (np.minimum(-.022 + vn - z, z + .114 + vn)) / .006, 0, 1) * (y < .05), B
    dau = dau_tuong(than, D, D2, '#7a5cc4', '#2f2524', cam=.078, ham=.106, xoay=(3, 0, -8), ve=bun, moi='#6b4438', day_may=1.3, cuoi=.004)
    chum_toc(dau, '#4c3b34'); r = R(5) # tóc bết bùn thành từng lọn
    for m in ('#6b574c', '#59463d', '#7d6a5c'):
        ds = []
        for i in range(24): t = r.uniform(-3.1, 3.1); k = r.uniform(0, 1) ** .6; n = v([math.sin(t) * k, -math.cos(t) * k, math.sqrt(max(0, 1 - k * k)) + .1]); a = v([0, .045, .06]) + n * v([.155, .175, .185]); a[2] = max(a[2], .12); ds.append((v([a, a + n * .05 + [0, 0, .02], a + n * .085 + [r.normal() * .015, .015, -.005]]), [.026, .022, .006]))
        soi(ds, m, 'dathu', dau, tron=2)
    def dai(P): x, y, z = P.T; a = np.arctan2(x, -(y - .03)); d = np.maximum(np.abs(np.hypot(x / .170, (y - .03) / .198) - 1) * .17 - .012, np.abs(z - .118 + .010 * np.cos(a)) - .026); return d * .85, np.broadcast_to(hx(C), P.shape)
    luoi(*duc(gon(dai, .003, 28, 2, .15), [-.2, -.2, .06], [.2, .26, .18], .006), 'vai', dau)
    for i, x in enumerate((-.03, 0, .03)): soi([(v([[x - .02 + .005 * i, -.186, .124 - i * .013], [x * .3, -.190, .124 - i * .013], [-x + .0, -.186, .124 - i * .013]]) if 0 else v([[-.024 + i * .006, -.185, .100 + i * .014], [0, -.190, .100 + i * .014], [.024 - i * .006, -.185, .100 + i * .014]]), [.0052] * 3)], '#fff0d6', 'xuong', dau)
    # Áo tơi kết lá cói nhiều lớp
    for l, (rx, ry, z, n, dai_) in enumerate(((.255, .17, .47, 26, .34), (.20, .15, .56, 24, .28), (.135, .115, .64, 20, .21))):
        for i in range(n): t = 6.283 * (i + .5 * l) / n; la(than, (math.cos(t) * rx, math.sin(t) * ry, z + .01 * (i % 3)), (math.cos(t) * .55, math.sin(t) * .5, -.80 + .1 * abs(math.cos(t))), dai_ * (.88 + .1 * (i % 3)), ('#8b8a4a', '#a5a459', '#75753c', '#969350')[(i * 3 + l) % 4], .30, .010)
    vong_day(than, (0, 0, .645), .135, 3, .012, .012, DATHU2)
    o = khop('gay', than, (.36, -.12, .35)); o.rotation_euler = (rad(4), rad(6), rad(-72)); coc_nhon(o, -.6, .32, .024, GO, XUONG, 0); moc_xuong(o, .33, 1.05)
def trinh_bach_lang(cha):
    D, D2, C, T = '#d0936c', '#b0744f', '#2a86bd', ['#f4eef4', '#dcd2e0', '#c3b7cc']
    than = than_tuong(cha, D, C, w=.30)
    def rang(P): x, y, z = P.T; e = np.maximum(np.abs(x + .078) - .0105 * np.clip((z + .055) / .024, 0, 1), np.maximum(-.056 - z, z + .031)); return np.clip(.5 - e / .003, 0, 1) * (y < 0), '#fff4e0'
    dau = dau_tuong(than, D, D2, '#2f9bd6', '#d3c8da', cam=.068, ham=.098, xoay=(2, 0, 9), ve=rang, day_may=1.35, cuoi=.008); chum_toc(dau, T[1]); r = R(9)
    for j, m in enumerate(T): # tóc cuộn như sóng, rẽ một bên
        ds = []
        for i in range(56):
            t = r.uniform(-3.1, 3.1); s = 1 if t > -.35 else -1; k = r.uniform(.6, 1.05); a = v([-.045 + r.uniform(-.02, .02), r.uniform(-.11, .17), .238 - r.uniform(0, .01)]); b = v([math.sin(t) * .168, .035 - math.cos(t) * .195, .135]); b[1] = min(b[1], .2)
            if abs(t) < .85: b = v([s * r.uniform(.05, .13), -.165, .135 + r.uniform(0, .02)])
            p = [a, (a + b) / 2 + v([s * .03, -.01, .045]), b]; q = b
            rn = v([math.sin(t) * .5 + s * .35, -.12 if abs(t) < 1.2 else .1, 0]); L = .30 * k if abs(t) > .85 else .12 * k
            for u in np.linspace(.2, 1, 6): p.append(b + v([rn[0] * .05, rn[1] * .03, 0]) + v([math.sin(u * 9 + i % 3) * .016 * s, 0, -L * u]) + (v([s * .035, .02, 0]) * u if abs(t) <= .85 else 0))
            ds.append((v(p), [.007, .011, .0125, .013, .013, .012, .0105, .008, .0015]))
        soi_toc(dau, ds, m)
    # Cuộn dây chão quàng vai
    for i in range(4):
        t = np.linspace(0, 6.283, 60); rx, ry, z0 = .285 - .012 * i, .205 - .004 * i, .43 + .042 * i; q = np.c_[np.cos(t) * rx, np.sin(t) * ry - .015, z0 + .10 * np.cos(t) * (1 if i % 2 else .8) + .05 * np.sin(t)]
        for h in (0, 2.09, 4.19): w = t * 26 + h; soi([(q + np.c_[np.cos(w) * .011, np.zeros(60), np.sin(w) * .011], [.0125] * 60)], ('#e3c894', '#d2b27a', '#e8d2a4')[int(h / 2)], 'long', than)
    vong_day(than, (0, -.005, .66), .105, 2, .016, .012, '#efe0c6')
    o = khop('lao', than, (.36, .16, .1)); o.rotation_euler = (rad(4), rad(8), 0); coc_nhon(o, -.3, .86, .021, GO, XUONG, .22)
    for g in (-1, 1): soi([(v([[0, 0, .96], [g * .05, 0, .90], [g * .075, 0, .83]]), [.014, .011, .003])], XUONG, 'xuong', o)
def quach_mai(cha):
    D, D2, C, T, V1, V2 = '#bd8059', '#99603f', '#cf3f64', ['#5a2c33', '#6d3a3e'], '#8f5f8c', '#b78bab'
    def ao(P): x, y, z = P.T; return ((y < 0) & (np.abs(x) < .15 - .22 * (.62 - z).clip(0, .4) * -1 * 0 - .10 * (.6 - z).clip(0, 1)) ) * 1., C
    than = than_tuong(cha, D, '#e6d3b0', ao, w=.30); dau = dau_tuong(than, D, D2, '#a4552c', '#4a2428', cam=.066, ham=.097, xoay=(2, 0, -10), nu=True, ve=vet_ma(0, '#d8385f'), moi='#a4505a', day_may=1.2, cuoi=.008)
    mai_toc(dau, 170, .27, T, .012, 6, .95, (.0, .12), (0, -.01, -1))
    # Mũ mai cua: vỏ gồ, gai viền, hai càng úp hai bên
    def mai(P):
        x, y, z = P.T; d, _ = cau([0, .03, .10], [.215, .235, .185], V1)(P); a = np.arctan2(x, -(y - .03)); g = np.sin(np.hypot(x, y - .03) * 75) * .5 + .5; d = np.abs(d - .006 * np.cos(a * 8) * np.clip((.2 - z) / .1, 0, 1)) - .012; d = np.maximum(d, .118 + .018 * np.cos(a * 2) - z); w = np.clip((z - .15) / .12, 0, 1)[:, None]; return d * .85, (hx(V2) * (1 - w) + hx(V1) * w) * (.82 + .25 * g[:, None])
    luoi(*duc(mai, [-.25, -.24, .08], [.25, .29, .32], .0065), 'mai', dau)
    for i, t in enumerate(np.linspace(-1.9, 1.9, 11)): n = v([math.sin(t), -math.cos(t), .15]); a = v([0, .03, .145 + .018 * math.cos(2 * t)]) + n * v([.215, .235, 0]); soi([(v([a, a + n * .03, a + n * .055 + [0, 0, .014]]), [.017, .012, .001])], '#e9c7d3', 'mai', dau)
    luoi(*duc(gop(.004, *[cau(p, [.021, .021, .016], '#ecc9d6') for p in ([-.07, -.10, .235], [0, -.12, .235], [.07, -.10, .235], [-.045, -.02, .278], [.045, -.02, .278])]), [-.12, -.17, .2], [.12, .03, .31], .006), 'mai', dau)
    for g in (-1, 1):
        k = khop('cang', dau, (g * .185, .03, .21)); k.rotation_euler = (rad(-10), rad(g * 26), 0)
        f = gop([.03, .02, .02, .02, .02], cau([0, 0, .07], [.060, .050, .075], V1), ong([g * .025, 0, .11], [g * .055, -.01, .19], .036, .025, V2), ong([g * .055, -.01, .19], [g * .02, -.015, .265], .025, .004, '#f0d3dc'), ong([-g * .025, 0, .11], [-g * .05, -.01, .165], .026, .018, V2), ong([-g * .05, -.01, .165], [-g * .02, -.015, .225], .018, .003, '#f0d3dc'))
        luoi(*duc(f, [-.12, -.08, -.03], [.12, .08, .29], .0065), 'mai', k)
        # Giáp vai mai cua xếp tầng
        for i, (dx, z, s, a) in enumerate(((0, .52, 1., 22), (.05, .43, .92, 42), (.075, .335, .8, 60))):
            o = khop('gv', than, (g * (.29 + dx), -.005, z)); o.rotation_euler = (0, rad(g * a), 0)
            def gv(P, s=s, i=i): d, _ = cau([0, 0, -.03], [.155 * s, .175 * s, .10 * s], V1)(P); r = np.hypot(P[:, 0], P[:, 1]); d = np.maximum(np.abs(d) - .010, .0 - .045 * s - P[:, 2] + .012 * np.cos(np.arctan2(P[:, 1], P[:, 0]) * 9)); w = np.clip((r - .09 * s) / .05, 0, 1)[:, None]; return d * .85, hx(V1) * (1 - w) + hx(V2) * w
            luoi(*duc(gv, [-.19, -.21, -.09], [.19, .21, .1], .0085), 'mai', o)
    for g in (-1, 1): soi([(v([[g * .13, -.06, .655], [g * .11, -.175, .58], [g * .085, -.225, .42], [g * .06, -.21, .1]]), [.018] * 4)], '#f3dcb8', 'vai', than)
    soi([(v([[-.10, -.13, .60], [-.05, -.215, .53], [0, -.24, .50], [.05, -.215, .53], [.10, -.13, .60]]), [.007] * 5)], DATHU2, 'long', than); soi([(v([[x, -.236 + abs(x) * .3, .50 + abs(x) * .4], [x * 1.1, -.246 + abs(x) * .3, .455 + abs(x) * .4], [x * 1.2, -.25 + abs(x) * .3, .42 + abs(x) * .5]]), [.011, .009, .001]) for x in (-.06, -.03, 0, .03, .06)], '#f6ead2', 'xuong', than)
def cat_tham(cha):
    D, D2, C = '#94603f', '#764829', '#dc9a26'
    than = than_tuong(cha, D, '#c39561', w=.31); dau = dau_tuong(than, D, D2, '#a8742c', '#241a1e', cam=.074, ham=.103, xoay=(3, 0, 8), day_may=1.35, cuoi=.004)
    def mu(P):
        x, y, z = P.T; d, _ = cau([0, .04, .055], [.182, .205, .205], DATHU)(P); d = np.abs(d) - .010; d = np.maximum(d, np.where(y < -.02, .118 - z, np.maximum(-.10 - z, .118 - z - (y + .02) * 6))); ch = np.minimum(np.abs(x), np.abs(z - .20 - .12 * y)); w = (np.clip(1 - ch / .006, 0, 1) * .75)[:, None]; return d * .8, hx('#a56f50') * (1 - w) + hx('#5c3825') * w
    luoi(*duc(gon(mu, .003, 26, 3, .15), [-.21, -.19, -.12], [.21, .27, .28], .0065), 'dathu', dau)
    for i in range(9): z = .10 + i * .018; soi([(v([[-.012, -.158 + (z - .1) ** 2 * 5.2, z + .02], [0, -.170 + (z - .1) ** 2 * 5.2, z + .022], [.012, -.158 + (z - .1) ** 2 * 5.2, z + .024]]), [.004] * 3)], '#e8cfa0', 'long', dau)
    # Sừng đào: gốc to, nhánh dẹt như xẻng
    for g in (-1, 1):
        k = khop('sung', dau, (g * .115, .02, .215)); f = gop([.012] * 8, ong([0, 0, -.02], [g * .07, 0, .07], .026, .023, XUONG), ong([g * .07, 0, .07], [g * .115, -.01, .17], .023, .020, XUONG), cau([g * .135, -.012, .225], [.052, .016, .066], '#f3e6cf', quay(0, g * 18, 0)), ong([g * .11, -.01, .25], [g * .10, -.012, .33], .013, .003, '#fff4e0'), ong([g * .145, -.01, .26], [g * .16, -.012, .35], .013, .003, '#fff4e0'), ong([g * .175, -.01, .24], [g * .225, -.012, .31], .013, .003, '#fff4e0'), ong([g * .085, 0, .10], [g * .155, -.03, .115], .015, .003, '#fff4e0'))
        luoi(*duc(gon(f, .003, 24, 2, .12), [-.26, -.08, -.06], [.26, .06, .38], .0065), 'xuong', k); vong_day(k, (g * .012, 0, 0), .031, 3, .009, .006, DAY)
    # Khăn che bụi buộc sau gáy, vạt nhọn trước ngực
    def khan(P):
        x, y, z = P.T; tt = np.clip((.0 - z) / .22, 0, 1); rx, ry = .160 - .02 * tt, .198 - .035 * tt; r = np.hypot(x / rx, (y - .02) / ry); vn = np.sin(z * 95 + 14 * np.abs(x) + np.sin(x * 25)); d = np.abs(r - 1) * .15 - .009 - .0028 * vn; low = -.10 - .16 * np.clip(1 - np.abs(x) / .13, 0, 1) * (y < 0); d = np.maximum(d, np.maximum(z + .024 - .018 * np.exp(-(x / .03) ** 2) * (y < 0) + .10 * np.clip(y, 0, 1), low - z)); return d * .75, hx(C) * (1 + .13 * vn)[:, None]
    luoi(*duc(khan, [-.2, -.24, -.3], [.2, .25, .03], .0062), 'vai', dau)
    soi(tua(v([0, .01, .60]), .20, .16, 520, .15, .0085, 3, .85), '#cdb08a', 'long', than); soi(tua(v([0, .01, .585]), .22, .18, 300, .16, .008, 4, .9), '#7c5a40', 'long', than)
    for g in (-1, 1): soi([(v([[g * .25, -.08, .54], [g * .17, -.205, .38], [g * .11, -.21, .2], [g * .08, -.19, 0]]), [.022] * 4)], DATHU2, 'long', than)
    o = khop('coc', than, (-.34, .18, .2)); o.rotation_euler = (rad(6), rad(-14), 0)
    for i, x in enumerate((-.05, .0, .05)): q = khop('c', o, (x, .02 * (i % 2), 0)); q.rotation_euler = (0, rad(x * 130), 0); coc_nhon(q, -.2, .38 + .05 * (i == 1), .020, GO, XUONG, .13)
def vong_trieu(cha):
    D, D2, C, T, N = '#dcae96', '#bd8a72', '#4bb3a8', ['#1f7f88', '#2a97a0', '#176570'], '#37e0cf'
    def ao(P): x, y, z = P.T; return ((y < 0) & (np.abs(x) < .025 + .34 * (z - .30).clip(0, 1))) * 1., '#f3e6da'
    than = than_tuong(cha, D, C, ao, w=.265); dau = dau_tuong(than, D, D2, '#12a39a', '#17606a', cam=.057, ham=.089, xoay=(2, 0, -6), nu=True, moi='#b0645f', day_may=.9, cuoi=.003)
    chum_toc(dau, T[2]); r = R(12)
    for j, m in enumerate(T): # tóc dài rẽ giữa, chảy như nước
        ds = []
        for i in range(80):
            s = 1 if r.uniform() > .5 else -1; f = r.uniform(0, 1); a = v([s * .006, -.13 + .30 * f, .232 - .05 * abs(f - .45)]); t = .82 + 2.2 * f; b = v([s * math.sin(t) * .172, .035 - math.cos(t) * .195, .10]); c = b + v([s * .012, 0, -.12]); L = r.uniform(.36, .52); w = r.uniform(0, 1)
            ds.append((v([a, a * .45 + b * .55 + [s * .018, -.012 * (f < .4), .045], b, c, c + [s * (.03 + .02 * w), -.05 * (f < .35), -.13], c + [s * (.015 + .04 * w), -.09 * (f < .35) - .01, -.24], c + [s * (.04 + .03 * w), -.10 * (f < .35), -L]]), [.006, .0105, .012, .012, .012, .010, .0015]))
        soi_toc(dau, ds, m)
    soi([(v([[math.sin(t) * .181, .035 - math.cos(t) * .206, .125 + .012 * math.cos(t)] for t in np.linspace(-1.7, 1.7, 24)]), [.0075] * 24)], '#f3e6cf', 'xuong', dau)
    def giot(cha, p, k): luoi(*duc(gop(.014 * k, cau([0, 0, 0], [.022 * k, .016 * k, .022 * k], N), ong([0, 0, .006 * k], [0, 0, .052 * k], .015 * k, .001, '#a8fff2')), [-.03 * k, -.025 * k, -.03 * k], [.03 * k, .025 * k, .06 * k], .0035 * k ** .5), 'lua', cha, p)
    giot(dau, (0, -.180, .125), .9)
    # Vỏ xoắn xưa làm quầng sau đầu
    h = khop('quang', dau, (0, .20, .06)); N_ = 150; t = np.linspace(0, 1, N_); th = rad(-95) + t * rad(760); rr = .345 * np.exp(-t * 1.15); p = np.c_[np.cos(th) * rr, .02 * t, np.sin(th) * rr]; b = rr * .225
    def vo(P):
        d = np.full(len(P), 9.); k = np.zeros(len(P))
        for i in range(N_): e = np.linalg.norm((P - p[i]) * [1, 1.7, 1], axis=1) - b[i] * (1 + .05 * math.cos(i * .9)); m = e < d; d = np.where(m, e, d); k = np.where(m, i, k)
        w = (.5 + .5 * np.cos(k * .9))[:, None]; e = np.clip(k / N_, 0, 1)[:, None]; return d * .75, (hx('#f3e2d2') * w + hx('#cfa596') * (1 - w)) * (1 - .15 * e)
    luoi(*duc(vo, [-.45, -.08, -.45], [.45, .13, .45], .009), 'vo', h)
    for g in (-1, 1): giot(than, (g * .40, -.02, .98 - .05 * g), 1.25); giot(than, (g * .46, .04, .74 + .03 * g), .8)
    # Khăn choàng gợn sóng, vỏ ốc cài giữa
    for i, (z, rx, ry, c) in enumerate(((.50, .275, .19, '#3ea296'), (.565, .215, .165, '#5cc4b8'), (.625, .155, .135, '#8adbd0'))):
        def ch(P, z=z, rx=rx, ry=ry, c=c, i=i): x, y, w = P.T; a = np.arctan2(y, x); zc = z + .012 * np.sin(a * 9 + i * 2) - .06 * np.exp(-((a + 1.57) / .5) ** 2); q = np.hypot(x / rx, y / ry) - 1 + (w - zc) * 2.4; d = np.maximum(np.abs(q) * min(rx, ry) * .55 - .009, np.abs(w - zc) - .045); v_ = np.clip(1 - np.abs(w - zc + .038) / .008, 0, 1)[:, None]; return d * .7, hx(c) * (1 - v_) + hx('#f6fff6') * v_
        luoi(*duc(ch, [-.34, -.26, .36], [.34, .26, .72], .0085), 'vai', than)
    t = np.linspace(0, 1, 40); soi([(v([[.040 * math.exp(-1.6 * q) * math.cos(12 * q), -.245 - .012 * q, .455 + .040 * math.exp(-1.6 * q) * math.sin(12 * q)] for q in t]), .016 * np.exp(-1.3 * t))], '#f0d5bf', 'vo', than)
SAU = {f.__name__: f for f in (lam_truc_vi, ho_ne_sinh, trinh_bach_lang, quach_mai, cat_tham, vong_trieu)}
