"""Hiệu ứng phát một lần, 12 khung mỗi cái: chém, nổ, lên cấp, hồi phục, triều dâng.
Mọi ngọn lửa, tia nước, luồng sáng đều uốn ra từ 20 khung lửa thật của lua_that.py.
python don.py <thư mục ra> <thư mục hình của lua_that.py>"""
import json, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

KHUNG = 12
VANG = ((0, (.30, .03, 0)), (.35, (1, .30, .03)), (.7, (1, .72, .25)), (1, (1, .97, .82)))
XANH_LA = ((0, (0, .16, .08)), (.35, (.12, .72, .32)), (.7, (.62, 1, .55)), (1, (.97, 1, .88)))
NUOC = ((0, (0, .10, .22)), (.35, (.06, .52, .74)), (.7, (.55, .92, 1)), (1, (1, 1, 1)))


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


O = {"chem": (chem, 240), "no": (no, 224), "nang_cap": (nang_cap, 240), "hoi_phuc": (hoi_phuc, 240), "trieu": (trieu, 360)}


def anh(v, n):
    """Ánh sáng thành hình trong suốt: chỗ nào càng sáng thì càng đục. Mờ dần ra mép ô để không lộ khung."""
    x, y = luoi(n)
    v = v * np.clip((1 - np.maximum(np.abs(x), np.abs(y))) * 10, 0, 1)[..., None]
    v = v.clip(0, 1)
    a = v.max(-1, keepdims=True)
    return Image.fromarray((np.dstack([v / a.clip(1e-3), a]).clip(0, 1) * 255 + .5).astype("u1"))


def main(ra, thu_muc):
    L = Lua(thu_muc)
    for ten, (ve, n) in O.items():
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
    main(*sys.argv[1:3])
