"""Chất "lính đặc nhiệm": vóc rắn, đầu nhỏ, mặt dữ, tóc râu thành sợi thật, da thật, ánh sáng gắt. Gọi bat() trước khi dựng lính."""
import nguoi_hs as h
from nguoi_hs import *
NU = ('hs_cung', 'hs_loi')
def vl_soi_lon(vl): return vl_soi(vl.get('mau', '#22160f'), vl.get('ngon', '#5a3d28'), .5)
def soi_tu_lon(ds, so=80, k=14, lech=.0011, seed=5):
    """Mỗi lọn nặn thành một túm sợi: sợi chạy theo đúng thân lọn, ngọn toe nhẹ, dài ngắn không đều."""
    g = RS(seed); ra = []
    for P, F, H, M in ds:
        m = int((H[:, 1] == 0).sum()); n = len(P) // m; R = P[:n * m].reshape(n, m, 3); c = R.mean(1); w = np.linalg.norm(R - c[:, None], axis=2).max(1); s = max(16, int(so * min(1.3, w.max() / .013))); j = g.integers(0, m, s) if hasattr(g, 'integers') else g.randint(0, m, s); f = np.sqrt(g.uniform(.12, 1.25, s)); dai = g.uniform(.72, 1., s)[:, None] * np.linspace(0, 1, k)[None]; x = dai * (n - 1); a = np.minimum(x.astype(int), n - 2); e = (x - a)[..., None]
        ho = np.maximum(w, w.max() * .30 * np.linspace(1, 1, n)) / np.maximum(w, 1e-6); D_ = (R - c[:, None]) * np.minimum(ho, 6)[:, None, None]; L = lambda q: c[q] + D_[q, j[:, None]] * f[:, None, None]; Q = L(a) * (1 - e) + L(a + 1) * e
        ph = g.uniform(0, 6.28, (s, 1, 3)); Q = Q + lech * np.sin(ph + dai[..., None] * g.uniform(3, 9, (s, 1, 1))) * dai[..., None] * g.uniform(.3, 1.6, (s, 1, 1)); ra.append((Q, np.interp(np.linspace(0, 1, 3), np.linspace(0, 1, n), M[::m][:n])[1] * np.ones(s)))
    return np.concatenate([a for a, _ in ra]), np.concatenate([b for _, b in ra])
_dat = h.dat_lon
def mu_toc_gon(n, vung, vl, day=.005):
    w = n.W[:, [list(n.ten_x).index('head')]].sum(1); w = w if len(w) == len(n.P) else np.ones(len(n.P)); return _mu(n, lambda P, N: vung(P, N) * (w > .45), vl, day)
_mu = h.mu_toc
def dat_lon_soi(n, ds, vl, x='head'):
    gon = []
    for P, F, H, M in ds: m = int((H[:, 1] == 0).sum()); k = len(P) // m; R = P[:k * m].reshape(k, m, 3); c = R.mean(1, keepdims=True); gon.append(((c + (R - c) * .70).reshape(-1, 3), F, H, M))
    lot = vl_lon(vl.get('mau', '#22160f'), vl.get('mau', '#22160f'), nham=.85); o = _dat(n, gon, lot, x); Q, b = soi_tu_lon(ds); q = soi_luoi('soi', Q, .00052, vl_soi_lon(vl), seed=3); k_ = Q.shape[1] * 3; q.data.attributes['soi_b'].data.foreach_set('value', np.repeat(b, k_).astype('f4')); n.gan_cung(q, x); return o
def rau_ria_chan(n, vung, so=2600, dai=.0045, mau='#1c1410'):
    """Chân râu lún phún."""
    P, F = n.P, [[a for a, _ in q] for q in goc()['F']['body']]; F = [q for q in F if P[q[0], 2] > n.day_cam - .08]; A, N = rai(P, F, vung, so, 4); g = RS(6); d = N * .6 + [0, -.1, -.8] + g.normal(size=N.shape) * .25; d /= np.linalg.norm(d, axis=1)[:, None]; L = (dai * g.uniform(.4, 1.1, len(A)))[:, None, None]; Q = A[:, None] - N[:, None] * .0005 + d[:, None] * L * np.linspace(0, 1, 4)[None, :, None]; return n.gan_cung(soi_luoi('soi', Q, .00036, vl_soi(mau, mau, .7)), 'head')
def da_that(n, bui=.35, tuoi=.6, sam=1.):
    """Da người dãi nắng: lỗ chân lông, sần, loang màu, bụi đất, rịn mồ hôi. Nối tiếp sau màu da có sẵn."""
    for q in n.chat("rang1", "rang2", "loi1", "loi2", "luoi"): sua_mau(q, 1.15, (.92, .74, .52), .8)
    for m in n.chat('than', 'dau'):
        t = m.node_tree
        for b in [q for q in t.nodes if q.type == 'BSDF_PRINCIPLED']:
            N = Nut.__new__(Nut); N.m = m; N.t = t; N.b = b; N.o = None; p = N.tt('nghi'); i = b.inputs['Base Color']; c = i.links[0].from_socket if i.links else tuple(i.default_value)[:3]
            c = N.tron(1., c, (sam,) * 3, 'MULTIPLY'); c = N.tron(N.ti(N.on(p, 14, 6), .32, .68, .0, .42), c, N.tron(1., c, (.60, .40, .33), 'MULTIPLY')); c = N.tron(N.ti(N.on(p, 130, 5), .54, .70, 0, .65 * tuoi), c, N.tron(1., c, (.45, .34, .28), 'MULTIPLY'))
            khe = N.nut('AmbientOcclusion', 'AO', {'Distance': .035}); c = N.tron(N.ti(khe, .25, .92, .75, 0), c, N.tron(1., c, (.34, .20, .16), 'MULTIPLY')); vet = N.ti(N.on(p, 26, 8, (1, 1, .55)), .55, .72, 0, bui); c = N.tron(vet, c, tuple(hx('#4a3a28') * .8))
            old = b.inputs['Normal'].links; s = old[0].from_socket if old else None; lo = N.nut('TexVoronoi', 0, {'Vector': p, 'Scale': 620.}); x = N.go(N.on(p, 55, 6, (.5, 1, 1.5)), .22 * tuoi, .004, s); x = N.go(N.on(p, 115, 7), .42, .0028, x); x = N.go(lo, .50, .0012, x); x = N.go(N.on(p, 300, 5), .25, .0012, x)
            N.dat('Base Color', c).dat('Normal', x).dat('Roughness', N.tinh('ADD', N.ti(N.on(p, 18, 5), .3, .7, .36, .58), N.tinh('MULTIPLY', vet, .5))).dat('Subsurface Weight', .06).dat('Specular IOR Level', .32).dat('Coat Weight', 0.).dat('Sheen Weight', 0.)
_init = NguoiHS.__init__
def _moi(s, tep, vai=0., beo=None, tay=1., dau=1., net=(), chan=1., **k):
    t = tep.split('/')[-1]; nu = t in NU; beo = dict(beo or {}); f = lambda x, a, b: (x[0] * a, x[1] * b) if isinstance(x, (tuple, list)) else (x * a, x * b); beo['neck'] = f(beo.get('neck', 1.), *((1.06, 1.06) if nu else (1.26, 1.22)))
    for x, a, b in (('spine_03', 1.05, 1.03) if nu else ('spine_03', 1.14, 1.10), ('upperarm', 1.08, 1.08) if nu else ('upperarm', 1.10, 1.12), ('foot', .92, .92)): beo[x] = f(beo.get(x, beo.get('spine', 1.) if x[0] == 's' else 1.), a, b)
    beo.pop('spine', None); them = [(('l', v([0, -.01, 0])), (.034, .04, .024), (0, 0, 0), (.80, 1, .78)), (('l', v([.0, -.045, .030])), (.055, .035, .018), (0, -.010, -.005), (1, 1, 1)), (('mat', v([.110, .06, -.02])), (.036, .06, .06), (-.008, .008, 0), (.82, .85, .84)), (('mat', v([.064, -.01, -.040])), (.028, .04, .018), (.003, -.006, .002), (1, 1, 1)), (('mat', v([.056, .0, -.068])), (.026, .04, .024), (-.006, .006, 0), (1, 1, 1))]
    if not nu: them += [(('mat', v([.058, .02, -.095])), (.040, .07, .032), (.007, -.002, -.002), (1.04, 1, 1)), (('cam', v([0, 0, 0])), (.045, .05, .030), (0, -.006, -.004), (1.10, 1, 1)), (('mat', v([0, -.075, .014])), (.020, .025, .020), (0, -.006, -.002), (1.05, 1, 1))]
    _init(s, tep, vai=vai + (.014 if nu else .034), beo=beo, tay=tay * .97, dau=dau * (.90 if nu else .84), net=[*net, *them], chan=chan * 1.05, **k)
_mat = NguoiHS._mat
def _mat2(s, Pn, net):
    for q in ('mat', 'giac', 'dom'):  # tròng mắt nhỏ lại cho khớp mí
        if q in Pn:
            for k in (1, -1):
                e = Pn['mat'] if q != 'mat' else Pn[q].copy(); g0 = e[:, 0] * k > 0; c = (e[g0].max(0) + e[g0].min(0)) / 2; p = Pn[q]; g = p[:, 0] * k > 0; p[g] = c + (p[g] - c) * v([.86, .95, .86])
    _mat(s, Pn, net)
def sang_gat(s):
    """Nắng xiên gắt một phía, viền sáng sau lưng, bóng sâu; màu kiểu phim."""
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = .15
    den((-1.5, -.9, 1.35), 6.2, (1, .84, .66), .045); den((1.5, 1.3, .75), 4.2, (.55, .74, 1), .10); den((-1.3, 1.5, .5), 3.2, (1, .60, .30), .07); den((1.2, -1.4, .2), .9, (.70, .80, 1), 1.)
def nen_tran(w, bg):
    """Bãi chiến trường lúc chập tối: đất khô, cỏ úa, mây nặng, khói bụi phía xa."""
    bg.inputs[0].default_value = (.36, .44, .56, 1); bg.inputs[1].default_value = .55; bpy.ops.mesh.primitive_plane_add(size=80); g = bpy.context.object; N = Nut('dat', Roughness=.95); p = N.nut('TexCoord', 3); a, b = N.on(p, 1.3, 8), N.on(p, 26, 8); c = N.tron(N.ti(a, .42, .60), v_(hx('#54412c')), v_(hx('#4a4128'))); c = N.tron(N.ti(b, .32, .66, .75, 0), c, N.tron(1., c, (.40, .36, .30), 'MULTIPLY')); c = N.tron(N.ti(N.nut('CameraData', 'View Distance'), 6., 26.), c, v_(hx('#5f594e'))); N.dat('Base Color', c).dat('Normal', N.go(b, .9, .05)); g.data.materials.append(N.m)
    t = w.node_tree; L = t.links; nn = lambda k: t.nodes.new('ShaderNode' + k); tc = nn('TexCoord'); x = nn('SeparateXYZ'); L.new(tc.outputs['Generated'], x.inputs[0]); ra = nn('ValToRGB'); L.new(x.outputs[2], ra.inputs[0]); e = ra.color_ramp.elements; e[0].position = 0.; e[0].color = (.30, .235, .175, 1); e[1].position = .30; e[1].color = (.040, .052, .072, 1); y = e.new(.10); y.color = (.13, .13, .145, 1); mp = nn('Mapping'); mp.inputs['Scale'].default_value = (1.6, 1.6, 6.); L.new(tc.outputs['Generated'], mp.inputs[0]); no = nn('TexNoise'); no.inputs['Scale'].default_value = 2.2; no.inputs['Detail'].default_value = 8; L.new(mp.outputs[0], no.inputs['Vector']); mr = nn('MapRange'); L.new(no.outputs[0], mr.inputs[0]); mr.inputs[1].default_value = .35; mr.inputs[2].default_value = .70; mr.inputs[3].default_value = .55; mr.inputs[4].default_value = 1.5
    mx = nn('MixRGB'); mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; L.new(ra.outputs[0], mx.inputs[1]); L.new(mr.outputs[0], mx.inputs[2]); b2 = nn('Background'); L.new(mx.outputs[0], b2.inputs[0]); lp = nn('LightPath'); ms = nn('MixShader'); L.new(lp.outputs[0], ms.inputs[0]); L.new(bg.outputs[0], ms.inputs[1]); L.new(b2.outputs[0], ms.inputs[2]); L.new(ms.outputs[0], t.nodes['World Output'].inputs[0])
def bat(*mo):
    """Thay hàm cũ trong các mô đun lính."""
    NguoiHS.__init__ = _moi; NguoiHS._mat = _mat2
    for m in (h, *mo): m.dat_lon = dat_lon_soi; m.mu_toc = mu_toc_gon; m.vl_vai = vai_tran; m.vl_da = da_tran
_vai, _da = vl_vai, vl_da
def vai_tran(mau, det=520, vien=None, phe=False, nham=.95, nhau=.35): m = _vai(mau, det, None, phe, nham, nhau); m['phe'] = int(phe); return m
def da_tran(mau, nham=.5, theo_le=None, vien=None, son=None, chi=False, mon=True): return _da(mau, min(.80, nham + .24), theo_le, ('#6a4c30', vien[1]) if vien else None, son, chi, mon)
def do_tran():
    """Sau khi dựng xong: mọi đồ mặc, vũ khí trầm màu lại, lấm bụi và vệt bẩn, bớt bóng."""
    for m in bpy.data.materials:
        g = m.name.split('.')[0]
        if g not in ('vai', 'dathuoc', 'thung', 'xuong', 'go', 'khien', 'la', 'long', 'gom', 'dan') or not m.node_tree or m.get('tran'): continue
        b = next((q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'), None)
        if b is None or not b.inputs['Base Color'].links: continue
        m['tran'] = 1; N = Nut.__new__(Nut); N.m = m; N.t = m.node_tree; N.b = b; N.o = None; c = b.inputs['Base Color'].links[0].from_socket; bao, sang_ = dict(dathuoc=(.88, .50), vai=(.9, .62), xuong=(.85, .75), go=(.85, .60), la=(.70, .55), long=(.85, .7)).get(g, (.75, .78)); p = N.tt('nghi')
        phe = g == 'vai' and m.get('phe') or g == 'long'
        if phe: bao, sang_ = 1.12, .50
        c = N.nut('HueSaturation', 0, {'Color': c, 'Saturation': bao, 'Value': sang_}); c = N.tron(1., c, (1.06, .98, .90), 'MULTIPLY') if not phe else c; k = N.ti(N.on(p, 11, 8, (1, 1, .6)), .46, .66, 0, .75); c = N.tron(k, c, N.tron(1., c, (.40, .33, .28), 'MULTIPLY')); c = N.tron(N.ti(N.on(p, 48, 7), .58, .66, 0, .45), c, tuple(hx('#4a3a28') * .7)); N.dat('Base Color', c)
def te_vat():
    """Vạt áo xẻ thành dải, gấu rách tả tơi thay cho váy xoè."""
    import bmesh
    for o in [o for o in bpy.data.objects if 'tam' in o and o.name.split('.')[0] == 'vat']:
        na, nz, kin = o['tam']; g = RS(len(o.name) + na); so = 9; mep = np.linspace(0, na, so + 1)[:-1] + g.uniform(-.18, .18, so) * na / so; dau = g.uniform(.22, .55, so); i = np.arange(na); d = np.abs((i[:, None] - mep[None] + na / 2) % na - na / 2); q = d.argmin(1); d = d.min(1) / na * 360; rag = 1 - .16 * np.abs(np.interp(i, np.linspace(0, na, 90), g.uniform(-1, 1, 90))) - .05 * np.interp(i, np.linspace(0, na, 28), g.uniform(0, 1, 28)); b = bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); xoa = []
        for f in b.faces:
            v_i = [x.index % (na * nz) for x in f.verts]; I = [x // nz for x in v_i]; J = np.mean([x % nz for x in v_i]) / (nz - 1); k = I[0]
            if J > rag[k] or (J > dau[q[k]] and d[k] < 5.0 * (J - dau[q[k]]) / (1 - dau[q[k]]) + .35): xoa.append(f)
        bmesh.ops.delete(b, geom=xoa, context='FACES_ONLY'); b.to_mesh(o.data); b.free()
def goi_da(m, b):
    """Miếng da che gối buộc dây."""
    n = m.n; K = v(n.H['calf_' + b]); P = K + [0, -.075, .012]; vl = da_tran('#4a2f1f'); m.vay('goi', P[None], v([[0, -1., 0]]), v([[0, 0, 1.]]), .105, .135, vl, m.theo(P[None], 'chan_' + b), day=.016, nghieng=0)
def dao_dui(m, b, t=.30):
    """Dao đá đeo đùi: hai đai, bao da, cán quấn dây."""
    n = m.n; O = Ong(m, 'chan_' + b, n.H['thigh_' + b], n.H['calf_' + b]); vl = da_tran('#3c271b'); k = 1 if b == 'l' else -1
    for z in (t, t + .22): O.quan('daidui', vl, z, z + .05, 2, .0075, .020)
    a = math.pi / 2 * k; q = O.diem(v([a, a]), v([t - .02, t + .34]), .034); n_ = v([[k * 1., -.15, 0]]); c = q.mean(0); u = q[0] - q[1]; m.vay('baodao', c[None], n_, u[None], .056, .20, vl, m.theo(c[None], 'chan_' + b), day=.014, nghieng=0); u = u / np.linalg.norm(u); L = v([c + u * (.08 + .115 * i / 5) + n_[0] * .010 for i in range(6)]); m.day_('candao', L, .0135, vl_thung('#7a6040'), ten_cay='chan_' + b); m.day_('dotdao', v([L[-1], L[-1] + u * .012]), .019, vl_xuong(), ten_cay='chan_' + b)
def tui_hong(m, goc_, z=0.):
    n = m.n; ho = n.H['thigh_l'].z
    for i, g in enumerate(goc_): a = math.radians(g); c = m.diem(a, ho + .012 + z, .052); w = v([math.sin(a), -math.cos(a), 0]); W = m.theo(c[None], 'than'); m.vay('tui', c[None], w[None], v([[0, 0, 1.]]), .072, .090, da_tran('#4e3323'), W, day=.026, nghieng=0); m.vay('tuinap', (c + w * .006 + [0, 0, .020])[None], w[None], v([[0, 0, 1.]]), .080, .058, da_tran('#38241a'), W, day=.030, nghieng=0); m.vay('tuikhuy', (c + w * .046 - [0, 0, .002])[None], w[None], v([[0, 0, 1.]]), .016, .016, vl_xuong(), W, day=.005, nghieng=0)
def bun_mat(n, kieu):
    """Vệt bùn nguỵ trang quệt tay ngang mặt."""
    M = n.moc; S = So(n); e = M['mat'][2]; F = lambda x, z: (x, z); L = {'ngang': [((-.082, e - .020), (.082, e - .012), .014)], 'cheo': [((-.030, e + .070), (.075, e - .060), .011), ((-.060, e + .055), (.045, e - .080), .008)], 'ma': [((k * .034, e - .036 - .014 * i), (k * .082, e - .024 - .016 * i), .0055) for k in (1, -1) for i in range(2)]}[kieu]; V_ = [a for A, B, r in L for a in vet(S, [A, tuple((v(A) + v(B)) / 2), B], r, '#2b2118', .82, 5)]
    for q in n.chat('than', 'dau'): sua_mau(q, 1., (1, 1, 1), 1., V_)
BUN_MAT = dict(sao_vot='ngang', bay_ho='cheo', keo_luy='ma', cung_bup='ngang')
DO = dict(vach_da=dict(goi='', dao='r', tui=(-58,)), cung_bup=dict(goi='r', dao='r', tui=(40, 66)), sao_vot=dict(goi='', dao='l', tui=(-50, -74)), lao_day=dict(goi='', dao='r', tui=()), quang_lua=dict(goi='lr', dao='', tui=()), loi_bun=dict(goi='', dao='l', tui=()), bay_ho=dict(goi='lr', dao='r', tui=(36, -40)), keo_luy=dict(goi='lr', dao='l', tui=(-62, 62)))
def trang_bi(n, ma):
    from mac_do import May
    d = DO.get(ma, {}); pp = n.arm.data.pose_position; m = May(n); m.do_than(); [goi_da(m, b) for b in d.get('goi', '')]; [dao_dui(m, b) for b in d.get('dao', '')]; tui_hong(m, d.get('tui', ())); n.arm.data.pose_position = pp

def da_nguoi_that(n, bui=.5, sam=.80):
    """Da của mẫu người thật: sạm nắng, lấm bùn, rịn mồ hôi."""
    m = n.da.data.materials[0]; N = Nut.__new__(Nut); N.m = m; N.t = m.node_tree; N.b = next(q for q in N.t.nodes if q.type == 'BSDF_PRINCIPLED'); N.o = None; p = N.tt('nghi'); b = N.b; c = b.inputs['Base Color'].links[0].from_socket; r = b.inputs['Roughness'].links[0].from_socket; c = N.tron(1., c, (sam, sam * .94, sam * .86), 'MULTIPLY'); c = N.tron(N.ti(N.on(p, 13, 6), .34, .68, 0, .42), c, N.tron(1., c, (.62, .44, .36), 'MULTIPLY')); k = N.ti(N.on(p, 24, 8, (1, 1, .55)), .54, .70, 0, bui); N.dat('Base Color', N.tron(k, c, tuple(hx('#3c2e20') * .8))).dat('Roughness', N.tinh('ADD', r, N.tinh('MULTIPLY', k, .3))).dat('Subsurface Weight', .10)
