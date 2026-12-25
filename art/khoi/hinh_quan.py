"""Hình quân cho bảng và thẻ, chụp riêng cỡ lớn, không bóng đổ: python hinh_quan.py <thư mục tạm> <thư mục assets> <mã> …
Ra hinh/<mã>_<phe>.webp cho năm phe; loại không nhuộm màu phe ra hinh/<mã>.webp."""
import sys, os, math
from PIL import Image
import canh
from danh_sach import TAT_CA
from goi_vat import PHE, nhuom
CAO = 208  # cạnh dài nhất của hình
def hinh(tam, ra, ma):
    L = TAT_CA[ma]; o = L.o * 2; canh.moi(o, o, 32); q = L(); canh.gop_vat(); canh.dem(); canh.nhanh(32)
    if getattr(L, 'duoi_nuoc', False): canh.mat_nuoc(9)
    canh.may(38, (0, 0, L.tam), L.khung); canh.bat_mat_na(); os.makedirs(tam, exist_ok=True); q.goc.rotation_euler = (0, 0, math.radians(45)); q.dat('dung', 0); f = f'{tam}/{ma}'; mau = getattr(L, 'co_mau', True); canh.xuat_hai_lop(f, mau)
    a = Image.open(f + '.png').convert('RGBA'); h = a.getchannel('A').point(lambda v: 255 * (v > 40)).getbbox(); os.makedirs(f'{ra}/hinh', exist_ok=True)
    for p, c in PHE.items() if mau else [(None, 0)]:
        b = (nhuom(a, f + '_mau.png', c) if p else a).crop(h); b.thumbnail((CAO, CAO), Image.LANCZOS); b.save(f"{ra}/hinh/{ma}{'_' + p if p else ''}.webp", quality=88, alpha_quality=95, method=6)
if __name__ == '__main__':
    for m in sys.argv[3:]: hinh(sys.argv[1], sys.argv[2], m)
