"""Bộ cử động lính: đường cong liền mạch theo thời gian, váy mô phỏng thật. PHIM='di:0,1 danh:3' RONG=480"""
from phu_anh import *
from scipy.interpolate import PchipInterpolator as Pc
SO = dict(dung=12, di=16, danh=16, trung=6, guc=11); NHIP = dict(dung=8, di=16, danh=18, trung=18, guc=16)  # số khung, khung/giây
KEYS = ('g', 'cl', 'cr', 'bl', 'br', 'dat', 'kp', 'f', 'cp', 'd', 'ban', 'cam', 'kh', 'nhin', 'zk')
def muot(L, u):
    """Nội suy các thế chính theo thời gian; tay và đầu trễ hơn thân một chút cho có trớn."""
    T = v([a for a, _ in L]); R = {}
    for k in KEYS:
        tre = dict(cp=.012, d=.025, kp=.03, f=.03, zk=.03, nhin=.0).get(k, 0); A = np.stack([q[k].ravel() for _, q in L]); R[k] = Pc(T, A, axis=0)(np.clip(u - tre * (0 < u < 1), T[0], T[-1])).reshape(L[0][1][k].shape)
    return R
def the_chinh(ng):
    B = bo_the(ng); nh = C_(.03, -1)
    for q in B.values(): q.setdefault('nhin', nh); q['g'] = q['g'] + C_([0] * 3, [0] * 3, [0] * 3, [0] * 3, [-9, 0, 0], [-13, 0, 0])
    t = B['thu']; g = B['gio']; b = B['bo']; P = lambda q, **k: dict(q, **k)
    B['da'] = P(t, g=t['g'] + C_([4, 0, 8], [4, 0, 2], [3, 0, 2], [2, 0, 1], [-4, 0, -4], [-3, 0, -4]), dat=t['dat'] + C_(0, .02, -.045), cp=C_(-.55, -.24, ng - .66), d=C_(-.70, -.55, .30))
    B['len'] = P(tron_the(t, g, .5), cp=C_(-.66, -.12, ng - .20), d=C_(-.62, -.10, .78), dat=C_(-.02, .03, -.09)); B['gio2'] = P(g, g=g['g'] + C_([-3, 0, -4], [-4, 0, -2], [-4, 0, -3], [-2, 0, -2], [3, 0, 5], [3, 0, 5]), cp=g['cp'] + C_(-.02, .08, .03), d=C_(-.22, .80, .56), dat=C_(-.02, .05, -.10))
    B['bo2'] = P(b, g=b['g'] + C_([3, 0, 4], [3, 0, 3], [3, 0, 3], [2, 0, 2], [-3, 0, -5], [-3, 0, -5]), cp=b['cp'] + C_(.06, .06, -.09), d=C_(.35, -.88, -.12), dat=b['dat'] + C_(0, -.01, -.025)); B['thu2'] = P(tron_the(b, t, .55), cp=C_(-.42, -.40, ng - .62), d=C_(-.35, -.85, .15))
    # trúng đòn: ngực bật ra sau, chân phải lùi nửa bước, khiên hất lên
    B['giat'] = P(t, g=C_([-13, 5, -24], [-11, 5, -7], [-11, 3, -7], [-8, 0, -4], [10, -4, 10], [10, -6, 12]), dat=C_(-.05, .20, -.10), cl=C_(.35, -.24, 0), cr=C_(-.40, .46, .03), br=C_(-.6, -1, -.85), kp=C_(.50, -.20, ng - .16), f=C_(.65, -1, .35), zk=C_(-.18, .34, 1), cp=C_(-.70, .06, ng - .36), d=C_(-.72, .05, .75))
    B['lui'] = P(tron_the(B['giat'], t, .35), g=C_([3, 2, -18], [4, 0, -4], [4, 0, -4], [4, 0, -2], [4, 0, 6], [5, 0, 7]), dat=C_(-.03, .15, -.15))
    # ngã ngửa
    for k in ('quy', 'do', 'nam'): B[k]['cam'] = B[k]['cam']
    B['nay'] = P(B['nam'], g=B['nam']['g'] + C_([7, 0, 0], [5, 0, 0], [5, 0, 0], [3, 0, 0], [12, 0, 0], [10, 0, 0]), cl=B['nam']['cl'] + C_(0, 0, .10), cr=B['nam']['cr'] + C_(0, 0, .07), dat=B['nam']['dat'] + C_(0, 0, .03), cp=B['nam']['cp'] + C_(0, 0, .07)); return B
def buoc(p, x, g):
    """Một chân theo nhịp p: gót chạm trước, lăn bàn chân, nhấc gót rồi mũi rời đất. Trả về cổ chân (x, y, nhấc) và hướng bàn chân."""
    p = p % 1; ST = .60; L = .62; r0 = math.atan(.42); ab, ha, hb = .16, .07, .05  # cổ chân tới mũi, tới gót
    def mui(y, th): return y + ab * math.cos(th) - ha * math.sin(th) - ab, ha * math.cos(th) + ab * math.sin(th) - ha
    def got(y, th): return y + hb - (hb * math.cos(th) + .09 * math.sin(-th) * -1) * 1., .0 + .05 * math.sin(th)
    if p < ST:
        q = p / ST; y = -.30 + L * q
        if q < .16: th = -math.radians(22) * (1 - q / .16) ** 1.3; z = .05 * math.sin(-th)
        elif q > .55: e = (q - .55) / .45; th = math.radians(46) * e ** 1.7; y, z = mui(y, th)
        else: th, z = 0, 0
    else:
        q = (p - ST) / (1 - ST); y0, z0 = mui(-.30 + L, math.radians(46)); e = q * q * (3 - 2 * q); y = y0 + (-.30 - y0) * (.35 * q + .65 * e); z = z0 * (1 - q) ** 2 + .115 * math.sin(math.pi * q ** .8) + .019 * q ** 2; th = math.radians(np.interp(q, [0, .25, .6, 1], [46, 40, -4, -22]))
    return C_(x, y, z), C_(g, -1, -math.tan(min(r0 + th, 1.35)))
def the_luc(B, ng, dt, u):
    s_ = lambda a, k=1: math.sin(2 * math.pi * k * (u - a)); c_ = lambda a, k=1: math.cos(2 * math.pi * k * (u - a)); T = dict(B['thu'])
    if dt == 'dung':
        h = .5 - .5 * c_(.0); l = s_(.1); T['g'] = T['g'] + C_([.4 * l, 0, 1.2 * l], [-1.2 * h, 0, 0], [-1.8 * h, 0, -.6 * l], [-1.4 * h, 0, -.6 * l], [1.8 * h, 0, 1.5 * s_(.2)], [1.6 * h, 0, 2.5 * s_(.25)]); T['dat'] = T['dat'] + C_(.010 * l, 0, -.008 * h); T['kp'] = T['kp'] + C_(.004 * l, 0, .015 * (.5 - .5 * c_(.06))); T['cp'] = T['cp'] + C_(-.006 * h, .01 * l, .017 * (.5 - .5 * c_(.08))); T['d'] = T['d'] + C_(0, 0, .06 * s_(.15))
    if dt == 'di':  # u=0: gót trái vừa chạm
        T['cl'], T['bl'] = buoc(u, .17, .14); T['cr'], T['br'] = buoc(u + .5, -.17, -.18); q = c_(.02)  # q=1: chân trái trước
        lech = s_(-.02); T['g'] = C_([6, 3.2 * lech, -9 * q], [4, -2.6 * lech, 4.5 * q], [3, -1.4 * lech, 6 * q], [2, 0, 5 * q], [-13, .6 * lech, -3.4 * q], [-17, .4 * lech, -3.0 * q])
        T['dat'] = C_(.028 * lech, -.03, -.066 - .021 * math.cos(4 * math.pi * (u - .05))); a = c_(.07); T['kp'] = C_(.41 - .01 * a, -.40 + .045 * a, ng - .37 + .014 * math.cos(4 * math.pi * (u - .12))); T['f'] = C_(.35 + .06 * a, -1, .05); T['zk'] = C_(.03, .03 + .03 * a, 1)
        b = c_(.05); T['cp'] = C_(-.47 + .02 * b, -.10 - .20 * b, ng - .60 + .045 * (.5 - .5 * math.cos(4 * math.pi * (u - .3))) + .025 * b); T['d'] = C_(-.46, -.66 - .10 * c_(.12), .46 + .12 * c_(.12)); T['kh'] = C_(-.8, .9, -.2); T['nhin'] = C_(0, -1)
    if dt == 'danh': T = muot([(0, B['thu']), (.13, B['da']), (.27, B['len']), (.42, B['gio']), (.52, B['gio2']), (.59, B['giua']), (.655, B['bo']), (.73, B['bo2']), (.86, B['thu2']), (1, B['thu'])], u)
    if dt == 'trung': T = muot([(0, B['thu']), (.24, B['giat']), (.5, B['lui']), (1, B['thu'])], u)
    if dt == 'guc': T = muot([(0, B['giat']), (.20, B['lui']), (.36, B['quy']), (.60, B['do']), (.80, B['nam']), (.88, B['nay']), (1, B['nam'])], u)
    return T
def u_khung(dt, i): return i / SO[dt] if dt in ('dung', 'di', 'danh') else i / SO[dt] + .5 / SO[dt] if dt == 'trung' else i / (SO[dt] - 1)
# ---------- Váy mô phỏng: lưới thô bám hông, va chân, chạm đất ----------
NA, NH = 72, 15
class Vay:
    def __init__(s, n, ten=('vay', 'yem', 'yem.001')):
        s.n = n; s.o = [bpy.data.objects[k] for k in ten if k in bpy.data.objects]; P = lay(s.o[0].data, 'co'); s.cy = (P[:, 1].min() + P[:, 1].max()) / 2; s.z1, s.z0 = P[:, 2].max() - .03, P[:, 2].min() + .004; a, h, r = s.toa(P); R = np.zeros((NA, NH)); i = (a / (2 * np.pi) * NA).round().astype(int) % NA; j = np.clip((h * (NH - 1)).round().astype(int), 0, NH - 1); np.maximum.at(R, (i, j), r)
        for _ in range(6): m = R <= 0; T = np.stack([np.roll(R, 1, 0), np.roll(R, -1, 0), np.c_[R[:, :1], R[:, :-1]], np.c_[R[:, 1:], R[:, -1:]]]); w = T > 0; R = np.where(m, (T * w).sum(0) / np.maximum(w.sum(0), 1), R)
        for _ in range(2): R = (np.roll(R, 1, 0) + 2 * R + np.roll(R, -1, 0)) / 4
        A = np.arange(NA) / NA * 2 * np.pi; Z = s.z1 + (s.z0 - s.z1) * np.linspace(0, 1, NH); s.X0 = np.stack([np.sin(A)[:, None] * R, s.cy - np.cos(A)[:, None] * R, np.tile(Z, (NA, 1))], -1); s.F0 = s.truc(s.X0); s.M = []
        for o in s.o:
            Q = lay(o.data, 'co'); a, h, _ = s.toa(Q); s.M.append((o, Q, a / (2 * np.pi) * NA, np.clip(h, 0, .9999) * (NH - 1))); [o.modifiers.remove(m) for m in list(o.modifiers)]
        s.L = []  # ràng buộc: ngang, dọc, chéo, chống gập
        I = np.arange(NA * NH).reshape(NA, NH)
        for da, dh, k in ((1, 0, 1.), (0, 1, 1.), (1, 1, .5), (-1, 1, .5), (2, 0, .25), (0, 2, .30)):
            J = np.roll(I, -da, 0); A_, B_ = (I[:, :NH - dh].ravel(), J[:, dh:].ravel()); d = np.linalg.norm(s.X0.reshape(-1, 3)[A_] - s.X0.reshape(-1, 3)[B_], axis=1)
            mau_ = ((np.arange(NA)[:, None] // max(abs(da), 1) + 0 * I[:, :NH - dh]) if da else (I[:, :NH - dh] % NH) // max(dh, 1)) % 2
            for c in (0, 1): q = mau_.ravel() == c; s.L.append((A_[q], B_[q], d[q], k))
        s.ghim = np.zeros((NA, NH), bool); s.ghim[:, :2] = True; s.ghim = s.ghim.ravel()
    def toa(s, P): x, y = P[:, 0], P[:, 1] - s.cy; return np.arctan2(x, -y) % (2 * np.pi), np.clip((s.z1 - P[:, 2]) / (s.z1 - s.z0), 0, 1), np.hypot(x, y)
    def truc(s, X): a = np.roll(X, -1, 0) - np.roll(X, 1, 0); b = np.gradient(X, axis=1); a /= np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9); n_ = np.cross(a, b); n_ /= np.maximum(np.linalg.norm(n_, axis=-1, keepdims=True), 1e-9); return np.stack([a, np.cross(n_, a), n_], -1)
    def chay(s, tu, vong, dt, truoc):
        """tu: danh sách (ma trận hông, các khớp chân) theo khung. vong: lặp vòng. Trả về lưới thô ở từng khung."""
        S = max(2, round(.6 / dt / 10 * (60 * dt) ** 0)) if dt > .03 else 3; X0 = s.X0.reshape(-1, 3); n_k = len(tu); ra = [None] * n_k; day = [tu[0]] * int((.6 if vong else .8) / dt) ; chuoi = day + (tu * 3 if vong else tu); moc = lambda M: X0 @ M[:3, :3].T + M[:3, 3]; X = moc(chuoi[0][0]); V = 0 * X; h = dt / S; w = np.where(s.ghim, 0., 1.)
        for k in range(1, len(chuoi) + (1 if vong else 0)):
            A, B = chuoi[k - 1], chuoi[k % len(chuoi)] if k < len(chuoi) else tu[0]
            for q in range(1, S + 1):
                t = q / S; Ma = A[0] * (1 - t) + B[0] * t; J = A[1] * (1 - t) + B[1] * t; G = moc(Ma); cu = X.copy(); V[:, 2] -= 9.8 * h; V *= .988; X = X + V * h * w[:, None]; X[s.ghim] = G[s.ghim]
                X += (G - X) * (np.tile(np.linspace(.10, .004, NH), NA) * w)[:, None]
                for _ in range(7):
                    for a, b, d, kk in s.L:
                        D = X[b] - X[a]; l = np.maximum(np.linalg.norm(D, axis=1), 1e-9); sw = w[a] + w[b]; c = np.where(sw > 0, kk * (l - d) / l / np.maximum(sw, 1), 0)[:, None] * D; X[a] += c * w[a][:, None]; X[b] -= c * w[b][:, None]
                    for i0, i1, r in ((0, 1, .112), (3, 4, .112), (1, 2, .092), (4, 5, .092), (0, 3, .130), (6, 7, .165)):
                        P0, P1 = J[i0], J[i1]; e = P1 - P0; u = np.clip((X - P0) @ e / (e @ e), 0, 1); D = X - P0 - u[:, None] * e; l = np.maximum(np.linalg.norm(D, axis=1), 1e-9); m = (l < r) & (w > 0); X[m] += D[m] / l[m, None] * (r - l[m])[:, None]
                    m = X[:, 2] < .012; X[m, 2] = .012
                V = (X - cu) / h; m = X[:, 2] < .014; V[m] *= .5; sp = np.linalg.norm(V, axis=1); V *= np.minimum(1, 6 / np.maximum(sp, 1e-6))[:, None]
            j = k - len(day)
            if vong: j -= n_k * 2 - 0
            if 0 <= j < n_k: ra[j] = X.reshape(NA, NH, 3).copy()
        if ra[0] is None: ra[0] = moc(tu[0][0]).reshape(NA, NH, 3)
        return ra
    def ap(s, X):
        F = s.truc(X)
        for o, Q, a, h in s.M:
            i0 = np.floor(a).astype(int) % NA; i1 = (i0 + 1) % NA; fa = (a - np.floor(a))[:, None]; j0 = np.floor(h).astype(int); j1 = np.minimum(j0 + 1, NH - 1); fh = (h - j0)[:, None]; bl = lambda Y, k=1: Y[i0, j0] * ((1 - fa) * (1 - fh)).reshape(-1, *[1] * k) + Y[i1, j0] * (fa * (1 - fh)).reshape(-1, *[1] * k) + Y[i0, j1] * ((1 - fa) * fh).reshape(-1, *[1] * k) + Y[i1, j1] * (fa * fh).reshape(-1, *[1] * k)
            D = np.einsum('nji,nj->ni', bl(s.F0, 2), Q - bl(s.X0)); R = bl(X) + np.einsum('nij,nj->ni', bl(F, 2), D); o.data.vertices.foreach_set('co', R.astype('f4').ravel()); o.data.update()
def nho_the(n): return {b.name: b.matrix_basis.copy() for b in n.arm.pose.bones}, dict(n.Hd), dict(n.Q), [(o.location.copy(), o.rotation_mode, o.rotation_quaternion.copy(), o.rotation_euler.copy()) for o in n.do]
def goi_the(n, q):
    for b in n.arm.pose.bones: b.matrix_basis = q[0][b.name]
    n.Hd, n.Q = q[1], q[2]
    for o, (l, m, a, e) in zip(n.do, q[3]): o.location = l; o.rotation_mode = m; o.rotation_quaternion = a; o.rotation_euler = e
    bpy.context.view_layer.update(); getattr(n, 'soi', None) and theo_soi(n)
def chup_xuong(n):
    M = np.array(n.arm.pose.bones['pelvis'].matrix @ n.arm.data.bones['pelvis'].matrix_local.inverted()); J = np.stack([v(n.Hd[k]) for k in ('thigh_l', 'calf_l', 'foot_l', 'thigh_r', 'calf_r', 'foot_r', 'pelvis', 'spine_02')]); return M, J
def anh_game(s, bg):
    """Màu tươi, có viền sáng sau lưng để nổi trên cỏ."""
    anh_sang(s, bg); den((1.0, 1.6, .9), 3.0, (1, .97, .92), .12); den((-1.5, 1.2, .7), 1.8, (.88, .94, 1), .12); [setattr(q.data, 'use_shadow', False) for q, _ in DEN[-2:]]; [setattr(q, 'rotation_euler', (-h_).to_track_quat('-Z', 'Y').to_euler()) for q, h_ in DEN]; bg.inputs[1].default_value = .92
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        t = m.node_tree; b = next((q for q in t.nodes if q.type == 'BSDF_PRINCIPLED'), None)
        if b and b.inputs['Base Color'].is_linked: k = b.inputs['Base Color'].links[0].from_socket; h = t.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = 1.06; h.inputs['Value'].default_value = 1.22; t.links.new(k, h.inputs['Color']); t.links.new(h.outputs[0], b.inputs['Base Color'])
if __name__ == '__main__':
    s, w, bg, n = phu(); s.render.threads_mode = 'FIXED'; s.render.threads = 2; anh_game(s, bg); s.cycles.samples = int(os.environ.get('MAU', 8)); tao_do(n); ng = n.H['upperarm_l'].z; B = the_chinh(ng); V = Vay(n); print('dung', time.time() - t0, flush=True)
    R_ = int(os.environ.get('RONG', '480')); g = math.radians(float(os.environ.get('XOAY', '-35'))); e = math.radians(float(os.environ.get('CAO', '38'))); T_ = Vector((0, .05, .95)); may_(s, T_ + Vector((math.sin(g) * math.cos(e), -math.cos(g) * math.cos(e), math.sin(e))) * 9, T_, 0); s.camera.data.type = 'ORTHO'; s.camera.data.ortho_scale = 3.3; s.render.resolution_x, s.render.resolution_y = R_, int(R_ * 1.2); os.makedirs('/tmp/phim', exist_ok=True)
    for q in os.environ['PHIM'].split():
        dt, ds = q.split(':'); ds = range(SO[dt]) if ds == '*' else list(map(int, ds.split(','))); tu = []; NH_ = []; ti = time.time()
        for i in range(max(ds) + 1 if dt not in ('dung', 'di') else SO[dt]): dat_the(n, the_luc(B, ng, dt, u_khung(dt, i))); tu.append(chup_xuong(n)); NH_.append(nho_the(n))
        t1 = time.time(); X = V.chay(tu, dt in ('dung', 'di'), 1 / NHIP[dt], None); print('THE', round(t1 - ti, 1), 'VAY', round(time.time() - t1, 1), flush=True)
        for i in ds: goi_the(n, NH_[i]); V.ap(X[i]); s.render.filepath = f'/tmp/phim/{dt}_{i}.png'; bpy.ops.render.render(write_still=True); ghi_moc(n, s, dt, i); print('KHUNG', dt, i, round(time.time() - t0, 1), flush=True)
