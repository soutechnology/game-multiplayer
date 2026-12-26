"""Ghép tranh bìa từ canh_chung.py: sương theo độ sâu, quầng nắng, tia sáng, tàn lửa rồi chỉnh màu.

    python tranh.py <vào.exr> <tiền tố ra>
"""
import sys

import numpy as np
import OpenEXR
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates


def doc(tep):
    return {n: np.asarray(v.pixels, np.float32) for p in OpenEXR.File(tep).parts for n, v in p.channels.items()}


def lop(k, ten):
    for n, v in k.items():
        if ten in n: return v if v.ndim == 2 else v[..., :3]
    raise KeyError((ten, list(k)))


def mem(a, r):
    """Làm mờ rộng trên ảnh thu nhỏ cho nhanh."""
    d = max(1, int(r // 6)); h, w = a.shape[:2]
    if d == 1: return gaussian_filter(a, (r, r, 0)[:a.ndim])
    b = np.asarray(a[:h // d * d, :w // d * d]).reshape(h // d, d, w // d, d, -1).mean((1, 3)); b = gaussian_filter(b, (r / d, r / d, 0))
    c = np.stack([np.asarray(Image.fromarray(b[..., i]).resize((w, h), Image.BICUBIC)) for i in range(b.shape[-1])], -1); return c if a.ndim == 3 else c[..., 0]


def on(h, w, o, so, lop_=5):
    g = np.random.RandomState(so); ra = 0; t = 0; k = 1.
    for i in range(lop_):
        n = max(2, int(h / o * 2 ** i)); m = max(2, int(w / o * 2 ** i)); q = g.rand(min(n, h) + 1, min(m, w) + 1).astype(np.float32)
        ra = ra + k * np.asarray(Image.fromarray(q).resize((w, h), Image.BICUBIC)); t += k; k *= .52
    return ra / t


def phim(x):
    """Đường cong phim ACES rút gọn."""
    return np.clip(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0, 1)


LUA = (.002, .098)  # chỗ mũi giáo chạm lưỡi rìu, tính từ giữa khung, theo chiều cao


def main(goc, ra):
    """goc: tên tệp truyền cho canh_chung.py. ra: tiền tố; ghi <ra>.png (tranh tĩnh) và bốn lớp <ra>_troi, _sau, _giua, _truoc, mặt nạ <ra>_mn."""
    goc = goc.removesuffix(".exr"); T = lop(doc(goc + "_troi.exr"), "Combined"); h, w = T.shape[:2]; f = h / 1080
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); y = y / h; x = (x - w / 2) / h
    tx, ty = .02 / .425, .525 - .105 / .425  # chỗ mặt trời trên khung
    r = np.hypot(x - tx, y - ty)
    # sương: ấm quanh mặt trời, lạnh ở rìa, dày sát đất
    am = np.exp(-(r / .55) ** 1.5)[..., None]; S = np.array([.16, .24, .36], "f4") * (1 - am) + np.array([1.05, .58, .27], "f4") * am
    thap = np.clip((y - .30) / .25, 0, 1); n = on(h, w, h * .30, 5)
    def suong(ten):
        k = doc(f"{goc}_{ten}.exr"); al = next(v for q, v in k.items() if "Combined" in q)[..., 3:].clip(0, 1); C = lop(k, "Combined"); M = lop(k, "Mist")
        Z = np.where(al[..., 0] > .02, (M - 1 + al[..., 0]) / np.maximum(al[..., 0], .02), 1).clip(0, 1) * 800
        d = np.clip((1 - np.exp(-np.maximum(Z - 17, 0) / 75)) * (.62 + .5 * thap), 0, .94)
        la = np.clip((Z - 10.5) / 5, 0, 1) * np.exp(-((y - .60) / .11) ** 2) * np.clip(n * 2.4 - .75, 0, 1) * .55
        d = (1 - (1 - d) * (1 - la))[..., None]; return (C * (1 - d) + S * d * al).astype("f4"), al
    chong = [T]; duc = []  # tranh sau khi chồng thêm từng lớp, từ xa tới gần
    for ten in ("sau", "giua", "truoc"):
        C, al = suong(ten); chong.append(C + chong[-1] * (1 - al)); duc.append(al)
    C = chong[-1]; ho = (1 - duc[0]) * (1 - duc[1]) * (1 - duc[2])
    # tia nắng toả từ sau lưng hai người giao đấu
    nguon = np.clip(T.mean(-1) * ho[..., 0] - .7, 0, 4); q = 4; b = nguon[::q, ::q]; tia = np.zeros_like(b); hh, ww = b.shape; yy, xx = np.mgrid[0:hh, 0:ww]; cx, cy = (tx * h + w / 2) / q, ty * h / q
    for i in range(48):
        t = 1 - i / 48 * .72; tia += map_coordinates(b, [cy + (yy - cy) * t, cx + (xx - cx) * t], order=1, mode="nearest") * .955 ** i
    them = np.asarray(Image.fromarray((tia / 48).astype(np.float32)).resize((w, h), Image.BICUBIC))[..., None] * np.array([1., .62, .32], "f4") * .55
    # quầng sáng của ống kính
    s = np.clip(C + them - 1., 0, 5); them = them + .12 * mem(s, 10 * f) + .08 * mem(s, 40 * f) + .045 * mem(s, 130 * f)
    goc_toi = (1 - .42 * np.clip(np.hypot(x / (w / h / 2) * .85, (y - .46) * 1.25) - .42, 0, 1) ** 1.4)[..., None]
    def mau(C):
        """Chỉnh màu: bóng ngả lam, sáng ngả vàng, tối bốn góc, rồi làm nét."""
        C = phim((C + them) * goc_toi * 1.12); C = np.where(C <= .0031308, C * 12.92, 1.055 * np.maximum(C, 1e-6) ** (1 / 2.4) - .055)
        l = C.mean(-1, keepdims=True); C = C + (1 - l) ** 2 * np.array([-.012, .004, .026]) + l ** 2 * np.array([.022, .006, -.020]); C = l + (C - l) * 1.10
        a = mem(C.astype(np.float32), 1.3 * f); return np.clip(C + (C - a) * .45, 0, 1).astype("f4")
    luu = lambda a, ten: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype("u1")).save(ra + ten + ".png")
    tang = [mau(c) for c in chong]; luu(tang[0], "_troi")
    # mỗi lớp là phần nó thêm vào lớp dưới, nên chồng bốn lớp đứng yên thì ra đúng tranh tĩnh
    for ten, duoi, tren, al in zip(("_sau", "_giua", "_truoc"), tang, tang[1:], duc):
        mo = np.where(al > .004, al, 0); luu(np.concatenate([np.where(mo > 0, (tren - (1 - mo) * duoi) / np.maximum(mo, .004), 0), mo], -1), ten)
    m1, m2 = (lop(doc(f"{goc}_mn_{t}.exr"), "Combined") for t in ("sau", "truoc"))
    mn = np.stack([gaussian_filter(m1[..., 0], 2.5), gaussian_filter(m2[..., 1], 5), gaussian_filter(m2[..., 2], 3)], -1); luu(mn, "_mn")
    # tranh tĩnh: thêm tàn lửa và tia lửa chỗ mũi giáo chạm lưỡi rìu; bản động tự vẽ hai thứ này
    g = np.random.RandomState(9); E = np.zeros((h, w), np.float32)
    for i in range(34):
        px, py = g.uniform(0, w), h * (1 - g.beta(1.2, 1.7)); a = g.uniform(-1.2, .2); l = g.uniform(.3, 3) * f; b = g.uniform(.5, 1.5) * f; m = int(l + 4 * b + 3)
        X0, X1, Y0, Y1 = max(0, int(px) - m), min(w, int(px) + m), max(0, int(py) - m), min(h, int(py) + m)
        if X1 <= X0 or Y1 <= Y0: continue
        v, u = np.mgrid[Y0:Y1, X0:X1]; u = u - px; v = v - py; p = u * np.cos(a) + v * np.sin(a); e = -u * np.sin(a) + v * np.cos(a); E[Y0:Y1, X0:X1] += np.exp(-(np.maximum(np.abs(p) - l, 0) ** 2 + e ** 2) / b ** 2) * g.uniform(.6, 2.6)
    C = C + (E + .8 * mem(E, 5 * f))[..., None] * np.array([1.6, .62, .16])
    u, v = (x - LUA[0]) * h, (y - LUA[1]) * h; a = np.arctan2(v, u); q = np.hypot(u, v) / f; gg = np.random.RandomState(3); L = np.exp(-(q / 9) ** 2) * 5 + np.exp(-q / 26) * .55
    for i in range(26):
        b = gg.uniform(-np.pi, np.pi); l = gg.uniform(18, 95) * (1.25 if np.sin(b) > 0 else 1); e = np.abs(np.angle(np.exp(1j * (a - b)))) * q; L += np.exp(-(e / (1.1 + .3 * (1 - q / l).clip(0))) ** 2) * (np.cos(a - b) > 0) * np.clip(1 - q / l, 0, 1) ** .7 * np.clip(q / 12, 0, 1) * gg.uniform(.8, 2.6)
    luu(mau(C + L[..., None] * np.array([1.25, .70, .26])), "")


if __name__ == "__main__": main(sys.argv[1], sys.argv[2])
