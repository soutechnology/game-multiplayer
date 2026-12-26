"""Chụp tướng đêm lửa trại: python xuat_tuong_dem.py <mã> <thư mục ra> [chan_dung|toan_than|dung|oai] [cỡ ngang] [số mẫu] [số khung cử động]
Có số khung thì ra <mã>_00.png… lặp liền; không thì ra một ảnh <mã>.png. dung: đứng thở, oai: ra oai một lượt, cả hai nền trong suốt.
Biến THO=2: nặn thô để xem nháp, LUONG: số luồng, CHI=0,4: chỉ chụp vài khung."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tuong_bo as tb, tuong_dem as td, tuong_than as tt, tuong_voc as tv, tuong_dien as dien
import numpy as np, bpy
from mathutils import Vector
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter
from hinh_khoi import hx, nhieu
RS = np.random.RandomState
def srgb8(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
def bong_nen(phe, lop, w, h):
    """Bóng cảnh xa của từng phe, vẽ thành mặt nạ."""
    im = Image.new('L', (w, h), 0); d = ImageDraw.Draw(im); r = RS(40 + lop); s = w / 1000; Y = h * (.80 if lop == 0 else .92); P = lambda *q: d.polygon([(x * s, y) for x, y in q], fill=255)
    if phe == 'lam_uoc':
        for x in ((60, 210, 700, 870, 960) if lop == 0 else (-20, 130, 1010)): k = r.uniform(26, 44) * (1 + lop * .7); P((x - k, h), (x - k * .6, 0), (x + k * .6, 0), (x + k, h)); [d.ellipse([(x + dx - 150) * s, (dy - 90) * s, (x + dx + 150) * s, (dy + 90) * s], fill=255) for dx, dy in ((0, 0), (90, 40), (-90, 30))]
    elif phe == 'thach_tran':
        for x in ((110, 260, 740, 900) if lop == 0 else (0, 990)): k = r.uniform(60, 95); t = r.uniform(.22, .42) * h; P((x - k, h), (x - k * .85, t + 20 * s), (x + k * .7, t), (x + k, h)); P((x - k * 1.5, t + 60 * s), (x - k * 1.4, t), (x + k * 1.4, t - 12 * s), (x + k * 1.5, t + 50 * s))
    elif phe == 'hai_dang':
        P((840, h), (862, h * .22), (900, h * .22), (922, h)); P((830, h * .22), (932, h * .22), (900, h * .16), (862, h * .16)); u = np.linspace(0, 1000, 160); P(*zip(u, Y - 40 * s * np.abs(np.sin(u / 95 + lop)) ** .7), (1000, h), (0, h))
    elif phe == 'ky_nguyen':
        for x in ((130, 850) if lop == 0 else (1010,)): P((x - 170, h), (x - 60, h * .42), (x - 25, h * .30), (x + 5, h * .42), (x + 170, h)); d.line([(x - 45) * s, h * .24, (x + 5) * s, h * .46], fill=255, width=int(9 * s) + 1); d.line([(x + 0) * s, h * .24, (x - 45) * s, h * .46], fill=255, width=int(9 * s) + 1)
        for i in range(160): x = r.uniform(-60, 1000); l = r.uniform(60, 200); d.line([(x * s, h), ((x + l * .2) * s, h - l * .7 * s), ((x + l * .55) * s, h - l * s)], fill=255, width=int(5 * s) + 1)
    elif phe == 'sa_lu': u = np.linspace(0, 1000, 160); P(*zip(u, Y - (120 if lop == 0 else 50) * s * np.sin(u / 1000 * 5 + 1 + lop * 2)), (1000, h), (0, h)); lop or [P((x - 60, h), (x - 50, h * t), (x - 5, h * (t - .10)), (x + 45, h * (t + .03)), (x + 60, h)) for x, t in ((120, .45), (880, .38))]
    else: u = np.linspace(0, 1000, 240); P(*zip(u, Y - (230 if lop == 0 else 70) * s * np.abs(np.sin(u / 1000 * 4.7 + .6 + lop)) ** 2.2), (1000, h), (0, h))
    return gaussian_filter(np.asarray(im).astype('f4') / 255, (5 if lop == 0 else 3) * s)[..., None]
def nen(w, h, phe, cx, cy, R):
    """Trời đêm ngả màu phe, trăng lớn sau đầu, bóng cảnh, ánh lửa góc trái."""
    c = srgb8(tb.PHE[phe]); y, x = np.mgrid[:h, :w].astype('f4'); u, v = x / w, y / h; toi = np.array([.030, .040, .095]) * .55 + c * .11; N = toi * (1.15 - .3 * v[..., None]); d = np.hypot(x - cx * w, y - cy * h) / w; N = N + np.exp(-(d / (R * 1.9)) ** 2)[..., None] * (c * .55 + .04) + np.exp(-(d / (R * 3.6)) ** 2)[..., None] * c * .22; g = td.mo(h, w, 3, ((40, 40), 1), ((14, 14), .5)); tr = td.bam(R + .004, R - .004, d)[..., None]; trang = np.clip(np.array([.90, .92, .96]) * .62 + c * .66, 0, 1) * (.88 + .07 * g[..., None]) * (.72 + .28 * (d / R)[..., None] ** 2); N = N * (1 - tr) + trang * tr
    for lop, (m, a) in enumerate(((c * .20 + .035, .80), (c * .07 + .012, .95))): k = bong_nen(phe, lop, w, h) * a; k = k * (1 - .75 * tr) if lop == 0 else k; N = N * (1 - k) + m * k
    k = np.clip(.5 + .28 * td.mo(h, w, 5, ((36, 190), 1), ((14, 70), .5)), 0, 1) * td.bam(.45, .95, v) * .5; N = N * (1 - k[..., None]) + (c * .30 + .08) * k[..., None]; return N + np.exp(-(((u + .02) / .45) ** 2 + ((v - .98) / .34) ** 2))[..., None] * np.array([.85, .30, .06]) * .75
def tan_lua(v, t, h, w, n=46):
    """Tàn than bay lên, lặp liền sau một vòng."""
    r = RS(6)
    for i in range(n):
        u = (r.uniform() + t) % 1; px = (r.uniform(.0, .95) ** 1.3 + .035 * math.sin(6.283 * (u + r.uniform()))) * w; py = (1.02 - u * 1.0) * h; R = r.uniform(.9, 2.4) * h / 800 * (1 + (r.uniform() > .92) * 1.8); m = r.uniform(.35, 1) * min(1, u * 8, (1 - u) * 5); q = int(R * 7) + 2; X, Y = int(px), int(py); a, b, c, d = max(0, Y - q), min(h, Y + q), max(0, X - q), min(w, X + q)
        if a < b and c < d: yy, xx = np.mgrid[a:b, c:d]; dd = np.hypot(xx - px, (yy - py) * .7); v[a:b, c:d] += ((np.exp(-(dd / R) ** 2) * 1.4 + np.exp(-(dd / R / 3) ** 2) * .3) * m)[..., None] * np.array([1, .50, .14])
def hoan(f, ra, N, t, kieu):
    trong = N is None
    import OpenEXR; L = {}
    for p in OpenEXR.File(f, separate_channels=True).parts:
        for q, v in p.channels.items(): L['.'.join(q.split('.')[-2:])] = v.pixels.astype('f4')
    os.remove(f); A = L['Combined.A'][..., None].clip(0, 1); m = np.stack([L['Combined.' + q] for q in 'RGB'], -1); h, w = A.shape[:2]; G = lambda v, s: np.stack([gaussian_filter(v[..., i], s) for i in range(3)], -1)
    if N is None: N = np.zeros_like(m)
    v = m / np.maximum(A, 1e-4); v = td.srgb((v * 1.32).clip(0, 8)); v = v / (1 + .32 * np.clip(v - .65, 0, 9)); l = v.mean(-1, keepdims=True); v = l + (v - l) * 1.25; c = np.clip(v, 0, 1); v = v * .6 + c * c * (3 - 2 * c) * .4; v = v + (v - G(v, 1.6 * w / 900)) * .55; bong = gaussian_filter(A[..., 0], .018 * w)[..., None]; v = N * (1 - .35 * bong) * (1 - A) + v * A; trong or tan_lua(v, t, h, w)
    if trong:  # nền trong suốt: quầng sáng của lửa và mắt thành lớp mờ quanh người
        s = np.clip(v - .72, 0, 1.2); k = w / 800; q = G(s, 4 * k) * .32 + G(s, 16 * k) * .36 + G(s, 46 * k) * .30; q[q < .012] = 0; a = A + (1 - A) * q.max(-1, keepdims=True).clip(0, 1); mau = (v + q) / np.maximum(a, 1e-3); a[a < .012] = 0
        Image.fromarray((np.concatenate([mau.clip(0, 1) * (a > 0), a], -1) * 255 + .5).astype('u1')).save(ra, compress_level=2); return
    s = np.clip(v - .70, 0, 1.2); k = w / 800; v = v + G(s, 4 * k) * .32 + G(s, 16 * k) * .42 + G(s, 50 * k) * .45; y, x = np.mgrid[:h, :w]; d = np.hypot(x / w - .5, (y / h - .46) * .95)[..., None]; v = v * (1 - .85 * np.clip(d - .42, 0, 1)); Image.fromarray((v.clip(0, 1) * 255 + .5).astype('u1')).save(ra, compress_level=2)
def den(p, dich, manh, mau, co): return td.den(p=p, dich=dich, manh=manh, mau=mau, co=co)
def main(ma, ra, kieu='chan_dung', w=640, mau=40, khung=0):
    os.makedirs(ra, exist_ok=True); nua = kieu == 'chan_dung'; ham, phe, (cx, cz, rong) = tb.TUONG[ma]; nen_trong = kieu in ('dung', 'oai'); h = w if nua else int(w * 1192 / 900); bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = mau; c.use_denoising = True; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.max_bounces = 4; c.diffuse_bounces = 2; s.render.film_transparent = True; s.render.resolution_x, s.render.resolution_y = w, h; s.view_settings.view_transform = 'Standard'
    if os.environ.get('LUONG'): s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ['LUONG'])
    td.VL.clear(); tb.DEN_VAT.clear(); td.MIN[0] = float(os.environ.get('THO', 1)); wd = bpy.data.worlds.new('t'); s.world = wd; wd.use_nodes = True; b = wd.node_tree.nodes['Background']; m = np.array([.10, .20, .52]) * .7 + hx(tb.PHE[phe]) * .3; b.inputs[0].default_value = (*m, 1); b.inputs[1].default_value = .42
    ham(nua); tv.gan_khop()
    if not nua and not nen_trong: td.boi_canh()
    vien = tuple(np.array([.34, .56, 1]) * .72 + srgb8(tb.PHE[phe]) * .28); z = td.VT[2]; T = V3(cx * .4, 0, z + .06); lua = [den((-1.95, -1.75, z - .15), T, 60, (1, .50, .20), .32), den((1.6, -2.6, z + 1.1), T, 24, (.58, .66, 1), 1.2), den((1.7, 1.9, z + 1.2), T, 330, vien, .7), den((-1.8, 1.7, z + .8), T, 190, vien, .6)]; lua_vat = []
    if not nua: lua[0].location = (-2.0, -2.1, .55); lua[0].data.energy = 88
    for p, e, mm in tb.DEN_VAT: l = bpy.data.lights.new('v', 'POINT'); l.energy = e; l.color = mm; l.shadow_soft_size = .05; o = bpy.data.objects.new('v', l); bpy.context.collection.objects.link(o); o.location = p; lua_vat.append(o)
    m = bpy.data.cameras.new('m'); o = bpy.data.objects.new('m', m); bpy.context.collection.objects.link(o); s.camera = o; m.sensor_width = 36
    if nua: xa = 4.2; o.location = (cx + .06, -xa, cz - .18); tam = Vector((cx, 0, cz)); m.lens = 36 * (xa - .15) / rong
    else: o.location = (.14, -5.6, .72); tam = Vector(({'quach_mai': 0, 'ma_phi_van': -.05, 'do_thach_kien': -.17, 'vong_trieu': -.03, 'trinh_bach_lang': -.10}.get(ma, -.13), 0, 1.13)); m.sensor_fit = 'VERTICAL'; m.sensor_height = 36; m.lens = 36 * 5.5 / 2.75
    o.rotation_euler = (tam - o.location).to_track_quat('-Z', 'Y').to_euler(); i = s.render.image_settings
    if hasattr(i, 'media_type'): i.media_type = 'MULTI_LAYER_IMAGE'
    i.file_format = 'OPEN_EXR_MULTILAYER'; i.color_depth = '16'; s.render.use_persistent_data = True; bpy.context.view_layer.update(); from bpy_extras.object_utils import world_to_camera_view as wc; q = wc(s, o, Vector(td.dau)); N = None if nen_trong else nen(w, h, phe, q.x + (.02 if nua else .14), 1 - q.y - (.03 if nua else .02), .30 if nua else .215)
    e0 = [x.data.energy for x in lua_vat]; k0 = lua[0].data.energy; p0 = lua[0].location.copy()
    for j in (range(max(1, khung)) if not os.environ.get('CHI') else map(int, os.environ['CHI'].split(','))):
        t = j / max(1, khung); a = 6.283185 * t
        if khung:
            t = j / (khung - 1) if kieu == 'oai' else t; theo = (dien.oai if kieu == 'oai' else dien.nghi)(ma, t); bb = 1 + .10 * math.sin(3 * a) + .07 * math.sin(5 * a + 1); lua[0].data.energy = k0 * bb; lua[0].location = p0 + Vector((.05 * math.sin(2 * a), 0, .04 * math.sin(3 * a)))
            for x, e, q in zip(lua_vat, e0, tb.DEN_VAT): x.location = theo(q[0]); x.data.energy = e * (1 + .18 * math.sin(4 * a + 2) + .10 * math.sin(7 * a))
        f = f'{ra}/{ma}_{j:02d}.exr'; s.render.filepath = f; bpy.ops.render.render(write_still=True); hoan(f, f'{ra}/{ma}_{j:02d}.png' if khung else f'{ra}/{ma}.png', N, t, kieu)
def V3(*a): return np.array(a, float)
if __name__ == '__main__': main(sys.argv[1], sys.argv[2], *(sys.argv[3:4] or ['chan_dung']), *map(int, sys.argv[4:7]))
