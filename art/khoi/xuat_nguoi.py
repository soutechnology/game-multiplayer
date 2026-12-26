"""Chụp tướng dựng từ thân người thật: python xuat_nguoi.py <mã> <thư mục ra> <kiểu> [cỡ ngang] [số mẫu]
Kiểu: ca (cả người, cảnh đêm), trong (cả người, nền trong suốt), mat, tay_L, tay_R, chan (soi gần). Biến LUONG: số luồng."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy
from mathutils import Vector
_a, sys.argv = sys.argv, [sys.argv[0], 'that']
import tuong_dem as td, xuat_tuong_dem as xt, tuong_nguoi_that as tn
from hinh_khoi import hx
sys.argv = _a
def main(ma, ra, kieu='ca', w=720, mau=16):
    os.makedirs(ra, exist_ok=True); h = int(w * 1192 / 900) if kieu in ('ca', 'trong') else w; bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = mau; c.use_denoising = True; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.max_bounces = 5; c.diffuse_bounces = 3; s.render.film_transparent = True; s.render.resolution_x, s.render.resolution_y = w, h; s.view_settings.view_transform = 'Standard'
    if os.environ.get('LUONG'): s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ['LUONG'])
    td.VL.clear(); tn.VL.clear(); td.MIN[0] = 1.; wd = bpy.data.worlds.new('t'); s.world = wd; wd.use_nodes = True; b = wd.node_tree.nodes['Background']; phe = tn.TUONG[ma][1]; m = hx('#8fa6d8') * .8 + hx(xt.tb.PHE[phe]) * .2; b.inputs[0].default_value = (*m, 1); b.inputs[1].default_value = .55
    d = tn.TUONG[ma][0]()
    if kieu == 'ca': td.boi_canh()
    vien = tuple(np.array([.45, .62, 1]) * .6 + xt.srgb8(xt.tb.PHE[phe]) * .4); T = np.array([0, 0, 1.15]); D = xt.den
    D((-1.9, -2.9, 2.6), T, 105, (1, .88, .74), .9); D((2.3, -2.4, 1.5), T, 34, (.70, .78, 1), 1.5); D((1.6, 1.9, 2.4), T, 190, vien, .6); D((-1.9, 1.6, 2.0), T, 90, vien, .5); D((-1.6, -1.9, .3), T, 26, (1, .55, .25), .4)
    k = bpy.data.cameras.new('m'); o = bpy.data.objects.new('m', k); bpy.context.collection.objects.link(o); s.camera = o; k.sensor_fit = 'VERTICAL'; k.sensor_height = 36
    if kieu in ('ca', 'trong'): p, t, cao = V3(.14, -7.2, .95), V3(d.get('x', 0), 0, 1.16), 2.75
    else: t, huong, cao = d[kieu]; t = V3(*t); huong = V3(*huong); p = t + huong / np.linalg.norm(huong) * 3.2
    o.location = p; k.lens = 36 * np.linalg.norm(p - t) / cao; o.rotation_euler = Vector(t - p).to_track_quat('-Z', 'Y').to_euler(); i = s.render.image_settings
    if hasattr(i, 'media_type'): i.media_type = 'MULTI_LAYER_IMAGE'
    i.file_format = 'OPEN_EXR_MULTILAYER'; i.color_depth = '16'; bpy.context.view_layer.update(); from bpy_extras.object_utils import world_to_camera_view as wc; q = wc(s, o, Vector(d['mat'][0])); N = None if kieu == 'trong' else xt.nen(w, h, phe, q.x + .1, 1 - q.y - .02, .23 if kieu == 'ca' else .6)
    f = f'{ra}/{ma}-{kieu}.exr'; s.render.filepath = f; bpy.ops.render.render(write_still=True); hoan(f, f'{ra}/{ma}-{kieu}.png', N)
def hoan(f, ra, N):
    """Tráng ảnh: giữ sắc da, nén chỗ sáng êm, quầng sáng chỉ quanh chỗ thật chói."""
    import OpenEXR; from PIL import Image; from scipy.ndimage import gaussian_filter; L = {'.'.join(q.split('.')[-2:]): v.pixels.astype('f4') for p in OpenEXR.File(f, separate_channels=True).parts for q, v in p.channels.items()}; os.remove(f); A = L['Combined.A'][..., None].clip(0, 1); m = np.stack([L['Combined.' + q] for q in 'RGB'], -1) / np.maximum(A, 1e-4); h, w = A.shape[:2]; G = lambda v, s: np.stack([gaussian_filter(v[..., i], s) for i in range(v.shape[-1])], -1); d = m.max(-1, keepdims=True); k = np.where(d > .55, .55 + .45 * (1 - np.exp(-(d - .55) / .45)), d); choi = np.clip(d - 1.6, 0, 2) / 4; v = m * (k / np.maximum(d, 1e-4)); v = v + (k - v) * choi; v = td.srgb(v.clip(0, 1)); v = v + (v - G(v, 1.4 * w / 900)) * .35; s = np.clip(m - 1.3, 0, 1.5) * A; q = w / 800; b = G(s, 5 * q) * .16 + G(s, 22 * q) * .14
    if N is None: a = np.maximum(A, b.max(-1, keepdims=True).clip(0, 1) * (A < 1)); x = np.concatenate([((v * A + b) / np.maximum(a, 1e-3)).clip(0, 1) * (a > .01), a], -1)
    else: bong = gaussian_filter(A[..., 0], .018 * w)[..., None]; v = N * (1 - .35 * bong) * (1 - A) + v * A; xt.tan_lua(v, 0, h, w); v = v + b; y, x = np.mgrid[:h, :w]; d = np.hypot(x / w - .5, (y / h - .46) * .95)[..., None]; x = v * (1 - .8 * np.clip(d - .42, 0, 1))
    Image.fromarray((x.clip(0, 1) * 255 + .5).astype('u1')).save(ra, compress_level=2)
def V3(*a): return np.array(a, float)
if __name__ == '__main__': main(*sys.argv[1:4], *map(int, sys.argv[4:6]))
