"""Bốn tướng khởi đầu còn lại: Kiều Thanh Mộc, Lê Hải Triều, Mã Phi Vân, Sa Nhược Lan. Nặn nửa người cho chân dung."""
import numpy as np, math
from hinh_khoi import *
from canh import luoi, soi, khop
from nhan_vat import tua, R, DATHU, DATHU2, DAY, XUONG, GO
from binh_chung import la, huong
v = np.array; rad = math.radians
def than_tuong(cha, da, ao, lop=None, w=.30):
    """Nửa thân trên; lop(P) -> (trọng số, màu) để vẽ thêm lớp áo."""
    than = khop('than', cha, (0, 0, .95))
    f = gop([.1, .08, .07, .07, .05], cau([0, 0, .1], [w * .8, .17, .24], ao), cau([0, 0, .42], [w, .19, .22], ao), cau([-w * .92, .01, .455], [.10, .11, .11], ao), cau([w * .92, .01, .455], [.10, .11, .11], ao), ong([0, .02, .54], [0, -.0, .78], .088, .080, da))
    f = gon(gop(.05, f, *[ong([g * w * .95, .01, .42], [g * w * 1.1, -.03, .08], .084, .072, ao) for g in (-1, 1)]), .007, 9, 2, .10)
    luoi(*duc(to(f, lop) if lop else f, [-.5, -.3, -.12], [.5, .3, .82], .0095), 'vai', than); return than
def mi_tren(q): return .013 + .0255 * np.sin(np.minimum(1, q * 1.12) * 2.75) + .003 * q
def mi_duoi(q): return .011 - .0150 * np.sin(q * 3.)
def mat_mi(x, z, them=0.):
    """Toạ độ y của mặt ngoài mí mắt tại (|x|, z)."""
    return -.124 - (.0425 + them) * math.sqrt(max(.02, 1 - ((x - .058) / .046) ** 2 - ((z - .015) / .043) ** 2))
def soi_toc(cha, ds, mau, loai='long'): soi(ds, mau, loai, cha, tron=2)
def dau_tuong(than, da, da2, mat, may, *, cam=.072, ham=.098, xoay=(3, 0, -7), nu=False, ve=None, moi='#a4584c', day_may=1., cuoi=.006):
    """Đầu trẻ, mặt gọn; cam là bề rộng cằm, ham là bề rộng hàm. ve(P) tô thêm lên da."""
    dau = khop('dau', than, (0, -.03, .865)); dau.scale = [1.14] * 3; dau.rotation_euler = [rad(q) for q in xoay]; D, D2 = da, da2
    d = gop([.07, .05, .045, .045, .035, .022, .02, .02, .03, .03, .02, .02], cau([0, .03, .045], [.15, .175, .178], D), cau([0, -.05, -.065], [ham, .104, .082], D), cau([0, -.098, -.124], [cam * .82, .050, .036], D), cau([-.072, -.098, -.030], [.050, .050, .046], D), cau([.072, -.098, -.030], [.050, .050, .046], D),
            ong([0, -.150, .040], [0, -.1805, -.017], .0095, .0125, D), cau([-.0135, -.164, -.022], [.0105, .013, .0085], D), cau([.0135, -.164, -.022], [.0105, .013, .0085], D), ong([-.10, -.118, .066], [-.026, -.152, .056], .021, .024, D), ong([.10, -.118, .066], [.026, -.152, .056], .021, .024, D), cau([-.152, .025, 0], [.022, .038, .05], D2), cau([.152, .025, 0], [.022, .038, .05], D2))
    d = khoet(.018, d, gop(.004, cau([-.058, -.166, .014], [.036, .026, .025], D), cau([.058, -.166, .014], [.036, .026, .025], D)))
    n = 8; x = np.linspace(-.031, .031, n); mm = [v([q, -.1515 + 7. * q * q, -.0775 + cuoi * (q / .031) ** 2 + (.004 if q > 0 else 0) * q / .036]) for q in x]; dk = .0070 if nu else .0050
    d = gop([.008] * (2 * n - 2), d, *[ong(mm[i] + [0, 0, .0052], mm[i + 1] + [0, 0, .0052], dk * (.55 + .45 * math.sin(math.pi * i / (n - 1))), dk * (.55 + .45 * math.sin(math.pi * (i + 1) / (n - 1))), moi) for i in range(n - 1)], *[ong(mm[i] - [0, 0, .008], mm[i + 1] - [0, 0, .008], dk * 1.15 * (.4 + .6 * math.sin(math.pi * i / (n - 1))), dk * 1.15 * (.4 + .6 * math.sin(math.pi * (i + 1) / (n - 1))), moi) for i in range(n - 1)])
    d = khoet(.004, d, gop(.002, *[ong(mm[i] + [0, -.008, 0], mm[i + 1] + [0, -.008, 0], .0026, .0026, D) for i in range(n - 1)]), '#5a2a28')
    d = gop(.014, d, *[cau([g * .058, -.124, .015], [.046, .0425, .043], D) for g in (-1, 1)]); d0 = d
    def d(P):
        a, c = d0(P); q = (np.abs(P[:, 0]) - .021) / .075; k = np.minimum(np.minimum(mi_tren(q) - P[:, 2], P[:, 2] - mi_duoi(q)), np.minimum(q, 1 - q) * .075); return np.where(P[:, 1] < -.11, np.maximum(a, k), a), c
    def ma(P): return .30 * np.exp(-((np.abs(P[:, 0]) - .082) ** 2 + (P[:, 2] + .035) ** 2) / .0011) * (P[:, 1] < 0), moi
    d = to(d, ma)
    if ve: d = to(d, ve)
    luoi(*duc(d, [-.2, -.24, -.21], [.2, .23, .25], .0038), 'da', dau)
    for g in (-1, 1):
        def cm(P, g=g):
            q, c = cau([g * .058, -.124, .015], [.040, .038, .038], '#e9e0d4')(P); r = np.hypot(P[:, 0] - g * .055 + .001, P[:, 2] - .0145); c = np.where((r < .0205)[:, None], hx(mat) * .55, c); c = np.where((r < .0178)[:, None], hx(mat) * (1.15 - .5 * np.clip((P[:, 2] - .008) / .02, 0, 1))[:, None], c); c = np.where((r < .0092)[:, None], hx('#100a12'), c)
            return q, np.where((np.hypot(P[:, 0] - g * .055 + .008, P[:, 2] - .0225) < .0046)[:, None], hx('#ffffff'), c)
        luoi(*duc(cm, [g * .056 - .042, -.175, -.027], [g * .056 + .042, -.095, .058], .0024), 'mat', dau)
        t = np.linspace(0, 1, 9); mi = v([[g * (.021 + .075 * q), mat_mi(.021 + .075 * q, mi_tren(q), .0012), mi_tren(q) - .0008] for q in t]); md = v([[g * (.021 + .075 * q), mat_mi(.021 + .075 * q, mi_duoi(q)), mi_duoi(q)] for q in t[1:]])
        soi([(mi, [.0018, .0030, .0038, .0042, .0044, .0044, .0042, .0034, .0012])], '#2a1a1c', 'long', dau); soi([(md, [.0008, .0011, .0012, .0012, .0012, .0013, .0014, .0012])], da2, 'long', dau)
        nep = v([[g * (.024 + .072 * q), mat_mi(.024 + .072 * q, mi_tren(q) + .0085, .0002), mi_tren(q) + .0085] for q in t[1:-1]]); soi([(nep, [.0006] + [.0013] * 5 + [.0006])], da2, 'long', dau)
        if nu: soi([(v([mi[i] + [0, -.006, .001], mi[i] + [g * .006, -.013, .008], mi[i] + [g * .013, -.014, .015]]), [.0028, .0022, .0004]) for i in (5, 6, 7, 8)], '#2a1a1c', 'long', dau)
        r = R(5 + g); ds = []
        for i in range(34): q = r.uniform(0, 1); a = v([g * (.022 + q * .078), -.1775 + q * q * .040, .062 + .004 + .017 * math.sin(q * 2.5) + r.uniform(-.0055, .0055) * (1 - q * .6)]); ds.append((v([a, a + v([g * .013, -.003 + q * .008, .005 - q * .008]), a + v([g * .027, .002 + q * .016, .005 - q * .018])]), [.0034 * day_may, .0042 * day_may, .0006]))
        soi(ds, may, 'long', dau)
    return dau
def mai_toc(dau, n, dai, mau, day=.011, seed=0, a0=1.1, z0=(-.02, .2), xuoi=(0, .04, -1), goc=None):
    """Tóc hai bên và sau đầu; a0 là góc bắt đầu tính từ giữa trán."""
    r = R(seed); b = len(mau)
    for j, m in enumerate(mau):
        ds = []
        for i in range(n // b):
            t = r.uniform(a0, 6.283 - a0); z = r.uniform(*z0); k = math.sqrt(max(.05, 1 - ((z - .045) / .19) ** 2)); a = v([math.sin(t) * .158 * k, .03 - math.cos(t) * .185 * k, z]); l = dai * r.uniform(.75, 1.1); ra = v([math.sin(t), -math.cos(t), .1])
            ds.append((v([a, a + ra * .03 + v(xuoi) * l * .3, a + ra * .035 + v(xuoi) * l * .7, a + ra * .02 + v(xuoi) * l + r.normal(size=3) * .012]), [day * .8, day, day * .8, day * .1]))
        soi_toc(dau, ds, m)
def mai_truoc(dau, ds, mau, day=.013):
    """Lọn tóc trước trán, mỗi lọn là dãy điểm."""
    r = R(3)
    for j, m in enumerate(mau): soi_toc(dau, [(v(p) + r.normal(size=3) * .006, [day * .7, day, day * .75, day * .08][:len(p)] if len(p) == 4 else [day, day * .8, day * .1]) for i, p in enumerate(ds) if i % len(mau) == j], m)
def mu_trum(R0, R1, c, mieng, tam=(0, .035, .05), day=.013, duoi=-.3, gan=None, gon_=.006, nhon=0.):
    """Mũ trùm: vỏ mỏng quanh đầu, khoét miệng trước mặt. mieng = (nửa rộng, nửa cao, tâm z)."""
    T = v(tam)
    def f(P):
        Q = P - T; z = Q[:, 2]; up = np.clip(z / R0[2], 0, 1.4); k = 1 - .0 * up; q = Q.copy(); q[:, 2] = np.where(z > 0, z / (1 + nhon * np.exp(-(Q[:, 0] ** 2 + Q[:, 1] ** 2) / .006)), z * R0[2] / R1)
        k0 = np.linalg.norm(q / v(R0), axis=1); d = (k0 - 1) * min(R0); vn = nhieu(P, 11, 3); d = np.abs(d - gon_ * vn) - day
        zz = P[:, 2] - mieng[2]; mm = np.hypot(Q[:, 0] / mieng[0], zz / np.where(zz > 0, mieng[1], mieng[1] * 2.4)) - 1
        d = np.maximum(np.maximum(d, -np.maximum(mm * min(mieng[:2]), P[:, 1] - .02)), duoi - P[:, 2])
        col = np.broadcast_to(hx(c), P.shape) * (1 + .12 * vn[:, None]); 
        if gan: w, mc = gan(Q); col = col * (1 - w[:, None]) + hx(mc) * w[:, None]
        vien = np.clip(1 - np.abs(mm) / .11, 0, 1)[:, None] * (P[:, 1] < .02)[:, None]; return d * .75, np.clip(col * (1 + .35 * vien), 0, 1)
    return f
def kieu_thanh_moc(cha):
    D, D2, C, S = '#dba27c', '#bd7d5b', '#3f9a62', '#2c7249'; than = than_tuong(cha, D, '#b9935f', w=.285); dau = dau_tuong(than, D, D2, '#3f9158', '#4b3428', cam=.066, ham=.095, xoay=(3, 0, -9))
    mai_toc(dau, 130, .15, ['#5a3a2a', '#6b4632'], .012, 2, 1.0, (.0, .12), (0, .02, -1))
    mai_truoc(dau, [[[x0, -.03, .235], [x0 * 1.2 + .02, -.15, .2], [x0 * 1.45 + .035, -.186, .14], [x0 * 1.4 + .042 + .006 * (i % 3), -.182, .086 + .012 * (i % 3)]] for i, x0 in enumerate(np.linspace(-.105, .07, 26))], ['#5a3a2a', '#6f4a34'], .0125)
    def gan(Q):
        a = np.arctan2(Q[:, 0], -Q[:, 1] + .02); w = np.clip(1 - np.abs(Q[:, 0]) / .007, 0, 1)
        for s in (-1, 1):
            for i in range(5): w = np.maximum(w, np.clip(1 - np.abs(np.abs(Q[:, 0]) * .9 - (Q[:, 2] - .20 + i * .085)) / .0055, 0, 1) * (Q[:, 0] * s > 0) * .8)
        return w, '#8fce7e'
    luoi(*duc(mu_trum((.205, .225, .235), .34, C, (.150, .175, .03), duoi=-.25, gan=gan, nhon=.18), [-.27, -.26, -.27], [.27, .32, .40], .0068), 'vai', dau)
    # Mầm hai lá trên đỉnh
    soi([(v([[0, .035, .31], [.004, .03, .36], [0, .02, .40]]), [.013, .010, .008])], '#86b558', 'vai', dau); la(dau, (0, .02, .392), (-.8, -.25, .62), .17, '#a5cf63', .62, .008); la(dau, (0, .02, .392), (.85, -.2, .5), .15, '#b4d975', .62, .008)
    # Khăn vai kết bằng lá non, hai lớp
    for l, (rx, ry, z, n, dai) in enumerate(((.20, .15, .56, 13, .27), (.13, .105, .635, 11, .21))):
        for i in range(n):
            t = 6.283 * (i + .5 * l) / n + .1; la(than, (math.cos(t) * rx, math.sin(t) * ry, z), (math.cos(t) * .85, math.sin(t) * .8, -.62 + .12 * abs(math.cos(t))), dai, ('#4fae6e', '#3c9460', '#61bb76')[(i + l) % 3], .72, .011)
    # Dây da và mặt dây hình mầm bằng xương
    soi([(v([[-.085, -.10, .655], [-.05, -.215, .56], [0, -.262, .50], [.05, -.215, .56], [.085, -.10, .655]]), [.0065] * 5)], DATHU2, 'long', than)
    luoi(*duc(gop([.01, .012, .012], cau([0, -.272, .455], [.027, .015, .036], '#f6ead2'), ong([0, -.272, .485], [0, -.272, .505], .008, .007, '#f6ead2'), cau([-.026, -.272, .515], [.026, .010, .012], '#f6ead2', quay(0, 24, 0)), cau([.026, -.272, .515], [.026, .010, .012], '#f6ead2', quay(0, -24, 0))), [-.07, -.3, .4], [.07, -.24, .56], .004), 'xuong', than)
    # Ống tên gỗ sau vai
    o = khop('ong', than, (-.30, .15, .42)); o.rotation_euler = (rad(8), rad(-20), 0); luoi(*duc(gon(khoet(.006, ong([0, 0, -.2], [0, 0, .25], .062, .07, GO), ong([0, 0, .1], [0, 0, .4], .052, .056, GO), '#3a241a'), .005, 24, 4, .2), [-.1, -.1, -.28], [.1, .1, .34], .009), 'go', o)
    for z in (.2, .08): soi([(v([[math.cos(t) * .071, math.sin(t) * .071, z + .002 * t] for t in np.linspace(0, 12.6, 40)]), [.009] * 40)], DAY, 'long', o)
    for i, (x, y, z) in enumerate(((-.025, .01, .46), (.022, .02, .50), (0, -.025, .43), (.03, -.02, .47))):
        soi([(v([[x * .6, y * .6, 0], [x, y, z]]), [.0065, .0065])], '#eadbbd', 'xuong', o)
        for q in (0, 2.1, 4.2): la(o, (x, y, z - .09), (math.cos(q + i) * .28, math.sin(q + i) * .28, 1), .11, ('#f1e3c4', '#8fce7e')[i % 2], .36, .007)
def le_hai_trieu(cha):
    D, D2, C = '#e6b391', '#c98d6a', '#2a86bd'
    def ao(P): return ((P[:, 1] < 0) & (np.abs(P[:, 0]) < .055 + .30 * (P[:, 2] - .05).clip(0, .5) * .32)) * 1., '#efe0c6'
    than = than_tuong(cha, D, C, ao, w=.30); dau = dau_tuong(than, D, D2, '#2787bd', '#2f3d4f', cam=.070, ham=.100, xoay=(2, 0, 6), day_may=1.15)
    mai_toc(dau, 240, .25, ['#2f3d4f', '#3c4f66', '#28333f'], .012, 4, 1.02, (-.02, .13), (0, .02, -1))
    mai_truoc(dau, [[[x, -.09, .2], [x * 1.1, -.17, .165], [x * 1.25 + .012, -.188, .125], [x * 1.3 + .03, -.186, .082 + .014 * (i % 3)]] for i, x in enumerate(np.linspace(-.10, .10, 20))], ['#2f3d4f', '#3c4f66'], .0115)
    # Mũ thân thuyền úp: sống thuyền chạy ngang đỉnh, hai mũi thuyền chìa sang hai bên
    m = khop('mu', dau, (0, .015, .080)); m.rotation_euler = (rad(-4), rad(-4), 0)
    def hull(P, day):
        x, y, z = P.T; L_ = .34; t = np.clip(np.abs(x) / L_, 0, 1); w = .225 * (1 - t ** 2.3) + .006; zz = z - .05 * t ** 2.2; H = .20 * (1 - .74 * t ** 2.4) + .01; k = np.sqrt((y / w) ** 2 + (np.clip(zz, 0, 1) / H) ** 2); d = (k - 1) * np.minimum(w, H) * .7; return np.abs(d) - day, zz, k, t
    def mu(P):
        d, zz, k, t = hull(P, .012); d = np.maximum(d, -zz); d = np.maximum(d, np.abs(P[:, 0]) - .318); van = np.abs(((np.arctan2(zz, np.abs(P[:, 1]) / 1.0 + 1e-6) / 1.571 * 4.2) % 1) - .5) * 2; r = np.clip((van - .84) / .16, 0, 1); c = hx('#2f93cc') * (1 - .55 * r[:, None]); vi = ((zz < .034) * 1.)[:, None]; c = c * (1 - vi) + hx('#f3e2c0') * vi
        return (d + .004 * r) * .8, c
    luoi(*duc(gon(mu, .003, 20, 2, .12), [-.39, -.26, -.03], [.39, .26, .24], .0072), 'go', m)
    t = np.linspace(-1, 1, 40); soi([(v([[.342 * q, 0, .05 * abs(q) ** 2.2 + .20 * (1 - .74 * abs(q) ** 2.4) + .012] for q in t]), [.0135] * 40)], '#1f628e', 'go', m)
    for g in (-1, 1): soi([(v([[g * .315, 0, .085], [g * .355, 0, .085], [g * .385, 0, .12], [g * .375, 0, .165], [g * .345, 0, .17]]), [.021, .019, .016, .012, .005])], XUONG, 'xuong', m)
    soi([(v([[q * .30, -(.225 * (1 - (abs(q) * .30 / .34) ** 2.3) + .024), .05 * (abs(q) * .30 / .34) ** 2.2 + .036 + .004 * math.sin(i * 1.1)] for i, q in enumerate(np.linspace(-1, 1, 30))]), [.0085] * 30)], DAY, 'long', m)
    # Cổ áo dựng, vỏ sò và dây chão
    def co(P):
        x, y, z = P.T; r = np.hypot(x / 1.12, y); d = np.abs(r - (.125 + .28 * (z - .6).clip(0, 1))) - .014; d = np.maximum(np.maximum(d, .585 - z), z - .735); a = np.abs(np.arctan2(x, -y)); d = np.maximum(d, (.62 - a) * r); w = ((z > .715) * 1.)[:, None]; return d * .8, hx('#2376a8') * (1 - w) + hx('#efe0c6') * w
    luoi(*duc(co, [-.24, -.24, .57], [.24, .24, .76], .008), 'vai', than)
    for g in (-1, 1): soi([(v([[g * .10, -.155, .62], [g * .13, -.205, .5], [g * .11, -.225, .3], [g * .07, -.215, .05]]), [.015] * 4)], '#efe0c6', 'vai', than)
    soi([(v([[g * .13, -.06, .66], [g * .11, -.18, .585], [g * .06, -.235, .50], [0, -.258, .455]]), [.0085] * 4) for g in (-1, 1)], DAY, 'long', than)
    # Đèn chài: vỏ sò úp ngửa, lửa nhỏ trên bấc
    den_ = khop('den', than, (0, -.29, .37))
    def so(P):
        a = np.arctan2(P[:, 0], -P[:, 1]); d, _ = cau([0, 0, .03], [.078, .06, .062], XUONG)(P); d = np.maximum(np.abs(d + .006 * np.cos(a * 9)) - .007, P[:, 2] - .035); return d * .8, hx('#f0cfae') * (1 + .2 * np.cos(a * 9))[:, None].clip(0, 1.2)
    luoi(*duc(so, [-.1, -.09, -.05], [.1, .09, .06], .0045), 'vo', den_); luoi(*duc(cau([0, 0, .012], [.062, .048, .014], '#7a4b2c'), [-.08, -.07, -.02], [.08, .07, .04], .006), 'go', den_)
    luoi(*duc(gop(.018, cau([0, -.005, .045], [.022, .018, .026], '#ffb347'), ong([0, -.005, .05], [.008, -.005, .118], .017, .002, '#ffe08a')), [-.05, -.05, .0], [.05, .05, .14], .004), 'lua', den_)
    soi([(v([[g * .072, 0, .03], [g * .05, .012, .075], [0, .032, .09]]), [.005] * 3) for g in (-1, 1)], DAY, 'long', den_)
def ma_phi_van(cha):
    D, D2, C, T = '#cf9068', '#b0704c', '#cf3f64', ['#3a2528', '#4a2f31', '#2c1c20']
    def ao(P): x, y, z = P.T; return ((y < 0) & (x > -.02 + (.5 - z) * .55 - .02) & (x < .30 - .0 * z) & (z > .30 + (x) * .5) & (np.abs(x) < .13)) * 1., '#efe0c4'
    than = than_tuong(cha, D, C, ao, w=.275)
    def ve(P):
        x, y, z = P.T; w = np.zeros(len(P))
        for i in (0, 1): ax = np.abs(x); e = np.maximum(np.abs(z + .032 + i * .019 - (ax - .075) * .35) - .0052, np.maximum(.060 - i * .004 - ax, ax - .116 + i * .012)); w = np.maximum(w, np.clip(.5 - e / .004, 0, 1) * (y < 0))
        return w, '#d8385f'
    dau = dau_tuong(than, D, D2, '#96502c', '#3a2528', cam=.060, ham=.091, xoay=(1, 0, -14), nu=True, ve=ve, moi='#b2505a', day_may=.85, cuoi=.009)
    # Tóc chải ngược rồi bay hết về một bên theo gió
    r = R(8)
    def ngon(a, l, i): s = i * 1.7; return v([a, a + v([.05 * l, .11, .03]) * 1., a + v([.42 * l, .15, .00 + .05 * math.sin(s)]), a + v([.75 * l, .13, .055 + .06 * math.sin(s * 1.3)]), a + v([1.08 * l, .09, -.01 + .09 * math.sin(s * .7)])])
    for j, m in enumerate(T):
        soi_toc(dau, [(np.r_[v([p0, p1]), ngon(p2, r.uniform(.42, .82), r.uniform(0, 2.2))[1:]], [.011, .014, .015, .014, .010, .0015]) for p0, p1, p2 in ((v([math.sin(t) * .135, .03 - math.cos(t) * .168, .135 + r.uniform(-.01, .02)]), v([math.sin(t) * .12, .02 - math.cos(t) * .1, .235 + r.uniform(-.01, .012)]), v([.05 + math.sin(t) * .06, .13, .16 + r.uniform(-.09, .06)])) for t in r.uniform(-1.6, 1.6, 75))], m)
        soi_toc(dau, [(np.r_[v([a]), ngon(a, r.uniform(.5, .85), r.uniform(0, 2.2))[1:]], [.012, .015, .015, .011, .0015]) for a in (v([math.sin(t) * .15, .03 - math.cos(t) * .18, r.uniform(-.06, .14)]) for t in r.uniform(1.75, 4.4, 60))], m)
    luoi(*duc(cau([0, .045, .06], [.158, .175, .186], T[0]), [-.17, -.14, .1], [.17, .24, .26], .01), 'long', dau)
    soi_toc(dau, [(v([[g * .128, -.095, .12], [g * .152, -.125, .05], [g * .140 + .012, -.128, -.03], [g * .118 + .04, -.12, -.10 - .02 * i]]) + r.normal(size=3) * .006, [.008, .010, .007, .001]) for g in (-1, 1) for i in range(4)], T[1])
    # Dải buộc trán và hai đuôi lụa bay
    def dai(P):
        x, y, z = P.T; a = np.arctan2(x, -(y - .03)); r_ = np.hypot(x / .168, (y - .03) / .196); zc = .118 + .012 * np.cos(a) * -1; d = np.maximum(np.abs(r_ - 1) * .17 - .010, np.abs(z - zc) - .026); return d * .85, hx('#d8385f') * (1 - .3 * (np.abs(z - zc) > .019))[:, None]
    luoi(*duc(gon(dai, .0025, 30, 2, .1), [-.2, -.2, .06], [.2, .26, .18], .0055), 'vai', dau)
    for i, (dz, l, bw, ph) in enumerate(((.02, .62, .036, .3), (-.03, .5, .032, 1.6))):
        def lua(P, dz=dz, l=l, bw=bw, ph=ph): x, y, z = P.T; s = np.clip((x - .13) / l, 0, 1); yc = .06 + .05 * np.sin(s * 5 + ph); zc = .12 + dz + .07 * np.sin(s * 5.2 + ph) + .05 * s; b = bw * (.6 + .6 * s) * np.where(s > .86, 1 - .0 * s, 1); d = np.maximum(np.abs(y - yc) - .006, np.abs(z - zc) - b); d = np.maximum(d, np.maximum(.13 - x, x - .13 - l + .09 * (1 - np.abs(z - zc) / b).clip(0, 1))); return d * .6, hx('#e04a70') * (1 + .28 * np.cos(s * 10.4 + ph))[:, None]
        luoi(*duc(lua, [.1, -.03, -.06], [.8, .15, .34], .008), 'vai', dau)
    # Hình xoáy gió bằng xương trên trán
    t = np.linspace(0, 1, 34); soi([(v([[.002 + (.004 + .022 * q) * math.cos(9.5 * q + 1), -.176 + .003 * q, .108 + (.004 + .022 * q) * math.sin(9.5 * q + 1)] for q in t]), .0042 * np.ones(34))], '#fff0d6', 'xuong', dau)
    # Vạt áo chéo có viền, vòng xương hai vai, lông cổ
    soi([(v([[-.13, -.06, .665], [-.09, -.165, .585], [.0, -.222, .45], [.10, -.225, .28], [.18, -.195, .08]]), [.020] * 5)], '#f3dcb8', 'vai', than)
    for g in (-1, 1):
        for i, (rr, x, z, a) in enumerate(((.125, .262, .515, 52), (.115, .315, .455, 66), (.10, .352, .385, 78))): o = khop('v', than, (g * x, -.005, z)); o.rotation_euler = (0, rad(g * a), 0); luoi(*duc(gon(vong([0, 0, 0], rr, .0155, (XUONG, '#e6bfa0', XUONG)[i], None, 1.05), .003, 25, i, .15), [-.16, -.17, -.03], [.16, .17, .03], .006), 'xuong', o)
    for i, x in enumerate((-.045, .0, .042)): la(dau, (-.155, .02 + x * .4, .13), (-.65 - x, .35, .8 + x * 3), .15 + .03 * (i == 1), ('#f3e4c8', '#d8385f', '#f3e4c8')[i], .3, .007)
def sa_nhuoc_lan(cha):
    D, D2, C = '#b3724f', '#935539', '#dc9a26'; than = than_tuong(cha, D, '#e0ba86', w=.27)
    dau = dau_tuong(than, D, D2, '#1fa3a4', '#2f2024', cam=.060, ham=.091, xoay=(2, 0, 10), nu=True, moi='#8f3f3c', day_may=.95, cuoi=.004)
    mai_toc(dau, 150, .26, ['#33211f', '#45302b'], .012, 6, .98, (.0, .12), (0, -.02, -1))
    mai_truoc(dau, [[[x, -.09, .2], [x * 1.3, -.165, .16], [x * 1.65, -.17, .10], [x * 1.95, -.145, .03 - .02 * (i % 3)]] for i, x in enumerate([-.085, -.075, -.066, -.056, .056, .066, .075, .085, -.08, .08])], ['#33211f', '#45302b'], .012)
    # Mũ trùm nhiều nếp cát
    def nep(Q): return np.clip(np.sin((Q[:, 2] + .45 * np.abs(Q[:, 0]) + .25 * Q[:, 1]) * 62 + .8 * np.sin(Q[:, 0] * 14)) * 1.6 - .9, 0, 1) * .55, '#9a5f14'
    ht = mu_trum((.198, .225, .222), .34, C, (.143, .148, .02), duoi=-.24, gan=nep)
    def ht2(P): d, c = ht(P); Q = P - v([0, .035, .05]); return d - .0045 * np.sin((Q[:, 2] + .45 * np.abs(Q[:, 0]) + .25 * Q[:, 1]) * 62 + .8 * np.sin(Q[:, 0] * 14) + 2.6), c
    luoi(*duc(ht2, [-.26, -.26, -.26], [.26, .32, .32], .0065), 'vai', dau)
    # Diềm xòe như thằn lằn cổ diềm: màng da căng trên nan xương
    dm = khop('diem', dau, (0, .12, .0)); A = np.linspace(-2.05, 2.05, 13); RD = lambda a: .345 + .035 * np.cos(a)
    def mang(P):
        x, y, z = P.T; r = np.hypot(x, z - .02); a = np.arctan2(x, z - .02); k = np.abs(((a + 2.05) / (4.1 / 12)) % 1 - .5) * 2; Rm = RD(a) - .045 * (1 - k ** 2); yc = .02 - .30 * (r - .15) * .9; d = np.maximum(np.abs(y - yc - .018 * (1 - k)) - .006, r - Rm); d = np.maximum(d, .16 - r); d = np.maximum(d, (np.abs(a) - 2.05) * r); w = np.clip((r - .24) / .1, 0, 1)[:, None]; ve_ = np.clip(1 - np.abs(r - Rm + .035) / .008, 0, 1)[:, None]
        c = hx('#e8a838') * (1 - w) + hx('#b8651f') * w; return d * .6, c * (1 - ve_) + hx('#2ab3ad') * ve_
    luoi(*duc(mang, [-.41, -.12, -.26], [.41, .1, .43], .0078), 'vai', dm)
    soi([(v([[math.sin(a) * q, .012 - .27 * (q - .15), .02 + math.cos(a) * q] for q in np.linspace(.15, RD(a) + .035, 6)]), [.010, .010, .009, .008, .006, .002]) for a in A], '#f1e2c2', 'xuong', dm)
    # Kính xương khe hẹp đẩy lên trán
    k = khop('kinh', dau, (0, -.034, .185)); k.rotation_euler = (rad(-26), 0, 0)
    def kinh(P):
        x, y, z = P.T; a = np.arctan2(x, -y); r = np.hypot(x / .172, y / .182); h = .038 - .016 * np.exp(-(x / .022) ** 2) * (z < 0) - .010 * np.clip(np.abs(a) - .5, 0, 1); d = np.maximum(np.abs(r - 1) * .172 - .013, np.abs(z) - h); d = np.maximum(d, (np.abs(a) - 1.02) * .17); khe = np.maximum(np.abs(z - .004 + .05 * (np.abs(x) - .06) ** 2 * 8) - .0062, np.abs(np.abs(a) - .42) * .17 - .046); d = np.maximum(d, -khe); vk = np.minimum(np.abs(np.abs(z) - h + .009), 1); d = d + .0025 * (vk < .0022); return d * .85, np.where(((khe < .004) | (vk < .0022))[:, None], hx('#6a4a34'), hx('#ecdcbc'))
    luoi(*duc(gon(kinh, .002, 25, 2, .1), [-.19, -.21, -.06], [.19, -.04, .06], .0042), 'xuong', k); luoi(*duc(lambda P: (np.maximum(np.maximum(np.abs(np.hypot(P[:, 0] / .150, P[:, 1] / .162) - 1) * .15 - .003, np.abs(P[:, 2] - .004) - .02), np.abs(P[:, 0]) - .13), np.broadcast_to(hx('#22161a'), P.shape)), [-.16, -.18, -.03], [.16, -.05, .04], .006), 'long', k)
    # Khăn cổ quấn ba lớp
    for i, (z, rx, ry, rr, ng) in enumerate(((.575, .205, .17, .062, 8), (.64, .172, .15, .056, -10), (.70, .148, .135, .046, 6))):
        o = khop('kh', than, (0, -.01, z)); o.rotation_euler = (rad(8), rad(ng), 0)
        def kh(P, rx=rx, ry=ry, rr=rr, i=i): a = np.arctan2(P[:, 1], P[:, 0]); q = np.hypot(P[:, 0] / rx, P[:, 1] / ry) - 1; vn = np.sin(P[:, 2] * 120 + 2.4 * np.sin(a * 3 + i)) ; d = np.hypot(q * min(rx, ry), P[:, 2]) - rr - .0045 * vn; return d * .8, hx(('#d08d1f', '#e2a432', '#c98420')[i]) * (1 + .12 * vn)[:, None]
        luoi(*duc(kh, [-.29, -.26, -.08], [.29, .26, .08], .008), 'vai', o)
    # Dây da chéo và đĩa đá giữ giọt nước xưa
    soi([(v([[-.25, -.10, .56], [-.13, -.21, .38], [.02, -.20, .18], [.12, -.18, .02]]), [.016] * 4)], DATHU2, 'long', than)
    o = khop('dia', than, (.075, -.235, .40)); o.rotation_euler = (rad(-14), 0, 0); luoi(*duc(gon(khoet(.006, ong([0, .006, 0], [0, -.012, 0], .052, .048, '#8f8798'), cau([0, -.05, 0], [.036, .034, .036], '#8f8798')), .003, 20, 5, .2), [-.08, -.08, -.08], [.08, .08, .08], .005), 'da_tang', o); luoi(*duc(gop(.014, cau([0, -.036, -.008], [.017, .011, .017], '#37e0cf'), ong([0, -.036, 0], [0, -.034, .028], .010, .001, '#7ff2e2')), [-.03, -.06, -.04], [.03, -.01, .045], .003), 'lua', o)
    soi([(v([[.0, -.14, .60], [.05, -.21, .5], [.075, -.232, .452]]), [.006] * 3), (v([[.16, -.12, .59], [.11, -.205, .5], [.075, -.232, .452]]), [.006] * 3)], DAY, 'long', than)
