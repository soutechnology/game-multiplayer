"""Ghi tên lính và động tác lên khung phim rồi đẩy thẳng vào ffmpeg. python3 ghep_phim8.py khung/ nhãn.json ra.mp4"""
import sys, json, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont
O, N, RA = sys.argv[1:]; N = json.load(open(N)); TEN = dict(vach_da='Vách Da', sao_vot='Sào Vót', cung_bup='Cung Búp', lao_day='Lao Dây', quang_lua='Quăng Lửa', loi_bun='Lội Bùn', bay_ho='Bẫy Hố', keo_luy='Kéo Lũy')
f = lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', s); L = {}
def lop(n, ds, ten):
    k = (n, *ds, ten)
    if k not in L:
        im = Image.new('RGBA', (1920, 1080)); d = ImageDraw.Draw(im); ch = lambda x, y, t, s: d.text((x, y), t, font=f(s), fill=(255, 248, 228), anchor='mm', stroke_width=max(2, s // 10), stroke_fill=(52, 40, 24))
        if n == 1: ch(960, 1000, TEN[ds[0]], 58)
        elif n == 2: [ch(480 + 960 * i, 1010, TEN[m], 46) for i, m in enumerate(ds)]
        else: [ch(240 + 480 * (i % 4), 505 + 540 * (i // 4), TEN[m], 27) for i, m in enumerate(ds)]; ch(960, 40, ten, 40)
        L[k] = im
    return L[k]
p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '1920x1080', '-r', '60', '-i', '-', '-c:v', 'libx264', '-crf', '20', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', RA], stdin=subprocess.PIPE)
for i, (n, ds, ten) in enumerate(N): im = Image.open(f'{O}/{i:05d}.jpg').convert('RGB'); l = lop(n, ds, ten); im.paste(l, (0, 0), l); p.stdin.write(im.tobytes())
p.stdin.close(); print(p.wait(), len(N))
