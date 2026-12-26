"""Hiệu ứng phát một lần, 12 khung mỗi cái: chém, nổ, lên cấp, hồi phục, triều dâng, lệnh tướng, sóng chấn, mừng, sét, che chắn.
Mọi ngọn lửa, tia nước, luồng sáng đều uốn ra từ 20 khung lửa thật của lua_that.py.
python don.py <thư mục ra> <thư mục hình của lua_that.py> [tên...]"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

KHUNG = 12
VANG = ((0, (.30, .03, 0)), (.35, (1, .30, .03)), (.7, (1, .72, .25)), (1, (1, .97, .82)))
XANH_LA = ((0, (0, .16, .08)), (.35, (.12, .72, .32)), (.7, (.62, 1, .55)), (1, (.97, 1, .88)))
NUOC = ((0, (0, .10, .22)), (.35, (.06, .52, .74)), (.7, (.55, .92, 1)), (1, (1, 1, 1)))

SET = ((0, (.02, .05, .30)), (.35, (.18, .42, 1)), (.7, (.66, .86, 1)), (1, (1, 1, 1)))
HO = ((0, (.22, .10, .02)), (.35, (.85, .48, .10)), (.7, (1, .82, .42)), (1, (1, .98, .88)))


def luoi(n):
    y, x = np.mgrid[:n, :n]
    return (x + .5) / n * 2 - 1, (y + .5) / n * 2 - 1


def to(v, bang):
    """Tô độ sáng 0..1 theo bảng màu."""
    v = v.clip(0, 1)
    mau = np.stack([np.interp(v, [m for m, _ in bang], [c[i] for _, c in bang]) for i in range(3)], -1)
    return mau * np.clip(v * 2.2, 0, 1)[..., None]


class Lua:
    """Độ sáng của từng khung lửa. lay(i, ngang, cao): ngang -1..1, cao 0 ở gốc tới 1 ở ngọn."""
    def __init__(self, thu_muc):
        self.hinh = []
        for i in range(20):
            v = np.asarray(Image.open(f"{thu_muc}/lua_{i:02d}.png").convert("RGBA")).astype(float) / 255
            self.hinh.append((v[..., 0] * .35 + v[..., 1] * .75) * v[..., 3])
        self.khoi = [np.asarray(Image.open(f"{thu_muc}/khoi_{i}.png" if os.path.exists(f"{thu_muc}/khoi_{i}.png") else f"{thu_muc}/khoi_{i:02d}.png").convert("RGBA")).astype(float) / 255 for i in range(4)]

    def lay(self, i, ngang, cao):
        v = self.hinh[i % 20]
        h, w = v.shape
        return map_coordinates(v, [(1 - cao) * h * .94, (ngang * .5 + .5) * w], order=1, cval=0)


def quang(x, y, r):
    return np.exp(-(x * x + y * y) / (r * r))


def tan_lua(x, y, seed, t, xa, so, dep=1., bay=0.):
    """Tàn lửa văng ra rồi rơi. xa: đi được bao xa lúc cuối."""
    rd = np.random.RandomState(seed)
    v = np.zeros_like(x)
    for _ in range(so):
        a, d, co = rd.uniform(0, 2 * np.pi), rd.uniform(.35, 1), rd.uniform(.012, .026)
        di = xa * d * (1 - (1 - t) ** 2.2)
        px, py = np.cos(a) * di, np.sin(a) * di * dep + bay * d * t
        v += 1.3 * quang(x - px, y - py, co * (1.3 - t)) * (1 - t) ** .6
    return v


def chem(L, n, i):
    """Vệt chém: một dải lửa quét theo vòng cung, mép ngoài trắng nóng."""
    x, y = luoi(n)
    t = i / (KHUNG - 1)
    r, a = np.hypot(x, y), np.arctan2(y, x)
    dau = -2.3 + 4.0 * (1 - (1 - min(1, t * 1.7)) ** 2.4)
    dai = 2.7 * min(1, .35 + t * 3) * (1 - max(0, t - .45) * 1.1)
    sau = (dau - a) % (2 * np.pi) / max(dai, .1)
    tat = np.clip((1 - t) * 2.2, 0, 1)
    nhon = np.sin(np.pi * np.clip(sau, 0, 1) ** .55)  # nhọn ở cả hai đầu
    day = .30 * nhon
    lua = L.lay(i * 2, ((r - .72) / day.clip(.004)).clip(-1, 1), (sau * .8 + .12).clip(0, 1)) * (sau < 1) * (np.abs(r - .72) < day)
    mong = .05 * nhon.clip(0)
    loi = np.exp(-((r - .80 + .05 * sau) / mong.clip(.004)) ** 2) * (sau < 1) * (1 - sau).clip(0) ** .6
    v = lua * .75 + loi * .9
    v = v + gaussian_filter(v, n * .03) * .7
    px, py = np.cos(dau) * .76, np.sin(dau) * .76
    v += quang(x - px, y - py, .13) * np.clip(1 - t * 1.6, 0, 1) * .9
    return to(v * tat, VANG)


def no(L, n, i):
    """Cú trúng đòn: chớp trắng, lưỡi lửa toả bốn phía, vòng sóng nóng, tàn lửa."""
    x, y = luoi(n)
    t = i / (KHUNG - 1)
    r, a = np.hypot(x, y), np.arctan2(y, x)
    rd = np.random.RandomState(4)
    lon = 1 - (1 - t) ** 3
    v = np.zeros_like(x)
    for k in range(11):
        goc = k / 11 * 2 * np.pi + rd.uniform(-.2, .2)
        cao = (.30 + .62 * lon) * rd.uniform(.65, 1)
        lech = (a - goc + np.pi) % (2 * np.pi) - np.pi
        v = np.maximum(v, L.lay(i + k * 3, (lech / .42).clip(-1, 1), (r / cao).clip(0, 1)) * (np.abs(lech) < .42) * (r < cao))
    rong = np.clip((r - .75 * lon * max(0, t - .25)) * 5, 0, 1) if t > .25 else 1  # ruột rỗng dần, lửa tan ra ngoài
    v = v * rong * np.clip((1 - t) * 1.5, 0, 1) * .9
    v += quang(x, y, .16 + .30 * t) * np.clip(1 - t * 2.4, 0, 1) * 1.6
    v += np.exp(-((r - .15 - .78 * lon) / (.05 * (1 - t) + .008)) ** 2) * (1 - t) ** 1.6 * .55
    v += tan_lua(x, y, 9, t, .92, 26, bay=.18)
    return to(v + gaussian_filter(v, n * .035) * .55, VANG)


def vong_lua(L, x, y, i, tam, rx, ry, cao, so, tat):
    """Một vòng lửa nằm dưới đất, ngọn hướng lên."""
    v = np.zeros_like(x)
    for k in range(so):
        g = k / so * 2 * np.pi + .2
        px, py = np.cos(g) * rx, tam + np.sin(g) * ry
        w = cao * .34
        c = (py - y) / cao
        v = np.maximum(v, L.lay(i + k * 7, ((x - px) / w).clip(-1, 1), c.clip(0, 1)) * (np.abs(x - px) < w) * (c > 0) * (c < 1))
    return v * tat


def nang_cap(L, n, i):
    """Lên cấp: vòng lửa bung dưới chân, cột sáng vụt lên, tàn vàng bay theo."""
    x, y = luoi(n)
    t = i / (KHUNG - 1)
    len_ = 1 - (1 - min(1, t * 1.8)) ** 3
    tat = np.clip((1 - t) * 2, 0, 1)
    v = vong_lua(L, x, y, i, .56, .25 + .45 * len_, .10 + .16 * len_, .20 + .40 * np.sin(np.pi * min(1, t * 1.15 + .1)), 14, tat)
    chan = np.clip((.62 - y) / .3, 0, 1)
    dinh = np.clip((y - .56 + 1.5 * len_) / .55, 0, 1)
    soc = .72 + .28 * np.sin(x * 38 + np.sin(x * 9) * 3 + t * 4)
    v += np.exp(-(np.abs(x) / (.34 * (1 - t * .55))) ** 3) * chan * dinh * soc * tat * .62
    ell = np.hypot(x / (.28 + .55 * len_), (y - .56) / (.11 + .21 * len_))
    v += np.exp(-((ell - 1) / .09) ** 2) * tat * .85
    rd = np.random.RandomState(3)
    for _ in range(30):
        px, tre, co = rd.uniform(-.5, .5), rd.uniform(0, .45), rd.uniform(.012, .026)
        s = np.clip((t - tre) / (1 - tre), 0, 1)
        v += (s > 0) * 1.3 * quang(x - px * (1 - s * .3), y - .5 + 1.35 * s * rd.uniform(.6, 1), co) * (1 - s)
    return to(v * .74 + gaussian_filter(v, n * .03) * .4, VANG)


def hoi_phuc(L, n, i):
    """Hồi phục: hai dải sáng xanh lá xoắn quanh rồi bốc lên, đom đóm bay theo."""
    x, y = luoi(n)
    t = i / (KHUNG - 1)
    tat = np.clip(t * 5 + .3, 0, 1) * np.clip((1 - t) * 2.2, 0, 1)
    v = np.zeros_like(x)
    for dai in (0, np.pi):
        for s in np.linspace(0, 1, 90):
            g = dai + s * 5.2 + t * 6.5
            rong = .52 * (1 - .45 * s)
            px, py = np.cos(g) * rong, .58 - s * 1.25 * min(1, .25 + t * 1.5) + np.sin(g) * rong * .30
            sang = np.sin(np.pi * s) * (.62 + .38 * np.sin(g))
            v = np.maximum(v, sang * 1.1 * quang(x - px, y - py, .035 + .035 * sang))
    v += .5 * vong_lua(L, x, y, i, .60, .40, .15, .42, 9, 1) + .30 * quang(x, (y - .58) * 2.4, .62)
    rd = np.random.RandomState(8)
    for _ in range(26):
        g, tre, co = rd.uniform(0, 6.28), rd.uniform(0, .5), rd.uniform(.014, .03)
        s = np.clip((t - tre) / (1 - tre), 0, 1)
        v += (s > 0) * 1.4 * quang(x - np.cos(g + s * 2) * .55, y - .55 + 1.3 * s, co) * np.sin(np.pi * s)
    v *= tat
    return to(v + gaussian_filter(v, n * .035) * .6, XANH_LA)


def trieu(L, n, i):
    """Triều dâng: vòng sóng loang ra, bọt trắng ở mép, nước bắn lên."""
    x, y = luoi(n)
    t = i / (KHUNG - 1)
    e, a = np.hypot(x, y / .62), np.arctan2(y / .62, x)
    R = .12 + .74 * (1 - (1 - t) ** 1.8)
    tat = np.clip((1 - t) * 1.9, 0, 1)
    meo = .018 * np.sin(a * 7 + t * 3) + .012 * np.sin(a * 13 - t * 5)
    v = np.zeros_like(x)
    so, cao = 26, .20 * np.sin(np.pi * min(1, t + .22)) + .04
    for k in range(so):  # tia nước bắn ra ngoài mép sóng
        lech = (a - k / so * 2 * np.pi + np.pi) % (2 * np.pi) - np.pi
        c = (e + meo - R) / (cao * (.7 + .3 * np.sin(k * 2.4)))
        v = np.maximum(v, L.lay(i + k * 3, (lech / .17).clip(-1, 1), c.clip(0, 1)) * (np.abs(lech) < .17) * (c > 0) * (c < 1))
    trong = R - e - meo
    v = v * .9 + np.exp(-(trong / .022) ** 2) * 1.05
    v += (trong > 0) * np.exp(-trong / (.13 + .1 * t)) * .42
    for k in (1, 2, 3):
        v += np.exp(-((trong - k * .11) / .014) ** 2) * (.34 / k) * (R > k * .11)
    v += tan_lua(x, y, 5, t, .9, 40, dep=.62)
    v *= tat
    return to(v + gaussian_filter(v, n * .02) * .4, NUOC)


def lenh(L, n, i):
    """Lệnh tướng: chớp sáng ở giữa, các tia quạt toả ra, ba vòng tiếng hô lan đi, lửa cuộn theo mép."""
    x, y = luoi(n)
    t = i / (KHUNG - 1)
    r, a = np.hypot(x, y), np.arctan2(y, x)
    lon = 1 - (1 - t) ** 2.6
    tat = np.clip((1 - t) * 2, 0, 1)
    v = quang(x, y, .20 + .26 * lon) * np.clip(1.5 - t * 2.2, 0, 1)
    tia = (.5 + .5 * np.cos(a * 11 + .6 * t)) ** 7 * (.65 + .35 * np.cos(a * 4 + 1.3))
    v += tia * np.clip((.98 * lon - r) * 5, 0, 1) * np.clip((r - .75 * max(0, t - .3)) * 4, 0, 1) * (1 - r).clip(0) ** .7 * tat * .9
    for k in range(3):
        s = np.clip((t - k * .16) / (1 - k * .16), 0, 1)
        if s > 0:
            v += np.exp(-((r - .12 - .80 * (1 - (1 - s) ** 2)) / (.030 * (1.2 - s))) ** 2) * (1 - s) ** 1.3 * (.95 - k * .2)
    for k in range(26):  # lưỡi lửa mọc ra từ vòng, chân mờ dần nên liền vào ánh sáng
        goc = k / 26 * 2 * np.pi + .1
        lech = (a - goc + np.pi) % (2 * np.pi) - np.pi
        c = (r - .34 * lon) / (.44 + .08 * np.sin(k * 2.7))
        v = np.maximum(v, L.lay(i + k * 5, (lech / .22).clip(-1, 1), c.clip(0, 1)) * (np.abs(lech) < .22) * (c > 0) * (c < 1) * np.clip(c * 2.4, 0, 1) ** 1.5 * tat ** 1.4 * .8)
    v += tan_lua(x, y, 21, t, .95, 34)
    return to(v + gaussian_filter(v, n * .03) * .45, HO)


def mung(L, n, i):
    """Mừng công: ba chùm tàn lửa bắn từ dưới đất lên cao rồi xoè ra và rơi lả tả."""
    x, y = luoi(n)
    t = i / (KHUNG - 1)
    v = np.zeros_like(x)
    rd = np.random.RandomState(31)
    for k, (cx, dinh, tre) in enumerate(((0, -.52, 0), (-.46, -.22, .12), (.46, -.26, .18))):
        s = np.clip((t - tre) / (1 - tre), 0, 1)
        if s <= 0:
            continue
        len_ = min(1, s / .28)
        if s < .34:  # đuôi lửa bay lên
            py = .82 + (dinh - .82) * (1 - (1 - len_) ** 1.8)
            c = (.86 - y) / max(.86 - py, .02)
            v += np.exp(-((x - cx) / (.012 + .035 * (1 - c.clip(0, 1)))) ** 2) * (c > 0) * (c < 1) * c.clip(0, 1) ** 1.5 * 1.1 + 1.5 * quang(x - cx, y - py, .05)
        if s > .24:
            q = (s - .24) / .76
            v += quang(x - cx, y - dinh, .30) * np.clip(1 - q * 4, 0, 1) * 1.2
            for _ in range(34):
                g, xa, co = rd.uniform(0, 2 * np.pi), rd.uniform(.16, .46), rd.uniform(.012, .022)
                for duoi in range(4):  # mỗi tàn kéo theo một vệt ngắn
                    p = max(0, q - duoi * .035)
                    di = xa * (1 - (1 - p) ** 2.6)
                    v += quang(x - cx - np.cos(g) * di, y - dinh - np.sin(g) * di - .42 * p * p, co * (1.15 - q * .5)) * (1 - q) ** .8 * (1.2 - duoi * .28)
        else:
            rd.uniform(size=102)
    return to(v + gaussian_filter(v, n * .025) * .5, VANG)


def gay(rd, a, b, lech, sau):
    """Đường gãy khúc từ a tới b, chia đôi dần."""
    if sau == 0:
        return [a, b]
    g = ((a[0] + b[0]) / 2 + rd.uniform(-lech, lech), (a[1] + b[1]) / 2)
    return gay(rd, a, g, lech / 1.9, sau - 1)[:-1] + gay(rd, g, b, lech / 1.9, sau - 1)


def khoang(x, y, duong):
    """Khoảng cách từ mỗi điểm tới đường gãy khúc."""
    v = np.full_like(x, 9.)
    for (ax, ay), (bx, by) in zip(duong, duong[1:]):
        dx, dy = bx - ax, by - ay
        k = (((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy + 1e-9)).clip(0, 1)
        v = np.minimum(v, np.hypot(x - ax - k * dx, y - ay - k * dy))
    return v


def set_(L, n, i):
    """Sét đánh: tia gãy khúc từ trên xuống, loé hai lần, chân toé sáng rồi tắt."""
    x, y = luoi(n)
    t = i / (KHUNG - 1)
    rd = np.random.RandomState(12 + i // 4)
    dam = (1, .8, .28, .95, .85, .5, .3, .2, .12, .07, .03, 0)[i]
    than = gay(rd, (rd.uniform(-.2, .2), -1.02), (0, .74), .26, 5)
    v = np.zeros_like(x)
    d = khoang(x, y, than)
    v += (np.exp(-(d / .014) ** 2) * 1.5 + np.exp(-(d / .07) ** 1.3) * .42) * dam
    for k in (9, 15, 21):
        goc = than[k]
        nhanh = gay(rd, goc, (goc[0] + rd.choice((-1, 1)) * rd.uniform(.25, .5), goc[1] + rd.uniform(.25, .5)), .10, 4)
        d = khoang(x, y, nhanh)
        v += (np.exp(-(d / .008) ** 2) * .9 + np.exp(-(d / .04) ** 1.3) * .22) * dam
    e = np.hypot(x, (y - .74) / .36)
    v += np.exp(-(e / (.22 + .3 * t)) ** 2) * max(dam, .5 * (1 - t) ** 2) * 1.1
    v += np.exp(-((e - .1 - .7 * t) / .05) ** 2) * (1 - t) ** 2 * .6 * (i > 0)
    v += tan_lua(x, y - .74, 17, t, .55, 22, dep=.5, bay=-.1)
    return to(v + gaussian_filter(v, n * .03) * .4, SET)


def khien(L, n, i):
    """Che chắn: mái vòm ánh sáng nâu vàng dựng lên quanh quân, vân đá chạy ngang rồi tan."""
    x, y = luoi(n)
    t = i / (KHUNG - 1)
    moc = 1 - (1 - min(1, t * 2.4)) ** 3
    tat = np.clip((1 - t) * 2.2, 0, 1)
    e = np.hypot(x / .80, (y - .42) / (1.18 * moc + .02))
    tren = np.clip((.46 - y) / .08, 0, 1)
    v = np.exp(-((e - 1) / .045) ** 2) * tren * .95 + np.clip(e, 0, 1) ** 5 * (e < 1) * tren * .42
    o = np.abs(np.sin(np.arctan2(y - .42, x) * 9 + np.floor(e * 6) * 1.4)) ** 14 + np.abs(np.sin(e * 6 * np.pi / 2)) ** 26
    v += o * (e < 1) * (e > .3) * tren * .22 * np.clip(1.4 - np.abs(e - .3 - t) * 3, .15, 1)
    day = np.hypot(x / .80, (y - .42) / .26)
    v += np.exp(-((day - 1) / .06) ** 2) * .8
    v = v * tat + vong_lua(L, x, y, i, .42, .80, .26, .20, 16, tat) * .55
    return to(v + gaussian_filter(v, n * .025) * .45, HO)


def soc(L, n, i):
    """Sóng chấn: bụi đất cuộn thành vòng trên mặt đất, ở giữa loé lửa. Trả về hình có bụi đục, không chỉ có ánh sáng."""
    x, y = luoi(n)
    t = i / (KHUNG - 1)
    lon = 1 - (1 - t) ** 2.4
    mau, duc = np.zeros((n, n, 3)), np.zeros((n, n))
    rd = np.random.RandomState(6)
    ds = []
    for k in range(34):
        g, xa, co = k / 34 * 2 * np.pi + rd.uniform(-.1, .1), rd.uniform(.82, 1.05), rd.uniform(.15, .27)
        px, py = np.cos(g) * (.10 + .66 * lon) * xa, .22 + np.sin(g) * (.05 + .33 * lon) * xa - .20 * np.sin(np.pi * min(1, t * 1.1)) * rd.uniform(.4, 1)
        ds.append((py, px, co * (.55 + .75 * lon), k))
    for py, px, co, k in sorted(ds):
        u, w = (x - px) / co, (y - py) / co
        trong = (np.abs(u) < 1) & (np.abs(w) < 1)
        if not trong.any():
            continue
        cum = L.khoi[k % 4]
        h = cum.shape[0]
        lay = lambda c: map_coordinates(cum[..., c], [((w[trong] + 1) / 2) * (h - 1), ((u[trong] * (1 if k % 2 else -1) + 1) / 2) * (h - 1)], order=1)
        a = lay(3) * np.clip((1 - t) * 1.7, 0, 1) * .92
        sang = lay(0)[:, None] * np.array((.78, .62, .44)) * (.72 + .3 * (k % 3) / 2)
        mau[trong] = mau[trong] * (1 - a[:, None]) + sang * a[:, None]
        duc[trong] = duc[trong] * (1 - a) + a
    e = np.hypot(x, (y - .22) / .52)
    v = quang(x, (y - .2) * 1.5, .24 + .2 * t) * np.clip(1 - t * 2.6, 0, 1) * 1.6
    v += np.exp(-((e - .12 - .80 * lon) / (.05 * (1.1 - t))) ** 2) * (1 - t) ** 1.8 * .8
    v += tan_lua(x, y - .15, 13, t, .85, 26, dep=.6, bay=-.25)
    lua = to(v + gaussian_filter(v, n * .03) * .5, VANG)
    ra = mau + lua
    return ra, np.maximum(duc, lua.max(-1)).clip(0, 1)


O = {"chem": (chem, 240), "no": (no, 224), "nang_cap": (nang_cap, 240), "hoi_phuc": (hoi_phuc, 240), "trieu": (trieu, 360),
     "lenh": (lenh, 256), "soc": (soc, 300), "mung": (mung, 300), "set": (set_, 280), "khien": (khien, 240)}


def anh(v, n):
    """Ánh sáng thành hình trong suốt: chỗ nào càng sáng thì càng đục. Mờ dần ra mép ô để không lộ khung."""
    x, y = luoi(n)
    mep = np.clip((1 - np.maximum(np.abs(x), np.abs(y))) * 10, 0, 1)[..., None]
    if isinstance(v, tuple):  # có phần đục riêng (bụi, khói)
        mau, a = v[0], v[1][..., None]
        return Image.fromarray((np.dstack([(mau / a.clip(1e-3)).clip(0, 1), a * mep]) * 255 + .5).astype("u1"))
    v = v * mep
    v = v.clip(0, 1)
    a = v.max(-1, keepdims=True)
    return Image.fromarray((np.dstack([v / a.clip(1e-3), a]).clip(0, 1) * 255 + .5).astype("u1"))


def main(ra, thu_muc, *chon):
    L = Lua(thu_muc)
    for ten, (ve, n) in O.items():
        if chon and ten not in chon:
            continue
        o = n + 4
        tam = Image.new("RGBA", (4 * o, 3 * o))
        cho = {}
        for i in range(KHUNG):
            cx, cy = i % 4 * o + 2, i // 4 * o + 2
            tam.paste(anh(ve(L, n, i), n), (cx, cy))
            cho[f"{ten}_{i:02d}"] = {"frame": {"x": cx, "y": cy, "w": n, "h": n}, "sourceSize": {"w": n, "h": n}, "spriteSourceSize": {"x": 0, "y": 0, "w": n, "h": n}}
        tam.save(f"{ra}/{ten}@2x.webp", quality=86, method=6)
        with open(f"{ra}/{ten}@2x.json", "w") as f:
            json.dump({"frames": cho, "animations": {ten: list(cho)}, "meta": {"image": f"{ten}@2x.webp", "scale": "2", "size": {"w": 4 * o, "h": 3 * o}}}, f, separators=(",", ":"))


if __name__ == "__main__":
    main(*sys.argv[1:])
