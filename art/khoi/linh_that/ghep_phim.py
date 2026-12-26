"""Ghép khung hình thành phim: thêm bụi chân, vệt chém, tia va chạm; ô bên phải là cỡ thật trong game."""
import json, math, subprocess, numpy as np, os
from PIL import Image, ImageDraw, ImageFilter, ImageFont
W, H = 480, 576; P = '/tmp/phim/'; F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 24); A = lambda d, i: Image.open(f'{P}{d}_{i}.png').convert('RGBA'); J = lambda d, i: json.load(open(f'{P}{d}_{i}.json')); pt = lambda q: np.array([q[0] * W, (1 - q[1]) * H])
KB = [('dung', i, 'Đứng') for i in (0, 1, 2, 3) for _ in (0, 1)] * 2 + [('di', i, 'Đi') for i in range(8)] * 3 + ([('danh', i, 'Đánh') for i in (0, 1, 2, 3, 3, 4, 5, 6, 6, 7)] + [('dung', 0, 'Đánh')] * 2) * 2 + [('trung', i, 'Trúng đòn') for i in (0, 1, 1, 2, 2, 3)] + [('dung', 0, 'Trúng đòn')] * 3 + [('trung', 1, 'Ngã')] + [('guc', i, 'Ngã') for i in (0, 1, 2, 3, 4)] + [('guc', 5, 'Ngã')] * 12
g = np.random.RandomState(1); hat = []; ra = []; dem = {}
def dat(p, n, m, to=1.): [hat.append([p[0] + g.normal() * 9 * to, p[1] + g.normal() * 4, g.normal() * 2.2 * to, -g.uniform(.3, 1.6), g.uniform(7, 13) * to, 0, m]) for _ in range(n)]
def bui(L):
    for q in hat: q[0] += q[2]; q[1] += q[3]; q[2] *= .85; q[4] *= 1.12; q[5] += 1; t = q[5] / 9; a = int(215 * max(0, 1 - t) ** 1.3); s = q[4]; ImageDraw.Draw(L).ellipse([q[0] - s, q[1] - s * .7, q[0] + s, q[1] + s * .7], fill=(222, 200, 168, a))
    hat[:] = [q for q in hat if q[5] < 9]
def vet(L, D, a):
    """Vệt chém lưỡi liềm theo đường đi của đầu chùy."""
    t = np.linspace(0, 1, 40)[:, None]; p0, p1, p2 = D; c = 2 * p1 - (p0 + p2) / 2; Q = p0 * (1 - t) ** 2 + 2 * c * t * (1 - t) + p2 * t ** 2; T = np.gradient(Q, axis=0); N = np.c_[-T[:, 1], T[:, 0]] / np.maximum(np.linalg.norm(T, axis=1), 1e-6)[:, None]
    for r, mau in ((64, (255, 205, 130, int(80 * a))), (38, (255, 232, 185, int(140 * a))), (14, (255, 255, 246, int(220 * a)))): w = (r * t[:, 0] ** 1.4 * (1 - .6 * np.maximum(t[:, 0] - .85, 0) / .15))[:, None]; ImageDraw.Draw(L).polygon([tuple(q) for q in np.r_[Q + N * w * .5, (Q - N * w * .5)[::-1]]], fill=mau)
def tia(L, p, r, a):
    for i in range(9): h = i / 9 * 6.283 + .3; e = r * (1 if i % 2 else .6); n = np.array([math.cos(h), math.sin(h)]); m = np.array([-n[1], n[0]]) * 5; ImageDraw.Draw(L).polygon([tuple(p + m), tuple(p + n * e), tuple(p - m)], fill=(255, 226, 150, int(230 * a)))
    ImageDraw.Draw(L).ellipse([*(p - 13), *(p + 13)], fill=(255, 250, 225, int(240 * a)))
def nen(w, h, dy=0): y = np.linspace(0, 1, h)[:, None, None]; return Image.fromarray(np.tile((np.array([150, 146, 98]) * (1 - y) + np.array([128, 124, 78]) * y), (1, w, 1)).astype('u1')).convert('RGBA')
co = Image.new('RGBA', (W * 2, H * 3)); dc = ImageDraw.Draw(co); [dc.line([(x, y), (x + a, y - b)], fill=(98, 102, 56, 150), width=2) for x, y, a, b in zip(g.uniform(0, W * 2, 1100), g.uniform(0, H * 3, 1100), g.uniform(-3, 3, 1100), g.uniform(3, 9, 1100))]
cx = np.array([0., 0.]); os.system('rm -rf /tmp/ghep; mkdir /tmp/ghep'); BUOC = np.array([4.6, 6.6])
for k, (d, i, chu) in enumerate(KB):
    q = J(d, i); cu = KB[k - 1] if k else None; L = Image.new('RGBA', (W, H)); L2 = L.copy()
    if d == 'di': cx = cx + BUOC * 1.6; [h.__setitem__(0, h[0] - BUOC[0] * 1.6) or h.__setitem__(1, h[1] - BUOC[1] * 1.6) for h in hat]
    if d == 'di' and i in (0, 4): dat(pt(q['l' if i == 0 else 'r']) + [0, 6], 6, 0)
    if d == 'danh' and i == 5: dat(pt(q['l']) + [0, 8], 7, 0)
    if d == 'guc' and i == 4 : [dat(pt(q['than']) + [x_, y_], 5, 0, 1.7) for x_, y_ in ((-95, 25), (-60, 60), (95, 40), (70, 75), (0, 95), (110, 5))]
    if d == 'guc' and i == 2: dat(pt(q['r']) + [0, 6], 7, 0)
    bui(L)
    if d == 'danh' and i in (5, 6) and cu != (d, i, chu): vet(L2, [pt(J('danh', 3)['dau']), pt(J('danh', 4)['dau']), pt(J('danh', 5)['dau'])], 1. if i == 5 else .4)
    if d == 'trung' and i == 0: tia(L2, pt(q['than']) + [14, -6], 46, 1)
    if d == 'trung' and i == 1 and cu[1] == 0: tia(L2, pt(q['than']) + [14, -6], 60, .35)
    b = nen(W, H); b.alpha_composite(co.crop((int(cx[0]) % W, int(cx[1]) % H, int(cx[0]) % W + W, int(cx[1]) % H + H))); b.alpha_composite(L.filter(ImageFilter.GaussianBlur(5))); b.alpha_composite(A(d, i)); b.alpha_composite(L2.filter(ImageFilter.GaussianBlur(1.2)))
    c = Image.new('RGB', (W + 200, H), (58, 48, 38)); c.paste(b.convert('RGB'), (0, 0)); s = 108 / (H * .60); n = b.resize((int(W * s), int(H * s)), Image.LANCZOS).convert('RGB'); m = min(n.width, 184); n = n.crop(((n.width - m) // 2, 0, (n.width + m) // 2, n.height)); c.paste(n, (W + 100 - n.width // 2, 230)); D = ImageDraw.Draw(c); D.text((W + 100, 205), 'Cỡ thật (gần đúng)', font=ImageFont.truetype(F.path, 17), fill=(240, 225, 195), anchor='mm'); D.text((W // 2, H - 26), chu, font=F, fill=(255, 250, 235), anchor='mm', stroke_width=3, stroke_fill=(60, 45, 30)); c.save(f'/tmp/ghep/{k:03d}.png')
os.system('cp /tmp/ghep/%03d.png /tmp/ghep/x.png' % 0 if 0 else 'true'); O = '/mnt/project-files/linh-dem/flux/vach-da-cu-dong.mp4'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '12', '-i', '/tmp/ghep/%03d.png', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', O], check=True); print(len(KB), os.path.getsize(O))
