"""Ghép bụi (cảnh nện búa), viền sạch, xuất WebM VP9 nền trong + bóng đổ riêng + bản xem thử trên cảnh.
dong_goi.py <canh> <thư mục ra>
PHIM: thư mục chứa <canh>/ và <canh>-bong/; NEN: thư mục tranh cảnh không người, <canh>.png và bia.png"""
import cv2, sys, os, glob, math, random, subprocess, numpy as np
k, ra = sys.argv[1:3]; P = os.environ.get('PHIM', 'phim') + '/'; N = os.environ.get('NEN', 'canh-trong') + '/'; bia = k.startswith('bia'); W, H = (2560, 1440) if bia else (1088, 1088); os.makedirs(ra, exist_ok=True)
def on(m, co, seed):
    r = np.random.default_rng(seed); a = np.zeros((m, m), 'f4'); w = 1.
    for i in range(5): a += w * cv2.resize(r.random((co * 2 ** i,) * 2, 'f4'), (m, m), interpolation=cv2.INTER_CUBIC); w *= .55
    return (a - a.min()) / (a.max() - a.min())
g = np.linspace(-1, 1, 256, dtype='f4'); X, Y = np.meshgrid(g, g); R = np.clip(1 - np.hypot(X, Y), 0, 1); KH = [np.clip((on(256, 4, i) - .30) * 1.9, 0, 1) * np.clip(R * 1.8, 0, 1) ** 1.3 for i in range(8)]
SA = [cv2.GaussianBlur(cv2.filter2D(on(256, 4, i), -1, np.array([[-4, -3, 0], [-3, 0, 3], [0, 3, 4]], 'f4')[::-1]), (0, 0), 3) for i in range(8)]
rd = random.Random(7); HAT = [(rd.randrange(8), rd.choice((-1, 1)), rd.uniform(.10, 1), rd.uniform(0, 1), rd.uniform(.7, 1.3), rd.uniform(0, 360), rd.uniform(-40, 40), rd.uniform(1.2, 2.3), rd.random()) for _ in range(46)]
BUI = dict(thach_tran=(2.02, 505, 985, 1., (118, 128, 158), 1.), sa_lu=(1.62, 733, 1020, .62, (104, 172, 236), .80))[k] if k in ("thach_tran", "sa_lu") else None
def bui(t, truoc):
    """lớp bụi (màu, độ đục) lúc t giây"""
    C = np.zeros((H, W, 3), 'f4'); A = np.zeros((H, W, 1), 'f4'); u = t - BUI[0]; bx, by, bs, bm, bd = BUI[1:]
    if u <= 0: return C, A
    for i, huong, xa, cao, to, goc, quay, song, l in HAT:
        if (l > .5) != truoc or u > song: continue
        e = 1 - math.exp(-3.4 * u); x = bx + huong * (70 + 330 * xa * e) * bs; y = by - ((12 + 120 * cao * (1 - .45 * xa)) * e + 16 * u) * bs; s = to * (46 + 120 * e + 28 * u) / 128 * bs
        a = min(1, u / .05) * (1 - u / song) ** 1.5 * (.42 if truoc else .62) * bd; M = cv2.getRotationMatrix2D((128, 128), goc + quay * u, s); M[:, 2] += (x - 128, y - 128)
        m = cv2.warpAffine(KH[i], M, (W, H))[..., None] * a; sh = cv2.warpAffine(SA[i], M, (W, H))[..., None]; c = np.clip(np.array(bm, 'f4') * (1 + .10 * sh), 40, 235); C = c * m + C * (1 - m); A = m + A * (1 - m)
    return C, A
def ghi(ten, crf): return subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{O4[2] - O4[0]}x{O4[3] - O4[1]}', '-r', '60', '-i', '-', '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-crf', str(crf), '-b:v', '0', '-row-mt', '1', '-cpu-used', '3', '-auto-alt-ref', '0', '-g', '60', ten], stdin=subprocess.PIPE)
nen = cv2.imread(N + ('bia' if bia else k) + '.png'); nen = cv2.resize(nen, (2560, 1440)) if bia else nen; NH, NW = nen.shape[:2]
# bốn cảnh ghi danh: cắt gọn quanh người (và bóng), ghi lại vị trí ô cắt
O4 = (0, 0, W, H)
if bia:
    m = np.zeros((H, W), 'u1')
    for j in range(0, 300, 2): m |= cv2.imread(f'{P}{k}/{j:03d}.png', -1)[..., 3]
    y, x = np.where(m > 8); l = lambda v, n, d: int(min(max(v, 0), n) // 2 * 2); O4 = (l(x.min() - 60, W, 0), l(y.min() - 24, H, 0), l(x.max() + 62, W, 1), l(y.max() + 60, H, 1)); open(f'{ra}/{k}-vi-tri.txt', 'w').write(f'{k}: khung 2560x1440, goc tren trai x={O4[0]} y={O4[1] + (8 if k in ('bia_ma', 'bia_le') else 0)}, rong={O4[2] - O4[0]} cao={O4[3] - O4[1]}\n')
cat = lambda a: np.ascontiguousarray(a[O4[1]:O4[3], O4[0]:O4[2]])
f1 = ghi(f'{ra}/{k}.webm', 16); f2 = ghi(f'{ra}/{k}-bong.webm', 24); cw, ch = (1920, 1080) if bia else (NW, NH // 2 * 2)
f3 = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{cw}x{ch}', '-r', '60', '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '17', '-movflags', '+faststart', f'{ra}/{k}-xem-thu.mp4'], stdin=subprocess.PIPE)
def bong_(j):
    i = cv2.imread(f'{P}{k}-bong/{j % 300:03d}.png', -1)[..., 3]; return i
def mep(n):
    x = np.arange(n) / n; return np.clip(np.minimum(x, 1 - x) / .08, 0, 1).astype('f4')
# vạch chân, giãn phía sau, giãn phía trước, tắt dần sau bao nhiêu điểm ảnh, khoảng ngang (đầu, cuối)
CHAN = dict(thach_tran=(995, 3.5, 1.7, 75, 110, 900), ky_nguyen=(1003, 4., 3., 80, 380, 1050), lam_uoc=(1008, 3.5, 3., 40, 200, 800), hai_dang=(1028, 3., 3., 26, 230, 850), sa_lu=(1017, 4., 3., 70, 230, 860), bia_ma=(673, 2., 2., 14, 800, 1260), bia_le=(673, 2., 2., 14, 1300, 1800), bia_do=(1400, 3., 2., 80, 40, 900), bia_bui=(1392, 3., 2., 80, 1720, 2540))
def bong_xep(s):
    """bóng dựng ở góc máy sát đất: kéo giãn quanh vạch chân cho khớp mặt đất nhìn chếch trong tranh, tắt dần khi ra xa chân"""
    y0, g, gt, xa, x0, x1 = CHAN[k]; y = np.arange(H, dtype='f4'); d = y - y0; my = np.repeat((y0 + np.where(d < 0, d / g, d / gt))[:, None], W, 1); mx = np.repeat(np.arange(W, dtype='f4')[None], H, 0); s = cv2.remap(s, mx, my, cv2.INTER_LINEAR).astype('f4') / 255
    s = np.clip((s - .07) / .93 * 2.3, 0, 1); s = s / (1 + .25 * s); s *= np.clip(1 + d / xa, 0, 1)[:, None] ** .8; x = np.arange(W, dtype='f4'); m = (x1 - x0) * .22; e = np.clip(np.minimum(x - x0, x1 - x) / m, 0, 1); s *= (e * e * (3 - 2 * e))[None]; return cv2.GaussianBlur(s, (0, 0), 3)
if k == 'sa_lu': from lua2d import lua as LUA2D; TREN = np.clip(np.arange(H, dtype='f4') / 26, 0, 1)[:, None, None]
for j in range(300):
    i = cv2.imread(f'{P}{k}/{j:03d}.png', -1).astype('f4'); a = i[..., 3:] / 255; c = i[..., :3] * a
    if k == 'sa_lu': C, A = LUA2D(j, W, H); A = A * TREN; C = C * TREN; c = C + c * (1 - A); a = A + a * (1 - A)
    if BUI:
        C, A = bui(j / 60, False); c = c + C * (1 - a); a = a + A * (1 - a); C, A = bui(j / 60, True); c = C + c * (1 - A); a = A + a * (1 - A)
    b = np.dstack([c, a]); lo = cv2.resize(cv2.GaussianBlur(cv2.resize(b, (W // 4, H // 4), interpolation=cv2.INTER_AREA), (0, 0), 3), (W, H)); mau = np.where(a > .02, c / np.maximum(a, 1e-3), lo[..., :3] / np.maximum(lo[..., 3:], 1e-3) * (lo[..., 3:] > 1e-3)); o = np.dstack([mau[..., ::-1], a * 255]).clip(0, 255).round().astype('u1'); f1.stdin.write(cat(o).tobytes())
    s = bong_(j) if j % 2 == 0 else cv2.addWeighted(bong_(j - 1), .5, bong_(j + 1), .5, 0); s = bong_xep(cv2.resize(s, (W, H), interpolation=cv2.INTER_LINEAR))
    z = np.zeros((H, W, 4), 'u1'); z[..., :3] = (18, 12, 14); z[..., 3] = (s * 255).round(); f2.stdin.write(cat(z).tobytes())
    v = nen.copy().astype('f4'); q = v[:H, :W]; q *= 1 - s[..., None]; q += np.array((14, 12, 18), 'f4') * s[..., None]; q *= 1 - a; q += c; v = v.clip(0, 255).astype('u1'); v = cv2.resize(v, (cw, ch), interpolation=cv2.INTER_AREA) if (v.shape[1], v.shape[0]) != (cw, ch) else v; f3.stdin.write(v[..., ::-1].tobytes())
    if j == 0: cv2.imwrite(f'{ra}/{k}-khung-dau.png', cat(o)[..., [2, 1, 0, 3]]); cv2.imwrite(f'{ra}/{k}-khung-dau-bong.png', cat(z)[..., [2, 1, 0, 3]])
for f in (f1, f2, f3): f.stdin.close(); f.wait()
