"""Nhạc nền, tiếng môi trường và âm hành động của Kỷ Nguyên Bá Chủ, tổng hợp hoàn toàn bằng công thức nên không vướng bản quyền ai.
python lam_nhac.py <thư mục assets/am_thanh> tên…
Nhạc lấy tiếng đàn đá, sáo xương, trống da, bầu dây trầm và tù và. Tiếng hô và tiếng gầm dựng từ dây thanh và khoang miệng giả lập. Mỗi bản khép vòng tròn: âm cuối tràn về đầu, nên lặp không nghe thấy mối nối.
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
# giọng người và tiếng thú: nguồn rung ở cổ họng đi qua khoang miệng, không dùng mẫu thu nào
MIENG = {'a': ((820, 1), (1250, .75), (2650, .35), (3500, .22)), 'o': ((480, 1), (850, .7), (2500, .18), (3400, .12)), 'e': ((560, 1), (1750, .6), (2600, .35), (3600, .2)), 'u': ((340, 1), (700, .4), (2300, .08), (3300, .05))}
def qua_mieng(x, am, co=1.):  # co: cỡ khoang miệng, dưới 1 là con vật to
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); H = .015
    for c, a in MIENG[am]: c = c * co; H = H + a / (1 + ((f - c) / (70 + c * .07)) ** 2)
    return np.fft.irfft(F * H, len(x))
def giong(d, cao, am, co=1., ram=.2, hoi=.15, seed=0):
    """Một tiếng kêu dài d giây. cao: các mốc cao độ (Hz) chia đều theo thời gian. am: chuỗi nguyên âm chuyển dần. ram: độ rè, hoi: phần hơi thở."""
    t = t_(d); r = RS(seed); n = len(t); muot = lambda hz_: np.interp(t, np.arange(0, d + 1 / hz_, 1 / hz_), r.normal(size=len(np.arange(0, d + 1 / hz_, 1 / hz_))))
    f = np.interp(t / d, np.linspace(0, 1, len(cao)), cao) * (1 + .018 * muot(9) + (.012 + .05 * ram) * muot(70)); p = np.cumsum(f) / SR; pha = p % 1
    nguon = np.where(pha < .6, (pha / .6) ** 2 * (1 - pha / .6) * 6.75, 0); nguon = np.diff(nguon, prepend=0) * SR / f / 6  # luồng hơi qua dây thanh
    nguon = nguon * (1 - ram * .8 * (.5 + .5 * np.sin(np.pi * p + .8 * muot(25)))) * (1 + ram * .7 * muot(45)); nguon = np.tanh(nguon * (1 + 2 * ram)) + r.normal(size=n) * hoi * (.4 + .6 * pha)
    if len(am) == 1: ra = qua_mieng(nguon, am, co)
    else: vi = np.linspace(0, 1, len(am)); ra = sum(qua_mieng(nguon, a, co) * np.interp(t / d, vi, np.eye(len(am))[i]) for i, a in enumerate(am))
    return ra / np.abs(ra).max() * np.clip(t / .05, 0, 1) * np.clip((d - t) / (d * .35), 0, 1) ** .8
def dam_dong(so, d, cao, am, seed, tre=.12, ram=.35, co=(.92, 1.12), at=0., v=1.):  # nhiều người cùng hô, người trước người sau
    r = RS(seed); return [(giong(d * r.uniform(.85, 1.1), np.array(cao) * r.uniform(.75, 1.35), am, r.uniform(*co), ram * r.uniform(.6, 1.3), .2, seed * 100 + i) * v * r.uniform(.5, 1) / so ** .5, at + r.uniform(0, tre), r.uniform(-.9, .9)) for i in range(so)]
def bot(so, d, seed, thap=140, cao=520, v=.3):  # bong bóng bùn nổi lên rồi vỡ
    r = RS(seed); ra = []
    for _ in range(so): k = r.uniform(.04, .12); t = t_(k); f = r.uniform(thap, cao); ra.append((np.sin(2 * np.pi * f * (t + 4 * t * t)) * np.sin(np.pi * t / k) ** 1.5 * v * r.uniform(.4, 1), r.uniform(0, d), r.uniform(-.6, .6)))
    return ra
def lach_cach(so, d, seed, f0, v=.4):  # càng gõ, mai cọ
    r = RS(seed); ra = []
    for _ in range(so): f = f0 * r.uniform(.8, 1.3); at = r.uniform(0, d); pan = r.uniform(-.6, .6); ra += [(dan_da(f, v * r.uniform(.5, 1), .16, r.randint(99)), at, pan), (gio_(.03, 1500, 7000, r.randint(99), .05) * v * 2, at, pan)]
    return ra
def da_nghien(d, seed, v=1.):  # đá cọ vào đá, giật từng nấc
    r = RS(seed); t = t_(d); nac = np.repeat(r.uniform(.1, 1, int(d * 22) + 1), SR // 22 + 1)[:len(t)]; nac = loc(nac, hi=40); return (loc(r.normal(size=len(t)), 60, 420) + .25 * loc(r.normal(size=len(t)), 900, 2600)) * nac * np.sin(np.pi * t / d) ** .5 * v * 2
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
    'luyen_quan': lambda: ghep(.9, *[(trong(f, v, .4), at, 0) for f, v, at in ((105, .9, 0), (105, .6, .15), (80, 1, .30))], *[(dan_da(hz(n), .3, .3, i), at, p) for i, (n, at, p) in enumerate((('E4', .30, -.2), ('B4', .36, .2)))], vang=.18),
    'quan_xong': lambda: ghep(1.5, (tu_va(hz('G3'), .28, .45), 0, -.1), (tu_va(hz('D4'), .6, .5), .27, .1), (trong(80, .8, .6), .27, 0), (dan_da(hz('G5'), .25, .9), .30, .2), vang=.35, dai=1.4),
    'chuyen_canh': lambda: ghep(.7, (gio_(.42, 250, 2200, 14, .45), 0, -.2), (dan_da(hz('D4'), .18, .5), .20, .1), vang=.2),
    'cham_dat': lambda: ghep(.25, (trong(170, .7, .12, .8), 0, 0), (dan_da(hz('A4'), .30, .22), .004, 0), vang=.06),
    'ho_xung_tran': lambda: ghep(2.2, (giong(.34, (190, 240, 210), 'o', 1, .3, .15, 1) * .7, 0, 0), *dam_dong(22, 1.35, (170, 235, 225, 170), 'aea', 7, .16, .4, at=.34, v=1.5), (trong(58, .5, .9), .36, 0), vang=.22, dai=1.3),
    'ho_thang': lambda: ghep(2.4, *dam_dong(16, .26, (190, 220, 180), 'o', 3, .05, .25, at=0, v=1.1), *dam_dong(16, .26, (190, 225, 180), 'o', 4, .05, .25, at=.42, v=1.1), *dam_dong(20, 1.1, (200, 270, 250, 200), 'ea', 5, .10, .25, at=.84, v=1.4), *[(trong(66, .5, .5), at, 0) for at in (0, .42, .84)], vang=.25, dai=1.3),
    'gam_oc_bun': lambda: ghep(1.6, (giong(1.2, (62, 88, 70, 48), 'uou', .72, .55, .3, 2), 0, 0), (giong(1.1, (95, 120, 80), 'uo', .8, .7, .4, 3) * .4, .08, .2), *bot(26, 1.3, 4, v=.32), vang=.15),
    'gam_quan_reu': lambda: ghep(2., *dam_dong(7, 1.5, (88, 104, 96, 70), 'uoa', 11, .35, .6, (.82, 1.), v=1.3), (gio_(1.6, 250, 1600, 12) * .35, 0, 0), *lach_cach(5, 1.2, 13, 150, .18), vang=.35, dai=1.8),
    'gam_cua_dat': lambda: ghep(1.4, (giong(.9, (120, 165, 95), 'ea', .85, .95, .5, 6) * .9, .16, 0), (gio_(.9, 2500, 8000, 7, .3) * .5, .1, 0), *lach_cach(9, 1., 8, 520, .5), vang=.15),
    'gam_thu_gio': lambda: ghep(1.8, (giong(1.35, (150, 240, 190, 105), 'oao', .78, .75, .35, 9), 0, -.1), (giong(1.25, (76, 120, 95, 54), 'oao', .7, .8, .3, 10) * .6, .02, .1), (gio_(1.4, 400, 3200, 11, .35) * .45, 0, .3), vang=.28, dai=1.5),
    'gam_cuop': lambda: ghep(1.6, *dam_dong(9, .3, (150, 190, 150), 'e', 21, .12, .6, (.88, 1.05), v=1.1), *dam_dong(9, .85, (140, 200, 180, 120), 'ea', 22, .2, .75, (.85, 1.05), at=.4, v=1.3), *lach_cach(4, .9, 23, 240, .3), vang=.18),
    'gam_tuong_canh_nut': lambda: ghep(3.4, (da_nghien(2.8, 31), 0, 0), (giong(2.3, (46, 58, 52, 36), 'uoau', .55, .7, .25, 32) * 1.2, .35, 0), (giong(2.2, (70, 87, 78, 54), 'uoau', .6, .5, .2, 33) * .45, .4, .1), *[(trong(44, 1., 1.1, 2.4, i), at, p) for i, (at, p) in enumerate(((.02, -.3), (2.1, .3)))], *lach_cach(8, 2.6, 34, 130, .3), vang=.45, dai=2.4),
    'gam_co_muoi': lambda: ghep(2.8, *[(giong(k, np.array((520, 760, 430)) * q, 'ea', 1.25, .85, .3, 40 + i) * v, at, p) for i, (k, q, v, at, p) in enumerate((r.uniform(.16, .5), r.uniform(.6, 1.25), r.uniform(.2, .55), r.uniform(.15, 2.1), r.uniform(-1, 1)) for r in map(RS, range(400, 426)))], (giong(.8, (330, 520, 260), 'ea', .95, .9, .35, 70) * 1.1, 0, 0), *[(gio_(.16, 150, 1400, i, .3) * .7, .1 + i * .17, (-1) ** i * .5) for i in range(14)], vang=.4, dai=2),
    'gam_cua_ganh_cho': lambda: ghep(3.2, (giong(2.2, (58, 84, 74, 44), 'oeao', .58, .9, .4, 51) * 1.2, .3, 0), (giong(2., (116, 160, 140, 84), 'ea', .7, .9, .4, 52) * .35, .35, -.2), *[(trong(90, 1.1, .3, 1.2, i), at, p) for i, (at, p) in enumerate(((0, -.6), (.14, .6), (2.35, -.6), (2.5, .6)))], *[(dan_da(300 + 40 * i, .9, .25, i), at, p) for i, (at, p) in enumerate(((0, -.6), (.14, .6), (2.35, -.6), (2.5, .6)))], *lach_cach(16, 2.4, 53, 640, .22), *[(dan_da(hz(n) * 2, .09, 1., i), .5 + i * .23, (i % 3 - 1) * .7) for i, n in enumerate(('E5', 'B5', 'G5', 'D6', 'A5', 'E6', 'B5'))], vang=.35, dai=1.8),
    'gam_song_tuong_bun': lambda: ghep(3.4, (giong(1.6, (64, 92, 80, 52), 'uoa', .62, .75, .3, 61), 0, -.75), (giong(1.7, (82, 118, 100, 60), 'oao', .66, .75, .3, 62), 1.05, .75), (giong(1.2, (48, 60, 40), 'uo', .55, .8, .3, 63) * .7, 1.7, 0), *bot(34, 2.8, 64, 80, 320, .34), (da_nghien(2.8, 65, .35), 0, 0), vang=.35, dai=2),
    'gam_nguoi_giu_day': lambda: ghep(4.6, (giong(3.4, (44, 66, 58, 74, 38), 'uouau', .5, .5, .2, 71) * 1.3, .3, 0), (giong(3., (132, 176, 148, 198, 104), 'uou', .62, .25, .2, 72) * .4, .5, -.3), (giong(2.8, (198, 233, 220, 294, 147), 'u', .7, .1, .15, 73) * .18, .7, .4), (gio_(4., 90, 1100, 74, .55) * 1.1, 0, 0), (gio_(3., 1200, 5000, 75, .6) * .25, .6, .2), (trong(34, 1.2, 2.2, 1.2, 76), .3, 0), *bot(20, 3.6, 77, 60, 220, .3), vang=.6, dai=3.6),
}
LAP = {'nhac_trai': nhac_trai, 'nhac_ban_do': nhac_ban_do, 'nhac_tran': nhac_tran, 'mt_rung': mt_rung, 'mt_bien': mt_bien, 'mt_mua': mt_mua}
def ghi(x, f, kbps): p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', f], stdin=subprocess.PIPE); p.communicate(x.T.astype('<f4').tobytes()); assert p.returncode == 0
if __name__ == '__main__':
    ra, chon = sys.argv[1], sys.argv[2:]
    if not chon: sys.exit('Ghi rõ tên cần làm, ví dụ mt_rung thang. Phần lớn tiếng và nhạc giờ do Kling và Suno làm, chạy hết sẽ đè mất.')
    for k, f in LAP.items():
        if chon and k not in chon: continue
        x = f(); n = int(GIU * SR); dinh = np.abs(x).max(); x = x * min(1, .89 / dinh); ghi(np.concatenate([x[:, -n:], x, x[:, :n]], 1), f'{ra}/{k}.mp3', 112 if k[:4] == 'nhac' else 80); noi = np.abs(x[:, 0] - x[:, -1]).max(); print(f'{k}: {x.shape[1] / SR:.4f}s, đỉnh {np.abs(x).max():.2f}, rms {np.sqrt((x ** 2).mean()):.3f}, chỗ nối lệch {noi:.4f}, lệch nền {x.mean():.5f}')
    for k, f in HD.items():
        if chon and k not in chon: continue
        x = f(); e = np.abs(x).max(0); het = np.nonzero(e > e.max() * .004)[0][-1]; x = x[:, :het]; m = min(2000, het); x[:, -m:] *= np.linspace(1, 0, m); x = x / np.abs(x).max() * .8; ghi(x, f'{ra}/{k}.mp3', 96); print(f'{k}: {x.shape[1] / SR:.2f}s')
