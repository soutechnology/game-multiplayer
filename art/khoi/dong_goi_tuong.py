"""Gói khung hình của tướng thành ảnh trò chơi đọc: python dong_goi_tuong.py <mã trong bộ dựng> <thư mục khung> <thư mục ảnh nét> <thư mục assets>
tuong/ và tuong_toan_than/ là ảnh tĩnh có nền; tuong_dong/ là chân dung động có nền; tuong_dung/ là cả người, động, nền trong suốt."""
import sys, os, glob, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
MA = dict(phi_van='ma_phi_van', thanh_moc='kieu_thanh_moc', thach_kien='do_thach_kien', nhuoc_lan='sa_nhuoc_lan', bach_lang='trinh_bach_lang', hai_trieu='le_hai_trieu', truc_vi='lam_truc_vi', ne_sinh='ho_ne_sinh', quach_mai='quach_mai', cat_tham='cat_tham', vong_trieu='vong_trieu', yen_ba='dang_yen_ba', cu_moc='bui_cu_moc', ung_phong='mac_ung_phong', lac_nham='dinh_lac_nham', nhiet_van='ta_nhiet_van')
GIAY = 100  # mili giây mỗi khung: một nhịp thở hai giây
def chinh(a):
    """Chỉnh sắc như ảnh nét, viền nền trong suốt không bị quầng tối."""
    al = a[..., 3:]; c = a[..., :3]; x = c + (c * c * (3 - 2 * c) - c) * .16; g = x.mean(-1, keepdims=True); x = g + (x - g) * 1.10; r = 1.3 * a.shape[1] / 900; m = gf(al[..., 0], r)[..., None] + 1e-4; n = np.stack([gf(x[..., i] * al[..., 0], r) for i in range(3)], -1) / m; return np.concatenate([(x + (x - n) * .3).clip(0, 1), al], -1)
doc = lambda f: np.asarray(Image.open(f).convert('RGBA')).astype('f4') / 255
anh = lambda a: Image.fromarray((a * 255 + .5).astype('u1'))
def luu(L, f, q): os.makedirs(os.path.dirname(f), exist_ok=True); L[0].save(f, save_all=True, append_images=L[1:], duration=GIAY, loop=0, quality=q, alpha_quality=70, method=4, minimize_size=True)
def main(ma, khung, net, ra):
    t = MA[ma]; F = sorted(glob.glob(f'{khung}/{ma}-[0-9][0-9].png')); M = sorted(glob.glob(f'{khung}/{ma}-m-[0-9][0-9].png')); assert len(F) == len(M) == 20, (len(F), len(M))
    L = [anh(chinh(doc(f))) for f in F]; f = f'{ra}/tuong_dung/{t}.webp'
    for q in (66, 56, 46):  # giữ mỗi hình dưới 1 MB cho máy yếu
        luu(L, f, q)
        if os.path.getsize(f) < 1_000_000: break
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import xuat_nguoi as xn, re; g = os.path.dirname(os.path.abspath(__file__)); phe = dict(re.findall(r"'(\w+)': \(\w+, '(\w+)'\)", ''.join(open(f'{g}/{x}.py').read() for x in ('tuong_hoa_si', 'tuong_nam', 'tuong_nu')))).get(ma); n = xn.nen_ngay(512, 512, phe); L = []
    for f in M: a = chinh(doc(f)); L.append(anh(np.clip(a[..., :3] * a[..., 3:] + n * (1 - a[..., 3:]), 0, 1)))
    luu(L, f'{ra}/tuong_dong/{t}.webp', 80)
    for k, d, c in (('mat', 'tuong', (768, 768)), ('ca', 'tuong_toan_than', (1080, 1430))):
        i = Image.open(f'{net}/{ma}-{k}.png').convert('RGB'); w, h = i.size; hh = min(h, round(w * c[1] / c[0])); ww = min(w, round(hh * c[0] / c[1])); o = ((w - ww) // 2, (h - hh) // 2); os.makedirs(f'{ra}/{d}', exist_ok=True); i.crop((*o, o[0] + ww, o[1] + hh)).resize(c, Image.LANCZOS).save(f'{ra}/{d}/{t}.webp', quality=90, method=6)
if __name__ == '__main__': main(*sys.argv[1:5])
