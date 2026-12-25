"""Bộ đồ nghề nặn quái cho đêm lửa trại: vật liệu, khớp xương, lông, vuốt, đá đẽo, ánh trăng và ánh lửa.
Quái quay mặt về -y, z hướng lên. Màu nhân bằng S(...) là chỗ tự phát sáng."""
import math, os
import bpy, numpy as np
from mathutils import Matrix, Vector
from PIL import Image
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
from hinh_khoi import cau, duc, gop, hop, hx, khoet, nhieu, ong, quay, vong
RS = np.random.RandomState
V = lambda *a: np.array(a, float)
def S(m, k=1.): return hx(m) * 20 * k
VL = {}
CHAT = {  # nhám, tán xạ dưới da, (cỡ vân, độ gồ, kéo dài z), sáng ở gờ, tối ở khe, lớp bóng
    'da': (.50, .06, (30, .22, 1), .55, .75, .12), 'nhot': (.24, .10, (18, .30, 1), .35, .8, .7), 'mai': (.36, 0, (20, .30, 1), 1.1, .85, .35), 'xuong': (.45, .05, (22, .28, .5), .5, .9, .1),
    'da_tang': (.78, 0, (15, .50, 1), .9, .85, 0), 'go': (.68, 0, (24, .5, .14), .6, .85, 0), 'vai': (.85, 0, (90, .3, 1), .3, .7, 0), 'nuoc': (.08, 0, (7, .25, 1), .8, .4, 1), 'bun': (.42, .04, (9, .55, 1), .35, .85, .12), 'dat': (.92, 0, (12, .5, 1), .3, .7, 0)}

def moi(w, h, mau=32):
    bpy.ops.wm.read_factory_settings(use_empty=True); VL.clear(); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = mau; c.use_denoising = True; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces = 4, 2, 2, 0; s.render.use_persistent_data = True; s.render.film_transparent = True; s.render.resolution_x, s.render.resolution_y = w, h; s.view_settings.view_transform = 'Standard'
    if os.environ.get('LUONG'): s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ['LUONG'])
    s.cycles_curves.shape = 'RIBBONS'; n = bpy.data.worlds.new('troi'); s.world = n; n.use_nodes = True; b = n.node_tree.nodes['Background']; b.inputs[0].default_value = (.20, .32, .66, 1); b.inputs[1].default_value = .55
    bpy.context.view_layer.use_pass_emit = True; i = s.render.image_settings
    if hasattr(i, 'media_type'): i.media_type = 'MULTI_LAYER_IMAGE'
    i.file_format = 'OPEN_EXR_MULTILAYER'; i.color_depth = '16'; return s

def vat_lieu(loai):
    if loai in VL: return VL[loai]
    m = bpy.data.materials.new(loai); m.use_nodes = True; t = m.node_tree; N, L = t.nodes.new, t.links.new; b = t.nodes['Principled BSDF']; c = N('ShaderNodeAttribute'); c.attribute_name = 'Col'; mau = c.outputs[0]
    if loai == 'soi': b.inputs['Roughness'].default_value = .5; b.inputs['Sheen Weight'].default_value = .25
    else:
        nham, sss, (co, go, keo), sang, khe, bong = CHAT[loai]; b.inputs['Roughness'].default_value = nham; b.inputs['Coat Weight'].default_value = bong; b.inputs['Coat Roughness'].default_value = .18
        if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.04, .014, .008); b.inputs['Subsurface Scale'].default_value = 1
        tc = N('ShaderNodeTexCoord'); mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, keo); L(tc.outputs['Object'], mp.inputs[0]); z = N('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = co; z.inputs['Detail'].default_value = 5; L(mp.outputs[0], z.inputs[0]); bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = go; bp.inputs['Distance'].default_value = .5 / co; L(z.outputs[0], bp.inputs['Height']); L(bp.outputs[0], b.inputs['Normal'])
        g = N('ShaderNodeNewGeometry')
        for nguon, a, e, lo, hi in ((z.outputs[0], .3, .7, 1 - .45 * go, 1 + .3 * go), (g.outputs['Pointiness'], .505, .58, 1, 1 + sang), (g.outputs['Pointiness'], .495, .42, 1, 1 - khe * .85)):
            r = N('ShaderNodeMapRange'); [setattr(r.inputs[i + 1], 'default_value', v) for i, v in enumerate((a, e, lo, hi))]; L(nguon, r.inputs[0]); x = N('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; L(mau, x.inputs[6]); L(r.outputs[0], x.inputs[7]); mau = x.outputs[2]
        L(c.outputs[0], b.inputs['Emission Color']); q = N('ShaderNodeMath'); q.operation = 'MULTIPLY'; q.inputs[1].default_value = 7; L(c.outputs[3], q.inputs[0]); L(q.outputs[0], b.inputs['Emission Strength'])
    L(mau, b.inputs['Base Color']); VL[loai] = m; return m
def cot(c):
    """Tách màu thường và phần phát sáng (kênh alpha)."""
    k = np.clip((c.max(1) - 1.05) / 8, 0, 1)[:, None]; n = np.where(k > 0, c / np.maximum(c.max(1, keepdims=True), 1), c); return np.c_[np.clip(n, 0, 1), k].astype('f4')

class K:
    """Khớp: gắn vào khớp cha, nhớ vị trí và hướng để tính tay chân chạm đúng chỗ."""
    def __init__(s, cha=None, p=(0, 0, 0), R=None, k=1.):
        s.o = bpy.data.objects.new('k', None); bpy.context.collection.objects.link(s.o); s.cha = cha; s.p0 = V(*p); s.R0 = np.eye(3) if R is None else R; s.k = k
        if cha: s.o.parent = cha.o
        s.dat()
    def dat(s, dp=(0, 0, 0), R=None, k=None, p=None):
        s.p = V(*p) if p is not None else s.p0 + V(*dp); s.R = s.R0 if R is None else s.R0 @ R; k = V(1, 1, 1) * (s.k if k is None else np.array(k) * s.k); m = np.eye(4); m[:3, :3] = s.R * k; m[:3, 3] = s.p; s.o.matrix_basis = Matrix(m.tolist()); return s
    def goc(s):
        """Vị trí và hướng trong hệ gốc của con vật (không tính khớp xoay hướng ngoài cùng)."""
        if s.cha is None: return V(0, 0, 0), np.eye(3)
        p, R = s.cha.goc(); return p + R @ (s.p * s.cha.k), R @ s.R
def chi(a, b, l1, l2, dich, cuc, c=None, Rc=None):
    """Tay hoặc chân hai đoạn với tới điểm dich (hệ gốc), khuỷu hướng về cuc. c, Rc: khớp cổ tay/cổ chân và hướng của nó."""
    P, Rp = a.cha.goc(); A = P + Rp @ a.p0; d = np.asarray(dich, float) - A; n = np.clip(np.linalg.norm(d), abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3); u = d / np.linalg.norm(d); w = np.asarray(cuc, float); w = w - u * (w @ u); w /= np.linalg.norm(w); x = (l1 ** 2 - l2 ** 2 + n * n) / (2 * n); E = A + u * x + w * math.sqrt(max(l1 ** 2 - x * x, 0)); T = A + u * n
    def he(v): z = -v / np.linalg.norm(v); y = -(w - z * (w @ z)); y /= np.linalg.norm(y); return np.stack([np.cross(y, z), y, z], 1)
    R1, R2 = he(E - A), he(T - E); a.dat(R=Rp.T @ R1); b.dat(R=R1.T @ R2)
    if c is not None: c.dat(R=R2.T @ (np.eye(3) if Rc is None else Rc))

def luoi(v, t, c, loai, cha):
    m = bpy.data.meshes.new('m'); v = np.asarray(v, 'f4'); t = np.asarray(t, 'i4'); m.vertices.add(len(v)); m.vertices.foreach_set('co', v.ravel()); m.loops.add(t.size); m.loops.foreach_set('vertex_index', t.ravel()); m.polygons.add(len(t)); m.polygons.foreach_set('loop_start', np.arange(len(t), dtype='i4') * 3); m.update(calc_edges=True); m.polygons.foreach_set('use_smooth', np.ones(len(t), bool))
    c = np.broadcast_to(hx(c) if isinstance(c, str) else c, (len(v), 3)); m.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', cot(c).ravel()); m.materials.append(vat_lieu(loai)); o = bpy.data.objects.new('v', m); bpy.context.collection.objects.link(o); o.parent = cha.o; return v, t
MIN = [1.]  # nhân vào bước lưới: lớn hơn 1 để dựng nháp cho nhanh
def nan(cha, f, lo, hi, buoc, loai): v, t, c = duc(f, lo, hi, buoc * MIN[0]); return luoi(v, t, c, loai, cha)
def cong(p, n=30): p = np.asarray(p, float); return CubicSpline(np.arange(len(p)), p)(np.linspace(0, len(p) - 1, n))
def day(cha, q, r, mau, loai, n=12):
    """Ống thuôn theo đường cong: sừng, vuốt, dây leo, râu."""
    q = np.asarray(q, float); m = len(q); r = np.broadcast_to(r, m); T = np.gradient(q, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9; u = np.cross(T, [.13, .31, .94]); u /= np.linalg.norm(u, axis=1, keepdims=True); w = np.cross(T, u); a = np.linspace(0, 2 * np.pi, n, endpoint=False); P = (q[:, None] + r[:, None, None] * (np.cos(a)[None, :, None] * u[:, None] + np.sin(a)[None, :, None] * w[:, None])).reshape(-1, 3); i = np.arange((m - 1) * n).reshape(-1, n); j = np.roll(i, -1, 1); c = np.broadcast_to(hx(mau) if isinstance(mau, str) else mau, (m, 3))
    t = np.r_[np.c_[i.ravel(), j.ravel(), (j + n).ravel()], np.c_[i.ravel(), (j + n).ravel(), (i + n).ravel()]]; return luoi(P, t, np.repeat(c, n, 0), loai, cha)
def vuot(cha, p, d, dai, r, cong_=(0, 0, -.3), mau='#efe0bd', goc_='#5a3a28', loai='xuong'):
    """Vuốt, răng, gai: chóp cong nhọn, gốc sẫm."""
    p, d, e = V(*p), V(*d), V(*cong_); d /= np.linalg.norm(d); u = np.linspace(0, 1, 16)[:, None]; q = p + d * dai * u + e * dai * u * u; k = np.clip(u * 3.2, 0, 1); return day(cha, q, r * (1 - u[:, 0] ** 1.4) + r * .03, hx(goc_) * (1 - k) + hx(mau) * k, loai, 12)
def rai(v, t, n, seed=0, loc=None):
    """Rải n điểm trên lưới, ưu tiên theo trọng số loc(điểm, pháp tuyến)."""
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; f = np.cross(b - a, c - a); s = np.linalg.norm(f, axis=1) + 1e-12; h = f / s[:, None]; h *= np.sign((((a - v.mean(0)) * h).sum(1) * s).sum()); g = RS(seed); w = s * (np.clip(loc(a, h), 0, None) if loc else 1); i = g.choice(len(t), n, p=w / w.sum()); u, q = g.uniform(size=(2, n)); m = u + q > 1; u[m], q[m] = 1 - u[m], 1 - q[m]; return a[i] + (b - a)[i] * u[:, None] + (c - a)[i] * q[:, None], h[i]
def long(cha, p, huong, dai, r, mau, seed=0, chum=.7, n_chum=0, ru=.4, doan=6, ngon=None):
    """Lông, bờm, cỏ: sợi thật của Blender, chụm thành lọn để thu nhỏ vẫn thấy khối."""
    g = RS(seed); n = len(p); h = huong / (np.linalg.norm(huong, axis=1, keepdims=True) + 1e-9); dai = np.broadcast_to(dai, n) * g.uniform(.65, 1.15, n); t = np.linspace(0, 1, doan)[None, :, None]; Q = p[:, None] + h[:, None] * dai[:, None, None] * t * (1 - ru * .4 * t) + V(0, 0, -1) * dai[:, None, None] * t * t * ru
    if n_chum: c = g.choice(n, min(n_chum, n), replace=False); i = cKDTree(p[c]).query(p)[1]; Q = Q * (1 - chum * t ** 1.2) + Q[c][i] * chum * t ** 1.2
    Q = Q + g.normal(size=(n, 1, 3)) * dai[:, None, None] * .07 * t; o = bpy.data.hair_curves.new('long'); o.add_curves([doan] * n); o.attributes['position'].data.foreach_set('vector', Q.astype('f4').ravel()); a = o.attributes.get('radius') or o.attributes.new('radius', 'FLOAT', 'POINT'); u = np.linspace(0, 1, doan); a.data.foreach_set('value', (np.tile(1 - u ** 2 * .9, n) * r * np.repeat(g.uniform(.7, 1.25, n), doan)).astype('f4'))
    k = np.array([hx(m) for m in mau])[g.randint(0, len(mau), n)] * g.uniform(.65, 1.25, (n, 1)); k = np.repeat(k, doan, 0) * np.tile(.4 + .8 * u, n)[:, None]
    if ngon: w = np.tile(np.clip(u * 2.2 - 1.2, 0, 1), n)[:, None]; k = k * (1 - w) + hx(ngon) * w
    o.attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[k, np.ones(len(k))].astype('f4').ravel()); o.materials.append(vat_lieu('soi')); x = bpy.data.objects.new('long', o); bpy.context.collection.objects.link(x); x.parent = cha.o
def tang(p, r, mau, seed=0, n=20, R=None, bien=.16):
    """Khối đá đẽo nhiều mặt phẳng, mỗi mặt đậm nhạt khác nhau."""
    g = RS(seed); i = np.arange(n) + .5; f = np.arccos(1 - 2 * i / n); a = np.pi * (1 + 5 ** .5) * i; N = np.c_[np.cos(a) * np.sin(f), np.sin(a) * np.sin(f), np.cos(f)] + g.normal(size=(n, 3)) * .22; N /= np.linalg.norm(N, axis=1, keepdims=True); h = 1 - g.uniform(0, bien, n); s = g.uniform(.72, 1.18, n); p, r = V(*p), np.array(r if np.ndim(r) else [r] * 3, float); m = hx(mau) if isinstance(mau, str) else mau
    def ham(P): Q = P - p; Q = (Q if R is None else Q @ R) / r; w = Q @ N.T - h; j = w.argmax(1); return w[np.arange(len(P)), j] * r.min(), m * s[j][:, None]
    return ham
def nut(f, co, day_, mau, seed=0, rong=.035, khi=None):
    """Đường nứt chạy trên bề mặt; mau có thể là S(...) để nứt phát sáng."""
    m = hx(mau) if isinstance(mau, str) else mau
    def ham(P):
        d, c = f(P); w = np.abs(nhieu(P, co, seed)) < rong; w = w & (nhieu(P, co * .37, seed + 9) > -.15)
        if khi is not None: w = w & khi(P)
        return d + day_ * w, np.where(w[:, None], m, c)
    return ham
def reu(f, muc=.45, mau=('#4d7a2c', '#8fb23f'), day_=.02, seed=0, them=lambda P: 0):
    """Rêu bám mặt ngửa lên trời."""
    def ham(P):
        d, c = f(P); e = .015; gz = (f(P + [0, 0, e])[0] - d) / e; n = nhieu(P, 7, seed); w = np.clip((gz - muc) * 4 + n * 1.6 + them(P), 0, 1)[:, None]; v = np.clip(.5 + .6 * nhieu(P, 34, seed + 1), 0, 1)[:, None]; return d - day_ * w[:, 0] * (.7 + .6 * v[:, 0]), c * (1 - w) + (hx(mau[0]) * (1 - v) + hx(mau[1]) * v) * w
    return ham
def go_(f, bien, co, seed=0, dam=.15):
    def ham(P): d, c = f(P); v = nhieu(P, co, seed); return d - bien * v, np.where(c > 1.5, c, np.clip(c * (1 + dam * v[:, None]), 0, 1))
    return ham

# ---------- Ánh sáng, máy quay, xuất hình ----------
def den(huong, manh, mau, goc=6, bong=True): l = bpy.data.lights.new('d', 'SUN'); l.energy = manh; l.color = mau; l.angle = math.radians(goc); l.use_shadow = bong; o = bpy.data.objects.new('d', l); bpy.context.collection.objects.link(o); o.rotation_euler = (-Vector(huong)).to_track_quat('-Z', 'Y').to_euler(); return o
def dem():
    """Trăng lạnh từ sau bên phải cho viền sáng và bóng đổ dài, lửa trại ấm hắt từ trước bên trái."""
    den((1.15, .30, 1.25), 4.6, (.50, .70, 1), 3); den((-1, -1.25, .80), 2.9, (1, .66, .36), 14, False); den((-1, .9, .5), 1.5, (.42, .62, 1), 8, False)
def san(o=14): bpy.ops.mesh.primitive_plane_add(size=o); p = bpy.context.object; p.is_shadow_catcher = True; return p
def may(cao, tam, khung, xa=30): c = bpy.data.cameras.new('m'); c.type = 'ORTHO'; c.ortho_scale = khung; c.clip_end = 100; o = bpy.data.objects.new('m', c); bpy.context.collection.objects.link(o); e = math.radians(cao); v = Vector((0, -math.cos(e), math.sin(e))); o.location = Vector(tam) + v * xa; o.rotation_euler = (-v).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.camera = o
srgb = lambda m: np.where(m <= .0031308, m * 12.92, 1.055 * np.maximum(m, 1e-6) ** (1 / 2.4) - .055)
def xuat(f, sang=1.0):
    import OpenEXR
    bpy.context.scene.render.filepath = f + '.exr'; bpy.ops.render.render(write_still=True); G = {}
    for p in OpenEXR.File(f + '.exr', separate_channels=True).parts:
        for q, v in p.channels.items(): G['.'.join(q.split('.')[-2:])] = v.pixels.astype('f4')
    os.remove(f + '.exr'); L = lambda *n: np.stack([next(G[f'{x}.{q}'] for x in n if f'{x}.{q}' in G) for q in 'RGB'], -1); a = np.clip(G['Combined.A'], 0, 1)[..., None]; m = L('Combined') / np.maximum(a, 1e-3); e = L('Emission', 'Emit'); vat = np.clip(m.max(-1, keepdims=True) * 60, 0, 1)
    v = srgb((m * sang).clip(0, 8)); v = v / (1 + .32 * np.clip(v - .65, 0, 9)); l = v.mean(-1, keepdims=True); v = np.clip(l + (v - l) * 1.12, 0, 1.2); q = np.clip(v, 0, 1); v = v * .6 + q * q * (3 - 2 * q) * .4; w = a.shape[1]
    r = max(.6, w / 500); mo = np.stack([gaussian_filter(v[..., i] * a[..., 0], r) for i in range(3)], -1) / np.maximum(gaussian_filter(a[..., 0], r), .05)[..., None]; v = v + (v - mo) * .5 * (a > .95)
    v = v * vat + V(.02, .03, .09) * (1 - vat); a = np.where(vat < .5, a * .72, a); P = v.clip(0, 1) * a; e = srgb(np.minimum(e, 1.5)); H = sum(np.stack([gaussian_filter(e[..., i], w * s) for i in range(3)], -1) * k for s, k in ((.008, .55), (.028, .55))); P = P + H * (1 - .35 * a); a = np.maximum(a, np.clip(H.max(-1, keepdims=True), 0, 1)); v = P / np.maximum(a, 1e-3)
    Image.fromarray((np.dstack([v, a]).clip(0, 1) * 255 + .5).astype('u1')).save(f + '.png', compress_level=2)
# ---------- Nhịp cử động ----------
def tron_(t): t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)
def noi(moc, t):
    """Nội suy trơn giữa các mốc (thời điểm, bộ số), vòng về mốc đầu ở t = 1."""
    m = list(moc) + ([(1., moc[0][1])] if moc[-1][0] < 1 else [])
    for (a, x), (b, y) in zip(m, m[1:]):
        if t <= b: k = tron_((t - a) / (b - a)); return [p + (q - p) * k for p, q in zip(x, y)]
    return list(m[-1][1])
def buoc(t, dai, cao):
    """Một chân đi: nửa đầu đạp đất lùi về sau, nửa sau nhấc lên đưa tới trước. Trả về (dy, z)."""
    t %= 1; return (dai * (4 * t - 1), 0) if t < .5 else (dai * math.cos(math.pi * (t - .5) * 2), cao * math.sin(math.pi * (t - .5) * 2))
