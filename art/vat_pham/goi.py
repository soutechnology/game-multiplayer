"""Đưa hình vào game: python goi.py <thư mục hình> [mã ...]   ->   assets/bieu_tuong/<mã>.webp, 120x120, nền trong."""
import sys
from pathlib import Path
from PIL import Image

RA = Path(__file__).resolve().parents[2] / 'assets/bieu_tuong'
CO = 120
# Những mã dùng chung một hình.
CHUNG = {'mua_xuan': ['mua'], 'thu': ['chat'], 'tt_ret_muon': ['mua_dong'], 'tho_xay': ['nghe_che_tac']}

vao = Path(sys.argv[1])
for p in sorted(vao.glob('*.png')):
    if sys.argv[2:] and p.stem not in sys.argv[2:]:
        continue
    im = Image.open(p).convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 12)).getbbox())
    k = (CO - 4) / max(im.size)
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    o = Image.new('RGBA', (CO, CO))
    o.paste(im, ((CO - im.width) // 2, (CO - im.height) // 2))
    for ma in [p.stem, *CHUNG.get(p.stem, [])]:
        o.save(RA / f'{ma}.webp', 'WEBP', quality=90, method=6)
