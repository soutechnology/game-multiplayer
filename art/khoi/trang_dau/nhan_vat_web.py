"""Hình tĩnh của tướng, lính, thú và trùm trên trang giới thiệu: python nhan_vat_web.py <thư mục tranh đã tách nền>
Tranh gốc ở assets/goc/tranh (tuong, linh, linh-vung-dan-thuyen, thuyen-va-quan-bay, thu-trum), tách nền bằng art/flux/tach_nen.py.
Ra assets/web/nv/<tên>.webp để xem lớn và <tên>_nho.webp cho danh sách. Muốn thay hình một nhân vật thì chỉ cần thay hai tệp này.
Tranh gốc vẽ vải xanh lam. Lính riêng của phe nào thì được nhuộm vải theo màu phe đó (xem NHUOM).
python nhan_vat_web.py nhuom : nhuộm lại ngay các tệp đang có trong assets/web/nv và hình lính riêng trong docs/wiki/hinh."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

RA = Path(__file__).parents[3] / 'assets/web/nv'
LON, NHO = 760, 240
# Lính riêng và màu phe, trùng FACTION_COLOR trong client/src/game/actor.ts. Tha Lưới của Hải Đăng vốn đã xanh lam.
NHUOM = {'leo_tan': 0x3fa065, 'lan_da': 0x7d5fc7, 'lua_bay': 0xdd4668, 'vui_cat': 0xe0a01f}


def nhuom(hinh, mau):
    """Đổi riêng chỗ xanh lam sang màu phe, giữ nguyên sáng tối của vải."""
    hinh = hinh.convert('RGBA')
    h, s, v = (np.asarray(k, 'f4') / 255 for k in hinh.convert('RGB').convert('HSV').split())
    dich_h, dich_s, dich_v = (k / 255 for k in Image.new('RGB', (1, 1), f'#{mau:06x}').convert('HSV').getpixel((0, 0)))
    # Mép hai đầu dải màu chuyển dần để không lộ viền.
    he = np.clip((h * 360 - 170) / 15, 0, 1) * np.clip((265 - h * 360) / 15, 0, 1) * np.clip((s - .08) / .08, 0, 1)
    moi = np.stack([np.full_like(h, dich_h), np.clip(s * dich_s / .55, 0, 1), np.clip(v * (1.35 if 30 < dich_h * 360 < 60 else .55 + .55 * dich_v), 0, 1)], -1)
    moi = np.asarray(Image.fromarray((moi * 255).round().astype('u1'), 'HSV').convert('RGB'), 'f4')
    cu = np.asarray(hinh.convert('RGB'), 'f4')
    ra = Image.fromarray((cu + (moi - cu) * he[..., None]).round().astype('u1'), 'RGB')
    ra.putalpha(hinh.getchannel('A'))
    return ra


def ghi(hinh, tep):
    hinh.save(tep, quality=84, alpha_quality=90, method=6)


RA.mkdir(parents=True, exist_ok=True)
if sys.argv[1] == 'nhuom':
    for ten, mau in NHUOM.items():
        for duoi in ('', '_nho'):
            tep = RA / f'{ten}{duoi}.webp'
            ghi(nhuom(Image.open(tep), mau), tep)
        tep = RA.parents[2] / f'docs/wiki/hinh/linh-{ten}.webp'
        ghi(nhuom(Image.open(tep), mau), tep)
    sys.exit()
for tep in sorted(Path(sys.argv[1]).rglob('*.png')):
    hinh = Image.open(tep)
    hinh = hinh.crop(hinh.getchannel('A').point(lambda a: 255 * (a > 40)).getbbox())
    if tep.stem in NHUOM:
        hinh = nhuom(hinh, NHUOM[tep.stem])
    for canh, duoi in ((LON, ''), (NHO, '_nho')):
        nho = hinh.copy()
        nho.thumbnail((canh, canh), Image.LANCZOS)
        ghi(nho, RA / f'{tep.stem}{duoi}.webp')
