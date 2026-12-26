"""Nhóm 1: Sào Vót, Cung Búp, Lao Dây, Quăng Lửa."""
from khung_linh import *
def sao_vot(n=None, vanh=None):
    """Anh cao kều giữ hàng rào sào: mặt dài, mắt nheo canh kỵ binh."""
    if n is None:
        n = Nguoi('v', dau=1.10, tay=1.24, gia=.18, co=.82, beo=.30, cao=.98, chung=dict(asian=.7, caucasian=.3), can=.45, net={'head/head-scale-vert-incr': .9, 'head/head-scale-horiz-decr': .5, 'chin/chin-height-incr': .9, 'chin/chin-prominent-incr': .7, 'nose/nose-scale-vert-incr': .8, 'nose/nose-hump-incr': 1., 'nose/nose-scale-depth-incr': .5, 'cheek/*cheek-bones-incr': 1., 'cheek/*cheek-volume-decr': .8, 'neck/neck-scale-vert-incr': .6, 'torso/torso-vshape-incr': .9, 'arms/*lowerarm-muscle-incr': .9, 'arms/*lowerarm-scale-horiz-incr': .6, 'arms/*lowerarm-scale-depth-incr': .6, 'hands/*hand-fingers-diameter-incr': .6, 'eyebrows/eyebrows-trans-forward': .6}, mat={'browDown': .8, 'eyeSquint': .55, 'mouthPress': .4, 'mouthFrown': .35, 'jawForward': .3, 'noseSneerRight': .3})
        e = n.moc['r']; dau(n, '#c98a56', '#4a2c14', nhich=(-.003, -.003), day_may=.9, nhan=.55, rau=.35, tuoi=.4, seo=[(e + [-.022, -.03, -.030], e + [.004, -.03, -.052], .0034)])
        toc(n, 'mao', '#1f1512', '#4a3022', tran=.060, dai=1.15, sua=lambda P: abs(P[:, 0]) < .040)
    m = May(n); m.do_than(); H = n.H; ho = H['thigh_l'].z; ng = H['upperarm_l'].z; go = H['calf_l'].z
    vx = vl_xuong('#f3e4c0'); day = vl_thung(); vd = vl_da('#7a3c1e'); vp = vl_vai('#fff', phe=True, vien=('#efe0bd', .014)); tre = vl_go('#c9964a')
    ao_than(m, vl_vai('#fff', phe=True), .010, .01); vat_the(m, 0, 360, ho + .06, go + (.29 if vanh is None else .20), vp, .034, .20, .055, 11); quan(m, vl_vai('#8a6a44'), toi=.55 if vanh is None else .36, tu=.10, r=.010)
    for b in 'lr': xa_cap(m, vl_vai('#d8c08a'), b, .30, 1.0, 8); giay(m, b, vd, day)
    # giáp nan tre hai tầng
    for (z0, z1, r) in ((ng - .070, ng - .225, .020), (ng - .210, ho + .085, .028)):
        k = 26
        for i in range(k):
            a = (i + .5) / k * 2 * np.pi; t = np.linspace(0, 1, 9); L = m.diem(np.full(9, a), z0 + (z1 - z0) * t + .006 * math.sin(i * 2.7), r + .002 * (i % 2)); m.day_('nan', L, .0185 * np.interp(t, [0, .06, .94, 1], [.5, 1, 1, .5]), tre, ten_cay='than')
        for z in (z0 - .035, z1 + .035):
            for dz in (-.005, .005): m.day_('buoc', m.diem(np.linspace(0, 2 * np.pi, 120, endpoint=False), np.full(120, z + dz), r + .017), .0048, day, ten_cay='than', kin=True)
    for g in (-1, 1): L = np.concatenate([m.diem(np.full(6, math.radians(g * 30)), np.linspace(ng - .10, ng - .035, 6), .040), [v([g * .085, H['neck_01'].y - .02, H['neck_01'].z + .020])], m.diem(np.full(6, math.radians(g * 150)), np.linspace(ng - .035, ng - .10, 6), .040)]); m.day_('quai', L, .011, vd, ten_cay='than')
    dai_lung(m, vd, day, ho, .055, .046, vx, .08); vai_da(m, vl_da('#8a4a26', theo_le='#6a3318', mon=False))
    for b in 'lr':
        E_ = xa_cap(m, vd, b, .30, .97, 6, .009, 'tay'); A = Ong(m, 'tay_' + b, H['upperarm_' + b], H['lowerarm_' + b]); A.ao('bangtay', vp, .42, .56, .008); C = Ong(m, 'chan_' + b, H['calf_' + b], H['foot_' + b])
        C.ao('ongdong', vx, .10, .82, lambda a, w: .024 + .008 * np.cos(a * 3) ** 2 * (1 - w), a0=-62, a1=62, dt=.012); [C.quan('dayong', day, t, t + .02, 2, .0050, .036) for t in (.22, .68)]
    vong_co(m, vx, day, n=7)
    # băng trán màu phe
    (vanh or bang)(n, vp, .066)
    S = moc_(); g = RS(2); z = np.linspace(-1.12, 1.75, 40); ong_(S, np.c_[.006 * np.sin(z * 4), .006 * np.cos(z * 3), z], np.interp(z, [-1.12, .9, 1.42, 1.75], [.021, .020, .017, .0012]), vl_go('#a8743c'), 14, 1); ong_(S, [[0, 0, 1.36], [0, 0, 1.50], [0, 0, 1.78]], [.0195, .0150, .0008], vl_go('#3a241a'), 14)
    for a, b in ((1.24, 1.36), (-.07, .12), (.62, .70)): quan_day(S, a, b, .0225, day)
    for i in range(4): a = i * 1.6; la_(S, (math.cos(a) * .02, math.sin(a) * .02, 1.27), (math.cos(a) * .5, math.sin(a) * .5, -1), (math.cos(a), math.sin(a), 0), .17, .040, vl_phe_long(), .1)
    for i in range(4): a = i * 1.57 + .5; ong_(S, [[math.cos(a) * .015, math.sin(a) * .015, 1.31], [math.cos(a) * .06, math.sin(a) * .06, 1.33], [math.cos(a) * .10, math.sin(a) * .10, 1.40]], [.011, .008, .0012], vx)
    d = Vector((.60, -.42, .68)).normalized(); R_ = Vector((-.20, -.24, .98)); L_ = R_ + d * .60
    dang(n, {'pelvis': (2, 0, -20), 'spine_01': (4, 2, -6), 'spine_02': (4, 2, -4), 'neck_01': (-3, 0, 14), 'head': (-2, 0, 18)}, dict(l=((.22, -.20), (.45, -1, 0)), r=((-.22, .24), (-.5, -1, 0))), dict(l=(L_ + Vector((.03, .05, -.06)), (.9, .1, -.9)), r=(R_ + Vector((-.02, .06, .04)), (-.9, .8, .1))), (.92, .92), dict(l=(.05, -.55, .75), r=(.45, -.75, -.30)), None, (0, 0, -.035), dict(l=(.45, -1, -.42), r=(-.75, -.75, -.42)))
    cam_do(n, S, 'r', d, dich=(0, 0, .72)); ngam(n, 14); return n, dict(cao=1.36, xa=8., x=.42)
def bang(n, vl, z=.066, cao=.024, r=.004, nghieng=.012, ten='bang'):
    """Dải buộc quanh đầu, ôm ngoài tóc."""
    T = n.tam_dau; bv = mat_nguoi(n); z0 = n.moc['mat'][2] + z; a = np.linspace(0, 2 * np.pi, 72, endpoint=False); P = []
    R = []
    for x in a: d = Vector((math.sin(x), -math.cos(x), 0)); h = bv.ray_cast(Vector((T[0], T[1], z0)) + d * .5, -d); R.append((v(h[0]) - [T[0], T[1], 0])[:2] @ v(d[:2]))
    R = gaussian_filter1d(maximum_filter1d(v(R), 5, mode='wrap'), 2, mode='wrap') + np.interp(np.cos(a), [-1, .3, .8], [.012, .010, .003]) + r
    for k in (0, 1):
        for w in np.linspace(-1, 1, 7): P.append(np.c_[np.sin(a) * (R + k * .005 * (1 - .5 * w ** 4)), T[1] - np.cos(a) * (R + k * .005 * (1 - .5 * w ** 4)), z0 - nghieng * np.cos(a) * -1 + w * cao / 2])
    P = v(P); P[:, :, 0] += T[0]; m = 72; I = np.arange(m * 14).reshape(2, 7, m); F = []
    for k in (0, 1): J = np.roll(I[k], -1, 1); q = np.stack([I[k][:-1], J[:-1], J[1:], I[k][1:]], -1).reshape(-1, 4); F += (q if k else q[:, ::-1]).tolist()
    for w in (0, 6): J = np.roll(I, -1, 2); q = np.stack([I[0][w], J[0][w], J[1][w], I[1][w]], -1); F += (q if w == 0 else q[:, ::-1]).tolist()
    e = moc_(); o = luoi_(e, P.reshape(-1, 3), F, vl, 1, mep=np.full(m * 14, 1.)); gan_xuong(n, e, 'head'); return P[7 + 3], a
def toc_mai(n, mau='#4a2212', ngon='#a85a2c'):
    """Mái lệch và hai lọn mai ôm má."""
    e = n.moc['mat']; bv = mat_nguoi(n); g = RS(4); L = []
    def ep(P, d): P = v(P, float); return v([(lambda c, m_: v(c) + v(m_) * max(d * (.4 + .6 * min(1, 3 * i / len(P))), (v(p) - v(c)) @ v(m_)))(*bv.find_nearest(Vector(p))[:2]) for i, p in enumerate(P)])
    t = np.linspace(0, 1, 14)[:, None]
    for i in range(26):
        q = i / 25; L.append(ep(v([.028 - .012 * q, e[1] + .03 + .02 * q, e[2] + .085]) * (1 - t) + v([-.040 - .036 * q, e[1] + .012 + .055 * q, e[2] + .030 - .020 * q]) * t + [0, -.03, .022] * np.sin(t * 3.14), .006 + .004 * g.uniform()))
    for k in (-1, 1):
        for i in range(9): q = i / 8; L.append(ep(v([k * .066, e[1] + .040 + .022 * q, e[2] + .055]) * (1 - t) + v([k * (.071 - .010 * q), e[1] + .036 + .016 * q, e[2] - .085 - .03 * g.uniform()]) * t + v([k * .010, 0, 0]) * np.sin(t * 6.28), .005))
    L = v(L); khoi_toc(n, [(L, .0052, .7)], mau, min_=.0017, lang=2, goc_=.4); phu(n, L, .0060, 40, mau, ngon, tum=.35, dai=(.8, 1.12))
def cung_bup(n=None, vanh=None):
    """Cô thợ săn trẻ, nhanh mắt, nhếch môi tự tin, mũ gài búp lá."""
    if n is None:
        n = Nguoi('v', dau=1.13, tay=1.10, nu=1., gia=.02, co=.62, beo=.36, cao=.62, chung=dict(asian=.75, caucasian=.25), can=.85, net={'eyes/*eye-scale-incr': 1.1, 'eyes/*eye-height2-incr': .5, 'chin/chin-width-decr': .8, 'chin/chin-height-decr': .6, 'head/head-oval': .6, 'chin/chin-bones-decr': .6, 'cheek/*cheek-bones-incr': .7, 'nose/nose-scale-horiz-decr': .5, 'nose/nose-hump-decr': .5, 'mouth/mouth-scale-horiz-incr': .2, 'neck/neck-scale-vert-incr': .5, 'neck/neck-scale-horiz-decr': .3}, mat={'browOuterUpLeft': .9, 'browInnerUp': .15, 'browDownRight': .2, 'mouthSmileRight': .85, 'mouthSmileLeft': .35, 'cheekSquintRight': .7, 'eyeSquintRight': .25})
        dau(n, '#dfa577', '#3f6a2a', may='#3a1c10', nhich=(.003, -.002), day_may=.62, moi='#b5524a', tuoi=.05); toc(n, 'duoi', '#4a2212', '#a85a2c', tran=.040, dai=1.15); toc_mai(n)
    m = May(n); m.do_than(); H = n.H; ho = H['thigh_l'].z; ng = H['upperarm_l'].z; go = H['calf_l'].z; eo = H['spine_02'].z
    vx = vl_xuong('#f3e4c0'); day = vl_thung('#8f7a44'); vd = vl_da('#7d4322', chi=True); vt = vl_da('#5a331c'); vp = vl_vai('#fff', phe=True, vien=('#efe0bd', .012)); xanh = vl_la(); kem = vl_vai('#efe2bb')
    ao_than(m, kem, .008, .05); quan(m, vl_da('#4b4a2a', .75), toi=.5 if vanh is None else .13, r=.010, tu=.12); ung(m, vt, day, .05, .014)
    m.tam('nit', vd, 0, 360, ng - .135, ho + .075, lambda A, w: .020 + .003 * w, na=140, nz=40, dt=.009); [m.day_('that', m.diem(np.radians([-9, 9]) * (1 if i % 2 else -1), v([0, -.028]) + ng - .16 - .028 * i, .026), .0034, day, ten_cay='than') for i in range(8)]
    vat_the(m, 0, 360, ho + .075, go + (.24 if vanh is None else .185), vp, .024, .30 if vanh is None else .24, .060, 5, (6, 10, 15, 22)); dai_lung(m, vt, day, ho + .005, .045, .040, vx, .06)
    # áo choàng lá lợp lớp
    ds = moc_(); g = RS(3); cy = H['neck_01'].y; W = []
    x0 = abs(H['upperarm_l'].x); vai = lambda P, N: 1. * ((P[:, 2] > np.interp(abs(P[:, 0]), [0, .05, .10, x0, x0 + .07], [ng + .06, ng + .035, ng + .005, ng - .05, ng - .06]) - .13 * mem((P[:, 1] - cy + .02) / .05)) & (P[:, 2] < H['neck_01'].z - .004) & (abs(P[:, 0]) < x0 + .075)); A_, N_ = rai(n.P, [[x[0] for x in q] for q in goc()['F']['body']], vai, 1500 if vanh is None else 3000, 3); c_ = []
    for p, q in zip(A_, N_):
        if all(((p - o) ** 2).sum() > (.027 if vanh is None else .0225) ** 2 for o in c_): c_.append(p); W.append((p + q * (.013 + .10 * max(0, p[2] - ng + .10) * .15), q))
    for P, N in W: o = la_(ds, P, v([N[0] * .75, N[1] * .75, -1 + .3 * N[2]]) , N, g.uniform(.095, .13), .056, XANH(g), .06); o.parent = None; n.gan(o, np.repeat(m.theo(P[None], 'het', 8), len(o.data.vertices), 0), True); o.modifiers.move(len(o.modifiers) - 1, 0)
    for b in 'lr': xa_cap(m, vt, b, .28, .96, 7, .008, 'tay'); A = Ong(m, 'tay_' + b, H['upperarm_' + b], H['lowerarm_' + b], t0=-.25); A.ao('tayao', kem, -.02, .62, lambda a, w: .010 + .010 * (np.cos(4 * a + 6 * w) * .5 + .5) ** 1.5 * np.sin(w * 3.1), nep=.001)
    vong_co(m, vx, day, n=5, dai=.028)
    B_, a_ = (vanh or bang)(n, vt, .058, .018); e = moc_()
    for i, (x, l, w) in enumerate(((-58, .10, .05), (-40, .125, .055), (-22, .15, .06), (22, .15, .06), (40, .125, .055), (58, .10, .05), (0, .115, .05), (-75, .09, .045), (75, .09, .045))): j = int((x % 360) / 5); d = v([math.sin(math.radians(x)), -math.cos(math.radians(x)), 0]); la_(e, B_[j] + d * .001, up * 1. + d * .30 + [math.sin(math.radians(x)) * .5, .25, 0], -d, l, w, XANH(g), .22) if vanh is None and not GON[0] else x and la_(e, B_[j] + d * .001, up * .60 + d * .16 + [math.sin(math.radians(x)) * .5, .75, 0], -d, l * .82, w * .62, XANH(g), .10)
    gan_xuong(n, e, 'head')
    # ống tên sau lưng
    V_, T, N, B = day_cheo(m, vt, ng - .02, ho + .11, 58, .030, .014, -1); q = moc_(); A_ = v([.06, m.diem(math.pi, ng - .10, .13)[1], ng - .36]); D = v([-.26, .02, 1.]); D /= np.linalg.norm(D); ong_(q, A_ + D * np.linspace(0, .46, 14)[:, None], .046 + .010 * np.linspace(0, 1, 14), vd, 24, 1)
    for t in (.04, .24, .44): R_ = Vector(D).to_track_quat('Z', 'Y').to_matrix(); a = np.linspace(0, 12.56, 60); ong_(q, [A_ + D * (t + .010 * x / 12.56) + v(R_ @ Vector((math.cos(x) * (.050 + .010 * t / .46), math.sin(x) * (.050 + .010 * t / .46), 0))) for x in a], .005, day, 7)
    for i in range(7): c = v(R_ @ Vector((.030 * math.cos(i * 2.4) * (i / 6) ** .5, .030 * math.sin(i * 2.4) * (i / 6) ** .5, 0))); b0 = A_ + D * .3 + c; h = .60 - .1 + .02 * (i % 3); ong_(q, [b0, b0 + D * (h - .3 + .10)], .0038, vl_go('#c9a05a'), 8); [la_(q, b0 + D * (h - .29), D + v(R_ @ Vector((math.cos(k), math.sin(k), 0))) * .16, v(R_ @ Vector((-math.sin(k), math.cos(k), 0))), .095, .030, vl_phe_long(), 0) for k in (0, 2.09, 4.19)]
    gan_xuong(n, q, 'spine_03')
    C = moc_(); t = np.linspace(-1, 1, 41); y = -.17 * (1 - np.abs(t) ** 1.7) + .10 * np.clip(np.abs(t) - .78, 0, 1) * -2.2 + .17; L = np.c_[0 * t, y * -1 + .17, .70 * t]; sung = vl_xuong('#b98a4c'); ong_(C, L, .017 - .011 * np.abs(t) ** 1.3, vl_go('#9a5c2a'), 14, 1, 1.35); [ong_(C, L[s], np.linspace(.013, .003, 9) if k else np.linspace(.003, .013, 9), sung, 12) for k, s in ((0, slice(0, 9)), (1, slice(32, 41)))]; quan_day(C, -.075, .075, .0205, vt, .0048); [quan_day(C, a, b, .017, day, .0035) for a, b in ()]; ong_(C, [L[1], L[-2]], .0021, vl_da('#efe0c0', .6), 6)
    for k in (-1, 1): la_(C, L[20 + 7 * k] + [0, -.005, 0], (.3, -.3, -1), (1, 0, 0), .12, .032, vl_phe_long(), .05)
    A2 = moc_(); ong_(A2, [[0, 0, -.42], [0, 0, .34]], .0042, vl_go('#c9a05a'), 8); luoi_da_(A2, .33, .075, .024); [la_(A2, (0, 0, -.40), v([math.cos(k) * .14, math.sin(k) * .14, 1]), (-math.sin(k), math.cos(k), 0), .10, .032, vl_phe_long(), 0) for k in (0, 2.09, 4.19)]
    dang(n, {'pelvis': (0, -3, 12), 'spine_01': (-1, 2, -6), 'spine_02': (-3, 2, -8), 'neck_01': (2, -2, 4), 'head': (0, -5, 10)} if vanh is None else {'pelvis': (0, -6, 14), 'spine_01': (-2, 5, -6), 'spine_02': (-4, 5, -9), 'neck_01': (2, -3, 4), 'head': (3, -6, 6)}, dict(l=((.16, -.10), (.3, -1, 0)), r=((-.10, .10), (-.25, -1, 0))) if vanh is None else dict(l=((.21, -.13), (.45, -1, 0)), r=((-.10, .08), (-.30, -1, 0))), dict(l=((.40, -.20, 1.02), (1, .6, -.1)), r=((-.20, -.30, 1.10), (-1, .4, -.5))), (.92, .85), dict(l=(.35, -.85, -.35), r=(.45, -.8, .1)), dict(r=(.1, -.3, -1)))
    cam_do(n, C, 'l', (.10, -.10, 1), 200); cam_do(n, A2, 'r', (.55, -.45, -.62)); ngam(n, 10); return n, dict(cao=.86, xa=5.2, x=.05)
_X = []
GON = [0]  # 1: kiểu người thật
def XANH(g):
    if not _X: _X.extend(vl_la(a, b) for a, b in (('#4f7f2a', '#a8c044'), ('#6d9434', '#cfd65a'), ('#3a662a', '#86a83c')))
    return _X[g.randint(3)]
def luoi_da_(cha, z, dai, rong, vl=None, day=.35):
    """Mũi đá đẽo hình thoi, sống giữa, mép răng cưa."""
    t = np.linspace(0, 1, 13); w = rong * np.interp(t, [0, .10, .30, 1], [.35, .8, 1, .02]) * (1 + .10 * (np.arange(13) % 2)); P = []; 
    for i, a in enumerate((0, 1, 2, 3)): d = [(1, 0), (0, day), (-1, 0), (0, -day)][i]; P.append(np.c_[d[0] * w, d[1] * w, z + t * dai])
    P = np.concatenate(P); I = np.arange(52).reshape(4, 13); J = np.roll(I, -1, 0); o = luoi_(cha, P, np.stack([I[:, :-1], J[:, :-1], J[:, 1:], I[:, 1:]], -1).reshape(-1, 4), vl or vl_luoi_da()); o.data.polygons.foreach_set('use_smooth', [False] * len(o.data.polygons)); return o
def lao_day(n=None, vanh=None):
    """Tay phóng lao làng chài: da sạm, cởi trần, đang gào."""
    if n is None:
        n = Nguoi('v', dau=1.10, tay=1.26, gia=.30, co=1., beo=.56, cao=.66, chung=dict(african=.45, asian=.55), can=.75, net={'nose/nose-scale-horiz-incr': .9, 'nose/nose-width3-incr': .8, 'nose/nose-flaring-incr': .9, 'nose/nose-scale-vert-decr': .3, 'chin/chin-width-incr': .8, 'chin/chin-prominent-incr': .4, 'cheek/*cheek-bones-incr': .8, 'mouth/mouth-scale-horiz-incr': .6, 'head/head-round': .5, 'neck/neck-scale-horiz-incr': .9, 'torso/torso-vshape-incr': .7, 'torso/torso-scale-horiz-incr': .9, 'torso/torso-muscle-pectoral-incr': .9, 'arms/*lowerarm-muscle-incr': 1., 'arms/*lowerarm-scale-horiz-incr': .7, 'arms/*upperarm-shoulder-muscle-incr': 1., 'arms/*upperarm-muscle-incr': .8, 'eyebrows/eyebrows-trans-forward': .8}, mat={'browDown': 1., 'browOuterUp': .3, 'noseSneer': .8, 'jawOpen': .55, 'mouthUpperUp': .5, 'mouthLowerDown': .6, 'mouthStretch': .4, 'cheekSquint': .7, 'eyeSquint': .2})
        dau(n, '#7d4a2c', '#2f1a0e', may='#120b08', nhich=(-.004, -.004), day_may=1.15, nhan=.8, tuoi=.5, moi='#6d3630', rau=.3); toc(n, 'xoan', '#15100e', '#3a2a22', tran=.056); rau(n, 'de', '#15100e', '#3a2820', dai=.7)
    m = May(n); m.do_than(); H = n.H; ho = H['thigh_l'].z; ng = H['upperarm_l'].z; go = H['calf_l'].z
    vx = vl_xuong('#f3e4c0'); day = vl_thung('#b8935a'); vd = vl_da('#8a4a26'); vp = vl_vai('#fff', phe=True, vien=('#efe0bd', .014)); ca = vl_da('#7a8f96', .35, theo_le='#4f6a78', mon=False)
    # váy da cá lợp vảy, khố màu phe
    vat_the(m, 0, 360, ho + .06, go + .22, vl_vai('#c8a870'), .024, .16, .04, 4); rows = []
    for i in range(5): na = 36; a = (np.arange(na) + .5 * (i % 2)) / na * 2 * np.pi; z = np.full(na, ho + .020 - .040 * i); P = m.diem(a, z, .044 + .003 * i, xoe=.20); Q = m.diem(a, z + .02, .044 + .003 * i, xoe=.20); rows.append((P, np.c_[np.sin(a), -np.cos(a), 0 * a], Q - P))
    P, N, U = (np.concatenate([x[k] for x in rows]) for k in range(3)); m.vay('vayca', P, N, U, .050, .060, ca, m.W_ao(P), day=.005, nghieng=8)
    m.tam('kho', vp, -20, 20, ho + .05, go - .02, lambda A, w: .056 + .02 * w + nep_vai(A, w, .02, 2, (7, 12)), na=50, nz=50, xoe=.10, dt=.006); m.tam('kho2', vp, 160, 200, ho + .05, go + .02, lambda A, w: .056 + .02 * w + nep_vai(A, w, .02, 3, (7, 12)), na=50, nz=50, xoe=.10, dt=.006); dai_lung(m, vd, day, ho, .060, .056, vx, .095)
    # vai trái giáp da cá, dây thừng quấn chéo ngực
    A = Ong(m, 'tay_l', H['upperarm_l'], H['lowerarm_l'], t0=-.25); rows = []
    for i in range(5): t = .10 + .10 * i; a = (np.arange(12) + .5 * (i % 2)) / 12 * 2 * np.pi; P = A.diem(a, np.full(12, t), .016 + .001 * i); rows.append((P, P - (A.A + A.d * (t * A.L)), np.tile(-A.d, (12, 1))))
    P, N, U = (np.concatenate([x[k] for x in rows]) for k in range(3)); gi = m.sdf(P, 'than', 4) > .045; m.vay('vaivay', P[gi], N[gi], U[gi], .052, .060, ca, m.theo(P[gi], 'tay_l', 14), day=.006, nghieng=10)
    for d_ in (1, -1):
        for k in (-1, 0, 1): a = np.radians(np.linspace(-66, 66, 50)); m.day_('thung', m.diem((a if d_ > 0 else math.pi - a * -1), np.linspace(ng - .03, ho + .10, 50)[:: 1 if d_ > 0 else -1] + .019 * k, .016 + .004 * (k == 0)), .0098, day, ten_cay='than')
    cu = moc_(); c = m.diem(math.radians(-80), ho - .01, .085)
    for i in range(5): a = np.linspace(0, 6.283, 50); R_ = .075 - .004 * abs(i - 2); ong_(cu, np.c_[0 * a + c[0] - .022 + .011 * i, c[1] + R_ * np.sin(a), c[2] - .03 + R_ * 1.15 * np.cos(a)], .0085, day, 8)
    gan_xuong(n, cu, 'pelvis')
    vong_co(m, vx, day, n=9, dai=.046)
    for b in 'lr':
        xa_cap(m, vd, b, .38, .95, 5, .010, 'tay'); C = Ong(m, 'chan_' + b, H['calf_' + b], H['foot_' + b]); [C.quan('cochan', day, t, t + .05, 3, .0058, .007) for t in (.70, .82)]; xa_cap(m, vl_vai('#c8a870'), b, .18, .62, 6, .008); B2 = Ong(m, 'tay_' + b, H['upperarm_' + b], H['lowerarm_' + b])
        if b == 'r': B2.quan('bapday', day, .52, .60, 3, .0060, .008)
    (vanh or bang)(n, vp, .058, .022, .018)
    def lao(e, k=1.):
        ong_(e, [[0, 0, -.62 * k], [0, 0, .62 * k]], [.0125, .0125], vl_go('#b07a3c'), 12); luoi_da_(e, .60 * k, .19, .034, vx, .4); quan_day(e, .54 * k, .64 * k, .0150, day, .0040)
        for i in (-1, 1): ong_(e, [[i * .012, 0, .66 * k], [i * .040, 0, .62 * k], [i * .052, 0, .57 * k]], [.007, .005, .0008], vx)
    q = moc_(); y0 = m.diem(math.pi, ng - .12, .06)[1]
    for i in range(4):
        e = moc_(); lao(e, .9); M_ = Matrix.Translation((-.05 + .045 * i, y0 + .018 * (i % 2), ng - .10)) @ Vector((.42 - .10 * i, .02, 1)).to_track_quat('Z', 'Y').to_matrix().to_4x4()
        for c in list(e.children): c.data.transform(M_); c.parent = q
    gan_xuong(n, q, 'spine_03'); J = moc_(); lao(J, 1.15)
    dang(n, {'pelvis': (0, 0, -22), 'spine_01': (3, 0, -10), 'spine_02': (4, -4, -14), 'spine_03': (0, 0, -8), 'neck_01': (-4, 0, 22), 'head': (-6, 4, 26)}, dict(l=((.24, -.30), (.35, -1, 0)), r=((-.22, .26), (-.5, -1, 0))), dict(l=((.48, -.42, 1.22), (.5, .2, -1)), r=((-.36, .10, 1.62) if vanh is None else (-.45, .08, 1.77), (-1, .3, -.4))), (.12, .95), dict(l=(.55, -.8, .15), r=(.1, -.5, .8)), None, (0, 0, -.045), dict(l=(.30, -1, -.42), r=(-.75, -.75, -.42)))
    cam_do(n, J, 'r', (.52, -.80, -.12))
    a = np.linspace(0, 1, 60); M_ = J.matrix_basis; p0 = M_ @ Vector((0, 0, -.60)); e = moc_(); GON[0] or ong_(e, np.c_[p0.x + (-.19 - p0.x) * a + .06 * np.sin(a * 9), p0.y + (-.06 - p0.y) * a + .05 * np.cos(a * 7), p0.z + (ho + .05 - p0.z) * a - .42 * np.sin(a * 3.14)], .0060, day, 8); ngam(n, 12); return n, dict(cao=1.0, xa=6.0)
def quang_lua(n=None, vanh=None):
    """Ông già nghịch lửa: gầy nhom, tóc bạc cháy sém dựng ngược, cười khoái trá."""
    if n is None:
        n = Nguoi('v', dau=1.16, tay=1.30, gia=1., co=.42, beo=.22, cao=.42, chung=dict(caucasian=.35, asian=.65), can=.5, net={'nose/nose-scale-vert-incr': 1., 'nose/nose-scale-depth-incr': 1., 'nose/nose-volume-incr': 1., 'nose/nose-scale-horiz-incr': .4, 'cheek/*cheek-volume-decr': 1., 'cheek/*cheek-bones-incr': 1., 'ears/*ear-scale-incr': 1.2, 'eyes/*eye-scale-incr': 1.6, 'eyes/*eye-height2-incr': .8, 'chin/chin-prominent-incr': 1., 'chin/chin-width-decr': .5, 'head/head-scale-horiz-decr': .4, 'neck/neck-scale-horiz-decr': .5}, mat={'browOuterUp': 1., 'browInnerUp': .6, 'eyeWide': .7, 'mouthSmile': 1., 'jawOpen': .5, 'cheekSquint': 1., 'mouthUpperUp': .3, 'mouthStretch': .3, 'mouthLowerDown': .4})
        dau(n, '#c98d68', '#5a6a72', may='#d8d2c6', nhich=(.007, .004), day_may=1.5, nhan=1.25, tuoi=1.); toc(n, 'dung', '#a8a298', '#f0ece2', tran=.082, dai=1.25); rau(n, 'de', '#a8a298', '#f0ece2', dai=1.25)
    m = May(n); m.do_than(); H = n.H; ho = H['thigh_l'].z; ng = H['upperarm_l'].z; go = H['calf_l'].z
    vx = vl_xuong('#f3e4c0'); day = vl_thung('#a88a5e'); vd = vl_da('#4a2a1c', chi=True, nham=.6); vt = vl_da('#6e3a1e'); vp = vl_vai('#fff', phe=True, vien=('#efe0bd', .014)); gom = vl_gom(); kem = vl_vai('#b99a6a')
    ao_than(m, kem, .010, .03); quan(m, vl_vai('#6a5238'), toi=.62 if n.ten_mau is None else .50, r=.017); vat_the(m, 0, 360, ho + .06, go + .14, kem, .024, .2, .055, 9)
    # yếm da dày chống lửa, mép cháy
    m.tam('yem', vd, -58, 58, ng - .055, go + .02, lambda A, w: .026 + .034 * w + nep_vai(A, w, .022, 5, (5, 9, 14)), bien=lambda A: .030 * np.sin(A * 9) * np.sin(A * 23 + 1), na=130, nz=80, xoe=.12, dt=.010)
    for g in (-1, 1): L = np.concatenate([m.diem(np.full(4, math.radians(g * 34)), np.linspace(ng - .09, ng - .035, 4), .036), [v([g * .075, H['neck_01'].y - .01, H['neck_01'].z + .016])], m.diem(np.full(5, math.radians(g * 160)), np.linspace(ng - .035, ho + .10, 5), .026)]); m.day_('quai', L, .010, vt, ten_cay='than')
    dai_lung(m, vt, day, ho + .01, .050, .062, vx, .07)
    # khăn quàng màu phe
    a = np.linspace(0, 2 * np.pi, 80, endpoint=False); cz = H['neck_01'].z
    for i, (r, z, k) in enumerate(((.088, .018, .024), (.100, -.008, .026), (.094, .040, .019))): L = np.c_[np.sin(a) * r, H['neck_01'].y + .002 - np.cos(a) * r * 1.02, cz + z - .030 * np.cos(a) + .006 * np.sin(5 * a + i)]; m.day_('khan', L, k * (1 + .12 * np.sin(7 * a + i * 2)), vl_vai('#fff', phe=True), ten_cay='than', kin=True, M=16)
    m.tam('khandai', vp, 196, 216, cz - .06, ho + .02, lambda A, w: .040 + .05 * w + nep_vai(A, w, .02, 6, (9, 15)), na=30, nz=40, xoe=0, dt=.006)
    for b in 'lr': xa_cap(m, vt, b, .20, .98, 7, .013, 'tay'); A = Ong(m, 'tay_' + b, H['upperarm_' + b], H['lowerarm_' + b], t0=-.25); A.ao('tayao', kem, -.18, .72, lambda a, w: .013 + .012 * (np.cos(3 * a + 8 * w) * .5 + .5) ** 1.5 * np.sin(w * 3.1), nep=.001); xa_cap(m, vl_vai('#b99a6a'), b, .45, 1., 7, .010); giay(m, b, vt, day)
    # hũ đeo hông
    def hu(e, c=(0, 0, 0), k=1.):
        o = xoay_tron(e, v([0, .004, .03, .075, .115, .140, .150, .165, .172, .165, .14]) * k + c[2], v([.001, .040, .066, .078, .064, .040, .036, .044, .046, .036, .030]) * k, gom); o.data.transform(Matrix.Translation((c[0], c[1], 0))); return o
    q = moc_()
    for ag, dz in ((-78, 0), (100, -.01)): c = m.diem(math.radians(ag), ho - .06, .125); hu(q, (c[0], c[1], ho - .13 + dz), .82); ong_(q, [m.diem(math.radians(ag), ho + .03, .062), (c + m.diem(math.radians(ag), ho + .03, .062)) / 2 + [0, 0, .06], [c[0], c[1], ho - .004 + dz]], .006, day, 8)
    gan_xuong(n, q, 'pelvis')
    h1 = moc_(); hu(h1, (0, 0, -.62), 1.15); lua(h1, (0, 0, -.46), .19 if GON[0] else .30, .050 if GON[0] else .060); 
    for i in range(3): a = i * 2.09; ong_(h1, [[math.cos(a) * .085, math.sin(a) * .085, -.55], [math.cos(a) * .06, math.sin(a) * .06, -.42], [0, 0, -.22], [0, 0, -.16 if GON[0] else .06]], .0062, day, 8)
    a = np.linspace(0, 6.283, 40); ong_(h1, np.c_[np.cos(a) * .092, np.sin(a) * .092, 0 * a - .548], .0062, day, 8)
    h2 = moc_(); hu(h2, (0, 0, -.02), .95); lua(h2, (0, 0, .13), .13, .032, 4)
    dang(n, {'pelvis': (4, 0, 10), 'spine_01': (8, -3, -4), 'spine_02': (10, -3, -6), 'neck_01': (-10, 3, -2), 'head': (-10, 6, -8)}, dict(l=((.17, -.14), (.7, -1, 0)), r=((-.18, .08), (-.7, -1, 0))), dict(l=((.27, -.34, 1.00), (.9, .3, -.7)), r=((-.42, -.16, 1.36), (-.7, .6, -.7))), (.45, .95), dict(l=(.1, -.95, .1), r=(-.35, -.6, .5)), dict(l=(0, -.1, 1)), (0, 0, -.055))
    cam_do(n, h1, 'r', (.10, .05, 1)); cam_do(n, h2, 'l', (0, 0, 1)); ngam(n, 6); return n, dict(cao=.82, xa=5.2)
LOAI = dict(sao_vot=sao_vot, cung_bup=cung_bup, lao_day=lao_day, quang_lua=quang_lua)
if __name__ == '__main__':
    import time
    ma = os.environ['LINH']; t0 = time.time(); s, w, bg = canh(); PHE[0] = os.environ.get('PHE', '#1f6fd0'); n, k = LOAI[ma](); print(ma, 'dung', round(time.time() - t0)); sang(); phong(w, bg); chup(s, ma, os.environ.get('ANH', 'truoc mat'), **k); print('xong', round(time.time() - t0))
