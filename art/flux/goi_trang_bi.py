"""Gói trang bị của tướng: python goi_trang_bi.py <thư mục tranh đã tách nền> <thư mục assets>
Mỗi món một hình tĩnh vuông 192 điểm, vật nằm giữa khung."""
import sys, os
from PIL import Image
CO, LE = 192, 6
vao, ra = sys.argv[1:3]; os.makedirs(f'{ra}/trang_bi', exist_ok=True)
for loai in ('vu_khi', 'giap', 'bua'):
    for bac in ('thuong', 'tot', 'quy'):
        v = Image.open(f'{vao}/{loai}_{bac}.png').convert('RGBA'); v = v.crop(v.getchannel('A').point(lambda a: 255 * (a > 12)).getbbox()); v.thumbnail((CO - 2 * LE,) * 2, 3)
        o = Image.new('RGBA', (CO, CO)); o.paste(v, ((CO - v.width) // 2, (CO - v.height) // 2)); o.save(f'{ra}/trang_bi/{loai}_{bac}.webp', quality=88, method=6)
