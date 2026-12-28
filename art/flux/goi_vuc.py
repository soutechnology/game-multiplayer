"""Gói tranh Vực Độc vào game: python goi_vuc.py <thư mục chong_1, chong_2, rao đã tách nền> <thư mục assets>
Ra canh/vuc@2x (chông đá, cọc rào, đám khí độc) và canh/vuc_mat.webp (mặt vực, lát liền mép)."""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
goc = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, goc)
from dua_vao import TRANG, anh, co_anh, gop, hop, mang
TRANH = os.path.join(goc, '../../assets/goc/tranh/vuc')
def bo_bong(v):
    """Bóng đổ xám còn sót ở mép ngoài: nhạt màu, sáng vừa, dính với chỗ trong suốt."""
    c, a = v[..., :3], v[..., 3].copy(); mx = c.max(-1); xam = (mx - c.min(-1) < .14 * mx) & (mx > .4) & (mx < .85) & (a > 0)
    lon, _ = nd.label(xam); ra = np.unique(lon[xam & nd.binary_dilation(a < .05, iterations=2)]); S = nd.sum(xam, lon, ra); a[np.isin(lon, ra[S > 120])] = 0; return np.dstack([c, a])
def vat(f, cao):
    v = bo_bong(mang(Image.open(f))); x0, y0, x1, y1 = hop(v[..., 3], .3); v = v[y0:y1, x0:x1]; v = co_anh(v, round(v.shape[1] * cao / v.shape[0]), cao)
    rgb = v[..., :3]; doc = np.clip((rgb[..., 1] - rgb[..., 0] * .95) * 6, 0, 1) * np.clip((rgb[..., 1] - .45) * 5, 0, 1)  # nọc xanh tự phát sáng
    return anh(np.dstack([rgb * (TRANG * 1.12 * (1 - doc[..., None]) + doc[..., None]), v[..., 3]]))
def khi(cao):
    """Khí vẽ trên nền đen: độ sáng là độ đục."""
    v = np.asarray(Image.open(f'{TRANH}/khi.png').convert('RGB')).astype('f4') / 255; a = np.clip((v.max(-1) - .03) / .8, 0, 1); x0, y0, x1, y1 = hop(a, .08)
    c = v / np.maximum(v.max(-1, keepdims=True), .01) * .85; r = np.dstack([c, a])[y0:y1, x0:x1]; return anh(co_anh(r, round(r.shape[1] * cao / r.shape[0]), cao))
def lat_lien(n=512):
    """Mặt vực lát liền mép: trộn tranh với chính nó lệch nửa khung, chỗ mép lấy phần giữa."""
    v = np.asarray(Image.open(f'{TRANH}/mat_vuc.png').convert('RGB').resize((n, n), 3)).astype('f4') / 255; t = np.abs(np.linspace(-1, 1, n)); w = np.clip((1 - np.maximum(t[:, None], t[None, :])) / .35, 0, 1)[..., None]
    return anh((v * w + np.roll(v, (n // 2, n // 2), (0, 1)) * (1 - w)) * .9)
if __name__ == '__main__':
    cat, ra = sys.argv[1:]; R = f'{ra}/canh'
    gop('vuc', {'chong_1': (vat(f'{cat}/chong_1.png', 190), .84), 'chong_2': (vat(f'{cat}/chong_2.png', 170), .86), 'rao': (vat(f'{cat}/rao.png', 132), .9), 'khi': (khi(150), .5)}, R, 'RGBA', 88, 2)
    lat_lien().save(f'{R}/vuc_mat.webp', quality=82, method=6)
