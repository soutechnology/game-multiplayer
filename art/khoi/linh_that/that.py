"""Lính kiểu người thật (kiểu 2 đã chốt). LINH=mã, ANH="than mat tay", MAU, TO."""
from giap import *; import linh1 as l1, linh2 as l2, vach_da as vd_, thu2, dac_nhiem as dn, time
MA = os.environ['LINH']; PHE_MAU = os.environ.get('PHE', '#234f86')
for m_ in (l1, l2, vd_): m_.vl_vai = dn.vai_tran; m_.vl_da = dn.da_tran
HUNG = {'torso/torso-vshape-incr': 1.2, 'torso/torso-scale-horiz-incr': 1., 'arms/*upperarm-shoulder-muscle-incr': 1., 'arms/*upperarm-muscle-incr': 1., 'arms/*lowerarm-muscle-incr': 1., 'neck/neck-scale-horiz-incr': .8, 'torso/torso-muscle-pectoral-incr': .9, 'torso/torso-muscle-dorsi-incr': .8}
NU_ = {'torso/torso-vshape-incr': .6, 'arms/*upperarm-shoulder-muscle-incr': .8, 'arms/*upperarm-muscle-incr': .7, 'arms/*lowerarm-muscle-incr': .9}
SUA = dict(
    sao_vot=dict(k=dict(dau=1.02, tay=1.10, co=1., beo=.42), net=HUNG, mat={'browDown': 1.6, 'eyeSquint': .15, 'eyeWide': .30, 'noseSneer': 1.3, 'mouthStretch': .7, 'mouthUpperUp': 1., 'mouthLowerDown': 1., 'jawOpen': .18, 'cheekSquint': .6}),
    cung_bup=dict(k=dict(dau=1.03, tay=1.04, co=.85), net={**NU_, 'eyes/*eye-scale-incr': .45, 'eyes/*eye-height2-incr': .1, 'chin/chin-height-decr': .1, 'mouth/mouth-scale-horiz-incr': .3}, mat={'browDown': 1.3, 'eyeSquint': .45, 'noseSneer': .3, 'mouthPress': .5, 'mouthFrown': .3}),
    lao_day=dict(k=dict(dau=1.02, tay=1.10), net=HUNG, mat={'browDown': 1.6, 'noseSneer': 1.2, 'jawOpen': .75, 'mouthUpperUp': .9, 'mouthLowerDown': .9, 'mouthStretch': .4, 'cheekSquint': .7, 'eyeSquint': .1}),
    quang_lua=dict(k=dict(dau=1.05, tay=1.12, co=.85, beo=.30, cao=.52), net={'eyes/*eye-scale-incr': .7, 'eyes/*eye-height2-incr': .3, 'ears/*ear-scale-incr': .4, 'nose/nose-volume-incr': .4, 'torso/torso-vshape-incr': .8, 'arms/*upperarm-shoulder-muscle-incr': .9, 'arms/*lowerarm-muscle-incr': 1., 'arms/*upperarm-muscle-incr': .8, 'neck/neck-scale-horiz-decr': 0}, mat={'browDown': 1.6, 'noseSneer': 1.1, 'eyeWide': .5, 'jawOpen': .5, 'mouthUpperUp': 1., 'mouthLowerDown': .9, 'mouthStretch': .5}),
    loi_bun=dict(k=dict(dau=1.02, tay=1.08, co=1.), net=NU_, mat={'browDown': 1.7, 'noseSneer': 1.1, 'mouthUpperUpLeft': 1.1, 'mouthUpperUpRight': .5, 'mouthLowerDown': .8, 'mouthFrown': .5, 'jawOpen': .28, 'eyeSquint': .35, 'cheekSquint': .5}),
    bay_ho=dict(k=dict(dau=1.05, tay=1.18, co=1., beo=.74, cao=.22), net={**HUNG, 'nose/nose-volume-incr': .4, 'ears/*ear-scale-incr': .2, 'cheek/*cheek-volume-incr': .3, 'head/head-round': .3}, mat={'browDown': 1.6, 'noseSneer': 1.2, 'jawOpen': .45, 'mouthUpperUp': .9, 'mouthLowerDown': .8, 'eyeSquint': .4}),
    keo_luy=dict(k=dict(dau=.98, tay=1.16, beo=.76), net={'torso/torso-vshape-incr': 1.3}, mat={'browDown': 1.6, 'eyeSquint': .4, 'noseSneer': 1.2, 'mouthStretch': .8, 'mouthUpperUp': .9, 'mouthLowerDown': .9, 'jawOpen': .25, 'cheekSquint': .8}))
def nguoi_(ten='v', **k):
    d = SUA[MA]; k = {**k, **d['k']}; k['net'] = {**k.get('net', {}), **d['net']}; k['mat'] = d['mat']; return Nguoi(ten, **k)
l1.Nguoi = l2.Nguoi = nguoi_; CAM = []
def cam_ghi(n, o, b, d, lan=0, dich=(0, 0, 0)): CAM.append([o, b, d, lan, dich]); cam_do(n, o, b, d, lan, dich)
l1.cam_do = l2.cam_do = cam_ghi
LIEC = dict(cung_bup=.0045, sao_vot=.0045, loi_bun=.0045, lao_day=.004); _dau = l1.dau
def dau_(n, *a, **k):
    if MA in LIEC: k['nhich'] = (LIEC[MA],) * 2
    _dau(n, *a, **k)
l1.dau = l2.dau = dau_
def vl_da_lua(mau='#4a4e57'):
    N = Nut('daden', Roughness=.55); p = N.tt('nghi'); vo = N.nut('TexVoronoi', 0, {'Vector': p, 'Scale': 17.}); g = N.on(p, 40, 5); c = N.tron(N.ti(g, .3, .7), tuple(hx(mau) * .55), tuple(hx(mau) * 1.25)); h = N.go(vo, .7, .012); h = N.go(g, .25, .002, h); N.dat('Base Color', c).dat('Normal', h); return N.m
l1.vl_luoi_da = vl_da_lua; import khung_linh as kl_; kl_.LUA_ = (1.7, .9)
# ---------- Thế đứng: nắm đúng chuôi ----------
chuan = lambda a: v(a, float) / np.linalg.norm(v(a, float))
def long(n, b): return v(n.Hd['hand_' + b] + n.Q['hand_' + b] @ (n.diem_nam(b) - n.H['hand_' + b]))
def the(n, goc_, chan, tay, dat=(0, 0, 0), ban_chan=None, nhin=None, bu=10):
    """tay[b]: dict(p: chỗ lòng bàn tay phải tới, d: trục chuôi, ban: hướng bàn tay, cam: hướng lòng bàn tay, khuyu, nam). Dò nhiều lượt cho lòng bàn tay trùng chuôi."""
    if nhin is not None:  # đầu quay theo mục tiêu, phần còn lại (bu độ) để mắt liếc
        than = sum(goc_[k][2] for k in goc_ if k not in ('neck_01', 'head')); q = math.degrees(math.atan2(nhin[0], -nhin[1])); can = float(np.clip(q - than - bu, -74, 74)); goc_ = {**goc_, 'neck_01': (*goc_['neck_01'][:2], can * .45), 'head': (*goc_['head'][:2], can * .55)}; n.huong_mat = than + can; print('NHIN', round(q), 'mat', round(than + can))
    if ban_chan:  # bàn chân bẹt đúng độ dốc lúc đứng nghỉ để đế chạm đất
        for b, d in list(ban_chan.items()):
            if abs(d[2] + .42) < .01: r = n.K['foot_' + b] - n.H['foot_' + b]; ban_chan[b] = (d[0], d[1], r.z / math.hypot(r.x, r.y) * math.hypot(d[0], d[1]))
    ban, cam = {}, {}
    for b, t in tay.items():
        u = chuan(t['ban'])
        gu = v(n.K['hand_' + b] - n.H['hand_' + b]); dau_ = np.sign(np.cross(gu, v(n.truc_nam[b])) @ v(n.long_tay[b])); long_ = v(t['cam'], float)  # hàng khớp ngón (trỏ tới út) phải song song với cán
        if 'd' in t: d = chuan(t['d']); u = chuan(u - d * (u @ d)); c = -d if t.get('ngon_cai', 1) or dau_ * np.cross(u, -d) @ long_ > 0 else d
        else: c = np.cross(long_, u) * dau_
        ban[b], cam[b] = tuple(u), tuple(c)
    X = {b: v(t['p'], float) - ban[b] * v([.07] * 3) for b, t in tay.items()}
    for i in range(12):
        dang(n, goc_, chan, {b: (tuple(X[b]), t['khuyu']) for b, t in tay.items()}, tuple(tay[b].get('nam', .95) for b in 'lr'), ban, cam, dat, ban_chan); E_ = {b: v(tay[b]['p'], float) - long(n, b) for b in tay}
        for b in X:
            X[b] = X[b] + E_[b]; t = tay[b]
            if 'd' in t and i < 5:  # bàn tay xuôi theo cẳng tay hết mức cán cho phép, cổ tay khỏi gập gãy
                d = chuan(t['d']); f = chuan(n.Hd['hand_' + b] - n.Hd['lowerarm_' + b]); u = f + .25 * v(ban[b]); u = u - d * (u @ d)
                if np.linalg.norm(u) > .15: ban[b] = tuple(chuan(u))
    print('LECH', {b: round(float(np.linalg.norm(e)) * 1000, 1) for b, e in E_.items()}, 'mm', 'TRUC', {b: round(math.degrees(math.acos(min(1, abs(v(n.Q['hand_' + b] @ n.truc_nam[b]) @ chuan(t['d'])))))) for b, t in tay.items() if 'd' in t}, 'do', 'GAP CO TAY', {b: round(math.degrees(math.acos(np.clip(chuan(n.Hd['hand_' + b] - n.Hd['lowerarm_' + b]) @ v(ban[b]), -1, 1)))) for b in tay}); return ban, cam
def dat_theo(o, goc_, z, y): z = chuan(z); y = chuan(v(y, float) - z * (v(y, float) @ z)); x = np.cross(y, z); M = Matrix([[*r] for r in np.stack([x, y, z], 1)]).to_4x4(); o.matrix_basis = Matrix.Translation(Vector(goc_)) @ M; return M
def moi(): return [c for c in bpy.data.objects]
l1.GON[0] = 1; PHE[0] = l1.PHE[0] = l2.PHE[0] = vd_.PHE[0] = PHE_MAU
def lam_vach():
    P_ = dict(thu2.VACH); P_['net'] = {**P_['net'], 'torso/torso-vshape-incr': 1.4, 'torso/torso-scale-horiz-incr': 1.3}; P_.update(co=1., cao=.80, beo=.60, gia=.35, mat={'browDown': 1.5, 'noseSneer': 1.3, 'jawOpen': .55, 'mouthUpperUp': 1., 'mouthLowerDown': .9, 'eyeSquint': .5}); n = Nguoi('v', dau=1.0, tay=1.10, **P_); n.nhich = dict(l=-.006, r=.006); thu2.lam(n); m = vd_.dung(n, PHE_MAU)
    giap_vai(m, dn.da_tran('#4a2a1a', .42), vl_xuong('#c9b48e'), .95); mu(n, dn.da_tran('#54301d', .4), dn.da_tran('#2e1c13'), vl_xuong('#c9b48e'), .85)
    kh = vd_.khien(vd_.vl_khien('#b07a48', PHE_MAU)); s_ = .86; ch = vd_.chuy(); ng = n.H['upperarm_l'].z; zk = chuan((-.10, .06, 1)); f = chuan((.50, -1, .02)); f = chuan(f - zk * (f @ zk)); ngang = np.cross(f, zk); vd = dn.da_tran('#3a2417')
    ong_(kh, cong([[0, .015, -.13], [0, .075, -.10], [0, .105, -.05], [0, .105, .05], [0, .075, .10], [0, .015, .13]], 30), .0165 / s_, vl_go('#6a4428'), 12); quan_day_ = [ong_(kh, [[math.cos(a) * .020 + 0, .105 + math.sin(a) * .020, z + .006 * a / 6.28] for a in np.linspace(0, 6.28, 14)], .0035, vl_thung(), 6) for z in np.arange(-.045, .045, .0075)]
    pl = v([.46, -.55, ng - .27]); dr = chuan((-.34, .20, .92)); pr = v([-.47, -.02, ng + .40])
    the(n, {'pelvis': (6, 0, -20), 'spine_01': (7, 0, -6), 'spine_02': (6, 0, -8), 'spine_03': (3, 0, -4), 'neck_01': (-6, 0, 14), 'head': (-5, 0, 18)}, dict(l=((.24, -.32, 0), (.30, -1, 0)), r=((-.25, .32, .02), (-.45, -1, 0))), dict(l=dict(p=pl, d=zk, ban=-ngang, cam=f, khuyu=(.9, .6, -.5)), r=dict(p=pr, d=dr, ban=(.55, -.55, .45), cam=(.4, -.9, 0), khuyu=(-1, .3, -.2), nam=1.12)), (0, -.02, -.12), dict(l=(.25, -1, -.42), r=(-.55, -1, -.80)), nhin=(.32, -1), bu=4)
    kh.parent = n.arm; M = dat_theo(kh, (0, 0, 0), zk, -f); kh.scale = (s_,) * 3; kh.location = Vector(long(n, 'l')) - M @ Vector((0, .105, 0)) * s_; cam_do(n, ch, 'r', dr); return n, dict(tam=(.08, -.12, 1.08), xa=3.9)
def lam():
    n, _ = l2.LOAI[MA](); ng = n.H['upperarm_l'].z; H = n.H; m = l2.May(n); m.do_than(); vx = vl_xuong('#c9b48e'); dt = dn.da_tran('#2e1c13'); K = dict(tam=(.05, -.1, n.cao * .56), xa=3.9)
    if MA == 'sao_vot':
        giap_vai(m, dn.da_tran('#4a2a1a', .45), vx, .86); mu(n, dn.da_tran('#4a2c18', .42), dt, vx, 0, mao=.115, vlm=vl_soi('#16294a', '#2f5ea8', .6)); d = chuan((.84, -.54, .05)); pr = v([-.26, -.20, ng - .44]); S = CAM[0][0]
        the(n, {'pelvis': (7, 5, 6), 'spine_01': (7, 6, 2), 'spine_02': (6, 5, 2), 'neck_01': (-9, -4, 0), 'head': (-13, -5, 0)}, dict(l=((.34, -.36), (.6, -1, 0)), r=((-.30, .36, .02), (-.5, -1, 0))), dict(r=dict(p=pr, d=d, ban=(.3, -.7, -.5), cam=(.5, -.2, .9), khuyu=(-.8, .8, .2)), l=dict(p=pr + d * .60, d=d, ban=(-.2, -.6, .8), cam=(-.7, -.3, .5), khuyu=(.7, .2, -1))), (0, -.02, -.19), dict(l=(.55, -1, -.42), r=(-.75, -.75, -.7)), nhin=d)
        cam_do(n, S, 'r', d, dich=(0, 0, .55)); K.update(tam=(.52, -.25, .92), xa=5.6, goc=16)
    elif MA == 'cung_bup':
        for o in (CAM[0][0],): [bpy.data.objects.remove(c) for c in list(o.children)]
        giap_vai(m, dn.da_tran('#5a3a22', .5), vx, .66, 2); A = chuan((.93, -.37, .05)); ben = chuan((-.10, -.05, 1.)); C = CAM[0][0]; A2 = CAM[1][0]; pl = v([.02, -.09, ng + .02]) + A * .66; pr = pl - A * .62 + v([0, 0, .012])
        the(n, {'pelvis': (2, 0, -4), 'spine_01': (0, 0, -3), 'spine_02': (-2, 0, -2), 'spine_03': (0, 0, -1), 'neck_01': (2, 0, 0), 'head': (0, 0, 0)}, dict(l=((.32, -.12), (.7, -1, 0)), r=((-.30, .10), (-.5, -1, 0))), dict(l=dict(p=pl, d=ben, ban=A, cam=(-.8, -.6, 0), khuyu=(.4, .3, -1)), r=dict(p=pr, d=(0, 0, 1), ban=A, cam=(.8, .6, 0), khuyu=(-1, .35, .25), nam=.80)), (0, 0, -.075), dict(l=(.85, -.55, -.42), r=(-.35, -1, -.42)), nhin=A, bu=4)
        gl, gr = long(n, 'l'), long(n, 'r'); C.parent = n.arm; M = dat_theo(C, gl, ben, -A); Mi = C.matrix_basis.inverted(); nk = v(Mi @ Vector(gr + A * .015)); t = np.linspace(-1, 1, 49); a = abs(t); y = .015 + .20 * a ** 1.9 - .10 * np.clip(a - .80, 0, 1) / .2 * a; Lb = np.c_[0 * t, y - .015, .66 * t * (1 - .06 * a ** 2)]; ong_(C, Lb, .0195 - .0115 * a ** 1.4, vl_go('#7a4522'), 16, 1, 1.3); [ong_(C, Lb[q], np.linspace(.0125, .004, 9) if k else np.linspace(.004, .0125, 9), vx, 12) for k, q in ((0, slice(0, 9)), (1, slice(40, 49)))]
        quan_day(C, -.075, .075, .0215, dn.da_tran('#3c2316'), .0048); [ong_(C, [Lb[i], nk], .0021, dn._da('#efe0c0', .6), 6) for i in (1, -2)]; [l1.la_(C, Lb[24 + 9 * k] + [0, -.012, 0], (.3, -.3, -1), (1, 0, 0), .12, .032, l1.vl_phe_long(), .05) for k in (-1, 1)]; A2.parent = n.arm; dv = Vector(gl + ben * .026) - Vector(M @ Vector((0, 0, 0))) - (Vector(C.matrix_basis @ Vector(nk))); dat_theo(A2, C.matrix_basis @ Vector(nk) + dv.normalized() * .415, dv, (0, 0, 1)); K.update(tam=(.10, -.1, 1.0), xa=4.1, goc=20)
    elif MA == 'loi_bun':
        giap_vai(m, dn.da_tran('#3f4a34', .4), vl_xuong('#b9a888'), .70, 2); d = chuan((.74, -.52, .40)); pr = v([-.24, -.20, ng - .44]); S = CAM[0][0]
        the(n, {'pelvis': (6, 4, -2), 'spine_01': (6, 4, -2), 'spine_02': (5, 4, -4), 'neck_01': (-6, -3, 0), 'head': (-10, -3, 0)}, dict(l=((.32, -.22, .034), (.7, -1, 0)), r=((-.32, .22, .034), (-.6, -1, 0))), dict(r=dict(p=pr, d=d, ban=(.4, -.8, -.3), cam=(.3, .2, .9), khuyu=(-.8, .7, .1)), l=dict(p=pr + d * .52, d=d, ban=(-.5, -.5, .6), cam=(-.7, -.5, .1), khuyu=(.9, .2, -.8))), (0, -.02, -.07), dict(l=(.45, -1, -.42), r=(-.55, -1, -.42)), nhin=d)
        cam_do(n, S, 'r', d, 180, (0, 0, .30)); K.update(tam=(.32, -.2, .98), xa=5.0, goc=14)
    elif MA == 'bay_ho':
        giap_vai(m, dn.da_tran('#4a2f1c', .45), vx, 1.0); mu(n, dn.da_tran('#4f3420', .45), dt, vx, .62); d = chuan((-.42, .10, .90)); pr = v([-.36, -.30, ng + .16]); S = CAM[0][0]
        the(n, {'pelvis': (6, 0, -14), 'spine_01': (6, 0, -6), 'spine_02': (5, 0, -8), 'neck_01': (-6, 0, 12), 'head': (-6, 0, 14)}, dict(l=((.30, -.30), (.5, -1, 0)), r=((-.30, .26), (-.6, -1, 0))), dict(r=dict(p=pr, d=d, ban=(.3, -.7, .5), cam=(.5, -.7, 0), khuyu=(-1, .4, -.4)), l=dict(p=pr - d * .30, d=d, ban=(-.7, -.5, .1), cam=(-.2, -.9, 0), khuyu=(1, .1, -.8))), (0, -.01, -.13), dict(l=(.4, -1, -.42), r=(-.6, -.9, -.42)), nhin=(.12, -1), bu=0)
        [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.name.split('.')[0] == 'quai']; [l1.day_cheo(m, dt, ng - .03, H['thigh_l'].z + .06, 58, .034, .020, k_) for k_ in (1, -1)]
        cam_do(n, S, 'r', d, 90, (0, 0, .12)); K.update(tam=(.0, -.12, .98), xa=3.7)
    elif MA == 'keo_luy':
        giap_vai(m, dn.da_tran('#4a2a1a', .45), vx, 1.12); day = vl_thung('#8f7448'); pl, pr = v([.17, -.74, ng - .46]), v([-.17, -.76, ng - .49]); dl, dr = chuan((-.12, .55, .75)), chuan((.12, .55, .75))
        the(n, {'pelvis': (16, 0, -8), 'spine_01': (12, 0, 0), 'spine_02': (12, 0, 2), 'spine_03': (4, 0, 2), 'neck_01': (-20, 0, 2), 'head': (-14, 0, 4)}, dict(l=((.25, -.62), (.35, -1, 0)), r=((-.26, .50, .05), (-.4, -1, -.1))), dict(l=dict(p=pl, d=dl, ban=(-.5, .3, .8), cam=(-1, 0, -.3), khuyu=(1, .4, -1.3), nam=1., ngon_cai=0), r=dict(p=pr, d=dr, ban=(.5, .3, .8), cam=(1, 0, -.3), khuyu=(-1, .4, -1.3), nam=1., ngon_cai=0)), (0, -.20, -.20), dict(l=(.2, -1, -.42), r=(-.3, -.70, -1.0)))
        for b, k_, d in (('l', 1, dl), ('r', -1, dr)):  # dây từ nắm tay vắt qua vai, căng thẳng về càng xe
            P0 = long(n, b); S_ = v(n.Hd['upperarm_' + b]); C_ = v(n.Hd['neck_01']); T_ = S_ * .42 + C_ * .58; e = moc_()
            ong_(e, CubicSpline(np.array([0, .8, 1.2, 1.6, 2.6, 3.2, 3.8]), v([P0 - d * .05 + [0, -.01, -.19], P0 - d * .05, P0, P0 + d * .07, T_ + [0, -.06, .085], T_ + [0, .05, .095], T_ + [k_ * .02, .17, .045]]))(np.linspace(0, 3.8, 90)), .0165, day, 12); a_ = v([T_ + [k_ * .02, .165, .047], [k_ * .46, .95, .32]]); ong_(e, a_[0] + (a_[1] - a_[0]) * np.linspace(0, 1, 12)[:, None], .0165, day, 12)
        n.xe.location.y += .10; K.update(tam=(.0, -.1, .98), xa=5.0, goc=24, cao=0)
    elif MA == 'lao_day':
        giap_vai(m, dn.da_tran('#4a5a5c', .35), vx, .95, 2); d = chuan((.55, -.82, -.10)); J = CAM[0][0]
        the(n, {'pelvis': (-2, 0, -26), 'spine_01': (-4, 0, -8), 'spine_02': (-5, -3, -12), 'spine_03': (-2, 0, -8), 'neck_01': (4, 0, 24), 'head': (2, 0, 28)}, dict(l=((.30, -.32), (.4, -1, 0)), r=((-.26, .28, .02), (-.6, -1, 0))), dict(l=dict(p=(.70, -.58, ng - .14), ban=(.75, -.62, .04), cam=(.2, 0, -1), khuyu=(.6, .3, -.8), nam=.10), r=dict(p=(-.40, .16, ng + .30), d=d, ban=(.1, -.35, .9), cam=(.8, -.5, .1), khuyu=(-1, .2, -.3), nam=1.)), (0, 0, -.08), dict(l=(.35, -1, -.42), r=(-.75, -.75, -.7)), nhin=d)
        cam_do(n, J, 'r', d, dich=(0, 0, .02)); K.update(tam=(.05, -.1, 1.08), xa=4.3)
    elif MA == 'quang_lua':
        giap_vai(m, dn.da_tran('#3a2418', .5), vx, .74, 2)
        the(n, {'pelvis': (5, 0, -16), 'spine_01': (7, 0, -6), 'spine_02': (8, 0, -8), 'neck_01': (-10, 0, 14), 'head': (-8, 0, 16)}, dict(l=((.28, -.36), (.6, -1, 0)), r=((-.28, .28, .02), (-.7, -1, 0))), dict(l=dict(p=(.46, -.44, ng - .10), ban=(.35, -.9, .1), cam=(0, 0, 1), khuyu=(.9, .3, -.8), nam=.42), r=dict(p=(-.46, -.06, ng + .24), d=(1, .1, 0), ban=(-.1, -.8, .35), cam=(0, -.4, -1), khuyu=(-1, .4, -.5), nam=1.05, ngon_cai=0)), (0, 0, -.10), dict(l=(.4, -1, -.42), r=(-.7, -.8, -.6)), nhin=(.25, -1), bu=4)
        ong_(CAM[0][0], [[-.085, 0, 0], [0, 0, 0], [.085, 0, 0]], [.016, .018, .016], vl_go('#6a4428'), 14); [ong_(CAM[0][0], [[k_ * .070, 0, .017], [k_ * .070, 0, -.03], [k_ * .012, 0, -.17]], .0062, vl_thung('#a88a5e'), 8) for k_ in (-1, 1)]
        cam_do(n, CAM[0][0], 'r', (0, 0, 1)); cam_do(n, CAM[1][0], 'l', (0, 0, 1)); K.update(tam=(-.0, -.1, .92), xa=3.8)
    return n, K
if __name__ == '__main__':
    t0 = time.time(); s, w, bg = canh(); n, K = lam_vach() if MA == 'vach_da' else lam(); dn.do_tran(); dn.da_nguoi_that(n); ao_ne_chan(n); dn.te_vat(); ngam(n, 0, .02); print('dung', time.time() - t0)
    dn.sang_gat(s); s.view_settings.exposure = .45; bg.inputs[0].default_value = (.40, .46, .55, 1); bg.inputs[1].default_value = .55; troi(w, bg, (.42, .33, .24), (.20, .19, .20), (.05, .065, .09), (.33, .31, .30))
    bpy.ops.mesh.primitive_plane_add(size=80); g = bpy.context.object; N = Nut('dat', Roughness=.95); p = N.nut('TexCoord', 3); a, b = N.on(p, 1.3, 8), N.on(p, 26, 8); c = N.tron(N.ti(a, .42, .60), v_(hx('#54412c')), v_(hx('#4a4128'))); c = N.tron(N.ti(b, .32, .66, .75, 0), c, N.tron(1., c, (.45, .38, .30), 'MULTIPLY')); c = N.tron(N.ti(N.nut('CameraData', 'View Distance'), 6., 24.), c, v_(hx('#6b5a48'))); N.dat('Base Color', c).dat('Normal', N.go(b, .9, .05)); g.data.materials.append(N.m)
    cam = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(o); s.camera = o; s.render.resolution_percentage = int(os.environ.get('TO', '60'))
    for q, h_ in DEN: q.rotation_euler = (-h_).to_track_quat('-Z', 'Y').to_euler()
    md = Vector(MAT[0][0]); hl, hr = Vector(long(n, 'l')), Vector(long(n, 'r'))
    G = dict(than=(K['tam'], K.get('goc', 8), K['xa'] * (.86 if MA != 'vach_da' else 1), K.get('cao', -9), (900, 1200), 46), mat=(md + Vector((0, 0, .02)), max(0, getattr(n, 'huong_mat', 0) - 24) if getattr(n, 'huong_mat', 0) > 20 else 10, 1.25, -3, (900, 900), 62), t0=(hl, 20, .8, 5, (600, 600), 50), t1=(hl, 110, .8, 15, (600, 600), 50), t2=(hl, 200, .8, 15, (600, 600), 50), t3=(hr, 0, .8, 5, (600, 600), 50), t4=(hr, -90, .8, 10, (600, 600), 50), t5=(hr, 90, .8, 10, (600, 600), 50))
    for k in os.environ.get('ANH', 'than mat').replace('tay', 't0 t1 t2 t3 t4 t5').replace('xuong', '').split():
        tam, goc_, xa, cao, co, ok = G[k]; tam = Vector(tam); a, e = math.radians(goc_), math.radians(cao); cam.lens = ok; o.location = tam + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * xa; o.location.z = max(o.location.z, .12); o.rotation_euler = (tam - o.location).to_track_quat('-Z', 'Y').to_euler(); s.render.resolution_x, s.render.resolution_y = co; s.render.filepath = f'{RA}/that_{MA}_{k}.png'; bpy.ops.render.render(write_still=True)
    if os.environ.get('LUU'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['LUU'], compress=True, copy=True)
    if 'xuong' in os.environ.get('ANH', ''):  # chỉ chụp khung xương, nền trong, để ghép lên ảnh người
        for q in list(bpy.data.objects): q.hide_render = True
        o.hide_render = False; s.render.film_transparent = True; s.cycles.samples = 4; vx_ = [Nut('x'), Nut('k')]
        for N, mau in zip(vx_, ((1., .80, .30), (.35, .95, 1.))): N.dat('Base Color', (0, 0, 0)).dat('Emission Color', mau).dat('Emission Strength', 1.2)
        PB = n.arm.pose.bones; M = n.arm.matrix_world; k = 0; e = moc_()
        for b in PB:
            if b.name in ('Root', 'root'): continue
            A_, B_ = v(M @ b.head), v(M @ b.tail); L_ = np.linalg.norm(B_ - A_)
            if L_ < .004: continue
            t = np.linspace(0, 1, 6); ong_(e, A_ + (B_ - A_) * t[:, None], np.clip(L_ * .085, .0028, .020) * np.interp(t, [0, .15, 1], [.35, 1, .25]), vx_[0].m, 8); ong_(e, A_ + v([[0, 0, z] for z in np.linspace(-1, 1, 7)]) * (r := np.clip(L_ * .07, .0035, .016)), r * np.sqrt(np.clip(1 - np.linspace(-1, 1, 7) ** 2, .02, 1)), vx_[1].m, 10); k += 1
        tam, goc_, xa, cao, co, ok = G['than']; tam = Vector(tam); a, e_ = math.radians(goc_), math.radians(cao); cam.lens = ok; o.location = tam + Vector((math.sin(a) * math.cos(e_), -math.cos(a) * math.cos(e_), math.sin(e_))) * xa; o.location.z = max(o.location.z, .12); o.rotation_euler = (tam - o.location).to_track_quat('-Z', 'Y').to_euler(); s.render.resolution_x, s.render.resolution_y = co; s.render.filepath = f'{RA}/that_{MA}_xuong.png'; bpy.ops.render.render(write_still=True); print('XUONG', k)
    print('xong', time.time() - t0)
