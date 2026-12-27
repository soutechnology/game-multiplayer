"""Hình tĩnh của tướng, lính, thú và trùm trên trang giới thiệu: python nhan_vat_web.py <thư mục tranh đã tách nền>
Tranh gốc ở assets/goc/tranh (tuong, linh, linh-vung-dan-thuyen, thuyen-va-quan-bay, thu-trum), tách nền bằng art/flux/tach_nen.py.
Ra assets/web/nv/<tên>.webp để xem lớn và <tên>_nho.webp cho danh sách. Muốn thay hình một nhân vật thì chỉ cần thay hai tệp này."""
import sys
from pathlib import Path
from PIL import Image

RA = Path(__file__).parents[3] / 'assets/web/nv'
LON, NHO = 760, 240
RA.mkdir(parents=True, exist_ok=True)
for tep in sorted(Path(sys.argv[1]).rglob('*.png')):
    hinh = Image.open(tep)
    hinh = hinh.crop(hinh.getchannel('A').point(lambda a: 255 * (a > 40)).getbbox())
    for canh, duoi in ((LON, ''), (NHO, '_nho')):
        nho = hinh.copy()
        nho.thumbnail((canh, canh), Image.LANCZOS)
        nho.save(RA / f'{tep.stem}{duoi}.webp', quality=84, alpha_quality=90, method=6)
