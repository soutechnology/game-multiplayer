"""Khung, nút và thanh của giao diện, dựng khối bằng Blender rồi cắt 9 mảnh: python khung_dem.py <thư mục assets/ui> [tên …]
Một đơn vị cảnh là 100 điểm ảnh, nhìn thẳng từ trên xuống. Số lề cắt ghi ở đầu client/src/style.css."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy
from PIL import Image
import canh
from hinh_khoi import *
from nguoi_dam import cong_ong
SO, DAY = '#dcc89c', '#b98d5a'
def mieng(w, h, bo, day_, vat, mau, z=0., gon_=0., s=8, seed=0):
    """Tấm phẳng bo góc, gờ vát rộng vat. w, h là nửa cạnh."""
    def f(P):
        q = np.abs(P[:, :2]) - [w - bo, h - bo]; d = np.hypot(*np.maximum(q, 0).T) + np.minimum(q.max(1), 0) - bo; n = gon_ * nhieu(P * [1, 1, 0], s, seed) if gon_ else 0; k = np.clip(1 + d / vat, 0, 1); return np.maximum(d, P[:, 2] - z - day_ * np.sqrt(np.clip(1 - k * k, 0, 1)) - n) * .7, np.broadcast_to(hx(mau), P.shape)
    return f
def dung(f, w, h, cao, loai, st=.012): canh.luoi(*duc(f, [-w, -h, -.12], [w, h, cao], st), loai)
def den():
    canh.den((-.55, .9, 1.25), 2.9, (1, .86, .66), 12); canh.den((.9, -.7, .7), .9, (.45, .62, 1), 20); b = bpy.context.scene.world.node_tree.nodes['Background']; b.inputs[0].default_value = (.55, .62, .85, 1); b.inputs[1].default_value = .55
def chup(ten, w, h, f, ra):
    canh.moi(w * 2, h * 2, 64); f(w / 200, h / 200); den(); c = bpy.data.cameras.new('m'); c.type = 'ORTHO'; c.ortho_scale = max(w, h) / 100; o = bpy.data.objects.new('m', c); o.location = (0, 0, 6); bpy.context.collection.objects.link(o); bpy.context.scene.camera = o; canh.xuat(f'{ra}/{ten}.png'); im = Image.open(f'{ra}/{ten}.png').convert('RGBA'); a = np.asarray(im).astype(float); a[..., :3] *= a[..., 3:] / 255; a = a.reshape(h, 2, w, 2, 4).mean((1, 3)); a[..., :3] /= np.maximum(a[..., 3:], 1) / 255
    from scipy.ndimage import gaussian_filter  # bóng mềm viền ngoài
    s = gaussian_filter(np.pad(a[..., 3], 8), 2.6)[5:-11, 8:-8] * .6; A = a[..., 3] + s * (1 - a[..., 3] / 255); rgb = (a[..., :3] * a[..., 3:]) / np.maximum(A, 1)[..., None] + np.array([4, 6, 14]) * (1 - a[..., 3] / np.maximum(A, 1))[..., None]
    Image.fromarray(np.dstack([rgb, A]).clip(0, 255).astype('u1')).save(f'{ra}/ui_{ten}@2x.webp', quality=93, method=6, alpha_quality=100, exact=True); os.remove(f'{ra}/{ten}.png')
def go_canh(w, h, r, mau, le):
    """Bốn khúc gỗ làm cạnh, vân chạy dọc theo khúc."""
    for x, y, d in ((0, h - le, 0), (0, le - h, 0), (w - le, 0, 1), (le - w, 0, 1)):
        L = (h if d else w) - le * .6; a, b = ([x, -L, .06], [x, L, .06]) if d else ([-L, y, .06], [L, y, .06]); f = ong(a, b, r, r, mau); dai = np.array([9, 1.1, 9]) if d else np.array([1.1, 9, 9])
        g = lambda P, f=f, dai=dai, s=int(x * 7 + y * 13 + 40): (lambda e, c, v: (e - .006 * v, np.clip(c * (1 + .42 * v[:, None]), 0, 1)))(*f(P), nhieu(P * dai, 4.2, s)); lo, hi = np.minimum(a, b) - r * 1.3, np.maximum(a, b) + r * 1.3; canh.luoi(*duc(g, lo, hi, .009), 'xuong')
def goc(w, h, le, dai, r):
    """Góc buộc dây da và hai ngà cong ôm lấy góc."""
    for sx in (-1, 1):
        for sy in (-1, 1):
            c = np.array([sx * (w - le), sy * (h - le), .10])
            for i in (-1, 0, 1): u = np.array([sx, sy]) / 1.414; q = c[:2] + u * i * r * .62; v = np.array([-u[1], u[0]]); canh.soi([(np.array([[*(q - v * r * 1.5), .03], [*(q - v * r * .8), .15], [*(q + v * r * .8), .15], [*(q + v * r * 1.5), .03]]), [r * .30] * 4)], DAY, 'long')
            for ngang in (0, 1):
                t = np.array([-sx, 0]) if ngang else np.array([0, -sy]); n = np.array([0, sy]) if ngang else np.array([sx, 0]); p = c[:2] + n * r * .3; (q, k), _ = cong_ong([[*(p - t * r * .6), .16], [*(p + t * dai * .5 + n * r * .5), .19], [*(p + t * dai - n * r * .1), .15]], r * .60, .003, SO, 14); canh.soi([(q, k)], SO, 'xuong', tron=4)
def khung(w, h):
    f = mieng(w - .16, h - .16, .05, .012, .05, '#ecdcb9'); g = lambda P: (lambda d, c: (d, c * (1 + .05 * nhieu(P * [1, 1, 0], 5, 3) - .30 * np.clip(1 - (np.minimum(w - .16 - np.abs(P[:, 0]), h - .16 - np.abs(P[:, 1])) - .05) / .11, 0, 1) ** 2)[:, None]))(*f(P)); dung(g, w, h, .05, 'xuong')
    go_canh(w, h, .062, '#6b4229', .15); goc(w, h, .155, .24, .062)
def khung_toi(w, h):
    f = mieng(w - .05, h - .05, .16, .03, .06, '#1b2740'); g = lambda P: (lambda d, c: (d, c * (1 + .12 * nhieu(P * [1, 1, 0], 6, 4))[:, None]))(*f(P)); dung(g, w, h, .06, 'xuong')
    e = lambda P: (lambda d: (np.hypot(np.abs(d + .035) , P[:, 2] - .035) - .017, np.broadcast_to(hx('#c79a5c'), P.shape)))((lambda q: np.hypot(*np.maximum(q, 0).T) + np.minimum(q.max(1), 0) - .14)(np.abs(P[:, :2]) - [w - .18, h - .18])); dung(e, w, h, .08, 'xuong', .008)
    for sx in (-1, 1):
        for sy in (-1, 1): canh.luoi(*duc(cau([sx * (w - .135), sy * (h - .135), .05], [.040, .040, .035], SO), [sx * (w - .135) - .06, sy * (h - .135) - .06, 0], [sx * (w - .135) + .06, sy * (h - .135) + .06, .11], .008), 'xuong')
def nut(mau, vien, gon_=.004):
    def f(w, h):
        dung(mieng(w - .04, h - .04, .27, .05, .05, vien), w, h, .1, 'xuong'); dung(mieng(w - .085, h - .085, .23, .13, .16, mau, .02, gon_, 5, 2), w, h, .22, 'vo', .009)
    return f
def thanh(w, h): dung(mieng(w - .02, h - .02, .22, .16, .2, '#ff9d22'), w, h, .22, 'lua', .009)
def thanh_nen(w, h):
    dung(mieng(w - .02, h - .02, .30, .06, .05, '#8a6238'), w, h, .1, 'xuong', .009); dung(mieng(w - .075, h - .075, .245, .008, .02, '#0b1222', .062), w, h, .1, 'long', .009)
BO = {'khung': (192, 192, khung), 'khung_toi': (160, 160, khung_toi), 'nut': (160, 112, nut('#f2a01f', '#4a2509')), 'nut_phu': (160, 112, nut('#2f5f86', '#0c1a2c')), 'nut_khoa': (160, 112, nut('#6d7480', '#262b36')), 'thanh': (64, 48, thanh), 'thanh_nen': (80, 64, thanh_nen)}
if __name__ == '__main__':
    for k in sys.argv[2:] or BO: w, h, f = BO[k]; chup(k, w, h, f, sys.argv[1])
