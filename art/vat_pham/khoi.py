"""Bộ dựng khối cho vật phẩm và biểu tượng: nặn bằng hàm khoảng cách (SDF), đổi thành lưới rồi dựng bằng Blender Cycles.

Trục: x sang phải, y lên trên, z về phía người xem. Mỗi biểu tượng nằm gọn trong khoảng -1..1.
"""
import math
import bpy
import numpy as np
from mathutils import Matrix, Vector
from skimage.measure import marching_cubes

V = lambda *a: np.array(a, np.float32)


# ------------------------------------------------------------------ Hàm khoảng cách
def bong(c, r):
    """Khối bầu dục. r là một số hoặc ba bán kính."""
    c, r = V(*c), np.broadcast_to(np.float32(r), 3).astype(np.float32)
    def f(p):
        q = (p - c) / r
        k0 = np.linalg.norm(q, axis=1)
        k1 = np.linalg.norm(q / r, axis=1)
        return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
    return f


def que(a, b, ra, rb=None):
    """Thanh tròn hai đầu, to nhỏ khác nhau được."""
    a, b, rb = V(*a), V(*b), ra if rb is None else rb
    d = b - a
    def f(p):
        t = np.clip((p - a) @ d / max(float(d @ d), 1e-9), 0, 1)
        return np.linalg.norm(p - a - t[:, None] * d, axis=1) - (ra + (rb - ra) * t)
    return f


def muot(diem, n=24):
    """Đường cong Catmull-Rom đi qua các điểm."""
    q = np.array(diem, np.float32)
    q = np.vstack([2 * q[0] - q[1], q, 2 * q[-1] - q[-2]])
    ra = []
    m = len(q) - 3
    for i in range(m):
        t = np.linspace(0, 1, n // m + 2, endpoint=i == m - 1)[:, None]
        a, b, c, d = q[i:i + 4]
        ra.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack(ra)


def cong(diem, r, n=24):
    """Ống uốn theo đường cong; r là số hoặc dãy bán kính dọc đường."""
    q = muot(diem, n)
    r = np.interp(np.linspace(0, 1, len(q)), np.linspace(0, 1, len(np.atleast_1d(r))), np.atleast_1d(r))
    return gop(*[que(q[i], q[i + 1], r[i], r[i + 1]) for i in range(len(q) - 1)])


def hop(c, h, bo=.04):
    c, h = V(*c), V(*h) - bo
    def f(p):
        q = np.abs(p - c) - h
        return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - bo
    return f


def vong(c, R, r, truc=(0, 0, 1)):
    c, t = V(*c), V(*truc) / np.linalg.norm(truc)
    def f(p):
        q = p - c
        z = q @ t
        x = np.linalg.norm(q - z[:, None] * t, axis=1) - R
        return np.hypot(x, z) - r
    return f


def dia(c, R, h, bo=.03, truc=(0, 0, 1)):
    """Đĩa hoặc trụ dẹt, h là nửa bề dày."""
    c, t = V(*c), V(*truc) / np.linalg.norm(truc)
    def f(p):
        q = p - c
        z = q @ t
        x = np.linalg.norm(q - z[:, None] * t, axis=1) - R + bo
        z = np.abs(z) - h + bo
        return np.hypot(np.maximum(x, 0), np.maximum(z, 0)) + np.minimum(np.maximum(x, z), 0) - bo
    return f


def _da_giac(x, y, q):
    q = np.array(q, np.float32)
    d = np.full(len(x), 1e9, np.float32)
    dau = np.ones(len(x), np.float32)
    for i in range(len(q)):
        a, b = q[i], q[i - 1]
        ex, ey = b - a
        wx, wy = x - a[0], y - a[1]
        t = np.clip((wx * ex + wy * ey) / max(ex * ex + ey * ey, 1e-9), 0, 1)
        d = np.minimum(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2)
        c1, c2, c3 = y >= a[1], y < b[1], ex * wy > ey * wx
        dau = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -dau, dau)
    return dau * np.sqrt(d)


def tam(q, h, z=0, bo=.03, cong_z=None):
    """Tấm phẳng theo đa giác, h là nửa bề dày, bo là góc lượn. cong_z(x, y) uốn tấm theo chiều sâu."""
    def f(p):
        d = _da_giac(p[:, 0], p[:, 1], q) + bo
        w = np.abs(p[:, 2] - z - (cong_z(p[:, 0], p[:, 1]) if cong_z else 0)) - h + bo
        return (np.hypot(np.maximum(d, 0), np.maximum(w, 0)) + np.minimum(np.maximum(d, w), 0) - bo) * (.8 if cong_z else 1)
    return f


def luoi(q, day, z=0, doc=.45, seed=1, gho=.03):
    """Lưỡi đá đẽo: giữa dày, mép sắc, có vết tróc quanh mép."""
    q = np.array(q, np.float32)
    r = np.random.default_rng(seed)
    vet = []
    for i in range(len(q)):
        a, b = q[i], q[i - 1]
        n = max(2, int(np.linalg.norm(b - a) / .13))
        for t in (np.arange(n) + r.uniform(.2, .8, n)) / n:
            m = a + (b - a) * t
            vet += [(m[0], m[1], z + s * (day * .55 + .16), r.uniform(.17, .23)) for s in (-1, 1)]
    def f(p):
        d = _da_giac(p[:, 0], p[:, 1], q)
        w = np.abs(p[:, 2] - z) - np.minimum(day, np.maximum(-d, 0) * doc + .012)
        v = np.maximum(d, w * .85)
        for x, y, s, k in vet:
            v = np.maximum(v, k - gho - np.sqrt((p[:, 0] - x) ** 2 + (p[:, 1] - y) ** 2 + (p[:, 2] - s) ** 2))
        return v * .8
    return f


def gop(*fs, k=0):
    """Gộp khối; k > 0 thì chỗ nối chảy vào nhau."""
    def f(p):
        d = fs[0](p)
        for g in fs[1:]:
            e = g(p)
            if k:
                h = np.maximum(k - np.abs(d - e), 0) / k
                d = np.minimum(d, e) - h * h * k / 4
            else:
                d = np.minimum(d, e)
        return d
    return f


def khoet(a, *bs, k=0):
    def f(p):
        d = a(p)
        for b in bs:
            e = -b(p)
            if k:
                h = np.maximum(k - np.abs(d - e), 0) / k
                d = np.maximum(d, e) + h * h * k / 4
            else:
                d = np.maximum(d, e)
        return d
    return f


def giao(*fs):
    return lambda p: np.max([f(p) for f in fs], 0)


def xoay(f, a, c=(0, 0, 0), truc='z'):
    """Quay khối một góc a (độ) quanh điểm c."""
    a, c = math.radians(a), V(*c)
    i, j = {'z': (0, 1), 'x': (1, 2), 'y': (2, 0)}[truc]
    ca, sa = math.cos(a), math.sin(a)
    def g(p):
        q = p - c
        o = q.copy()
        o[:, i] = ca * q[:, i] + sa * q[:, j]
        o[:, j] = -sa * q[:, i] + ca * q[:, j]
        return f(o + c)
    return g


def doi(f, x=0, y=0, z=0, s=1):
    """Dời và phóng to thu nhỏ."""
    return lambda p: f((p - V(x, y, z)) / np.float32(s)) * s


def guong(f):
    """Lặp đối xứng hai bên trái phải."""
    return lambda p: f(np.column_stack([np.abs(p[:, 0]), p[:, 1], p[:, 2]]))


def _bam(i, seed):
    h = np.sin(i @ np.array([127.1, 311.7, 74.7], np.float32) + seed * 17.3) * 43758.547
    return h - np.floor(h)


def nhieu(p, seed=0):
    i = np.floor(p)
    f = p - i
    f = f * f * (3 - 2 * f)
    d = 0
    for x in (0, 1):
        for y in (0, 1):
            for z in (0, 1):
                w = np.abs(1 - x - f[:, 0]) * np.abs(1 - y - f[:, 1]) * np.abs(1 - z - f[:, 2])
                d = d + w * _bam(i + V(x, y, z), seed)
    return d * 2 - 1


def san(f, bien=.03, tan=5, seed=0):
    """Làm mặt khối gồ ghề."""
    return lambda p: (f(p) + bien * (nhieu(p * tan, seed) + .5 * nhieu(p * tan * 2.1, seed + 3))) * .85


def tang(c, r, seed=0, n=16, sac=.02):
    """Tảng đá nhiều mặt phẳng đẽo."""
    g = np.random.default_rng(seed)
    c, r = V(*c), np.broadcast_to(np.float32(r), 3).astype(np.float32)
    h = g.normal(size=(n, 3)).astype(np.float32)
    h /= np.linalg.norm(h, axis=1)[:, None]
    h = np.vstack([h, np.eye(3), -np.eye(3)]).astype(np.float32)
    b = g.uniform(.72, .95, len(h)).astype(np.float32)
    def f(p):
        q = (p - c) / r
        d = (q @ h.T - b).max(1)
        return (np.maximum(d, np.linalg.norm(q, axis=1) - 1.02) + sac * nhieu(q * 4, seed)) * r.min() * .8
    return f


def day_quan(a, b, r, n=5, day=.03):
    """Dây quấn quanh cán, từ a tới b, r là bán kính cán."""
    a, b = V(*a), V(*b)
    t = (b - a) / np.linalg.norm(b - a)
    lech = np.cross(t, V(0, 0, 1))
    return gop(*[vong(a + (b - a) * ((i + .5) / n), r + day * .4, day, t + lech * .14 * (-1) ** i) for i in range(n)])


# ------------------------------------------------------------------ Lưới và chất liệu
def luoi_tu(f, min_=48, res=110, bien=1.7):
    """SDF thành lưới: dò thô tìm chỗ có vật rồi mới tính kỹ."""
    def do(lo, hi, buoc):
        tr = [np.arange(lo[i], hi[i] + buoc, buoc, np.float32) for i in range(3)]
        g = np.stack(np.meshgrid(*tr, indexing='ij'), -1)
        return tr, f(g.reshape(-1, 3)).reshape(g.shape[:3]).astype(np.float32)
    b0 = 2 * bien / min_
    tr, d = do(V(-bien, -bien, -bien), V(bien, bien, bien), b0)
    co = np.argwhere(d < b0 * 1.1)
    if not len(co):
        raise ValueError('khối rỗng')
    lo = np.array([tr[i][co[:, i].min()] - b0 for i in range(3)])
    hi = np.array([tr[i][co[:, i].max()] + b0 for i in range(3)])
    buoc = max(float((hi - lo).max()) / res, .006)
    tr, d = do(lo, hi, buoc)
    v, m, _, _ = marching_cubes(d, 0, spacing=(buoc,) * 3)
    return v + np.array([t[0] for t in tr]), m[:, ::-1]


CHAT = {}


def _mau(h):
    return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4)) + (1,)


def chat(ten, nen, toi, sang, nham=.6, go=.25, tan=5, keo=1, sang_tu=0, vet=.5, bong_lop=0, kim=0):
    """Khai một chất liệu. nen, toi, sang: màu nền, màu trong khe, màu ở mép mòn. keo: kéo dài vân theo trục vật. sang_tu: độ tự phát sáng."""
    CHAT[ten] = dict(nen=nen, toi=toi, sang=sang, nham=nham, go=go, tan=tan, keo=keo, sang_tu=sang_tu, vet=vet, bong_lop=bong_lop, kim=kim)


chat('go', 'a45a28', '2a0f08', 'd98b48', .62, .6, 7, 9)
chat('go_sam', '6e3620', '190806', 'a0603a', .6, .6, 7, 9)
chat('loi_go', 'e0a45c', '8a4a20', 'ffd89a', .65, .3, 6)
chat('xuong', 'f2dcae', '7a4a26', 'fffbe8', .42, .3, 6, 3, vet=.2, bong_lop=.25)
chat('sung', '8a6a48', '2e1a12', 'e8cf9c', .4, .45, 6, 1, bong_lop=.3)
chat('da', '7f8ea6', '272c42', 'd3e2f4', .72, .55, 5)
chat('da_am', 'a08a78', '3a2620', 'f0dcc0', .75, .55, 5)
chat('da_sam', '4a5068', '141626', '9fb0d0', .6, .5, 5)
chat('lua_da', '2c2140', '08050f', '9c86d8', .16, .22, 5, bong_lop=.8)
chat('luoi_da', '86a4cc', '2c3a60', 'eef8ff', .28, .3, 5, bong_lop=.5)
chat('da_thu', '9c5526', '2f1208', 'e39a55', .68, .4, 6)
chat('da_sang', 'e2bd84', '7c4a24', 'fff0cc', .74, .35, 6)
chat('day', 'd9a44a', '5a3012', 'ffe09a', .75, .5, 22)
chat('day_do', 'c8321c', '4a0c0a', 'ff8a50', .7, .5, 22)
chat('vai_do', 'c9291c', '4c0810', 'ff7a48', .8, .3, 14)
chat('vai_xanh', '2468d8', '0c1c5c', '78b8ff', .8, .3, 14)
chat('vai_tim', '6a34d0', '1c0c50', 'b08cff', .8, .3, 14)
chat('vai_trang', 'f2e8d4', '8c7a78', 'ffffff', .85, .3, 14, vet=.25)
chat('son_xanh', '2f7df0', '0e2a78', '9cd0ff', .55, .3, 8)
chat('son_do', 'd8341e', '5a0c0c', 'ff9060', .55, .3, 8)
chat('la', '58b030', '123c14', 'c8f070', .45, .3, 6, 4, bong_lop=.3)
chat('la_cam', 'f07a1c', '6a1c08', 'ffd050', .5, .3, 6, 4, bong_lop=.2)
chat('thit', 'b04a1c', '3c0e08', 'f09848', .32, .5, 7, bong_lop=.6)
chat('thit_do', 'd84a3a', '6a1010', 'ff9c80', .35, .3, 7, bong_lop=.5)
chat('mong', 'e01c34', '58041c', 'ff7a70', .16, .08, 5, bong_lop=1)
chat('mai', '6a40a8', '1c0c40', 'c49cff', .3, .4, 6, bong_lop=.6)
chat('long_cam', 'e8701c', '601c08', 'ffb860', .6, .5, 9, 4)
chat('dat', 'b45a34', '481810', 'f0a070', .7, .4, 6)
chat('dat_nau', '6e4430', '20100c', 'b88458', .85, .8, 5)
chat('may', 'c4d2ec', '4a5a94', 'ffffff', .9, .1, 4)
chat('may_toi', '6c7cb0', '20264e', 'c0d0ff', .9, .1, 4)
chat('da_nguoi', 'b86a40', '4a1c10', 'f0a874', .5, .25, 7, bong_lop=.2)
chat('da_nguoi_2', '7c4228', '2c0f08', 'c8865a', .5, .25, 7, bong_lop=.2)
chat('bang', '8edcff', '2468c0', 'f0fcff', .1, .2, 4, sang_tu=.35, bong_lop=1)
chat('tinh_the', '18c8b4', '045868', 'b8fff0', .1, .2, 4, sang_tu=.7, bong_lop=1)
chat('nuoc', '1c9ce8', '08388c', 'b8f0ff', .1, .15, 4, sang_tu=.3, bong_lop=1)
chat('ho_phach', 'f08a10', '7a2c04', 'ffe07a', .1, .1, 4, sang_tu=.45, bong_lop=1)
chat('bun', '3a2e3c', '0c070f', '8f7c9c', .16, .25, 5, bong_lop=1)
chat('cat', 'e8bc6c', '8a5820', 'fff0c0', .85, .3, 12)
chat('san_ho', 'f0483c', '6a0c1c', 'ffb09a', .4, .35, 7, bong_lop=.4)
chat('go_bac', 'c8b496', '5a4630', 'fff4dc', .7, .6, 7, 9)
chat('da_phien', '64809e', '1c2840', 'c4e0f4', .5, .5, 5)
chat('vang', 'f8b020', '7c3408', 'fff0a0', .3, .25, 6, sang_tu=.12, bong_lop=.6)
chat('sang_ngoc', '18e8c8', '0890a0', 'a8fff0', .4, 0, 4, sang_tu=1.15)
chat('sang_lua', 'ff5a08', 'c81c02', 'ffc030', .4, 0, 4, sang_tu=1.25)
chat('sang_vang', 'ffb410', 'f06a04', 'fff080', .4, 0, 4, sang_tu=1.2)
chat('sang_loc', '7ce020', '2c9008', 'd8ff80', .4, 0, 4, sang_tu=1.05)
chat('den', '0a0608', '020102', '2a1a20', .7, .1, 4)


def _chat_lieu(ten):
    if ten in bpy.data.materials:
        return bpy.data.materials[ten]
    c = CHAT[ten]
    m = bpy.data.materials.new(ten)
    m.use_nodes = True
    t = m.node_tree
    N, L = t.nodes, t.links
    bs = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    nut = lambda kieu, **k: (lambda n: ([setattr(n, a, b) for a, b in k.items()], n)[1])(N.new('ShaderNode' + kieu))
    at = nut('Attribute', attribute_name='cho')
    mp = nut('Mapping')
    mp.inputs['Scale'].default_value = (1 / c['keo'], 1, 1)
    L.new(at.outputs['Vector'], mp.inputs[0])
    def on(tan, chi_tiet=5):
        n = nut('TexNoise')
        n.inputs['Scale'].default_value = tan
        n.inputs['Detail'].default_value = chi_tiet
        L.new(mp.outputs[0], n.inputs['Vector'])
        return n.outputs[0]
    def doan(vao, a, b, ra=(0, 1)):
        n = nut('MapRange')
        for k, v in zip(('From Min', 'From Max', 'To Min', 'To Max'), (a, b, *ra)):
            n.inputs[k].default_value = v
        L.new(vao, n.inputs['Value'])
        return n.outputs[0]
    def tron(he_so, a, b):
        n = nut('Mix', data_type='RGBA')
        L.new(he_so, n.inputs[0])
        for i, v in ((6, a), (7, b)):
            if isinstance(v, tuple):
                n.inputs[i].default_value = v
            else:
                L.new(v, n.inputs[i])
        return n.outputs[2]
    nen, toi, sang = map(_mau, (c['nen'], c['toi'], c['sang']))
    v1 = on(c['tan'])
    if c['sang_tu'] < 1:
        mau = tron(doan(v1, .38, .68, (0, c['vet'])), nen, toi)
        mau = tron(doan(on(c['tan'] * .6, 2), .5, .75, (0, .4)), mau, sang)
        ao = nut('AmbientOcclusion', samples=8)
        ao.inputs['Distance'].default_value = .22
        mau = tron(doan(ao.outputs['AO'], .3, .85, (.85, 0)), mau, toi)
        geo = nut('NewGeometry')
        mau = tron(doan(geo.outputs['Pointiness'], .515, .58, (0, .85)), mau, sang)
    else:
        fr = nut('LayerWeight')
        fr.inputs[0].default_value = .45
        mau = tron(doan(fr.outputs['Facing'], 0, .5), sang, nen)
        mau = tron(doan(fr.outputs['Facing'], .7, 1), mau, toi)
    if c['sang_tu'] < 1:
        L.new(mau, bs.inputs['Base Color'])
    else:  # vật cháy sáng không nhận màu đèn, nhờ vậy màu không bị bạc
        bs.inputs['Base Color'].default_value = (0, 0, 0, 1)
        bs.inputs['Specular IOR Level'].default_value = .15
    bs.inputs['Roughness'].default_value = c['nham']
    bs.inputs['Metallic'].default_value = c['kim']
    bs.inputs['Coat Weight'].default_value = c['bong_lop']
    bs.inputs['Coat Roughness'].default_value = .15
    if c['sang_tu']:
        L.new(mau, bs.inputs['Emission Color'])
        bs.inputs['Emission Strength'].default_value = c['sang_tu']
    if c['go']:
        b = nut('Bump')
        b.inputs['Strength'].default_value = c['go']
        b.inputs['Distance'].default_value = .05
        L.new(on(c['tan'] * 1.6, 6), b.inputs['Height'])
        L.new(b.outputs[0], bs.inputs['Normal'])
    return m


def nan(f, chat_lieu, truc=(1, 0, 0), res=110):
    """Nặn một khối và đặt vào cảnh. truc: hướng vân gỗ, vân xương."""
    v, m = luoi_tu(f, res=res)
    me = bpy.data.meshes.new(chat_lieu)
    me.from_pydata(v.tolist(), [], m.tolist())
    me.update()
    me.shade_smooth()
    q = np.array(Vector(truc).normalized().rotation_difference(Vector((1, 0, 0))).to_matrix())
    cho = (v @ q.T).astype(np.float32) + np.float32(len(bpy.data.objects) * 1.37 % 7)
    me.attributes.new('cho', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', cho.ravel())
    me.materials.append(_chat_lieu(chat_lieu))
    o = bpy.data.objects.new(chat_lieu, me)
    bpy.context.collection.objects.link(o)
    return o


# ------------------------------------------------------------------ Cảnh, đèn, máy quay
HUONG_MAY = Vector((-.22, .3, 1)).normalized()


def canh():
    """Đêm lửa trại: lửa ấm từ trên bên trái, trăng xanh viền phía sau bên phải."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.use_denoising = True
    s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.cycles.max_bounces = 4
    s.cycles.sample_clamp_indirect = 4
    s.render.film_transparent = True
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'Khronos PBR Neutral'
    w = s.world = bpy.data.worlds.new('dem')
    w.use_nodes = True
    n = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground')
    n.inputs[0].default_value = (.30, .36, .62, 1)
    n.inputs[1].default_value = .55
    for vt, manh, mau, co in [((-3.2, 4, 5), 640, (1, .80, .55), 1.6), ((3.6, 1.2, -1.5), 1500, (.22, .46, 1), 2.4),
                              ((.4, 4.2, -1.9), 620, (.34, .56, 1), 2.4), ((-3.5, -2.5, 2.2), 90, (1, .38, .12), 2)]:
        d = bpy.data.lights.new('den', 'AREA')
        d.shape, d.size, d.energy, d.color = 'DISK', co, manh, mau
        o = bpy.data.objects.new('den', d)
        o.location = vt
        o.rotation_euler = (-Vector(vt)).to_track_quat('-Z', 'Y').to_euler()
        s.collection.objects.link(o)
    c = bpy.data.cameras.new('may')
    c.type = 'ORTHO'
    s.camera = bpy.data.objects.new('may', c)
    s.collection.objects.link(s.camera)
    return s


def chup(duong_dan, co=384, mau=48):
    """Tự canh khung vừa khít vật rồi xuất PNG nền trong suốt."""
    s = bpy.context.scene
    ngang = Vector((0, 1, 0)).cross(HUONG_MAY).normalized()
    q = Matrix((ngang, HUONG_MAY.cross(ngang), HUONG_MAY)).transposed()
    ma = np.array(q)
    p = np.vstack([np.array([v.co for v in o.data.vertices]) for o in s.objects if o.type == 'MESH']) @ ma
    lo, hi = p.min(0), p.max(0)
    giua = (lo + hi) / 2
    s.camera.location = Vector(ma @ np.array([giua[0], giua[1], hi[2] + 4]))
    s.camera.rotation_euler = q.to_euler()
    s.camera.data.ortho_scale = float(max(hi[0] - lo[0], hi[1] - lo[1])) * 1.05
    s.cycles.samples = mau
    s.render.resolution_x = s.render.resolution_y = co
    s.render.filepath = str(duong_dan)
    bpy.ops.render.render(write_still=True)
