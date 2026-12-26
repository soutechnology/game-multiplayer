"""Đồ nghề để mỗi tướng có mặt mũi, tay chân, quần áo riêng, không dùng chung một bộ: mắt thật, mặt nữ, bàn chân trần, quần, dây quấn."""
from tuong_voc import *
from tuong_dem import _huong
td.CHAT.update(mat=(.12, 0, [], 0, 0, 0), da_min=(.50, .14, [(60, .05, 1), (260, .10, 1)], .05, .50, 0))  # mắt ướt, da mịn
def mat_that(x=.043, y=-.100, z=.0205, r=.0185, mau='#5b3a1e', nhin=(0, 0), mi=.35, xech=10, da=None):
    """Mắt người có lòng trắng, tròng và đốm sáng. nhin: liếc ngang, dọc. mi: mí trên sụp tới đâu (1 là mở to, 0 là che nửa mắt)."""
    for s in (-1, 1):
        o = V(s * x, y, z); h = V(nhin[0], -1, nhin[1]); h /= np.linalg.norm(h)
        def f(P): q = (P - o) / np.maximum(np.linalg.norm(P - o, axis=1), 1e-6)[:, None]; g = np.degrees(np.arccos(np.clip(q @ h, -1, 1))); dom = np.linalg.norm(q - (h + V(-.22, 0, .25)) / np.linalg.norm(h + V(-.22, 0, .25)), axis=1) < .15; c = np.where((g < 34)[:, None], hx(mau) * (1.35 - .5 * (g / 34))[:, None], hx('#e9dfcf')); c = np.where(((g > 29) & (g < 35))[:, None], hx('#1c120c'), c); c = np.where((g < 14)[:, None], hx('#080504'), c); return np.linalg.norm(P - o, axis=1) - r, np.where(dom[:, None], hx('#ffffff'), c)
        dau_dung(f, o - r - .004, o + r + .004, .0022, 'mat'); n = V(s * math.sin(math.radians(xech)), .25, -math.cos(math.radians(xech))); n /= np.linalg.norm(n); R1 = r * 1.13
        dau_dung(lambda P: (np.maximum(np.linalg.norm(P - o, axis=1) - R1, (P - o) @ n + r * mi), np.where((((P - o) @ n + r * mi) > -.0022)[:, None], hx('#1a0e0a'), hx(da or td.DA) * .92)), o - R1 - .004, o + R1 + .004, .0022, 'da_min')
def mat_nu(son=None, mau_son=None, mat='#6b4220', moi='#a8443c', nhin=(0, 0), cuoi=.3, mi=.42):
    """Mặt nữ: gò má cao, cằm thon, mắt xếch kẻ đen. son(P): vệt sơn trên mặt."""
    da = td.DA; F = [cau([0, .015, .045], [.090, .112, .106], da), cau([0, -.044, .002], [.073, .066, .084], da), cau([0, -.074, -.078], [.026, .028, .026], da)]; so = [.03, .035]
    for s in (-1, 1): F += [cau([s * .046, -.082, -.020], [.024, .022, .020], da, quay(y=s * 20)), ong([s * .018, -.110, .047], [s * .066, -.082, .062], .0100, .0070, da), cau([s * .044, -.052, -.062], [.022, .034, .030], da), cau([s * .092, .010, .006], [.010, .021, .030], da)]; so += [.020, .014, .022, .010]
    F += [ong([0, -.108, .042], [0, -.1300, -.012], .0070, .0095, da), cau([.010, -.1185, -.016], [.008, .010, .007], da), cau([-.010, -.1185, -.016], [.008, .010, .007], da)]; so += [.012, .006, .006]; f = gop(so, *F)
    for s in (-1, 1): f = khoet(.006, f, cau([s * .040, -.116, .0190], [.0245, .030, .0125], da, quay(y=-s * 15)), '#241210')
    M = [ong([-.021, -.107, -.0520 + .006 * cuoi], [0, -.1145, -.0525], .0040, .0068, moi), ong([.021, -.107, -.0520 + .010 * cuoi], [0, -.1145, -.0525], .0040, .0068, moi), ong([-.015, -.107, -.0615], [.015, -.107, -.0615], .0066, .0066, moi)]; f = gop([.004, .003, .003], f, *M); f = khoet(.002, f, ong([-.021, -.118, -.0565 + .006 * cuoi], [.022, -.118, -.0565 + .011 * cuoi], .0016, .0016, moi), '#2a0d0b')
    def ve(P): d, c = f(P); t = c.max(1, keepdims=True) < .05; c = c * (1 + .05 * nhieu(P, 14, 4))[:, None]; c = np.where((son(P)[:, None]) & ~t, hx(mau_son or td.PHE), c) if son else c; return d - .0003 * nhieu(P, 70, 3), c
    dau_dung(ve, (-.115, -.165, -.125), (.115, .14, .165), .0034, 'da_min'); mat_that(.040, -.0945, .0185, .0180, mat, nhin, mi, 12)
    for s in (-1, 1): don(cong([[s * .017, -.1135, .0165], [s * .032, -.1195, .0305], [s * .050, -.1080, .0320], [s * .069, -.0860, .0330]], 20), np.interp(np.linspace(0, 1, 20), [0, .6, 1], [.0014, .0030, .0010]), '#120a08', 'da_thu', 8); don(cong([[s * .016, -.1170, .0500], [s * .040, -.1120, .0640], [s * .070, -.0860, .0660]], 18), np.interp(np.linspace(0, 1, 18), [0, .4, 1], [.0042, .0046, .0012]), '#1a0f0c', 'da_thu', 8)
def quan(mau, k0=1.35, k1=1.5, tan=.75, nep=.010, ve=None, loai='vai', nhun=1., day=46):
    """Quần theo từng chân: k0, k1 là độ rộng ở đùi và quanh gối so với chân, tan: tới đâu trên ống chân (0 gối, 1 cổ chân)."""
    q0 = .35 + .65 * td.KC; nhan('chan', lambda P: np.clip((td.hong[2] - P[:, 2]) / .8, 0, 1) * .25 * nhun)
    for a, b, c in ((td.HT, td.GT, td.BT), (td.HP, td.GP, td.BP)):
        e = b + (c - b) * tan; f = gop(.05, ong(a, b, .108 * q0 * k0, .072 * q0 * k1, mau), ong(b, e, .072 * q0 * k1, .050 * q0 * k1, mau), cau(td.hong - V(0, 0, .035), [td.VOC['hong'][0] + .022, td.VOC['hong'][1] + .022, .125], mau)); d = (e - a) / np.linalg.norm(e - a); ng = (e - b) / np.linalg.norm(e - b)
        def g(P): s_ = (P - a) @ d; u = np.arctan2((P - a) @ np.cross(d, V(0, 1, 0)), P[:, 1] - a[1]); w = np.sin(s_ * day + 2.2 * np.sin(u * 2) + u); return np.maximum(f(P)[0] - nep * w - .003 * nhieu(P, 26, 3), (P - e) @ ng), (ve(P, hx(mau) * (.86 + .16 * w)[:, None]) if ve else hx(mau) * (.86 + .16 * w)[:, None])
        A = np.array([a, b, e, td.hong + V(td.VOC['hong'][0] - .10, 0, 0), td.hong - V(td.VOC['hong'][0] - .10, 0, 0)]); dung(g, A.min(0) - .19 * q0 * k0, A.max(0) + .19 * q0 * k0, .0078, loai)
    nhan('than')
def ban_chan(b, h=(0, -1, 0), len_=(0, 0, 1), k=1., mau=None, tren=1):
    """Bàn chân trần có ngón. h: hướng mũi chân, len_: hướng mu bàn chân."""
    nhan('chan'); m = mau or td.DA2; h = V(*h) / np.linalg.norm(h); l = V(*len_) - h * (h @ V(*len_)); l /= np.linalg.norm(l); x = np.cross(h, l) * tren; R = np.stack([x, -h, l], 1); F = [ong([0, .035, .012], [0, .030, -.030], .040, .038, m), ong([0, .02, -.025], [0, -.115, -.046], .038, .030, m), cau([0, -.115, -.052], [.050, .040, .022], m)]; F += [ong([-.036 + .018 * i, -.135, -.054], [-.041 + .0195 * i, -.168 - .010 * math.sin(i * .9 + .6), -.058], .0125 + .004 * (i == 0), .0105 + .004 * (i == 0), m) for i in range(5)]
    f = gop([.03, .025] + [.008] + [.004] * 4, *F); dung_o(lambda P: (f(P)[0], f(P)[1] * (1 + .12 * nhieu(P, 14, 2))[:, None]), V(-.075, -.21, -.085), V(.075, .085, .055), .0055, 'da', V(*b), R, k); nhan('than')
def tay_xoe(c, h, ngua, s=1, k=None, cong_=.25):
    """Bàn tay mở. h: hướng ngón, ngua: hướng lòng bàn tay, cong_: ngón cong vào lòng bao nhiêu."""
    nhan('tay'); k = k or td.TL['tay']; m = td.DA; h = V(*h) / np.linalg.norm(h); n = V(*ngua); n = n - h * (h @ n); n /= np.linalg.norm(n); x = np.cross(h, n) * s; R = np.stack([x, n, h], 1); F = [ong([0, 0, -.045], [0, 0, .0], .026, .028, m), hop([0, 0, .030], [.034, .012, .030], .012, m)]
    for i in range(4): p = V(-.030 + .020 * i, 0, .058 - .004 * abs(i - 1.4)); l = (.044, .052, .050, .038)[i]; q = p + V((i - 1.5) * .006, cong_ * l * .5, l * .55); e = q + V((i - 1.5) * .004, cong_ * l * 1.1, l * .5); F += [ong(p, q, .0115, .0105, m), ong(q, e, .0105, .0085, m)]
    F += [ong([.028, .004, .005], [.055, .016, .030], .014, .012, m), ong([.055, .016, .030], [.062, .024, .058], .012, .009, m)]; f = gop([.014] + [.004] * (len(F) - 2), *F); dung_o(lambda P: (f(P)[0], f(P)[1] * (1 + .10 * nhieu(P, 30, 1))[:, None]), V(-.08, -.05, -.08), V(.09, .10, .14), .0038 * k, 'da', V(*c), R * [s, 1, 1] if s < 0 else R, k); nhan('than')
def day_boc(a, b, t0, t1, r0, r1, mau, r=.008, vong_=9, loai='vai', nd='tay', cheo=False):
    """Dây hoặc vải quấn quanh tay, chân từ a tới b, khoảng t0..t1; cheo: quấn hai chiều đan nhau."""
    nhan(nd); d = b - a; L = np.linalg.norm(d); H = _huong(d / L); u = np.linspace(0, 1, vong_ * 16)
    for s in ((1, -1) if cheo else (1,)): w = u * vong_ * 6.283 * s; q = r0 + (r1 - r0) * u; ong_cong(a + d * (t0 + (t1 - t0) * u)[:, None] + (np.cos(w)[:, None] * H[:, 0] + np.sin(w)[:, None] * H[:, 1]) * q[:, None], r, mau, loai, 8)
    nhan('than')
