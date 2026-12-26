"""Lính dựng trên mẫu của hoạ sĩ. LINH=vach_da|cung_bup, ANH=truoc|mat|sau|cheo."""
from nguoi_hs import *; import vach_da as vd_, linh1 as l1, time
LOAI_HS = {}
def vl_cao(mau='#3b241a', da_='#8a5a3e'): N = Nut('cao', Roughness=.75); p = N.tt('nghi'); N.dat('Base Color', N.tron(N.ti(N.on(p, 420, 3), .38, .62), v_(hx(mau)), v_(hx(da_)))); N.dat('Normal', N.go(N.on(p, 420, 3), .4, .001)); return N.m
def nen_sang(w, bg):
    """Trời xanh có mây, đồi cỏ sáng, giống khung hình của tướng."""
    bpy.ops.mesh.primitive_plane_add(size=80); g = bpy.context.object; N = Nut('co', Roughness=.95); p = N.nut('TexCoord', 3); a_, b_ = N.on(p, .9, 5), N.on(p, 34, 5); c = N.tron(N.ti(a_, .35, .65), v_(hx('#5f8232')), v_(hx('#86a044'))); c = N.tron(N.ti(b_, .3, .7, .6, 0), c, N.tron(1., c, (.55, .6, .4), 'MULTIPLY')); c = N.tron(N.ti(N.nut('CameraData', 'View Distance'), 8., 34.), c, v_(hx('#9fbf86'))); N.dat('Base Color', c).dat('Normal', N.go(b_, .5, .03)); g.data.materials.append(N.m)
    t = w.node_tree; L = t.links; nn = lambda k: t.nodes.new('ShaderNode' + k); tc = nn('TexCoord'); x = nn('SeparateXYZ'); L.new(tc.outputs['Generated'], x.inputs[0]); ra = nn('ValToRGB'); L.new(x.outputs[2], ra.inputs[0]); e = ra.color_ramp.elements; e[0].position = 0.; e[0].color = (.62, .80, .98, 1); e[1].position = .34; e[1].color = (.10, .32, .80, 1); mp = nn('Mapping'); mp.inputs['Scale'].default_value = (2.2, 2.2, 7.); L.new(tc.outputs['Generated'], mp.inputs[0]); no = nn('TexNoise'); no.inputs['Scale'].default_value = 1.6; no.inputs['Detail'].default_value = 3; L.new(mp.outputs[0], no.inputs['Vector']); mr = nn('MapRange'); L.new(no.outputs[0], mr.inputs[0]); mr.inputs[1].default_value = .50; mr.inputs[2].default_value = .72; mr.inputs[4].default_value = .8; mx = nn('MixRGB'); L.new(mr.outputs[0], mx.inputs[0]); L.new(ra.outputs[0], mx.inputs[1]); mx.inputs[2].default_value = (.92, .95, 1, 1); b2 = nn('Background'); L.new(mx.outputs[0], b2.inputs[0]); lp = nn('LightPath'); ms = nn('MixShader'); L.new(lp.outputs[0], ms.inputs[0]); L.new(bg.outputs[0], ms.inputs[1]); L.new(b2.outputs[0], ms.inputs[2]); L.new(ms.outputs[0], t.nodes['World Output'].inputs[0])
def nhan_mat(n, k=.5, mau='#7a3b25'):
    """Nếp nhăn: trán, đuôi mắt, rãnh mũi má, giữa hai mày. Trả về danh sách vệt cho sua_mau."""
    S = So(n); M = n.moc; e, m = M['mat'], M['mieng']; O = []; V2 = lambda Q, d, k_=1., c=3: O.extend(vet(S, Q, d, mau, k * k_, c))
    for z, r in ((.050, .036), (.061, .030)): V2([(-r, e[2] + z - .004), (-r * .4, e[2] + z + .001), (r * .4, e[2] + z + .001), (r, e[2] + z - .004)], .0021, 1, 5)
    for g in (1, -1):
        b = M['l' if g > 0 else 'r']; V2([(g * .007, e[2] + .010), (g * .010, e[2] + .034)], .0021, 1, 2); V2([(g * .027, M['mui'][2] + .004), (g * .036, M['mui'][2] - .012), (g * .046, m[2] + .014)], .0027); V2([(b[0] - g * .020, b[2] - .028), (b[0], b[2] - .034), (b[0] + g * .022, b[2] - .028)], .0021, .8)
        for q in (-.008, 0, .008): V2([(b[0] + g * .036, b[2] + q * .5), (b[0] + g * .048, b[2] + q * 1.5)], .0017, .9, 2)
    return O
def toc_bui(n, vl, x0=.064, tu=.076, B=None, vc=None, so=9):
    """Tóc vuốt ngược lên búi trên đỉnh, hai bên cạo ngắn."""
    e, T = n.moc['mat'], n.tam_dau; S = So(n); dinh = n.moc['dinh'][2]; B = v([0, T[1] + .075, dinh + .004]) if B is None else B; ds = []; f = e[1]; g = RS(4)
    dq = lambda a: v([x0 * 1.05 * math.sin(a), T[1] - .10 * math.cos(a), e[2] + tu + .020 * math.cos(a * 2) + .006 * math.cos(a * 6)])
    for tang, (m, r, cao) in enumerate(((13, .0165, .004), (12, .0125, .012))):
        for i in range(m): a = math.radians(-100 + 200 * (i + .5 * (tang == 1)) / (m - (tang == 0))); A = dq(a); Q, U = S.duong(A, B, 7, (cao * .5 - .001, cao + .006, cao + .004)); ds.append(lon(Q, r * g.uniform(.9, 1.1), U, 5, .42, .25, so=i + 20 * tang, thuon=.25, goc_=.0))
    for i in range(7): a = math.radians(130 + 100 * i / 6); A = v([.075 * math.sin(a), T[1] - .10 * math.cos(a) , e[2] - .005]); Q, U = S.duong(A, B, 7, (.003, .012, .006)); ds.append(lon(Q, .017, U, 5, .42, .25, so=50 + i, thuon=.25))
    for i in range(9): a = i / 9 * 6.283; r = .028; c = B + [0, .012, .018]; Q = [c + v([math.cos(a + t * 2.2) * r * math.sin(t * 2.6 + .25), math.sin(a + t * 2.2) * r * math.sin(t * 2.6 + .25),   .058 * t - .018 + .004 * math.sin(i * 2)]) for t in np.linspace(0, 1, 7)]; ds.append(lon(Q, .0175, v(Q) - c, 4, .6, .5, so=70 + i, goc_=.3, thuon=.3))
    def vung(P, N): t = (P[:, 1] - T[1]) / .10; bien = e[2] + np.interp(t, [-1.2, -.80, -.62, -.50, .2, .5, 1.2], [tu + .026, tu + .014, tu - .004, .010, .0, -.045, -.055]); return mem((P[:, 2] - bien) / .010 + .5) * (np.hypot(P[:, 0], P[:, 1] - T[1]) < .135) * ~((abs(P[:, 0]) > .095 * k_) & (P[:, 2] < e[2] + .030))
    k_ = abs(n.P[abs(n.P[:, 2] - e[2] - .06) < .01][:, 0]).max() / .095; mu_toc(n, vung, vc or vl, .0012 if vc else .0025); return dat_lon(n, ds, vl), B
def rau_dai(n, vl, dai=.115, bac=True):
    """Râu quai nón từng lọn lớn gối nhau, nhọn về giữa, chòm giữa bạc; ria hai bên."""
    M = n.moc; m, C, e = M['mieng'], M['cam'], M['mat']; S = So(n); g = RS(7); P = n.P[n.n1:]; q = P[abs(P[:, 2] - m[2]) < .01]; rong = abs(q[:, 0]).max(); ds = []; ta = m + [0, .055, 0]
    def goc(a, z): return S.ra(ta * [0, 1, 0] + v([math.sin(a), -math.cos(a), 0]) + [0, 0, z], .002, ta * [0, 1, 0] + [0, 0, z])
    lb = (lambda x0: (lambda L: np.exp(-(L[:, 0] / .022) ** 2) * mem((C[2] - L[:, 2] + .005) / .08) * .75)) (0) if bac else 0.
    for tang, (z0, so, r, k, a1) in enumerate(((-.034, 15, .0150, 1., 92), (-.020, 16, .0135, .80, 97), (-.004, 10, .0120, .46, 99))):
        for i in range(so):
            u = -1 + 2 * (i + .5 * (tang % 2)) / (so - (tang % 2 == 0)); a = math.radians(a1 * u)
            if tang == 2: a = math.radians(np.sign(u + 1e-6) * (56 + 42 * abs(u)))
            z = m[2] + z0 + .040 * abs(math.sin(a)) ** 3 * (tang > 0) + .012 * abs(math.sin(a)) ** 2; p, d = goc(a, z); L = dai * k * (1 - .52 * abs(math.sin(a)) ** 1.5) * g.uniform(.92, 1.08); d2 = v([math.sin(a), -math.cos(a), 0]); dich = v([p[0] * .42, C[1] - .012 - .004 * tang + .05 * abs(math.sin(a)) ** 2, C[2] - L]); ph = .012 - .006 * abs(math.sin(a)) ** 2; Q = [p - d2 * .003, p + d2 * ph * .7 + [0, 0, -.016], p * .55 + dich * .45 + d2 * ph, dich + [0, -.004, .02], dich + [g.uniform(-.004, .004), -.010, 0]]; ds.append(lon(Q, r * g.uniform(.9, 1.12), d2, 5, .55, .5, so=i + 20 * tang, mau=lb, thuon=.7))
    for z0, x1 in ((-.006, .012), (-.016, .008)):  # chòm dưới môi
        for x in (-x1, 0, x1): p, d = S.truoc(x, m[2] - .024 + z0, .002); ds.append(lon([p, p + [0, -.012, -.014], p + [0, -.016, -.045], p + [-x * .4, -.014, -.075]], .0095, (0, -1, 0), 5, .55, .3, so=int(80 + x * 1e3), mau=lb))
    for k in (1, -1):  # ria
        for i, (z, r, L) in enumerate(((.022, .0100, 1.), (.0185, .0085, .92), (.026, .0062, .8))):
            Q = []
            for t in np.linspace(0, 1, 6): x = k * (.002 + .052 * L * t); p, _ = S.truoc(x, m[2] + z - .003 * t - .030 * t ** 2.4, .004 + .003 * math.sin(t * 3)); Q.append(p)
            Q[-1] = Q[-1] + v([k * .004, -.006, -.010]); ds.append(lon(Q, r, (0, -1, .15), 5, .6, .3, so=100 + i + 5 * k, goc_=.2, thuon=.6))
    for k in (1, -1):  # mai nối lên tóc
        for i in range(4): p, d = goc(math.radians(k * (92 + 5 * i)), m[2] + .070 - .018 * i); ds.append(lon([p + [0, 0, .010], p + d * .005 + [0, -.002, -.018], p + d * .004 + [-k * .003, -.006, -.046]], .0095, d, 4, .5, .3, so=120 + i))
    def vung(P, N): x = abs(P[:, 0]); z = P[:, 2]; bien = m[2] - .030 + .078 * mem((x - .030) / .05); return mem((bien - z) / .012 + .5) * (z > C[2] - .050) * mem((e[1] + .078 - P[:, 1]) / .012)
    mu_toc(n, vung, vl, .003); return dat_lon(n, ds, vl)
def vach_da():
    NET = [(('mat', v([.055, .02, -.085])), (.050, .07, .045), (.016, .004, -.006), (1.10, 1, 1)),  # quai hàm bạnh
           (('cam', v([0, 0, 0])), (.055, .05, .035), (0, -.006, -.010), (1.22, 1, 1)), (('mui', v([0, .012, .004])), (.030, .035, .028), (0, -.006, -.004), (1.28, 1.10, 1.12)), (('mat', v([0, -.075, .014])), (.018, .025, .022), (0, -.007, 0), (1.2, 1, 1)),
           (('l', v([.004, -.045, .034])), (.045, .035, .020), (0, -.007, -.003), (1, 1, 1)), (('mat', v([.110, .06, -.02])), (.036, .06, .06), (-.020, .014, 0), (.66, .72, .74))]
    n = NguoiHS('hs_vach', vai=.052, beo=dict(upperarm=1.42, lowerarm=1.42, neck=(1.30, 1.25), spine_01=(1.38, 1.30), spine_02=(1.36, 1.30), spine_03=(1.26, 1.26), pelvis=(1.28, 1.22), thigh=1.22, calf=1.20, foot=1.15), tay=1.28, dau=1.17, net=NET, bo=('toc',), an=('thigh', 'calf', 'foot', 'ball', 'pelvis', 'spine_01', 'spine_02')); e, l, r = n.moc['mat'], n.moc['l'], n.moc['r']; S = So(n)
    seo = vet(S, [(l[0] + .004, l[2] + .066), (l[0] + .010, l[2] + .044), (l[0] + .013, l[2] + .022)], .0044, '#f3b8a2', 1., 4) + vet(S, [(l[0] + .014, l[2] - .032), (l[0] + .021, l[2] - .050), (l[0] + .024, l[2] - .070)], .0044, '#f3b8a2', 1., 4)
    for q in n.chat('than', 'dau'): sua_mau(q, .66, (1.36, 1.02, .86), 1.02, [*seo, *nhan_mat(n, .55)], [(n.moc['mui'] + [0, .01, 0], (.030, .05, .026), '#b0402a', .34), (n.moc['mat'] + [.062, -.05, -.040], (.036, .05, .028), '#a8402c', .30), (n.moc['mat'] + [-.062, -.05, -.040], (.036, .05, .028), '#a8402c', .30)])
    may_ = vl_lon('#2a1710', '#4a2a1a'); o = n.O['may']; o.data.materials.clear(); o.data.materials.append(may_); [sua_mau(q, .8, (1.5, 1.0, .55), 1.5) for q in n.chat('mat')]
    vt = vl_lon('#3a2014', '#7d4a2a'); toc_bui(n, vt, vc=vl_cao()); rau_dai(n, vt)
    co_ = n.H['neck_01'].z; n.H['neck_01'].z += .045; m = vd_.dung(n, PHE_MAU); n.H['neck_01'].z = co_; K = vd_.khien(vd_.vl_khien('#b07a48', PHE_MAU)); K.parent = n.arm; K.scale = (.98,) * 3; C_ = vd_.chuy(); ng = n.H['upperarm_l'].z
    dang(n, {'pelvis': (0, -2, 6), 'spine_01': (-1, 1, -3), 'spine_02': (-2, 1, -4), 'neck_01': (3, 0, 4), 'head': (2, -4, 5)}, dict(l=((.19, -.10), (.35, -1, 0)), r=((-.17, .09), (-.35, -1, 0))), dict(l=((.49, -.24, ng - .10), (.8, .4, -.6)), r=((-.36, -.28, ng - .22), (-.7, .5, -.8))), (.42, .9), dict(l=(.06, -.95, -.22), r=(.25, -.55, .8)), dict(l=(1, .25, 0), r=(.12, -.9, -.42)))
    K.location = (.56, -.315, .60); K.rotation_euler = (math.radians(-6), 0, math.radians(24)); cam_do(n, C_, 'r', -(n.Q['hand_r'] @ n.truc_nam['r'])); ngam(n, 12, .04); return n, dict(cao=.90, xa=5.2, x=.05)
LOAI_HS['vach_da'] = vach_da
def toc_nu(n, vl, vl2):
    """Tóc nâu hạt dẻ: mái lệch, hai mai dài, phía sau tết một bím to vắt vai."""
    e, T = n.moc['mat'], n.tam_dau; S = So(n); ds = []; g = RS(6); E = e[2]
    dinh = v([-.030, T[1] - .045, n.moc['dinh'][2] - .004]); sau = v([.0, T[1] + .100, E - .010])
    for tang, (so, r) in enumerate(((17, .0185), (15, .0140))):  # chải từ ngôi lệch ra sau
        for i in range(so):
            t = i / (so - 1); a = math.radians(-112 + 224 * t); A = v([.088 * math.sin(a), T[1] - .088 * math.cos(a), E + .070 - .045 * abs(math.sin(a)) ** 3]); G = A * .55 + sau * .45 + [0, 0, .075 * abs(math.cos(a * .5)) + .02]; Q = []; U = []
            for u in np.linspace(0, 1, 7): p = (1 - u) ** 2 * A + 2 * u * (1 - u) * G + u * u * sau; q, d = S.ra(p, .004 + .010 * math.sin(u * 3.1) + .007 * tang); Q.append(q); U.append(d)
            ds.append(lon(Q, r * g.uniform(.9, 1.1), v(U), 5, .42, .3, so=i + 30 * tang, thuon=.2, goc_=.04))
    for i, (x0, x1, z1, r) in enumerate(((-.030, -.088, .010, .0150), (-.030, -.078, .034, .0150), (-.030, -.058, .050, .0140), (-.026, .010, .056, .0140), (-.026, .042, .050, .0160), (-.026, .070, .036, .0160), (-.026, .088, .012, .0150))):  # mái lệch
        Q = []; U = []
        for u in np.linspace(0, 1, 6): x = x0 + (x1 - x0) * u ** .8; z = E + .088 + (z1 - .088) * u ** 1.5; p, d = S.truoc(x, z, .006 + .012 * math.sin(u * 2.6)); Q.append(p); U.append(d)
        ds.append(lon(Q, r, v(U), 5, .42, .5, so=70 + i, thuon=.55, goc_=.08))
    for k in (1, -1):  # mai dài
        for i, (dx, L, r) in enumerate(((0, .150, .0120), (.006, .115, .0100), (-.002, .085, .0085))): p, d = S.ra(v([k * .1, e[1] + .012 + .012 * i, E + .022]), .008); ds.append(lon([p, p + [k * .006, -.006, -L * .3], p + [k * (.010 + dx), -.010, -L * .65], p + [k * (.002 + dx), -.004 - .006 * i, -L]], r, d, 5, .5, .5, so=90 + i + 4 * k, thuon=.6))
    for tang in range(2):  # gáy
        for i in range(9): a = math.radians(100 + 160 * i / 8); q, d = S.ra(v([.1 * math.sin(a), T[1] - .1 * math.cos(a), E - .02 - .025 * tang]), .006); ds.append(lon([q, (q + sau) / 2 + d * .008, sau + [0, .006, -.01]], .0170, d, 5, .42, .3, so=110 + i + 10 * tang, thuon=.3))
    c = lambda t: v(CubicSpline([0, .22, .5, .8, 1], [sau + [0, .004, 0], sau + [.045, .020, -.055], v([.115, T[1] + .030, E - .180]), v([.105, T[1] - .085, E - .300]), v([.095, T[1] - .095, E - .400])])(t))
    m = 13  # bím ba tao
    for i in range(m * 2):
        t0 = i / (m * 2) * .90; k = 1 if i % 2 else -1; P0, P1 = c(t0), c(t0 + .10); d = P1 - P0; d /= np.linalg.norm(d); N = v([.55, -.8, .1]); N -= d * (N @ d); N /= np.linalg.norm(N); X = np.cross(d, N); w = .023 * (1 - .45 * t0) * min(1, .55 + t0 * 4); ds.append(lon([P0 + X * k * w * 1.05 - N * w * .3, P0 * .7 + P1 * .3 + X * k * w * .85 + N * w * .55, P0 * .35 + P1 * .65 + X * k * w * .1 + N * w * .75, P1 - X * k * w * .55 + N * .0], w * .92, N, 4, .62, .3, so=140 + i, goc_=.05, thuon=.45))
    b = c(.90); d = c(1.) - c(.95); d /= np.linalg.norm(d)
    for i in range(8): a = i / 8 * 6.283; o = v([math.cos(a), math.sin(a), 0]); ds.append(lon([b + o * .004, b + d * .02 + o * .013, b + d * .05 + o * .012, b + d * g.uniform(.075, .095)], .0085, o, 4, .6, .4, so=180 + i, goc_=.3, thuon=.6))
    m_ = moc_(); L = v([b - d * .012 + (np.cross(d, [0, 1, 0]) * math.cos(a) + v([0, 1, 0]) * math.sin(a)) * .0145 + d * .016 * a / 25 for a in np.linspace(0, 25, 90)]); ong_(m_, L, .0032, vl2, 8); gan_xuong(n, m_, 'head')
    def vung(P, N): t = (P[:, 1] - T[1]) / .10; bien = E + np.interp(t, [-1.2, -.80, -.62, -.45, .0, .35, 1.2], [.082, .074, .052, .030, .012, -.060, -.075]); return mem((P[:, 2] - bien) / .010 + .5)
    mu_toc(n, vung, vl, .0045); return dat_lon(n, ds, vl)
def vanh_(n, vl, z=.058, cao=.018):
    """Vòng đội đầu nằm ngoài tóc."""
    T, S, e = n.tam_dau, So(n), n.moc['mat'][2]; a = np.radians(np.arange(72) * 5.); B = []
    for x in a: d = v([math.sin(x), -math.cos(x), 0]); c = T * [1, 1, 0] + [0, 0, e + .074 - .022 * (1 - math.cos(x)) / 2]; p, _ = S.ra(c + d * .1, 0, c); r = (p - c) @ d + .021; B.append(c + d * r)
    B = v(B); B[:, :2] = np.stack([np.convolve(np.r_[B[-4:, i], B[:, i], B[:4, i]], np.ones(9) / 9, 'valid') for i in (0, 1)], 1); m = moc_(); 
    for q in (-1, 0, 1): L = B + [0, 0, q * .0095]; o = ong_(m, np.r_[L, L[:1]] + (.0015 * np.sin(np.arange(73) * 1.3 + q * 2))[:, None], .0068, vl, 10)
    gan_xuong(n, m, 'head'); return B, a
def cung_bup():
    NET = [(('mat', v([.060, .02, -.082])), (.045, .07, .040), (-.012, 0, .004), (.92, 1, 1)), (('cam', v([0, 0, 0])), (.040, .05, .030), (0, -.006, -.010), (.80, 1, 1)), (('mat', v([.066, -.02, -.036])), (.030, .04, .022), (.004, -.005, .004), (1, 1, 1)),
           (('mui', v([0, .010, 0])), (.026, .035, .022), (0, -.002, .003), (.74, .95, .9)), (('mat', v([0, -.055, -.012])), (.014, .03, .022), (0, -.005, 0), (.85, 1, 1)), (('mieng', v([0, 0, 0])), (.045, .04, .018), (0, 0, .002), (.88, 1, .92)), (('mat', v([.110, .06, -.02])), (.036, .06, .06), (-.014, .012, 0), (.74, .78, .80)), (('l', v([.034, -.03, .004])), (.016, .03, .016), (.004, 0, .006), (1, 1, 1))]
    n = NguoiHS('hs_cung', vai=.012, beo=dict(upperarm=1.10, lowerarm=1.10, thigh=1.06, calf=1.08), tay=1.10, dau=1.04, chan=1.06, net=NET, an=('thigh', 'calf', 'foot', 'ball')); M = n.moc; S = So(n); F = lambda x, z: S.truoc(x, z, 0)[0]; g = RS(2); son = '#2f6b35'
    dom = [(F(k * (.012 + g.uniform(0, .046)), M['mui'][2] + g.uniform(-.004, .026)), (g.uniform(.0014, .0026),) * 3, '#a5563a', .75) for k in (1, -1) for _ in range(13)]
    for q in n.chat('than', 'dau'): sua_mau(q, .80, (1.22, 1.02, .90), 1.02, [a for k in (1, -1) for z, x0, x1, d in ((-.042, .030, .080, .0040), (-.054, .038, .074, .0030)) for a in vet(S, [(k * x0, M['l'][2] + z), (k * x1, M['l'][2] + z + .010)], d, son, .95, 3)], [(M['mat'] + [k * .055, -.05, -.046], (.032, .05, .024), '#d2553c', .34) for k in (1, -1)] + [(M['mui'], (.018, .03, .015), '#d2553c', .22)] + dom)
    [sua_mau(q, .75, (1.0, 1.7, .55), 1.5) for q in n.chat('mat')]; [sua_mau(q, .8, (1.9, .9, .6), 1.4) for q in n.chat('may')]
    toc_nu(n, vl_lon('#5a2410', '#c8682c', nham=.42), vl_da('#5a331c')); co_ = n.H['neck_01'].z; n.H['neck_01'].z += .012; r = l1.cung_bup(n, vanh_); n.H['neck_01'].z = co_; return r
LOAI_HS['cung_bup'] = cung_bup
if __name__ == '__main__':
    t0 = time.time(); PHE_MAU = os.environ.get('PHE', '#1f6fd0'); PHE[0] = PHE_MAU; s, w, bg = canh(); t = os.environ['LINH']; n, k = LOAI_HS[t](); print('dung', time.time() - t0); s.render.resolution_percentage = int(os.environ.get('TO', '100')); sang(); nen_sang(w, bg); chup(s, 'hs_' + t, os.environ.get('ANH', 'truoc'), **k); print('xong', time.time() - t0)
