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
    b = a.copy(); b.putalpha(ImageChops.multiply(m.convert('L'), a.getchannel('A'))); v = np.asarray(b).copy(); v[v[..., 3] == 0] = 0; return Image.fromarray(v)
def xep(cd, W):
    """Xếp các hình đã cắt viền theo tầng, đệm 2px. Trả về vị trí và chiều cao."""
    vt, x, y, t = {}, 1, 1, 0
    for k in sorted(cd, key=lambda k: -cd[k][1]):
        w, h = cd[k]
        if x + w + 1 > W: x = 1; y += t + 2; t = 0
        vt[k] = (x, y); x += w + 2; t = max(t, h)
    return vt, y + t + 1
def goi(vao, ra, ma, phong=1., toi_da=2048):
    L = TAT_CA[ma]; o = round(L.o * phong); os.makedirs(ra, exist_ok=True); ten = [f'{ma}_{d}_{h}_{i:02d}' for d, n in DONG_TAC.items() for h in HUONG for i in range(n)]; lop = {'': {}, '_mau': {}}
    for t in ten:
        a = lam_bong(Image.open(f'{vao}/{t}.png').convert('RGBA')); lop[''][t] = a.resize((o, o), Image.LANCZOS)
        if getattr(L, 'co_mau', True): lop['_mau'][t] = lop_mau(a, Image.open(f'{vao}/{t}_mau.png')).resize((o, o), Image.LANCZOS)
    for hau, hinh in lop.items():
        if not hinh: continue
        khung = {t: i.getchannel('A').point(lambda v: 255 * (v > 3)).getbbox() or (0, 0, 1, 1) for t, i in hinh.items()}; cd = {t: (b[2] - b[0], b[3] - b[1]) for t, b in khung.items()}
        W = min((w for w in range(512, toi_da + 1, 64)), key=lambda w: (xep(cd, w)[1] > toi_da, max(w, xep(cd, w)[1]))); vt, H = xep(cd, W)
        if H > toi_da: raise SystemExit(f'{ma}{hau}: tấm quá {toi_da}px')
        A = Image.new('RGBA', (W, H)); f = {}
        for t, i in hinh.items():
            (x, y), b, (w, h) = vt[t], khung[t], cd[t]; A.paste(i.crop(b), (x, y)); f[t + hau] = {'frame': {'x': x, 'y': y, 'w': w, 'h': h}, 'rotated': False, 'trimmed': True, 'spriteSourceSize': {'x': b[0], 'y': b[1], 'w': w, 'h': h}, 'sourceSize': {'w': o, 'h': o}, 'anchor': {'x': .5, 'y': round(neo(L), 4)}}
        n = f'{ma}{hau}@2x'; A.save(f'{ra}/{n}.png', optimize=True); an = {f'{ma}_{d}_{h}{hau}': [f'{ma}_{d}_{h}_{i:02d}{hau}' for i in range(c)] for d, c in DONG_TAC.items() for h in HUONG}
        json.dump({'frames': f, 'animations': an, 'meta': {'app': 'trieu-rut', 'image': n + '.png', 'format': 'RGBA8888', 'size': {'w': W, 'h': H}, 'scale': '2'}}, open(f'{ra}/{n}.json', 'w'), separators=(',', ':')); print(n, W, H)
if __name__ == '__main__':
    for m in sys.argv[3:]: goi(sys.argv[1], sys.argv[2], m)
