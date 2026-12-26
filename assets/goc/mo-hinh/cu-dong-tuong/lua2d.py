"""Lửa hoạt hình vẽ 2D: hàng trăm lưỡi lửa mềm bốc lên từ gốc, gộp thành trường nhiệt rồi tô màu; tàn lửa bay; lặp khít 300 khung.
Vị trí gốc lửa từng khung lấy từ goc_lua.py."""
import json, math, numpy as np, cv2
T = 5.; GOC = json.load(open(__import__('os').environ.get('LUA_GOC', 'lua_goc.json')))
def goc(i, t): x = (t % T) * 60; a = int(x) % 300; b = (a + 1) % 300; f = x - int(x); return np.array(GOC[a][i]) * (1 - f) + np.array(GOC[b][i]) * f
def no(t): x = (t % T) * 60; return GOC[int(x) % 300][2]
rd = np.random.default_rng(5); N = 210
HAT = [[(T * (n + rd.random() * .8) / N, rd.uniform(-1, 1), rd.uniform(.42, .80), rd.uniform(.75, 1.25), rd.uniform(0, 6.28), rd.random()) for n in range(N)] for _ in (0, 1)]
TAN = [[(T * rd.random(), rd.uniform(-1, 1), rd.uniform(.7, 1.5), rd.uniform(.7, 1.4), rd.uniform(0, 6.28), rd.random()) for n in range(70)] for _ in (0, 1)]
def on_lap(m, co, seed):
    # nhiễu lặp khít theo cả hai chiều
    r = np.random.default_rng(seed); a = np.zeros((m, m), 'f4'); w = 1.
    for i in range(3):
        c = co * 2 ** i; q = np.pad(r.random((c, c), dtype='f4'), 3, mode='wrap'); k = m // c; q = cv2.resize(q, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)[3 * k:3 * k + m, 3 * k:3 * k + m]; a += w * q; w *= .5
    a -= a.mean(); return a / a.std()
ON = [on_lap(512, 8, 3), on_lap(512, 16, 4), on_lap(512, 16, 9)]
def cuon(k, X, Y, vong, t, lx): return cv2.remap(ON[k], ((X * lx + 97 * k) % 511).astype('f4'), ((Y + 512 * vong * t / T) % 512).astype('f4'), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
BE = (31., 33.); CAO = (118., 128.); P = 2      # nửa bề ngang, chiều cao, hệ số nét
def ramp(h):
    x = np.array((0, .16, .34, .58, .86, 1.3), 'f4'); m = np.array(((10, 18, 150), (12, 42, 225), (20, 105, 255), (50, 178, 255), (120, 228, 255), (205, 248, 255)), 'f4'); return np.dstack([np.interp(h, x, m[:, i]) for i in range(3)]).astype('f4')
def lua(j, W=1088, H=1088):
    """màu đã nhân độ đục (BGR) và độ đục của lửa ở khung j"""
    t = j / 60; C = np.zeros((H, W, 3), 'f4'); A = np.zeros((H, W, 1), 'f4')
    for i in (0, 1):
        gx, gy = goc(i, t); x0, y0 = int(gx) - 130, int(gy) - 290; w, h = 260, 320; F = np.zeros((h, w), 'f4'); Y, X = np.mgrid[0:h, 0:w].astype('f4')
        for tb, x, song, to, ph, r in HAT[i]:
            b = no(tb); L = song * (1 + .35 * b); a = ((t - tb) % T) / L
            if a >= 1 or (r > .72 and b < .15): continue
            px, py = goc(i, tb); k = min(1, a * 1.5); px += (gx - px) * (1 - .55 * k); py += (gy - py) * (1 - .30 * k)
            cao = CAO[i] * 1.12 * (1 + .85 * b) * (.55 + .6 * r) * to; be = BE[i] * (1 + .28 * b)
            cx = px + x * be * (1 - .80 * a ** .8) + (3 + 15 * a) * math.sin(ph + 7.5 * (t - tb)) * a ** .6; cy = py - cao * a ** (.92 + .25 * b)
            sx = to * (13 * (1 - a) ** .85 + 1.6) * (1 + .15 * b) * min(1, .55 + a * 4); sy = sx * (1.25 + 2.2 * a); q = min(1, a / .10) * (1 - a) ** .55 * (.60 if a < .5 else .60 + .25 * (a - .5))
            u = cx - x0; v = cy - y0; x1, x2, y1, y2 = max(0, int(u - 3 * sx)), min(w, int(u + 3 * sx) + 2), max(0, int(v - 3 * sy)), min(h, int(v + 3 * sy) + 2)
            if x2 <= x1 or y2 <= y1: continue
            F[y1:y2, x1:x2] += q * np.exp(-((X[y1:y2, x1:x2] - u) / sx) ** 2 - ((Y[y1:y2, x1:x2] - v) / sy) ** 2)
        bn = no(t); F += 1.15 * np.exp(-((X - gx + x0) / (BE[i] * .62)) ** 2 - ((Y - gy + y0 + 9 + 10 * bn) / (15 + 13 * bn)) ** 2)
        v0 = gy - y0; cao_ = np.clip((v0 - Y) / CAO[i], 0, 1.8); X_ = X + 200 * i; F = cv2.remap(F, (X + (cuon(0, X_, Y, 3, t, 1.) * 8 + cuon(1, X_, Y, 5, t, 1.3) * 4) * np.clip(cao_ * 1.4, 0, 1)).astype('f4'), (Y + cuon(1, X_, Y, 4, t, 1.) * 6 * np.clip(cao_, 0, 1)).astype('f4'), cv2.INTER_LINEAR); F *= 1 + np.clip(cuon(2, X_, Y * .55, 4, t, 1.9), -1.6, 1.6) * .62 * np.clip(cao_ * 1.25 - .10, 0, 1); F *= np.clip((v0 + 7 - Y) / 12, 0, 1); n = F / 1.35; al = np.clip((n - .10) / .24, 0, 1); al = al * al * (3 - 2 * al)
        c = ramp(n * (1.06 - .30 * np.clip((v0 - Y) / (CAO[i] * 1.3), 0, 1))); quang = cv2.GaussianBlur(n, (0, 0), 13); qa = np.clip(quang * .30, 0, .26); qa = qa * np.clip(np.minimum(np.minimum(X, w - 1 - X) / 30, np.minimum(Y, h - 1 - Y) / 30), 0, 1)
        cc = c * al[..., None] + np.array((25, 95, 255), 'f4') * (qa * (1 - al))[..., None]; aa = (al * .97 + qa * (1 - al * .97))[..., None]
        for tb, x, song, to, ph, r in TAN[i]:
            b = no(tb); a = ((t - tb) % T) / song
            if a >= 1 or (r > .30 and b < .25): continue
            px, py = goc(i, tb); u = px + x * BE[i] * (.7 + a * (.8 + 1.6 * b)) + 9 * math.sin(ph + 6 * a) * a - x0; v = py - 25 - (150 + 110 * b) * a ** .8 * to - y0; s = 2.1 * (1 - a) ** .6 * to
            if not (4 < u < w - 5 and 4 < v < h - 5): continue
            x1, y1 = int(u) - 8, int(v) - 8; sl = np.s_[max(0, y1):y1 + 17, max(0, x1):x1 + 17]; d2 = (X[sl] - u) ** 2 + (Y[sl] - v) ** 2; g = (np.clip(np.exp(-d2 / s ** 2) * 1.5, 0, 1) * (1 - a) ** .4 * (1 - np.clip(al[sl] * 1.4, 0, 1)))[..., None]; cc[sl] = np.array((90, 200, 255), 'f4') * g + cc[sl] * (1 - g); aa[sl] = g + aa[sl] * (1 - g)
        X1, X2, Y1, Y2 = max(0, x0), min(W, x0 + w), max(0, y0), min(H, y0 + h); sl = np.s_[Y1:Y2, X1:X2]; r_ = np.s_[Y1 - y0:Y2 - y0, X1 - x0:X2 - x0]; C[sl] = cc[r_] + C[sl] * (1 - aa[r_]); A[sl] = aa[r_] + A[sl] * (1 - aa[r_])
    return C, A
