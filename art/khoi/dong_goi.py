"""Ghép khung hình thành spritesheet PixiJS 8: python dong_goi.py <thư mục khung> <thư mục ra> <mã> …
Mỗi binh chủng ra <mã>@2x.png/.json (hình) và <mã>_mau@2x.png/.json (lớp nhuộm phe, trắng xám), cùng tên khung thêm hậu tố _mau."""
import sys, json, math, os
import numpy as np
from PIL import Image, ImageChops
from binh_chung import TAT_CA
from xuat_quan import CAO_DO, HUONG, DONG_TAC
def neo(L): return .5 + L.tam * math.cos(math.radians(CAO_DO)) / L.khung  # gốc toạ độ của nhân vật chiếu lên ô
def lam_bong(a):
    """Bóng đổ (điểm ảnh đen tuyền, nửa trong) nhạt bớt và tan dần về mép ô, để không bị cắt thành vạch."""
    v = np.asarray(a).copy(); h, w = v.shape[:2]; y, x = np.mgrid[:h, :w]; mep = np.minimum.reduce([x, y, w - 1 - x, h - 1 - y]) / w; k = np.clip(mep / .2, 0, 1); k = k * k * (3 - 2 * k)
    den = np.clip(1 - v[..., :3].max(-1) / 24., 0, 1) * (v[..., 3] < 235); v[..., 3] = v[..., 3] * (1 - den * (1 - .68 * k)); v[v[..., 3] < 3] = 0; return Image.fromarray(v)
def lop_mau(a, m):
    """Lớp nhuộm: phần hình nằm trong mặt nạ m; chỗ trong suốt đưa về 0 cho tệp nhẹ."""
    l = ImageChops.multiply(m.getchannel('R'), m.getchannel('A')); b = a.copy(); b.putalpha(ImageChops.multiply(l, a.getchannel('A'))); v = np.asarray(b).copy(); v[v[..., 3] == 0] = 0; return Image.fromarray(v)
def goi(vao, ra, ma):
    L = TAT_CA[ma]; o = L.o; ten = [f'{ma}_{d}_{h}_{i:02d}' for d, n in DONG_TAC.items() for h in HUONG for i in range(n)]; cot = 2048 // o; hang = math.ceil(len(ten) / cot)
    A, M = (Image.new('RGBA', (cot * o, hang * o)) for _ in range(2)); fa, fm = {}, {}
    for k, t in enumerate(ten):
        x, y = k % cot * o, k // cot * o; a = lam_bong(Image.open(f'{vao}/{t}.png').convert('RGBA')); mm = lop_mau(a, Image.open(f'{vao}/{t}_mau.png').convert('RGBA')); a, mm = a.resize((o, o), Image.LANCZOS), mm.resize((o, o), Image.LANCZOS)
        A.paste(a, (x, y)); M.paste(mm, (x, y)); ax = {'x': .5, 'y': round(neo(L), 4)}
        for f, hau in ((fa, ''), (fm, '_mau')): f[t + hau] = {'frame': {'x': x, 'y': y, 'w': o, 'h': o}, 'rotated': False, 'trimmed': False, 'spriteSourceSize': {'x': 0, 'y': 0, 'w': o, 'h': o}, 'sourceSize': {'w': o, 'h': o}, 'anchor': ax}
    os.makedirs(ra, exist_ok=True)
    for im, f, hau in ((A, fa, ''), (M, fm, '_mau')):
        n = f'{ma}{hau}@2x'; im.save(f'{ra}/{n}.png'); an = {f'{ma}_{d}_{h}{hau}': [f'{ma}_{d}_{h}_{i:02d}{hau}' for i in range(c)] for d, c in DONG_TAC.items() for h in HUONG}
        json.dump({'frames': f, 'animations': an, 'meta': {'app': 'trieu-rut', 'image': n + '.png', 'format': 'RGBA8888', 'size': {'w': im.width, 'h': im.height}, 'scale': '2'}}, open(f'{ra}/{n}.json', 'w'), separators=(',', ':'))
if __name__ == '__main__':
    for m in sys.argv[3:]: goi(sys.argv[1], sys.argv[2], m)
