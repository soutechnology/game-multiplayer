"""Vóc dáng riêng của từng tướng: cao thấp, gầy béo, nam nữ, già trẻ; áo, váy ôm theo thân; và bộ khớp để tướng cử động."""
from tuong_dau import *
from tuong_than import tam as tam_luoi, _huong
# ---------- Vóc ----------
def voc(phe, da, da2, hz=.80, lung=1., vai=.34, nguc=(.27, .16, .21), eo=(.18, .12), hong=(.19, .13), bung=None, nu=False, k=1.2, kc=1.2, net=1., dau=1.1, tay=1.5, lech=(0, 0), nga=0., xeo=0., co_dai=0., nghieng=(6, 0, 0), xam=True,
        KP=(-.62, 0, 1.06), NAM=(-.52, -.40, 1.12), KT=(.62, .05, 1.08), CT=(.66, -.14, .86), GT=(.30, -.05, .44), BT=(.36, .08, .09), GP=(-.28, -.12, .44), BP=(-.32, -.02, .09)):
    """hz: háng cao bao nhiêu (chân dài ngắn). lung: lưng dài. nguc, eo, hong: bán kính ngang, dày. bung: (nhô ra, bán kính, hạ xuống). net: cơ nổi rõ 0 đến 1.
    k, kc: tay, chân to nhỏ. nga: ngực chồm tới trước. xam: có vằn xăm ở bắp tay. xeo: vai trái cao hơn. Khớp KP… BP là toạ độ thật."""
    H = V(lech[0], lech[1], hz); g = dict(TL=dict(vai=vai, dau=dau, co=k, tay=tay, vk=1.42, chan=hz, sung=1.25), k=k, KC=kc, vai=vai, ch=hz / .98, dz=hz - .98, s_=vai - .285, DA=da, DA2=da2, PHE=phe, hong=H + V(0, 0, .02))
    g['nguc'] = V(0, -.02 - nga * .8, hz + .46 * lung); g['VT'], g['VP'] = V(vai, .01 - nga, hz + .595 * lung + xeo), V(-vai, .01 - nga, hz + .595 * lung - xeo); g['co_'] = V(-.01, -.04 - nga, hz + .70 * lung + co_dai * .5); g['dau'] = g['co_'] + V(-.01, -.115, .115 + co_dai * .5)
    g['KP'], g['NAM'], g['KT'], g['CT'], g['GT'], g['BT'], g['GP'], g['BP'] = (V(*q) for q in (KP, NAM, KT, CT, GT, BT, GP, BP)); e = g['KP'] - g['NAM']; g['CP'] = g['NAM'] + e / np.linalg.norm(e) * .076 * tay
    g['HT'], g['HP'] = H + V(hong[0] * .60, 0, 0), H + V(-hong[0] * .60, 0, 0); g['Rd'] = quay(x=nghieng[0], y=nghieng[1], z=nghieng[2]); g['qd'] = dau * 1.18; g['EOX'] = eo[0] * 1.12; g['DAIR'] = (hong[0] + .012, hong[1] + .022)
    g['VOC'] = dict(nguc=nguc, eo=eo, hong=hong, bung=bung, nu=nu, net=net, xam=xam)
    for a, b in g.items(): setattr(td, a, b)
    CU_DONG.clear(); nhan('than')
def than_voc(ve_son=None):
    """Nặn thân theo vóc đã đặt. Người gầy, người béo, phụ nữ đều dùng chung hàm này."""
    q = td.VOC; k, kc, vai, net, nu, DA, DA2 = td.k, td.KC, td.vai, q['net'], q['nu'], td.DA, td.DA2; H, N, C = td.hong, td.nguc, td.co_; VT, VP = td.VT, td.VP; T = '#5b2f20'; rn, re, rh = V(*q['nguc']), q['eo'], q['hong']; vz = (VT[2] + VP[2]) / 2; W = giua(H, N, .42); dn = max(net, .25)
    nen = gop(.055, cau(N + V(0, .02, .01), rn, DA), cau(W, [re[0], re[1], .175 * (N[2] - H[2]) / .44], DA), cau(H - V(0, 0, .01), [rh[0], rh[1], .115 + (.03 if nu else 0)], DA2), ong(C + V(0, .04, -.11), C + V(0, -.02, .09), .062 * (.55 + .45 * k), .052 * (.55 + .45 * k), DA))
    if q['bung']: nho, rb, ha = q['bung']; nen = gop(.07, nen, cau(W + V(0, -nho, -ha), [rb * 1.12, rb, rb * .98], DA))
    Y = lambda x, z: float(truoc(nen, x, z, tu=-.8)[0]); B, S, vu = [], [], []; A = lambda s, *f: (B.extend(f), S.extend([s] * len(f)))
    for s, U in ((1, VT), (-1, VP)):
        A(.030, ong(C + V(s * .03, .045, .02), U + V(-s * .05, .025, .030), (.050 if nu else .060) * k ** .8, .050 * k ** .8, DA))
        px, pz = s * rn[0] * .40, N[2] + .065; py = Y(px, pz)
        if nu: vu.append(cau([px * .98, py + .020, pz - .025], [rn[0] * .345, .068, rn[0] * .345], DA)); A(.022, vu[-1])
        elif q['bung'] and net < .5: A(.020, cau([px * 1.05, py + .020, pz - .030], [rn[0] * .42, .060, .078], DA, quay(y=s * 10)))
        else: A(.012, cau([px, py + .012, pz], [rn[0] * .47, .046 * (.5 + .5 * net) * k ** .4, .078], DA, quay(y=s * 14, z=s * 14)), cau([px + s * .045, py + .032, pz + .042], [rn[0] * .36, .040 * k ** .4, .050], DA, quay(y=s * -22, z=s * 20)))
        if net > .3 and not q['bung']:
            buoc = .072 * (N[2] - H[2]) / .44 * .95
            for i in range(4): z = giua(H, N, .82)[2] - buoc * i; x = s * (re[0] * .215 - .003 * i); A(.007, hop([x, Y(x, z) + .021 - .013 * net, z + s * .004], [re[0] * .185, .021, buoc * .43 if i < 3 else .042], .016, DA, quay(z=s * 10)))
            for i in range(3): z = N[2] - .060 - .045 * i; x = s * (rn[0] * .72 - .012 * i); A(.009, cau([x, Y(x, z) + .012, z], [.036, .020, .015 + .003 * net], DA, quay(y=s * 32, z=s * 40)))
            for i in range(2): z = H[2] + .14 - .070 * i; x = s * (re[0] * .62 - .006 * i); A(.012, cau([x, Y(x, z) + .014, z], [.032, .024, .050], DA, quay(y=s * -24, z=s * 34)))
            if not nu: vu.append(cau(N + V(s * rn[0] * .70, .05, -.03), [.050 * k ** .5, .10, .145], DA, quay(y=s * 20))); A(.030, vu[-1])
        if not nu: A(.012, ong(C + V(s * .038, -.038, .05), V(s * .020, N[1] - rn[1] * .80, vz + .004), .016, .011, DA), ong([s * .020, N[1] - rn[1] * .76, vz], U + V(-s * .05, -.050, .040), .013, .016, DA))
        else: A(.030, ong([s * .024, N[1] - rn[1] * .70, vz + .002], U + V(-s * .05, -.036, .036), .010, .013, DA)); A(.026, ong(C + V(s * .034, -.026, .05), V(s * .020, N[1] - rn[1] * .66, vz + .004), .012, .008, DA))
        if nu: A(.040, cau(H + V(s * rh[0] * .52, .055, -.045), [rh[0] * .55, .105, .115], DA2))
    for a, b, c, s in ((VT, td.KT, td.CT, 1), (VP, td.KP, td.CP, -1)):
        d = b - a; d /= np.linalg.norm(d); e = c - b; e /= np.linalg.norm(e); tr = V(0, -1, 0) - d * (d @ V(0, -1, 0)); tr /= np.linalg.norm(tr); ng = np.cross(d, tr); ng *= np.sign(ng[0] * s) or 1; Hu = _huong(d); E = _huong(e); m = .55 + .45 * net; L1 = np.linalg.norm(b - a) / .42; L2 = np.linalg.norm(c - b) / .32
        A(.020, ong(a, b, .058 * k, .042 * k, DA)); A(.010 + .012 * (1 - net), cau(a + d * .035 + ng * .026 * k, [.060 * k, .066 * k, .100 * k ** .5], DA, Hu), cau(a + d * .025 + tr * .042 * k * m, [.048 * k, .044 * k, .090 * k ** .5], DA, Hu), cau(a + d * .025 - tr * .044 * k * m, [.050 * k, .044 * k, .090 * k ** .5], DA, Hu))
        A(.010 + .012 * (1 - net), cau(giua(a, b, .60) + tr * .030 * k * m, [.044 * k, .041 * k, .092 * L1], DA, Hu), cau(giua(a, b, .52) - tr * .030 * k * m, [.042 * k, .042 * k, .100 * L1], DA, Hu)); A(.014, ong(b, c, .043 * k, .029 * (.4 + .6 * k), DA)); A(.012, cau(giua(b, c, .27) + ng * .017 * k * m, [.038 * k, .042 * k, .096 * L2], DA, E), cau(giua(b, c, .30) - ng * .015 * k * m, [.036 * k, .040 * k, .094 * L2], DA, E), cau(b - tr * .015, .034 * k, DA))
    q0, q1 = .35 + .65 * kc, .4 + .6 * kc
    for a, b, c, s in ((td.HT, td.GT, td.BT, 1), (td.HP, td.GP, td.BP, -1)):
        d = b - a; L = np.linalg.norm(d); d /= L; e = c - b; Lc = np.linalg.norm(e); e /= Lc; Hu = _huong(d); m = .4 + .6 * net
        A(.035, ong(a, b, (.102 if nu else .094) * q0, .056 * q1, DA2)); A(.014 + .016 * (1 - net), cau(giua(a, b, .46) + V(s * .040 * m, -.038 * m, 0), [.050 * kc, .054 * kc, L * .37], DA2, Hu), cau(giua(a, b, .50) + V(-s * .012, -.052 * m, 0), [.042 * kc, .044 * kc, L * .35], DA2, Hu), cau(giua(a, b, .80) + V(-s * .032 * m, -.032 * m, 0), [.034 * kc, .034 * kc, .060], DA2, Hu), cau(b + V(0, -.040 * q1, .005), [.040 * q1, .030, .046], DA2)); A(.018, ong(b, c, .047 * q1, .034 * q1, DA2), cau(giua(b, c, .30) + V(s * .008, .036 * kc ** .5, 0), [.048 * kc, .048 * kc, Lc * .29], DA2, _huong(e)))
    f1 = gop(S, nen, *B); THAN['om'] = gop(.026, nen, *vu) if vu else nen
    if not nu and net > .3 and not q['bung']: yb = Y(0, N[2] - .1); f1 = khoet(.016, f1, ong([0, Y(0, N[2] + .11) - .010 - .02 * k, N[2] + .11], [0, Y(0, N[2]) - .010 - .015 * k, N[2]], .012, .012, DA)); f1 = khoet(.010, f1, ong([0, yb - .012 * net, N[2] - .06], [0, Y(0, H[2] + .05) - .012 * net, H[2] + .05], .0075, .0075, DA))
    z0 = W[2] - .05 if not q['bung'] else W[2] - q['bung'][2] - .02; f1 = khoet(.007, f1, cau([0, Y(0, z0) - .004, z0], [.008, .016, .011], DA)) if not nu else f1
    def ve(P):
        d, c = f1(P); c = np.array(c) * (1 + .10 * nhieu(P, 9, 8))[:, None]; lom = np.clip((f1(P + V(0, -.010, .004))[0] - d - .0066) / -.006, 0, 1)[:, None]; c = c * (1 - .45 * lom) + hx(T) * .45 * lom
        for a, b in ((VT, td.KT), (VP, td.KP)) if q['xam'] else (): e = b - a; t = (P - a) @ e / (e @ e); near = np.linalg.norm(P - a - t[:, None] * e, axis=1) < .15 * k; c = np.where((near & (np.abs(((t - .66) / .085) % 1 - .5) < .27) & (t > .62) & (t < .92) & (nhieu(P, 30, 5) > -.8))[:, None], hx(td.PHE) * .85, c)
        if ve_son is not None: m, w = ve_son(P); c = c * (1 - w[:, None]) + m * w[:, None]
        return d - .0012 * nhieu(P, 60, 2), c
    THAN['f'] = f1; J = np.array([td.KP, td.CP, td.KT, td.CT, td.GT, td.GP, td.BT, td.BP, VT, VP]); lo = np.minimum(J.min(0) - .15 * max(k, .9), [-rn[0] - .08, N[1] - rn[1] - .16, 0]); hi = np.maximum(J.max(0) + .15 * max(k, .9), [rn[0] + .08, .30, C[2] + .12]); lo[2] = .02
    if q['bung']: lo[1] = min(lo[1], H[1] - q['bung'][0] - q['bung'][1] - .06); hi[0] = max(hi[0], q['bung'][1] * 1.2 + .05); lo[0] = min(lo[0], -q['bung'][1] * 1.2 - .05)
    dung(ve, lo, hi, .0088, 'da')
# ---------- Áo ôm, váy, áo dài ----------
def ao_om(z0, z1, mau, day=.012, loai='vai', ve=None, ho=0., nep=.0, step=.0075):
    """Áo ôm sát thân từ z0 tới z1. ho: khe hở trước ngực (nửa bề rộng)."""
    f = THAN['om']; q = td.VOC; nhan('than'); rb = q['bung'][1] * 1.15 if q['bung'] else 0; x = max(q['nguc'][0], q['hong'][0], rb) + .06; yb = min(td.nguc[1] - q['nguc'][1], td.hong[1] - q['hong'][1], (td.hong[1] - q['bung'][0] - q['bung'][1]) if q['bung'] else 9) - .10
    def g(P):
        d, _ = f(P); d = d - day - nep * np.sin(P[:, 2] * 95 + P[:, 0] * 14) - .0018 * nhieu(P, 30, 4); d = np.maximum(d, np.maximum(z0 + .010 * np.sin(P[:, 0] * 26) - P[:, 2], P[:, 2] - z1)); d = np.maximum(d, ho * np.clip((P[:, 2] - z0) / (z1 - z0) * 1.4, .15, 1) - np.abs(P[:, 0]) - 9 * (P[:, 1] > .02)) if ho else d; c = hx(mau) * (1 + .16 * nhieu(P, 12, 3))[:, None]; vi = (P[:, 2] < z0 + .022 + .010 * np.sin(P[:, 0] * 26)) | (P[:, 2] > z1 - .018)
        return d, (ve(P, c) if ve else np.where(vi[:, None], hx(td.PHE), c))
    dung(g, V(-x, yb, z0 - .02), V(x, .30, z1 + .02), step, loai)
def vay(z0, z1, r0, r1, mau, vien=None, ho=0., nep=9, sau=.030, tam=None, loai='vai', rach=0., van=None, mem=.8, bay=(0, 0), day_=1., seed=3):
    """Vạt vải quanh người từ z0 (trên) xuống z1. r0, r1: bán kính (ngang, dày). ho: nửa góc hở phía trước (độ). bay: gấu váy dạt đi đâu."""
    tam = td.hong if tam is None else V(*tam); nu, nv = 200, 70; h = math.radians(ho); U, W = np.meshgrid(np.linspace(h, 2 * np.pi - h, nu), np.linspace(0, 1, nv)); a, w = U.ravel() - np.pi / 2, W.ravel(); g = RS(seed); rc = np.interp(a, np.linspace(a.min(), a.max(), 40), 1 - rach * g.uniform(size=40)); gap = np.sin(a * nep + 1.2 * np.sin(a * 2 + seed) + w * 1.2); b = w ** .85
    rx = r0[0] + (r1[0] - r0[0]) * b + sau * gap * w ** .8; ry = r0[1] + (r1[1] - r0[1]) * b + sau * gap * w ** .8; z = z0 + (z1 - z0) * w * rc; P = np.c_[tam[0] + np.cos(a) * rx + bay[0] * w ** 1.6, tam[1] + np.sin(a) * ry + bay[1] * w ** 1.6, z]
    nhan('vay', lambda Q: np.clip((z0 - Q[:, 2]) / max(z0 - z1, .1), 0, 1) ** 1.2 * mem); m = hx(mau) * (.80 + .28 * gap)[:, None] * (1 + .12 * nhieu(P, 9, 2))[:, None]; v = (w > .92) | ((np.abs(U.ravel() - h) < .06) | (np.abs(U.ravel() - 2 * np.pi + h) < .06) if ho else False); m = np.where(np.broadcast_to(v, w.shape)[:, None], hx(vien or td.PHE) * .9, m)
    if van is not None: m = np.where(van(a, w)[:, None], hx(vien or td.PHE) * .8, m)
    tam_luoi(P, nu, nv, m, loai); nhan('than')
def that_lung(mau, z=None, day=.030, cao=.05, duoi_=True, loai='vai'):
    """Khăn thắt lưng, hai đuôi thả bên hông."""
    nhan('than'); z = z or td.hong[2] + .06; f0 = THAN['om']; q = td.VOC; x = max(q['hong'][0], q['eo'][0], (q['bung'] or (0, 0))[1] * 1.12) + .09; f = lambda P: (np.maximum(f0(P)[0] - day * (.75 + .25 * np.sin((P[:, 2] - z) * 150 + P[:, 0] * 8)), np.abs(P[:, 2] - z - .02 * P[:, 0]) - cao) - .004, hx(mau) * (.85 + .3 * np.sin((P[:, 2] - z) * 150 + P[:, 0] * 8))[:, None]); y = -(q['bung'][0] + q['bung'][1] if q['bung'] else q['hong'][1]) - .14 + td.hong[1]; dung(f, V(-x, y, z - cao - .03), V(x, .28, z + cao + .03), .0068, loai)
    if duoi_: p = V(td.hong[0] + q['hong'][0] * .75, td.hong[1] - q['hong'][1] * .95, z); [_dai(p, (.25 + .3 * i, -.15, -1), .34 + .08 * i, .040, mau, i) for i in range(2)]
def _dai(p, h, dai, rong, mau, seed): nhan('vay', lambda P: np.clip(np.linalg.norm(P - p, axis=1) / .35, 0, 1)); h = V(*h) / np.linalg.norm(h); U, W = np.meshgrid(np.linspace(-1, 1, 9), np.linspace(0, 1, 40)); u, w = U.ravel(), W.ravel(); x = np.cross(h, [0, 1, 0]); P = p + h * (w * dai)[:, None] + x * (u * rong * (.6 + .6 * w))[:, None] + V(0, -1, 0) * (.02 + .02 * np.sin(w * 7 + seed + u * 2) * w)[:, None]; tam_luoi(P, 9, 40, hx(mau) * (.75 + .3 * np.cos(u * 3 + w * 5))[:, None], 'vai'); nhan('than')
# ---------- Khớp cử động ----------
def _quay(d): return quay(*d)
def _kc(P, a, b): d = b - a; t = np.clip((P - a) @ d / (d @ d), 0, 1); return np.linalg.norm(P - a - t[:, None] * d, axis=1)
def _mem(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
TRONG = {}
def gan_khop():
    """Tính một lần: mỗi điểm bám khớp nào. Gọi sau khi nặn xong cả người."""
    TRONG.clear(); k = td.k; rn = td.VOC['nguc'][0] if hasattr(td, 'VOC') else td.vai * .75
    for i, (o, P, loai, m) in enumerate(CU_DONG):
        n = len(P); w = {'dau': np.zeros(n), 'P': np.zeros(n), 'CP': np.zeros(n), 'T': np.zeros(n), 'CT': np.zeros(n)}
        if loai in ('dau', 'giot'): w['dau'][:] = loai == 'dau'
        elif loai in ('vu_khi', 'lua'): w['CP'][:] = w['P'][:] = 1
        elif loai == 'vu_khi_t': w['CT'][:] = w['T'][:] = 1
        elif loai in ('vay', 'chan', 'vach'): pass
        else:
            than = np.minimum(_kc(P, td.hong, td.nguc + V(0, 0, .06)) - rn * .92, _kc(P, td.nguc + V(0, 0, .08), td.co_) - .10)
            for a, b, c in ((td.HT, td.GT, td.BT), (td.HP, td.GP, td.BP)): than = np.minimum(than, np.minimum(_kc(P, a, b) - .085 * td.KC, _kc(P, b, c) - .060 * td.KC))
            for t, a, b, c in (('P', td.VP, td.KP, td.CP), ('T', td.VT, td.KT, td.CT)):
                s = np.sign(a[0]); tren = _kc(P, a, b) - .062 * k; duoi_ = _kc(P, b, c + (c - b) * .5) - .055 * k; tay = np.minimum(tren, duoi_); e = b - a; e = e / np.linalg.norm(e); g_ = c - b; g_ = g_ / np.linalg.norm(g_)
                w[t] = _mem(than - tay, -.03, .06) * _mem((P - a) @ (e * .6 + V(s, 0, 0) * .6), -.06, .05); w[t] = np.maximum(w[t], (duoi_ < .05) * (than > .02) * 1.) if loai == 'tay' else w[t]; w['C' + t] = _mem((P - b) @ (e + g_), -.05, .05) * _mem(tren - duoi_, -.05, .05) * w[t]
            if loai == 'tay': tr = P[:, 0].mean() > 0; t = 'T' if tr else 'P'; w[t][:] = 1; w['C' + t][:] = 1
        TRONG[i] = {a: b.astype('f4') for a, b in w.items() if b.any()}
def dat_dang(goc=None, tho=0., gio=0., pha=0., bay=(0, 0, 0)):
    """Bẻ người theo góc từng khớp (độ): than, dau, P, CP, T, CT; ha: hông (dời x, y, z). ca: dời cả người kể cả chân. vach: dời riêng vật cắm đất. tho: 0..1 hít vào. pha: pha gió. bay: quán tính của tóc và vải."""
    goc = goc or {}; nz, hz = td.nguc[2], td.hong[2]; Q0 = {}; moc = {'dau': td.co_, 'P': td.VP, 'CP': td.KP, 'T': td.VT, 'CT': td.KT}; Rt = _quay(goc.get('than', (0, 0, 0))); ha = V(*goc.get('ha', (0, 0, 0))); a = pha
    for i, (o, P, loai, m) in enumerate(CU_DONG):
        Q = P.astype(float); x, y, z = P.T; w = TRONG.get(i, {})
        if loai not in ('chan', 'vay', 'vu_khi', 'vu_khi_t', 'lua'): b = np.exp(-((z - nz) / .20) ** 2) * (np.abs(x) < td.vai * 1.5) if loai != 'dau' else 0; Q[:, 0] += x * .018 * tho * b; Q[:, 1] -= .015 * tho * b * (y < .1); Q[:, 2] += _mem(z, hz, td.VT[2]) * .010 * tho
        if m.any(): f = 2.2 * x + 3.1 * z; Q[:, 0] += m * (gio * (.022 * np.sin(a + f * 2.2) + .010 * np.sin(2 * a + f * 4.5)) + bay[0]); Q[:, 1] += m * (gio * .020 * np.sin(a + 1.3 + f * 2.4) + bay[1]); Q[:, 2] += m * (gio * .006 * np.sin(2 * a + f * 3) + bay[2])
        for t in ('CP', 'CT', 'P', 'T', 'dau'):  # khớp ngọn trước, khớp gốc sau
            if t in w and t in goc: R = _quay(goc[t]); c = moc[t]; Q = Q + ((Q - c) @ R.T + c - Q) * w[t][:, None]
        cao = 0 if loai in ('chan',) else _mem(z, hz - .02, hz + .22) if loai not in ('dau', 'vu_khi', 'vu_khi_t', 'lua', 'tay', 'giot', 'vai_bay') else 1.; cao = np.maximum(cao, np.maximum(w.get('P', 0), w.get('T', 0))) if loai not in ('chan', 'vay') else (0 * z if loai == 'chan' else _mem(z, hz, hz + .25)); cao = np.broadcast_to(cao, z.shape); c = td.hong
        if loai == 'vach': Q = P + V(*goc.get('vach', (0, 0, 0))); cao = 0 * z
        Q = Q + ((Q - c) @ Rt.T + c - Q) * cao[:, None]; g = np.where(cao > 0, 1, _mem(z, .10, hz)) if loai not in ('giot', 'vach') else 0 * z; Q = Q + ha * np.maximum(g, cao)[:, None] + V(*goc.get('ca', (0, 0, 0)))
        if o.type == 'MESH': o.data.vertices.foreach_set('co', Q.astype('f4').ravel()); o.data.update()
        else: o.data.attributes['position'].data.foreach_set('vector', Q.astype('f4').ravel()); o.data.update_tag()
    def theo(p, t='CP'):  # điểm gắn với vũ khí (đèn, lửa) đi theo tay
        p = V(*p)
        for q in (t, t[1:]):
            if q in goc: p = _quay(goc[q]) @ (p - moc[q]) + moc[q]
        return Rt @ (p - td.hong) + td.hong + ha
    return theo
