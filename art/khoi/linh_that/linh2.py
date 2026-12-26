"""Nhóm 2: Lội Bùn, Bẫy Hố, Kéo Lũy."""
from linh1 import *
def vl_dan(mau='#a8793c'):
    """Mây tre đan nong mốt."""
    N = Nut('dan', Roughness=.7); p = N.tt('nghi'); M = N.tinh; q = N.t.nodes.new('ShaderNodeSeparateXYZ'); N.dat(0, N.tt('uvd'), q); a = M('SINE', M('MULTIPLY', q.outputs[0], 1.)); b = M('SINE', M('MULTIPLY', q.outputs[1], 1.)); w = M('MULTIPLY', a, b); s = N.tinh('ABSOLUTE', b); c = N.tron(N.ti(N.on(p, 20, 4), .3, .7), tuple(hx(mau) * .7), tuple(np.clip(hx(mau) * 1.3, 0, 1))); c = N.tron(N.ti(s, .0, .45, .8, 0), c, N.tron(1., c, (.22, .16, .12), 'MULTIPLY')); c = N.tron(N.ti(w, -.6, .6, .45, 0), c, N.tron(1., c, (.45, .38, .32), 'MULTIPLY')); h = N.go(w, .9, .006); h = N.go(s, .8, .005, h); c = cu_ky(N, c, h, p); N.dat('Base Color', c).dat('Normal', h); return N.m
def gio_(cha, z, r, vl, day, c=(0, 0, 0), ngang=22, hang=.028):
    """Giỏ đan tròn, miệng quấn dây."""
    z, r = v(z, float), v(r, float); t = np.linspace(0, 1, 40); u = np.linspace(0, 1, len(z)); Z, R = np.interp(t, u, z), gaussian_filter1d(np.interp(t, u, r), 1.5, mode='nearest'); M = 72; a = np.linspace(0, 2 * np.pi, M, endpoint=False); s = np.cumsum(np.r_[0, np.hypot(np.diff(Z), np.diff(R))]); P = np.stack([np.cos(a) * R[:, None] + c[0], np.sin(a) * R[:, None] + c[1], np.tile(Z[:, None], (1, M)) + c[2]], -1).reshape(-1, 3); I = np.arange(40 * M).reshape(40, M); J = np.roll(I, -1, 1); o = luoi_(cha, P, np.stack([I[:-1], J[:-1], J[1:], I[1:]], -1).reshape(-1, 4), vl, 0); at = o.data.attributes.new('uvd', 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', np.c_[np.tile(a * ngang, 40), np.repeat(s / hang * np.pi, M), np.zeros(40 * M)].astype('f4').ravel()); q = o.modifiers.new('d', 'SOLIDIFY'); q.thickness = .010
    for k in (0, 1): ong_(cha, np.c_[np.cos(np.r_[a, 0]) * (R[-1] + .002) + c[0], np.sin(np.r_[a, 0]) * (R[-1] + .002) + c[1], np.full(M + 1, Z[-1] + c[2] - .012 * k)], .010, day, 10)
    return o
def vay_co(m, z0, dai, so=2600, mau='#8a7038', ngon='#d2b468', r=.034, xoe=.30, hang=2):
    """Váy cỏ tranh nhiều lớp."""
    g = RS(8); Q = []
    for h in range(hang):
        k = so // hang; a = g.uniform(0, 6.283, k); L = dai * (1 - .38 * h) * g.uniform(.82, 1.08, k); t = np.linspace(0, 1, 9); A = a[:, None] + g.uniform(-.10, .10, (k, 1)) * t; Z = z0 - L[:, None] * t; Q.append(m.diem(A, Z, r + .010 * h + .022 * np.sin(A * 9) * t * .6 + .02 * t, xoe=xoe))
    Q = np.concatenate(Q); W = np.repeat(m.W_ao(Q.reshape(-1, 3)), 3, 0); o = soi_luoi('co', Q, .0034, vl_soi(mau, ngon, .7)); return m.n.gan(o, W)
def bun(n, cao=.55, tay_=True):
    """Lấm bùn từ chân lên và bắn lên người."""
    m = n.da.data.materials[0]; N = Nut.__new__(Nut); N.m = m; N.t = m.node_tree; N.b = N.t.nodes['Principled BSDF']; N.o = N.t.nodes['Material Output']; p = N.tt('nghi'); q = N.t.nodes.new('ShaderNodeSeparateXYZ'); N.dat(0, p, q); k = N.b.inputs['Base Color'].links[0].from_socket; r = N.b.inputs['Roughness'].links[0].from_socket; z = N.tinh('ADD', q.outputs[2], N.tinh('MULTIPLY', N.tinh('SUBTRACT', N.on(p, 9, 6), .5), .8)); w = N.ti(z, cao - .05, cao + .02, .92, 0); w = N.tinh('MAXIMUM', w, N.ti(N.on(p, 22, 5), .67, .70, 0, .8)); mau_ = N.tron(N.ti(N.on(p, 40, 5), .3, .7), tuple(hx('#4a3524')), tuple(hx('#7a5c3c'))); N.dat('Base Color', N.tron(w, k, mau_)).dat('Roughness', N.tron(w, r, (.38, .38, .38)))
def loi_bun(n=None, vanh=None):
    """Chị thợ mò đầm lầy: người dây rắn chắc, tóc ướt chải ngược, mắt liếc ranh, chân co như cò."""
    if n is None:
        n = Nguoi('v', dau=1.11, tay=1.18, nu=1., gia=.38, co=.92, beo=.34, cao=.72, chung=dict(asian=.6, african=.4), can=.6, net={'cheek/*cheek-bones-incr': 1., 'cheek/*cheek-volume-decr': .8, 'nose/nose-width1-incr': .5, 'nose/nose-hump-incr': .4, 'chin/chin-prominent-incr': .5, 'chin/chin-bones-incr': .5, 'mouth/mouth-scale-horiz-incr': .8, 'eyes/*eye-scale-incr': .5, 'arms/*lowerarm-muscle-incr': 1., 'arms/*lowerarm-scale-horiz-incr': .4, 'arms/*upperarm-shoulder-muscle-incr': .8, 'arms/*upperarm-muscle-incr': .8, 'neck/neck-scale-vert-incr': .4}, mat={'browDownRight': .9, 'browOuterUpLeft': .8, 'mouthSmileLeft': 1., 'mouthDimpleLeft': .7, 'mouthPress': .1, 'eyeSquint': .5, 'cheekSquintLeft': .6, 'jawOpen': .06, 'mouthUpperUpLeft': .55})
        dau(n, '#8a5a36', '#8a6a1c', may='#140d0a', nhich=(.004, -.004), day_may=.75, nhan=.55, tuoi=.4, moi='#7a3f34'); bun(n, .62); toc(n, 'chai', '#17110f', '#45342a', tran=.056, dai=1.35)
    m = May(n); m.do_than(); H = n.H; ho = H['thigh_l'].z; ng = H['upperarm_l'].z; go = H['calf_l'].z; vx = vl_xuong('#f3e4c0'); day = vl_thung('#8a7a4a'); vd = vl_da('#5a4a34'); vp = vl_vai('#fff', phe=True, vien=('#efe0bd', .012)); dan = vl_dan()
    ch = lambda A, w: .013 + .002 * np.sin(A * 3 + w * 4) + .003 * (np.cos(9 * w * 3 + 2 * np.sin(A)) * .5 + .5) ** 2
    m.tam('yem', vp, 0, 360, ng - (.095 if vanh is None else .055), ng - .30, ch, na=160, nz=40, dt=.006); [m.day_('day', L, .0085, vd, ten_cay='than') for g in (-1, 1) for L in [np.concatenate([m.diem(np.full(4, math.radians(g * 24)), np.linspace(ng - .115, ng - .05, 4), .015), [v([g * .040, H['neck_01'].y + .055, H['neck_01'].z + .010])]])]]
    vay_co(m, ho + .055, .40); dai_lung(m, vd, day, ho + .012, .045, .046, None); m.tam('khan', vp, 60, 120, ho + .075, go + .16, lambda A, w: .058 + .03 * w + nep_vai(A, w, .03, 4, (7, 12, 17)), na=60, nz=50, xoe=.25, dt=.006)
    # vỏ ốc và trai treo thắt lưng
    a = np.radians(np.linspace(-70, 50, 13)); P = m.diem(a, np.full(13, ho + .028), .060); m.vay('vo', P, np.c_[np.sin(a), -np.cos(a), 0 * a], np.tile(up, (13, 1)), .036, .044, vl_xuong('#e8c9a4', theo_le='#c9d8d2'), m.theo(P, 'than'), day=.008, nghieng=0); vong_co(m, vl_xuong('#e8c9a4'), day, n=7, dai=.030)
    for b in 'lr': xa_cap(m, vl_vai('#8f8258'), b, .32, .98, 8, .008, 'tay'); C = xa_cap(m, vl_vai('#6a5a3c'), b, .30, 1., 9, .009); A = Ong(m, 'tay_' + b, H['upperarm_' + b], H['lowerarm_' + b]); A.quan('vongtay', vx, .40, .47, 2, .0065, .008)
    # guốc ván lội bùn
    go_ = vl_go('#a8743c')
    for b in 'lr':
        e = moc_(); F_, T_ = H['foot_' + b], H['ball_' + b]; c = v([(F_.x + T_.x) / 2, (F_.y + T_.y) / 2 - .02, .0]); u = v(T_ - F_); an = math.atan2(u[0], -u[1]); a = np.linspace(0, 2 * np.pi, 56, endpoint=False); ex = 3.2; X = np.sign(np.sin(a)) * abs(np.sin(a)) ** (2 / ex) * .105; Y = -np.sign(np.cos(a)) * abs(np.cos(a)) ** (2 / ex) * .215; P = np.concatenate([np.c_[X * k, Y * k, np.full(56, z)] for k, z in ((.0, -.034), (.9, -.034), (1, -.028), (1, -.010), (.95, -.004), (0., -.004))]); ca, sa = math.cos(an), math.sin(an); P = np.c_[P[:, 0] * ca - P[:, 1] * sa + c[0], P[:, 0] * sa + P[:, 1] * ca + c[1], P[:, 2] + .0]; I = np.arange(56 * 6).reshape(6, 56); J = np.roll(I, -1, 1); luoi_(e, P, np.stack([I[:-1], J[:-1], J[1:], I[1:]], -1).reshape(-1, 4), go_)
        for t, h in ((-.055, .072), (.06, .105)): x = np.linspace(-1, 1, 15); L = np.c_[x * .082, 0 * x + t, np.maximum(.0, h * (1 - abs(x) ** 2.6))]; ong_(e, np.c_[L[:, 0] * ca - L[:, 1] * sa + c[0], L[:, 0] * sa + L[:, 1] * ca + c[1], L[:, 2]], .010, day, 10)
        gan_xuong(n, e, 'foot_' + b)
    q = moc_(); c = m.diem(math.radians(-105), ho - .03, .115); gio_(q, [0, 0, .06, .13, .17, .21], [.01, .068, .088, .080, .055, .060], dan, day, (c[0], c[1], ho - .17), 20, .024); ong_(q, [m.diem(math.radians(-90), ho + .04, .055), c + [0, 0, .03]], .008, day)
    for i in range(3): la_(q, (c[0] + .02 * (i - 1), c[1], ho + .0), (.25 * (i - 1), -.1, 1), (0, -1, .1), .12, .05, vl_da('#7f98a0', .3), .1)
    gan_xuong(n, q, 'pelvis')
    S = moc_(); z = np.linspace(-1.0, .95, 30); ong_(S, np.c_[.012 * np.sin(z * 5), .010 * np.cos(z * 4), z], .0185 + .002 * np.sin(z * 17), vl_go('#7a5a34'), 14, 1); t = np.linspace(0, 1, 22); a = -.35 + t * 3.5; ong_(S, np.c_[.15 * (1 - np.cos(a)) * .9 - .01, 0 * a, .93 + .16 * np.sin(a) + .05 * t], .020 * (1 - t) ** .6 + .002, vx, 14, 1, .7); ong_(S, [[-.004, 0, .90], [-.05, 0, .97], [-.085, 0, 1.06]], [.014, .010, .001], vx); quan_day(S, .80, .98, .024, day); quan_day(S, .0, .22, .0215, vd, .005); [la_(S, (.0, 0, .80), (math.cos(i * 2.) * .3, math.sin(i * 2.) * .3, -1), (math.cos(i * 2.), math.sin(i * 2.), 0), .15, .036, vl_phe_long(), .08) for i in range(3)]
    dang(n, {'pelvis': (2, 5, 8), 'spine_01': (3, -4, -4), 'spine_02': (4, -5, -5), 'neck_01': (0, 3, -2), 'head': (0, 7, -8)}, dict(l=((.05, -.02), (.1, -1, 0)), r=((-.03, -.12, .38), (-.65, -1, .1))), dict(l=((.36, -.02, .98), (1, .6, -.1)), r=((-.34, -.26, 1.22), (-.9, .4, -.7))), (.35, .93), dict(l=(-.75, -.45, -.55), r=(.2, -.65, .4)), dict(r=(.12, -.9, -.42)), (0, 0, .024), dict(l=(.1, -1, -.42), r=(.35, -.75, -.75)))
    cam_do(n, S, 'r', (-.03, .03, 1), 0); S.location.z = 1.02; ngam(n, 4); return n, dict(cao=1.05, xa=6.0, x=-.02)
def bay_ho(n=None, vanh=None):
    """Bác đào hố: lùn, bụng phệ, đầu hói, ria rậm, nháy mắt ranh mãnh."""
    if n is None:
        n = Nguoi('v', dau=1.16, tay=1.36, gia=.62, co=.72, beo=.92, cao=.06, chung=dict(asian=.6, caucasian=.4), can=.9, net={'nose/nose-volume-incr': 1., 'nose/nose-scale-horiz-incr': 1., 'nose/nose-point-width-incr': 1., 'nose/nose-scale-depth-incr': .5, 'cheek/*cheek-volume-incr': 1., 'chin/chin-width-incr': .9, 'head/head-round': 1., 'ears/*ear-scale-incr': 1., 'neck/neck-scale-vert-decr': .8, 'neck/neck-scale-horiz-incr': 1., 'arms/*lowerarm-muscle-incr': 1., 'arms/*lowerarm-scale-horiz-incr': 1., 'arms/*lowerarm-scale-depth-incr': 1., 'arms/*upperarm-shoulder-muscle-incr': .6, 'hands/*hand-fingers-diameter-incr': 1., 'legs/*lowerleg-scale-horiz-incr': .6}, mat={'eyeBlinkLeft': .92, 'cheekSquintLeft': 1., 'browDownLeft': .7, 'browOuterUpRight': 1., 'mouthSmile': .9, 'mouthSmileLeft': .3, 'mouthDimple': .5, 'jawOpen': .16, 'mouthUpperUp': .35})
        dau(n, '#cf9468', '#5a3a1a', may='#5a3a24', nhich=(-.006, .008), day_may=1.5, nhan=.9, tuoi=.8, rau=.7); bun(n, .30); toc(n, 'chai', '#5a3a24', '#9a6e48', tran=.052, dai=.42, sua=lambda P: (P[:, 2] < n.moc['mat'][2] + .052) * 1.); rau(n, 'ria', '#5a3a24', '#a87a50'); ria_ram(n, '#5a3a24', '#a87a50')
    m = May(n); m.do_than(); H = n.H; ho = H['thigh_l'].z; ng = H['upperarm_l'].z; go = H['calf_l'].z; vx = vl_xuong('#f3e4c0'); day = vl_thung(); vd = vl_da('#7a4a28', chi=True); vt = vl_da('#4f2f1e'); vp = vl_vai('#fff', phe=True, vien=('#efe0bd', .014)); kem = vl_vai('#cdb07c'); dan = vl_dan('#9a6a34')
    ao_than(m, kem, .010, .03); quan(m, vl_vai('#6a5238'), toi=.42, r=.022, tu=.06); vat_the(m, 0, 360, ho + .06, go + .16, vp, .024, .10, .05, 6)
    m.tam('giledap', vd, 26, 334, ng - .035, ho + .03, lambda A, w: .024 + .010 * w + .002 * np.sin(A * 7 + w * 5), na=160, nz=50, dt=.011); vai_da(m, vl_da('#8a5a30', theo_le='#6a4022', mon=False), hang=2, rong=.12, cao=.11, r=.026, na=7); dai_lung(m, vt, day, ho - .005, .065, .046, vx, .10)
    [m.day_('cai', L, .0060, day, ten_cay='than') for z in (ng - .13, ng - .23, ng - .33) for a in [np.radians(np.linspace(-30, 30, 20))] for L in [m.diem(a, np.full(20, z) - .015 * np.cos(a * 3), .036)]]
    for b in 'lr': xa_cap(m, vt, b, .35, .97, 5, .010, 'tay'); A = Ong(m, 'tay_' + b, H['upperarm_' + b], H['lowerarm_' + b], t0=-.25); A.ao('tayao', kem, -.18, .80, lambda a, w: .012 + .010 * (np.cos(3 * a + 8 * w) * .5 + .5) ** 1.5 * np.sin(w * 3.1), nep=.001); xa_cap(m, vl_vai('#a88a5a'), b, .30, 1., 8, .010); giay(m, b, vt, day)
    # túi đựng cọc nhỏ, vòng cổ móng thú
    vong_co(m, vx, day, n=5, dai=.040); q = moc_(); y0 = m.diem(math.pi, ng - .12, 0.)[1]; c = (0, y0 + .19, ng - .40); gio_(q, [0, 0, .10, .22, .34, .40], [.01, .105, .135, .150, .158, .165], dan, day, c, 30, .034); g = RS(4)
    for i in range(11): a = i * 2.4; r = .115 * (i / 11) ** .5; b0 = v([c[0] + r * math.cos(a), c[1] + r * math.sin(a), c[2] + .06]); d = v([.22 * math.cos(a) * r * 6, .15 * math.sin(a) * r * 6 + .05, 1.]); h = g.uniform(.52, .70); ong_(q, [b0, b0 + d * h, b0 + d * (h + .02), b0 + d * (h + .15)], [.020, .019, .018, .001], vl_go(['#a8743c', '#8a5a34'][i % 2]), 12)
    for k in (-1, 1): L = [m.diem(math.radians(k * 150), ng - .30, .05), v([k * .15, y0 + .08, ng - .06]), v([k * .125, H['neck_01'].y + .01, ng + .072]), m.diem(math.radians(k * 34), ng - .09, .048), m.diem(math.radians(k * 60), ng - .24, .046), m.diem(math.radians(k * 120), ng - .34, .046)]; from scipy.interpolate import CubicSpline as CS; u = np.linspace(0, 5, 40); m.day_('quai', CS(np.arange(6), v(L))(u), .015, vt, ten_cay='than')
    gan_xuong(n, q, 'spine_03')
    S = moc_(); ong_(S, [[0, 0, -.52], [0, 0, 0], [.004, 0, .56]], [.021, .020, .025], vl_go('#8a5a34'), 14, 1); e = moc_(); e.parent = S
    e.location = (0, 0, .50); e.rotation_euler = (math.radians(100), 0, 0); luoi_da_(e, .015, .34, .095, None, .32); e2 = moc_(); e2.parent = S; e2.location = (0, 0, .50); e2.rotation_euler = (math.radians(-88), 0, 0); luoi_da_(e2, .015, .19, .055, None, .5); quan_day(S, .42, .57, .036, day, .0062); quan_day(S, -.38, -.24, .0235, vt, .005); [la_(S, (.0, 0, .40), (math.cos(i * 1.5) * .4, math.sin(i * 1.5) * .4, -1), (math.cos(i * 1.5), math.sin(i * 1.5), 0), .13, .036, vl_phe_long(), .08) for i in range(4)]
    dang(n, {'pelvis': (0, -3, 8), 'spine_01': (-3, 2, -4), 'spine_02': (-2, 2, -4), 'neck_01': (4, -2, 0), 'head': (2, -8, -4)}, dict(l=((.18, -.09), (.45, -1, 0)), r=((-.16, .06), (-.45, -1, 0))) if vanh is None else dict(l=((.21, -.09), (.45, -1, 0)), r=((-.19, .06), (-.45, -1, 0))), dict(l=((.30, -.13, .84), (1, .5, .1)), r=((-.26, -.30, 1.02), (-1, .2, -.7))), (.55, .95), dict(l=(-.8, -.5, .05), r=(.05, -.6, .7)), dict(r=(.1, -.5, -1)))
    cam_do(n, S, 'r', (-.16, .42, 1), 0, (0, 0, .24)); ngam(n, 6); return n, dict(cao=.80, xa=5.0)
def ria_ram(n, mau, ngon, k=1.):
    """Bộ ria rậm xoè hai bên, che môi trên."""
    m = n.moc['mieng']; bv = mat_nguoi(n); L = []; g = RS(2)
    for s in (-1, 1):
        for i in range(9):
            q = i / 8; P = []
            for t in np.linspace(0, 1, 12): x = s * (.002 + .062 * t * k); z = m[2] + .019 - .012 * q - .030 * np.sin(t * 2.3) * k + .030 * max(0, t - .62) * k; h = bv.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)))[0] or bv.find_nearest(Vector((x, m[1] + .03, z)))[0]; P.append(v(h) - [0, .006 + .012 * math.sin(3.1 * min(t * 1.2, 1)) - .003 * abs(q - .5), 0])
            L.append(P)
    L = v(L); khoi_toc(n, [(L, .0062, .85)], mau, min_=.0016, lang=2, goc_=.5); phu(n, L, .0070, 46, mau, ngon, tum=.3, dai=(.8, 1.12))
def keo_luy(n=None, vanh=None):
    """Gã khổng lồ hiền: đầu trọc, râu đen tết bím, cổ trâu, nghiến răng kéo lũy gỗ."""
    if n is None:
        n = Nguoi('v', dau=1.02, tay=1.34, gia=.34, co=1., beo=.86, cao=1., chung=dict(caucasian=.45, african=.30, asian=.25), can=.7, net={'torso/torso-scale-horiz-incr': 1., 'torso/torso-scale-depth-incr': 1., 'torso/torso-vshape-incr': .8, 'torso/torso-muscle-pectoral-incr': .8, 'torso/torso-muscle-dorsi-incr': 1., 'arms/*lowerarm-muscle-incr': 1., 'arms/*lowerarm-scale-horiz-incr': 1., 'arms/*lowerarm-scale-depth-incr': 1., 'arms/*upperarm-muscle-incr': 1., 'arms/*upperarm-shoulder-muscle-incr': 1., 'arms/*upperarm-scale-horiz-incr': .8, 'arms/*upperarm-scale-depth-incr': .8, 'hands/*hand-fingers-diameter-incr': 1., 'legs/*upperleg-muscle-incr': .8, 'legs/*lowerleg-scale-horiz-incr': .8, 'legs/*lowerleg-muscle-incr': 1., 'neck/neck-scale-horiz-incr': 1., 'neck/neck-scale-depth-incr': 1., 'neck/neck-scale-vert-decr': .6, 'nose/nose-scale-horiz-incr': 1., 'nose/nose-width2-incr': .8, 'nose/nose-hump-incr': .4, 'chin/chin-width-incr': 1., 'chin/chin-height-incr': .4, 'head/head-square': .8, 'forehead/forehead-nubian-incr': 1., 'eyebrows/eyebrows-trans-forward': 1.}, mat={'browInnerUp': .75, 'browDown': .45, 'eyeSquint': .55, 'noseSneer': .55, 'mouthStretch': .7, 'mouthUpperUp': .45, 'mouthLowerDown': .55, 'jawOpen': .06, 'cheekSquint': .9})
        dau(n, '#a8673f', '#4a5a38', may='#17100d', nhich=(.002, .002), day_may=1.45, nhan=.85, tuoi=.45, rau=.5, seo=[(n.moc['mat'] + [-.045, -.03, .062], n.moc['mat'] + [-.012, -.03, .082], .0048)]); rau(n, 'quai', '#17100d', '#4a3224', dai=1.2)
        C = n.moc['cam']
        for x in (-.026, .026):  # hai bím râu
            t = np.linspace(0, 1, 26); L = v([np.c_[x * (1 + .5 * t) + .0085 * np.sin(t * 22 + i * 2.09), C[1] - .012 + .010 * t + .0065 * np.cos(t * 22 + i * 2.09) * .8, C[2] + .004 - .135 * t] for i in range(3)]); khoi_toc(n, [(L, .0080, .9)], '#17100d', min_=.0017, lang=2, goc_=.8); phu(n, L, .0085, 60, '#17100d', '#4a3224', tum=.6, dai=(.85, 1.1)); e = moc_(); xoay_tron(e, v([-.014, -.012, 0, .012, .014]) + C[2] - .125, [.008, .0125, .0145, .0125, .008], vl_xuong('#f3e4c0'), 20).data.transform(Matrix.Translation((x * 1.47, C[1] - .003, 0))); gan_xuong(n, e, 'head')
    m = May(n); m.do_than(); H = n.H; ho = H['thigh_l'].z; ng = H['upperarm_l'].z; go = H['calf_l'].z; vx = vl_xuong('#f3e4c0'); day = vl_thung('#b8935a'); vd = vl_da('#7d4322', chi=True); vt = vl_da('#4f2a1a'); vp = vl_vai('#fff', phe=True, vien=('#efe0bd', .016)); g1, g2 = vl_go('#9a6432'), vl_go('#7a4a28')
    quan(m, vl_vai('#5a4632'), toi=.45 if vanh is None else .17, r=.020, tu=.06); vat_the(m, 0, 360, ho + .07, go + .20, vp, .026, .12, .055, 8)
    for i in range(3): m.tam('dailon', vd if i != 1 else vt, 0, 360, ho + .245 - .072 * i, ho + .165 - .072 * i, lambda A, w, i=i: .022 + .008 * i + .004 * w, na=140, nz=10, dt=.011)
    dai_lung(m, vt, day, ho - .008, .060, .056, vx, .13); vong_co(m, vx, day, n=7, dai=.055)
    for b in 'lr': xa_cap(m, vd, b, .30, .98, 6, .012, 'tay'); A = Ong(m, 'tay_' + b, H['upperarm_' + b], H['lowerarm_' + b]); A.ao('bangtay', vp, .50, .64, .009); ung(m, vt, day, .10, .018) if b == 'l' else None
    cy = H['neck_01'].y; x0 = abs(H['upperarm_l'].x); long_khoi(m, lambda P, N: 1. * ((P[:, 2] > ng + .010 - .10 * mem((P[:, 1] - cy + .02) / .05)) & (P[:, 2] < H['neck_01'].z + .01) & (abs(P[:, 0]) < x0 + .02)), 900, lambda P: .075, .0150, lambda P, N: N * [1.15, 1.05, .1] + [0, 0, -.62], '#2a1c18', day=.030, lot=.022, min_=.0034, xoan=.05, det=.42, ngon='#6a4a3a')
    # đai kéo chữ V
    for s in (-1, 1): V_, T, N_, B = day_cheo(m, vt, ng - .03, ho + .20, 60, .040, .026, s)
    # xe trượt chở lũy gỗ
    X = moc_('xe')
    for s in (-1, 1): ong_(X, [[s * .48, -.95, .40], [s * .48, -.86, .20], [s * .48, -.70, .075], [s * .48, -.45, .05], [s * .48, .30, .05], [s * .48, .95, .05]], [.035, .045, .052, .055, .055, .050], g1, 16, 1)
    for i, y in enumerate(np.linspace(-.52, .82, 9)): ong_(X, [[-.60, y, .135 + .006 * (i % 2)], [.60, y, .135 + .006 * (i % 2)]], .052, (g1, g2)[i % 2], 14)
    for i, x in enumerate(np.linspace(-.52, .52, 8)): h = 1.02 + .07 * ((i * 3) % 4) / 2; ong_(X, [[x, -.12, .15], [x, -.05, h], [x, -.049, h + .02], [x, -.03, h + .26]], [.076, .070, .066, .002], (g1, g2)[(i * 5) % 3 % 2], 18)
    for z in (.42, .84):
        for k in (0, 1): u = np.linspace(-.62, .62, 60); ong_(X, np.c_[u, -.10 + .07 * z / 1. + (.080 if k else -.080) * np.cos(u * 21) ** 1, z + .012 * np.sin(u * 21) + .02 * k], .0125, day, 10)
    K = xoay_tron(X, [-.02, -.02, .0, .02, .035, .040], [.0, .19, .215, .20, .10, .0], vl_da('#c9a06a', .6), 40); K.data.transform(Matrix.Translation((0, -.165, .70)) @ Matrix.Rotation(math.radians(94), 4, 'X')); K2 = xoay_tron(X, [.03, .034, .040, .040], [.165, .172, .10, .0], vl_vai('#fff', phe=True), 40); K2.data.transform(Matrix.Translation((0, -.172, .70)) @ Matrix.Rotation(math.radians(94), 4, 'X'))
    dan = vl_dan(); gio_(X, [0, 0, .12, .24, .30], [.01, .13, .17, .175, .185], dan, day, (-.32, .42, .19), 30, .034); o = xoay_tron(X, v([0, .01, .10, .20, .28, .32, .36, .37, .34]), v([.0, .09, .15, .155, .10, .072, .085, .075, .06]), vl_gom()); o.data.transform(Matrix.Translation((.28, .42, .19)))
    for i in range(9): a = i * 2.4; r = .12 * (i / 9) ** .5; o = xoay_tron(X, [-.05, -.045, -.02, .02, .045, .05], [0, .026, .048, .048, .026, 0], vl_vai(['#b8432c', '#c98a3a', '#8a9a3a'][i % 3]), 18); o.data.transform(Matrix.Translation((-.32 + r * math.cos(a), .42 + r * math.sin(a), .50 - .1 * r)))
    X.location = (0, 1.62, 0)
    dang(n, {'pelvis': (18, 0, -6), 'spine_01': (10, 0, 2), 'spine_02': (9, 0, 2), 'neck_01': (-18, 0, 2), 'head': (-14, 0, 2)}, dict(l=((.18, -.44), (.35, -1, 0)), r=((-.19, .46), (-.3, -1, -.3))) if vanh is None else dict(l=((.22, -.44), (.35, -1, 0)), r=((-.23, .46), (-.3, -1, -.3))), dict(l=((.27, -.42, 1.22), (1, .3, -.6)), r=((-.27, -.44, 1.16), (-1, .3, -.6))) if vanh is None else dict(l=((.36, -.62, 1.16), (1, .3, -.6)), r=((-.36, -.64, 1.10), (-1, .3, -.6))), (.95, .95), dict(l=(-.55, -.55, .55), r=(.55, -.55, .55)), None, (0, -.18, -.085), dict(l=(.2, -1, -.42), r=(-.2, -.75, -.95)))
    for b, s in (('l', 1), ('r', -1)):
        P0 = n.Hd['hand_' + b] + n.Q['hand_' + b] @ (n.diem_nam(b) - n.H['hand_' + b]); S_ = n.Hd['upperarm_' + b]; L = v([P0 + Vector((-s * .06, -.05, -.10)), P0, S_ + Vector((s * .02, .0, .115)), S_ + Vector((s * .05, .30, .02)), (s * .36, .50, .92), (s * .46, .80, .30)]); e = moc_(); GON[0] or ong_(e, CubicSpline(np.arange(6), L)(np.linspace(0, 5, 70)), .0165, day, 12)
    ngam(n, 14); n.xe = X; return n, dict(cao=.92, xa=7.0, x=.30)
from scipy.interpolate import CubicSpline
LOAI.update(loi_bun=loi_bun, bay_ho=bay_ho, keo_luy=keo_luy)
def chay():
    import time
    ma = os.environ['LINH']; t0 = time.time(); s, w, bg = canh(); PHE[0] = os.environ.get('PHE', '#1f6fd0'); n, k = LOAI[ma](); print(ma, 'dung', round(time.time() - t0)); sang(); phong(w, bg); chup(s, ma, os.environ.get('ANH', 'truoc mat'), **k); print('xong', round(time.time() - t0))
if __name__ == '__main__': chay()
