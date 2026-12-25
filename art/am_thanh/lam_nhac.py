"""Nhạc nền, tiếng môi trường và âm hành động của Triều Rút, tổng hợp hoàn toàn bằng công thức nên không vướng bản quyền ai.
python lam_nhac.py <thư mục assets/am_thanh> [tên…]
Nhạc lấy tiếng đàn đá, sáo xương, trống da, bầu dây trầm và tù và. Mỗi bản khép vòng tròn: âm cuối tràn về đầu, nên lặp không nghe thấy mối nối.
Tệp mp3 luôn chèn một khoảng lặng ở đầu, nên bản lặp được ghi thêm GIU giây ở hai đầu, trò chơi chỉ lặp phần giữa."""
import sys, os, subprocess
import numpy as np
SR = 44100; GIU = .5
RS = np.random.RandomState
NOT = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def hz(n):  # 'G4', 'F#3'
    return 440 * 2 ** ((NOT[n[0]] + (1 if '#' in n else -1 if 'b' in n else 0) + 12 * (int(n[-1]) + 1) - 69) / 12)
def t_(d): return np.arange(int(d * SR)) / SR
def loc(x, lo=None, hi=None, bac=2):  # lọc tần số bằng FFT, dốc mềm
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-6
    if lo: F *= 1 / np.sqrt(1 + (lo / f) ** (2 * bac))
    if hi: F *= 1 / np.sqrt(1 + (f / hi) ** (2 * bac))
    return np.fft.irfft(F, len(x))
# nhạc cụ
def dan_da(f, v=1., d=2.6, seed=0):
    t = t_(d); r = RS(seed); s = sum(a * np.sin(2 * np.pi * f * k * t + r.rand() * .3) * np.exp(-t / (tau * (330 / f) ** .35)) for k, a, tau in ((1, 1, .75), (1.003, .35, .6), (2.76, .34, .22), (5.40, .16, .09), (8.93, .07, .04))); go = loc(r.normal(size=len(t)), 900, 4200) * np.exp(-t / .006) * .5; return (s + go) * np.minimum(t / .0015, 1) * v
def sao(f, d, v=1., truot=0., seed=0):
    t = t_(d + .22); r = RS(seed); e = np.clip(t / .09, 0, 1) ** .8 * np.clip((d + .2 - t) / .2, 0, 1); rung = 1 + .006 * np.sin(2 * np.pi * 5.1 * t + r.rand() * 6) * np.clip((t - .25) / .4, 0, 1); f_ = f * rung * 2 ** (truot / 12 * np.exp(-t / .05)); p = 2 * np.pi * np.cumsum(f_) / SR; hoi = loc(r.normal(size=len(t)), f * .9, f * 3.2) * .16
    return (np.sin(p) + .32 * np.sin(2 * p + .4) + .10 * np.sin(3 * p) + .03 * np.sin(5 * p) + hoi * (1 + 1.6 * np.exp(-t / .05))) * e * v * (.9 + .1 * np.sin(2 * np.pi * 5.1 * t))
def trong(f=78, v=1., d=.9, cang=1.7, seed=0):
    t = t_(d); p = 2 * np.pi * np.cumsum(f * (1 + cang * np.exp(-t / .022))) / SR; return (np.sin(p) * np.exp(-t / (d * .28)) + .35 * np.sin(p * 1.59) * np.exp(-t / .09) + loc(RS(seed).normal(size=len(t)), 200, 2600) * np.exp(-t / .012) * .55) * v
def lac(v=1., d=.09, seed=0): t = t_(d * 3); return loc(RS(seed).normal(size=len(t)), 3800, 11000) * np.minimum(t / (d * .35), 1) * np.exp(-t / (d * .55)) * v
def bau(f, v=1., d=2.4, seed=0):  # dây trầm gảy
    t = t_(d); k = np.arange(1, 13); s = (np.sin(2 * np.pi * f * k[:, None] * t * (1 + .00016 * k[:, None] ** 2)) * np.exp(-t * (1.1 + .55 * k[:, None])) * (np.sin(k * .9) / k ** 1.15)[:, None]).sum(0); return s * np.minimum(t / .004, 1) * v
def nen(fs, d, v=1., seed=0, sang=5):  # lớp ngân dài, vào ra chậm
    t = t_(d); r = RS(seed); s = 0
    for f in fs:
        for lech in (-.0022, .0004, .0025):
            ph = r.rand() * 6.3
            for k in range(1, sang + 1): s = s + np.sin(2 * np.pi * f * (1 + lech) * k * t + ph * k) / k ** 1.9 * (1 + .25 * np.sin(2 * np.pi * (.07 + .03 * r.rand()) * t + ph))
    return s * np.sin(np.pi * np.clip(t / d, 0, 1)) ** .7 * v / len(fs) / 3
def tu_va(f, d, v=1., seed=0):
    t = t_(d + .3); e = np.clip(t / .22, 0, 1) * np.clip((d + .28 - t) / .28, 0, 1); p = 2 * np.pi * np.cumsum(f * (1 + .012 * np.sin(2 * np.pi * 4.6 * t) * np.clip(t - .4, 0, 1) - .10 * np.exp(-t / .07))) / SR; s = sum(np.sin(k * p) * (e ** (.5 + k * .35)) / k ** .85 for k in range(1, 10)); return loc(s, 90, 1900) * v * .6
def chim(seed, v=1.):
    r = RS(seed); ra = np.zeros(int(1.6 * SR)); at = 0; f0 = r.uniform(2300, 4200)
    for _ in range(r.randint(2, 6)): d = r.uniform(.05, .14); t = t_(d); f = f0 * (1 + r.uniform(-.2, .25) * t / d + .05 * np.sin(2 * np.pi * r.uniform(18, 40) * t)); s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 1.4; i = int(at * SR); ra[i:i + len(s)] += s; at += d + r.uniform(.03, .13)
    return ra * v
class Vong:
    """Băng ghi tròn hai kênh, âm vượt quá cuối băng thì chảy về đầu."""
    def __init__(s, d): s.n = int(d * SR); s.kho = np.zeros((2, s.n)); s.vang = np.zeros((2, s.n))
    def dat(s, x, at, pan=0., vang=.3):
        i = (int(at * SR) + np.arange(len(x))) % s.n; l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4); np.add.at(s.kho[0], i, x * l); np.add.at(s.kho[1], i, x * r); np.add.at(s.vang[0], i, x * l * vang); np.add.at(s.vang[1], i, x * r * vang)
    def tron(s, dai=2.4, toi=3600):  # vang của hang đá, tích chập vòng nên cũng không có mối nối
        t = np.arange(min(s.n, int(dai * 1.6 * SR))) / SR; ra = s.kho.copy()
        for c in (0, 1): h = np.zeros(s.n); h[:len(t)] = RS(90 + c).normal(size=len(t)) * np.exp(-t * 6.9 / dai) * np.clip(t / .012, 0, 1); H = np.fft.rfft(h); f = np.fft.rfftfreq(s.n, 1 / SR); H /= np.sqrt((h ** 2).sum()); H *= 1 / np.sqrt(1 + (f / toi) ** 2) / np.sqrt(1 + (180 / (f + 1)) ** 2); ra[c] += np.fft.irfft(np.fft.rfft(s.vang[c]) * H, s.n) * 1.5
        return ra
def ngan(d): return np.zeros((2, int(d * SR)))
def on(x, rms): x = x * rms / np.sqrt((x ** 2).mean() + 1e-12); return np.tanh(x * 1.15) / 1.15
# ba bản nhạc
def giai_dieu(V, ds, nhip, dung_, bat=0, **k):
    for i, (b, n, d) in enumerate(ds): V.dat(dung_(hz(n), d * nhip, i), (bat + b) * nhip, **k)
CAU1 = [(0, 'D5', 1.5), (1.5, 'E5', .5), (2, 'G5', 1.5), (3.5, 'E5', .5), (4, 'D5', 1), (5, 'B4', 1), (6, 'A4', 2), (8, 'B4', 1), (9, 'D5', 1), (10, 'E5', 1.5), (11.5, 'D5', .5), (12, 'B4', 1), (13, 'A4', 1), (14, 'G4', 2)]
CAU2 = [(0, 'G5', 1), (1, 'A5', 1), (2, 'B5', 1.5), (3.5, 'A5', .5), (4, 'G5', 1), (5, 'E5', 1), (6, 'D5', 2), (8, 'E5', 1.5), (9.5, 'G5', .5), (10, 'A5', 1), (11, 'G5', 1), (12, 'E5', .75), (12.75, 'D5', .75), (13.5, 'B4', .5), (14, 'D5', 2)]
def nhac_trai():
    """Ấm áp, thong thả. 84 nhịp mỗi phút, 24 ô."""
    q = 60 / 84; V = Vong(96 * q); r = RS(5); hop_ = (('G2', 'G3 B3 D4 G4 B4 D5'), ('E2', 'E3 B3 E4 G4 B4 E5'), ('C2', 'G3 C4 E4 G4 A4 E5'), ('D2', 'A3 D4 E4 A4 B4 D5'))
    for o in range(24):
        g, ns = hop_[(o // 2) % 4]; ns = ns.split(); b = o * 4
        if o % 2 == 0: V.dat(nen([hz(g) * 2, hz(ns[0]), hz(ns[2])], 8 * q + 1.5, .30, o), b * q - .5, 0, .5)
        V.dat(bau(hz(g) * 2, .55, seed=o), b * q, -.1, .15); V.dat(bau(hz(g) * 3, .30, seed=o), (b + 2.5) * q, .1, .15)
        for i, k in enumerate((0, 2, 4, 3, 5, 3, 4, 2)):
            if o < 2 and i % 2: continue
            V.dat(dan_da(hz(ns[k]), (.17 if i % 2 else .23) * r.uniform(.8, 1.1), seed=i), (b + i * .5) * q + r.normal() * .006, (k - 2.5) * .22, .45)
        if 4 <= o < 22:
            V.dat(trong(70, .42), b * q, 0, .22); V.dat(trong(96, .20, .5), (b + 2) * q, .15, .25); o % 2 and V.dat(trong(110, .14, .4), (b + 3.5) * q, -.2, .25)
            for i in range(8): V.dat(lac(.035 if i % 2 else .055, seed=i), (b + i * .5) * q, .45, .15)
    thoi = lambda f, d, i: sao(f, d * .94, .20, -.6 if i % 4 == 0 else 0, i)
    giai_dieu(V, CAU1, q, thoi, 16, pan=.12, vang=.6); giai_dieu(V, CAU2, q, thoi, 32, pan=.12, vang=.6); giai_dieu(V, CAU1, q, lambda f, d, i: dan_da(f * 2, .16, 2.2, i), 56, pan=-.25, vang=.6); giai_dieu(V, CAU2, q, thoi, 72, pan=.12, vang=.6); return on(V.tron(), .105)
def nhac_ban_do():
    """Rộng và vắng, như đứng nhìn biển rút. 66 nhịp mỗi phút, 20 ô."""
    q = 60 / 66; V = Vong(80 * q); r = RS(8); hop_ = (('E2', 'E3 B3 D4 G4'), ('G2', 'G3 B3 D4 A4'), ('A2', 'E3 A3 D4 G4'), ('D2', 'D3 A3 E4 G4'), ('E2', 'E3 B3 E4 A4'))
    for o in range(20):
        g, ns = hop_[(o // 2) % 5]; ns = ns.split(); b = o * 4
        if o % 2 == 0: V.dat(nen([hz(g) * 2] + [hz(n) for n in ns[:3]], 8 * q + 3, .46, o, 4), b * q - 1, 0, .8); V.dat(trong(58, .42, 1.6), b * q, 0, .6); V.dat(trong(58, .22, 1.4), (b + .75) * q, 0, .6)
        for i in range(3): V.dat(dan_da(hz(ns[r.randint(1, 4)]) * (2 if r.rand() > .5 else 1), .15 * r.uniform(.7, 1.1), 3, i), (b + r.randint(0, 8) * .5) * q, r.uniform(-.7, .7), .9)
    M = [(0, 'E5', 3), (3, 'G5', 1), (4, 'D5', 3), (7, 'B4', 1), (8, 'A4', 2), (10, 'B4', 2), (12, 'E4', 4)]; M2 = [(0, 'A5', 2), (2, 'G5', 1), (3, 'E5', 1), (4, 'G5', 3), (8, 'E5', 1.5), (9.5, 'D5', 1.5), (11, 'B4', 1), (12, 'E5', 4)]
    thoi = lambda f, d, i: sao(f, d * .92, .20, -.8 if i % 3 == 0 else .4 if i % 3 == 1 else 0, i)
    giai_dieu(V, M, q, thoi, 8, pan=-.2, vang=1.); giai_dieu(V, M2, q, thoi, 32, pan=.2, vang=1.); giai_dieu(V, M, q, thoi, 56, pan=-.1, vang=1.); return on(V.tron(3.8, 3000), .085)
def nhac_tran():
    """Trống dồn và tù và. 126 nhịp mỗi phút, 16 ô."""
    q = 60 / 126; V = Vong(64 * q); r = RS(2); go = (1, 0, .35, .5, .9, 0, .5, .35, 1, .35, 0, .55, .9, .3, .6, .7)
    for o in range(16):
        b = o * 4; g = ('E2', 'E2', 'G2', 'D2')[(o // 2) % 4]
        for i, v in enumerate(go):
            if v: V.dat(trong(62 if i % 4 == 0 else 92 if v > .5 else 128, .55 * v * r.uniform(.9, 1.05), .7 if i % 4 == 0 else .4, seed=i), (b + i * .25) * q, (i % 4 - 1.5) * .22, .2)
        for i in range(16): V.dat(lac(.05 if i % 4 else .10, .05, i), (b + i * .25) * q, .5, .1)
        for i in range(8): V.dat(bau(hz(g) * (2 if i % 2 == 0 else 3), .42, .5, i), (b + i * .5) * q, 0, .1)
        if o % 2 == 0: V.dat(nen([hz(g) * 2, hz(g) * 3], 8 * q + .6, .34, o, 7), b * q - .2, 0, .4)
        if o % 4 == 0: V.dat(tu_va(hz('E3'), 3 * q, .34, o), b * q, -.2, .5); V.dat(tu_va(hz('B3'), 3.6 * q, .28, o), (b + 4) * q, .2, .5)
    giai_dieu(V, [(0, 'E5', .5), (.5, 'G5', .5), (1, 'A5', 1), (2, 'G5', .5), (2.5, 'E5', .5), (3, 'D5', 1), (4, 'E5', .5), (4.5, 'D5', .5), (5, 'B4', 1), (6, 'D5', .5), (6.5, 'E5', 1.5)], q, lambda f, d, i: dan_da(f, .30, 1.4, i), 32, pan=.2, vang=.4); giai_dieu(V, [(0, 'B5', .5), (.5, 'A5', .5), (1, 'G5', 1), (2, 'A5', .5), (2.5, 'G5', .5), (3, 'E5', 1), (4, 'D5', .5), (4.5, 'E5', .5), (5, 'G5', 1), (6, 'E5', 2)], q, lambda f, d, i: dan_da(f, .30, 1.4, i), 48, pan=-.2, vang=.4); return on(V.tron(1.5, 4200), .12)
# môi trường
def on_nen(d, lo, hi, seed): return np.stack([loc(RS(seed + c).normal(size=int(d * SR)), lo, hi, 1) for c in (0, 1)])  # tiếng rì đều, lọc FFT nên tự khép vòng
def song(d, chu_ky, seed, day=.25): t = np.arange(int(d * SR)) / SR; n = round(d / chu_ky); return day + (1 - day) * np.clip(np.sin(2 * np.pi * n * t / d + seed) * .6 + .4 * np.sin(2 * np.pi * (n + 1) * t / d + seed * 2) , 0, 1) ** 1.4
def de_men(n, d, f, nhip, chu, seed, v):  # dế gáy từng tràng
    t = np.arange(n) / SR; return np.sin(2 * np.pi * f * t) * np.clip(np.sin(2 * np.pi * nhip * t), 0, 1) ** 2 * (song(d, chu, seed, 0) > .22) * song(d, chu, seed, 0) * v
def lua_no(V, d, r, so, v=1.):  # củi cháy: tiếng phừng trầm và tiếng nổ lách tách
    for i in range(so): t = t_(.05); V.dat(loc(r.normal(size=len(t)), r.uniform(900, 2400), 9000) * np.exp(-t / r.uniform(.002, .008)) * r.uniform(.05, .4) ** 1.5 * v, r.uniform(0, d), r.uniform(-.5, .5), .08)
    a = on_nen(d, 70, 420, 21); return a / a.std() * (.7 + .3 * song(d, 1.7, 2, 0)) * .035 * v
def cu(seed): return np.concatenate([sao(hz('D4') * (1 + .004 * seed), .16, .5, -1, seed), np.zeros(int(.12 * SR)), sao(hz('C4') * (1 + .004 * seed), .5, .5, -1, seed + 1)])
def mt_rung():
    """Đêm trong trại: dế, cú, gió nhẹ qua tán lá và bếp lửa."""
    d = 40; V = Vong(d); r = RS(3); a = on_nen(d, 160, 900, 4); a = a / a.std() * .05 * song(d, 9, 1, .45); lua = lua_no(V, d, r, 420)
    for at, pan in ((6, -.7), (21, .8), (31.5, -.3)): V.dat(cu(int(at)) * .10, at, pan, .9)
    return on(V.tron(1.8) + a + lua + de_men(V.n, d, 4300, 17, 5, 3, .016) + de_men(V.n, d, 3650, 23, 7, 1, .010), .05)
def mt_bien():
    d = 36; a = on_nen(d, 120, 900, 7); b = on_nen(d, 900, 5200, 9); a /= a.std(); b /= b.std(); n = a.shape[1]; return on(a * song(d, 9, 0, .22) * .10 + b * song(d, 9, -.5, .06) ** 1.3 * .055 + de_men(n, d, 4300, 17, 6, 3, .007), .06)
def mt_mua():
    d = 20; r = RS(6); V = Vong(d); a = on_nen(d, 700, 7000, 11); a = a / a.std() * .055; b = on_nen(d, 100, 500, 12); b = b / b.std() * .03
    for i in range(420): f = r.uniform(900, 3600); t = t_(.03); V.dat(np.sin(2 * np.pi * f * (1 + t * 9) * t) * np.exp(-t / .006) * r.uniform(.02, .09), r.uniform(0, d), r.uniform(-1, 1), .2)
    return on(V.tron(.8) + a + b, .07)
# âm hành động: (hàm, độ to đỉnh)
def ghep(d, *ds, vang=.25, dai=1.1):
    V = Vong(d + 1.2); [V.dat(x, at, pan, vang) for x, at, pan in ds]; return V.tron(dai)
def gio_(d, lo, hi, seed, dinh=.4): t = t_(d); return loc(RS(seed).normal(size=len(t)), lo, hi) * np.interp(t / d, (0, dinh, 1), (0, 1, 0)) ** 1.6
HD = {
    'chem': lambda: ghep(.6, (gio_(.13, 1400, 9000, 3, .35) * 1.2, 0, -.1), (trong(68, 1.3, .4, 2.4, 1), .085, 0), (gio_(.10, 500, 4200, 5, .04) * 1.6, .085, .05), (dan_da(hz('E3'), .5, .35, 2), .09, .1), vang=.18),
    'va_cham': lambda: ghep(1., (trong(48, 1.6, 1., 2.2, 2), 0, 0), (gio_(.30, 180, 2600, 6, .03) * 1.7, 0, 0), *[(dan_da(hz(n), .32, .4, i), .03 + .045 * i, (i - 1.5) * .3) for i, n in enumerate(('G3', 'C#4', 'F3', 'A#3'))], vang=.3),
    'mo': lambda: ghep(.35, (gio_(.16, 700, 5000, 1) * .8, 0, 0), (dan_da(hz('D5'), .5, .5), .03, 0), (dan_da(hz('G5'), .5, .6), .08, 0), vang=.12),
    'dong': lambda: ghep(.3, (gio_(.14, 500, 3500, 2, .25) * .8, 0, 0), (dan_da(hz('G5'), .4, .4), 0, 0), (dan_da(hz('D5'), .45, .5), .06, 0), vang=.10),
    'bao': lambda: ghep(.8, (dan_da(hz('B5'), .6, 1), 0, -.1), (dan_da(hz('E6'), .5, 1.2), .11, .1)),
    'loi': lambda: ghep(.5, (trong(120, .8, .3), 0, 0), (dan_da(hz('E4'), .5, .4), .01, 0), (trong(95, .8, .35), .13, 0), (dan_da(hz('C4'), .5, .5), .14, 0), vang=.08),
    'dat_nha': lambda: ghep(.7, (trong(62, 1.3, .6), 0, 0), (gio_(.35, 300, 3200, 5, .08) * 1.1, 0, 0), (trong(150, .35, .2), .09, .2), (trong(180, .25, .2), .15, -.2)),
    'len_duong': lambda: ghep(1.4, *[(trong(f, v, .5), at, 0) for f, v, at in ((80, 1, 0), (80, .6, .16), (110, .8, .32), (80, 1, .56), (110, .9, .72))], (tu_va(hz('E3'), .7, .45), .5, 0)),
    'tham_do': lambda: ghep(1., (sao(hz('A5'), .14, .5, -2), 0, -.1), (sao(hz('E6'), .3, .5, -2), .17, .1), vang=.5),
    'coi': lambda: ghep(2.8, (tu_va(hz('E3'), 1., .9), 0, -.1), (tu_va(hz('B3'), 1.5, 1.), .95, .1), (trong(55, 1, 1.2), .95, 0), vang=.5, dai=2),
    'thang': lambda: ghep(2.4, *[(dan_da(hz(n), .6, 1.8), at, p) for n, at, p in (('G4', 0, -.3), ('B4', .12, -.1), ('D5', .24, .1), ('G5', .40, .3), ('B5', .62, 0))], (tu_va(hz('G3'), 1.3, .5), .4, 0), (trong(66, 1, 1), .4, 0), (trong(66, .7, 1), .62, 0), vang=.4, dai=1.8),
    'thua': lambda: ghep(2.2, *[(dan_da(hz(n), .55, 1.8), at, 0) for n, at in (('E5', 0), ('D5', .25), ('B4', .5), ('G4', .85))], (trong(50, 1, 1.4), .85, 0), (sao(hz('E4'), .9, .28, 0), .85, 0), vang=.45, dai=1.8),
    'tin_nhan': lambda: ghep(.5, (dan_da(hz('E6'), .45, .5), 0, 0), (dan_da(hz('A5'), .35, .6), .07, 0), vang=.2),
    'ngoc': lambda: ghep(1.2, *[(dan_da(hz(n) * 2, .35, 1.2), i * .055, (i - 2) * .25) for i, n in enumerate(('E5', 'G5', 'B5', 'D6', 'E6'))], vang=.5, dai=1.6),
    'chat_cay': lambda: ghep(.9, *[x for at in (0, .30, .60) for x in ((trong(210, .7, .16), at, .1), (gio_(.05, 1200, 6000, int(at * 9), .05) * 1.3, at, .1))], vang=.15),
}
LAP = {'nhac_trai': nhac_trai, 'nhac_ban_do': nhac_ban_do, 'nhac_tran': nhac_tran, 'mt_rung': mt_rung, 'mt_bien': mt_bien, 'mt_mua': mt_mua}
def ghi(x, f, kbps): p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', f], stdin=subprocess.PIPE); p.communicate(x.T.astype('<f4').tobytes()); assert p.returncode == 0
if __name__ == '__main__':
    ra, chon = sys.argv[1], sys.argv[2:]
    for k, f in LAP.items():
        if chon and k not in chon: continue
        x = f(); n = int(GIU * SR); dinh = np.abs(x).max(); x = x * min(1, .89 / dinh); ghi(np.concatenate([x[:, -n:], x, x[:, :n]], 1), f'{ra}/{k}.mp3', 112 if k[:4] == 'nhac' else 80); noi = np.abs(x[:, 0] - x[:, -1]).max(); print(f'{k}: {x.shape[1] / SR:.4f}s, đỉnh {np.abs(x).max():.2f}, rms {np.sqrt((x ** 2).mean()):.3f}, chỗ nối lệch {noi:.4f}, lệch nền {x.mean():.5f}')
    for k, f in HD.items():
        if chon and k not in chon: continue
        x = f(); e = np.abs(x).max(0); het = np.nonzero(e > e.max() * .004)[0][-1]; x = x[:, :het]; m = min(2000, het); x[:, -m:] *= np.linspace(1, 0, m); x = x / np.abs(x).max() * .8; ghi(x, f'{ra}/{k}.mp3', 96); print(f'{k}: {x.shape[1] / SR:.2f}s')
