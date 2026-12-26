"""Độ kỹ cho mặt tướng dựng từ mẫu hoạ sĩ: lông mi, chân mày, tóc từng sợi; tròng mắt có chiều sâu; lỗ chân lông, vân môi."""
import math
import numpy as np, bpy
from scipy.spatial import cKDTree
import tuong_dem as td, vat_lieu_that as vl
from hinh_khoi import hx
A = lambda *a: np.array(a, float); RS = np.random.RandomState
def dv(x): return x / (np.linalg.norm(x, axis=-1, keepdims=True) + 1e-12)
def soi(Q, r, mau, vat, ten='soi', nhon=.92, goc=.75):
    """Các sợi cùng số điểm: Q (n, k, 3), r bán kính gốc (số hoặc theo sợi), mau (n, 3) hoặc danh sách màu."""
    n, k = Q.shape[:2]; h = bpy.data.hair_curves.new(ten); h.add_curves([k] * n); h.attributes['position'].data.foreach_set('vector', Q.astype('f4').ravel()); t = np.linspace(0, 1, k); a = h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', (np.broadcast_to(r, n)[:, None] * (1 - nhon * t ** 2.2)).astype('f4').ravel())
    if isinstance(mau, (list, tuple)): g = RS(n); mau = np.array([hx(m) for m in mau])[g.randint(0, len(mau), n)] * g.uniform(.7, 1.25, (n, 1))
    a = h.attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([np.clip(mau[:, None] * (goc + (1.12 - goc) * t)[None, :, None], 0, 1), np.ones((n, k, 1))], -1).astype('f4').ravel()); h.materials.append(vat); o = bpy.data.objects.new(ten, h); bpy.context.scene.collection.objects.link(o); return o
def _tho(m, o, uv=None):
    """Lưới đã tạo dáng, kèm hướng thớ theo UV cho từng tam giác."""
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); d = e.to_mesh(); d.calc_loop_triangles(); n = len(d.vertices); P = np.empty(n * 3, 'f4'); d.vertices.foreach_get('co', P); P = P.reshape(-1, 3); k = len(d.loop_triangles); T = np.empty(k * 3, 'i4'); d.loop_triangles.foreach_get('vertices', T); L = np.empty(k * 3, 'i4'); d.loop_triangles.foreach_get('loops', L); T, L = T.reshape(-1, 3), L.reshape(-1, 3); G = None
    if uv: q = np.empty(len(d.loops) * 2, 'f4'); d.uv_layers[uv].data.foreach_get('uv', q); q = q.reshape(-1, 2)[L]; a, b = P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]; u, v = q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]; D = u[:, 0] * v[:, 1] - v[:, 0] * u[:, 1]; D = np.where(np.abs(D) < 1e-14, 1e-14, D)[:, None]; G = dv((a * v[:, :1] - b * u[:, :1]) * -np.sign(D)), dv((a * v[:, 1:] - b * u[:, 1:]) * np.sign(D))
    M = np.array(o.matrix_world); e.to_mesh_clear(); P = P @ M[:3, :3].T + M[:3, 3]; N = dv(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])); return P, T, N, G
def vien_mi(m, n=60, tren=True):
    """Đường viền mí của từng mắt, từ khoé trong ra khoé ngoài, đo trên lưới đầu đã tạo nét mặt."""
    P, T, N = m.luoi(m.o('head')); q = m.p['FK-Head'].matrix @ m.p['FK-Head'].bone.matrix_local.inverted(); R = np.array(q.to_3x3()); f, u = R @ A(0, -1, 0), R @ A(0, 0, 1); ra = {}
    for X, s in (('L', 1), ('R', -1)):
        c = np.array(m.p['MSTR-Eye.' + X].matrix.translation); x = R @ A(s, 0, 0); d = P - c; r = np.linalg.norm(d, axis=1); k = (r < .060) & (d @ f > .004); d, p = d[k], P[k]; g = np.arctan2(d @ u, d @ x); w = np.arctan2(np.hypot(d @ x, d @ u), d @ f); L = []
        for y in (np.linspace(np.pi * .93, -.02, 26) if tren else np.linspace(-np.pi * .93, -.02, 26)): i = np.where(np.abs(np.angle(np.exp(1j * (g - y)))) < .10)[0]; L.append(p[i[np.argsort(w[i])[:3]]].mean(0))
        L = np.array(L) - c; gy = np.linspace(-1, 1, len(L)); L = np.stack([np.polyval(np.polyfit(gy, L[:, j], 5), gy) for j in range(3)], -1); L = c + L * 1.012 + f * .0012  # trơn hẳn, nằm sát ngoài mí
        ra[X] = td.cong(L, n), c, f, u, x
    return ra
def long_mi(m, mau='#1d0f0a', dai=.0088, so=130, vien=1., r=.00050):
    vt = vl.toc('mi', .45, .02); k = vl._Cay('mi_vien'); td.VL['mi_vien'] = k.dat(Base_Color=vl.rgba(mau), Roughness=.6)
    for h, (X, (L, c, f, u, x)) in enumerate(vien_mi(m).items()):
        t0 = np.linspace(0, 1, len(L)); goc = L + dv(L - c) * .0006 + f * .0004; goc = goc + np.outer(np.clip((t0 - .86) / .14, 0, 1) ** 2, (x * .0035 + u * .0022) * float(vien > .8)); g = RS(3 + h); t = np.sort(g.uniform(.10, 1, so)); a = np.stack([np.interp(t, t0, goc[:, j]) for j in range(3)], -1); T = t[:, None]; ra = dv(a - c); ngang = x * (1.9 * (T - .38)); tren = u * (.85 - .35 * T); chum = np.round(t * 30) / 30 - t; d = dv(ra * .55 + f * .35 + ngang + tren + x * chum[:, None] * 5); d = dv(d); Ld = dai * np.interp(t, [0, .3, .75, 1], [.45, .85, 1.15, .95]) * g.uniform(.75, 1.1, so); z = np.linspace(0, 1, 8)[None, :, None]; cong = dv(u + f * .1)[None, None] * Ld[:, None, None] * .45 * z ** 2.1; soi(a[:, None] + d[:, None] * Ld[:, None, None] * z + cong, r, [mau], vt, 'mi_tren', .85, .9)
        td.ong_cong(goc, vien * np.interp(t0, [0, .15, .75, .9, 1], [.0004, .0010, .0016, .0016, .0003]), mau, 'mi_vien')
    for X, (L, c, f, u, x) in (vien_mi(m, tren=False).items() if vien > .8 else ()):
        g = RS(9); t = np.sort(g.uniform(.35, .98, 34)); a = np.stack([np.interp(t, np.linspace(0, 1, len(L)), L[:, j]) for j in range(3)], -1); d = dv(dv(a - c) * .5 + f * .3 - u * .6 + x * (t - .3)[:, None]); z = np.linspace(0, 1, 6)[None, :, None]; soi(a[:, None] + d[:, None] * (dai * .36 * g.uniform(.7, 1.1, 34))[:, None, None] * z, r * .6, [mau], vt, 'mi_duoi', .85, .9)
    if m.ten == 'rain': bpy.data.objects.remove(m.o('eyelashes'))
def long_may(m, mau=('#2b150c', '#3d2012', '#221009'), n=1100, dai=.0100, r=.00036):
    o = m.o('eyebrows'); P, T, N = m.luoi(o); hd = m.luoi(m.o('head')); kd = cKDTree(hd[0]); g = RS(4); p, h = td.rai(P, T, n * 4, 5); y = A(0, -1, 0); mt = (np.array(m.p['MSTR-Eye.L'].matrix.translation) + np.array(m.p['MSTR-Eye.R'].matrix.translation)) / 2; ng = dv(np.array(m.p['MSTR-Eye.L'].matrix.translation) - np.array(m.p['MSTR-Eye.R'].matrix.translation)); tren = dv(np.cross(ng, y)) * -1; tren = tren * np.sign(tren[2]); x = (p - mt) @ ng; p = p[(h @ y > -.25)][:n * 2]; x = (p - mt) @ ng; s = np.sign(x)[:, None]; i = kd.query(p)[1]; nm = hd[2][i]; p = p - nm * ((p - hd[0][i]) * nm).sum(1)[:, None] - nm * .0006
    xa = np.abs(x); k = np.clip((xa - xa.min()) / (xa.max() - xa.min()), 0, 1)[:, None]; giua = np.zeros(len(p))
    for S in (1, -1):
        q = np.where(np.sign(x) == S)[0]; z = p[q] @ tren; c = np.polyfit(k[q, 0], z, 2); giua[q] = (z - np.polyval(c, k[q, 0])) / .007
    d = dv(ng * s * (.35 + .95 * k) + tren * (.50 - .90 * k) - tren * np.clip(giua, -1, 1)[:, None] * .55 + g.normal(size=p.shape) * .08); d = dv(d - nm * (d * nm).sum(1)[:, None] + nm * .16); L = dai * (.75 + .45 * np.sin(k[:, 0] * 3)) * g.uniform(.7, 1.15, len(p)); u = np.linspace(0, 1, 6)[None, :, None]; Q = p[:, None] + d[:, None] * L[:, None, None] * u - nm[:, None] * L[:, None, None] * .13 * u ** 2; soi(Q, r, list(mau), vl.toc('may_', .5, .0), 'may', .8, .85); bpy.data.objects.remove(o)
def soi_toc(m, ten, mau, vat, n=16000, dai=.055, truc=0, r=.00030, dao=1, bay=.10):
    """Rải sợi thật bám theo thớ của khối tóc gốc."""
    P, T, N, G = _tho(m, m.o(ten) if isinstance(ten, str) else ten, 'UVMap'); Gt = G[truc] * dao; c = P[T].mean(1); kd = cKDTree(c); g = RS(8); f = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1); i = g.choice(len(T), n, p=f / f.sum()); u, v = g.uniform(size=(2, n)); q = u + v > 1; u[q], v[q] = 1 - u[q], 1 - v[q]; p = P[T[i, 0]] + (P[T[i, 1]] - P[T[i, 0]]) * u[:, None] + (P[T[i, 2]] - P[T[i, 0]]) * v[:, None]; k = 9; L = dai * g.uniform(.5, 1.2, n); Q = [p]; lech = np.abs(g.normal(0, .0009, n)) + .0003; tb = g.uniform(size=n) < bay; d = Gt[i]
    for j in range(k - 1): e, i = kd.query(p, 4); w = Gt[i]; w = w * np.sign((w * d[:, None]).sum(-1))[..., None]; d = dv(w.mean(1) + d * .8); p = p + d * (L / (k - 1))[:, None]; e, i1 = kd.query(p); nm = N[i1]; h = ((p - c[i1]) * nm).sum(1); xa = np.where(tb, .004 * (j / k) ** 2, 0) + lech; p = p - nm * (h - xa)[:, None] * (np.abs(h) < .02)[:, None]; Q.append(p)
    return soi(np.stack(Q, 1), r, list(mau), vat, 'soi_' + ten, .8, .8)
def soi_lon(L, vat, day=5200, r=.00030):
    """Sợi thật phủ dọc các lọn. L: danh sách (đường giữa q, B, N, bề rộng w, bẹp, màu gốc, màu ngọn)."""
    Qs, C = [], []; g = RS(6); tong = sum(x[3].max() for x in L)
    for q, B, N, w, bep, c0, c1 in L:
        n = max(8, int(day * w.max() / tong)); K = 24; t = np.linspace(0, 1, K); a0 = g.uniform(0, .22, n) * (g.uniform(size=n) < .6); a1 = g.uniform(.72, 1.03, n); s = a0[:, None] + (a1 - a0)[:, None] * t; th = g.uniform(0, 6.283, n)[:, None] + g.normal(0, .5, n)[:, None] * t; z = np.linspace(0, 1, len(q)); I = lambda M: np.stack([np.interp(s, z, M[:, j]) for j in range(3)], -1); W = np.interp(s, z, w); loi = 1.02 + np.abs(g.normal(0, .10, n))[:, None] + (g.uniform(size=n) < .12)[:, None] * t * .9; W2 = np.maximum(W, .0022 * s); ngoai = np.clip(s - 1, 0, 1)[..., None] * (q[-1] - q[-3]) * 14
        Qs.append(I(q) + ngoai + (W2 * loi * np.cos(th))[..., None] * I(B) + (W2 * loi * np.sin(th) * bep)[..., None] * I(N)); C.append((hx(c0) * .35 + hx(c1) * .65) * g.uniform(.55, 1.45, (n, 1)))
    return soi(np.concatenate(Qs), r, np.concatenate(C), vat, 'soi_lon', .8, .35)
def mat_sau(m, mau=('#5a2c08', '#d98a1e', '#ffd36a'), R=.0150, tam=(.0470, 1.4740)):
    """Tròng mắt có sợi toả tròn, viền sẫm, đáy sáng, mi đổ bóng phía trên; giác mạc trong và bóng."""
    o = m.o('eyes')
    for q in [q for q in o.modifiers if q.type == 'SUBSURF']:  # chia nhỏ sẵn để viền tròng và con ngươi tròn đều
        o.animation_data_clear(); o.data.shape_keys and o.shape_key_clear(); q.show_viewport = True; q.levels = q.render_levels = 2; o.hide_set(False); o.hide_viewport = False
        with bpy.context.temp_override(object=o, active_object=o): bpy.ops.object.modifier_apply(modifier=q.name)
    n = len(o.data.vertices); P = np.empty(n * 3, 'f4'); o.data.vertices.foreach_get('co', P); P = P.reshape(-1, 3); S = np.where(P[:, :1] > 0, 1, -1); tam = A(tam[0], 0, tam[1]); q = np.c_[np.abs(P[:, 0]) - tam[0], P[:, 1], P[:, 2] - tam[2]]; vl.gan(o, nghi=q); M = o.material_slots[0].material; t = M.node_tree; b = next(x for x in t.nodes if x.type == 'BSDF_PRINCIPLED')
    s = vl._Cay.__new__(vl._Cay); s.m, s.t, s.b = M, t, b; s.nghi = s.tt('nghi', 1); sp = s.nut('SeparateXYZ', [s.nghi]); x, y, z = sp.outputs; r = s.toan('DIVIDE', s.toan('SQRT', s.toan('ADD', s.toan('MULTIPLY', x, x), s.toan('MULTIPLY', z, z))), R); ph = s.toan('ARCTAN2', z, x); v = s.nut('CombineXYZ', [s.toan('COSINE', ph), s.toan('SINE', ph), s.toan('MULTIPLY', r, .12)]).outputs[0]
    nz = lambda co, d: s.nut('TexNoise', {'Vector': v, 'Scale': co, 'Detail': d, 'Roughness': .6}).outputs[0]; f1, f2 = nz(9., 4.), nz(24., 3.); soi_ = s.toan('ADD', s.toan('MULTIPLY', f1, .55), s.toan('MULTIPLY', f2, .45)); c = s.tron(s.doi(soi_, .36, .62, 0., 1.), vl.rgba(mau[0]), vl.rgba(mau[1])); vanh = s.toan('SUBTRACT', 1., s.toan('MULTIPLY', s.toan('ABSOLUTE', s.toan('SUBTRACT', s.toan('ADD', r, s.toan('MULTIPLY', f2, .10)), .60)), 7.)); c = s.tron(s.toan('MULTIPLY', s.toan('MAXIMUM', vanh, 0.), .55), c, vl.rgba(mau[2]))
    day = s.doi(s.toan('DIVIDE', z, R), -.95, .55, 1.55, .42); c = s.nhan(c, day); c = s.nhan(c, s.doi(r, .74, 1.0, 1., .10)); dt = s.doi(r, .40, .45, 0., 1.); c = s.nhan(c, dt); trang = s.tron(s.doi(s.noise(170., 4), .60, .74, 0., .16), (.86, .84, .83, 1), (.80, .42, .36, 1)); trang = s.nhan(trang, s.doi(r, 1.0, 2.0, 1., .72)); c = s.tron(s.doi(r, .965, 1.02, 0., 1.), c, trang); truoc = s.toan('LESS_THAN', y, 9.)
    s.noi(c, b.inputs['Base Color'])
    for k_ in ('Specular IOR Level', 'Roughness', 'Specular Tint', 'Normal'): [t.links.remove(l) for l in list(b.inputs[k_].links)]
    b.inputs['Specular Tint'].default_value = (1, 1, 1, 1); b.inputs['Roughness'].default_value = .32; b.inputs['Specular IOR Level'].default_value = .3; s.noi(s.go(soi_, .35, .0012), b.inputs['Normal'])
    M = m.o('eye_cornea' if m.ten == 'rain' else 'eye_corneas').material_slots[0].material; t = M.node_tree; nd = t.nodes; out = next(x for x in nd if x.type == 'OUTPUT_MATERIAL'); tr = nd.new('ShaderNodeBsdfTransparent'); gl = nd.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .035; gl.inputs['Color'].default_value = (1, 1, 1, 1); fr = nd.new('ShaderNodeFresnel'); fr.inputs[0].default_value = 1.42; mx = nd.new('ShaderNodeMixShader'); t.links.new(fr.outputs[0], mx.inputs[0]); t.links.new(tr.outputs[0], mx.inputs[1]); t.links.new(gl.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], out.inputs['Surface'])
def da_ky(m, moi=((0, 1.389), (.034, .0125)), do=.55, mau_moi='#c4564a', gia=0., mat_=(.041, 1.6225)):
    """Lỗ chân lông, vân da, vân môi dọc, môi ẩm. Gọi sau da_mat."""
    for M in {q.material for x in ('head', 'body') for q in m.o(x).material_slots}:
        t = M.node_tree
        for b in [x for x in t.nodes if x.type == 'BSDF_PRINCIPLED']:
            s = vl._Cay.__new__(vl._Cay); s.m, s.t, s.b = M, t, b; s.nghi = s.tt('nghi', 1); x, y, z = s.nut('SeparateXYZ', [s.nghi]).outputs; (cx, cz), (rx, rz) = moi; e = s.toan('ADD', s.toan('POWER', s.toan('DIVIDE', s.toan('SUBTRACT', x, cx), rx), 2.), s.toan('POWER', s.toan('DIVIDE', s.toan('SUBTRACT', z, cz), rz), 2.)); mm = s.toan('MULTIPLY', s.doi(e, .75, 1.15, 1., 0.), s.toan('LESS_THAN', y, -.11))
            if m.ten == 'snow': mm = s.doi(s.tt('moi', 2), .25, .75, 0., 1.)
            lo = s.doi(s.nut('TexVoronoi', {'Vector': s.nghi, 'Scale': 620.}).outputs[0], .0, .55, 0., 1.); min_ = s.noise(950., 3); lon = s.noise(60., 4); van = s.nut('Mapping', {'Vector': s.nghi, 'Scale': (1100., 60., 130.)}).outputs[0]; van = s.nut('TexNoise', {'Vector': van, 'Scale': 1., 'Detail': 3.}).outputs[0]; ngoai = s.toan('SUBTRACT', 1., mm); cao = s.toan('ADD', s.toan('MULTIPLY', ngoai, s.toan('ADD', s.toan('MULTIPLY', lo, .6), s.toan('MULTIPLY', min_, .5))), s.toan('MULTIPLY', mm, s.toan('MULTIPLY', van, 2.6)))
            nn = None; tham = 1.
            if gia:  # nếp trán, chân chim, bọng mắt
                ax = s.toan('ABSOLUTE', x); n1 = s.noise(28., 2); zz = s.toan('ADD', z, s.toan('MULTIPLY', n1, .010)); vung = s.toan('MULTIPLY', s.toan('MULTIPLY', s.doi(z, mat_[1] + .052, mat_[1] + .062, 0., 1.), s.doi(z, mat_[1] + .105, mat_[1] + .125, 1., 0.)), s.doi(ax, .055, .085, 1., 0.)); tran = s.toan('MULTIPLY', vung, s.toan('POWER', s.toan('ABSOLUTE', s.toan('COSINE', s.toan('MULTIPLY', zz, 3.1416 / .0145))), 14.))
                dx, dz = s.toan('SUBTRACT', ax, mat_[0] + .026), s.toan('SUBTRACT', z, mat_[1] - .002); go_ = s.toan('ARCTAN2', dz, dx); rr = s.toan('SQRT', s.toan('ADD', s.toan('MULTIPLY', dx, dx), s.toan('MULTIPLY', dz, dz))); chim = s.toan('MULTIPLY', s.toan('MULTIPLY', s.doi(rr, .006, .012, 0., 1.), s.doi(rr, .022, .036, 1., 0.)), s.toan('MULTIPLY', s.doi(s.toan('ABSOLUTE', go_), .75, 1.0, 1., 0.), s.toan('POWER', s.toan('ABSOLUTE', s.toan('COSINE', s.toan('ADD', s.toan('MULTIPLY', go_, 5.5), s.toan('MULTIPLY', n1, 2.)))), 12.)))
                bong = s.toan('SQRT', s.toan('ADD', s.toan('POWER', s.toan('DIVIDE', s.toan('SUBTRACT', ax, mat_[0]), .030), 2.), s.toan('POWER', s.toan('DIVIDE', s.toan('SUBTRACT', z, mat_[1] - .012), .026), 2.))); bong = s.toan('MULTIPLY', s.toan('LESS_THAN', z, mat_[1] - .014), s.toan('SUBTRACT', 1., s.toan('MINIMUM', s.toan('MULTIPLY', s.toan('ABSOLUTE', s.toan('SUBTRACT', bong, 1.)), 7.), 1.))); nep = s.toan('MULTIPLY', s.toan('LESS_THAN', y, -.02), s.toan('ADD', s.toan('ADD', tran, chim), s.toan('MULTIPLY', bong, .7))); nn = s.go(s.toan('MULTIPLY', nep, -1.), min(1., .9 * gia), .0045); tham = s.toan('SUBTRACT', 1., s.toan('MULTIPLY', nep, .28 * gia))
            s.noi(s.go(cao, .30, .0009, nn), b.inputs['Normal']); i = b.inputs['Base Color']; c = i.links[0].from_socket; c = s.nhan(c, s.doi(lon, .3, .7, .93, 1.06)); c = s.nhan(c, s.doi(lo, 0., .5, .90, 1.02)); c = s.tron(s.toan('MULTIPLY', mm, do), c, vl.rgba(mau_moi)); c = s.nhan(c, s.nut('CombineColor', [tham] * 3).outputs[0]) if gia else c; c = s.nhan(c, s.tron(mm, (1, 1, 1, 1), s.nut('CombineColor', [s.doi(van, .3, .7, .80, 1.10)] * 3).outputs[0])); s.noi(c, i); j = b.inputs['Roughness']; ro = j.links[0].from_socket if j.links else j.default_value; s.noi(s.toan('MULTIPLY', ro, s.toan('SUBTRACT', s.doi(min_, .3, .7, .92, 1.12), s.toan('MULTIPLY', mm, .32))), j)
