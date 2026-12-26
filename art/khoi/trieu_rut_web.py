"""Cảnh mở đầu trang web: năm thủ lĩnh đứng giữa bộ xương cá voi khổng lồ mà nước vừa trả lại.
python trieu_rut_web.py chup <tệp .exr> ngang|doc <rộng> <mẫu>    # dựng và chụp, THO=2.5 ra nháp
python trieu_rut_web.py hoan <tệp .exr> <tên ra>                   # ra <tên>.webp và <tên>_cao.png

Tệp _cao là độ cao của từng điểm ảnh so với mặt đất, xám từ CAO0 tới CAO1. Trang web dùng nó để đổ nước vào cảnh:
điểm nào thấp hơn mực nước thì chìm. Máy quay nằm ngang (không cúi, chỉ dịch khung) nên phép chiếu ngoài web chỉ là một phép chia."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
VIEC = sys.argv[1:]; sys.argv = [sys.argv[0], 'dam']
import tuong_bo as tb, tuong_dem as td, tuong_than as tt, tuong_voc, tuong_dien
import numpy as np, bpy
from mathutils import Vector
from PIL import Image
from scipy.ndimage import gaussian_filter
from hinh_khoi import hx, nhieu
V = lambda *a: np.array(a, float); RS = np.random.RandomState
CAO0, CAO1 = -.6, 5.4
# máy: chỗ đứng, tiêu cự theo bề ngang (mét ngang trên mét xa), tỉ lệ khung, đường chân trời cách mép trên bao nhiêu phần khung
MAY = {'ngang': dict(p=(0, -9.0, 1.30), rong=1.02, tile=16 / 9, chan=.690), 'doc': dict(p=(0, -9.0, 1.30), rong=.500, tile=9 / 16, chan=.600)}
HANG = {  # thủ lĩnh: chỗ đứng x, y, quay mặt (độ), cỡ
    'ngang': dict(le_hai_trieu=(0, -.75, 0, 1.10), ma_phi_van=(-1.50, -.05, 8, 1.03), do_thach_kien=(1.62, -.05, -8, 1.05), kieu_thanh_moc=(-3.02, .75, 14, 1.03), sa_nhuoc_lan=(3.10, .75, -14, 1.03)),
    'doc': dict(le_hai_trieu=(.04, -.9, 0, 1.08), ma_phi_van=(-1.24, .15, 10, 1.0), do_thach_kien=(1.42, .05, -8, 1.02), kieu_thanh_moc=(-1.62, 3.3, 14, 1.34), sa_nhuoc_lan=(1.98, 2.4, -10, 1.20))}

def dat_tuong(ma, x, y, z, k):
    cu = set(bpy.data.objects); tb.DEN_VAT.clear(); tb.TUONG[ma][0](False); tuong_voc.gan_khop(); tuong_dien.nghi(ma, .25); g = bpy.data.objects.new(ma, None); bpy.context.collection.objects.link(g)
    for p, e, m in tb.DEN_VAT:
        l = bpy.data.lights.new('v', 'POINT'); l.energy = e * 1.6; l.color = m; l.shadow_soft_size = .05; o = bpy.data.objects.new('v', l); o.location = p; bpy.context.collection.objects.link(o)
    for o in set(bpy.data.objects) - cu - {g}:
        if o.parent is None: o.parent = g
    g.location = (x, y, 0); g.rotation_euler = (0, 0, math.radians(z)); g.scale = [k] * 3

def day_bien():
    """Đáy biển vừa cạn: cát gợn sóng, trũng dần ra xa."""
    n, m = 620, 560; u = np.linspace(-1, 1, n); x = np.sign(u) * np.abs(u) ** 1.5 * 34; y = -6.5 + np.linspace(0, 1, m) ** 2.1 * 78; X, Y = np.meshgrid(x, y, indexing='ij'); q = np.c_[X.ravel(), Y.ravel(), 0 * X.ravel()]
    song = np.sin(q[:, 1] * 15 + 2.4 * nhieu(q, .9, 3) + 1.2 * nhieu(q, 2.6, 8)); gan = np.clip(1 - (q[:, 1] - 2) / 16, 0, 1); go = nhieu(q, .55, 5)
    z = .10 * go + .016 * song * gan - .030 * np.clip(q[:, 1] - 5, 0, 60) ** 1.05; ho = np.clip(-go * 1.6 - .25, 0, 1)[:, None]
    c = hx('#6a5a4c') * (1 + .30 * nhieu(q, 1.8, 6))[:, None] * (1 + .22 * song * gan)[:, None]; c = c * (1 - ho) + hx('#2c2f38') * ho
    i = np.arange(n * m).reshape(n, m); a, b, d, e = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel(); td.luoi(np.c_[q[:, :2], z], np.r_[np.c_[a, b, d], np.c_[a, d, e]], c, 'cat')

def da(p, k_, i, mau='#55505f'):
    r = RS(i); N_ = r.normal(size=(13, 3)); N_ /= np.linalg.norm(N_, axis=1, keepdims=True); K = r.uniform(.6, 1, 13)
    def f(P): reu = np.clip(P[:, 2] / k_ * 1.4 + nhieu(P / k_, 2.2, i), 0, 1)[:, None] * .7; return (P @ N_.T - K * k_).max(1) - .03 * k_ * nhieu(P / k_, 3, i), hx(mau) * (1 - reu) + hx('#35503f') * reu
    td.dung_o(f, V(-1, -1, -1) * k_ * 1.4, V(1, 1, 1) * k_ * 1.4, k_ / 16, 'da_tang', V(*p))

def xuong_ca():
    """Hai hàng xương sườn cao như cổng, và sống lưng gãy nằm phía sau."""
    r = RS(12)
    for i, y in enumerate((1.6, 4.0, 6.6, 9.6, 13.2, 17.5)):
        for s in (-1, 1):
            H = (5.6, 6.0, 6.0, 5.7, 5.1, 4.4)[i] * r.uniform(.95, 1.04); W = (4.9, 5.2, 5.3, 5.1, 4.7, 4.1)[i]; gay = {(1, 1): .66, (3, -1): .55, (4, 1): .7}.get((i, s), 1.)
            q = td.cong([V(s * W * .90, y + .3, -.5), V(s * W * 1.06, y, H * .32), V(s * W * .92, y - .15, H * .68), V(s * W * .54, y - .3, H * .95), V(s * W * .20, y - .35, H * 1.02)], 90); m = int(90 * gay); q = q[:m]; t = np.linspace(0, 1, 90)[:m]; b = .235 * (1 - .62 * t) * (1 + .10 * np.sin(t * 23 + i)); b[-3:] *= (.92, .8, .55)
            c = hx('#8f8468')[None] * (.80 + .45 * nhieu(q, 2.6, i + 3))[:, None]; w = np.clip(1.5 - q[:, 2] / 1.1, 0, 1)[:, None] * .75; c = c * (1 - w) + hx('#3f5a49') * w; td.ong_cong(q, b, c.clip(0, 1), 'xuong_ca', 20)
            for j in range(9):  # rong biển vắt trên sườn
                k = r.randint(10, m - 4); p = q[k] - V(0, b[k] * .6, b[k] * .5); L = r.uniform(.25, .8); td.ong_cong(td.cong([p, p + V(r.normal() * .05, -.03, -L * .5), p + V(r.normal() * .10, -.02, -L)], 10), np.linspace(.022, .006, 10), ('#1d3a2a', '#33492a', '#1b352f')[j % 3], 'vai', 5)

def thap():
    """Thành phố cũ dưới đáy: mấy tháp đá xếp bậc, đổ nghiêng, chỉ còn bóng trong sương."""
    r = RS(5)
    for i, (x, y, h, w) in enumerate(((-13, 26, 9.0, 1.9), (-8.6, 34, 13.5, 2.3), (-20, 33, 12.0, 2.8), (12.5, 27, 10.5, 2.0), (19, 35, 14.5, 3.0), (7.6, 42, 12.0, 2.4), (-27, 44, 13, 3.4), (29, 46, 16, 3.4))):
        z = -1.6; k = w
        while z < h:
            d = r.uniform(1.0, 1.9); a = r.uniform(-.10, .10); bpy.ops.mesh.primitive_cube_add(size=1, location=(x + (z / h) ** 2 * w * .5 * (-1) ** i, y, z + d / 2), rotation=(0, a * .25, .5 + i + a)); o = bpy.context.object; o.scale = (k, k, d * .97); b = o.modifiers.new('b', 'BEVEL'); b.width = .10; o.data.materials.append(td.vat_lieu('thap')); k *= r.uniform(.84, .98); z += d
        k *= 1.3; bpy.ops.mesh.primitive_cube_add(size=1, location=(x + w * .5 * (-1) ** i, y, z + .3), rotation=(0, .12 * (-1) ** i, .5 + i)); o = bpy.context.object; o.scale = (k * 1.25, k * 1.25, .7); o.data.materials.append(td.vat_lieu('thap'))

def vat_xuong():
    """Xương phơi lâu ngày: rỗ, nứt dọc, bám rêu loang lổ."""
    m = td.vat_lieu('xuong_ca'); t = m.node_tree; N, K = t.nodes.new, t.links.new; b = t.nodes['Principled BSDF']; tc = N('ShaderNodeTexCoord'); a = N('ShaderNodeTexNoise'); a.inputs['Scale'].default_value = 1.6; a.inputs['Detail'].default_value = 9; K(tc.outputs['Object'], a.inputs[0])
    r = N('ShaderNodeMapRange'); r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[3].default_value, r.inputs[4].default_value = .42, .62, .35, 1.15; K(a.outputs[0], r.inputs[0]); x = N('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; K(b.inputs['Base Color'].links[0].from_socket, x.inputs[6]); K(r.outputs[0], x.inputs[7]); K(x.outputs[2], b.inputs['Base Color'])

def vat_vun(kieu):
    r = RS(21)
    for i, (x, y, k) in enumerate(((-4.6, -1.5, .42), (-4.0, -2.2, .22), (4.7, -1.7, .48), (4.1, -2.5, .24), (-2.3, -2.7, .15), (2.2, -2.9, .17), (-6.2, .6, .7), (6.4, .4, .75), (-.9, -3.1, .10), (5.5, -3.0, .30), (-5.6, -3.1, .34), (-2.1, 3.5, .4), (2.6, 4.2, .5), (.7, 6.0, .5), (-1.5, -2.9, .13), (1.7, -2.5, .12))): da((x, y, k * .25), k, i + 60)
    for i in range(54):  # vỏ sò, đá cuội
        x, y = r.uniform(-5.5, 5.5), r.uniform(-4.6, 1.5); k = r.uniform(.018, .05); da((x, y, .02), k, i + 200, ('#d8c9a8', '#6b6470', '#8b7b68')[i % 3])
    for i in range(46):  # đám rong nằm rạp
        x, y = r.uniform(-6, 6), r.uniform(-4.2, 3); a = r.uniform(0, 6.28)
        for j in range(7): b = a + r.normal() * .5; L = r.uniform(.15, .42); td.ong_cong(td.cong([V(x, y, .02), V(x + math.cos(b) * L * .5, y + math.sin(b) * L * .5, .07), V(x + math.cos(b) * L, y + math.sin(b) * L, .025)], 8), np.linspace(.013, .003, 8), ('#35603d', '#54743a', '#5b3a35')[(i + j) % 3], 'vai', 5)

def chup(ra, kieu, w, mau):
    M = MAY[kieu]; h = round(w / M['tile']); bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = mau; c.use_denoising = True; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.max_bounces = 4; c.diffuse_bounces = 2; s.render.film_transparent = True; s.render.resolution_x, s.render.resolution_y = w, h; s.view_settings.view_transform = 'Standard'
    td.VL.clear(); td.CHAT['cat'] = (.52, 0, [(7, .5, 1)], 0, .4, 0); td.CHAT['xuong_ca'] = (.72, 0, [(3.5, 1.6, .5)], .3, .5, 0); td.CHAT['thap'] = (.8, 0, [(1.2, .8, 1)], 0, 0, 0); td.MIN[0] = float(os.environ.get('THO', 1)); wd = bpy.data.worlds.new('t'); s.world = wd; wd.use_nodes = True; b = wd.node_tree.nodes['Background']; b.inputs[0].default_value = (.10, .20, .50, 1); b.inputs[1].default_value = .42
    for ma, q in HANG[kieu].items(): dat_tuong(ma, *q); print('xong', ma, flush=True)
    day_bien(); xuong_ca(); thap(); vat_vun(kieu)
    td.den((.55, 1.0, .62), 3.4, (.42, .64, 1), .03)  # trăng sau lưng, hơi lệch phải
    for p, d, e, m, o in (((-5.2, -6.2, 2.0), (-.3, 0, 1.1), 900, (1, .50, .20), .8), ((4.5, -8, 3.4), (0, 0, 1.2), 200, (.55, .66, 1), 2.5), ((4.6, -4.6, 1.5), (2.6, .6, 1.2), 230, (1, .56, .26), .8), ((-5.5, 3.5, 3.6), (0, 0, 1.6), 420, (.36, .62, 1), 1.2), ((5.6, 3.6, 3.6), (0, 0, 1.6), 420, (.36, .62, 1), 1.2)): td.den(p=p, dich=d, manh=e, mau=m, co=o)
    vat_xuong()
    m = bpy.data.cameras.new('m'); o = bpy.data.objects.new('m', m); bpy.context.collection.objects.link(o); s.camera = o; o.location = M['p']; o.rotation_euler = (math.pi / 2, 0, 0); m.sensor_fit = 'HORIZONTAL'; m.sensor_width = 36; m.lens = 36 / M['rong']; m.shift_y = (M['chan'] - .5) / M['tile']; m.clip_end = 400
    L = bpy.context.view_layer; L.use_pass_position = True; L.use_pass_z = True; i = s.render.image_settings
    if hasattr(i, 'media_type'): i.media_type = 'MULTI_LAYER_IMAGE'
    i.file_format = 'OPEN_EXR_MULTILAYER'; i.color_depth = '32'; s.render.filepath = ra; bpy.ops.render.render(write_still=True)

def hoan(f, ra, kieu):
    import OpenEXR; L = {}
    for p in OpenEXR.File(f, separate_channels=True).parts:
        for q, v in p.channels.items(): L['.'.join(q.split('.')[-2:])] = v.pixels.astype('f4')
    M = MAY[kieu]; A = L['Combined.A'][..., None].clip(0, 1); m = np.stack([L['Combined.' + q] for q in 'RGB'], -1); H, W = A.shape[:2]; k = W / (1600 if kieu == 'ngang' else 700); y, x = np.mgrid[:H, :W].astype('f4'); u, v = x / W, y / H; G = lambda a, s: np.stack([gaussian_filter(a[..., i], s) for i in range(3)], -1)
    # Trời: trăng tròn ngay sau thủ lĩnh giữa, mây mỏng, sao
    t = np.clip(v / M['chan'], 0, 1)[..., None]; N = np.array([.018, .030, .085]) * (1 - t) + np.array([.075, .165, .300]) * t ** 1.6; R = .118 if kieu == 'ngang' else .25; cx, cy = .5, (.36 if kieu == 'ngang' else .375); d = np.hypot(x - cx * W, y - cy * H) / W
    r = RS(4); sao = np.zeros((H, W), 'f4'); n = 700; sao[(r.uniform(0, .6, n) * H).astype(int), r.randint(0, W, n)] = r.uniform(.2, 1, n) ** 4 * 9 * k ** 2; N = N + gaussian_filter(sao, .75 * k)[..., None] * np.array([.8, .9, 1])
    N = N + np.exp(-(d / (R * 1.35)) ** 2)[..., None] * np.array([.22, .36, .52]) + np.exp(-(d / (R * 3.2)) ** 2)[..., None] * np.array([.07, .13, .22]); g = td.mo(H, W, 11, ((34 * k, 34 * k), 1), ((12 * k, 12 * k), .35), ((3 * k, 3 * k), .18)); g = np.clip(g, -1.4, .5); tr = np.clip((R - d) * W / 1.6, 0, 1)[..., None]; N = N * (1 - tr) + np.array([.86, .90, .95]) * (.86 + .13 * g[..., None]) * (.80 + .20 * (d / R)[..., None] ** 2) * tr
    may = np.clip(.10 + .42 * td.mo(H, W, 9, ((16 * k, 150 * k), 1), ((6 * k, 50 * k), .5)), 0, 1) * td.bam(.05, .45, v) * (1 - td.bam(M['chan'] - .10, M['chan'], v)); may = may * (1 - .72 * tr[..., 0]); N = N * (1 - .62 * may[..., None]) + np.array([.060, .110, .200]) * may[..., None] * (1 + 2.2 * np.exp(-(d / (R * 1.8)) ** 2))[..., None] * .62
    c = m / np.maximum(A, 1e-4); c = td.srgb((c * 1.30).clip(0, 8)); c = c / (1 + .32 * np.clip(c - .65, 0, 9)); l = c.mean(-1, keepdims=True); c = l + (c - l) * 1.22; e = np.clip(c, 0, 1); c = c * .6 + e * e * (3 - 2 * e) * .4; c = c + (c - G(c, 1.5 * k)) * .45
    z = L['Position.Y'][..., None] - M['p'][1]; su = np.where(A > .02, 1 - np.exp(-np.clip(z - 10.5, 0, 200) / 26), 0) * .90; mu = N * 0 + np.array([.095, .200, .335]) + np.exp(-(np.abs(x - cx * W) / W / (R * 2.6)) ** 2)[..., None] * np.array([.09, .13, .17]); c = c * (1 - su) + mu * su; o = N * (1 - A) + c * A
    s = np.clip(o - .74, 0, 1.2); o = o + G(s, 4 * k) * .30 + G(s, 18 * k) * .36 + G(s, 60 * k) * .34; dd = np.hypot((u - .5) * .92, (v - .5) * .8)[..., None]; o = o * (1 - .80 * np.clip(dd - .36, 0, 1)); Image.fromarray((o.clip(0, 1) * 255 + .5).astype('u1')).save(ra + '.webp', quality=86, method=6)
    from scipy.ndimage import median_filter; xa = np.where(A[..., 0] > .5, L['Position.Z'], np.where(v > M['chan'], CAO0, CAO1)); xa = median_filter(xa, 3); Image.fromarray(((xa - CAO0) / (CAO1 - CAO0) * 255).clip(0, 255).round().astype('u1')).save(ra + '_cao.png', optimize=True)

if __name__ == '__main__':
    if VIEC[0] == 'chup': chup(os.path.abspath(VIEC[1]), VIEC[2], int(VIEC[3]), int(VIEC[4]))
    else: hoan(VIEC[1], VIEC[2], VIEC[3])
