"""Da, mắt, tóc râu cho người thật."""
from nguoi_that import *
from mathutils.bvhtree import BVHTree
def hx(s): s = s.lstrip('#'); c = v([int(s[i:i + 2], 16) / 255 for i in (0, 2, 4)]); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
class Nut:
    """Viết tắt để nối nút vật liệu."""
    def __init__(s, ten, **k): m = s.m = bpy.data.materials.new(ten); m.use_nodes = True; s.t = m.node_tree; s.b = s.t.nodes['Principled BSDF']; s.o = s.t.nodes['Material Output']; [s.dat(a.replace('_', ' '), b) for a, b in k.items()]
    def dat(s, a, b, n=None): x = (n or s.b).inputs[a]; s.t.links.new(b, x) if hasattr(b, 'node') else setattr(x, 'default_value', (*b, 1) if hasattr(b, '__len__') and len(b) == 3 and x.type == 'RGBA' else b); return s
    def nut(s, loai, ra=0, _=None, **k):
        n = s.t.nodes.new('ShaderNode' + loai); [setattr(n, a, b) for a, b in k.items()]; [s.dat(a, b, n) for a, b in (_ or {}).items()]; n_ = n; return n.outputs[ra]
    def tt(s, ten, ra='Vector'): return s.nut('Attribute', ra, attribute_name=ten)
    def on(s, vec, co, ct=4, k=(1, 1, 1), ra=0): return s.nut('TexNoise', ra, {'Vector': s.nut('Mapping', 0, {'Vector': vec, 'Scale': k}), 'Scale': co, 'Detail': ct})
    def ti(s, x, a, b, c=0, d=1): return s.nut('MapRange', 0, {0: x, 1: a, 2: b, 3: c, 4: d}, clamp=True)
    def tron(s, f, a, b, kieu='MIX'):
        n = s.t.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = kieu; s.dat(0, f, n); s.dat(6, a, n); s.dat(7, b, n); return n.outputs[2]
    def tinh(s, f, a, b=0.): return s.nut('Math', 0, {0: a, 1: b}, operation=f)
    def go(s, h, manh=.3, xa=.002, sau=None): return s.nut('Bump', 0, {'Height': h, 'Strength': manh, 'Distance': xa, **({'Normal': sau} if sau else {})})
def _lay(ten, uv):
    if ten not in _lay.k: im = bpy.data.images.load(f'{D}textures/mpfb_{ten}.jpg'); a = np.empty(len(im.pixels), 'f4'); im.pixels.foreach_get(a); _lay.k[ten] = a.reshape(im.size[1], im.size[0], -1)[..., 0]; bpy.data.images.remove(im)
    a = _lay.k[ten]; return a[np.clip((uv[:, 1] * a.shape[0]).astype(int), 0, a.shape[0] - 1), np.clip((uv[:, 0] * a.shape[1]).astype(int), 0, a.shape[1] - 1)]
_lay.k = {}
def da(n, nen='#a8714c', do_='#a8412f', moi='#8a4a3c', rau=0., tuoi=.3, seo=(), bui=0., nep_=()):
    """Nặn da: sắc da đổi theo vùng mặt, lỗ chân lông, nếp nhăn, sẹo. rau: chân râu xanh. seo: [(điểm đầu, điểm cuối, rộng)] theo toạ độ nghỉ."""
    o = n.luoi('da', 'body'); i = v(o['goc']); P = n.P[i]; M = n.moc; uv = np.zeros((len(n.P), 2)); 
    for q in goc()['F']['body']:
        for a, b in q: uv[a] = goc()['T'][b]
    uv = uv[i]; g = lambda c, r: np.exp(-(((P - v(c)) / v(r)) ** 2).sum(1)); C = np.tile(hx(nen), (len(P), 1)); D_ = hx(do_); 
    def pha(w, c, k=1.): nonlocal C; w = np.clip(w * k, 0, 1)[:, None]; C = C * (1 - w) + c * w
    mx = lambda p, d: [p * v([k, 1, 1]) + v([k * d[0], d[1], d[2]]) for k in (-1, 1)]
    pha(g(M['mui'] + [0, .005, .002], (.022, .03, .018)), D_, .30)
    for k, e in ((1, M['l']), (-1, M['r'])):
        pha(g(e + [k * .012, -.02, -.038], (.026, .05, .020)), D_, .24); pha(g(e + [k * -.002, -.015, -.014], (.020, .03, .008)), hx(nen) * [.55, .42, .45], .55); pha(g(e + [k * .0, -.02, .012], (.024, .03, .008)), hx(nen) * [.62, .50, .48], .45); pha(g(v([k * .080, e[1] + .075, e[2] - .012]), (.018, .03, .035)), D_, .25)
    pha(_lay('lips', uv), hx(moi), .85); w = g(M['cam'] + [0, .03, .01], (.062, .075, .035)) + g(M['mieng'] + [0, 0, .016], (.030, .02, .010)); pha(np.clip(w * 1.3, 0, 1) * (1 - _lay('lips', uv)), hx(nen) * [.42, .46, .52], .75 * rau)
    for b in 'lr':
        for f in ('index', 'middle', 'ring', 'pinky'):
            for c in ('_01_', '_02_'): pha(g(n.H[f + c + b], (.012,) * 3), D_, .22)
        pha(g(n.H['lowerarm_' + b], (.05,) * 3), D_, .14)
    pha(g((0, n.H['neck_01'].y - .06, n.H['neck_01'].z - .03), (.09, .08, .05)), D_, .20); pha(np.clip((_lay('aureolae', uv)), 0, 1), hx(moi) * .7, .8); pha(_lay('fingernails', uv) + _lay('toenails', uv), hx('#c9a08a'), .6)
    if bui: z = P[:, 2]; pha(np.clip(1 - z / .6, 0, 1), hx('#4a3828'), bui)
    sw = np.zeros(len(P))
    a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[C, np.ones(len(C))].astype('f4').ravel()); m = o.modifiers.new('min', 'SUBSURF'); m.levels = m.render_levels = 2; o.modifiers.move(1, 0)
    N = Nut('da', Roughness=.52); p = N.tt('nghi'); c = N.tt('Col', 'Color'); lom = N.on(p, 9, 5); c = N.tron(N.ti(lom, .35, .7, 0, .35), c, N.tron(1., c, (*(D_ * 1.4 + .35),), 'MULTIPLY')); 
    lo = N.nut('TexVoronoi', 0, {'Vector': p, 'Scale': 900.}); nhan = N.on(p, 60, 6, (.35, 1, 1.6)); h = N.go(nhan, .10 + .22 * tuoi, .003); h = N.go(lo, .30, .0009, h); h = N.go(N.on(p, 260, 5), .22, .0012, h); dom = N.on(p, 170, 4); c = N.tron(N.ti(dom, .62, .76, 0, .22), c, tuple(hx(nen) * [.45, .34, .28])); c = N.tron(N.ti(N.on(p, 38, 6), .35, .7, .30, 0), c, N.tron(1., c, (.72, .52, .46), 'MULTIPLY')); khe = N.nut('AmbientOcclusion', 'AO', {'Distance': .03}); c = N.tron(N.ti(khe, .3, .95, .6, 0), c, N.tron(1., c, (.42, .24, .2), 'MULTIPLY'))
    bv = BVHTree.FromPolygons(n.P.tolist(), [[y[0] for y in q] for q in goc()['F']['body']])
    for L_, r in nep_:  # nếp nhăn: rãnh sẫm mảnh, chạy theo đường gấp khúc áp sát da
        L_ = [v(bv.ray_cast(Vector((x[0], -1, x[2])), Vector((0, 1, 0)))[0]) for x in L_]; ks = []
        for A, B in zip(L_[:-1], L_[1:]): d = B - A; L = float(np.linalg.norm(d)); d = d / L; q = N.nut('VectorMath', 0, {0: p, 1: tuple(A)}, operation='SUBTRACT'); t = N.nut('Clamp', 0, {0: N.nut('VectorMath', 1, {0: q, 1: tuple(d)}, operation='DOT_PRODUCT'), 1: 0., 2: L}); ks.append(N.nut('VectorMath', 1, {0: q, 1: N.nut('VectorMath', 0, {0: tuple(d), 'Scale': t}, operation='SCALE')}, operation='DISTANCE'))
        k = ks[0]
        for x in ks[1:]: k = N.tinh('MINIMUM', k, x)
        w = N.ti(k, 0., r, 1, 0); c = N.tron(N.tinh('MULTIPLY', w, .55), c, tuple(hx(nen) * [.42, .30, .26])); h = N.go(w, -.8, .003, h)
    for A, B, r in seo:  # sẹo: đường gờ sáng hồng, tự áp sát da
        A, B = (v(bv.ray_cast(Vector((x[0], -1, x[2])), Vector((0, 1, 0)))[0]) for x in (A, B)); d = B - A; L = float(np.linalg.norm(d)); d = d / L; q = N.nut('VectorMath', 0, {0: p, 1: tuple(A)}, operation='SUBTRACT'); t = N.nut('VectorMath', 1, {0: q, 1: tuple(d)}, operation='DOT_PRODUCT'); t = N.nut('Clamp', 0, {0: t, 1: 0., 2: L}); e = N.nut('VectorMath', 0, {0: tuple(d), 'Scale': t}, operation='SCALE'); k = N.nut('VectorMath', 1, {0: q, 1: e}, operation='DISTANCE'); k = N.tinh('ADD', k, N.tinh('MULTIPLY', N.tinh('SUBTRACT', N.on(p, 140, 2), .5), r * 1.4)); w = N.ti(k, r * .35, r, 1, 0); c = N.tron(N.tinh('MULTIPLY', w, .85), c, tuple(np.clip(hx(nen) * 1.5 + [.16, .06, .05], 0, 1))); h = N.go(w, .8, .003, h)
    N.dat('Base Color', c).dat('Normal', h).dat('Roughness', N.tinh('ADD', N.ti(lom, .3, .7, .38, .60), N.ti(dom, .3, .7, -.08, .12))).dat('Subsurface Weight', .22).dat('Subsurface Radius', (.012, .005, .003)).dat('Subsurface Scale', .6).dat('Specular IOR Level', .45); o.data.materials.append(N.m); n.da = o; return o
def mat(n, mau='#4a2a16', nhin=(0, -1, -.02), k=1.0):
    """Hai con mắt có tròng, ướt; lông mi; răng."""
    for b in 'lr':
        c, r = n.moc[b], n.moc['bk'] * k; bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=r, location=(0, 0, 0)); o = bpy.context.object; bpy.ops.object.shade_smooth(); d = Vector(nhin).normalized(); o.matrix_basis = Matrix.Translation(c) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        N = Nut('mat', Roughness=.06); p = N.nut('TexCoord', 3); q = N.nut('VectorMath', 0, {0: p, 1: (1 / r,) * 3}, operation='MULTIPLY'); s = N.t.nodes.new('ShaderNodeSeparateXYZ'); N.dat(0, q, s); R_ = N.nut('VectorMath', 1, {0: N.nut('CombineXYZ', 0, {0: s.outputs[0], 1: s.outputs[1]})}, operation='LENGTH'); truoc = N.tinh('GREATER_THAN', s.outputs[2], 0.)
        g = N.on(q, 9, 3, (6, 6, .2)); c1 = N.tron(N.ti(g, .3, .7), tuple(hx(mau) * .8), tuple(np.clip(hx(mau) * 2.4, 0, 1))); c1 = N.tron(N.ti(R_, .40, .47), c1, tuple(hx(mau) * .15)); c1 = N.tron(N.ti(R_, .17, .20, 1, 0), c1, (.004, .003, .003)); trang = N.tron(N.ti(R_, .6, 1.), tuple(hx('#f6f0e8')), tuple(hx('#b5715c'))); co = N.tron(N.tinh('MULTIPLY', N.ti(R_, .455, .485, 1, 0), truoc), trang, c1); dm = N.ti(N.nut('VectorMath', 1, {0: N.nut('CombineXYZ', 0, {0: s.outputs[0], 1: s.outputs[1]}), 1: (.17, .20, 0)}, operation='DISTANCE'), .075, .10, 1, 0); N.dat('Emission Color', (1., 1., 1.)).dat('Emission Strength', N.tinh('MULTIPLY', dm, truoc)); N.dat('Base Color', co).dat('Coat Weight', .25).dat('Specular IOR Level', .2).dat('Coat Roughness', .02).dat('Subsurface Weight', .1).dat('Subsurface Scale', .003); o.data.materials.append(N.m); n.gan_cung(o, 'head')
    N = Nut('mi', Roughness=.6, Base_Color=(.035, .02, .014)); o = n.luoi('mi', [f'helper-{b}-eyelashes-{i}' for b in 'lr' for i in (2,)]); o.data.materials.append(N.m)
    N = Nut('rang', Roughness=.25, Base_Color=tuple(hx('#cdbd9a'))); o = n.luoi('rang', ['helper-upper-teeth', 'helper-lower-teeth']); o.data.materials.append(N.m); N = Nut('luoi', Roughness=.3, Base_Color=tuple(hx('#8a3f3a'))); o = n.luoi('luoi', 'helper-tongue'); o.data.materials.append(N.m)
def vl_toc(mau, bac=0., nham=.42):
    """Vật liệu sợi: đổi sắc theo từng sợi, có sợi bạc."""
    N = Nut('toc', Roughness=nham); i = N.nut('HairInfo', 'Random'); a = tuple(hx(mau)); c = N.tron(i, tuple(hx(mau) * .55), tuple(np.clip(hx(mau) * 1.7, 0, 1))); c = N.tron(N.tinh('LESS_THAN', N.nut('TexWhiteNoise', 0, {'W': i}, noise_dimensions='1D'), bac), c, tuple(hx('#a9a49b'))) if bac else c; N.dat('Base Color', c).dat('Specular IOR Level', .55).dat('Anisotropic', .5); return N.m
def soi_toc(ten, Q, r0, r1=None, vl=None):
    """Q: (số sợi, số điểm, 3)."""
    n, k = Q.shape[:2]; h = bpy.data.hair_curves.new(ten); h.add_curves([k] * n); h.attributes['position'].data.foreach_set('vector', Q.astype('f4').ravel()) if 'position' in h.attributes else None; t = np.linspace(0, 1, k); r = r0 * (1 - t) ** .6 + (r1 if r1 is not None else r0 * .15) * t; a = h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.tile(r, n).astype('f4')); o = bpy.data.objects.new(ten, h); bpy.context.collection.objects.link(o); 
    if vl: h.materials.append(vl)
    return o
def rai(P, F, mat_do, n, seed=0):
    """Rải n điểm trên lưới tam giác theo mật độ. Trả về điểm, pháp tuyến."""
    g = RS(seed); T = v([(q[0], q[a], q[a + 1]) for q in F for a in range(1, len(q) - 1)]); A, B, C = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; N = np.cross(B - A, C - A); S = np.linalg.norm(N, axis=1); N = N / np.maximum(S[:, None], 1e-12); w = S * mat_do((A + B + C) / 3, N); j = g.choice(len(T), n, p=w / w.sum()); a, b = g.uniform(size=(2, n)); f = a + b > 1; a, b = np.where(f, 1 - a, a), np.where(f, 1 - b, b); return A[j] + (B - A)[j] * a[:, None] + (C - A)[j] * b[:, None], N[j]
def moc_toc(n, vung, so, dai, huong, bk=.00045, mau='#1c1310', bac=0., k=10, xoan=.12, cung=.55, day=.004, seed=1, cum=0, xuong='head', nang=.35, tan=.25, vl=None, tra=False):
    """Tóc hay râu mọc từ da. vung(P, N): mật độ; dai: số hay hàm(P); huong(P, N): hướng chải; cung: giữ hướng chải, nang: rơi theo trọng lực; day: tóc dày cách da; cum: gom thành lọn."""
    F = [[x[0] for x in q] for q in goc()['F']['body']]; F = [q for q in F if n.P[q[0], 2] > n.H['neck_01'].z - .1] if xuong == 'head' else F; g = RS(seed); A, N = rai(n.P, F, vung, so, seed); L = (dai(A) if callable(dai) else np.full(so, float(dai))) * g.uniform(.75, 1.1, so); H = huong(A, N); H = H / np.linalg.norm(H, axis=1, keepdims=True); bv = BVHTree.FromPolygons(n.P.tolist(), F); d = N * (1 - cung) + H * cung + g.normal(size=(so, 3)) * tan * .4; Q = [A - N * .001]; p = A.copy(); ph = g.uniform(0, 6.28, (so, 3)); q0 = g.uniform(.3, 1, so) * day
    for a in range(k - 1):
        t = a / (k - 1); d = d / np.linalg.norm(d, axis=1, keepdims=True); d = d * .62 + H * .38 * cung + [0, 0, -nang * .38 * t]; d = d / np.linalg.norm(d, axis=1, keepdims=True); p = p + (d + xoan * np.sin(ph + a * 1.7)) * (L / (k - 1))[:, None]
        for i in range(so):
            c, m, _, r = bv.find_nearest(p[i]); e = v(p[i]) - v(c); s_ = e @ v(m); y = q0[i] * min(1, 2.5 * t + .2)
            if s_ < y: p[i] += v(m) * (y - s_)
        Q.append(p.copy())
    Q = np.stack(Q, 1)
    if tra: return Q
    if cum:
        c = Q[g.choice(so, cum, replace=False)]; e = ((Q[:, None, 0] - c[None, :, 0]) ** 2).sum(-1).argmin(1); w = (np.linspace(0, 1, k) ** 1.2 * .8)[None, :, None]; Q = Q * (1 - w) + (c[e] + (Q - Q.mean(0)) * 0 + (Q[:, :1] - c[e][:, :1]) * .25) * w
    o = soi_toc('toc', Q, bk, vl=vl or vl_toc(mau, bac)); n.gan_cung(o, xuong); return o
def vung_dau(n, cao_tran=.052, gay=-.075, nhon=True):
    """Vùng da đầu mọc tóc: cao_tran là chân tóc cao hơn mắt bao nhiêu."""
    M = n.moc['mat']; T = n.tam_dau
    def f(P, N): y = P[:, 1] - M[1]; z = P[:, 2] - M[2]; x = abs(P[:, 0]); c = np.interp(y, [.0, .03, .065, .095, .13, .2], [cao_tran, cao_tran - .008, .002, .012, gay * .6, gay]); c = c + 5. * np.clip(x - .012, 0, .05) ** 2 * (y < .06) - .004 * (x < .012) * (y < .03) if nhon else c; return ((z > c) & (P[:, 2] > n.H['neck_01'].z)) * np.clip((z - c) / .006, .25, 1.)
    return f
def vung_rau(n, ma=1., mep=1., co=0.):
    M, C, E = n.moc['mieng'], n.moc['cam'], n.moc['mat']
    def f(P, N):
        x = abs(P[:, 0]); y = P[:, 1]; z = P[:, 2]; mo = ((x / .027) ** 2 + ((z - M[2] - .001) / .0095) ** 2) < 1; tren = np.interp(x, [0, .03, .05, .066, .08], [M[2] - .004, M[2] - .004, M[2] + .004 * ma, M[2] + .030 * ma, E[2] - .004]); ham = (z < tren) & (z > C[2] - .035 - co) & (y < E[1] + .085) & (N[:, 2] > -.97); r = ((z > M[2] + .004) & (z < M[2] + .0165) & (x < .030) & (y < M[1] + .02)) * mep; return (ham * 1. + r) * (~mo) * (P[:, 1] < E[1] + .08)
    return f
def long_may(n, mau='#1c1310', so=650, day=1., bac=0., bk=.00042):
    M = n.moc
    def f(P, N):
        w = 0
        for k, e in ((1, M['l']), (-1, M['r'])): x = (P[:, 0] - e[0]) * k; z = P[:, 2] - e[2] - .0195 - .006 * np.clip(x / .02, -1, 1) + .010 * np.clip((x - .012) / .012, 0, 1); w = w + (x > -.021) * (x < .029) * np.exp(-(z / (.0042 * day * np.interp(x, [-.02, .0, .028], [1.1, 1, .5]))) ** 2) * (P[:, 1] < e[1] + .02)
        return w * (w > .15)
    return moc_toc(n, f, so, .011, lambda P, N: np.c_[np.sign(P[:, 0]), 0 * P[:, 0], .35 - 8 * (abs(P[:, 0]) - .03)], bk, mau, bac, 5, .05, .8, .0012, 3, nang=0, tan=.3)

def khoi_toc(n, ds, mau='#2a1a14', mang=None, ngon=None, min_=.0026, bac=None, xuong='head', nen=(0, .02, .02), ranh=1., lang=3, goc_=.75):
    """Tóc nặn khối kiểu tượng: các lọn to dính liền nhau. ds: [(Q, bán kính, dẹt)] từ moc_toc(tra=True). mang: hàm(P) vùng da đầu lót một lớp mũ tóc, kèm độ dày."""
    vs, fs, ti, c0 = [], [], [], 0; M = 10
    for Q, r0, det in ds:
        t = np.linspace(0, 1, Q.shape[1]); r = r0 * np.interp(t, [0, .25, .6, 1], [goc_, 1, .85, .10])
        for L in Q:
            for _ in range(2): L[1:-1] = (L[:-2] + 2 * L[1:-1] + L[2:]) / 4
            T = np.gradient(L, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); ra = L - n.tam_dau; ra[:, 2] *= .4; ra -= (ra * T).sum(1, keepdims=True) * T; ra /= np.maximum(np.linalg.norm(ra, axis=1, keepdims=True), 1e-9); B = np.cross(T, ra); a = np.linspace(0, 2 * np.pi, M, endpoint=False)
            V_ = L[:, None] + r[:, None, None] * (np.cos(a)[None, :, None] * B[:, None] + det * np.sin(a)[None, :, None] * ra[:, None]); k = len(L); vs.append(V_.reshape(-1, 3)); q = np.arange(k * M).reshape(k, M); A = np.roll(q, -1, 1); fs += np.stack([q[:-1], A[:-1], A[1:], q[1:]], -1).reshape(-1, 4).tolist() if not c0 else (np.stack([q[:-1], A[:-1], A[1:], q[1:]], -1).reshape(-1, 4) + c0).tolist(); fs += [(q[0][::-1] + c0).tolist(), (q[-1] + c0).tolist()]; c0 += k * M
    if mang:
        f, day = mang; F = [[x[0] for x in q] for q in goc()['F']['body']]; N = np.zeros_like(n.P); 
        for q in F: a = np.cross(n.P[q[1]] - n.P[q[0]], n.P[q[2]] - n.P[q[0]]); N[q] += a
        N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12); F = [q for q in F if f(n.P[q].mean(0)[None], N[q].mean(0)[None])[0] > 0]; i = np.unique(v([x for q in F for x in q])); m_ = {a: b for b, a in enumerate(i)}; k = len(i); e = {}
        for q in F:
            q = [m_[x] for x in q]; fs += [[x + c0 for x in q], [x + c0 + k for x in q[::-1]]]
            for a, b in zip(q, q[1:] + q[:1]): e[(a, b)] = 1
        ria = [(a, b) for a, b in e if (b, a) not in e]; fs += [[b + c0, a + c0, a + c0 + k, b + c0 + k] for a, b in ria]
        A = n.P[i].copy(); ke = {}  # mép: vuốt cho mượt, mỏng dần để không ra bậc thang
        for a, b in ria: ke.setdefault(a, []).append(b); ke.setdefault(b, []).append(a)
        b = np.array(list(ke)); nb = np.array([[*ke[x], *ke[x]][:2] for x in ke]); G = np.array(e and list(e))
        for _ in range(14): A[b] = A[b] * .4 + A[nb].mean(1) * .6
        w = np.ones(k); w[b] = 0.
        for _ in range(3): t = np.zeros(k); d_ = np.zeros(k); np.add.at(t, G[:, 0], w[G[:, 1]]); np.add.at(d_, G[:, 0], 1); w = np.where(w > 0, .5 * w + .5 * t / np.maximum(d_, 1), 0)
        w[b] = .18; D = (day(n.P[i]) if callable(day) else np.full(k, day)) * np.sqrt(np.clip(w, 0, 1)); vs += [A + N[i] * D[:, None], A - N[i] * .004]
    me = bpy.data.meshes.new('toc'); me.from_pydata(np.concatenate(vs).tolist(), [], fs); me.update(); o = bpy.data.objects.new('toc', me); bpy.context.collection.objects.link(o)
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = min_; m.use_smooth_shade = True; m = o.modifiers.new('s', 'SMOOTH'); m.iterations = lang; m.factor = .5; dg = bpy.context.evaluated_depsgraph_get(); me2 = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me2
    N = Nut('toc', Roughness=.75); p = N.nut('TexCoord', 3); a = tuple(hx(mau)); h = N.on(p, 95, 3, (1.6, 1.6, .22)); lo = N.nut('NewGeometry', 'Pointiness'); c = N.tron(N.ti(lo, .44, .56), tuple(hx(mau) * .45), tuple(np.clip(hx(mau) * 1.5, 0, 1)))
    if bac: P = np.empty(len(o.data.vertices) * 3, 'f4'); o.data.vertices.foreach_get('co', P); a_ = o.data.attributes.new('bac', 'FLOAT', 'POINT'); a_.data.foreach_set('value', bac(P.reshape(-1, 3)).astype('f4')); c = N.tron(N.ti(N.tinh('ADD', N.tt('bac', 'Fac'), N.tinh('MULTIPLY', N.tinh('SUBTRACT', h, .5), .5)), .35, .65), c, N.tron(N.ti(lo, .44, .56), tuple(hx('#77706a')), tuple(hx('#d2cabd'))))
    if ngon:
        A = np.concatenate([Q.reshape(-1, 3) for Q, _, _ in ds]); g_ = np.concatenate([np.tile(np.linspace(0, 1, Q.shape[1]), len(Q)) for Q, _, _ in ds]); from scipy.spatial import cKDTree; P = np.empty(len(o.data.vertices) * 3, 'f4'); o.data.vertices.foreach_get('co', P); e, j = cKDTree(A).query(P.reshape(-1, 3), 3); o.data.attributes.new('ngon', 'FLOAT', 'POINT').data.foreach_set('value', g_[j].max(1).astype('f4')); c = N.tron(N.ti(N.tt('ngon', 'Fac'), .35, 1.), c, tuple(hx(ngon)))
    N.dat('Base Color', c).dat('Normal', N.go(h, .35 * ranh, .004)).dat('Specular IOR Level', .15); o.data.materials.append(N.m); n.gan_cung(o, xuong); return o

def bui(n, cho, r, mau, vl_day=None, ket=2.2):
    """Búi tóc: mấy lọn cuộn quanh một điểm, buộc dây."""
    c = v(cho); t = np.linspace(0, 1, 26); ds = []
    for k in range(5):
        a = k * 1.2566 + t * ket * 2.2; f = np.pi * (.12 + .76 * t); ds.append(c + r * np.c_[np.sin(f) * np.cos(a), np.sin(f) * np.sin(a), np.cos(f)] * .72)
    return khoi_toc(n, [(v(ds), r * .52, .8)], mau, min_=.002, lang=4)
