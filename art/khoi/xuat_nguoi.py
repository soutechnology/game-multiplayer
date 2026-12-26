"""Chụp tướng dựng từ thân người thật: python xuat_nguoi.py <mã> <thư mục ra> <kiểu> [cỡ ngang] [số mẫu]
Kiểu: ca (cả người, cảnh đêm), trong (cả người, nền trong suốt), mat, tay_L, tay_R, chan (soi gần). Biến LUONG: số luồng."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy
from mathutils import Vector
_a, sys.argv = sys.argv, [sys.argv[0], 'that']
import tuong_dem as td, xuat_tuong_dem as xt, tuong_nguoi_that as tn, vat_lieu_that
from hinh_khoi import hx, nhieu
sys.argv = _a
def main(ma, ra, kieu='ca', w=720, mau=16):
    os.makedirs(ra, exist_ok=True); h = int(w * 1192 / 900) if kieu in ('ca', 'trong') else w; bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = mau; c.use_denoising = True; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.max_bounces = 5; c.diffuse_bounces = 3; s.render.film_transparent = True; s.render.resolution_x, s.render.resolution_y = w, h; s.view_settings.view_transform = 'Standard'
    if os.environ.get('LUONG'): s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ['LUONG'])
    td.VL.clear(); tn.VL.clear(); td.MIN[0] = 1.; wd = bpy.data.worlds.new('t'); s.world = wd; wd.use_nodes = True; b = wd.node_tree.nodes['Background']; phe = tn.TUONG[ma][1]; n_ = wd.node_tree.nodes; g_ = n_.new('ShaderNodeTexCoord'); x_ = n_.new('ShaderNodeSeparateXYZ'); r_ = n_.new('ShaderNodeValToRGB'); l_ = wd.node_tree.links.new; l_(g_.outputs['Generated'], x_.inputs[0]); mr = n_.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -1; l_(x_.outputs[2], mr.inputs[0]); l_(mr.outputs[0], r_.inputs[0]); e_ = r_.color_ramp.elements; e_[0].position, e_[0].color = .40, (*hx('#7d6d42'), 1); e_[1].position, e_[1].color = .95, (*hx('#6f9fdc'), 1); k_ = e_.new(.52); k_.color = (*hx('#f2ead8'), 1); l_(r_.outputs[0], b.inputs[0]); b.inputs[1].default_value = .62; vat_lieu_that.nap(td, tn)
    d = tn.TUONG[ma][0]()
    if kieu == 'ca': canh_ngay()
    T = np.array([0, 0, 1.15]); D = xt.den
    D((-2.2, -3.4, 3.2), T, 270, (1, .93, .82), 1.0); D((2.6, -2.8, 1.8), T, 30, (.78, .87, 1), 2.2); D((1.8, 2.0, 2.8), T, 150, (1, .92, .78), 1.0); D((-2.0, 1.8, 2.2), T, 90, (.75, .87, 1), .9)
    k = bpy.data.cameras.new('m'); o = bpy.data.objects.new('m', k); bpy.context.collection.objects.link(o); s.camera = o; k.sensor_fit = 'VERTICAL'; k.sensor_height = 36
    if kieu in ('ca', 'trong'): p, t, cao = V3(.14, -7.2, .95), V3(d.get('x', 0), 0, 1.16), 2.90
    else: t, huong, cao = d[kieu]; t = V3(*t); huong = V3(*huong); p = t + huong / np.linalg.norm(huong) * 3.2
    o.location = p; k.lens = 36 * np.linalg.norm(p - t) / cao; o.rotation_euler = Vector(t - p).to_track_quat('-Z', 'Y').to_euler(); i = s.render.image_settings
    if hasattr(i, 'media_type'): i.media_type = 'MULTI_LAYER_IMAGE'
    i.file_format = 'OPEN_EXR_MULTILAYER'; i.color_depth = '16'; bpy.context.view_layer.update(); from bpy_extras.object_utils import world_to_camera_view as wc; q = wc(s, o, Vector(d['mat'][0])); N = None if kieu == 'trong' else nen_ngay(w, h, phe)
    f = f'{ra}/{ma}-{kieu}.exr'; s.render.filepath = f; bpy.ops.render.render(write_still=True); hoan(f, f'{ra}/{ma}-{kieu}.png', N)
def nen_ngay(w, h, phe):
    """Nền chiều tối trước trận: mây nặng, vệt nắng cuối chân trời, đồi cỏ úa, lều da của phe."""
    from scipy.ndimage import gaussian_filter as gf; from PIL import Image, ImageDraw; C = xt.srgb8; y, x = np.mgrid[:h, :w].astype('f4'); v = (y / h)[..., None]; t = np.clip(v / .78, 0, 1); N = C('#27303f') * (1 - t) ** 1.2 + C('#c98f5c') * t ** 1.7 + C('#5b5a63') * (t * (1 - t) * 1.6); g = gf(np.random.RandomState(7).normal(size=(h, w)), (h * .022, w * .075)); g /= g.std(); may = np.clip(.42 * g - .05 + .25 * np.sin(v[..., 0] * 9), 0, 1)[..., None]; N = N * (1 - may * .55) + may * .55 * (C('#4a4d58') * (1 - t) + C('#e3b27c') * t)
    X = np.linspace(0, 1, 120); tu8 = lambda c: tuple(int(q * 255) for q in c)
    def lop(ve, mo): nonlocal N; im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); ve(ImageDraw.Draw(im)); a = np.asarray(im).astype('f4') / 255; a[..., :3] *= a[..., 3:]; a = np.stack([gf(a[..., i], mo * w / 640) for i in range(4)], -1); N = N * (1 - a[..., 3:]) + a[..., :3]
    doi = lambda y0, cao, k, p, c: lambda d: d.polygon([(q * w, h * (y0 - cao * (.5 + .5 * math.sin(q * k + p)))) for q in X] + [(w, h), (0, h)], fill=tu8(C(c)))
    def leu(d):
        for x0, y0, r in ((.10, .765, .13), (.90, .775, .16), (.70, .745, .075)):
            q = lambda a, b: (x0 * w + a * r * w, y0 * h - b * r * w); [d.line([q(-.10, 2.15), q(.12, 1.75)], fill=(110, 80, 60, 255), width=max(2, w // 130)), d.line([q(.10, 2.15), q(-.12, 1.75)], fill=(110, 80, 60, 255), width=max(2, w // 130))]; d.polygon([q(-1, 0), q(-.05, 1.85), q(.05, 1.85), q(1, 0)], fill=tu8(C('#8a6a4a'))); d.polygon([q(.05, 1.85), q(1, 0), q(.25, 0)], fill=tu8(C('#5d4632'))); d.polygon([q(-.22, 0), q(-.02, .95), q(.18, 0)], fill=tu8(C('#2f221a'))); d.polygon([q(-.62, .70), q(-.55, .84), q(.55, .84), q(.62, .70)], fill=tu8(C(xt.tb.PHE[phe]) * .62))
    lop(doi(.72, .10, 7, .6, '#5a5560'), 7); lop(doi(.76, .06, 9, 2.4, '#4e4a38'), 5); lop(leu, 4); lop(doi(.80, .025, 6, 1.0, '#5c5133'), 5); return N
def canh_ngay():
    """Bãi cỏ dưới chân cho ảnh cả người."""
    r = np.random.RandomState(3); k = 160; x, y = np.meshgrid(np.linspace(-4, 4, k), np.linspace(-3, 3.2, k)); z = .03 * np.sin(x * 2.1 + y) + .02 * np.sin(y * 3.3) - .02; P = np.c_[x.ravel(), y.ravel(), z.ravel()]; i = np.arange(k * k).reshape(k, k); t = np.r_[np.c_[i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel()], np.c_[i[:-1, :-1].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()]]; g = nhieu(P, 1.6, 4)[:, None]; td.luoi(P, t, (hx('#5f5836') * (1 - .5 * np.clip(g + .3, 0, 1)) + hx('#7a5f40') * .5 * np.clip(g + .3, 0, 1)).clip(0, 1), 'dat')
    n = 60000; x, y = r.uniform(-3, 3, n), r.uniform(-2.2, 3.0, n); o = .5 + .5 * np.sin(x * 2.7 + 1.3 * y) * np.cos(y * 2.1 - x); goc = np.c_[x, y, .03 * np.sin(x * 2.1 + y) + .02 * np.sin(y * 3.3) - .025]; td.long(goc, np.c_[r.normal(.35, .35, n), r.normal(0, .3, n), np.ones(n)], .05 + .10 * o, .0030, ['#6b6436', '#857444', '#9a8350', '#4f4e2c'], 1, cong_=.15)
def hoan(f, ra, N):
    """Tráng ảnh: giữ sắc da, nén chỗ sáng êm, quầng sáng chỉ quanh chỗ thật chói."""
    import OpenEXR; from PIL import Image; from scipy.ndimage import gaussian_filter; L = {'.'.join(q.split('.')[-2:]): v.pixels.astype('f4') for p in OpenEXR.File(f, separate_channels=True).parts for q, v in p.channels.items()}; os.remove(f); A = L['Combined.A'][..., None].clip(0, 1); m = np.stack([L['Combined.' + q] for q in 'RGB'], -1) / np.maximum(A, 1e-4); h, w = A.shape[:2]; G = lambda v, s: np.stack([gaussian_filter(v[..., i], s) for i in range(v.shape[-1])], -1); d = m.max(-1, keepdims=True); k = np.where(d > .55, .55 + .45 * (1 - np.exp(-(d - .55) / .45)), d); choi = np.clip(d - 1.6, 0, 2) / 4; v = m * (k / np.maximum(d, 1e-4)); v = v + (k - v) * choi; v = td.srgb(v.clip(0, 1)); v = v + (v - G(v, 1.4 * w / 900)) * .35; s = np.clip(m - 1.3, 0, 1.5) * A; q = w / 800; b = G(s, 5 * q) * .16 + G(s, 22 * q) * .14
    if N is None: a = np.maximum(A, b.max(-1, keepdims=True).clip(0, 1) * (A < 1)); x = np.concatenate([((v * A + b) / np.maximum(a, 1e-3)).clip(0, 1) * (a > .01), a], -1)
    else: bong = gaussian_filter(A[..., 0], .018 * w)[..., None]; v = N * (1 - .18 * bong) * (1 - A) + v * A; v = v + b; y, x = np.mgrid[:h, :w]; d = np.hypot(x / w - .5, (y / h - .46) * .95)[..., None]; x = v * (1 - .35 * np.clip(d - .42, 0, 1))
    Image.fromarray((x.clip(0, 1) * 255 + .5).astype('u1')).save(ra, compress_level=2)
def V3(*a): return np.array(a, float)
if __name__ == '__main__': main(*sys.argv[1:4], *map(int, sys.argv[4:6]))
