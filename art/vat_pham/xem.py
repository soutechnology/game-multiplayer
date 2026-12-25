"""Ghép hình thành tấm để soi: python xem.py <thư mục hình> <ra.png> [cỡ ô] [cỡ nhỏ]"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw
vao, ra, o = Path(sys.argv[1]), sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 180
f = sorted(vao.glob('*.png')) + sorted(vao.glob('*.webp'))
cot = max(1, 1440 // o)
S = Image.new('RGB', (cot * o, -(-len(f) // cot) * o), '#141c2c')
d = ImageDraw.Draw(S)
for i, p in enumerate(f):
    a = Image.open(p).convert('RGBA')
    a.thumbnail((o - 14, o - 14), Image.LANCZOS)
    x, y = i % cot * o, i // cot * o
    S.paste(a, (x + 7, y + 12), a)
    d.text((x + 3, y), p.stem, fill='#8fa0c0')
S.save(ra)
