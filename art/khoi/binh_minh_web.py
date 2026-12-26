"""Cảnh ban ngày của trang giới thiệu: triều rút để lộ con đường đá dẫn vào thành phố dưới biển.
python binh_minh_web.py chup <tệp .exr> <rộng> <mẫu>
python binh_minh_web.py hoan <tệp .exr> <tên ra>

Ra ba tệp: <tên>.webp là hình (trời để trống, trang web tự vẽ trời và mây);
<tên>_so.png có đỏ là độ cao (CAO0..CAO1), lục là độ gần (GAN / số mét), lam là chỗ có hình;
<tên>_dong.png có đỏ là thác nước, lục là thứ đung đưa theo gió, lam là chỗ phát sáng.
Máy quay nằm ngang nên trang web dời máy, hạ máy và đổ nước vào cảnh chỉ bằng phép chia."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy
from mathutils import Vector, Matrix
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, median_filter
from hinh_khoi import hx, nhieu
RS = np.random.RandomState
CAO0, CAO1, GAN = -3., 7., 5.
MAY = dict(p=(0, -14., 3.2), rong=1.10, tile=16 / 9, chan=.62)
PHE = ('#3fa065', '#7d5fc7', '#2b8fd0', '#dd4668', '#f0ae22')
VL, LUOI = {}, {}
THAC, GIO, SANG = 1, 2, 3  # chỉ số vật liệu cho tệp _dong

def vl(ten, mau, nham=.7, kim=0., kieu='', so=0, phat=0.):
    """kieu: 'da' đá xây có mạch, rêu và ướt ở chân; 'ngoi' mái ngói; '' trơn có vân nhẹ."""
    if ten in VL: return VL[ten]
    m = bpy.data.materials.new(ten); VL[ten] = m; m.use_nodes = True; m.pass_index = so; t = m.node_tree; N, K = t.nodes.new, t.links.new; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = nham; b.inputs['Metallic'].default_value = kim
    def nut(l, *v, **p):
        n = N(l); [setattr(n, a, q) for a, q in p.items()]
        for i, q in enumerate(v):
            if q is None: continue
            if isinstance(q, bpy.types.NodeSocket): K(q, n.inputs[i])
            else: n.inputs[i].default_value = q
        return n
    toan = lambda op, a, b_=0., kep=False: nut('ShaderNodeMath', a, b_, operation=op, use_clamp=kep).outputs[0]
    def tron(f, a, c, kieu_='MIX'):
        n = N('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = kieu_
        for i, q in ((0, f), (6, a), (7, c)):
            if isinstance(q, bpy.types.NodeSocket): K(q, n.inputs[i])
            else: n.inputs[i].default_value = (*hx(q), 1) if isinstance(q, str) else q
        return n.outputs[2]
    g = N('ShaderNodeNewGeometry'); P = g.outputs['Position']; van = nut('ShaderNodeTexNoise', P, None, .9, 6.).outputs[0]; min_ = nut('ShaderNodeTexNoise', P, None, 5., 5.).outputs[0]
    c = tron(toan('MULTIPLY_ADD', van, 1.0), mau, mau); sang = toan('ADD', toan('MULTIPLY', van, .9), toan('MULTIPLY', min_, .5)); xam = nut('ShaderNodeCombineColor', sang, sang, sang).outputs[0]; c = tron(.75 if kieu else .3, mau, xam, 'OVERLAY')
    if kieu in ('da', 'ngoi'):
        p = nut('ShaderNodeSeparateXYZ', P); bv = nut('ShaderNodeBevel', .07 if kieu == 'da' else .04, samples=3); goc = toan('SUBTRACT', 1., nut('ShaderNodeVectorMath', bv.outputs[0], g.outputs['True Normal'], operation='DOT_PRODUCT').outputs['Value']); canh_ = toan('MULTIPLY', goc, 5., True); no = bv.outputs[0]
        if kieu == 'da':
            e = nut('ShaderNodeCombineXYZ', toan('ADD', p.outputs[0], toan('MULTIPLY', p.outputs[1], .9)), p.outputs[2], 0.).outputs[0]; k = N('ShaderNodeTexBrick'); K(e, k.inputs[0]); k.inputs['Scale'].default_value = 1.; k.inputs['Mortar Size'].default_value = .022; k.inputs['Mortar Smooth'].default_value = .5; k.inputs['Brick Width'].default_value = 1.05; k.inputs['Row Height'].default_value = .46; k.inputs[1].default_value = (.42, .42, .42, 1); k.inputs[2].default_value = (.62, .62, .62, 1); k.inputs[3].default_value = (.2, .17, .16, 1)
            c = tron(.75, c, k.outputs[0], 'OVERLAY'); bp = nut('ShaderNodeBump', .55, .05); K(toan('SUBTRACT', toan('MULTIPLY', min_, .35), k.outputs[1]), bp.inputs['Height']); K(no, bp.inputs['Normal']); no = bp.outputs[0]
            reu = toan('SUBTRACT', 1.25, toan('ADD', toan('MULTIPLY', p.outputs[2], .42), toan('MULTIPLY', van, .9)), True); c = tron(toan('MULTIPLY', reu, .95, True), c, '#2f7f5e'); uot = toan('MULTIPLY', toan('SUBTRACT', .55, p.outputs[2]), 1.4, True); c = tron(toan('MULTIPLY', uot, .55), c, '#1c5a5c')
            tren = toan('MULTIPLY', toan('SUBTRACT', nut('ShaderNodeSeparateXYZ', g.outputs['Normal']).outputs[2], .7), 3., True); c = tron(toan('MULTIPLY', tren, toan('MULTIPLY', toan('SUBTRACT', van, .50), 6., True)), c, '#6fae3a')
        else:
            s = nut('ShaderNodeTexWave', P, 1.6, .4, wave_type='BANDS', bands_direction='Z').outputs[1]; bp = nut('ShaderNodeBump', .7, .08); K(s, bp.inputs['Height']); K(no, bp.inputs['Normal']); no = bp.outputs[0]; c = tron(.45, c, nut('ShaderNodeCombineColor', s, s, s).outputs[0], 'OVERLAY')
        c = tron(toan('MULTIPLY', canh_, .45), c, '#ffe9bd'); K(no, b.inputs['Normal'])
    if kieu == 'xuong':
        mp = nut('ShaderNodeMapping', P); mp.inputs['Scale'].default_value = (3.2, 3.2, .45); v = nut('ShaderNodeTexNoise', mp.outputs[0], None, 1.6, 7.).outputs[0]; z = nut('ShaderNodeSeparateXYZ', P).outputs[2]; c = tron(toan('MULTIPLY', toan('SUBTRACT', .47, v), 7., True), c, '#6e5436'); c = tron(toan('MULTIPLY', toan('SUBTRACT', toan('MULTIPLY', van, 5.), toan('ADD', z, .4)), .5, True), c, '#3f7d58'); bp = nut('ShaderNodeBump', .8, .10); K(v, bp.inputs['Height']); K(bp.outputs[0], b.inputs['Normal'])
    K(c, b.inputs['Base Color'])
    if phat: K(c, b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = phat
    return m

# ---- khối cơ bản, dùng chung lưới
def _luoi(k):
    if k in LUOI: return LUOI[k]
    o = bpy.ops.mesh; l = k[0]
    if l == 'hop': o.primitive_cube_add(size=1)
    elif l == 'tru': o.primitive_cone_add(vertices=k[1], radius1=1, radius2=k[2], depth=1)
    elif l == 'cau': o.primitive_ico_sphere_add(subdivisions=k[1], radius=1)
    v = bpy.context.object; m = v.data; bpy.data.objects.remove(v)
    if l == 'cau' or (l == 'tru' and k[1] > 8): m.polygons.foreach_set('use_smooth', np.ones(len(m.polygons), bool)); m.set_sharp_from_angle(angle=.9) if l == 'tru' else None
    LUOI[k] = m; return m
def vat(k, p, s, m, xoay=(0, 0, 0)):
    d = LUOI.get((k, m.name))
    if d is None: d = _luoi(k).copy(); d.materials.clear(); d.materials.append(m); LUOI[(k, m.name)] = d
    o = bpy.data.objects.new('v', d); o.location = p; o.scale = s; o.rotation_euler = xoay; bpy.context.collection.objects.link(o); return o
def hop(x, y, z, w, d, h, m, xoay=0.): return vat(('hop',), (x, y, z + h / 2), (w, d, h), m, (0, 0, xoay))
def tru(x, y, z, r, h, m, canh=24, dau=1.): return vat(('tru', canh, dau), (x, y, z + h / 2), (r, r, h), m, (0, 0, math.pi / canh))
def cau(x, y, z, r, m, k=3): return vat(('cau', k), (x, y, z), (r, r, r) if np.isscalar(r) else r, m)
def luoi(v, f, m, muot=True):
    d = bpy.data.meshes.new('l'); d.from_pydata([], [], []); v = np.asarray(v, 'f4'); f = np.asarray(f, 'i4'); n = f.shape[1]; d.vertices.add(len(v)); d.vertices.foreach_set('co', v.ravel()); d.loops.add(f.size); d.loops.foreach_set('vertex_index', f.ravel()); d.polygons.add(len(f)); d.polygons.foreach_set('loop_start', np.arange(len(f), dtype='i4') * n); d.update(calc_edges=True); d.polygons.foreach_set('use_smooth', np.full(len(f), muot)); d.materials.append(m); o = bpy.data.objects.new('l', d); bpy.context.collection.objects.link(o); return o
def ong(q, r, m, k=14):
    """Ống thuôn theo đường gấp khúc q."""
    q = np.asarray(q, float); r = np.broadcast_to(r, len(q)); t = np.gradient(q, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; u = np.cross(t, [0.3, 1, .1]); u /= np.linalg.norm(u, axis=1, keepdims=True) + 1e-9; w = np.cross(t, u); a = np.linspace(0, 2 * np.pi, k, endpoint=False); V = (q[:, None] + r[:, None, None] * (np.cos(a)[None, :, None] * u[:, None] + np.sin(a)[None, :, None] * w[:, None])).reshape(-1, 3)
    i = np.arange(len(q) - 1)[:, None] * k; j = np.arange(k)[None]; e = (j + 1) % k; return luoi(V, np.stack([i + j, i + e, i + k + e, i + k + j], -1).reshape(-1, 4), m)
def cong(P, n):
    P = np.array(P, float); t = np.linspace(0, 1, n)[:, None]; k = len(P) - 1
    from math import comb
    return sum(comb(k, i) * (1 - t) ** (k - i) * t ** i * P[i] for i in range(k + 1))

# ---- địa hình
def do_cao(x, y):
    q = np.stack([x, y, 0 * x], -1).reshape(-1, 3); n1 = nhieu(q, .10, 3).reshape(x.shape); n2 = nhieu(q, .35, 5).reshape(x.shape); n3 = nhieu(q, 1.3, 7).reshape(x.shape)
    z = -1.5 - .5 * n1 + .22 * n2 + .05 * n3; z = z - np.clip((np.abs(x) - 4) / 9, 0, 1) * 1.2
    giua = np.clip(1.6 - np.abs(x) / 5.5 + .25 * n2, 0, 1); z = z + giua * 1.05  # doi cát hai bên đường
    pho = np.clip((y - 24) / 5, 0, 1) * np.clip((24 - np.abs(x + 1)) / 5 + .4 * n2, 0, 1) * np.clip((64 - y) / 6, 0, 1); z = z * (1 - pho) + (.45 + .15 * n2) * pho
    def vach(d, H, bac=3):  # d dương là vào trong vách
        d = d + 1.6 * n1 + .9 * n2; k = np.clip(d / 5.5, 0, 1) * bac; b = np.floor(k) + np.clip((k % 1) * 3.2, 0, 1); return np.minimum(b / bac, 1) * H
    trai = vach(-x - 13.5 - np.clip(y - 13, 0, 60) * .42 - np.clip(9 - y, 0, 30) * 1.4, 8.5 + 5 * np.clip((y - 16) / 22, 0, 1) + 1.2 * n1)
    phai = vach(x - 15.0 - np.clip(y - 17, 0, 60) * .40 - np.clip(13 - y, 0, 30) * 1.3, 6.5 + 4 * np.clip((y - 20) / 22, 0, 1) + 1.2 * n1)
    xa = np.clip((y - 74) / 30, 0, 1) * np.clip((np.abs(x + 4) - 20) / 30, 0, 1) * (20 + 12 * n1 + 4 * n2)
    truoc = np.clip((np.abs(x + .3) - 5.6 - .5 * n2 + np.clip(y + 7.6, -9, 9) * 1.1) / .7, 0, 1) * np.clip((-5.4 - y) * 1.2, 0, 1) * (3.0 + .16 * n2)
    v = np.maximum(np.maximum(trai, phai), np.maximum(xa, truoc)); return np.maximum(z, z * (v < .05) + v - .4 * (v > 0) + .12 * n3 * (v > .3)), v
def dia_hinh():
    n, m = 1100, 900; u = np.linspace(-1, 1, n); x = np.sign(u) * (np.abs(u) * 26 + np.abs(u) ** 4 * 90); y = -12.5 + np.linspace(0, 1, m) ** 1.9 * 150; X, Y = np.meshgrid(x, y, indexing='ij'); Z, _ = do_cao(X, Y); i = np.arange(n * m).reshape(n, m)
    t = vl('dat', '#c9a56a'); e = t.node_tree; N, K = e.nodes.new, e.links.new; b = e.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .85
    g = N('ShaderNodeNewGeometry'); s = N('ShaderNodeSeparateXYZ'); K(g.outputs['Position'], s.inputs[0]); no = N('ShaderNodeSeparateXYZ'); K(g.outputs['Normal'], no.inputs[0]); nz = N('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = .7; nz.inputs['Detail'].default_value = 9; K(g.outputs['Position'], nz.inputs[0]); mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.8, .8, .28); K(g.outputs['Position'], mp.inputs[0]); vd = N('ShaderNodeTexVoronoi'); vd.feature = 'DISTANCE_TO_EDGE'; vd.inputs['Scale'].default_value = .9; K(mp.outputs[0], vd.inputs['Vector'])
    def R(a, lo, hi, f0=0., f1=1.): r = N('ShaderNodeMapRange'); K(a, r.inputs[0]); [setattr(r.inputs[j + 1], 'default_value', v) for j, v in enumerate((lo, hi, f0, f1))]; return r.outputs[0]
    def T(f, a, c, k='MIX'):
        r = N('ShaderNodeMix'); r.data_type = 'RGBA'; r.blend_type = k
        for j, v in ((0, f), (6, a), (7, c)):
            if isinstance(v, bpy.types.NodeSocket): K(v, r.inputs[j])
            else: r.inputs[j].default_value = (*hx(v), 1) if isinstance(v, str) else v
        return r.outputs[2]
    def M(op, a, c):
        r = N('ShaderNodeMath'); r.operation = op
        for j, v in ((0, a), (1, c)):
            if isinstance(v, bpy.types.NodeSocket): K(v, r.inputs[j])
            else: r.inputs[j].default_value = v
        return r.outputs[0]
    z = M('ADD', s.outputs[2], M('MULTIPLY', M('SUBTRACT', nz.outputs[0], .5), 1.6)); da = T(R(vd.outputs[0], 0, .16), '#6d5a58', T(R(nz.outputs[0], .35, .68), '#a98f7a', '#d8bf9c')); da = T(R(z, 1.9, .3), da, '#3d6b62'); co = T(R(nz.outputs[0], .36, .66), '#4f9a2f', '#a6cc46'); cat = T(R(z, -.9, .5), '#7fb8a0', T(R(nz.outputs[0], .35, .65), '#e3c284', '#f4dda6')); phang = R(no.outputs[2], .62, .80); cao = R(z, 1.5, 2.0); c = T(phang, da, T(cao, cat, co)); K(c, b.inputs['Base Color'])
    bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = .6; bp.inputs['Distance'].default_value = .25; K(M('ADD', R(vd.outputs[0], 0, .2), nz.outputs[0]), bp.inputs['Height']); K(bp.outputs[0], b.inputs['Normal'])
    luoi(np.stack([X, Y, Z], -1).reshape(-1, 3), np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4), t)
def dat(x, y): return float(do_cao(np.array([[x]], float), np.array([[y]], float))[0][0, 0])

# ---- công trình
def chop(x, y, z, r, h, m, ten='vang'):  # mái chóp cong có chóp vàng
    t = np.linspace(0, 1, 12); k = 28; a = np.linspace(0, 2 * np.pi, k, endpoint=False); R = r * ((1 - t) ** 1.45 * .95 + .05 * (1 - t)) + .02; Z = z + h * t; V = np.stack([x + R[:, None] * np.cos(a), y + R[:, None] * np.sin(a), np.repeat(Z[:, None], k, 1)], -1).reshape(-1, 3); i = np.arange(11)[:, None] * k; j = np.arange(k)[None]; e = (j + 1) % k; luoi(V, np.stack([i + j, i + e, i + k + e, i + k + j], -1).reshape(-1, 4), m)
    V_ = VL['vang']; tru(x, y, z - .10, r * 1.04, .16, V_, 28); tru(x, y, z + h - .1, .06 * r + .03, .5 * r + .2, V_, 12, .2); cau(x, y, z + h + .12, .13 * r + .05, V_)
def thap(x, y, z, r, h, mai, cua=True, s=0):
    D = VL['da']; V_ = VL['vang']; tru(x, y, z - 1, r * 1.22, 1.6, D, 32); tru(x, y, z + .5, r * 1.02, h - .5, D, 32, .88)
    for f in (.42, .80): tru(x, y, z + h * f, r * (1.06 - .12 * f), .14, V_, 32)
    tru(x, y, z + h - .1, r * 1.16, .34, D, 32, 1.05); [vat(('hop',), (x + math.cos(a) * r * 1.12, y + math.sin(a) * r * 1.12, z + h + .38), (.22 * r, .30 * r, .34), D, (0, 0, a)) for a in np.linspace(0, 6.283, 12, endpoint=False)]
    tru(x, y, z + h + .2, r * .74, r * .9, D, 24); chop(x, y, z + h + r * 1.05, r * 1.04, r * 2.1, mai)
    if cua:
        for f, w in ((.22, .30), (.60, .22)): 
            for g in (-1.57, -2.5, -.64): vat(('cau', 3), (x + math.cos(g) * r * .93, y + math.sin(g) * r * .93, z + h * f + .2), (w * r, .14 * r, w * 1.9 * r), VL['toi'], (0, 0, g + 1.57))
def co(x, y, z, cao, rong, dai, m, lech=0.):
    """Cờ đuôi nheo bay ngang."""
    tru(x, y, z, .05 + .012 * cao, cao, VL['go'], 10); cau(x, y, z + cao + .05, .11 + .015 * cao, VL['vang']); n, k = 26, 10; u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, k), indexing='ij'); du = 1 - .34 * (1 - np.abs(2 * v - 1)) * (u > .0) * u ** 6; X = x + dai * u * du; Z = z + cao - .1 - rong * v * (1 - .18 * u) - .25 * dai * u ** 2 * .3; Y = y - .16 * dai * u * np.sin(u * 7 + lech) - .1 * u; i = np.arange(n * k).reshape(n, k); o = luoi(np.stack([X, Y, Z], -1).reshape(-1, 3), np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4), m); return o
def cay_co(x, y, z, k, s):  # cây cọ
    r = RS(s); L = 3.2 * k; a = r.uniform(0, 6.28); q = cong([(x, y, z - .3), (x + .1 * L * math.cos(a), y, z + L * .5), (x + .32 * L * math.cos(a), y + .1 * L * math.sin(a), z + L)], 14); ong(q, np.linspace(.17, .09, 14) * k * (1 + .10 * (np.arange(14) % 2)), VL['than'], 10); p = q[-1]
    for j in range(11):
        b = j * .571 + r.uniform(-.2, .2); D = np.array([math.cos(b), math.sin(b), 0]); l = r.uniform(1.4, 1.9) * k; t = np.linspace(0, 1, 9)[:, None]; g = p + D * l * t + np.array([0, 0, 1]) * (.55 * l * t - .95 * l * t ** 2); w = (.30 * k * np.sin(np.pi * np.clip(t * .94 + .06, 0, 1)) ** .7); S = np.array([-D[1], D[0], 0]); V = np.stack([g - S * w - [0, 0, .12 * k] * np.ones_like(t), g + [0, 0, .06 * k] * np.ones_like(t), g + S * w - [0, 0, .12 * k] * np.ones_like(t)], 1).reshape(-1, 3); i = np.arange(8)[:, None] * 3; luoi(V, np.concatenate([i + [0, 3, 4, 1], i + [1, 4, 5, 2]]), VL['la' if j % 3 else 'la2'])
    for j in range(3): cau(p[0] + .12 * k * math.cos(j * 2), p[1] - .12 * k, p[2] - .12 * k, .10 * k, VL['than'], 2)
def tan(x, y, z, k, s):  # cây tròn nhiều tán
    r = RS(s); tru(x, y, z - .2, .12 * k, 1.2 * k, VL['than'], 8, .7)
    for j in range(7): a = r.uniform(0, 6.28); d = r.uniform(.1, .65) * k; cum(x + d * math.cos(a), y + d * math.sin(a), z + r.uniform(1.0, 1.9) * k, r.uniform(.42, .72) * k, VL['la' if j % 2 else 'la2'], s * 7 + j)
def cum(x, y, z, r, m, s):
    k = ('la', s % 5, m.name)
    if k not in LUOI:
        e = RS(s); n = 420; p = e.normal(size=(n, 3)); p /= np.linalg.norm(p, axis=1, keepdims=True); p *= e.uniform(.72, 1.05, (n, 1)); a = e.normal(size=(n, 3)); a = np.cross(p, a); a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(p, a) + p * .5; w = .15; V = np.stack([p - a * w, p - b * w * 1.3, p + a * w, p + b * w * 1.5], 1).reshape(-1, 3); i = np.arange(n)[:, None] * 4; o = luoi(V, i + [0, 1, 2, 3], m); LUOI[k] = o.data; bpy.data.objects.remove(o)
    o = bpy.data.objects.new('c', LUOI[k]); o.location = (x, y, z); o.scale = (r, r, r * .85); o.rotation_euler = (0, 0, s); bpy.context.collection.objects.link(o); cau(x, y, z, (r * .78, r * .78, r * .66), m, 2)
def san_ho(x, y, z, k, m, s):
    r = RS(s)
    def nhanh(p, d, l, w, b):
        q = p + d * l; ong([p, (p + q) / 2 + r.normal(size=3) * .05 * l, q], [w, w * .85, w * .72], m, 8); cau(*q, w * .8, m, 2)
        if b: [nhanh(q, (lambda e: e / np.linalg.norm(e))(d + r.normal(size=3) * .55 + [0, 0, .25]), l * .74, w * .72, b - 1) for _ in range(3 if b > 1 else 2)]
    for _ in range(3): nhanh(np.array([x, y, z - .05]), (lambda e: e / np.linalg.norm(e))(np.array([0, 0, 1.]) + r.normal(size=3) * .45), .42 * k, .085 * k, 3)
def quat(x, y, z, k, m, s):  # san hô quạt
    r = RS(s); n = 24; a = np.linspace(-1.1, 1.1, n); R = np.linspace(.05, 1, 9); V = [(x + k * q * math.sin(b), y + .07 * k * math.sin(b * 5 + q * 4), z + k * q * math.cos(b) * (1 + .06 * math.sin(b * 11))) for b in a for q in R]; i = np.arange(n * 9).reshape(n, 9); o = luoi(V, np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4), m); o.rotation_euler = (0, 0, 0); return o
def duoi_ca(x, y, z, k):
    """Đuôi cá voi vàng dựng trên nóc đền."""
    t = np.linspace(-1, 1, 41); m = 9; ngon = np.abs(t); tren = 1.25 + .75 * ngon ** 1.3 - .55 * np.exp(-(ngon / .10) ** 2); duoi = .72 + 1.02 * ngon ** 1.55; tren = np.where(ngon > .97, duoi + .02, np.maximum(tren, duoi + .02)); u = np.linspace(0, 1, m); X = np.repeat(t[:, None] * 1.75, m, 1); Z = duoi[:, None] + (tren - duoi)[:, None] * u; day = .17 * np.sin(np.pi * u)[None] * (1 - .75 * ngon[:, None]) + .012; P = np.concatenate([np.stack([X, -day, Z], -1), np.stack([X, day, Z], -1)[:, ::-1]], 1); n = 2 * m; i = np.arange(40)[:, None] * n; j = np.arange(n)[None]; e = (j + 1) % n; luoi(P.reshape(-1, 3) * k + [x, y, z], np.stack([i + j, i + e, i + n + e, i + n + j], -1).reshape(-1, 4), VL['vang']); ong(np.array([(0, 0, -.1), (0, 0, .5), (0, 0, 1.0)]) * k + [x, y, z], np.array([.34, .20, .22]) * k, VL['vang'], 20)
def cung(x, y, z, w, h, day, m, vien=None):
    """Cửa vòm: hai trụ và một vòng cung xếp đá."""
    r = w / 2
    for s in (-1, 1): hop(x + s * (r + day / 2), y, z, day, day * 1.3, h - r, m); hop(x + s * (r + day / 2), y, z + h - r - .12, day * 1.3, day * 1.6, .22, VL['vang'])
    for i in range(11): a = math.pi * (i + .5) / 11; vat(('hop',), (x + math.cos(a) * (r + day / 2), y, z + h - r + math.sin(a) * (r + day / 2)), (day, day * 1.3, (r + day) * math.pi / 11 * 1.02), m, (0, -a, 0))
def den_tho():
    """Đền bậc thang ở giữa thành phố: năm tầng, hàng cột, cầu thang giữa, cổng sáng, vòm vàng trên đỉnh."""
    D, V_, X = VL['da'], VL['vang'], VL['ngoi0']; x0, y0 = 0, 42.; z = .2; W = 22.; ds = ((22, 2.3), (17.5, 2.2), (13.2, 2.1), (9.2, 2.0)); y_ = y0
    for j, (w, h) in enumerate(ds):
        hop(x0, y_, z - (2 if j == 0 else 0), w, w * .72, h + (2 if j == 0 else 0), D); hop(x0, y_, z + h - .30, w + .5, w * .72 + .5, .32, D); hop(x0, y_, z + h - .42, w + .34, w * .72 + .34, .13, V_); f = y_ - w * .36
        n = int(w / 1.35)
        for i in range(n):  # cột áp tường và ô cửa sáng
            x = x0 + (i + .5 - n / 2) * w / n
            if abs(x) < 2.0 - j * .15: continue
            tru(x, f - .16, z, .19, h - .4, D, 14, .85); hop(x, f - .16, z, .5, .5, .2, D); hop(x, f - .16, z + h - .62, .48, .48, .2, V_)
            if i % 2 == 0 and abs(x + w / n / 2) > 2.2: vat(('cau', 3), (x + w / n / 2, f - .01, z + h * .42), (.27, .10, .58), VL['toi'])
        for s in (-1, 1):  # góc có tháp nhỏ
            if j < 3: xx, yy = x0 + s * (w / 2 - .7), f + .7; tru(xx, yy, z + h, .55, 1.15, D, 20); chop(xx, yy, z + h + 1.15, .78, 1.35, VL['ngoi%d' % (1 + (j + (s > 0) * 2) % 4)])
            [cum(x0 + s * (w / 2 - 1.9 - .7 * i), f + .25, z + h + .15, .34, VL['la' if i % 2 else 'la2'], i + j) for i in range(2)]
        z += h
    top = z; n = 34; fy0, fy1 = y0 - 22 * .36 - 5.0, y0 - 9.2 * .36 - .1
    for i in range(n): t = i / n; hop(x0, fy0 + (fy1 - fy0) * (t + .5 / n) + .4, -.4, 3.4 - .9 * t, (fy1 - fy0) / n + .8, .6 + (top - .1) * (i + 1) / n, D)
    for s in (-1, 1):
        for i in range(6): t = (i + .3) / 6; hop(x0 + s * (2.05 - .45 * t), fy0 + (fy1 - fy0) * t + .6, -.4, .55, 1.0, .6 + top * t + 1.0, D); cau(x0 + s * (2.05 - .45 * t), fy0 + (fy1 - fy0) * t + .6, .2 + top * t + 1.25, .26, V_, 3)
    r = 2.6; [tru(x0 + math.cos(a) * r, y0 + math.sin(a) * r, z, .26, 2.5, D, 14, .9) for a in np.linspace(0, 6.283, 12, endpoint=False) + .26]; tru(x0, y0, z, 1.7, 2.5, VL['toi'], 24); tru(x0, y0, z, r * 1.2, .25, D, 36); tru(x0, y0, z + 2.45, r * 1.2, .4, D, 36); tru(x0, y0, z + 2.8, r * 1.22, .16, V_, 36); chop(x0, y0, z + 2.95, r * 1.18, 2.4, X); duoi_ca(x0, y0, z + 5.0, 1.55)
def duong():
    """Đường đá dẫn từ mép trước vào đền, hai bên có trụ lửa."""
    D = VL['da']; r = RS(4); y = -11.0
    while y < 30:
        d = r.uniform(.8, 1.25); x = -2.0 - r.uniform(0, .25)
        while x < 1.9: w = r.uniform(.75, 1.4); vat(('hop',), (x + w / 2, y + d / 2, -.18 + r.normal() * .025), (w * .955, d * .95, .5), D, (r.normal() * .014, r.normal() * .014, r.normal() * .02)); x += w
        y += d
    for y in (-3.4, 2.2, 8.0, 14.5, 21.5):
        for s in (-1, 1): x = s * 2.75; hop(x, y, -.8, .95, .95, 1.15, D); hop(x, y, .35, .66, .66, 1.35, D); hop(x, y, 1.66, .98, .98, .2, VL['vang']); tru(x, y, 1.84, .26, .34, D, 16, 1.7); [cau(x + .12 * math.cos(q), y + .12 * math.sin(q), 2.12, .15, VL['than'], 2) for q in range(0, 6, 1)]
def xuong_ca():
    X = vl('xuong', '#e4dccb', .6, 0, 'xuong', 0); r = RS(12)
    for i, y in enumerate((-.6, 5.0, 10.8, 17.2)):
        for s in (-1, 1):
            H = (11.5, 11.8, 11.2, 10.2)[i]; W = 7.7 + (.5 if i == 1 else 0); g = {(1, 1): .60, (3, -1): .70}.get((i, s), 1.); q = cong([(s * W * .86, y + .5, -2.2), (s * W * 1.22, y, H * .30), (s * W * 1.08, y - .2, H * .92), (s * W * .42, y - .4, H * 1.04)], 80)[:int(80 * g)]; t = np.linspace(0, g, len(q)); b = .52 * (1 - .74 * t) * (1 + .05 * np.sin(t * 31 + i)); b[-2:] *= (.8, .4); ong(q, b, X, 22)
            for j in range(4): a = r.uniform(0, 6.28); (san_ho if j % 2 else quat)(q[4][0] + math.cos(a) * .9, y - .5 + math.sin(a) * .5, dat(q[4][0], y) + (.0 if j % 2 else .1), r.uniform(.8, 1.4), VL['sh%d' % r.randint(0, 4)], i * 10 + j + (s > 0) * 5)
            for j in range(5): k = r.randint(8, 34); p = q[k] - [0, b[k] * .8, 0]; L = r.uniform(.5, 1.5); ong(cong([p, p - [.1, .1, L * .5], p + [r.normal() * .2, -.05, -L]], 8), np.linspace(.05, .015, 8), VL['rong'], 6)
def thuyen(x, y, z, k, xoay, m):
    """Thuyền buồm mũi cong đang đậu."""
    n, e = 22, 11; t = np.linspace(-1, 1, n); a = np.linspace(0, np.pi, e); W = .95 * (1 - np.abs(t) ** 2.6) ** .7 + .03; Z0 = .55 + .75 * np.abs(t) ** 2.8; V = np.stack([np.repeat(t[:, None] * 2.9, e, 1) * (1 + .08 * np.sin(a)[None] * 0), W[:, None] * np.cos(a), Z0[:, None] - (Z0[:, None] + .35) * np.sin(a) ** .8 * (1 - .35 * np.abs(t[:, None]) ** 3)], -1).reshape(-1, 3); i = np.arange(n * e).reshape(n, e); ds = [luoi(V, np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4), VL['go'])]
    for s in (0, e - 1): ds.append(ong(V.reshape(n, e, 3)[:, s] + [0, 0, .04], .07, VL['vang'], 8))
    ds += [tru(.1, 0, 0, .09, 4.6, VL['go'], 10), cau(.1, 0, 4.65, .14, VL['vang']), vat(('hop',), (0, 0, .42), (4.2, 1.35, .08), VL['than'])]
    u, v = np.meshgrid(np.linspace(-1, 1, 14), np.linspace(0, 1, 14), indexing='ij'); X = .1 + .85 * np.sin(np.pi * np.clip(v * .9 + .05, 0, 1)) * (1 - .3 * u ** 2); Y = u * (1.35 + .25 * v); S = luoi(np.stack([X, Y, 4.25 - 2.9 * v + .12 * u ** 2], -1).reshape(-1, 3), np.stack([(j := np.arange(196).reshape(14, 14))[:-1, :-1], j[1:, :-1], j[1:, 1:], j[:-1, 1:]], -1).reshape(-1, 4), m); ds.append(S); [ds.append(ong([(.1, -1.5, h), (.1, 1.5, h)], .05, VL['go'], 8)) for h in (4.3, 1.4)]
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(xoay), 4, 'Z') @ Matrix.Scale(k, 4)
    for o in ds: bpy.context.view_layer.update() if False else None; o.matrix_world = M @ (Matrix.Translation(o.location) @ o.rotation_euler.to_matrix().to_4x4() @ Matrix.Diagonal((*o.scale, 1)))
def nha(x, y, z, k, m, s):  # nhà nhỏ mái chóp bốn góc
    a = RS(s).uniform(-.3, .3); hop(x, y, z - .6, 1.5 * k, 1.4 * k, 1.9 * k, VL['da'], a); vat(('tru', 4, .02), (x, y, z + 1.3 * k + .6 * k), (1.42 * k, 1.42 * k, 1.35 * k), m, (0, 0, a + math.pi / 4)); hop(x, y, z + 1.22 * k, 1.75 * k, 1.65 * k, .1 * k, VL['vang'], a); vat(('cau', 3), (x, y - .72 * k, z + .55 * k), (.2 * k, .07 * k, .36 * k), VL['toi'])
def canh():
    vl('da', '#cdbb98', .72, 0, 'da'); vl('vang', '#ffb52a', .25, .85); vl('den', '#ff9a2e', .5, 0, '', SANG, 1.5); vl('toi', '#17364a', .25); vl('go', '#8a4f28', .6); vl('than', '#a87a4c', .8); vl('la', '#4f9d2c', .6, 0, '', GIO); vl('la2', '#8cc63a', .6, 0, '', GIO); vl('rong', '#2f8a5a', .6, 0, '', GIO)
    for i, m in enumerate(('#0f7f8f', '#b8432c', '#0f7f8f', '#1c6a94', '#b8432c')): vl('ngoi%d' % i, m, .42, 0, 'ngoi')
    for i, m in enumerate(PHE): vl('co%d' % i, m, .75, 0, '', GIO)
    for i, m in enumerate(('#ff6f61', '#ff9d3c', '#e85aa0', '#9a6bff')): vl('sh%d' % i, m, .5)
    vl('thac', '#9fe4f2', .3, 0, '', THAC, .15)
    dia_hinh(); den_tho(); duong(); xuong_ca(); r = RS(9)
    for i, (x, y, R, h) in enumerate(((-10.8, 31, 1.15, 5.6), (10.6, 31.5, 1.2, 6.2), (-15.5, 36, 1.4, 8.6), (15.6, 37, 1.45, 9.4), (-19.5, 45, 1.6, 9.0), (20.5, 47, 1.7, 11.2), (-13.5, 52, 1.6, 12.6), (13, 54, 1.6, 13.4), (-6.6, 29.0, .8, 3.4), (6.6, 29.0, .8, 3.4))): thap(x, y, dat(x, y), R, h, VL['ngoi%d' % (i % 5)], s=i)
    for i, (x, y) in enumerate(((-8.6, 28.2), (-12.8, 28.8), (8.8, 28), (12.9, 29), (-17.6, 31.5), (17.8, 33), (-13, 33.5), (13.4, 34), (-21, 39), (21.6, 41), (-9.8, 27), (4.9, 27.6), (-5.0, 27.4))): nha(x, y, dat(x, y), r.uniform(.8, 1.15), VL['ngoi%d' % (i * 2 % 5)], i)
    for s in (-1, 1): cung(s * 13.2, 34, 3.2, 2.6, 2.2, .5, VL['da']); hop(s * 13.2, 34, 2.4, 5, .9, .9, VL['da'])
    for d in (-1, 1):  # hai trụ cổng thành có cờ
        x = d * 6.3; hop(x, 25.5, -.5, 2.0, 2.0, 1.7, VL['da']); hop(x, 25.5, 1.2, 1.35, 1.35, 4.2, VL['da']); hop(x, 25.5, 3.6, 1.55, 1.55, .2, VL['vang']); hop(x, 25.5, 5.3, 1.8, 1.8, .45, VL['da']); hop(x, 25.5, 5.72, 1.5, 1.5, .12, VL['vang']); co(x, 25.5, 5.8, 2.6, 1.0, 1.8, VL['co%d' % (3 if d < 0 else 2)], d)
    # hải đăng trên vách phải, làng nhỏ trên vách trái
    x, y = 18.6, 19.5; z = dat(x, y); thap(x, y, z, 1.25, 6.4, VL['ngoi3'], s=3); 
    for i, (x, y) in enumerate(((-16.4, 14.6), (-18.6, 17), (-17.8, 20.5), (16.4, 17.4), (20.6, 23), (-21, 25))): nha(x, y, dat(x, y) + .1, 1.05, VL['ngoi%d' % (i % 5)], i + 30)
    for i in range(150):
        x, y = r.uniform(-38, 38), r.uniform(10, 70); z = dat(x, y)
        if z > 3.2: (cay_co if i % 3 == 0 else tan)(x, y, z - .1, r.uniform(.8, 1.5), i)
    for i, (x, y, k) in enumerate(((-12.2, 27.2, .9), (11.2, 27.0, .95), (-7.3, 26.6, .8), (7.4, 26.4, .85), (-16, 28.5, 1.), (16.4, 29.6, 1.))): cay_co(x, y, dat(x, y), k, i + 400)
    # nước biển còn đọng trên đền đổ xuống từng tầng, hai bên cầu thang
    for d in (-1, 1):
        for x, w, mat, z0, z1 in ((4.3, 1.5, 13.2, 4.7, 6.8), (4.9, 2.1, 17.5, 2.5, 4.7), (5.6, 2.8, 22., -.3, 2.5)):
            f = 42. - mat * .36; q = cong([(0, f + 1.6, z1 + .10), (0, f - .1, z1 + .14), (0, f - .75, z1 - .1), (0, f - .8, z0)], 26); a = np.linspace(-1, 1, 25); W = w * np.linspace(.9, 1.08, 26); V = np.stack([d * x + W[:, None] * a, q[:, 1:2] - .10 * np.cos(a * 17 + x)[None], np.repeat(q[:, 2:3], 25, 1)], -1).reshape(-1, 3); i = np.arange(26 * 25).reshape(26, 25); luoi(V, np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4), VL['thac'])
    for i, (x, y, k, a, m) in enumerate(((-10.2, 15.5, 1.15, 24, 3), (11.4, 12.5, 1.2, 160, 2), (13.8, 24, 1.1, 200, 4), (-6.2, 21.5, .85, -20, 0))): thuyen(x, y, -.10, k, a, VL['co%d' % m])
    # san hô, đá, sao biển ở bãi cạn hai bên đường
    for i in range(70):
        s = (-1) ** i; x = s * r.uniform(3.4, 8.6); y = r.uniform(-5.5, 23); z = dat(x, y); m = VL['sh%d' % r.randint(0, 4)]; k = r.uniform(.45, 1.15)
        if i % 3 == 0: quat(x, y, z - .05, k, m, i)
        elif i % 3 == 1: san_ho(x, y, z, k, m, i)
        else: o = vat(('hop',), (x, y, z + .1), (k, k * .8, k * .7), VL['da'], (r.normal() * .3, r.normal() * .3, r.uniform(0, 3)))
    # hai mỏm đá sát máy: cờ lớn, bụi cây, san hô
    for i, (x, y, h, m, l) in enumerate(((-7.3, -6.7, 4.3, 3, 1.9), (7.0, -6.9, 4.0, 4, 1.75))): co(x, y, dat(x, y) - .2, h, 1.15, l, VL['co%d' % m], i * 2)
    for i in range(34): s = (-1) ** i; x = s * r.uniform(5.6, 8.2); y = r.uniform(-8.8, -6.2); z = dat(x, y); z > 1.5 and cum(x, y, z + .05, r.uniform(.14, .34), VL['la' if i % 3 else 'la2'], i)

def den(huong, manh, mau, goc, bong=True):
    l = bpy.data.lights.new('d', 'SUN'); l.energy = manh; l.color = mau; l.angle = math.radians(goc); l.use_shadow = bong; o = bpy.data.objects.new('d', l); bpy.context.collection.objects.link(o); o.rotation_euler = (-Vector(huong)).to_track_quat('-Z', 'Y').to_euler()
def chup(ra, w, mau):
    M = MAY; bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = mau; c.use_denoising = True; c.use_adaptive_sampling = True; c.adaptive_threshold = .04; c.max_bounces = 3; c.diffuse_bounces = 2; s.render.film_transparent = True; s.render.resolution_x, s.render.resolution_y = w, round(w / M['tile']); s.view_settings.view_transform = 'Standard'
    b = bpy.data.worlds.new('t'); s.world = b; b.use_nodes = True; b = b.node_tree.nodes['Background']; b.inputs[0].default_value = (.34, .58, 1, 1); b.inputs[1].default_value = .62
    canh(); den((.85, -.95, .85), 4.2, (1, .82, .56), 1.5); den((-.6, 1.0, .6), 1.5, (1, .80, .62), 6, False)
    m = bpy.data.cameras.new('m'); o = bpy.data.objects.new('m', m); bpy.context.collection.objects.link(o); s.camera = o; o.location = M['p']; o.rotation_euler = (math.pi / 2, 0, 0); m.sensor_fit = 'HORIZONTAL'; m.sensor_width = 36; m.lens = 36 / M['rong']; m.shift_y = (M['chan'] - .5) / M['tile']; m.clip_end = 600
    L = bpy.context.view_layer; L.use_pass_position = L.use_pass_z = L.use_pass_material_index = True; i = s.render.image_settings
    if hasattr(i, 'media_type'): i.media_type = 'MULTI_LAYER_IMAGE'
    i.file_format = 'OPEN_EXR_MULTILAYER'; i.color_depth = '32'; s.render.filepath = ra; bpy.ops.render.render(write_still=True)
def hoan(f, ra):
    import OpenEXR; L = {}
    for p in OpenEXR.File(f, separate_channels=True).parts:
        for q, v in p.channels.items(): L['.'.join(q.split('.')[-2:])] = v.pixels.astype('f4')
    A = L['Combined.A'].clip(0, 1); m = np.stack([L['Combined.' + q] for q in 'RGB'], -1) / np.maximum(A, 1e-4)[..., None]; H, W = A.shape; k = W / 1600; G = lambda a, s: np.stack([gaussian_filter(a[..., i], s) for i in range(3)], -1); co = A > .5
    c = np.clip(m * 1.02, 0, 8); c = np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055); c = c / (1 + .22 * np.clip(c - .72, 0, 9)); l = c.mean(-1, keepdims=True); c = l + (c - l) * 1.20; e = c.clip(0, 1); c = c * .7 + e * e * (3 - 2 * e) * .3; c = c + (c - G(c, 1.4 * k)) * .35
    z = L['Position.Y'] - MAY['p'][1]; su = np.where(co, 1 - np.exp(-np.clip(z - 34, 0, 300) / 75), 0)[..., None]; c = c * (1 - su) + np.array([.72, .86, .97]) * su
    # chỗ là trời thì lấy màu của điểm gần nhất, để khi dời máy mép vật không lộ viền đen
    j = distance_transform_edt(A < .9, return_distances=False, return_indices=True); c = np.where((A < .9)[..., None], c[j[0], j[1]], c)
    Image.fromarray((c.clip(0, 1) * 255 + .5).astype('u1')).save(ra + '.webp', quality=88, method=6)
    cao = median_filter(np.where(co, L['Position.Z'], CAO1), 3); gan = np.where(co, GAN / np.maximum(z, GAN), 0); so = np.stack([(cao - CAO0) / (CAO1 - CAO0), gan, A], -1); Image.fromarray((so.clip(0, 1) * 255 + .5).astype('u1')).save(ra + '_so.png', optimize=True)
    I = L.get('Material Index.X', next((v for q, v in L.items() if 'ndex' in q or 'IndexMA' in q), None)); d = np.stack([gaussian_filter((np.abs(I - j) < .5).astype('f4'), s * k) for j, s in ((THAC, 1.2), (GIO, 2.5), (SANG, 1.))], -1); Image.fromarray((d.clip(0, 1) * 255).astype('u1')).resize((W // 2, H // 2), Image.BOX).save(ra + '_dong.png', optimize=True)
if __name__ == '__main__':
    q = sys.argv
    if q[1] == 'chup': chup(os.path.abspath(q[2]), int(q[3]), int(q[4]))
    else: hoan(q[2], q[3])
