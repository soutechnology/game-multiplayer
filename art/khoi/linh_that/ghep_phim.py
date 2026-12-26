"""Ghép khung hình thành phim: thêm bụi chân, vệt chém, tia va chạm; ô bên phải là cỡ thật trong game."""
import json, math, subprocess, numpy as np, os
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from to_mau import chinh
W, H = 480, 576; P = '/tmp/phim/'; F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 24); A = lambda d, i: chinh(Image.open(f'{P}{d}_{i}.png')); J = lambda d, i: json.load(open(f'{P}{d}_{i}.json')); pt = lambda q: np.array([q[0] * W, (1 - q[1]) * H])
import sys
SO = dict(dung=12, di=16, danh=16, trung=6, guc=11); NHIP = dict(dung=8, di=16, danh=18, trung=18, guc=16); FPS = 48; KB = []
def them(d, chu, lan=1, nghi=0):
    for _ in range(lan): [KB.append((d, i, chu, q)) for i in range(SO[d]) for q in range(round(FPS / NHIP[d]))]
    [KB.append((KB[-1][0], KB[-1][1], chu, 9)) for _ in range(nghi)]
them('dung', 'Đứng'); them('di', 'Đi', 3); them('danh', 'Đánh', 2); them('trung', 'Trúng đòn', 2); them('dung', 'Đứng'); them('guc', 'Ngã', 1, 40)
g = np.random.RandomState(1); hat = []; ra = []; dem = {}
def dat(p, n, m, to=1.): [hat.append([p[0] + g.normal() * 9 * to, p[1] + g.normal() * 4, g.normal() * 1.5 * to, -g.uniform(.15, 1.1), g.uniform(4, 9) * to, 0, m]) for _ in range(n * 2)]
yy, xx = np.mgrid[-1:1:64j, -1:1:64j]; HAT = Image.fromarray(np.dstack([np.full((64, 64), k_) for k_ in (226, 206, 172)] + [255 * np.clip(1 - np.hypot(xx, yy), 0, 1) ** 1.3 * (1 + .25 * np.sin(xx * 7) * np.cos(yy * 9))]).clip(0, 255).astype('u1'), 'RGBA')
def bui(L):
    for q in hat: q[0] += q[2]; q[1] += q[3]; q[2] *= .95; q[4] *= 1.03; q[5] += 1; t = q[5] / 30; a = .34 * max(0, 1 - t) ** 1.2 * min(1, t * 6); s = int(q[4] * 2.3) + 2; pf = HAT.resize((2 * s, int(1.6 * s))); pf.putalpha(pf.getchannel('A').point(lambda v_: int(v_ * a))); x_, y_ = int(q[0] - s), int(q[1] - .8 * s); L.alpha_composite(pf, (max(x_, 0), max(y_, 0))) if 0 <= x_ and 0 <= y_ and x_ < W and y_ < H else None
    hat[:] = [q for q in hat if q[5] < 30]
def vet(L, D, a):
    """Vệt chém lưỡi liềm theo đường đi của đầu chùy."""
    t = np.linspace(0, 1, 40)[:, None]; p0, p1, p2 = D; c = 2 * p1 - (p0 + p2) / 2; Q = p0 * (1 - t) ** 2 + 2 * c * t * (1 - t) + p2 * t ** 2; T = np.gradient(Q, axis=0); N = np.c_[-T[:, 1], T[:, 0]] / np.maximum(np.linalg.norm(T, axis=1), 1e-6)[:, None]
    for r, mau in ((64, (255, 205, 130, int(80 * a))), (38, (255, 232, 185, int(140 * a))), (14, (255, 255, 246, int(220 * a)))): w = (r * t[:, 0] ** 1.4 * (1 - .6 * np.maximum(t[:, 0] - .85, 0) / .15))[:, None]; ImageDraw.Draw(L).polygon([tuple(q) for q in np.r_[Q + N * w * .5, (Q - N * w * .5)[::-1]]], fill=mau)
def tia(L, p, r, a):
    for i in range(9): h = i / 9 * 6.283 + .3; e = r * (1 if i % 2 else .6); n = np.array([math.cos(h), math.sin(h)]); m = np.array([-n[1], n[0]]) * 5; ImageDraw.Draw(L).polygon([tuple(p + m), tuple(p + n * e), tuple(p - m)], fill=(255, 226, 150, int(230 * a)))
    ImageDraw.Draw(L).ellipse([*(p - 13), *(p + 13)], fill=(255, 250, 225, int(240 * a)))
def nen(w, h, dy=0): y = np.linspace(0, 1, h)[:, None, None]; return Image.fromarray(np.tile((np.array([150, 146, 98]) * (1 - y) + np.array([128, 124, 78]) * y), (1, w, 1)).astype('u1')).convert('RGBA')
co = Image.new('RGBA', (W * 2, H * 3)); dc = ImageDraw.Draw(co); [dc.line([(x, y), (x + a, y - b)], fill=(98, 102, 56, 150), width=2) for x, y, a, b in zip(g.uniform(0, W * 2, 1100), g.uniform(0, H * 3, 1100), g.uniform(-3, 3, 1100), g.uniform(3, 9, 1100))]
cx = np.array([0., 0.]); os.system('rm -rf /tmp/ghep; mkdir /tmp/ghep'); TOC = np.array([103., 91.]) / FPS; sau = -99; no = -99
for k, (d, i, chu, q_) in enumerate(KB):
    q = J(d, i); L = Image.new('RGBA', (W, H)); L2 = L.copy(); moi = q_ == 0
    if d == 'di': cx = cx + TOC; [h.__setitem__(0, h[0] - TOC[0]) or h.__setitem__(1, h[1] - TOC[1]) for h in hat]
    if moi and d == 'di' and i in (1, 9): dat(pt(q['l' if i == 1 else 'r']) + [0, 6], 9, 0, .8)
    if moi and d == 'danh' and i == 11: dat(pt(q['l']) + [0, 8], 9, 0); sau = k
    if moi and d == 'trung' and i == 0: no = k + 2
    if moi and d == 'trung' and i == 2: dat(pt(q['r']) + [0, 6], 10, 0)
    if moi and d == 'guc' and i == 3: dat(pt(q['r']) + [0, 6], 8, 0)
    if moi and d == 'guc' and i == 9: [dat(pt(q['than']) + [x_, y_], 7, 0, 1.6) for x_, y_ in ((-95, 25), (-60, 60), (95, 40), (70, 75), (0, 95), (110, 5))]
    bui(L)
    if 0 <= k - sau < 11: vet(L2, [pt(J('danh', 8)['dau']), pt(J('danh', 10)['dau']), pt(J('danh', 12)['dau'])], (1 - (k - sau) / 11) ** 1.2)
    if 0 <= k - no < 9: x = (k - no) / 9; tia(L2, pt(q['than']) + [14, -6], 34 + 40 * x, (1 - x) ** 1.3)
    b = nen(W, H); b.alpha_composite(co.crop((int(cx[0]) % W, int(cx[1]) % H, int(cx[0]) % W + W, int(cx[1]) % H + H))); b.alpha_composite(L); b.alpha_composite(A(d, i)); b.alpha_composite(L2.filter(ImageFilter.GaussianBlur(1.2)))
    c = Image.new('RGB', (W + 200, H), (58, 48, 38)); c.paste(b.convert('RGB'), (0, 0)); s = 108 / (H * .60); n = b.resize((int(W * s), int(H * s)), Image.LANCZOS).convert('RGB'); m = min(n.width, 184); n = n.crop(((n.width - m) // 2, 0, (n.width + m) // 2, n.height)); c.paste(n, (W + 100 - n.width // 2, 230)); D = ImageDraw.Draw(c); D.text((W + 100, 205), 'Cỡ thật (gần đúng)', font=ImageFont.truetype(F.path, 17), fill=(240, 225, 195), anchor='mm'); D.text((W // 2, H - 26), chu, font=F, fill=(255, 250, 235), anchor='mm', stroke_width=3, stroke_fill=(60, 45, 30)); c.save(f'/tmp/ghep/{k:04d}.png', compress_level=1)
O = '/mnt/project-files/linh-dem/flux/vach-da-cu-dong-2.mp4'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '48', '-i', '/tmp/ghep/%04d.png', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', O], check=True); print(len(KB), os.path.getsize(O))
