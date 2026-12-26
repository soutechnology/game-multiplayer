"""Vũ khí dựng từ hình FLUX: lấy viền từng hàng điểm ảnh rồi tiện tròn. python3 do_nghe.py mã -> NHA/<mã>/do.npz + do.png"""
import sys, numpy as np, cv2
import os
NHA = os.environ.get('NHA', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../assets/goc/mo-hinh')); O = 512; MA = ''
def tai(ten):
    """Ảnh và mặt nạ vật (nền xám trơn)."""
    a = cv2.imread(f'{NHA}/{MA}/tranh/{ten[len(MA) + 1:]}.png'); h, w = a.shape[:2]; m = np.full((h, w), cv2.GC_PR_BGD, 'u1'); lab = cv2.cvtColor(a, cv2.COLOR_BGR2LAB).astype('f4'); y, x = np.mgrid[:h, :w] / [[[h]], [[w]]] if False else (np.mgrid[:h, :w][0] / h, np.mgrid[:h, :w][1] / w)
    vien = (x < .06) | (x > .94) if ten.endswith('giao') else (x < .04) | (x > .96) | (y < .02) | (y > .98); A = np.stack([x * 0 + 1, x, y, x * y, x * x, y * y], -1); K = np.linalg.lstsq(A[vien], lab[vien], rcond=None)[0]; d = np.linalg.norm((lab - A @ K) * [.6, 1.4, 1.4], axis=-1)
    m[d > 16] = cv2.GC_PR_FGD; m[d > 34] = cv2.GC_FGD; m[d < 7] = cv2.GC_BGD; z = np.zeros((1, 65)); q = np.zeros((1, 65)); cv2.grabCut(a, m, None, z, q, 4, cv2.GC_INIT_WITH_MASK); m = ((m == 1) | (m == 3)).astype('u1')
    n, l, s, _ = cv2.connectedComponentsWithStats(m); m = (l == 1 + s[1:, 4].argmax()).astype('u1'); return a, cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), 'u1'))
def hang(m, loc=0, chon=None):
    """Tâm và nửa bề rộng từng hàng; loc: bỏ phần mảnh thò ra (lông)."""
    if loc: m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (loc, loc)))
    ys = np.where(m.any(1))[0]; C, W = [], []
    for y in ys: x = np.where(m[y])[0]; C.append((x[0] + x[-1]) / 2); W.append((x[-1] - x[0] + 1) / 2)
    return ys, np.array(C), np.array(W)
def lam(v, k): k = k | 1; q = np.pad(v, k // 2, mode='edge'); return np.convolve(q, np.ones(k) / k, 'valid')
class Bo:
    """Gom nhiều vật vào một ảnh phủ chung."""
    def __init__(s): s.anh = np.zeros((O, O, 3), 'u1'); s.x = 0; s.vat = {}
    def cot(s, a, x0, x1, y0, y1, rong):
        p = cv2.resize(a[max(0, int(y0)):int(y1), max(0, int(x0)):int(x1)], (rong, O), interpolation=cv2.INTER_AREA); s.anh[:, s.x:s.x + rong] = p; o = s.x; s.x += rong; assert s.x <= O, s.x; return lambda x, y: ((o + .5 + (np.clip((x - x0) / (x1 - x0), 0, 1)) * (rong - 1)) / O, 1 - np.clip((y - y0) / (y1 - y0), 0, 1))
    def them(s, ten, V, F, U): s.vat[ten] = (np.array(V, 'f4'), np.array(F, 'i4'), np.array(U, 'f4'))
    def tien(s, ten, a, m, dai, vong=26, canh=8, rong=64, det=None, loc=0, keo=None, tam=False, min_r=0., long_=0):
        """Tiện: mỗi hàng là một vòng tròn; det(t)->độ dày so với bề rộng; keo=(m thêm, hàng đầu, hàng cuối): nối dài cán."""
        ys, C, W = hang(m, loc); a = a.copy()
        for y in ys: x = np.where(m[y])[0]; e0, e1 = min(x[0] + 2, x[-1]), max(x[-1] - 2, x[0]); a[y, :e0] = a[y, e0]; a[y, e1:] = a[y, e1]
        
        if long_: T = C - W; q = long_ // 2; W = np.array([np.median(W[max(0, i - q):i + q]) for i in range(len(W))]); C = T + W
        k = max(3, len(ys) // 90); C, W = lam(C, k), lam(W, k); n = len(ys); mp = dai / n; g = s.cot(a, (C - W).min() - 2, (C + W).max() + 2, ys[0], ys[-1], rong)
        # vòng dày hơn ở chỗ bề rộng đổi nhanh
        mt = 1 / n + abs(np.gradient(W)) / max(W.max(), 1) * .5 + abs(np.gradient(np.gradient(C))) * .02; u = np.cumsum(mt); u = (u - u[0]) / (u[-1] - u[0]); I = np.unique(np.interp(np.linspace(0, 1, vong), u, np.arange(n)).astype(int)); cx = 0 if tam else C.mean()
        H = [(C[i] - (C[i] if not tam and False else cx if not tam else C[i]), W[i], ys[i], (n - i) * mp, i / n, C[i]) for i in I]
        if keo:
            d, y0, y1 = keo; L = 6; H = [(c, w, y, z + d, t, X) for c, w, y, z, t, X in H]; w = np.median(W[-n // 4:]); c = H[-1][0]; X = H[-1][5]
            for j in range(1, L + 1): H.append((c, w, ys[0] + n * (y1 if j % 2 == 0 else y0), d * (1 - j / L), 1, X))
        V, U, F = [], [], []; a_ = np.linspace(0, 2 * np.pi, canh, endpoint=False)
        for c, w, y, z, t, X in H:
            k_ = det(t) if det else 1.
            for q in a_: V.append(((c + w * np.sin(q)) * mp, -np.cos(q) * max(w * mp * k_, min_r), z)); U.append(g(X + w * .93 * np.sin(q), y))
        R = len(H)
        for i in range(R - 1):
            for j in range(canh): j2 = (j + 1) % canh; A, B_, C_, D = i * canh + j, i * canh + j2, (i + 1) * canh + j2, (i + 1) * canh + j; F += [(A, D, C_), (A, C_, B_)]
        for r, dau in ((0, 1), (R - 1, 0)):
            c, w, y, z, t, X = H[r]; V.append((c * mp, 0, z)); U.append(g(X, y)); o = len(V) - 1; F += [(o, r * canh + j, r * canh + (j + 1) % canh) if dau else (o, r * canh + (j + 1) % canh, r * canh + j) for j in range(canh)]
        s.them(ten, V, F, U); return mp, C, W, ys, g
    def la(s, ten, a, m, dai, day=.004, rong=48):
        """Tấm mỏng theo viền (lông, tên trong ống)."""
        c = max(cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0], key=cv2.contourArea); c = cv2.approxPolyDP(c, .006 * cv2.arcLength(c, True), True)[:, 0].astype(float); y0, y1, x0, x1 = c[:, 1].min(), c[:, 1].max(), c[:, 0].min(), c[:, 0].max(); mp = dai / (y1 - y0); g = s.cot(a, x0, x1, y0, y1, rong); cx = c[:, 0].mean(); return c, mp, g, cx, y1
    def ghi(s, ma):
        cv2.imwrite(f'{NHA}/{ma}/do.png', cv2.convertScaleAbs(s.anh, alpha=1.0)); np.savez(f'{NHA}/{ma}/do.npz', **{f'{t}_{k}': v for t, q in s.vat.items() for k, v in zip('vfu', q)}); print(ma, {t: len(q[1]) for t, q in s.vat.items()}, 'anh', s.x)
def day_(b, ten, mau):
    """Dây/que dài 1 m theo trục Z, một màu."""
    x = b.x; b.anh[:, x:x + 8] = mau; b.x += 8; a = np.linspace(0, 2 * np.pi, 5, endpoint=False); V = [(np.sin(q) * .0045, np.cos(q) * .0045, z) for z in (0, 1) for q in a]; F = [f for j in range(5) for f in ((j, (j + 1) % 5, 5 + (j + 1) % 5), (j, 5 + (j + 1) % 5, 5 + j))]; b.them(ten, V, F, [((x + 4) / O, .5)] * 10)
def coc(b, g, y0, y1, dai, r, canh=6, nhon=.22):
    """Cọc gỗ vót nhọn, phủ bằng dải ảnh g."""
    a = np.linspace(0, 2 * np.pi, canh, endpoint=False); V, U = [], []
    for t in (0, .5, 1 - nhon, 1): V += [(r * (1 if t < 1 else .02) * np.sin(q), -r * (1 if t < 1 else .02) * np.cos(q), t * dai) for q in a]; U += [g[0](g[1] + (g[2] - g[1]) * (.5 + .42 * np.sin(q)), y1 + (y0 - y1) * t) for q in a]
    F = [f for i in range(3) for j in range(canh) for f in ((i * canh + j, i * canh + (j + 1) % canh, (i + 1) * canh + (j + 1) % canh), (i * canh + j, (i + 1) * canh + (j + 1) % canh, (i + 1) * canh + j))]; return np.array(V), np.array(F), np.array(U)
def ghep(L):
    V, F, U, k = [], [], [], 0
    for v_, f, u in L: V.append(v_); F.append(f + k); U.append(u); k += len(v_)
    return np.concatenate(V), np.concatenate(F), np.concatenate(U)
def ong(D, r, uv, canh=6):
    """Ống theo đường D (n×3), uv(t,góc)."""
    D = np.array(D, float); T = np.gradient(D, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); p = np.array([0, 1, 0.]); V, U = [], []; a = np.linspace(0, 2 * np.pi, canh, endpoint=False); r = np.broadcast_to(r, len(D))
    for i, (d, t) in enumerate(zip(D, T)): n = np.cross(p, t); n /= np.linalg.norm(n); b_ = np.cross(t, n); V += [d + r[i] * (np.cos(q) * n + np.sin(q) * b_) for q in a]; U += [uv(i / (len(D) - 1), q) for q in a]
    n = len(D); F = [f for i in range(n - 1) for j in range(canh) for f in ((i * canh + j, i * canh + (j + 1) % canh, (i + 1) * canh + (j + 1) % canh), (i * canh + j, (i + 1) * canh + (j + 1) % canh, (i + 1) * canh + j))]; F += [f for e, s_ in ((0, 1), ((n - 1) * canh, 0)) for j in range(1, canh - 1) for f in ([(e, e + j + 1, e + j)] if s_ else [(e, e + j, e + j + 1)])]; return np.array(V), np.array(F), np.array(U)
def lua(b, ten, cao=.24, r=.055):
    """Ngọn lửa: hai giọt lồng nhau, màu theo chiều cao."""
    x = b.x; g = np.linspace(0, 1, O)[:, None]; m = [(0, (20, 70, 235)), (.45, (30, 140, 255)), (.8, (90, 215, 255)), (1, (190, 245, 255))]
    for c in range(3): b.anh[:, x:x + 8, c] = np.interp(g, [q[0] for q in m], [q[1][c] for q in m]); 
    b.x += 8; L = []; a = np.linspace(0, 2 * np.pi, 7, endpoint=False)
    for k_, (dx, dy, s) in enumerate(((0, 0, 1), (.018, -.012, .62), (-.02, .012, .55))):
        V, U = [], []
        for t in (0, .12, .3, .55, .8, 1): w = r * s * np.interp(t, (0, .12, .3, .55, .8, 1), (.5, .92, 1, .62, .24, .02)); V += [(dx + w * np.sin(q + k_) + .012 * np.sin(t * 5 + k_), dy + w * np.cos(q + k_), t * cao * s) for q in a]; U += [((x + 4) / O, 1 - (1 - t))[0:1] + (np.clip(.04 + (1 - t) * .0 + (0), 0, 1),) if 0 else ((x + 4) / O, float(np.clip(1 - t, .01, .99)) * 0 + float(np.clip(1 - (1 - t), .01, .99))) for q in a]
        n = 7; L.append((np.array(V), np.array([f for i in range(5) for j in range(n) for f in ((i * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n), (i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n))]), np.array(U)))
    b.them(ten, *ghep(L))
def cung_bup():
    b = Bo(); a, m = tai('cung_bup_cung'); x_ = cv2.dilate(((a[..., 0] > a[..., 2] * 1.05 + 4) & (m > 0)).astype('u1'), np.ones((13, 13), 'u1')); a = cv2.inpaint(a, x_, 5, cv2.INPAINT_TELEA); b.tien('cung', a, m, 1.52, vong=30, canh=8, long_=260, rong=120)
    a, m = tai('cung_bup_ten'); b.tien('ten', a, m, .80, vong=26, canh=6, rong=90, det=lambda t: .35 if t < .1 or t > .8 else 1., min_r=.004)
    a, m = tai('cung_bup_ong'); q = np.where(m.any(1))[0]; m[:int(q[0] + .285 * len(q))] = 0; b.tien('ong', a, m, .46, vong=14, canh=12, rong=200, loc=61, det=lambda t: .7)
    day_(b, 'day', (150, 190, 205)); b.ghi('cung_bup')
def sao_vot():
    b = Bo(); a, m = tai('sao_vot_giao'); b.tien('giao', a, m, 1.05, vong=30, canh=9, rong=200, det=lambda t: .55 if t < .17 else 1., tam=False, keo=(1.75, .45, .97)); b.ghi('sao_vot')
def lao_day():
    b = Bo(); a, m = tai('lao_day_lao'); b.tien('lao', a, m, 1.45, vong=30, canh=7, rong=150, det=lambda t: .6 if t < .1 else 1., min_r=.007); V = b.vat['lao']; q = [V[0] - [np.median(V[0][:, 0]), 0, 0], V[1], V[2]]; b.them('lao', *q); b.them('bao', *ghep([(q[0] + [x, y, 0], q[1], q[2]) for x, y in ((-.045, 0), (.05, .02))])); b.ghi('lao_day')
def quang_lua():
    b = Bo(); a, m = tai('quang_lua_noi'); b.tien('noi', a, m, .21, vong=18, canh=14, rong=220); q = b.vat['noi']; b.them('noi', q[0] - [q[0][:, 0].mean(), 0, 0], q[1], q[2]); a, m = tai('quang_lua_duoc'); b.tien('duoc', a, m, .50, vong=18, canh=9, rong=120); q = b.vat['duoc']; b.them('duoc', q[0] - [q[0][:, 0].mean(), 0, 0], q[1], q[2]); lua(b, 'lua1', .24, .060); lua(b, 'lua2', .26, .050); b.ghi('quang_lua')
def loi_bun():
    b = Bo(); a, m = tai('loi_bun_moc'); h, w = m.shape; ys = np.where(m.any(1))[0]; mp = 2.05 / len(ys); d = [np.where(m[y])[0] for y in range(ys[-1] - 400, ys[-1])]; cx, rw = np.median([(q[0] + q[-1]) / 2 for q in d]), np.median([(q[-1] - q[0] + 1) / 2 for q in d])
    # móc: quét theo góc quanh tâm vòng cong
    tren = np.where(m[:ys[0] + 150])[1]; X0, X1 = tren.min(), tren.max(); C = np.array([X0 + (X1 - X0) * .47, ys[0] + (X1 - X0) * .47]); G = []
    for g in np.radians(np.arange(-200, 40, 8)):
        r = np.arange(12, 190); p = (C[:, None] + np.array([np.cos(g), np.sin(g)])[:, None] * r).astype(int); ok = (p[0] >= 0) & (p[0] < w) & (p[1] >= 0); r, p = r[ok], p[:, ok]; k = np.where(m[p[1], p[0]])[0]
        if len(k): e = k[0]; f = e + int(np.argmax(np.r_[np.diff(k) > 1, True])) ; G.append((g, r[e], r[min(f, len(r) - 1)]))
    G = np.array(G); G = G[(G[:, 2] - G[:, 1] > 3)]; print('MOC', len(G), np.degrees(G[[0, -1], 0]), C, cx, rw); cot = b.cot(a, X0 - 4, X1 + 4, ys[0], ys[0] + 260, 200); goc_ = ys[-1]; R = (G[:, 1] + G[:, 2]) / 2; w_ = (G[:, 2] - G[:, 1]) / 2; P = [((C[0] + r * np.cos(g) - cx) * mp, 0, (goc_ - C[1] - r * np.sin(g)) * mp) for g, r in zip(G[:, 0], R)]
    cuoi = P[-1]; P += [(cuoi[0] * .4, 0, cuoi[2] - .05), (0, 0, cuoi[2] - .11)]; w_ = np.r_[w_, w_[-1], rw]; L_ = [(C[0] + r * np.cos(g), C[1] + r * np.sin(g)) for g, r in zip(G[:, 0], R)]; L_ += [L_[-1], L_[-1]]; r0 = np.maximum(w_ * mp, .004); M = ong(P, r0, lambda t, q: (0, 0), 8); uv = [cot(L_[i][0] + w_[i] * .8 * np.cos(q), L_[i][1]) for i in range(len(P)) for q in np.linspace(0, 2 * np.pi, 8, endpoint=False)]; M = (M[0], M[1], np.array(uv)); m2 = m.copy(); y0 = int(goc_ - cuoi[2] / mp + 10); y0 = max(y0, ys[0] + 110); m2[:y0] = 0; m2[:, :int(cx - rw * 1.75)] = 0; m2[:, int(cx + rw * 1.75):] = 0
    yl = np.where(m2.any(1))[0]; buoc = int(.085 * len(ys)); 
    for y in yl[yl > yl[0] + buoc]: m2[y, :int(cx - rw)] = 0; m2[y, int(cx + rw):] = 0
    b.tien('moc', a, m2, len(yl) * mp, vong=20, canh=8, rong=120, tam=False); q = b.vat['moc']; b.them('moc', *ghep([(q[0] - [np.median(q[0][:, 0]), 0, 0], q[1], q[2]), M])); b.ghi('loi_bun')
def bay_ho():
    b = Bo(); a, m = tai('bay_ho_xeng'); b.tien('xeng', a, m, 1.45, vong=34, canh=10, rong=170, det=lambda t: 1. if t < .64 else max(.16, 1 - (t - .64) * 9)); q = b.vat['xeng']; V = q[0] - [np.median(q[0][:, 0]), 0, 0]; V = V * [-1, 1, -1] + [0, 0, 1.45]; b.them('xeng', V, q[1], q[2])
    a, m = tai('bay_ho_gui'); ys = np.where(m.any(1))[0]; m2 = m.copy(); m2[:int(ys[0] + .44 * len(ys))] = 0; b.tien('gui', a, m2, .50, vong=14, canh=14, rong=200, loc=41, det=lambda t: .85); q = b.vat['gui']; T = [(q[0] - [q[0][:, 0].mean(), 0, 0], q[1], q[2])]; x0, x1, y0, y1 = 398, 436, 40, 470; g = (b.cot(a, x0, x1, y0, y1, 40), x0, x1)
    for i, (x, y, z) in enumerate(((0, 0, .34), (.08, .05, .28), (-.09, .04, .30), (.05, -.07, .24), (-.06, -.06, .26), (.11, -.03, .20), (-.02, .10, .31))): V, F, U = coc(b, g, y0, y1, .55, .026); V = V + [0, 0, 0]; V[:, 0] += V[:, 2] * x * .9; V[:, 1] += V[:, 2] * y * .9; T.append((V + [x, y, z], F, U))
    b.them('gui', *ghep(T)); b.ghi('bay_ho')
def keo_luy():
    b = Bo(); a, m = tai('keo_luy_truot'); ys = np.where(m.any(1))[0]; xs = np.where(m.any(0))[0]; dong = m[int(ys[0] + .07 * len(ys))].astype(int); d = np.where(np.diff(np.r_[0, dong, 0]) == 1)[0], np.where(np.diff(np.r_[0, dong, 0]) == -1)[0]; print('COC', list(zip(*d))); x0, x1 = d[0][3], d[1][3]; y0, y1 = ys[0], int(ys[0] + .68 * len(ys)); g = (b.cot(a, x0, x1, y0, y1, 90), x0, x1); rn = m[int(ys[-1] - .03 * len(ys))]; k = np.where(rn)[0]; yr = int(ys[-1] - 20); gt = b.cot(a, k[0] + 60, k[-1] - 20, yr - 16, yr + 14, 160); T = []
    for hang_, y in enumerate((-.13, .13)):
        for i in range(7): V, F, U = coc(b, g, y0, y1, .86 - .04 * ((i * 3 + hang_) % 3), .068, 7); T.append((V + [-.50 + i * .145 + .03 * hang_, y, .20], F, U))
    uv = lambda t, q: gt(k[0] + 60 + (k[-1] - k[0] - 80) * t, yr + 11 * np.sin(q)); 
    for y in (-.27, .27): t = np.linspace(0, 1, 12); D = [(-.98 + 1.75 * u, y, .055 + (.30 * (1 - u / .22) ** 2 if u < .22 else 0)) for u in t]; T.append(ong(D, .05, uv, 7))
    for x in (-.55, .0, .55): T.append(ong([(x - .001 * q, -.36 + .72 * q, .145) for q in np.linspace(0, 1, 3)], .045, uv, 6) if False else (lambda M: (M[0][:, [1, 0, 2]] * [1, 1, 1], M[1][:, ::-1], M[2]))(ong([(-.36 + .72 * q, x, .145) for q in np.linspace(0, 1, 3)], .045, uv, 6)))
    for y in (-.13, .13): T.append(ong([(-.60 + 1.15 * q, y * 1.62, .55) for q in np.linspace(0, 1, 3)], .022, uv, 5))
    b.them('truot', *ghep(T)); x = b.x; b.anh[:, x:x + 24] = (92, 132, 168); yy = (np.arange(O) // 1)[:, None]; b.anh[:, x:x + 24][((np.arange(O)[:, None] * 24 // 24 + np.arange(24)[None] * 2) % 26) < 7] = (50, 78, 108); b.x += 24
    for t_ in ('day1', 'day2'): A_ = np.linspace(0, 2 * np.pi, 6, endpoint=False); V = [(np.sin(q) * .022, np.cos(q) * .022, z) for z in (0, 1) for q in A_]; F = [f for j in range(6) for f in ((j, 6 + (j + 1) % 6, (j + 1) % 6), (j, 6 + j, 6 + (j + 1) % 6))]; b.them(t_, V, F, [((x + 2 + 20 * abs(j - 3) / 3) / O, z) for z in (.02, .98) for j in range(6)])
    b.ghi('keo_luy')
if __name__ == '__main__':
    for MA in sys.argv[1:]: globals()[MA]()
