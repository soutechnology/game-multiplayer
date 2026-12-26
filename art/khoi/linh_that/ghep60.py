"""Phim 60 hình/giây từ mô hình 3D chạy trong trình duyệt: so ba cách, xem lớn, tám hướng."""
import json, math, os, subprocess, glob, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W, H = 560, 576; F = lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', s); N = dict(dung=100, di=80, danh=74, trung=37, guc=97); P = '/tmp/w3/'; BO = {}
def tep(p, co=None):
    k = (p, co)
    if k not in BO: a = Image.open(p).convert('RGBA'); BO[k] = a.resize(co, Image.LANCZOS) if co and a.size != co else a
    return BO[k]
A = lambda d, i: tep(f'{P}{d}_{i}.png', (W, H)); J = lambda d, i: json.load(open(f'{P}{d}_{i}.json')); pt = lambda q: np.array([q[0] * W, (1 - q[1]) * H])
g = np.random.RandomState(1); y = np.linspace(0, 1, H)[:, None, None]; NEN = Image.fromarray(np.tile(np.array([150, 146, 98]) * (1 - y) + np.array([128, 124, 78]) * y, (1, W, 1)).astype('u1')).convert('RGBA')
CO = Image.new('RGBA', (W * 3, H * 3)); dc = ImageDraw.Draw(CO)
for x, y_, a, b in zip(g.uniform(0, W * 2, 1300), g.uniform(0, H * 2, 1300), g.uniform(-3, 3, 1300), g.uniform(3, 9, 1300)): [dc.line([(x + u, y_ + v), (x + u + a, y_ + v - b)], fill=(98, 102, 56, 150), width=2) for u in (0, W * 2) for v in (0, H * 2)]
def nen(cx): b = NEN.copy(); u, v = int(cx[0]) % (W * 2), int(cx[1]) % (H * 2); b.alpha_composite(CO.crop((u, v, min(u + W, W * 3), min(v + H, H * 3)))); return b
yy, xx = np.mgrid[-1:1:64j, -1:1:64j]; HAT = Image.fromarray(np.dstack([np.full((64, 64), k) for k in (226, 206, 172)] + [255 * np.clip(1 - np.hypot(xx, yy), 0, 1) ** 1.3]).clip(0, 255).astype('u1'), 'RGBA')
class Bui:
    def __init__(s): s.h = []
    def dat(s, p, n, to=1.): s.h += [[p[0] + g.normal() * 9 * to, p[1] + g.normal() * 4, g.normal() * 1.2 * to, -g.uniform(.12, .9), g.uniform(4, 9) * to, 0] for _ in range(n)]
    def ve(s, L, troi):
        for q in s.h:
            q[0] += q[2] - troi[0]; q[1] += q[3] - troi[1]; q[2] *= .96; q[4] *= 1.025; q[5] += 1; t = q[5] / 38; a = .30 * max(0, 1 - t) ** 1.2 * min(1, t * 6); r = int(q[4] * 2.3) + 2; f = HAT.resize((2 * r, int(1.6 * r))); f.putalpha(f.getchannel('A').point(lambda v_: int(v_ * a))); x, y = int(q[0] - r), int(q[1] - .8 * r)
            if 0 <= x < W and 0 <= y < H: L.alpha_composite(f, (x, y))
        s.h = [q for q in s.h if q[5] < 38]
def vet(L, D, a):
    """Vệt chém theo đúng đường đi của đầu chùy."""
    D = np.array(D); 
    if len(D) < 3: return
    k = np.linspace(0, len(D) - 1, 40); Q = np.stack([np.interp(k, range(len(D)), D[:, c]) for c in (0, 1)], 1); Q = np.stack([np.convolve(np.pad(Q[:, c], 3, 'edge'), np.ones(7) / 7, 'valid') for c in (0, 1)], 1); T = np.gradient(Q, axis=0); n = np.c_[-T[:, 1], T[:, 0]] / np.maximum(np.linalg.norm(T, axis=1), 1e-6)[:, None]; t = np.linspace(0, 1, 40)
    for r, m in ((52, (255, 205, 130, int(70 * a))), (32, (255, 232, 185, int(130 * a))), (12, (255, 255, 246, int(210 * a)))): w = (r * t ** 1.5)[:, None]; ImageDraw.Draw(L).polygon([tuple(q) for q in np.r_[Q + n * w * .5, (Q - n * w * .5)[::-1]]], fill=m)
def tia(L, p, r, a):
    for i in range(9): h = i / 9 * 6.283 + .3; e = r * (1 if i % 2 else .6); n = np.array([math.cos(h), math.sin(h)]); m = np.array([-n[1], n[0]]) * 5; ImageDraw.Draw(L).polygon([tuple(p + m), tuple(p + n * e), tuple(p - m)], fill=(255, 226, 150, int(220 * a)))
TOC = np.array([1.82, 1.63])
class Canh:
    """Một ô cảnh có nhân vật, bụi, vệt chém, cỏ trôi."""
    def __init__(s): s.b = Bui(); s.cx = np.zeros(2); s.tr = 99
    def ve(s, d, i, chu=None):
        L, L2 = Image.new('RGBA', (W, H)), Image.new('RGBA', (W, H)); troi = TOC if d == 'di' else np.zeros(2); s.cx += troi; q = J(d, i)
        if d == 'di' and i in (2, 42): s.b.dat(pt(q['l' if i == 2 else 'r']) + [0, 6], 9, .8)
        if d == 'danh' and i == 29: s.b.dat(pt(q['r']) + [0, 8], 16)
        if d == 'trung' and i == 0: s.tr = 0
        if d == 'trung' and i == 8: s.b.dat(pt(q['r']) + [0, 6], 12)
        if d == 'guc' and i == 62: [s.b.dat(pt(q['than']) + [x, y], 9, 1.6) for x, y in ((-80, 25), (-50, 60), (90, 40), (60, 80), (0, 95), (110, 5))]
        s.b.ve(L, troi)
        if d == 'danh' and 25 <= i < 42: vet(L2, [pt(J('danh', k)['dau']) for k in range(max(22, min(i, 32) - 8), min(i, 32) + 1)], min(1, (i - 24) / 3) * max(0, 1 - max(0, i - 31) / 10))
        if s.tr < 11: tia(L2, pt(q['than']) + [6, 6], 30 + 4 * s.tr, (1 - s.tr / 11) ** 1.3)
        s.tr += 1; b = nen(s.cx); b.alpha_composite(L); b.alpha_composite(A(d, i)); b.alpha_composite(L2.filter(ImageFilter.GaussianBlur(1.1)))
        if chu: ImageDraw.Draw(b).text((W // 2, H - 28), chu, font=F(24), fill=(255, 250, 235), anchor='mm', stroke_width=3, stroke_fill=(60, 45, 30))
        return b.convert('RGB')
def kling(f, x):
    k = ('k', f)
    if k not in BO:
        a = cv2.imread(f)[..., ::-1].astype('f4'); bg = np.median(a[:40].reshape(-1, 3), 0); g_ = a[..., 1] - np.maximum(a[..., 0], a[..., 2]); al = 1 - np.clip((g_ / (bg[1] - max(bg[0], bg[2])) - .15) / .6, 0, 1); a[..., 1] = np.minimum(a[..., 1], np.maximum(a[..., 0], a[..., 2]) + 3); r = Image.fromarray(np.dstack([a, al * 255]).clip(0, 255).astype('u1'), 'RGBA').crop((100, 60, 860, 842)); BO[k] = r.resize((W, H), Image.LANCZOS)
    return BO[k]
OUT = '/tmp/g60'; os.system(f'rm -rf {OUT}; mkdir {OUT}'); k = 0
def luu(im):
    global k; im.save(f'{OUT}/{k:05d}.jpg', quality=95); k += 1
CW, CH = 1280, 720
if __name__ == '__main__':
    # 2. bản Tripo xem lớn, kèm cỡ thật
    c1 = Canh(); L = [('dung', 100, 'Đứng')] + [('di', 160, 'Đi')] + [('danh', 148, 'Đánh')] + [('trung', 74, 'Trúng đòn'), ('dung', 40, 'Đứng'), ('guc', 97, 'Ngã')]
    for d, dai_, chu in L:
        for t in range(dai_ + (45 if d == 'guc' else 0)):
            i = min(t, 96) if d == 'guc' else t % N[d]; b = c1.ve(d, i); z = b.resize((194, 200), Image.LANCZOS); b = b.crop((50, 56, 526, 532) if d != 'guc' else (14, 56, 490, 532)).resize((720, 720), Image.LANCZOS); ImageDraw.Draw(b).text((360, 684), chu, font=F(28), fill=(255, 250, 235), anchor='mm', stroke_width=3, stroke_fill=(60, 45, 30)); c = Image.new('RGB', (CW, CH), (46, 38, 30)); c.paste(b, (0, 0)); c.paste(z, (903, 330)); ImageDraw.Draw(c).text((1000, 305), 'Cỡ trong game', font=F(20), fill=(255, 236, 200), anchor='mm'); ImageDraw.Draw(c).text((1000, 150), 'Vách Da\n60 dáng mỗi giây', font=F(30), fill=(255, 236, 200), anchor='mm', align='center', spacing=12); luu(c)
    # 3. tám hướng
    ten = ['Xuống', 'Phải xuống', 'Phải', 'Phải lên', 'Lên', 'Trái lên', 'Trái', 'Trái xuống']; nx = NEN.resize((319, 360))
    for t in range(200):
        c = Image.new('RGB', (CW, CH))
        for h_ in range(8): b = nx.copy(); a = tep(f'/tmp/w8/h{h_}_{t % 80}.png', (400, 411)).crop((40, 25, 359, 385)); b.alpha_composite(a); c.paste(b.convert('RGB'), (h_ % 4 * 320, h_ // 4 * 360))
        ImageDraw.Draw(c).text((CW // 2, 360), 'Xoay được mọi hướng', font=F(26), fill=(255, 250, 235), anchor='mm', stroke_width=4, stroke_fill=(60, 45, 30)); luu(c)
    O = '/mnt/project-files/linh-dem/flux/vach-da-60-hinh.mp4'; subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '60', '-i', f'{OUT}/%05d.jpg', '-c:v', 'libx264', '-crf', '18', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '/tmp/g60.mp4'], check=True); subprocess.run(['cp', '/tmp/g60.mp4', O]); print(k, os.path.getsize('/tmp/g60.mp4'))
