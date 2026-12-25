"""Tướng có khối. Tỉ lệ cao lớn hơn lính, mặt nặn riêng, râu tóc từng sợi."""
import numpy as np, math
from hinh_khoi import *
from canh import luoi, soi, khop
from nhan_vat import tua, bua_da, R, DATHU, DATHU2, DAY, LONG, XUONG, GO
rad = math.radians
def phien(cha, p, h, xoay, c='#a39bb0', seed=0, step=.014):
    f = gon(hop([0, 0, 0], h, .03, c), .016, 8, seed, .2); m = max(h) + .06; o = khop('ph', cha, p); o.rotation_euler = [rad(a) for a in xoay]
    luoi(*duc(f, [-h[0] - .05, -h[1] - .05, -h[2] - .05], [h[0] + .05, h[1] + .05, h[2] + .05], step), 'da_tang', o); return o
def do_thach_kien(cha):
    D, D2 = '#b9785a', '#a3634a'; v = np.array; P0 = '#6b4fc0'
    than = khop('than', cha, (0, 0, .95))
    f = gop([.1, .08, .06, .06, .09], cau([0, 0, .1], [.27, .2, .24], P0), cau([0, 0, .42], [.37, .24, .24], P0), cau([-.33, .01, .52], [.15, .15, .13], P0), cau([.33, .01, .52], [.15, .15, .13], P0), ong([0, .02, .56], [0, -.01, .72], .13, .115, D))
    ao = to(gon(f, .011, 9, 2, .12), lambda P: (((P[:, 1] < 0) & (np.abs(P[:, 0]) < .10 - .5 * (.62 - P[:, 2]).clip(0, .16) + .03 * np.sin(P[:, 2] * 20))) * 1., D))
    luoi(*duc(ao, [-.52, -.32, -.2], [.52, .3, .76], .013), 'vai', than)
    # Áo khoác da thú vạt dài
    def khoac(P):
        x, y, z = P.T; a = np.arctan2(x, -y); r = np.hypot(x / 1.18, y); R0 = .27 + .10 * np.clip(.2 - z, 0, 1.2) + .014 * np.sin(a * 13) * np.clip(.3 - z, 0, 1); d = np.abs(r - R0) - .022; d = np.maximum(d, z - .22); d = np.maximum(d, -(z + .86 + .04 * np.sin(a * 9))); d = np.maximum(d, (.36 - np.abs(a)) * r * .8)
        w = np.clip((.085 - np.abs(np.abs(a) - .47)) * 22, 0, 1)[:, None]; vien = (np.abs(z + .74) < .03)[:, None] * 1.; c = hx('#4f3a90') * (1 - w) + hx('#d8c69c') * w; return d * .8, c * (1 - vien) + hx('#d8c69c') * vien
    luoi(*duc(khoac, [-.52, -.48, -.95], [.52, .48, .26], .016), 'vai', than)
    luoi(*duc(gon(gop(.05, ong([0, -.06, .1], [0, -.09, -.72], .2, .235, '#8d6a4b')), .012, 8, 5, .14), [-.34, -.4, -.98], [.34, .24, .2], .016), 'dathu', than)
    for z, m in ((.03, DATHU2), (.09, DAY), (-.02, DAY)): soi([(v([[math.cos(t) * .315, math.sin(t) * .245, z + .01 * math.sin(4 * t)] for t in np.linspace(0, 6.3, 30)]), [.03 if m == DATHU2 else .016] * 30)], m, 'long', than)
    b = phien(than, (0, -.262, .04), [.085, .025, .075], (0, 0, 4), '#c9c2d2', 9, .008)
    luoi(*duc(gop(.004, *[ong([-.045, -.032, z], [.045 - i * .008, -.032, z], .010, .010, '#ffd27a') for i, z in enumerate((-.03, 0, .03))]), [-.07, -.05, -.05], [.07, 0, .05], .005), 'xuong', b)
    soi(tua(v([0, .02, .60]), .25, .2, 900, .17, .0095, 1, .85), '#cdbfb0', 'long', than); soi(tua(v([0, .03, .58]), .28, .23, 600, .18, .009, 2, .9), '#8f7f86', 'long', than)
    # Giáp vai: ba phiến đá xếp, dây da buộc
    for g in (-1, 1):
        for i, (dx, z, h, a) in enumerate(((.02, .60, [.155, .175, .042], 24), (.075, .52, [.16, .17, .042], 38), (.12, .43, [.14, .15, .038], 54))): phien(than, (g * (.40 + dx), -.01, z), h, (0, g * a, g * 6 * (i - 1)), ('#aaa2b6', '#8c7fb8', '#958da4')[i], 3 + i + (g > 0) * 5)
        soi([(v([[g * .32, -.185, .60], [g * .47, -.2, .56], [g * .56, -.175, .44], [g * .55, .0, .36]]), [.015] * 4), (v([[g * .32, .185, .60], [g * .47, .2, .56], [g * .56, .175, .44]]), [.015] * 3)], DAY, 'long', than)
    # Tay
    def tay(g, rv, rk):
        a = khop('vai', than, (g * .41, 0, .50)); a.rotation_euler = [rad(q) for q in rv]; luoi(*duc(gop(.05, cau([0, 0, 0], .12, D), ong([0, 0, -.03], [0, 0, -.3], .1, .08, D), cau([0, -.03, -.16], [.095, .1, .13], D)), [-.17, -.17, -.42], [.17, .17, .16], .012), 'da', a)
        k = khop('kh', a, (0, 0, -.32)); k.rotation_euler = [rad(q) for q in rk]
        ng = [ong([x, -.05, -.345], [x, .035, -.375], .024, .022, D) for x in (-.044, -.015, .015, .044)]
        luoi(*duc(gop([.05] + [.02] * 6, ong([0, 0, 0], [0, 0, -.25], .088, .062, D), cau([0, 0, -.32], [.066, .075, .07], D), *ng, ong([g * -.05, -.03, -.3], [g * -.03, -.085, -.35], .026, .021, D)), [-.15, -.17, -.46], [.15, .15, .12], .010), 'da', k)
        luoi(*duc(gon(ong([0, 0, -.07], [0, 0, -.22], .099, .083, DATHU2), .005, 20, 3, .15), [-.13, -.13, -.33], [.13, .13, .05], .011), 'dathu', k)
        soi([(v([[math.cos(t) * (.101 - .0009 * t), math.sin(t) * (.101 - .0009 * t), -.06 - t * .0085] for t in np.linspace(0, 18.8, 60)]), [.011] * 60)], DAY, 'long', k); soi(tua(v([0, 0, -.03]), .09, .09, 240, .09, .008, 6, .6), '#cdbfb0', 'long', k)
        return khop('ban', k, (0, -.01, -.345))
    bp = tay(-1, (-14, 24, 0), (-62, 0, 0)); bt = tay(1, (6, -20, 0), (-34, 0, 0))
    # Đầu
    dau = khop('dau', than, (0, -.035, .885)); dau.rotation_euler = (rad(4), 0, rad(-7)); s = 1.0
    d = gop([.06, .05, .04, .04, .03, .025, .03, .03, .025, .025], cau([0, .025, .03], [.158, .185, .185], D), cau([0, -.07, -.10], [.118, .105, .09], D), cau([-.088, -.105, -.028], [.05, .045, .04], D), cau([.088, -.105, -.028], [.05, .045, .04], D),
            ong([0, -.158, .052], [0, -.206, -.028], .021, .031, D2), cau([-.03, -.18, -.036], [.022, .024, .019], D2), cau([.03, -.18, -.036], [.022, .024, .019], D2), ong([-.112, -.125, .068], [-.022, -.17, .056], .026, .03, D), ong([.112, -.125, .068], [.022, -.17, .056], .026, .03, D), cau([-.163, .02, -.0], [.028, .045, .06], D2), cau([.163, .02, -.0], [.028, .045, .06], D2))
    d = khoet(.022, d, gop(.004, cau([-.06, -.178, .018], [.038, .032, .021], D), cau([.06, -.178, .018], [.038, .032, .021], D)), '#7d4633')
    d = khoet(.01, d, gop(.002, *[ong([g * .02, -.186, .098 + .02 * i], [g * .085, -.160, .104 + .02 * i], .0035, .002, D) for g in (-1, 1) for i in (0, 1)], *[ong([g * .05, -.182, -.045], [g * .085, -.142, -.10], .005, .003, D) for g in (-1, 1)]), '#8a4f3a')
    luoi(*duc(d, [-.24, -.27, -.23], [.24, .24, .25], .0052), 'da', dau)
    for g in (-1, 1):
        def mat(P, g=g):
            q, c = cau([g * .06, -.142, .017], .034, '#efe6d8')(P); r = np.hypot(P[:, 0] - g * .058 + .004, P[:, 2] - .016); c = np.where((r < .0155)[:, None], hx('#7a55c8'), c); return q, np.where((r < .008)[:, None], hx('#120c18'), c)
        luoi(*duc(mat, [g * .06 - .045, -.185, -.025], [g * .06 + .045, -.1, .06], .003), 'mat', dau)
        luoi(*duc(gop(.006, ong([g * .028, -.171, .034], [g * .06, -.183, .040], .0085, .010, D2), ong([g * .06, -.183, .040], [g * .096, -.158, .028], .010, .007, D2), ong([g * .03, -.168, .0], [g * .06, -.176, -.007], .006, .007, D), ong([g * .06, -.176, -.007], [g * .092, -.155, .004], .007, .005, D)), [g * .06 - .055, -.21, -.03], [g * .06 + .055, -.12, .065], .0035), 'da', dau)
    r = R(4)
    def bui(n, goc, dai, day, tut): # sợi râu tóc từ điểm gốc
        ds = []
        for i in range(n): a, h = goc(r); l = dai * r.uniform(.75, 1.1); ds.append((np.array([a, a + h * l * .33, a + h * l * .6 + [0, .0, -l * .12], a + h * l * .72 + v(tut) * l * .42 + r.normal(size=3) * l * .035]), [day * .7, day, day * .8, day * .12]))
        return ds
    def goc_rau(r):
        t = r.uniform(-1.32, 1.32); k = r.uniform(0, 1); a = v([math.sin(t) * .128, .015 - math.cos(t) * .175 * (1 - .12 * k), -.082 - .075 * k * math.cos(t) + .05 * abs(t) ** 2]); return a, v([math.sin(t) * .32, -.42 + .22 * k, -.75])
    for m, n, sd in (('#efe9ee', 230, 0), ('#cfc4d2', 130, 1), ('#a99db2', 60, 2)): soi(bui(n, goc_rau, .36, .0105, [0, .12, -.8]), m, 'long', dau, tron=1)
    for g in (-1, 1):
        soi(bui(46, lambda r, g=g: (v([g * r.uniform(.004, .04), -.2 + r.uniform(0, .015), -.066 + r.uniform(-.012, .006)]), v([g * .75, -.22, -.45])), .15, .0085, [g * .25, .1, -.9]), '#f7f2f4', 'long', dau, tron=1)
        soi(bui(40, lambda r, g=g: (lambda q: (v([g * (.022 + q * .092), -.196 + q * .05, .062 + .016 * math.sin(q * 3.1) + r.uniform(-.008, .008)]), v([g * .8, -.25, .25 - q * .7])))(r.uniform(0, 1)), .062, .0072, [g * .3, 0, -.3]), '#efe9ee', 'long', dau, tron=1)
        # Bím râu buộc vòng xương
    soi(bui(300, lambda r: (lambda t, z: (v([math.sin(t) * .172, .025 + math.cos(t) * .175, z]), v([math.sin(t) * .25, math.cos(t) * .3, -.8])))(r.uniform(-1.75, 1.75), r.uniform(-.06, .1)), .3, .0115, [0, .05, -.9]), '#d8cedb', 'long', dau, tron=1)
    for x in (-.055, 0, .055): soi([(v([[x + math.cos(t) * .036, -.215 + math.sin(t) * .036, -.36 + .0035 * t - abs(x) * -.5] for t in np.linspace(0, 12.6, 30)]), [.0085] * 30)], P0, 'vai', dau)
    # Mũ: vòng da tím và phiến đá trên trán
    luoi(*duc(gon(khoet(.01, cau([0, .02, .075], [.19, .208, .165], P0), gop(.004, cau([0, .02, .06], [.172, .19, .15], P0), hop([0, 0, -.06], [.4, .4, .125], .01, P0))), .006, 18, 3, .15), [-.25, -.25, .03], [.25, .28, .28], .009), 'vai', dau)
    phien(dau, (0, -.185, .128), [.075, .022, .06], (-12, 0, 0), '#b9b0c6', 4, .007); phien(dau, (-.118, -.142, .125), [.055, .02, .045], (-10, 0, -42), '#958da4', 6, .007); phien(dau, (.118, -.142, .125), [.055, .02, .045], (-10, 0, 42), '#958da4', 7, .007)
    soi([(v([[math.sin(t) * .2, .02 - math.cos(t) * .218, .078 + .004 * math.sin(5 * t)] for t in np.linspace(-3.14, 3.14, 40)]), [.0135] * 40)], DAY, 'long', dau)
    # Mào đá: bốn phiến dựng dọc đỉnh đầu
    for i, (y, z, h, g) in enumerate(((-.10, .222, .04, -30), (-.02, .245, .05, -8), (.07, .238, .048, 16), (.15, .19, .042, 42))): phien(dau, (0, y, z), [.05, .036, h], (-g, 0, 0), ('#b9b0c6', '#8c7fb8')[i % 2], 20 + i, .007)
    bb = khop('bua', bp, (0, 0, 0)); return than, bb, bt
