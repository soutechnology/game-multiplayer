"""Người dựng từ mẫu của hoạ sĩ (tệp do trich.py cất ra): nắn vóc, nắn mặt, rồi dùng chung mọi hàm may đồ, tạo dáng của Nguoi."""
from khung_linh import *; import nguoi_that as nt, json
from scipy.interpolate import CubicSpline
RIENG = ('mat', 'giac', 'dom')  # mắt đi nguyên khối
def _ten(x):
    """Tên xương của mẫu sang tên xương của mình."""
    b = '_' + x[-1].lower() if x[-2:] in ('.L', '.R') else ''; t = x[:-2] if b else x; t = t.replace('COR-', '')
    if t.startswith('Finger_') or t.startswith(('Index', 'Middle', 'Ring', 'Pinky', 'Thumb')):
        f = t.replace('Finger_', ''); k = f.rstrip('0123456789').rstrip('_'); i = int(f[len(k):].strip('_') or 0)
        if 'Carpal' in f: return 'hand' + b
        if not x.startswith(('Finger', 'COR')) and k != 'Thumb': i -= 1
        return f'{k.lower()}_0{i}{b}' if 1 <= i <= 3 else 'hand' + b
    for a, c in (('Clavicle', 'clavicle'), ('Shoulder', 'clavicle'), ('Upperarm', 'upperarm'), ('UpperArm', 'upperarm'), ('Forearm', 'lowerarm'), ('Hand', 'hand'), ('Wrist', 'hand'), ('Thigh', 'thigh'), ('Shin', 'calf'), ('Knee', 'calf'), ('Foot', 'foot'), ('Toe', 'ball')):
        if t.startswith(a): return c + b
    return {'Pelvis': 'pelvis', 'Hips': 'pelvis', 'Hip_Center': 'pelvis', 'Spine1': 'spine_01', 'Spine': 'spine_01', 'Spine2': 'spine_02', 'RibCage': 'spine_02', 'Spine3': 'spine_03', 'Chest': 'spine_03', 'Neck': 'neck_01'}.get(t, 'head')
class NguoiHS(Nguoi):
    """vai: đẩy vai ra (m); beo: {phần: (ngang, sâu) hoặc một số}; tay, dau: phóng bàn tay, đầu; net: nắn mặt [(tâm so với mắt/mũi/miệng/cằm, bán kính, dời, phóng)]."""
    def __init__(s, tep, vai=0., beo=None, tay=1., dau=1., net=(), chan=1., bo=(), an=(), hang=0.):
        J = json.load(open(tep + '.json')); s.ten = 'v'; s.ten_mau = tep
        with bpy.data.libraries.load(tep + '.blend') as (a, b): b.objects = [x for x in a.objects if x[3:] not in bo]
        s.O = {o.name.split('.')[0][3:]: o for o in b.objects}; Pn = {}
        for k, o in s.O.items(): bpy.context.collection.objects.link(o); q = np.empty(len(o.data.vertices) * 3, 'f4'); o.data.vertices.foreach_get('co', q); Pn[k] = q.reshape(-1, 3).astype(float)
        B0 = json.load(open(f'{D}rigs/standard/rig.game_engine.json')); ten = list(B0); j = {n: i for i, n in enumerate(ten)}; n1, n2 = len(Pn['than']), len(Pn['dau']); W = np.zeros((n1 + n2, len(ten)), 'f4')
        for k, d in (('than', 0), ('dau', n1)):
            for x, L in J['W'][k].items():
                t = _ten(x)
                L = v(L); W[L[:, 0].astype(int) + d, j[t]] += L[:, 1]
        P = np.r_[Pn['than'], Pn['dau']]; x = W.sum(1) < 1e-3; W[x, j['neck_01']] = 1; W /= W.sum(1, keepdims=True)
        H = {n: [v(a, float) for a in J['H'][n]] for n in J['H']}
        # khúc nối cho thẳng: đuôi xương là đầu xương kế
        for b in 'lr':
            for a, c in (('clavicle', 'upperarm'), ('upperarm', 'lowerarm'), ('lowerarm', 'hand'), ('thigh', 'calf'), ('calf', 'foot'), ('foot', 'ball'), ('hand', 'middle_01'), *[(f'{f}_0{i}', f'{f}_0{i + 1}') for f in ('index', 'middle', 'ring', 'pinky', 'thumb') for i in (1, 2)]): H[f'{a}_{b}'][1] = H[f'{c}_{b}'][0].copy()
        for a, c in (('pelvis', 'spine_01'), ('spine_01', 'spine_02'), ('spine_02', 'spine_03'), ('spine_03', 'neck_01'), ('neck_01', 'head')): H[a][1] = H[c][0].copy()
        s._goi = (H, j, W); s._hang = hang; P, Pn = s._voc(P, Pn, vai, beo or {}, tay, dau, chan, n1); s.P = P; s.W = W; s.n1 = n1
        F = []; T = []; nuv = 0
        for k, d in (('than', 0), ('dau', n1)):
            me = s.O[k].data; u = np.empty(len(me.loops) * 2, 'f4'); me.uv_layers[0].data.foreach_get('uv', u); T.append(u.reshape(-1, 2)); F += [[(me.loops[l].vertex_index + d, l + nuv) for l in q.loop_indices] for q in me.polygons]; nuv += len(me.loops)
        nt._goc.clear(); nt._goc.update(P=P, T=np.concatenate(T), F=dict(body=F)); s.F1 = len(s.O['than'].data.polygons)
        nt._r['game_engine'] = ({n: dict(b, head=H[n][0] if n in H else v([0, 0, 0.]), tail=H[n][1] if n in H else v([0, -.1, 0.])) for n, b in B0.items()}, {}); s.ten_x = ten
        def ria(k):
            from collections import Counter
            c = Counter(e for q in s.O[k].data.polygons for e in q.edge_keys); return np.unique([a for e, t in c.items() if t == 1 for a in e])
        ra, rb = ria('than'), ria('dau'); hh = H['head'][0][2]; ra = ra[abs(P[ra][:, 0]) < .3]  # khâu kín đường nối cổ
        s._mat(Pn, net)
        for a in rb:
            e = np.linalg.norm(s.P[ra] - Pn['dau'][a], axis=1); q = e.argmin()
            if e[q] < (.04 if Pn['dau'][a][2] < hh else .010): Pn['dau'][a] = s.P[ra[q]]; W[n1 + a] = W[ra[q]]
        s.P[n1:] = Pn['dau']; me = bpy.data.meshes.new('n'); me.from_pydata(s.P.tolist(), [], [[a for a, _ in q] for q in F]); q = np.empty(len(s.P) * 3, 'f4'); me.vertices.foreach_get('normal', q); s.Nd = q.reshape(-1, 3).astype(float); s.P[:, 2] -= 0; s._xuong(); s.cung = []; s.than = np.arange(len(P)); s.cao = s.P[:, 2].max(); s._ban_tay()
        for k, o in s.O.items():
            p = s.P[:n1] if k == 'than' else Pn[k]; o.data.vertices.foreach_set('co', p.astype('f4').ravel()); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); at = o.data.attributes.get('nghi') or o.data.attributes.new('nghi', 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', p.astype('f4').ravel()); o.data.update(); w = W[:n1] if k == 'than' else W[n1:] if k == 'dau' else np.eye(len(ten), dtype='f4')[[j['head']] * len(p)]; s.gan(o, w); k == 'than' and an and s._an(o, w, an); q = o.modifiers.new('m', 'SUBSURF'); q.levels = q.render_levels = 2 if k == 'dau' else 1
        s._nang = 0.
    def _moc(s, h): return h
    def _an(s, o, w, an):
        """Bỏ phần da nằm kín trong áo quần để khỏi lòi ra khi cử động."""
        import bmesh; k = w[:, [i for i, n in enumerate(s.ten_x) if n.startswith(an)]].sum(1) > .9; b = bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); bmesh.ops.delete(b, geom=[b.verts[i] for i in np.nonzero(k)[0]], context='VERTS'); b.to_mesh(o.data); b.free()
    def _voc(s, P, Pn, vai, beo, tay, dau, chan, n1):
        H, j, W = s._goi; ten = list(j); E = np.eye(len(ten)); JP = [(n, i) for n in H for i in (0, 1)]; Q = v([H[n][i] for n, i in JP]); WQ = v([E[j[n]] for n, i in JP])
        for k, (a, i) in enumerate(JP):  # khớp nối thuộc về cả hai khúc
            pass
        A = np.r_[P, Q]; WA = np.r_[W, WQ]; D_ = np.zeros_like(A); N1 = len(P)
        for n in H:
            g = next((beo[t] for t in beo if n.startswith(t)), None)
            if g is None: continue
            g = g if isinstance(g, (tuple, list)) else (g, g); a, b = H[n]; d = (b - a) / np.linalg.norm(b - a); q = A - a; q = q - np.outer(q @ d, d); m = np.outer(q @ v([1., 0, 0]), v([1., 0, 0])); D_ += WA[:, j[n]][:, None] * (m * (g[0] - 1) + (q - m) * (g[1] - 1))
        D_[N1:] = 0; A = A + D_; tk = lambda b: [j[n] for n in ten if n[:-1] in ('upperarm_', 'lowerarm_', 'hand_') and n[-1] == b or n[-1] == b and n.split('_')[0] in ('index', 'middle', 'ring', 'pinky', 'thumb')]
        for b, k in (('l', 1), ('r', -1)):
            c = H['hand_' + b][0]; h = [j[n] for n in ten if n[-1] == b and n.split('_')[0] in ('hand', 'index', 'middle', 'ring', 'pinky', 'thumb')]; w = WA[:, h].sum(1); A += (A - c) * ((tay - 1) * w)[:, None]
            w = WA[:, tk(b)].sum(1) + .55 * WA[:, j['clavicle_' + b]] + .12 * WA[:, j['spine_03']] * (A[:, 0] * k > .04) * np.clip(A[:, 0] * k / .12, 0, 1); i = JP.index(('clavicle_' + b, 1)); w[N1 + i] = 1; w[N1 + i - 1] = .1; A[:, 0] += k * vai * w; A[:, 0] += k * s._hang * WA[:, [j[f'{a}_{b}'] for a in ('thigh', 'calf', 'foot', 'ball')]].sum(1)  # chân to thì dang hai chân ra cho khỏi lấn nhau
        c = H['head'][0].copy(); w = WA[:, j['head']] + .35 * WA[:, j['neck_01']]; w[N1:] = [float(n == 'head') for n, i in JP]; A += (A - c) * ((dau - 1) * w)[:, None]; Pn = {k: c + (p - c) * dau if k not in ('than', 'dau') else p for k, p in Pn.items()}
        if chan != 1: hz = H['thigh_l'][0][2]; f = lambda z: np.where(z < hz, z * chan, z + hz * (chan - 1)); A[:, 2] = f(A[:, 2]); Pn = {k: np.c_[p[:, :2], f(p[:, 2])] for k, p in Pn.items()}
        for k, (n, i) in enumerate(JP): H[n][i] = A[N1 + k]
        return A[:N1], {**Pn, 'dau': A[n1:N1]}
    def _mat(s, Pn, net):
        """Mốc mặt và nắn mặt."""
        n1 = s.n1; hw = s.W[:n1][:, list(s.ten_x).index('head')]
        def moc():
            m = s.moc = {}; e = Pn['mat']; k = e[:, 0] > 0; m['l'], m['r'] = (e[k].max(0) + e[k].min(0)) / 2, (e[~k].max(0) + e[~k].min(0)) / 2; m['mat'] = (m['l'] + m['r']) / 2; m['bk'] = np.ptp(e[k][:, 2]) / 2; q = Pn['dau']; g = abs(q[:, 0]) < .010; r = Pn['rang1']; zm = r[:, 2].min(); z = q[g & (q[:, 2] < m['mat'][2]) & (q[:, 2] > zm + .02)]; m['mui'] = z[z[:, 1].argmin()] * [0, 1, 1]; z = q[g & (abs(q[:, 2] - zm) < .012)]; m['mieng'] = v([0, z[:, 1].min(), zm]); z = q[g & (q[:, 2] < zm - .02) & (q[:, 1] < m['mat'][1] + .03)]; m['cam'] = z[z[:, 1].argmin()] * [0, 1, 1]; u = np.r_[q, s.P[:n1][hw > .9]]; m['dinh'] = v([0, 0, u[:, 2].max()]); u = u[(abs(u[:, 2] - m['mat'][2] - .05) < .02) & (abs(u[:, 0]) < .06)]; s.tam_dau = v([0, (u[:, 1].max() + u[:, 1].min()) / 2, m['mat'][2] + .035]); s.day_cam = z[:, 2].min(); m['mui_mieng'] = m['mui'][2] - .012 - zm
        moc()
        def doi(P):
            Dd = np.zeros_like(P)
            for (goc_, lech), bk, dd, ph in net:
                c = s.moc[goc_] + lech; doi_ = abs(c[0]) > 1e-4
                for k in ((1, -1) if doi_ else (1,)): S = v([k, 1, 1.]); q = P - c * S; w = np.exp(-((q / bk) ** 2).sum(1)); Dd += w[:, None] * (v(dd) * S + q * (v(ph) - 1))
            return P + Dd
        if net:
            for k in list(Pn):
                if k == 'than': continue
                if k in RIENG:
                    p = Pn[k]
                    for g in (p[:, 0] > 0, p[:, 0] <= 0): c = p[g] * 0 + (s.moc['l'] if p[g][:, 0].mean() > 0 else s.moc['r']); p[g] += doi(c[:1] - [[0, .0, 0]]) - c[:1]
                else: Pn[k] = doi(Pn[k])
            s.P[:n1] += (doi(s.P[:n1]) - s.P[:n1]) * hw[:, None]; moc()
    def chat(s, *ten): return list({q.name: q for t in ten if t in s.O for q in s.O[t].data.materials if q}.values())
def sua_mau(M, gam=1., nhan=(1, 1, 1), bao=1., vach=(), ma=()):
    """Chỉnh màu ngay trong chất liệu gốc: gam (sáng tối), nhân màu, độ đậm; vach: [(đầu, cuối, bề dày, màu, đậm)] vẽ sẹo hay vệt sơn; ma: [(tâm, bán kính 3 chiều, màu, đậm)] mảng ửng, sạm."""
    t = M.node_tree
    for b in [q for q in t.nodes if q.type == 'BSDF_PRINCIPLED']:
        i = b.inputs['Base Color']; nn = lambda k: t.nodes.new('ShaderNode' + k); g = nn('Gamma'); g.inputs[1].default_value = gam; h = nn('HueSaturation'); h.inputs['Saturation'].default_value = bao; x = nn('Mix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[7].default_value = (*nhan, 1)
        if i.links: t.links.new(i.links[0].from_socket, g.inputs[0])
        else: g.inputs[0].default_value = i.default_value
        t.links.new(g.outputs[0], h.inputs['Color']); t.links.new(h.outputs[0], x.inputs[6]); ra = x.outputs[2]
        if vach or ma: a = nn('Attribute'); a.attribute_name = 'nghi'
        def tr(f, ra, mau):
            y = nn('Mix'); y.data_type = 'RGBA'; t.links.new(f, y.inputs[0]); t.links.new(ra, y.inputs[6]); y.inputs[7].default_value = (*hx(mau), 1); return y.outputs[2]
        def vm(op, a_, b_, o=0):
            q = nn('VectorMath'); q.operation = op
            for k_, z in ((0, a_), (1, b_)):
                if hasattr(z, 'links'): t.links.new(z, q.inputs[k_])
                elif z is not None: q.inputs[k_].default_value = z
            return q.outputs[o]
        def mr(z, a_, b_, c_, d_): q = nn('MapRange'); q.interpolation_type = 'SMOOTHSTEP'; t.links.new(z, q.inputs[0]); [setattr(q.inputs[k_ + 1], 'default_value', y) for k_, y in enumerate((a_, b_, c_, d_))]; return q.outputs[0]
        for c, r, mau, dam in ma: ra = tr(mr(vm('LENGTH', vm('DIVIDE', vm('SUBTRACT', a.outputs[1], v_(c)), v_(r)), None, 1), 0., 1., dam, 0.), ra, mau)
        for p, q_, day, mau, dam, *cuoi in vach:  # khoảng cách tới đoạn thẳng, hai đầu nhọn dần
            p, q_ = v(p, float), v(q_, float); u = q_ - p; L = float(u @ u); w = vm('SUBTRACT', a.outputs[1], v_(p)); d = vm('DOT_PRODUCT', w, v_(u / L), 1); cl = nn('Clamp'); t.links.new(d, cl.inputs[0]); sc = nn('VectorMath'); sc.operation = 'SCALE'; sc.inputs[0].default_value = v_(u); t.links.new(cl.outputs[0], sc.inputs['Scale']); e = vm('LENGTH', vm('SUBTRACT', w, sc.outputs[0]), None, 1); so = nn('MapRange'); t.links.new(cl.outputs[0], so.inputs[0]); so.inputs[3].default_value = day; so.inputs[4].default_value = cuoi[0] if cuoi else day; rr = so.outputs[0]; dv = nn('Math'); dv.operation = 'DIVIDE'; t.links.new(e, dv.inputs[0]); t.links.new(rr, dv.inputs[1]); ra = tr(mr(dv.outputs[0], .75, 1.05, dam, 0.), ra, mau)
        t.links.new(ra, i)
        if not i.links: t.links.new(ra, i)
# ---------- Tóc, râu nặn từng lọn ----------
def cong(Q, n, theo=None): Q = v(Q, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(v(Q if theo is None else theo, float), axis=0), axis=1) + 1e-6)]; return CubicSpline(t / t[-1], Q)(np.linspace(0, 1, n))
def lon(Q, r, U=(0, 0, 1), k=6, bep=.5, xoan=.4, n=32, m=18, so=0, goc_=.12, thuon=.55, mau=0.):
    """Lọn tóc: ống dẹt có rãnh, thuôn hai đầu. Q: điểm gối; U: hướng dày của lọn (một hướng hoặc từng điểm gối). mau: 0 màu gốc, 1 bạc."""
    U = v(U, float); q = cong(Q, n); U = cong(U, n, Q) if U.ndim == 2 else np.tile(U, (n, 1)); T = np.gradient(q, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; B = np.cross(T, U); B /= np.linalg.norm(B, axis=1)[:, None] + 1e-9; N = np.cross(B, T); t = np.linspace(0, 1, n); w = r * np.minimum((t + goc_) / .3, 1) ** .6 * np.clip((1 - t) / thuon, 0, 1) ** .75; w = np.maximum(w, 2e-4); th = np.linspace(0, 2 * np.pi, m, endpoint=False)
    ra = 1 + .13 * np.cos(k * th[None] + 2.5 * t[:, None] * xoan) + .05 * np.cos(3 * th[None] + so); g = xoan * np.sin(t * 3 + so)[:, None]; c, z = np.cos(th[None]) * ra, np.sin(th[None]) * ra * bep; x, y = c * np.cos(g) - z * np.sin(g), c * np.sin(g) + z * np.cos(g); P = q[:, None] + w[:, None, None] * (x[..., None] * B[:, None] + y[..., None] * N[:, None]); i = np.arange(n * m).reshape(n, m); j = np.roll(i, -1, 1); F = np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4).tolist() + [i[0][::-1].tolist(), i[-1].tolist()]; mau = np.broadcast_to(mau(q) if callable(mau) else mau, n); return P.reshape(-1, 3), F, np.c_[np.tile(th / 6.283, n), np.repeat(t, m), np.full(n * m, so * 1.37)], np.repeat(mau, m)
def vl_lon(mau, ngon, bac='#b9b2a6', nham=.40):
    N = Nut('toclon', Roughness=nham); p = N.tt('tho'); q = N.t.nodes.new('ShaderNodeSeparateXYZ'); N.dat(0, p, q); a = N.on(p, 1., 3, (16, .9, 7)); b = N.on(p, 1., 2, (60, 1.6, 7)); wn = N.nut('TexWhiteNoise', 0, {'W': q.outputs[2]}, noise_dimensions='1D'); c = N.tron(N.tinh('POWER', q.outputs[1], 1.3), v_(hx(mau)), v_(hx(ngon))); c = N.tron(N.tt('bac', 'Fac'), c, v_(hx(bac))); c = N.tron(1., c, N.tron(N.ti(a, .3, .7), (.55,) * 3, (1.4,) * 3), 'MULTIPLY'); c = N.tron(1., c, N.tron(N.ti(b, .3, .7), (.75,) * 3, (1.2,) * 3), 'MULTIPLY'); c = N.tron(1., c, N.tron(wn, (.82,) * 3, (1.15,) * 3), 'MULTIPLY'); h = N.go(N.tinh('ADD', N.tinh('MULTIPLY', a, 1.5), b), .5, .003); N.dat('Base Color', c).dat('Normal', h).dat('Specular IOR Level', .45).dat('Anisotropic', .5); N.m['mau'] = mau; N.m['ngon'] = ngon; return N.m
def dat_lon(n, ds, vl, x='head'):
    """Gộp các lọn thành một vật, gắn cứng theo xương."""
    P, F, H, M = [], [], [], []; k = 0
    for p, f, h, b in ds: P.append(p); F += [[a + k for a in q] for q in f]; H.append(h); M.append(b); k += len(p)
    e = moc_(); o = luoi_(e, np.concatenate(P), F, vl, 1, bac=np.concatenate(M)); o.data.attributes.new('tho', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.concatenate(H).astype('f4').ravel()); gan_xuong(n, e, x); return o
def mu_toc(n, vung, vl, day=.005):
    """Lớp chân tóc phủ sát da để không lộ da đầu giữa các lọn. vung(P, N): 0 tới 1, lấy mức .5."""
    P, N = n.P, n.Nd; w = vung(P, N) * (P[:, 2] > n.day_cam - .06); F = [[a for a, _ in q] for q in goc()['F']['body']]; F = [q for q in F if w[q].max() > .02]; e = moc_(); o = luoi_(e, P + N * (day * np.clip(w * 2, -.6, 1) - .0008)[:, None], F, vl, 2, bac=0 * P[:, 0]); o.data.attributes.new('tho', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', (P * [8, 3, 3]).astype('f4').ravel()); b = o.data; gan_xuong(n, e, 'head'); return o
class So:
    """Mặt sọ: chiếu điểm ra ngoài da đầu."""
    def __init__(s, n): s.n = n; s.b = mat_nguoi(n)
    def ra(s, p, cao=.008, tam=None):
        c = s.n.tam_dau if tam is None else v(tam); d = v(p, float) - c; d /= np.linalg.norm(d); h = s.b.ray_cast(Vector(c + d * .4), Vector(-d)); return (v(h[0]) if h[0] else v(p)) + d * cao, d
    def truoc(s, x, z, cao=.004): h = s.b.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0))); return (v(h[0]) + v(h[1]) * cao, v(h[1])) if h[0] else (v([x, 0, z]), v([0, -1., 0]))
    def duong(s, A, B, n=7, cao=(.006, .012, .008)):
        """Đường chải trên sọ từ A tới B."""
        Q, U = [], []
        for t in np.linspace(0, 1, n): p, d = s.ra(v(A) * (1 - t) + v(B) * t, np.interp(t, [0, .5, 1], cao)); Q.append(p); U.append(d)
        return v(Q), v(U)
def vet(S, Q, day, mau, dam, n=4):
    """Vệt trên mặt đi qua các điểm (x, z), giữa to hai đầu nhọn, cắt khúc để bám da."""
    Q = v([[x, 0, z] for x, z in Q], float); C = cong(Q, n + 1) if len(Q) > 2 else Q[0] + (Q[-1] - Q[0]) * np.linspace(0, 1, n + 1)[:, None]; P = [S.truoc(c[0], c[2], 0)[0] for c in C]; w = [day * (.25 + .75 * math.sin(math.pi * i / n) ** .7) for i in range(n + 1)]; return [(P[i], P[i + 1], w[i], mau, dam, w[i + 1]) for i in range(n)]
def han(n):
    """Nhập đầu vào thân, hàn đường nối cho da liền một mặt. Gọi sau cùng, trước khi chụp."""
    a, b = n.O['than'], n.O['dau']; bpy.ops.object.select_all(action='DESELECT'); a.select_set(True); b.select_set(True); bpy.context.view_layer.objects.active = a; bpy.ops.object.join(); q = a.modifiers.new('han', 'WELD'); q.merge_threshold = 4e-4; a.modifiers.move(len(a.modifiers) - 1, 0); a.modifiers['m'].levels = a.modifiers['m'].render_levels = 2
def quan_lien(m, vl, ben='lr', toi=.45, r=.014, tu=0., gau=True):
    """Quần may liền một tấm: hai ống nối đũng, không hở giữa hai chân. toi: gấu ở phần nào của cẳng chân."""
    H = m.n.H; ho, go, co = H['thigh_l'].z, H['calf_l'].z, H['foot_l'].z; z0 = go + (co - go) * toi; x1 = abs(m.p[m.ty('thigh', 'calf') > .8][:, 0]).max() + .05; y = m.p[m.ty('thigh', 'calf', 'pelvis') > .8][:, 1]
    def f(P):
        z = P[:, 2]; d = m.sdf(P, 'thanchan', 5); t = np.clip((ho - z) / (ho - z0), 0, 1); g = np.arctan2(P[:, 1], np.abs(P[:, 0]) - .08); nep = .0040 * np.maximum(np.sin(z * 70 + 2.6 * np.sin(g + z * 9) + 1.4 * np.sin(g * 2)), -.3) * mem(t * 2.2) + .0035 * np.sin(z * 170 + 3. * np.sin(g + 1)) * mem((t - .55) * 4); phong_ = r + .006 * mem((t - .35) / .4)
        dung_ = np.sqrt((P[:, 0] / .055) ** 2 + ((P[:, 1] - H['thigh_l'].y) / .085) ** 2 + ((z - ho + .055) / .050) ** 2) * .05 - .05; k = .03; a = d - phong_ - nep; h = np.clip(.5 + .5 * (a - dung_) / k, 0, 1); a = a * (1 - h) + dung_ * h - k * h * (1 - h); return np.maximum.reduce([a, z0 - z, z - ho - .05])
    V_, F = m.nan(f, (-x1, y.min() - .05, z0 - .01), (x1, y.max() + .05, ho + .06), .0075); o = m.vat('quan', V_, F[:, ::-1], vl, muot=3); return o
def ao_ne_chan(n):
    """Váy, vạt áo né đùi khi nhấc chân: dò mặt quần từ ngoài vào theo từng tia quanh hông, chỗ nào đùi trồi ra thì đẩy vải ra, làm mềm rồi mới đặt. Gọi sau khi tạo dáng; gọi lại được cho từng khung hình."""
    dg = bpy.context.evaluated_depsgraph_get(); Q = [o for o in bpy.data.objects if o.name.split('.')[0] in ('quan', 'quan2')]
    if not Q: return
    P, F = [], []; k = 0
    for o in Q: me = o.evaluated_get(dg).data; q = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', q); P.append(q.reshape(-1, 3)); F += [[a + k for a in f.vertices] for f in me.polygons]; k += len(P[-1])
    b = BVHTree.FromPolygons(np.concatenate(P).tolist(), F); R = np.array(n.Q['pelvis'].to_matrix()); tam_ = v(n.Hd['pelvis']); up_ = R @ v([0, 0, 1.])
    for o in [o for o in bpy.data.objects if 'tam' in o and o.name.split('.')[0] in ('vat', 'yem')]:
        na, nz, kin = o['tam']; tat = [(m, m.show_viewport) for m in o.modifiers if m.type != 'ARMATURE']
        for m in o.modifiers: m.show_viewport = m.type == 'ARMATURE'
        if 'goc' in o: o.data.vertices.foreach_set('co', np.array(o['goc'], 'f4')); [setattr(m, 'show_viewport', True) for m in o.modifiers if m.type == 'ARMATURE']
        else: q = np.empty(len(o.data.vertices) * 3, 'f4'); o.data.vertices.foreach_get('co', q); o['goc'] = q.tolist()
        o.data.update(); bpy.context.view_layer.update(); me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; q = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', q); X = q.reshape(2, na, nz, 3).astype(float); le = .012 if o.name.startswith('vat') else .024
        d = X[0] - tam_; d -= (d @ up_)[..., None] * up_; r = np.linalg.norm(d, axis=-1); d /= r[..., None]; dy = np.zeros((na, nz))
        for i in range(na):
            for j in range(nz):
                h = b.ray_cast(Vector(X[0, i, j] + d[i, j] * .5), Vector(-d[i, j]), .5 + r[i, j])
                if h[0]: dy[i, j] = max(0., .5 - h[3] + le)
        md = ('wrap' if kin else 'nearest', 'nearest'); from scipy.ndimage import maximum_filter, gaussian_filter
        e = maximum_filter(dy, (max(3, na // 40), 5), mode=md); e = gaussian_filter(e, (na / 60, 2.), mode=md); e = np.maximum(e, dy) * mem((np.arange(nz) / (nz - 1) - .02) / .12)[None]; X = X + (d * e[..., None])[None]
        o.data.vertices.foreach_set('co', X.astype('f4').ravel()); o.data.update()
        for m, t in tat: m.show_viewport = t
        for m in o.modifiers:
            if m.type == 'ARMATURE': m.show_viewport = m.show_render = False
