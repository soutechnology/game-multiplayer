"""Khung, nút và thanh cho giao diện, cắt 9 mảnh. python khung.py <thư mục assets/ui>. Số lề cắt ghi ở đầu client/src/style.css."""
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
K = 4  # vẽ to gấp bốn rồi thu lại cho mịn
def mau(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
def o(w, h, le, r, dx=0, dy=0):  # khoảng cách tới mép hình chữ nhật bo góc, âm là bên trong
    y, x = np.mgrid[:h * K, :w * K] / K + .5 / K; qx = np.abs(x - w / 2 - dx) - (w / 2 - le) + r; qy = np.abs(y - h / 2 - dy) - (h / 2 - le) + r
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
class Tranh:
    def __init__(s, w, h): s.w, s.h = w, h; s.c = np.zeros((h * K, w * K, 3)); s.a = np.zeros((h * K, w * K)); s.y, s.x = np.mgrid[:h * K, :w * K] / K
    def to(s, d, m, a=1.0, mem=.5):  # tô phần bên trong d bằng màu m (một màu, hoặc một mảng màu)
        k = np.clip(.5 - d / mem, 0, 1) * a; A = k + s.a * (1 - k); m = np.broadcast_to(m, s.c.shape); s.c = np.where(A[..., None] > 0, (m * k[..., None] + s.c * (s.a * (1 - k))[..., None]) / np.maximum(A, 1e-6)[..., None], s.c); s.a = A
    def doc(s, *ms):  # chuyển màu từ trên xuống: (vị trí 0..1, màu)
        t = s.y / s.h; return np.stack([np.interp(t, [m[0] for m in ms], [mau(m[1])[i] for m in ms]) for i in range(3)], -1)
    def bong(s, d, mo, a, m='#0a1a20'): s.to(np.full_like(d, -9), mau(m), gaussian_filter((d < 0).astype(float), mo * K) * a)
    def luu(s, f):
        im = np.dstack([s.c * s.a[..., None], s.a]).reshape(s.h, K, s.w, K, 4).mean((1, 3)); a = im[..., 3:]; im[..., :3] = im[..., :3] / np.maximum(a, 1e-6); Image.fromarray((im.clip(0, 1) * 255 + .5).astype('u1'), 'RGBA').save(f, quality=94, method=6, alpha_quality=100, exact=True)
def van(w, h, gx, gy, seed): v = gaussian_filter(np.random.RandomState(seed).normal(size=(h * K, w * K)), (gy * K, gx * K), mode='wrap'); return (v / v.std())[..., None]
def khung(ra):  # tấm da căng trong khung gỗ, bốn góc buộc dây
    t = Tranh(192, 192); t.bong(o(192, 192, 7, 17, 0, 3), 2.4, .55); t.to(o(192, 192, 4, 18), mau('#2f1c10'))
    go = t.doc((0, '#a9713f'), (.12, '#8d5a30'), (.9, '#6f4423'), (1, '#54311a')); vn = van(192, 192, 14, .8, 1) * .035; doc_ = van(192, 192, .8, 14, 2) * .035; canh = (np.abs(t.x - 96) > np.abs(t.y - 96))[..., None]; t.to(o(192, 192, 6.5, 16), go + np.where(canh, doc_, vn))
    t.to(np.abs(o(192, 192, 8.2, 14.5)) - .8, mau('#dca566'), .55); t.to(o(192, 192, 17, 9), mau('#2f1c10')); d = o(192, 192, 19, 8); da = t.doc((0, '#fbf3e0'), (1, '#efe0c0')) + van(192, 192, 1.4, 1.4, 3) * .006 + van(192, 192, 12, 9, 4) * .006
    t.to(d, da); t.to(np.maximum(d, -(d + 9)), mau('#9b7443'), np.clip((d + 9) / 9, 0, 1) ** 2 * .42)
    for sx in (0, 1):
        for sy in (0, 1):
            cx, cy = (15 if not sx else 177), (15 if not sy else 177); X, Y = (t.x - cx) * (1 if not sx else -1), (t.y - cy) * (1 if not sy else -1); u, v = (X + Y) / 1.414, (X - Y) / 1.414
            for i in (-1, 0, 1): c = np.hypot(np.maximum(np.abs(v) - 11.5, 0), u - i * 5.2) - 2.9; t.to(c + -.9, mau('#3a2413')); t.to(c, mau('#e3c48b') * (1.0 - .32 * np.clip((u - i * 5.2) / 2.9 * .5 + .5, 0, 1))[..., None] * (1 - .16 * (np.sin(v * 1.9 + u) > .3))[..., None])
    t.luu(f'{ra}/ui_khung@2x.webp')
def toi(ra):  # tấm sẫm trên bản đồ: nước sâu, viền vỏ sò mảnh
    t = Tranh(160, 160); t.bong(o(160, 160, 6, 18, 0, 2), 2.2, .45); t.to(o(160, 160, 4, 18), mau('#081b22'), .92); t.to(o(160, 160, 6, 16), t.doc((0, '#1f4a57'), (.25, '#163945'), (1, '#0f2a34')), .95); t.to(np.abs(o(160, 160, 7.5, 14.5)) - .9, mau('#d9c08c'), .62); t.luu(f'{ra}/ui_khung_toi@2x.webp')
def nut(ra, ten, tren, giua, duoi, moi, vien, sang=.55):
    t = Tranh(160, 112); t.bong(o(160, 112, 7, 26, 0, 3), 2, .5); t.to(o(160, 112, 4, 28), mau(vien)); t.to(o(160, 112, 7, 25), mau(moi)); mat = o(160, 112, 7, 25) ; than = np.maximum(mat, o(160, 112, 7, 25, 0, -8)); t.to(than, t.doc((0, tren), (.45, giua), (.9, duoi)) + van(160, 112, 5, 1.2, 5) * .008)
    t.to(np.maximum(than, -o(160, 112, 7, 25, 0, 3.2)), mau('#ffffff'), sang); t.to(np.maximum(o(160, 112, 13, 19, 0, -6), t.y - 42), mau('#ffffff'), .13); t.luu(f'{ra}/ui_{ten}@2x.webp')
def thanh(ra):
    t = Tranh(64, 48); d = o(64, 48, 2, 22); t.to(d, t.doc((0, '#ffe89a'), (.35, '#f7bd3f'), (.75, '#e88f22'), (1, '#b7610f'))); t.to(np.maximum(o(64, 48, 6, 12), t.y - 18), mau('#fffbe6'), .45); t.luu(f'{ra}/ui_thanh@2x.webp')
    t = Tranh(80, 64); t.to(o(80, 64, 2, 30), mau('#e8cf9a'), .75); t.to(o(80, 64, 5, 27), mau('#0b2129')); t.to(o(80, 64, 7, 25), t.doc((0, '#0a1e26'), (1, '#1d4653'))); t.luu(f'{ra}/ui_thanh_nen@2x.webp')
if __name__ == '__main__':
    r = sys.argv[1]; khung(r); toi(r); thanh(r); nut(r, 'nut', '#ffdf83', '#f9b93c', '#ee9526', '#a9560d', '#4b2509'); nut(r, 'nut_phu', '#4fb3ab', '#2c8b8b', '#1f6f74', '#0f4248', '#07262c', .38); nut(r, 'nut_khoa', '#a9b3b4', '#8d999c', '#7a878b', '#515d62', '#2c363a', .3)
