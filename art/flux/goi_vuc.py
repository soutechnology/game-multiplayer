"""Gói hình Vực Độc vào game: python goi_vuc.py <thư mục rao đã tách nền> <thư mục assets>
Ra canh/vuc@2x (cọc rào, đám khí độc) và canh/vuc_mat.webp (mặt nước độc, nhuộm từ mặt nước của bản đồ nên cùng nét vẽ).
Hai bờ đá là đá tảng sẵn có trong canh/ban_do."""
import os, sys
import numpy as np
from PIL import Image
goc = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, goc)
from dua_vao import TRANG, anh, co_anh, gop, hop, mang
TRANH = os.path.join(goc, '../../assets/goc/tranh/vuc')
def vat(f, cao):
    v = mang(Image.open(f)); x0, y0, x1, y1 = hop(v[..., 3], .3); v = v[y0:y1, x0:x1]; v = co_anh(v, round(v.shape[1] * cao / v.shape[0]), cao)
    return anh(np.dstack([v[..., :3] * (TRANG * 1.12), v[..., 3]]))
def khi(cao):
    """Khí vẽ trên nền đen: độ sáng là độ đục."""
    v = np.asarray(Image.open(f'{TRANH}/khi.png').convert('RGB')).astype('f4') / 255; a = np.clip((v.max(-1) - .03) / .8, 0, 1); x0, y0, x1, y1 = hop(a, .08)
    c = v / np.maximum(v.max(-1, keepdims=True), .01) * .85; r = np.dstack([c, a])[y0:y1, x0:x1]; return anh(co_anh(r, round(r.shape[1] * cao / r.shape[0]), cao))
def nuoc_doc(ra, n=512):
    """Mặt nước ban ngày của bản đồ, nhuộm xanh độc theo độ sáng: chỗ sâu xanh thẫm, gợn sóng xanh non."""
    v = np.asarray(Image.open(f'{ra}/nen/nen_nuoc.webp').convert('L').resize((n, n), 3)).astype('f4'); lo, hi = np.percentile(v, (2, 99.5)); t = np.clip((v - lo) / (hi - lo), 0, 1)[..., None] ** 1.6
    return anh((np.array([26, 74, 52], 'f4') * (1 - t) + np.array([112, 176, 66], 'f4') * t) / 255)
if __name__ == '__main__':
    cat, ra = sys.argv[1:]; R = f'{ra}/canh'
    gop('vuc', {'rao': (vat(f'{cat}/rao.png', 132), .9), 'khi': (khi(150), .5)}, R, 'RGBA', 88, 2)
    nuoc_doc(ra).save(f'{R}/vuc_mat.webp', quality=82, method=6)
