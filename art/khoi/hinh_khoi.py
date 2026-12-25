"""Nặn hình bằng hàm khoảng cách (SDF): ghép các khối mềm, mỗi khối một màu, rồi đúc thành lưới."""
import numpy as np
from skimage.measure import marching_cubes

PHE_SO = 9.  # màu phe được đánh dấu bằng số lớn, canh.luoi tách ra thành mặt nạ
def hx(s):
    if s == 'phe': return np.full(3, PHE_SO)
    c = np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def tron(a, b, t): return hx(a) * (1 - t) + hx(b) * t

# Mỗi khối là hàm P(n,3) -> (khoảng cách, màu)
def _c(P, c): return np.broadcast_to(hx(c) if isinstance(c, str) else c, P.shape)
def cau(p, r, c, xoay=None):
    p, r = np.array(p, float), np.array(r if np.ndim(r) else [r] * 3, float)
    def f(P):
        Q = P - p
        if xoay is not None: Q = Q @ xoay
        k0 = np.linalg.norm(Q / r, axis=1); k1 = np.linalg.norm(Q / r ** 2, axis=1) + 1e-9
        return np.where(k0 < 1e-6, -r.min(), k0 * (k0 - 1) / k1), _c(P, c)
    return f
def ong(a, b, ra, rb, c):
    a, b = np.array(a, float), np.array(b, float)
    def f(P):
        d = b - a; t = np.clip((P - a) @ d / (d @ d), 0, 1)
        return np.linalg.norm(P - a - t[:, None] * d, axis=1) - (ra + (rb - ra) * t), _c(P, c)
    return f
def hop(p, h, bo, c, xoay=None):
    p, h = np.array(p, float), np.array(h, float) - bo
    def f(P):
        Q = P - p
        if xoay is not None: Q = Q @ xoay
        q = np.abs(Q) - h
        return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - bo, _c(P, c)
    return f
def vong(p, R, r, c, xoay=None, bep=1.):
    p = np.array(p, float)
    def f(P):
        Q = P - p
        if xoay is not None: Q = Q @ xoay
        q = np.linalg.norm(Q[:, :2] * [1, 1 / bep], axis=1) - R
        return np.hypot(q, Q[:, 2]) - r, _c(P, c)
    return f
def gop(ks, *fs):
    """Nối mềm; ks là độ mềm (một số hoặc danh sách theo từng khối sau)."""
    def f(P):
        d, c = fs[0](P); c = np.array(c)
        for i, g in enumerate(fs[1:]):
            k = ks[i] if np.ndim(ks) else ks
            e, m = g(P); h = np.clip(.5 + .5 * (d - e) / k, 0, 1)
            d = d * (1 - h) + e * h - k * h * (1 - h)
            w = np.clip((h - .5) * 4 + .5, 0, 1)[:, None]; c = c * (1 - w) + m * w
        return d, c
    return f
def khoet(k, a, b, mau=None):
    def f(P):
        d, c = a(P); e, m = b(P); h = np.clip(.5 - .5 * (d + e) / k, 0, 1)
        r = d * (1 - h) - e * h + k * h * (1 - h)
        if mau is not None: c = c * (1 - h[:, None]) + hx(mau) * h[:, None]
        return r, c
    return f
def nhieu(P, s, seed=0):
    r = np.random.RandomState(seed); v = 0
    for i in range(5):
        k = r.normal(size=3); k = k / np.linalg.norm(k) * s * (1 + i * .45); v = v + np.sin(P @ k + r.uniform(0, 6.28) + 1.3 * np.sin(P @ r.normal(size=3) * s * .5)) / (1 + i * .5)
    return v / 2.6
def gon(a, bien, s, seed=0, dam=.0):
    """Gợn bề mặt, tối màu ở chỗ lõm."""
    def f(P):
        d, c = a(P); v = nhieu(P, s, seed)
        return d - bien * v, np.where(c > 1.5, c, np.clip(c * (1 + dam * v[:, None]), 0, 1))
    return f
def to(a, dk):
    """Đổi màu theo điều kiện dk(P) -> (trọng số, màu)."""
    def f(P):
        d, c = a(P); w, m = dk(P); return d, c * (1 - w[:, None]) + hx(m) * w[:, None]
    return f
def duc(f, lo, hi, step):
    lo, hi = np.array(lo, float), np.array(hi, float); n = np.ceil((hi - lo) / step).astype(int) + 1
    g = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * step for i in range(3)], indexing='ij'), -1).reshape(-1, 3)
    d = np.concatenate([f(q)[0] for q in np.array_split(g, max(1, len(g) // 200000))]).reshape(n)
    d = np.pad(d, 1, constant_values=1.)
    v, t, _, _ = marching_cubes(d, 0); v = (v - 1) * step + lo
    return v, t[:, ::-1], f(v)[1]
def quay(x=0, y=0, z=0):
    x, y, z = np.radians([x, y, z]); cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    return np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
