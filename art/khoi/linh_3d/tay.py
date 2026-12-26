"""Tính cánh tay cho bàn tay nắm đúng vũ khí. Chỗ nắm và hướng cán cho trước, máy tìm góc xoay bàn tay, nghiêng cán trong lòng tay và
góc khuỷu sao cho cổ tay, cẳng tay, khuỷu nằm trong tầm người thật và không đâm vào thân; rồi làm mượt theo thời gian."""
from dong_bo import *
RAD = np.radians
def nhom_tay(x): return x.startswith(('upperarm', 'lowerarm', 'hand', 'index', 'middle', 'ring', 'pinky', 'thumb'))
def Rq(R): return Matrix(v(R).tolist()).to_quaternion()
def rot(a, g):
    """Ma trận quay quanh trục a các góc g (rad), trả (n,3,3)."""
    a = hd.chuan(a); g = np.atleast_1d(g); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + np.sin(g)[:, None, None] * K + (1 - np.cos(g))[:, None, None] * (K @ K)
def mem(X, s, vong):
    """Làm mượt chuỗi theo thời gian (góc phải trải liền trước)."""
    X = np.asarray(X, float); k = int(3 * s); w = np.exp(-.5 * (np.arange(-k, k + 1) / s) ** 2); w /= w.sum(); P = np.pad(X, [(k, k)] + [(0, 0)] * (X.ndim - 1), mode='wrap' if vong else 'edge'); return np.stack([(P[i:i + 2 * k + 1] * w.reshape(-1, *[1] * (X.ndim - 1))).sum(0) for i in range(len(X))])
def xoay_min(a, b): return v(Vector(a).rotation_difference(Vector(b)).to_matrix())
def q4(R): q = Rq(R); return np.array([q.w, q.x, q.y, q.z])
def m4(q): return v(Quaternion((np.asarray(q) / np.linalg.norm(q)).tolist()).to_matrix())
def lien(X):
    """Đổi dấu bốn số để chuỗi hướng liền nhau."""
    X = X.copy()
    for i in range(1, len(X)): X[i, :4] *= 1 if X[i, :4] @ X[i - 1, :4] >= 0 else -1
    return X
class Dien:
    def __init__(s, n):
        s.n = n; s.H = {k: v(h) for k, h in n.H.items()}; s.AL = np.linalg.norm(s.H['lowerarm_r'] - s.H['upperarm_r']) + np.linalg.norm(s.H['hand_r'] - s.H['lowerarm_r']); s.con = {}
        for b in 'lr': s.con[b] = [x for x in n.thu_tu if x.endswith('_' + b) and nhom_tay(x)]
        me = n.luoi.data; P = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); N = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('normal', N); N = N.reshape(-1, 3); ten = {g.index: g.name for g in n.luoi.vertex_groups}; doi_ = {'do_vayl': 'thigh_l', 'do_vayr': 'thigh_r'}
        buoc = max(1, len(P) // 9000); I, W, J = [], [], []; s.tenx = [x for x in n.thu_tu]; vt = {x: i for i, x in enumerate(s.tenx)}
        for i in range(0, len(P), buoc):
            g = sorted(((q.weight, doi_.get(ten[q.group], ten[q.group])) for q in me.vertices[i].groups if q.weight > .02), reverse=True)[:4]; t = sum(a for a, _ in g)
            if not g or sum(a for a, x in g if nhom_tay(x)) > .25 * t or g[0][1].startswith(('foot', 'ball', 'calf')): continue
            I.append(i); W.append([a / t for a, _ in g] + [0] * (4 - len(g))); J.append([vt[x] for _, x in g] + [0] * (4 - len(g)))
        s.P0, s.N0, s.W, s.J = P[I], N[I], np.array(W), np.array(J); s.H0 = np.stack([s.H[x] for x in s.tenx]); s.so = {}; s.luot = 0; s.truoc = {}; s.loi = {}; print('DAM MAY', len(I), 'TAY', round(s.AL, 3))
    # ---- thế thân
    def than(s, th, op):
        n = s.n; do = n.do; n.do = None; r_ = {k: op[k] for k in ('ngua', 'nghieng', 'mo') if k in op}; Rx = dict(th['R'])
        for b in 'lr':  # xương đòn mẫu nhô cao, kéo về gần thế nghỉ
            x = 'clavicle_' + b; g = Rx['spine_03']; Rx[x] = v(qt(g).slerp(qt(Rx[x]), op.get('don', .35)).to_matrix())
            if op.get('vai_' + b) is not None: Rx[x] = g @ xoay(op['vai_' + b]) @ g.T @ Rx[x]  # nhấc xương đòn theo cánh tay
        dat_Q(n, dict(th, R=Rx), **r_); n.do = do; s.nam_ = {**n.nam('l', (op.get('mo') or {}).get('l', .92)), **n.nam('r', (op.get('mo') or {}).get('r', .92))}
        s.C = v(n.Hd['upperarm_l'] + n.Hd['upperarm_r']) / 2; Q = np.stack([v(n.Q[x].to_matrix()) for x in s.tenx]); D = np.stack([v(n.Hd[x]) for x in s.tenx]); A = np.einsum('ijab,ijb->ija', Q[s.J], s.P0[:, None] - s.H0[s.J]) + D[s.J]; s.V = (A * s.W[..., None]).sum(1); s.VN = np.einsum('iab,ib->ia', Q[s.J[:, 0]], s.N0)
    def P(s, x, y, z): """Điểm theo độ dài tay, gốc giữa hai vai."""; return s.C + s.AL * C_(x, y, z)
    def sau(s, X):
        """Độ hở so với mặt da áo (âm là lọt vào trong) và hướng ra."""
        X = np.atleast_2d(X); d = ((X[:, None] - s.V[None]) ** 2).sum(-1); i = np.argpartition(d, 6, axis=1)[:, :6]; e = X[:, None] - s.V[i]; k = np.sqrt((e ** 2).sum(-1)); m = s.VN[i]; h = (e * m).sum(-1); w = 1 / (k + .01); w /= w.sum(1, keepdims=True); hm = (h * w).sum(1); g = k.min(1); trong = (hm < 0) & (g < .15); return np.where(trong, -g, g), hd.chuan((m * w[..., None]).sum(1).mean(0) + 1e-9) if len(X) == 1 else (m * w[..., None]).sum(1)
    def ghi(s, k, gt): s.so.setdefault(k, []).append(gt)
    def day(s, k, A, B, r=.03, ngang=True, bo=()):
        """Đẩy đoạn A-B ra ngoài thân, trả về vectơ dời đã làm mượt. bo: các khoảng (0..1) không xét."""
        if s.luot: return s.so[k][s.i]
        t = np.linspace(0, 1, 26); t = np.array([q for q in t if not any(a <= q <= b for a, b in bo)]); D = np.zeros(3); s0 = v(A), v(B)
        for _ in range(7):
            X = s0[0] + (s0[1] - s0[0]) * t[:, None] + D; h, m = s.sau(X); th = r - h; k_ = th > .002
            if not k_.any(): break
            j = np.argsort(-th)[:4]; j = j[th[j] > 0]; u = (m[j] * th[j][:, None]).sum(0); 
            if ngang: u[2] *= .25
            u = u / max(np.linalg.norm(u), 1e-6); D = D + u * min(float(th.max()) * 1.05, .10)
        s.ghi(k, D); return D
    # ---- cánh tay
    def _hinh(s, b, P, a, L, u, k, phi, the, psi, Rs=None):
        n, H = s.n, s.H; h0 = hd.chuan(H['middle_01_' + b] - H['hand_' + b]); t0 = v(n.truc_nam[b]); p0 = v(n.long_tay[b]); l0 = t0 if L == 'truc' else p0; R0 = mx(a, u) @ mx(l0, h0).T; R = rot(a, phi) @ R0
        if Rs is not None: R = Rs
        elif L == 'truc': pn = R @ p0; R = np.stack([rot(pn[i], psi[i])[0] @ R[i] for i in range(len(R))]) if len(R) < 400 else np.einsum('iab,ibc->iac', _rotn(pn, psi), R)
        g0 = v(n.diem_nam(b)) - H['hand_' + b]; W = P - R @ g0; S = v(n.Hd['upperarm_' + b]); a1 = np.linalg.norm(H['lowerarm_' + b] - H['upperarm_' + b]); a2 = np.linalg.norm(H['hand_' + b] - H['lowerarm_' + b]); r = W - S; L_ = np.linalg.norm(r, axis=1); vuot = np.maximum(0, L_ - (a1 + a2) * .985); ax = r / L_[:, None]; Lc = np.clip(L_, abs(a1 - a2) + .03, (a1 + a2) * .985); W = S + ax * Lc[:, None]
        kn = v(k, float) - ax * (ax @ v(k, float))[:, None]; kn /= np.linalg.norm(kn, axis=1, keepdims=True); e2 = np.cross(ax, kn); kh = kn * np.cos(the)[:, None] + e2 * np.sin(the)[:, None]; c = (a1 * a1 + Lc * Lc - a2 * a2) / (2 * Lc); rr = np.sqrt(np.maximum(0, a1 * a1 - c * c)); E = S + ax * c[:, None] + kh * rr[:, None]; return R, W, S, E, kh, ax, vuot, (h0, t0, p0)
    def _xoan(s, b, S, E, kh, ax):
        """Độ xoắn của bắp tay quanh trục nó so với xương đòn (độ)."""
        H = s.H; U0 = hd.chuan(H['lowerarm_' + b] - H['upperarm_' + b]); F = E - S; F = F / np.linalg.norm(F, axis=1, keepdims=True); h = np.cross(kh, ax); y = h - F * (F * h).sum(1, keepdims=True); y /= np.linalg.norm(y, axis=1, keepdims=True)
        D = np.stack([F, y, np.cross(F, y)], 2) @ mx(U0, np.cross(U0, C_(0, -1, 0))).T; D = v(s.n.Q['clavicle_' + b].to_matrix()).T @ D; w = 1 + np.trace(D, axis1=1, axis2=2); t = np.stack([D[:, 2, 1] - D[:, 1, 2], D[:, 0, 2] - D[:, 2, 0], D[:, 1, 0] - D[:, 0, 1]], 1) @ U0
        return (np.degrees(2 * np.arctan2(t, w)) + 180) % 360 - 180
    def _khop(s, b, R, S, E, W, kh, ax, goc):
        """Góc gập, lệch, xoắn của cổ tay so với cẳng tay."""
        H = s.H; F0 = hd.chuan(H['hand_' + b] - H['lowerarm_' + b]); U0 = hd.chuan(H['lowerarm_' + b] - H['upperarm_' + b]); hh = np.cross(kh, ax); h0r = np.cross(U0, C_(0, -1, 0)); F = W - E; F /= np.linalg.norm(F, axis=1, keepdims=True); M0 = mx(F0, h0r); y = hh - F * (F * hh).sum(1, keepdims=True); y /= np.linalg.norm(y, axis=1, keepdims=True); M = np.stack([F, y, np.cross(F, y)], 2); qf = M @ M0.T; rel = np.einsum('iba,ibc->iac', qf, R); h0, t0, p0 = goc; w = rel @ h0; gap = np.arcsin(np.clip(w @ p0, -1, 1)); lech = np.arcsin(np.clip(w @ t0, -1, 1)); t_ = rel @ t0; e1 = hd.chuan(t0 - F0 * (F0 @ t0)); e2 = np.cross(F0, e1); xo = np.arctan2(t_ @ e2, t_ @ e1); return gap, lech, xo, qf
    def nam(s, b, P, a, L='truc', u=None, k=None, w=1., wu=.25, wk=.6, thu=False):
        """Đặt bàn tay b nắm tại P (thế giới), trục a (từ ngón trỏ tới ngón út, hoặc hướng lòng bàn tay nếu L='long')."""
        n = s.n; key = 'tay_' + b; P, a = v(P, float), hd.chuan(a); k = v(k if k is not None else ((.55, .25, -.8) if b == 'l' else (-.55, .25, -.8)), float); u = v(u if u is not None else (P - v(n.Hd['upperarm_' + b])), float)
        if abs(hd.chuan(u) @ a) > .97: u = u + C_(.3, -.2, -.5)
        if s.ke is not None and b == 'r':
            if w <= 0: return
            R, k1 = s.ke[s.i][0][None], s.ke[s.i][1]; g = hd.chuan(s.H['middle_01_r'] - s.H['hand_r']), v(n.truc_nam[b]), v(n.long_tay[b])
            _, W, S, E, kh, ax, vuot, _ = s._hinh(b, P, a, L, u, k1, *[np.zeros(1)] * 3, R); gap, lech, xo, _ = s._khop(b, R, S, E, W, kh, ax, g)
            if not s.luot: s.loi.setdefault((s.dt, b), []).append((np.degrees(gap[0]), np.degrees(lech[0]), np.degrees(xo[0]), vuot[0] * 100, s.sau(np.concatenate([E, (E + W) / 2]))[0].min() * 100))
        elif not s.luot:
            if w <= 0: s.ghi(key, [np.nan] * 7); s.ghi('truc_' + b, [np.nan] * 3); s.ghi('vai_' + b, [np.nan] * 3); return
            G = s.luoi_goc(L); phi, the, psi = G; tr = s.truoc.get(b)
            R, W, S, E, kh, ax, vuot, g = s._hinh(b, P, a, L, u, k, phi, the, psi); gap, lech, xo, qf = s._khop(b, R, S, E, W, kh, ax, g); c = (gap / RAD(38)) ** 2 + (gap / RAD(62)) ** 8 + (lech / RAD(20)) ** 2 + (lech / RAD(32)) ** 6 + (xo / RAD(50)) ** 2 + (xo / RAD(82)) ** 8 + (psi / RAD(16)) ** 2 * .5 + wu * (1 - np.cos(phi)) + wk * 2 * (1 - np.cos(the)) + (vuot / .015) ** 2
            if s.xoan_vai: tw = s._xoan(b, S, E, kh, ax); m0, m1 = (25, 95) if thu else (-20, 60); c = c + (np.maximum(0, abs(tw - m0) - m1) / 12) ** 2
            # gập và vặn cổ tay thật (arcsin ở trên không phân biệt tay gập ngược)
            Fc = W - E; Fc /= np.linalg.norm(Fc, axis=1, keepdims=True); tay_ = R @ g[0]; F0 = hd.chuan(s.H['hand_' + b] - s.H['lowerarm_' + b]); bn = np.degrees(np.arccos(np.clip((tay_ * (qf @ hd.chuan(.5 * F0 + .5 * g[0]))).sum(1), -1, 1))); c = c + (np.maximum(0, bn - 35) / 9) ** 2
            if s.xoan_vai and (thu or b == 'r'): c = c + (np.maximum(0, -(Fc @ hd.chuan(u)) - .35) / .15) ** 2  # que đang cầm không đâm vào cẳng tay
            if thu or not s.xoan_vai:
                Qt = np.einsum('iab,icb->iac', R, qf if qf.ndim == 3 else np.broadcast_to(qf, R.shape)); w_ = 1 + np.trace(Qt, axis1=1, axis2=2); t_ = np.stack([Qt[:, 2, 1] - Qt[:, 1, 2], Qt[:, 0, 2] - Qt[:, 2, 0], Qt[:, 1, 0] - Qt[:, 0, 1]], 1)
                tf = (np.degrees(2 * np.arctan2((t_ * Fc).sum(1), w_)) + 180) % 360 - 180; c = c + (np.maximum(0, abs(tf - (30 if thu else 0)) - 75) / 10) ** 2
            the1 = np.unique(the); i0 = [int(np.where((the == t))[0][np.argmin(c[the == t])]) for t in the1]; mid = np.concatenate([E[i0], (E[i0] + W[i0]) / 2]); h = s.sau(mid)[0].reshape(2, -1); pen = (np.maximum(0, .045 - h) / .03) ** 2; c = c + dict_lay(the1, pen.sum(0) * (.7 if s.xoan_vai else 2.5), the)
            if thu:  # chi phí tĩnh theo từng góc khuỷu, cho phần dò đường bên dưới
                i0 = [int(np.where(the == t)[0][np.argmin(c[the == t])]) for t in the1]; return c[i0], R[i0], kh[i0], ax[i0], np.stack([tw[i0], tf[i0]], 1)
            if tr is not None: c = c + 5 * (1 - (np.einsum('iab,ab->i', R, tr[0]) - 1) / 2) + 4 * (1 - kh @ tr[1])
            i = int(np.argmin(c))
            if s.chon is not None: i = s.chon[b].get(s.i, i)
            elif not s.xoan_vai:  # lượt dò: giữ những thế tay khá nhất của khung này cho dò đường
                j = np.argsort(c)[:260]; j = j[c[j] < c[i] + 200]; s.ung.setdefault(b, {})[s.i] = (c[j], R[j], kh[j], np.stack([s._xoan(b, S, E[j], kh[j], ax[j]), tf[j]], 1), j)
            gt = R[i], kh[i]; s.truoc[b] = gt; s.ghi(key, np.r_[q4(R[i]), kh[i]]); s.ghi('truc_' + b, a); s.ghi('vai_' + b, ax[i]); s.loi.setdefault((s.dt, b), []).append((np.degrees(gap[i]), np.degrees(lech[i]), np.degrees(xo[i]), vuot[i] * 100, h.min(0)[np.argmin(abs(the1 - the[i]))] * 100))
        if w <= 0: return
        H = s.H
        if s.ke is not None and b == 'r': pass
        elif s.luot: q = s.so[key][s.i]; R = (xoay_min(s.so['truc_' + b][s.i], a) @ s.B[b][s.i] @ m4(q[:4]))[None]
        else: R, k1 = gt[0][None], gt[1]
        g = hd.chuan(H['middle_01_' + b] - H['hand_' + b]), v(n.truc_nam[b]), v(n.long_tay[b])
        if s.luot and not (s.ke is not None and b == 'r'): x_ = s._hinh(b, P, a, L, u, C_(.3, .4, -.8), *[np.zeros(1)] * 3, R)[5][0]; k1 = xoay_min(s.so['vai_' + b][s.i], x_) @ s.Bv[b][s.i] @ C_(math.cos(q[4]), math.sin(q[4]), 0)
        _, W, S, E, kh, ax, _, _ = s._hinh(b, P, a, L, u, k1, *[np.zeros(1)] * 3, R); _, _, xo, qf = s._khop(b, R, S, E, W, kh, ax, g); U0 = H['lowerarm_' + b] - H['upperarm_' + b]; hh = np.cross(kh[0], ax[0]); qu = Rq(mx(E[0] - S, hh) @ mx(U0, np.cross(U0, C_(0, -1, 0))).T); qf, qh = Rq(qf[0]), Rq(R[0]); s.dat(b, qu, qf, qh, w)
    def dat(s, b, qu, qf, qh, w):
        n = s.n; Q, Hd = n.Q, n.Hd; H = n.H; cu = {x: Q[x].copy() for x in s.con[b]}; f = lambda a, c, t: a.slerp(c if a.dot(c) >= 0 else -c, t)
        Q['upperarm_' + b], Q['lowerarm_' + b], Q['hand_' + b] = f(cu['upperarm_' + b], qu, w), f(cu['lowerarm_' + b], qf, w), f(cu['hand_' + b], qh, w)
        for x in s.con[b]:
            c = n.B[x]['parent']; Hd[x] = Hd[c] + Q[c] @ (H[x] - H[c])
            if x[:-1] in ('upperarm_', 'lowerarm_', 'hand_'): continue
            if '_twist_' in x:
                up = x.startswith('upper'); g, e = ('upperarm_' + b, 'lowerarm_' + b) if up else ('lowerarm_' + b, 'hand_' + b); t = float(np.clip((H[x] - H[g]).length / (H[e] - H[g]).length, .15, .85)); ax = (Q[g] @ (H[e] - H[g])).normalized()
                q0, q1 = (Q[n.B[g]['parent']], Q[g]) if up else (Q[g], Q[e]); d = q1 @ q0.inverted(); gx = 2 * math.atan2(Vector((d.x, d.y, d.z)).dot(ax), d.w); gx = (gx + math.pi) % (2 * math.pi) - math.pi
                if s.lien is not None: tr = s.lien.get(x, gx); gx += 2 * math.pi * round((tr - gx) / (2 * math.pi)); s.lien[x] = gx  # vặn liền mạch, không nhảy vòng
                Q[x] = Quaternion(ax, -gx * (1 - t)) @ Q[g] if up else Quaternion(ax, gx * t) @ Q[g]
            else: q = Q[c].copy(); Q[x] = q @ Quaternion(s.nam_[x][0], RAD(s.nam_[x][1])) if x in s.nam_ else q
    def luoi_goc(s, L):
        K = (L, s.xoan_vai)  # clip nối vòng giữ lưới hẹp như bản đã duyệt
        if K not in s.__dict__.setdefault('_g', {}): p = RAD(np.arange(-180, 180, 12)) if L == 'truc' else RAD(np.arange(-180, 180, 12)); t = RAD(np.arange(-84, 85, 12)); q = RAD(np.arange(-24, 25, 12) if s.xoan_vai else np.arange(-36, 37, 12)) if L == 'truc' else np.zeros(1); s._g[K] = [x.ravel() for x in np.meshgrid(p, t, q, indexing='ij')]
        return s._g[K]
    def lan(s, b, P, h, e0, dich, tu, tudo=False, **k):
        """Góc lăn của bàn tay quanh mũi tên đang cầm. tu=0: đúng góc dich (tay móc dây), tu=1: tự chọn góc ít vặn cổ tay và vai nhất.
        tudo: tay đang trống nên hướng bàn tay cũng được chọn. Lượt dò chỉ chấm điểm, do_duong chọn đường, nam lấy thẳng kết quả."""
        if s.ke is not None: return 0.
        G = np.array([dich]) if tu <= .001 else np.arange(0, 2 * math.pi - .01, RAD(30 if tudo else 15)); le = lambda x: abs((x - dich + math.pi) % (2 * math.pi) - math.pi); X = []; Hs = [(h, 0.)]
        if tudo and tu > .001: Hs += [(rot(rot(h, f)[0] @ e0, t)[0] @ h, t) for t in RAD(np.array([35, 70])) for f in np.arange(4) * math.pi / 2 + (t > 1) * math.pi / 4]
        for h_, t in Hs:
            e_ = xoay_min(h, h_) @ e0
            for x in G: y = s.nam(b, P, rot(h_, x)[0] @ e_, u=h_, thu=True, **k); X.append((y[0] + (le(x) / RAD(25)) ** 2 * (1 - tu) * 3 + (t / RAD(35)) ** 2 * (.3 + 3 * (1 - tu)), *y[1:]))
        s.do_.append([np.concatenate([x[q] for x in X]) for q in range(5)]); return dich
    def chuyen(s, a, b):
        """Giá đổi từ thế tay a sang b giữa hai khung liền nhau: hướng bàn tay, khuỷu, góc vặn bắp và cẳng (không được nhảy qua nửa vòng)."""
        goc = lambda c: np.degrees(np.arccos(np.clip(c, -1, 1))); A = goc((a[1].reshape(-1, 9) @ b[1].reshape(-1, 9).T - 1) / 2); B = goc(a[2] @ b[2].T); T = abs(a[3][:, None] - b[3][None])
        return ((A / 14) ** 2 + (B / 10) ** 2) * .5 + (np.maximum(0, A - 26) / 5) ** 2 + (np.maximum(0, B - 20) / 4) ** 2 + ((np.maximum(0, T - 25) / 8) ** 2).sum(2)
    def do_clip(s, D, vong, neo, dt):
        """Dò đường cho một tay qua cả clip. neo: thế tay lúc đứng, clip đánh và trúng đòn phải bắt đầu, kết thúc ở đó."""
        K = sorted(D); goc = lambda c: np.degrees(np.arccos(np.clip(c, -1, 1))); D = dict(D)
        if neo is not None and not vong:
            wd, wc = s._mep(max(K) + 1, dt)
            for k, w in ((K[0], wd.max()), (K[-1], wc.max())):
                if w > 0: x = D[k]; D[k] = (x[0] + (goc((np.einsum('iab,ab->i', x[1], neo[0]) - 1) / 2) / 15) ** 2 + (goc(x[2] @ neo[1]) / 15) ** 2, *x[1:])
        s0 = int(np.argmin(D[K[0]][0])); F = D[K[0]][0].copy(); T = []
        if vong: F[:] = 1e9; F[s0] = 0
        for x, y in zip(K, K[1:]): C = F[:, None] + s.chuyen(D[x], D[y]); T.append(C.argmin(0)); F = C.min(0) + D[y][0]
        i = int(np.argmin(F + (s.chuyen(D[K[-1]], D[K[0]])[:, s0] if vong else 0))); ra = {K[-1]: int(D[K[-1]][4][i])}
        for y, t in zip(K[-2::-1], T[::-1]): i = int(t[i]); ra[y] = int(D[y][4][i])
        return ra
    def do_duong(s, dau, sg=2.2):
        """Quy hoạch động qua cả vòng: chọn hướng bàn tay và góc khuỷu ở mọi khung sao cho khớp nào cũng trong tầm người thật, không khung nào giật
        và tay không vặn trọn vòng; rồi làm mượt vòng kín."""
        D = s.do_; n = len(D); K = [(dau + i) % n for i in range(n)]; goc = lambda c: np.degrees(np.arccos(np.clip(c, -1, 1)))
        for k in range(n): D[k] = [x[D[k][0] < D[k][0].min() + 150] for x in D[k]]
        s0 = int(np.argmin(D[K[0]][0]))
        def chuyen(a, b):
            A = goc((a[1].reshape(-1, 9) @ b[1].reshape(-1, 9).T - 1) / 2); B = goc(a[2] @ b[2].T); T = abs(a[4][:, None] - b[4][None])
            return ((A / 14) ** 2 + (B / 10) ** 2) * .5 + (np.maximum(0, A - 26) / 5) ** 2 + (np.maximum(0, B - 20) / 4) ** 2 + ((np.maximum(0, T - 25) / 8) ** 2).sum(2)
        F = np.full(len(D[K[0]][0]), 1e9); F[s0] = 0; T = []
        for x, y in zip(K, K[1:]): C = F[:, None] + chuyen(D[x], D[y]); T.append(C.argmin(0)); F = C.min(0) + D[y][0]
        i = int(np.argmin(F + chuyen(D[K[-1]], D[K[0]])[:, s0])); ra = {K[-1]: i}
        for y, t in zip(K[-2::-1], T[::-1]): i = int(t[i]); ra[y] = i
        print('DUONG', ' '.join('%d:%.0f/%.0f/%.0f' % (k, D[k][0][ra[k]], *D[k][4][ra[k]]) for k in range(0, n, 3)))
        Q = lien(np.array([q4(D[k][1][ra[k]]) for k in range(n)])); V = np.array([D[k][2][ra[k]] for k in range(n)]); d_ = -1 if Q[0] @ Q[-1] < 0 else 1; m = 12
        Q = mem(np.concatenate([Q[-m:] * d_, Q, Q[:m] * d_]), sg, False)[m:-m]; V = mem(np.concatenate([V[-m:], V, V[:m]]), sg, False)[m:-m]
        return [(m4(hd.chuan(q)), hd.chuan(x)) for q, x in zip(Q, V)]
    def truot(s, k, b, G, z, a, it=.24, xa=.93):
        """Chỗ tay thứ hai trên cán: trượt về phía tay kia khi quá tầm với. Trả về khoảng cách từ G theo z."""
        if s.luot: return float(s.so[k][s.i])
        S = v(s.n.Hd['upperarm_' + b]); c = a
        while c > it and np.linalg.norm(G + z * c - S) > xa * s.AL: c -= .015
        s.ghi(k, c); return c
    # ---- chạy cả động tác hai lượt: tìm rồi làm mượt
    def chay(s, B, dt, L, vong):
        s.dt = dt; s.so = {}; s.luot = 0; s.lien = None; s.xoan_vai = dt in getattr(B, 'lap', ()); s.truoc = dict(s.__dict__.get('goc_', {})); s.truoc0 = dict(s.truoc)
        s.ke = s.chon = None; s.do_ = []; s.ung = {}
        for l_ in range(2):  # lượt đầu chấm điểm mọi thế tay, dò đường qua cả clip, rồi mới chạy thật
            if l_:
                if s.xoan_vai: s.ke = s.do_duong(int(.7 * len(L)))
                else: s.chon = {b: s.do_clip(D, vong, s.truoc0.get(b), dt) for b, D in s.ung.items()}; s.truoc = dict(s.truoc0)
                s.so = {}; s.loi = {k: x for k, x in s.loi.items() if k[0] != dt}
            for s.i, (th, op) in enumerate(L): s.than(th, op); B.ve(s, s.n, op)
        s.B = {}; s.Bv = {}; dung = dt == 'dung'; m_ = len(L); nho = dict(tay={}, so={})
        for k in list(s.so):
            X = np.array(s.so[k], float); X = np.nan_to_num(X)[np.maximum.accumulate(np.where(~np.isnan(X.reshape(m_, -1)[:, 0]), np.arange(m_), int(np.argmax(~np.isnan(X.reshape(m_, -1)[:, 0])))))]
            if k.startswith('tay_'): s.so[k] = X; continue
            if k.startswith(('truc_', 'vai_')): s.so[k] = X; continue
            Y = mem(X, 4 if vong else 3, vong)
            if dung: nho['so'][k] = Y[0]
            elif not vong and k in s.dau_['so']:
                g = s.dau_['so'][k]; wd, wc = s._mep(m_, dt); sh = (-1, 1) if Y.ndim > 1 else (-1,); Y = Y + wd.reshape(sh) * (g - Y[0]) + wc.reshape(sh) * (g - Y[-1])
            s.so[k] = Y
        for b in 'lr':  # hướng bàn tay tính theo khung trượt dọc cán, nên cán quay nhanh tay vẫn bám
            k = 'tay_' + b
            if k not in s.so or not np.abs(s.so[k]).sum(): continue
            X, A = s.so[k], s.so['truc_' + b]; cu = None if dung else s.dau_['tay'].get(b); B0 = [np.eye(3) if cu is None else xoay_min(cu[0], A[0]) @ cu[1]]
            for i in range(1, m_): B0.append(xoay_min(A[i - 1], A[i]) @ B0[-1])
            if vong: E = xoay_min(A[-1], A[0]) @ B0[-1]; e = Rq(E @ B0[0].T); h = 2 * math.atan2(Vector((e.x, e.y, e.z)).dot(Vector(A[0])), e.w); h = (h + math.pi) % (2 * math.pi) - math.pi; B0 = [rot(A[i], -h * i / m_)[0] @ B0[i] for i in range(m_)]
            if os.environ.get('GO') == dt + b: [print('GO', i, np.round(s.so['vai_' + b][i], 2), np.round(A[i], 2), np.round(X[i], 2)) for i in range(m_)]
            V = s.so['vai_' + b]; g0 = C_(0, 0, -1) - V[0] * -V[0][2]  # khuỷu: góc quanh đường vai tới cổ tay, cũng theo khung trượt
            Bv = [np.stack([hd.chuan(g0), np.cross(V[0], hd.chuan(g0)), V[0]], 1) if cu is None else xoay_min(cu[4], V[0]) @ cu[5]]
            for i in range(1, m_): Bv.append(xoay_min(V[i - 1], V[i]) @ Bv[-1])
            gk = lambda i, k_: math.atan2((Bv[i].T @ k_)[1], (Bv[i].T @ k_)[0]); G = np.unwrap([gk(i, X[i, 4:]) for i in range(m_)])
            if vong: e = Rq(xoay_min(V[-1], V[0]) @ Bv[-1] @ Bv[0].T); h = 2 * math.atan2(Vector((e.x, e.y, e.z)).dot(Vector(V[0])), e.w); h = (h + math.pi) % (2 * math.pi) - math.pi; Bv = [rot(V[i], -h * i / m_)[0] @ Bv[i] for i in range(m_)]; G = np.unwrap([gk(i, X[i, 4:]) for i in range(m_)])
            s.Bv[b] = Bv; Z = lien(np.array([np.r_[q4(B0[i].T @ m4(X[i, :4])), G[i], 0, 0] for i in range(m_)])); sg = 2.2 if s.ke is not None and b == "r" else 5 if vong else 3.5
            if vong and Z[0, :4] @ Z[-1, :4] < 0: Z = mem(Z, sg, False)
            else: Z = mem(Z, sg, vong)
            Z[:, :4] /= np.linalg.norm(Z[:, :4], axis=1, keepdims=True)
            if dung: nho['tay'][b] = (A[0], B0[0], B0[0] @ m4(Z[0, :4]), Z[0, 4:], V[0], Bv[0], Bv[0] @ C_(math.cos(Z[0, 4]), math.sin(Z[0, 4]), 0))
            elif not vong and cu is not None:
                wd, wc = s._mep(m_, dt)
                for i, w_ in ((0, wd), (m_ - 1, wc)): g = np.r_[q4(B0[i].T @ xoay_min(cu[0], A[i]) @ cu[2]), 0, 0, 0]; ang = gk(i, xoay_min(cu[4], V[i]) @ cu[6]); g[4] = ang + 2 * math.pi * round((Z[i, 4] - ang) / (2 * math.pi)); g[:4] *= 1 if g[:4] @ Z[i, :4] >= 0 else -1; Z = Z + w_[:, None] * (g - Z[i])
            s.B[b] = B0; s.so[k] = Z
        if dung: s.dau_ = nho; s.goc_ = {b: (q[2], q[6]) for b, q in nho['tay'].items()}
        s.luot = 1; s.lien = {} if dt in getattr(B, 'lap', ()) else None
        for s.i, (th, op) in enumerate(L): s.than(th, op); M = B.ve(s, s.n, op); ghi_the(s.n); yield s.i, M
    def _mep(s, m, dt):
        """Trọng số nối đầu và cuối động tác vào thế đứng."""
        h = min(16, m // 3); wd = np.clip(1 - np.arange(m) / h, 0, 1); wc = np.clip(1 - (m - 1 - np.arange(m)) / h, 0, 1) * (dt != 'guc'); return wd * wd * (3 - 2 * wd), wc * wc * (3 - 2 * wc)
    def bao(s):
        for (dt, b), X in s.loi.items(): X = np.array(X); print(f'TAY {dt} {b}: gập {abs(X[:, 0]).max():.0f} lệch {abs(X[:, 1]).max():.0f} xoắn {abs(X[:, 2]).max():.0f} quá tầm {X[:, 3].max():.1f}cm khuỷu hở {X[:, 4].min():.1f}cm')
def _rotn(A, g):
    A = A / np.linalg.norm(A, axis=1, keepdims=True); K = np.zeros((len(A), 3, 3)); K[:, 0, 1], K[:, 0, 2], K[:, 1, 0], K[:, 1, 2], K[:, 2, 0], K[:, 2, 1] = -A[:, 2], A[:, 1], A[:, 2], -A[:, 0], -A[:, 1], A[:, 0]; return np.eye(3) + np.sin(g)[:, None, None] * K + (1 - np.cos(g))[:, None, None] * (K @ K)
def dict_lay(k, x, q): return x[np.searchsorted(k, q)]
def ghi_the(n):
    """Đưa hướng và chỗ khớp vào khung xương Blender."""
    pb = n.arm.pose.bones; M = {x: Matrix.Translation(n.Hd[x]) @ (n.Q[x].to_matrix() @ n.nghi[x]).to_4x4() for x in n.thu_tu}
    for x in n.thu_tu:
        c = n.B[x]['parent']; r = n.arm.data.bones[x].matrix_local; pb[x].matrix_basis = (n.arm.data.bones[c].matrix_local.inverted() @ r).inverted() @ (M[c].inverted() @ M[x]) if c else r.inverted() @ M[x]
