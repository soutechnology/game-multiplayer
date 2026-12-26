"""Thử ba phong cách cho Vách Da. KIEU=anh_hung|nguoi_that|truyen."""
import linh_hs as L; from nguoi_hs import *; import vach_da as vd_, thu2, dac_nhiem as dn, time
K_ = os.environ['KIEU']; t0 = time.time(); L.PHE_MAU = PHE[0] = '#1f6fd0' if K_ != 'nguoi_that' else '#234f86'; vd_.PHE[0] = PHE[0]
from scipy.ndimage import gaussian_filter
s, w, bg = canh()
if K_ != 'nguoi_that':
    for m_ in (L, L.l1, L.l2, vd_): m_.vl_vai = dn._vai; m_.vl_da = dn._da
W1 = lambda n, k, *ten: np.tile(sum(np.eye(len(n.ten_x))[list(n.ten_x).index(t)] * a for t, a in ten), (k, 1)).astype('f4')
def mu(n, vl, vlv, vlx, sung=1., che=True):
    """Mũ trụ chỏm sừng: vòm da dày nẹp xương, sống giữa có gai, hai sừng lớn, che mũi, che má."""
    b = mat_nguoi(n); M = n.moc; e = M['mat']; T = v(n.tam_dau); na, nt = 96, 30; A = np.arange(na) / na * 2 * np.pi; k = M['dinh'][2] - e[2]; ph = np.minimum(1, abs(((A + np.pi) % (2 * np.pi)) - np.pi) / np.pi); rim = e[2] + np.interp(ph, [0, .16, .34, .50, .62, .80, 1], [.036, .040, .044, .052, .02, -.03, -.045]) * k / .125; R = np.zeros((na, nt)); c0 = T.copy(); c0[2] = e[2] + .02
    zs = np.linspace(0, 1, nt); D_ = np.zeros((na, nt, 3))
    for i in range(na):
        lo = math.atan2(rim[i] - c0[2], .10)
        for j in range(nt):
            f = math.pi / 2 - (math.pi / 2 - lo) * zs[j]; d = v([math.sin(A[i]) * math.cos(f), -math.cos(A[i]) * math.cos(f), math.sin(f)]); D_[i, j] = d; h_ = b.ray_cast(Vector(c0 + d * .45), Vector(-d)); r = .45 - h_[3] if h_[0] else .1; R[i, j] = min(r, .158 * k / .125 if abs(d[0]) < .8 else .112 * k / .125)
    R[:, 0] = R[:, 0].mean(); R = gaussian_filter(np.maximum(R, gaussian_filter(R, (4, 2), mode=('wrap', 'nearest'))), (3, 1.6), mode=('wrap', 'nearest')); q = moc_('mu'); G = lambda x: (c0 + D_ * (R + x)[..., None]); go_ = .004 * np.cos(A * 8)[:, None] * zs[None] ; P = np.r_[G(.020 + go_).reshape(-1, 3), G(.008).reshape(-1, 3)]; I = np.arange(na * nt).reshape(na, nt); J = np.roll(I, -1, 0); F = np.stack([I[:, :-1], I[:, 1:], J[:, 1:], J[:, :-1]], -1).reshape(-1, 4); F = np.r_[F, F[:, ::-1] + na * nt, np.stack([I[:, -1], I[:, -1] + na * nt, J[:, -1] + na * nt, J[:, -1]], -1)]; luoi_(q, P, F, vl, 1, le=np.zeros(len(P)), mep=np.ones(len(P)))
    O = G(.024); vong = O[:, -1]; ong_(q, np.r_[vong, vong[:2]], .0125 * k / .125, vlv, 12); ong_(q, np.r_[O[:, -4], O[:2, -4]], .006, vlx, 8)
    sg = np.r_[O[0, ::-1][:-1], O[na // 2, :]]; ong_(q, sg, .013 * np.interp(np.linspace(0, 1, len(sg)), [0, .1, .9, 1], [.8, 1, 1, .7]), vlx, 12)
    for a in (na // 4, 3 * na // 4, na // 8, 7 * na // 8): ong_(q, O[a, 3:], .007, vlv, 8)
    for a in range(0, na, 8): p = O[a, -1]; d = D_[a, -1]; ong_(q, [p + d * .006, p + d * .014, p + d * .019], [.0065, .006, .001], vlx, 8)
    for g_ in (1, -1):  # sừng cong ra rồi vút lên
        a = na // 4 if g_ > 0 else 3 * na // 4; p = O[a, int(nt * .60)]; Lx = v([[0, 0, 0], [.055, -.005, .004], [.115, -.020, .035], [.150, -.045, .095], [.150, -.075, .160], [.128, -.100, .215]]) * [g_ * sung, sung, sung]; Q = cong(p + Lx - [g_ * .02, 0, 0], 40); t = np.linspace(0, 1, 40); ong_(q, Q, .034 * sung * (1 - t ** 1.3) ** .8 * (1 + .05 * np.sin(t * 60)) + .001, vlx, 18, 1); [ong_(q, cong(np.r_[[p - [g_ * .01, 0, 0]], [p + [g_ * .022, 0, 0]]], 5) if 0 else [p + v([g_ * (.004 + z * .012), 0, 0]) + v([0, math.cos(x), math.sin(x)]) * .037 * sung for x in np.linspace(0, 6.4, 26)], .0065, vlv, 8) for z in (0, 1, 2)]
    if che:  # che mũi
        p0 = O[0, -1]; mu_ = M['mui']; Q = cong([p0 + [0, -.004, .012], [0, (p0[1] + mu_[1]) / 2 - .010, (p0[2] + mu_[2]) / 2 + .01], [0, mu_[1] - .012, mu_[2] + .006]], 12); t = np.linspace(0, 1, 12); X = v([1., 0, 0]); w_ = .013 + .006 * t; pr = [(-1, .002), (-.7, -.006), (0, -.011), (.7, -.006), (1, .002)]; P = np.stack([Q + X * a * w_[:, None] + [0, b_, 0] for a, b_ in pr], 1).reshape(-1, 3); I = np.arange(60).reshape(12, 5); F = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4); o = luoi_(q, P, F, vlx, 1, le=np.zeros(60)); z = o.modifiers.new('d', 'SOLIDIFY'); z.thickness = .006
    for g_ in (1, -1):  # che má: tấm cong ôm má
        S = So(n); P = []; U = np.linspace(0, 1, 9); 
        for t in np.linspace(0, 1, 10):
            for u in U: a = math.radians(np.interp(u, [0, 1], [np.interp(t, [0, .4, 1], [50, 47, 62]), np.interp(t, [0, .4, 1], [98, 90, 78])])) * g_; z = e[2] + (.040 - .150 * t) * k / .125; c = v([0, T[1], z]); d = v([math.sin(a), -math.cos(a), 0]); h_ = b.ray_cast(Vector(c + d * .3), Vector(-d)); r = min(.3 - h_[3] if h_[0] else .08, .105 * k / .125); P.append(c + d * (r + .020))
        P = v(P).reshape(10, 9, 3); P = gaussian_filter(P, (1.4, 1.4, 0), mode='nearest'); I = np.arange(90).reshape(10, 9); F = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4); F = F if g_ > 0 else F[:, ::-1]; o = luoi_(q, P.reshape(-1, 3), F, vl, 1, le=np.zeros(90), mep=np.ones(90)); z = o.modifiers.new('d', 'SOLIDIFY'); z.thickness = .010; z.offset = 1; vm = np.r_[P[0], P[1:, -1], P[-1, ::-1][1:], P[::-1, 0][1:]]; ong_(q, vm + 0, .0055, vlx, 8)
    gan_xuong(n, q, 'head')
def giap_vai(m, vl, vlx, co=1., so=3):
    """Giáp vai ba lớp vòm chồng nhau, gai xương ở lớp trên."""
    n = m.n
    for b, k in (('l', 1), ('r', -1)):
        A = v(n.H['upperarm_' + b]); d = v(n.H['lowerarm_' + b]) - A; d /= np.linalg.norm(d); o_ = v([k * .80, -.05, .62]); o_ /= np.linalg.norm(o_); W = lambda N: W1(n, N, ('clavicle_' + b, .45), ('upperarm_' + b, .55))
        for i in range(so)[::-1]:
            c = A + d * (.050 * i + .005) * co + o_ * .010; r = v([.135, .128, .112]) * co * (1 - .07 * i); X = np.cross(o_, [0, 1., 0]); X /= np.linalg.norm(X); Y = np.cross(o_, X); na, nt = 40, 16; a = np.linspace(0, 2 * np.pi, na, endpoint=False); f = np.linspace(0, math.radians(88), nt); Af, Ff = np.meshgrid(a, f, indexing='ij'); g = 1 + .05 * (Ff / f[-1]) ** 6; P = c + (np.sin(Ff) * np.cos(Af) * r[0] * g)[..., None] * X + (np.sin(Ff) * np.sin(Af) * r[1] * g)[..., None] * Y + (np.cos(Ff) * r[2])[..., None] * o_; vm = P[:, -1].copy(); P = np.r_[P.reshape(-1, 3), (c + (P - c) * .91).reshape(-1, 3)]; I = np.arange(na * nt).reshape(na, nt); J = np.roll(I, -1, 0); F = np.stack([I[:, :-1], J[:, :-1], J[:, 1:], I[:, 1:]], -1).reshape(-1, 4); F = np.r_[F, F[:, ::-1] + na * nt, np.stack([I[:, -1], J[:, -1], J[:, -1] + na * nt, I[:, -1] + na * nt], -1)]
            if np.linalg.det(np.stack([X, Y, o_])) < 0: F = F[:, ::-1]
            q = m.vat('giapvai', P, F, vl, W(len(P)), min_=1); [q.data.attributes.new(z, 'FLOAT', 'POINT').data.foreach_set('value', np.full(len(P), y, 'f4')) for z, y in (('mep', 1.), ('le', 0.))]; L_ = np.r_[vm, vm[:1]]; Q = ongW(m, L_, .0085 * co, vlx, W)
            if i == 0:
                for u, z in ((0, .0), (-.55, .02), (.55, .02)): dd = o_ + Y * u; dd /= np.linalg.norm(dd); p = c + dd * r[2] * .97; ongW(m, [p, p + dd * .035 * co, p + dd * .075 * co + [0, 0, .012], p + dd * .10 * co + [0, 0, .030]], v([.021, .016, .009, .001]) * co, vlx, W, 12)
def ongW(m, L, r, vl, W, M=10):
    q = moc_(); o = ong_(q, L, r, vl, M); o.parent = None; m.n.gan(o, W(len(o.data.vertices)), True); return o
def guong_dang(n, kh, ch, manh=1.):
    """Xông lên: khiên che trước, chùy vung cao, gối chùng."""
    ng = n.H['upperarm_l'].z; dang(n, {'pelvis': (6, 0, -20), 'spine_01': (7, 0, -6), 'spine_02': (6, 0, -8), 'spine_03': (3, 0, -4), 'neck_01': (-6, 0, 14), 'head': (-5, 0, 18)}, dict(l=((.26, -.40, 0), (.30, -1, 0)), r=((-.24, .40, .03), (-.45, -1, 0))), dict(l=((.56, -.40, ng - .27), (.9, .5, -.5)), r=((-.50, .02, ng + .36), (-1, .3, -.2))), (.9, .95), dict(l=(-.55, -.80, .10), r=(.10, -.35, 1)), dict(l=(-.4, .8, 0), r=(.45, -.9, 0)), dat=(0, -.02, -.150 if K_ != 'nguoi_that' else -.215), ban_chan=dict(l=(.25, -1, -.42), r=(-.55, -1, -.95)))
    h_ = n.Hd['hand_l']; f = Vector((.55, -1, .02)).normalized(); kh.parent = n.arm; kh.location = h_ + f * .19 + Vector((.05, 0, -.14)); kh.rotation_euler = (math.radians(-4), math.radians(9), math.radians(29)); cam_do(n, ch, 'r', Vector((-.42, .16, .90)))
def vl_phe_da(): return vl_vai('#fff', phe=True)
# ---------- Dựng ----------
if K_ == 'nguoi_that':
    P_ = dict(thu2.VACH); P_['net'] = {**P_['net'], 'torso/torso-vshape-incr': 1.4, 'torso/torso-scale-horiz-incr': 1.3}; P_.update(co=1., cao=.80, beo=.60, gia=.35, mat={'browDown': 1.5, 'noseSneer': 1.3, 'jawOpen': .55, 'mouthUpperUp': 1., 'mouthLowerDown': .9, 'eyeSquint': .5}) ; n = Nguoi('v', dau=1.0, tay=1.10, **P_); n.nhich = dict(l=-.006, r=.006); thu2.lam(n)
else:
    d_ = dict(anh_hung=dict(vai=.115, dau=1.20, chan=1.02, tay=1.42, up=1.75, la=1.72, sp=(1.62, 1.50), hg=(1.34, 1.24), th=1.36, cf=1.34), truyen=dict(vai=.170, dau=1.02, chan=.96, tay=1.62, up=2.05, la=2.05, sp=(1.92, 1.72), hg=(1.40, 1.28), th=1.46, cf=1.40))[K_]
    NET = [(('mat', v([.055, .02, -.085])), (.050, .07, .045), (.016, .004, -.006), (1.10, 1, 1)), (('cam', v([0, 0, 0])), (.055, .05, .035), (0, -.010, -.010), (1.22, 1, 1)), (('mui', v([0, .012, .004])), (.030, .035, .028), (0, -.006, -.004), (1.28, 1.10, 1.12)), (('l', v([.004, -.045, .034])), (.045, .035, .020), (0, -.010, -.005), (1, 1, 1)), (('mat', v([.110, .06, -.02])), (.036, .06, .06), (-.030, .016, 0), (.45, .55, .55))]
    n = NguoiHS('hs_vachgao', hang=.045, vai=d_['vai'], beo=dict(upperarm=d_['up'], lowerarm=d_['la'], neck=(1.5, 1.4), spine_01=d_['hg'], spine_02=d_['sp'], spine_03=d_['sp'], pelvis=d_['hg'], thigh=d_['th'], calf=d_['cf'], foot=1.2), tay=d_['tay'], dau=d_['dau'], chan=d_['chan'], net=NET, bo=('toc',), an=('thigh', 'calf', 'foot', 'ball', 'pelvis', 'spine_01', 'spine_02'))
    for q in n.chat('than', 'dau'): sua_mau(q, .62, (1.34, .98, .80), 1.12, nhan_mat_ if (nhan_mat_ := L.nhan_mat(n, .8)) else [])
    [sua_mau(q, .8, (1.5, 1.0, .55), 1.5) for q in n.chat('mat')]; vt = vl_lon('#4a2412', '#b8662c'); L.may_ram(n, vt, .016, .0085); L.rau_dai(n, vt, dai=.135, bac=False)
z0 = n.H['neck_01'].z; n.H['neck_01'].z += .045 if K_ != 'nguoi_that' else 0; m = vd_.dung(n, PHE[0]); n.H['neck_01'].z = z0; print('do', time.time() - t0)
dam = K_ == 'nguoi_that'; vg = vl_da('#7a3216' if not dam else '#4a2a1a', .42, chi=False); vx = vl_xuong('#f6e2b4' if not dam else '#c9b48e'); vv = vl_da('#4a2413' if not dam else '#2e1c13'); vm = vl_da('#5c3420' if not dam else '#54301d', .4)
giap_vai(m, vg, vx, 1.12 if K_ == 'anh_hung' else 1.40 if K_ == 'truyen' else .95); mu(n, vm, vv, vx, 1.15 if K_ == 'anh_hung' else 1.5 if K_ == 'truyen' else .85, che=True)
kh = vd_.khien(vd_.vl_khien('#b07a48', PHE[0])); kh.scale = (.94,) * 3 if not dam else (.86,) * 3; ch = vd_.chuy(); ch.scale = (1.25,) * 3 if K_ == 'anh_hung' else (1.6,) * 3 if K_ == 'truyen' else (1.0,) * 3; guong_dang(n, kh, ch)
if K_ != 'nguoi_that': han(n)
else: dn.do_tran()
ao_ne_chan(n); dn.te_vat() if dam else None; ngam(n, 0, .02); print('dang', time.time() - t0)
# ---------- Nền, sáng ----------
def troi(duoi, giua, tren, may=(1, 1, 1), sang_=1.):
    t = w.node_tree; L_ = t.links; nn = lambda k: t.nodes.new('ShaderNode' + k); tc = nn('TexCoord'); x = nn('SeparateXYZ'); L_.new(tc.outputs['Generated'], x.inputs[0]); ra = nn('ValToRGB'); L_.new(x.outputs[2], ra.inputs[0]); e = ra.color_ramp.elements; e[0].position = 0.; e[0].color = (*duoi, 1); e[1].position = .42; e[1].color = (*tren, 1); y = e.new(.14); y.color = (*giua, 1); mp = nn('Mapping'); mp.inputs['Scale'].default_value = (1.5, 1.5, 5.); L_.new(tc.outputs['Generated'], mp.inputs[0]); no = nn('TexNoise'); no.inputs['Scale'].default_value = 2.; no.inputs['Detail'].default_value = 7; L_.new(mp.outputs[0], no.inputs['Vector']); mr = nn('MapRange'); L_.new(no.outputs[0], mr.inputs[0]); mr.inputs[1].default_value = .45; mr.inputs[2].default_value = .68; mr.inputs[4].default_value = .75; mx = nn('MixRGB'); L_.new(mr.outputs[0], mx.inputs[0]); L_.new(ra.outputs[0], mx.inputs[1]); mx.inputs[2].default_value = (*may, 1); b2 = nn('Background'); b2.inputs[1].default_value = sang_; L_.new(mx.outputs[0], b2.inputs[0]); lp = nn('LightPath'); ms = nn('MixShader'); L_.new(lp.outputs[0], ms.inputs[0]); L_.new(bg.outputs[0], ms.inputs[1]); L_.new(b2.outputs[0], ms.inputs[2]); L_.new(ms.outputs[0], t.nodes['World Output'].inputs[0])
if K_ == 'anh_hung':
    s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'Medium High Contrast' if 0 else 'None'; bg.inputs[0].default_value = (.62, .60, .95, 1); bg.inputs[1].default_value = .55; den((-1.3, -1.1, 1.2), 4.4, (1, .86, .62), .08); den((-1.0, 1.6, .8), 9., (1, .66, .26), .06); den((1.6, 1.0, .5), 7., (.42, .50, 1), .08); den((1.2, -1.4, .2), .7, (.75, .72, 1), 1.); troi((1., .56, .20), (.62, .20, .16), (.055, .06, .24), (.95, .55, .28))
elif K_ == 'nguoi_that':
    dn.sang_gat(s); s.view_settings.exposure = .45; bg.inputs[0].default_value = (.40, .46, .55, 1); bg.inputs[1].default_value = .55; troi((.42, .33, .24), (.20, .19, .20), (.05, .065, .09), (.33, .31, .30))
else: s.view_settings.view_transform = 'Standard'; bg.inputs[0].default_value = (.5, .5, .5, 1); bg.inputs[1].default_value = .35; den((-1.0, -1.5, .95), 4., (1, 1, 1), .02); den((1.5, 1.2, .7), 3.5, (1, 1, 1), .02)
if K_ != 'truyen':
    bpy.ops.mesh.primitive_plane_add(size=80); g = bpy.context.object; N = Nut('dat', Roughness=.95); p = N.nut('TexCoord', 3); a, b = N.on(p, 1.3, 8), N.on(p, 26, 8); C1, C2, C3 = ('#8a6a3a', '#6f7a34', '#b0693a') if K_ == 'anh_hung' else ('#54412c', '#4a4128', '#6b5a48'); c = N.tron(N.ti(a, .42, .60), v_(hx(C1)), v_(hx(C2))); c = N.tron(N.ti(b, .32, .66, .75, 0), c, N.tron(1., c, (.45, .38, .30), 'MULTIPLY')); c = N.tron(N.ti(N.nut('CameraData', 'View Distance'), 6., 24.), c, v_(hx(C3))); N.dat('Base Color', c).dat('Normal', N.go(b, .9, .05)); g.data.materials.append(N.m)
# ---------- Chụp ----------
cam = bpy.data.cameras.new('c'); cam.lens = 46; o = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(o); s.camera = o; s.render.resolution_percentage = int(os.environ.get('TO', '60')); vlay = s.view_layers[0]
for q, h_ in DEN: q.rotation_euler = (-h_).to_track_quat('-Z', 'Y').to_euler()
TAM = Vector((.08, -.12, 1.08)); md = Vector(MAT[0][0])
for k, (tam, goc_, xa, cao, co, ong_kinh) in dict(than=(TAM, 8, 3.9, -9, (900, 1200), 46), mat=(md + Vector((0, 0, .02)), 10, 1.25, -3, (900, 900), 62)).items():
    a, e = math.radians(goc_), math.radians(cao); cam.lens = ong_kinh; o.location = tam + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * xa; o.location.z = max(o.location.z, .12); o.rotation_euler = (tam - o.location).to_track_quat('-Z', 'Y').to_euler(); s.render.resolution_x, s.render.resolution_y = co; s.render.filepath = f'{RA}/bk_{K_}_{k}'
    if K_ == 'truyen':
        s.render.film_transparent = True; vlay.use_pass_diffuse_color = vlay.use_pass_glossy_color = vlay.use_pass_diffuse_direct = vlay.use_pass_glossy_direct = vlay.use_pass_z = vlay.use_pass_normal = vlay.use_pass_object_index = True
        for i, q in enumerate(bpy.data.objects): q.pass_index = 0 if q.name.startswith(('soi', 'khoi', 'long')) or any(z.material and z.material.name.startswith(('soi', 'toclon', 'long', 'toc')) for z in q.material_slots) else i % 250 + 2
        im = s.render.image_settings; hasattr(im, 'media_type') and setattr(im, 'media_type', 'MULTI_LAYER_IMAGE'); im.file_format = 'OPEN_EXR_MULTILAYER'; s.render.filepath += '.exr'
    else: s.render.filepath += '.png'
    bpy.ops.render.render(write_still=True)
print('xong', time.time() - t0)
