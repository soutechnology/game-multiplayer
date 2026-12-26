"""Lính dựng trên mẫu của hoạ sĩ. LINH=vach_da|cung_bup, ANH=truoc|mat|sau|cheo."""
from nguoi_hs import *; import vach_da as vd_, linh1 as l1, linh2 as l2, time
l1.quan = l2.quan = quan_lien
import dac_nhiem as dn; dn.bat(sys.modules[__name__], l1, l2, vd_); dat_lon = dn.dat_lon_soi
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
    n = NguoiHS('hs_vach', hang=0.022, vai=.052, beo=dict(upperarm=1.42, lowerarm=1.42, neck=(1.30, 1.25), spine_01=(1.38, 1.30), spine_02=(1.36, 1.30), spine_03=(1.26, 1.26), pelvis=(1.28, 1.22), thigh=1.22, calf=1.20, foot=1.15), tay=1.28, dau=1.17, net=NET, bo=('toc',), an=('thigh', 'calf', 'foot', 'ball', 'pelvis', 'spine_01', 'spine_02')); e, l, r = n.moc['mat'], n.moc['l'], n.moc['r']; S = So(n)
    seo = vet(S, [(l[0] + .004, l[2] + .066), (l[0] + .010, l[2] + .044), (l[0] + .013, l[2] + .022)], .0044, '#f3b8a2', 1., 4) + vet(S, [(l[0] + .014, l[2] - .032), (l[0] + .021, l[2] - .050), (l[0] + .024, l[2] - .070)], .0044, '#f3b8a2', 1., 4)
    for q in n.chat('than', 'dau'): sua_mau(q, .66, (1.36, 1.02, .86), 1.02, [*seo, *nhan_mat(n, .55)], [(n.moc['mui'] + [0, .01, 0], (.030, .05, .026), '#b0402a', .34), (n.moc['mat'] + [.062, -.05, -.040], (.036, .05, .028), '#a8402c', .30), (n.moc['mat'] + [-.062, -.05, -.040], (.036, .05, .028), '#a8402c', .30)])
    may_ram(n, vl_lon('#1c100a', '#3a2216'), .013, .0062); [sua_mau(q, .8, (1.5, 1.0, .55), 1.5) for q in n.chat('mat')]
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
           (('mui', v([0, .010, 0])), (.026, .035, .022), (0, -.002, .003), (.74, .95, .9)), (('mat', v([0, -.055, -.012])), (.014, .03, .022), (0, -.005, 0), (.85, 1, 1)), (('mieng', v([0, 0, 0])), (.036, .04, .016), (0, .004, .002), (1.30, 1, .74)), (('mat', v([.110, .06, -.02])), (.036, .06, .06), (-.014, .012, 0), (.74, .78, .80)), (('l', v([.034, -.03, .004])), (.016, .03, .016), (.004, 0, .006), (1, 1, 1))]
    n = NguoiHS('hs_cung', hang=0.014, vai=.012, beo=dict(upperarm=1.10, lowerarm=1.10, thigh=1.06, calf=1.08), tay=1.10, dau=1.04, chan=1.06, net=NET, an=('thigh', 'calf', 'foot', 'ball')); M = n.moc; S = So(n); F = lambda x, z: S.truoc(x, z, 0)[0]; g = RS(2); son = '#2f6b35'
    dom = [(F(k * (.012 + g.uniform(0, .046)), M['mui'][2] + g.uniform(-.004, .026)), (g.uniform(.0014, .0026),) * 3, '#a5563a', .75) for k in (1, -1) for _ in range(13)]
    for q in n.chat('than', 'dau'): sua_mau(q, .80, (1.22, 1.02, .90), 1.02, [a for k in (1, -1) for z, x0, x1, d in ((-.042, .030, .080, .0040), (-.054, .038, .074, .0030)) for a in vet(S, [(k * x0, M['l'][2] + z), (k * x1, M['l'][2] + z + .010)], d, son, .95, 3)], [(M['mat'] + [k * .055, -.05, -.046], (.032, .05, .024), '#d2553c', .34) for k in (1, -1)] + [(M['mui'], (.018, .03, .015), '#d2553c', .22)] + dom)
    [sua_mau(q, .75, (1.0, 1.7, .55), 1.5) for q in n.chat('mat')]; [sua_mau(q, .8, (1.9, .9, .6), 1.4) for q in n.chat('may')]
    toc_nu(n, vl_lon('#3a190d', '#8a4420', nham=.42), vl_da('#5a331c')); may_ram(n, vl_lon('#2a130b', '#4a2414'), .007, .0026); co_ = n.H['neck_01'].z; n.H['neck_01'].z += .012; r = l1.cung_bup(n, vanh_); n.H['neck_01'].z = co_; return r
LOAI_HS['cung_bup'] = cung_bup
def toc_mao(n, vl, dai=.30):
    """Mào giữa đầu chải ngược, hai bên cạo, buộc đuôi thả sau gáy."""
    e, T = n.moc['mat'], n.tam_dau; S = So(n); g = RS(3); ds = []; B = v([0, T[1] + .118, e[2] + .035]); x0 = .040
    for tang, (m, r, cao) in enumerate(((7, .0150, .004), (6, .0140, .016), (4, .0125, .026))):
        for i in range(m): x = x0 * (1 - .28 * tang) * (-1 + 2 * i / (m - 1)); A = v([x, T[1] - .10, e[2] + .074 - .25 * abs(x)]); Q, U = S.duong(A, B, 7, (cao * .4, cao + .012, .006)); G = v([0, 0, .030]) * np.sin(np.linspace(0, 3.14, 7))[:, None]; ds.append(lon(Q + G, r * g.uniform(.9, 1.1), U, 5, .5, .3, so=i + 10 * tang, thuon=.3, goc_=.02))
    for i in range(12): a = i * 2.4; o = v([math.cos(a), .3 * math.sin(a), math.sin(a)]) * .013 * (i / 12) ** .5; k = g.uniform(.8, 1.1) * dai; ds.append(lon([B + o - [0, .01, 0], B + o * 1.6 + [0, .035, .010], B + o * 2.4 + [.01, .060, -k * .35], B + o * 2 + [.02, .050, -k * .75], B + o * .8 + [.03, .035, -k]], .0125, (0, 1, .2), 5, .55, .5, so=40 + i, goc_=.3, thuon=.6))
    q = moc_(); a = np.linspace(0, 19, 80); ong_(q, B + np.c_[np.cos(a) * .019, .008 + .012 * a / 19, np.sin(a) * .019], .0034, vl_da('#6a3318'), 8); gan_xuong(n, q, 'head')
    vung = lambda P, N: mem((P[:, 2] - e[2] - np.interp((P[:, 1] - T[1]) / .10, [-1.2, -.80, -.62, -.50, .2, .5, 1.2], [.090, .078, .055, .010, .0, -.045, -.055])) / .010 + .5) * (P[:, 1] > e[1] - .06) * ~((abs(P[:, 0]) > .100) & (P[:, 2] < e[2] + .030))
    mu_toc(n, vung, vl_cao('#2a1a14', '#8a5a3a'), .0012); return dat_lon(n, ds, vl)
def _rai_so(n, so, tran, gay):
    """Điểm rải đều trên phần đầu có tóc."""
    e, T = n.moc['mat'][2], n.tam_dau; S = So(n); O = []
    for i in range(so * 2):
        z = 1 - 2 * (i + .5) / (so * 2); f = i * 2.39996; d = v([math.sqrt(1 - z * z) * math.sin(f), -math.sqrt(1 - z * z) * math.cos(f), z]); p, d = S.ra(T + d * .1, 0); t = (p[1] - T[1]) / .10; bien = e + np.interp(t, [-1.2, -.80, -.62, -.45, .0, .4, 1.2], [tran, tran - .006, tran - .024, .030, .020, gay, gay])
        if p[2] > bien and not (abs(p[0] - T[0]) > (.085 if tran < .15 else .125) and p[2] < e + .035): O.append((p, d))
    return O
def _chan_toc(n, vl, tran, gay, day=.004): e, T = n.moc['mat'][2], n.tam_dau; mu_toc(n, lambda P, N: mem((P[:, 2] - e - np.interp((P[:, 1] - T[1]) / .10, [-1.2, -.80, -.62, -.45, .0, .4, 1.2], [tran, tran - .006, tran - .024, .030, .020, gay, gay])) / .010 + .5) * (P[:, 1] > n.moc['mat'][1] - .07) * ~((abs(P[:, 0]) > .105) & (P[:, 2] < e + .030)), vl, day)
def toc_loc(n, vl):
    """Tóc loc xoắn lọn to, vểnh ra bốn phía, ngọn cong."""
    g = RS(5); ds = []
    for i, (p, d) in enumerate(_rai_so(n, 74, .074, -.05)):
        L = g.uniform(.055, .085); h = d + g.normal(size=3) * .22 + [0, .10, 0]; h /= np.linalg.norm(h); Q = [p - d * .006, p + h * L * .4 + [0, 0, .006], p + h * L * .8 - [0, 0, .008], p + h * L - [0, 0, .030]]; C = cong(Q, 9); X = np.cross(h, [0, 0, 1.]); X /= np.linalg.norm(X) + 1e-9; C += X * (.0035 * np.sin(np.arange(9) * 1.7 + i))[:, None]; ds.append(lon(C, .0125 * g.uniform(.85, 1.1), d, 3, .85, 2.6, 30, 14, i, goc_=.5, thuon=.22))
    _chan_toc(n, vl, .074, -.05); return dat_lon(n, ds, vl)
def toc_dung(n, vl):
    """Tóc bạc dựng ngược như bị nổ, đầu lọn cháy sém."""
    g = RS(8); ds = []; T = n.tam_dau
    for i, (p, d) in enumerate(_rai_so(n, 62, .098, -.04)):
        k = .75 + .5 * max(0, d[2]) + .25 * (d[1] > 0); L = g.uniform(.095, .150) * k; h = d * [1.15, .8, 1] + [0, .10, .38] + g.normal(size=3) * .13; h /= np.linalg.norm(h); c = np.cross(h, g.normal(size=3)); ds.append(lon([p - d * .004, p + h * L * .35, p + h * L * .7 + c * .012, p + h * L + c * .030], .0190 * g.uniform(.75, 1.15), np.cross(h, c), 5, .55, .5, so=i, goc_=.25, thuon=.75))
    _chan_toc(n, vl, .098, -.04); return dat_lon(n, ds, vl)
def rau_de(n, vl, dai=.10, r=.0125, ria=True, so=9):
    """Chòm râu cằm nhọn và ria."""
    M = n.moc; m, C = M['mieng'], M['cam']; S = So(n); ds = []; g = RS(4)
    for i in range(so): x = .024 * (-1 + 2 * i / (so - 1)); p, d = S.truoc(x, C[2] + .012 - .25 * abs(x), .001); k = dai * (1 - .45 * abs(x) / .024) * g.uniform(.92, 1.06); ds.append(lon([p, p + [0, -.012, -.014], v([x * .7, min(C[1], p[1]) - .022, C[2] - k * .55]), v([x * .30 + .004, C[1] - .020, C[2] - k])], r, (0, -1, 0), 5, .6, .5, so=i, goc_=.15, thuon=.7))
    if ria:
        for k in (1, -1):
            for i, (z, w, L) in enumerate(((.020, .0085, 1.), (.024, .0065, .85))):
                Q = [S.truoc(k * (.003 + .046 * L * t), m[2] + M['mui_mieng'] * .55 + z * .2 - .030 * t ** 2.2, .005)[0] for t in np.linspace(0, 1, 5)]; Q[-1] = Q[-1] + v([k * .010, -.006, .004]); ds.append(lon(Q, w, (0, -1, .15), 5, .6, .3, so=30 + i + 4 * k, goc_=.2, thuon=.65))
    return dat_lon(n, ds, vl)
def may_ram(n, vl, dai=.026, r=.0085):
    """Lông mày rậm từng chùm, mọc theo lông mày của mẫu."""
    P = v([n.arm.matrix_world @ q.co for q in n.O['may'].data.vertices]); ds = []; g = RS(6)
    for k in (1, -1):
        q = P[P[:, 0] * k > 0]; x = np.sort(q[:, 0] * k); 
        for t in np.linspace(.03, .95, 17): a = x[0] + (x[-1] - x[0]) * t; w = q[abs(q[:, 0] * k - a) < .006]; c = w.mean(0); ds.append(lon([c + [0, .003, -.003], c + [k * dai * .4, -.010, .006], c + [k * dai * (.75 + t * .4), -.012, .012 * (1 - t) + .003], c + [k * dai * (1. + t * .7), -.006, .010 - .016 * t]], r * g.uniform(.85, 1.1), (0, -1, 0), 4, .6, .4, so=int(t * 90) + 100 * (k > 0), goc_=.2, thuon=.7))
    n.O['may'].hide_render = True; return dat_lon(n, ds, vl)
def _bang(z=.064, r=.0105, ngoai=.010):
    def f(n, vl, *a_, **k_):
        T, S, e = n.tam_dau, So(n), n.moc['mat'][2]; a = np.radians(np.arange(72) * 5.); B = []
        for x in a: d = v([math.sin(x), -math.cos(x), 0]); c = T * [1, 1, 0] + [0, 0, e + z - .020 * (1 - math.cos(x)) / 2]; p, _ = S.ra(c + d * .1, 0, c); B.append(c + d * ((p - c) @ d + ngoai))
        B = v(B); B[:, :2] = np.stack([np.convolve(np.r_[B[-4:, i], B[:, i], B[:4, i]], np.ones(9) / 9, 'valid') for i in (0, 1)], 1); D_ = B - T; D_[:, 2] = 0; D_ /= np.linalg.norm(D_, axis=1)[:, None]; h = np.linspace(-1, 1, 7); G = lambda x: (B[:, None] + v([0, 0, r])[None, None] * h[None, :, None] + D_[:, None] * (x + .0025 * (1 - h ** 4))[None, :, None]).reshape(-1, 3); P = np.r_[G(.004), G(0)]; I = np.arange(72 * 7).reshape(72, 7); J = np.roll(I, -1, 0); F = np.stack([I[:, :-1], J[:, :-1], J[:, 1:], I[:, 1:]], -1).reshape(-1, 4); k = 72 * 7; F = np.r_[F, F[:, ::-1] + k]
        for c in (0, 6): x = np.stack([I[:, c], I[:, c] + k, J[:, c] + k, J[:, c]], -1); F = np.r_[F, x if c == 0 else x[:, ::-1]]
        e_ = moc_(); luoi_(e_, P, F, vl, 1, mep=np.ones(len(P))); gan_xuong(n, e_, 'head'); return B, a
    return f
def _da(n, gam, nhan, bao=1., vach=(), ma=()): [sua_mau(q, gam, nhan, bao, vach, ma) for q in n.chat('than', 'dau')]
def _long_may(n, vl): o = n.O['may']; o.data.materials.clear(); o.data.materials.append(vl)
CHAN = ('thigh', 'calf', 'foot', 'ball')
def sao_vot():
    NET = [(('cam', v([0, .02, .01])), (.085, .09, .050), (0, -.005, -.026), (.86, 1, 1)), (('mat', v([.062, .0, -.060])), (.035, .05, .040), (-.010, .006, 0), (1, 1, 1)), (('mat', v([.066, -.02, -.030])), (.024, .04, .018), (.004, -.006, .002), (1, 1, 1)),
           (('mui', v([0, .012, .008])), (.024, .035, .030), (0, -.008, -.010), (.82, 1.1, 1.15)), (('mat', v([0, -.070, -.016])), (.014, .022, .016), (0, -.012, 0), (1, 1, 1)), (('mieng', v([0, 0, 0])), (.05, .04, .02), (0, .002, -.008), (.90, 1, .75)), (('l', v([.004, -.045, .032])), (.045, .035, .018), (0, -.005, -.002), (1, 1, 1)), (('mat', v([.110, .06, -.02])), (.036, .06, .06), (-.012, .010, 0), (.80, .85, .9))]
    n = NguoiHS('hs_sao', hang=0.024, vai=.040, beo=dict(upperarm=1.40, lowerarm=1.42, neck=1.02, spine=(1.08, 1.08), pelvis=1.04, thigh=1.05, calf=1.12), tay=1.22, dau=1.05, chan=1.13, net=NET, bo=('toc',), an=CHAN); M = n.moc; S = So(n); r = M['r']
    seo = vet(S, [(r[0] - .024, r[2] - .034), (r[0] - .004, r[2] - .046), (r[0] + .012, r[2] - .062)], .0036, '#f0b49a', 1., 4); _da(n, .78, (1.42, 1.06, .84), 1.05, seo + nhan_mat(n, .32), [(M['mat'] + [k * .064, -.05, -.040], (.030, .05, .024), '#b85038', .28) for k in (1, -1)]); [sua_mau(q, .8, (1.1, .8, .5), 1.2) for q in n.chat('mat')]
    vt = vl_lon('#120d0c', '#3a2720'); may_ram(n, vt, .012, .0055); toc_mao(n, vt); co = n.H['neck_01'].z; n.H['neck_01'].z += .03; q = l1.sao_vot(n, _bang(.060)); n.H['neck_01'].z = co; return q
def lao_day():
    NET = [(('mat', v([.055, .02, -.085])), (.050, .07, .045), (.008, .004, 0), (1.05, 1, 1)), (('cam', v([0, 0, 0])), (.050, .05, .035), (0, -.010, 0), (1.12, 1, 1)), (('mui', v([0, .010, 0])), (.030, .035, .022), (0, -.002, 0), (1.22, 1, .95)), (('l', v([.004, -.045, .034])), (.045, .035, .020), (0, -.008, -.002), (1, 1, 1)), (('mat', v([.110, .06, -.02])), (.036, .06, .06), (-.016, .012, 0), (.72, .78, .8))]
    n = NguoiHS('hs_lao', hang=0.024, vai=.048, beo=dict(upperarm=1.46, lowerarm=1.42, neck=(1.28, 1.2), spine_01=(1.14, 1.10), spine_02=(1.26, 1.18), spine_03=(1.24, 1.24), pelvis=(1.12, 1.1), thigh=1.22, calf=1.20), tay=1.24, dau=1.10, net=NET, bo=('toc',)); M = n.moc; S = So(n)
    son_ = [a for k in (1, -1) for z in (-.040, -.052) for a in vet(S, [(k * .036, M['l'][2] + z), (k * .078, M['l'][2] + z + .008)], .0040, '#e8e0cc', .95, 3)]; _da(n, .98, (1.10, .94, .84), 1.08, son_ + nhan_mat(n, .35, '#3a1c12')); [sua_mau(q, .9, (1., .8, .6), 1.2) for q in n.chat('mat')]
    vt = vl_lon('#0d0a0a', '#2e211c', nham=.5); may_ram(n, vt, .012, .0058); toc_loc(n, vt); rau_de(n, vt, .060, .0115); return l1.lao_day(n, _bang(.052, .0105, .013))
def quang_lua():
    NET = [(('mui', v([0, .010, 0])), (.030, .040, .030), (0, -.022, -.008), (1.30, 1.15, 1.25)), (('cam', v([0, 0, 0])), (.045, .05, .035), (0, -.020, -.008), (.80, 1, 1)), (('mat', v([.064, .0, -.062])), (.032, .05, .034), (-.014, .008, 0), (1, 1, 1)), (('mat', v([.066, -.02, -.030])), (.024, .04, .018), (.004, -.007, .002), (1, 1, 1)), (('mat', v([.115, .06, -.01])), (.036, .06, .06), (.010, .0, .004), (1.15, 1.1, 1.18))]
    n = NguoiHS('hs_quang', hang=0.016, vai=-.012, beo=dict(upperarm=.92, lowerarm=1.0, neck=.86, spine=(.96, .96), thigh=.95, calf=.98), tay=1.25, dau=1.16, chan=.90, net=NET, bo=('toc',), an=CHAN); M = n.moc
    _da(n, .70, (1.34, 1.02, .90), 1.0, nhan_mat(n, .75, '#8a3f2c'), [(M['mui'], (.030, .05, .028), '#cc3f2a', .50)] + [(M['mat'] + [k * .062, -.05, -.042], (.032, .05, .026), '#cc4a34', .42) for k in (1, -1)] + [(M['mat'] + [.050, -.04, .058], (.030, .05, .018), '#3a2a24', .55), (M['mat'] + [-.070, -.04, -.070], (.022, .05, .022), '#3a2a24', .55)]); [sua_mau(q, .75, (.7, 1.1, 1.5), 1.2) for q in n.chat('mat')]
    vt = vl_lon('#d9d4ca', '#f4f0e6', nham=.5); toc_dung(n, vl_lon('#e6e1d6', '#4a3a32', nham=.55)); rau_de(n, vt, .125, .0120, so=8); may_ram(n, vt); return l1.quang_lua(n)
def toc_vuot(n, vl, tran=.076, dai=.20):
    """Tóc ướt vuốt hết ra sau, thả lọn xuống gáy và vai."""
    e, T = n.moc['mat'][2], n.tam_dau; S = So(n); ds = []; g = RS(9)
    for tang, (so, r) in enumerate(((17, .0165), (14, .0125))):
        for i in range(so):
            a = math.radians(-104 + 208 * i / (so - 1)); A = v([.088 * math.sin(a), T[1] - .088 * math.cos(a), e + tran - .050 * abs(math.sin(a)) ** 3 + .006 * math.cos(a * 6)]); B = v([.055 * math.sin(a * .9), T[1] + .105 - .02 * abs(math.sin(a)), e - .050]); G = (A + B) / 2 + [0, .01, .075 * math.cos(a * .5)]; Q = []; U = []
            for u in np.linspace(0, 1, 7): p = (1 - u) ** 2 * A + 2 * u * (1 - u) * G + u * u * B; q, d = S.ra(p, .001 + .008 * math.sin(u * 2.6) + .006 * tang); Q.append(q); U.append(d)
            k = dai * g.uniform(.75, 1.1); w = math.sin(a) * .02; Q += [Q[-1] + v([w, .010, -k * .4]), Q[-1] + v([w * 2 + g.normal() * .006, .004, -k])]; U += [U[-1], U[-1]]; ds.append(lon(Q, r * g.uniform(.85, 1.1), v(U), 5, .42, .35, 40, so=i + 20 * tang, thuon=.45, goc_=.02))
    for k in (1, -1): Q = [S.truoc(k * x, e + z, .005)[0] for x, z in ((.050, tran - .004), (.066, .040), (.078, .010), (.082, -.030))] + [v([k * .088, S.truoc(k * .078, e - .02)[0][1] - .004, e - .085])]; ds.append(lon(Q, .0062, (k * .5, -1, 0), 3, .6, .4, so=60 + k, thuon=.6)) if k == 1 else None
    _chan_toc(n, vl, tran, -.065); return dat_lon(n, ds, vl)
def rau_quai_ngan(n, vl, dai=.045):
    """Râu quai nón ngắn dày."""
    M = n.moc; m, C, e = M['mieng'], M['cam'], M['mat']; S = So(n); g = RS(11); ds = []; ta = m * [0, 1, 1] + [0, .055, 0]
    for tang, (z0, so) in enumerate(((-.042, 17), (-.024, 17), (-.004, 12))):
        for i in range(so):
            u = -1 + 2 * (i + .5 * (tang % 2)) / (so - (tang % 2 == 0)); a = math.radians(98 * u if tang < 2 else np.sign(u + 1e-6) * (52 + 46 * abs(u))); c = ta + [0, 0, z0 + .045 * abs(math.sin(a)) ** 3]; p, d = S.ra(c + v([math.sin(a), -math.cos(a), 0]) * .1, .001, c); d2 = v([math.sin(a), -math.cos(a), 0]); k = dai * (1.15 - .45 * abs(math.sin(a))) * g.uniform(.9, 1.1); ds.append(lon([p - d2 * .003, p + d2 * .010 + [0, 0, -k * .3], p + d2 * .010 + [-p[0] * .12, 0, -k * .7], p + d2 * .004 + [-p[0] * .22, 0, -k]], .0125 * g.uniform(.85, 1.1), d2, 5, .55, .5, so=i + 20 * tang, thuon=.65))
    def vung(P, N): x = abs(P[:, 0]); bien = m[2] - .034 + .080 * mem((x - .032) / .05); return mem((bien - P[:, 2]) / .012 + .5) * (P[:, 2] > C[2] - .050) * mem((e[1] + .078 - P[:, 1]) / .012)
    mu_toc(n, vung, vl, .003); return dat_lon(n, ds, vl)
def ria_ghi(n, vl, k_=1., r=.0125, bung=.022, dai=.066):
    """Bộ ria rậm hai bên, đuôi vểnh."""
    M = n.moc; m = M['mieng']; S = So(n); ds = []; z0 = m[2] + .010 + M['mui_mieng'] * .35
    for k in (1, -1):
        for i in range(5):
            q = i / 4; Q = [S.truoc(k * (.001 + dai * t), z0 + .008 - .010 * q - .034 * math.sin(t * 2.2) * k_ + .040 * max(0, t - .60) * k_, .004 + bung * math.sin(3.1 * min(t * 1.1 + .1, 1)) * (.7 + .3 * math.sin(q * 3.1)))[0] for t in np.linspace(0, 1, 7)]; ds.append(lon(Q, r * (1 - .25 * abs(q - .5)), (0, -1, .2), 5, .7, .4, so=i + 6 * (k > 0), goc_=.12, thuon=.6))
    return dat_lon(n, ds, vl)
def bim_rau(n, vl):
    """Hai bím râu xâu hạt xương."""
    C = n.moc['cam']; ds = []; q = moc_()
    for x in (-.028, .028):
        c = lambda t: v([x * (1 + .5 * t), C[1] - .020 + .006 * t, C[2] - .010 - .125 * t]); w = lambda t: .0125 * (1 - .3 * t)
        for i in range(12): t0 = i / 12 * .92; k = 1 if i % 2 else -1; P0, P1 = c(t0), c(t0 + .16); X, N = v([1., 0, 0]), v([0, -1., 0]); ds.append(lon([P0 + X * k * w(t0) - N * .003, P0 * .65 + P1 * .35 + X * k * w(t0) * .8 + N * w(t0) * .6, P0 * .3 + P1 * .7 + N * w(t0) * .75, P1 - X * k * w(t0) * .5], w(t0) * .85, N, 4, .65, .3, so=i + 20 * (x > 0), goc_=.05, thuon=.45))
        xoay_tron(q, v([-.012, -.010, 0, .010, .012]) + c(.93)[2], [.008, .0130, .0150, .0130, .008], vl_xuong('#f3e4c0'), 20).data.transform(Matrix.Translation((c(.93)[0], c(.93)[1], 0))); [ds.append(lon([c(.96) + [.004 * math.cos(a), .004 * math.sin(a), 0], c(1.) + [.010 * math.cos(a), .010 * math.sin(a), -.010], c(1.) + [.004 * math.cos(a), .004 * math.sin(a), -.034]], .0068, (0, -1, 0), 3, .7, .3, so=50 + int(a * 3), goc_=.2)) for a in (0, 2.1, 4.2)]
    gan_xuong(n, q, 'head'); return dat_lon(n, ds, vl)
BUN = '#4a3a26'
def loi_bun():
    NET = [(('mat', v([.058, .02, -.080])), (.045, .07, .040), (-.006, 0, 0), (1, 1, 1)), (('cam', v([0, .01, .005])), (.060, .06, .040), (0, -.008, -.014), (.92, 1, 1)), (('mat', v([.064, -.02, -.032])), (.024, .04, .018), (.007, -.009, .003), (1, 1, 1)), (('mat', v([.056, .0, -.062])), (.024, .04, .022), (-.007, .008, 0), (1, 1, 1)),
           (('mui', v([0, .012, .006])), (.022, .035, .028), (0, -.010, -.006), (.80, 1.1, 1.1)), (('mat', v([0, -.055, -.012])), (.013, .024, .020), (0, -.012, 0), (.85, 1, 1)), (('l', v([.0, -.03, .0])), (.030, .03, .016), (0, .0, 0), (1.04, 1, .86)), (('mat', v([.110, .06, -.02])), (.036, .06, .06), (-.016, .014, 0), (.70, .74, .76))]
    n = NguoiHS('hs_loi', vai=.024, beo=dict(upperarm=1.22, lowerarm=1.24, thigh=1.08, calf=1.12, spine_01=.98), tay=1.14, dau=.98, chan=1.10, net=NET, an=('thigh',)); M = n.moc; S = So(n); g = RS(3)
    vet_ = [(S.truoc(x, M['mat'][2] + z, 0)[0], (r,) * 3, BUN, .9) for x, z, r in ((.062, -.044, .010), (.052, -.052, .007), (.070, -.054, .006), (-.040, .056, .008), (-.050, .050, .005), (.020, -.100, .006))]
    _da(n, 1.0, (1.02, .84, .72), 1.08, nhan_mat(n, .42, '#4a2114'), [(M['mat'] + [k * .058, -.05, -.040], (.030, .05, .022), '#9a4030', .30) for k in (1, -1)] + vet_ + [((k * .14, -.05, 0.), (.22, .3, .62), BUN, .97) for k in (1, -1)] + [((k * .58, 0., n.H['hand_l'].z - .03), (.17, .2, .2), BUN, .95) for k in (1, -1)]); [sua_mau(q, .7, (2.0, 1.3, .35), 1.5) for q in n.chat('mat')]
    vt = vl_lon('#0e0b0a', '#33251d', nham=.28); may_ram(n, vt, .009, .0030); toc_vuot(n, vt); co = n.H['neck_01'].z; n.H['neck_01'].z += .012; q = l2.loi_bun(n, 1); n.H['neck_01'].z = co; return q
def bay_ho():
    NET = [(('mat', v([.066, .0, -.066])), (.040, .06, .036), (.012, -.010, 0), (1.05, 1, 1)), (('cam', v([0, 0, 0])), (.06, .05, .035), (0, -.002, .008), (1.18, 1, .9)), (('mui', v([0, .008, .002])), (.032, .040, .028), (0, -.014, .002), (1.42, 1.15, 1.22)), (('mat', v([.115, .06, -.01])), (.036, .06, .06), (.004, .0, .0), (1.0, 1., 1.02)), (('cam', v([0, .06, -.02])), (.07, .06, .03), (0, -.012, -.010), (1.1, 1, 1))]
    n = NguoiHS('hs_bay', hang=0.04, vai=.022, beo=dict(upperarm=1.36, lowerarm=1.45, neck=(1.45, 1.4), spine_01=(1.40, 1.42), spine_02=(1.44, 1.40), spine_03=(1.30, 1.30), pelvis=(1.34, 1.32), thigh=1.32, calf=1.34), tay=1.34, dau=1.26, chan=.76, net=NET, bo=('toc',), an=CHAN); M = n.moc
    S = So(n); l = M['l']; _da(n, .72, (1.36, 1.0, .82), 1.05, nhan_mat(n, .7) + vet(S, [(l[0] - .012, l[2] + .062), (l[0] - .002, l[2] + .030), (l[0] + .004, l[2] - .010), (l[0] + .014, l[2] - .048)], .0042, '#e8a890', 1., 4), [(M['mui'], (.034, .05, .030), '#c23c28', .5)] + [(M['mat'] + [k * .066, -.05, -.044], (.036, .05, .028), '#c24630', .45) for k in (1, -1)] + [((k * .60, 0., n.H['hand_l'].z - .02), (.16, .2, .2), BUN, .8) for k in (1, -1)]); [sua_mau(q, .8, (1.4, 1., .6), 1.3) for q in n.chat('mat')]
    vt = vl_lon('#4a2c1a', '#a8703f'); g = RS(12); ds = []; T = n.tam_dau; e = M['mat'][2]
    for i, (p, d) in enumerate(_rai_so(n, 84, .2, -.06)):  # hói đỉnh, còn vành tóc xù
        if p[2] < e + .078: h = d * [1.1, .8, .5] + [0, .3, -.15] + g.normal(size=3) * .2; h /= np.linalg.norm(h); ds.append(lon([p - d * .004, p + h * .010, p + h * .020, p + h * .027 + [0, 0, -.012]], .0125 * g.uniform(.8, 1.1), d, 5, .6, .6, so=i, goc_=.3, thuon=.6))
    dat_lon(n, ds, vt); mu_toc(n, lambda P, N: mem((e + .072 - P[:, 2]) / .012 + .5) * mem((P[:, 2] - e - np.interp((P[:, 1] - T[1]) / .10, [-.55, -.45, .0, .4, 1.2], [.2, .040, .020, -.05, -.06])) / .010 + .5) * ~((abs(P[:, 0]) > .105) & (P[:, 2] < e + .030)), vt, .003)
    ria_ghi(n, vt, .9, .0125, .008, .066); rau_quai_ngan(n, vt, .030); _long_may(n, vt); may_ram(n, vt, .016, .0085); co = n.H['neck_01'].z; n.H['neck_01'].z += .0; q = l2.bay_ho(n, 1); n.H['neck_01'].z = co; return q
def keo_luy():
    NET = [(('mat', v([.056, .02, -.088])), (.055, .07, .045), (.018, .002, -.004), (1.14, 1, 1.05)), (('cam', v([0, 0, 0])), (.065, .06, .04), (0, -.014, -.012), (1.30, 1, 1.1)), (('mui', v([0, .010, .002])), (.032, .035, .026), (0, -.004, -.002), (1.32, 1.05, 1.05)), (('l', v([.0, -.045, .032])), (.050, .035, .020), (0, -.013, -.003), (1, 1, 1)), (('mat', v([.110, .06, -.02])), (.036, .06, .06), (-.022, .016, 0), (.60, .68, .70)), (('l', v([0, -.03, 0])), (.030, .03, .018), (-.002, 0, 0), (.92, 1, .92))]
    n = NguoiHS('hs_keo', hang=0.058, vai=.105, beo=dict(upperarm=1.86, lowerarm=1.78, neck=(1.75, 1.6), spine_01=(1.62, 1.55), spine_02=(1.66, 1.55), spine_03=(1.50, 1.52), pelvis=(1.46, 1.36), thigh=1.50, calf=1.46, foot=1.2), tay=1.50, dau=1.12, chan=1.10, net=NET, bo=('toc',), an=CHAN); M = n.moc; S = So(n); e = M['mat'][2]
    seo = vet(S, [(-.052, e + .058), (-.036, e + .072), (-.012, e + .080)], .0044, '#eab094', 1., 4); _da(n, .84, (1.26, .96, .78), 1.05, seo + nhan_mat(n, .5), [(M['mat'] + [k * .062, -.05, -.040], (.036, .05, .026), '#b04630', .42) for k in (1, -1)] + [(M['mui'], (.030, .05, .024), '#b04630', .35)]); [sua_mau(q, .8, (.8, 1.1, .7), 1.2) for q in n.chat('mat')]
    vt = vl_lon('#0f0b0a', '#3a281e'); _long_may(n, vt); may_ram(n, vt, .018, .0080); rau_quai_ngan(n, vt); ria_ghi(n, vt, .8, .0095, .008, .052); bim_rau(n, vt); co = n.H['neck_01'].z; n.H['neck_01'].z += .05; q = l2.keo_luy(n, 1); n.H['neck_01'].z = co; return q
LOAI_HS.update(loi_bun=loi_bun, bay_ho=bay_ho, keo_luy=keo_luy)
LOAI_HS.update(sao_vot=sao_vot, lao_day=lao_day, quang_lua=quang_lua)
if __name__ == '__main__':
    t0 = time.time(); PHE_MAU = os.environ.get('PHE', '#1f6fd0'); PHE[0] = PHE_MAU; s, w, bg = canh(); t = os.environ['LINH']; n, k = LOAI_HS[t](); dn.trang_bi(n, t); t in dn.BUN_MAT and dn.bun_mat(n, dn.BUN_MAT[t]); dn.da_that(n); dn.do_tran(); han(n); ao_ne_chan(n); dn.te_vat(); print('dung', time.time() - t0); s.render.resolution_percentage = int(os.environ.get('TO', '100')); dn.sang_gat(s); dn.nen_tran(w, bg); chup(s, 'hs_' + t, os.environ.get('ANH', 'truoc'), **k); print('xong', time.time() - t0)
