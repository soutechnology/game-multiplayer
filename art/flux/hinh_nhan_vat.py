"""Hình người, lính, thuyền, quân bay và thú hiện trong các bảng của game (assets/hinh), lấy từ tranh FLUX đã tách nền ở assets/web/nv.
python art/flux/hinh_nhan_vat.py [thư mục tranh còn áo xanh lam, cho bốn loại lính riêng đã nhuộm sẵn]
Mỗi loại quân có năm bản theo màu áo phe, thú thì một bản."""
import subprocess
import sys
from pathlib import Path
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'khoi/trang_dau'))
import mau_ao

GOC = Path(__file__).resolve().parents[2]
NV, RA = GOC / 'assets/web/nv', GOC / 'assets/hinh'
XANH = Path(sys.argv[1]) if len(sys.argv) > 1 else NV
PHE = {'lam_uoc': 0x3fa065, 'thach_tran': 0x7d5fc7, 'hai_dang': 0x2b8fd0, 'ky_nguyen': 0xdd4668, 'sa_lu': 0xe0a01f}
QUAN = ('vach_da sao_vot loi_bun bay_ho cung_bup lao_day quang_lua cuoi_gio cuoi_mai keo_luy leo_tan lan_da tha_luoi lua_bay vui_cat thoi_ong vo_oc goi_trieu '
        'thuyen_khoet be_lao be_huc thuyen_da be_cung be_doi thuyen_say be_lua be_moc tho_lan be_da thuyen_mai '
        'cuoi_en quap_da cuoi_ken cuoi_cat rai_cat bo_nong cuoi_doi tha_chong canh_da cuoi_cu rai_ong dieu_lon').split()
THU = 'cua_dat oc_bun quan_reu thu_gio'.split()


def nho(hinh):
    hinh = hinh.crop(hinh.getchannel('A').point(lambda a: 255 * (a > 40)).getbbox())
    hinh.thumbnail((400, 400), Image.LANCZOS)
    return hinh


def mo(ma):
    tep = XANH / f'{ma}.webp'
    return Image.open(tep if tep.exists() else NV / f'{ma}.webp').convert('RGBA')


for ma in QUAN:
    hinh = nho(mo(ma))
    for phe, mau in PHE.items():
        mau_ao.nhuom(hinh, mau).save(RA / f'{ma}_{phe}.webp', quality=86, method=6)
for ma in THU:
    nho(mo(ma)).save(RA / f'{ma}.webp', quality=86, method=6)
