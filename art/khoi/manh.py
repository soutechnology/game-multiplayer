"""Chất mãnh tướng, dùng chung cho mọi tướng: đầu nhỏ trên cổ to, mắt nhỏ dưới gờ mày nặng, hàm vuông, da dãi nắng, nắng xiên gắt."""
import math, numpy as np, bpy
from mathutils import Vector
import vat_lieu_that as vl
A = lambda *a: np.array(a, float)
bam = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
MAT = dict(snow=(A(.0410, -.0995, 1.6225), .74), rain=(A(.0470, -.0895, 1.4735), .80))  # tâm mắt, độ thu
DAU = dict(snow=.87, rain=.90)
def _nan(o, f):
    """Nắn lưới ở dáng nghỉ, cộng cùng độ dời vào mọi nét mặt có sẵn."""
    D = o.data; n = len(D.vertices); P = np.empty(n * 3); D.vertices.foreach_get('co', P); P = P.reshape(-1, 3); d = f(P.copy()) - P
    if D.shape_keys:
        for k in D.shape_keys.key_blocks: q = np.empty(n * 3); k.data.foreach_get('co', q); k.data.foreach_set('co', (q.reshape(-1, 3) + d).ravel())
    D.vertices.foreach_set('co', (P + d).ravel()); D.update()
def _diem(o): P = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', P); return P.reshape(-1, 3)
def _mep(o):
    """Số thứ tự các đỉnh nằm trên mép hở của lưới."""
    e = {}
    for f in o.data.polygons:
        for k in f.edge_keys: e[k] = e.get(k, 0) + 1
    return np.array(sorted({i for k, c in e.items() if c == 1 for i in k}))
def goc(m): return _diem(m.o('head')), _diem(m.o('body'))
def khop(m, g, ao='shirt'):
    """Kéo mép da đầu của thân theo mép lưới mặt đã nắn cho khít thái dương; ép thân lọt dưới áo cho da khỏi lòi ra."""
    from scipy.spatial import cKDTree
    b = m.o('body'); h = _mep(m.o('head')); d, j = cKDTree(g[1]).query(g[0][h]); q = d < 1e-3; h, j = h[q], j[q]
    if len(h):
        L = (_diem(m.o('head'))[h] - g[0][h]) - (_diem(b)[j] - g[1][j]); d, i = cKDTree(g[1][j]).query(g[1], 4); w = 1 / (d + 1e-5) ** 2; dd = (L[i] * w[..., None]).sum(1) / w.sum(1)[:, None] * (1 - bam(0, .05, d[:, 0]))[:, None]; _nan(b, lambda P: P + dd)
    o = m.o(ao)
    if not o: return
    S = _diem(o); N = np.empty(len(S) * 3); o.data.vertices.foreach_get('normal', N); N = N.reshape(-1, 3); cay, mep = cKDTree(S), cKDTree(S[_mep(o)]); tran = 1.42 if m.ten == 'snow' else 1.28
    for x in ('body', 'head'):  # da ngực thuộc lưới đầu, da vai thuộc lưới thân
        P = _diem(m.o(x)); d, i = cay.query(P, 3); n = N[i].mean(1); Nd = np.empty(len(P) * 3); m.o(x).data.vertices.foreach_get('normal', Nd); n = n * np.where((n * Nd.reshape(-1, 3)).sum(1) < 0, -1, 1)[:, None]; k = np.clip(((P - S[i].mean(1)) * n).sum(1) + .009, 0, .035) * bam(.003, .020, mep.query(P)[0]) * (d[:, 0] < .035) * (P[:, 2] < tran); _nan(m.o(x), lambda P: P - n * k[:, None])
def tron_so(m, lan=60):
    """Vuốt phẳng gờ da đầu vốn giấu dưới tóc, dùng cho tướng cạo đầu."""
    o = m.o('head'); P = _diem(o); Q = P.copy(); E = np.array([e.vertices[:] for e in o.data.edges]); n = np.bincount(E.ravel(), minlength=len(P))[:, None]; w = bam(1.662, 1.690, P[:, 2]) * bam(.03, .0, P[:, 1]); w[_mep(o)] = 0
    for _ in range(lan): T = np.zeros_like(Q); np.add.at(T, E[:, 0], Q[E[:, 1]]); np.add.at(T, E[:, 1], Q[E[:, 0]]); Q += (T / n - Q) * w[:, None] * .6
    _nan(o, lambda P_: Q)
def mat_nho(m, thu=None):
    """Thu cả cụm mắt (tròng, mí, mi) về tâm mắt; càng xa mắt càng ít đổi."""
    c, s = MAT[m.ten]; s = thu or s
    def f(P):
        for k in (1, -1): t = c * A(k, 1, 1); d = P - t; r = np.linalg.norm(d, axis=1); g = (P[:, 0] * k > 0) * (1 - s) * (1 - bam(.040, .078, r)); P = P - d * g[:, None]
        return P
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name.startswith('GEO-' + m.ten) and any(k in o.name for k in ('eye', 'head')) and 'helper' not in o.name and 'hair' not in o.name: _nan(o, f)
    return s
def mat_du(m, co=1.24, may=1., ham=1., hop_=1., cam=1., xeo=1.):
    """Khối mặt rắn: gờ mày nhô và hạ, sống mũi cao, gò má nổi, má hóp, góc hàm vuông; cổ to."""
    nu = m.ten == 'rain'; dz, dy = (.1485, .007) if nu else (0., 0.); h = .45 if nu else 1.
    def f(P):
        x, y, z = P.T.copy(); y = y + dy; z = z + dz; ax, sx = np.abs(x), np.sign(x); X, Y, Z = x.copy(), y.copy(), z.copy(); tr = bam(-.06, -.11, y); G = lambda a, b, ra, rb: np.exp(-((ax - a) / ra) ** 2 - ((z - b) / rb) ** 2)
        g = G(.034, 1.660, .034, .013) * tr; Y -= .0095 * may * h * g; Z -= .0060 * may * h * g  # gờ mày
        if not nu: g = bam(1.632, 1.648, z) * bam(1.700, 1.680, z) * tr * bam(.092, .078, ax); Z -= xeo * g * .0115 * np.clip(1 - ax / .052, -.5, 1)  # đầu mày chúi, đuôi mày xếch
        g = G(0, 1.655, .012, .016) * tr; Y -= .004 * may * h * g; g = G(0, 1.618, .011, .020) * tr; Y -= .007 * h * g; X -= x * .20 * h * g  # ấn đường, sống mũi
        g = G(.078, 1.592, .024, .013) * bam(-.01, -.06, y); X += sx * .0055 * h * g; Y -= .0050 * h * g  # gò má
        g = G(.074, 1.548, .022, .020) * bam(-.01, -.06, y); X -= sx * .0090 * hop_ * h * g; Y += .0070 * hop_ * h * g  # má hóp
        g = G(.074, 1.500, .030, .018) * bam(.05, .0, y); X += sx * .0110 * ham * h * g; Z -= .004 * ham * h * g  # góc hàm
        g = G(0, 1.482, .036, .016) * tr; Y -= .0060 * cam * h * g; X += x * .16 * ham * h * g  # cằm vuông
        k = 1 + (co - 1) * bam(1.500, 1.455, z); cy = .012; X = X * k; Y = cy + (Y - cy) * k
        return np.c_[X, Y - dy, Z - dz]
    for x in ('head', 'eyebrows'): _nan(m.o(x), f)
def dau_nho(m, k=None): m.p['FK-Head'].scale = (k or DAU[m.ten],) * 3; m.cap()
def da(m, bui=.30, tuoi=.7, gian=.8, seo=()):
    """Da người dãi nắng: ít xuyên sáng, loang màu, khe tối, bụi đất, nếp cau giữa mày, rãnh cạnh mũi, sẹo. Gọi sau da_ky.
    seo: [(x, z, dài, nghiêng)] theo toạ độ nghỉ của mẫu nam."""
    dz = .1485 if m.ten == 'rain' else 0.
    for M in {q.material for x in ('head', 'body') for q in m.o(x).material_slots}:
        t = M.node_tree
        for b in [q for q in t.nodes if q.type == 'BSDF_PRINCIPLED']:
            s = vl._Cay.__new__(vl._Cay); s.m, s.t, s.b = M, t, b; s.nghi = s.tt('nghi', 1); T = s.toan; x, y, z = s.nut('SeparateXYZ', [s.nghi]).outputs; z = T('ADD', z, dz); ax = T('ABSOLUTE', x); i = b.inputs['Base Color']; c = i.links[0].from_socket if i.links else tuple(i.default_value); tim = lambda w, c, k: s.tron(w, c, s.nhan(c, (*k, 1)))
            c = tim(s.doi(s.noise(14., 6), .34, .68, 0., .50), c, (.74, .56, .48)); c = tim(s.doi(s.noise(130., 4), .60, .74, 0., .34 * tuoi), c, (.48, .36, .30)); ao = s.nut('AmbientOcclusion', {'Distance': .030}).outputs['AO']; c = tim(s.doi(ao, .30, .92, .80, 0.), c, (.40, .29, .24)); vet = s.doi(s.noise(24., 8), .56, .74, 0., bui); c = s.tron(vet, c, (.075, .050, .030, 1))
            mat = T('LESS_THAN', y, -.09); duong = lambda d, r: s.doi(T('ABSOLUTE', d), 0., r, 1., 0.); doan = lambda v, a, b, e: T('MULTIPLY', s.doi(v, a, a + e, 0., 1.), s.doi(v, b - e, b, 1., 0.))
            g1 = T('MULTIPLY', duong(T('SUBTRACT', ax, T('ADD', .0085, T('MULTIPLY', T('SUBTRACT', z, 1.655), .16))), .0050), doan(z, 1.644, 1.674, .014)); g2 = T('MULTIPLY', duong(T('SUBTRACT', ax, T('ADD', .031, T('MULTIPLY', T('SUBTRACT', 1.582, z), .42))), .0052), doan(z, 1.532, 1.588, .016)); nep = T('MULTIPLY', mat, T('ADD', g1, T('MULTIPLY', g2, .75))); nep = T('MULTIPLY', nep, gian)
            for sx, sz, dai, ng in seo:
                ca, sa = math.cos(ng), math.sin(ng); u = T('ADD', T('MULTIPLY', T('SUBTRACT', x, sx), ca), T('MULTIPLY', T('SUBTRACT', z, sz), sa)); v = T('SUBTRACT', T('MULTIPLY', T('SUBTRACT', z, sz), ca), T('MULTIPLY', T('SUBTRACT', x, sx), sa)); v = T('ADD', v, T('MULTIPLY', T('SUBTRACT', s.noise(90., 3), .5), .006)); k = T('MULTIPLY', T('MULTIPLY', mat, duong(v, .0032)), doan(u, -dai / 2, dai / 2, dai * .2)); c = s.tron(T('MULTIPLY', k, .75), c, (.50, .20, .15, 1)); nep = T('ADD', nep, T('MULTIPLY', k, .8))
            c = tim(T('MULTIPLY', nep, .38), c, (.42, .26, .20)); j = b.inputs['Normal']; truoc = j.links[0].from_socket if j.links else None; n = s.go(T('MULTIPLY', nep, -1.), .8, .0045, truoc); n = s.go(s.noise(55., 6), .16 * tuoi, .003, n); s.noi(n, j); s.noi(c, i)
            j = b.inputs['Roughness']; r = j.links[0].from_socket if j.links else j.default_value; s.noi(T('MINIMUM', T('ADD', T('MULTIPLY', r, 1.12), T('ADD', s.doi(s.noise(18., 5), .3, .7, -.03, .10), T('MULTIPLY', vet, .5))), .95), j)
            for ten, v in (('Subsurface Weight', .07), ('Coat Weight', 0.), ('Sheen Weight', 0.)):
                j = b.inputs[ten]; [t.links.remove(k) for k in list(j.links)]; j.default_value = v
def sang(s):
    """Nắng xiên gắt, hai viền sau lưng, rất ít sáng bù; màu kiểu phim."""
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = -.22; b = s.world.node_tree.nodes['Background']; b.inputs[0].default_value = (.50, .58, .74, 1); b.inputs[1].default_value = .20
    for p, e, z, k in (((-2.1, -2.3, 2.7), 210, .28, (1, .86, .68)), ((2.2, -2.4, 1.2), 16, 1.6, (.72, .82, 1)), ((1.9, 1.7, 2.2), 230, .5, (.62, .78, 1)), ((-1.9, 1.6, 1.8), 150, .5, (1, .66, .38))):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = z; l.color = k; o = bpy.data.objects.new('l', l); o.location = p; o.rotation_euler = (Vector((0, 0, 1.1)) - o.location).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
