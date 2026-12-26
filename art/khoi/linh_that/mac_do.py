"""Quần áo, giáp, đồ da cho người thật. Nặn ở tư thế nghỉ rồi gắn xương, nên cử động theo người."""
from da_toc import *
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d, maximum_filter1d
from skimage.measure import marching_cubes
mem = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
class May:
    """Thợ may của một người: đo thân, cắt vải, đính vảy."""
    def __init__(s, n):
        s.n = n; me = bpy.data.meshes.new('do'); F = [[x[0] for x in q] for q in goc()['F']['body']]; i = nhom_dinh('body'); m_ = {a: b for b, a in enumerate(i)}; me.from_pydata(n.P[i].tolist(), [], [[m_[x] for x in q] for q in F]); o = bpy.data.objects.new('do', me); bpy.context.collection.objects.link(o); m = o.modifiers.new('s', 'SUBSURF'); m.levels = 1; d = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; k = len(d.vertices); s.p = np.empty(k * 3, 'f4'); d.vertices.foreach_get('co', s.p); s.p = s.p.reshape(-1, 3).astype(float); s.N = np.empty(k * 3, 'f4'); d.vertices.foreach_get('normal', s.N); s.N = s.N.reshape(-1, 3).astype(float); bpy.data.objects.remove(o)
        t = cKDTree(n.P[i]); e, j = t.query(s.p, 4); w = 1 / (e + 1e-4); s.w = (n.W[i][j] * w[..., None]).sum(1) / w.sum(1, keepdims=True); s.ten = n.ten_x; s.cay = {}
    def ty(s, *ten): return s.w[:, [j for j, n in enumerate(s.ten) if any(n.startswith(t) for t in ten)]].sum(1)
    def cay_(s, ten):
        """Cây tìm gần cho một phần thân: than, tay_l, chan_r, het."""
        if ten not in s.cay:
            k = {'het': lambda: np.ones(len(s.p), bool), 'thanchan': lambda: s.ty('upperarm', 'lowerarm', 'hand', 'index', 'middle', 'ring', 'pinky', 'thumb') < .3, 'than': lambda: s.ty('spine', 'pelvis', 'clavicle', 'neck', 'thigh') > .62, 'mong': lambda: s.ty('pelvis', 'thigh', 'spine') > .6, 'tay': lambda: s.ty(*[f'{a}_{ten[-1]}' for a in ('upperarm', 'lowerarm', 'clavicle', 'hand')]) > .25, 'chan': lambda: s.ty(*[f'{a}_{ten[-1]}' for a in ('thigh', 'calf', 'foot', 'ball')]) > .3}[ten.split('_')[0]](); s.cay[ten] = (cKDTree(s.p[k]), s.p[k], s.N[k])
        return s.cay[ten]
    def sdf(s, P, ten='het', k=6):
        t, p, N = s.cay_(ten); e, j = t.query(P, k); w = 1 / (e + 2e-3) ** 2; q = P[:, None] - p[j]; d = ((q * N[j]).sum(-1) * w).sum(1) / w.sum(1); return np.where(abs(d) > .03, np.sign(d) * e[:, 0], d)
    def nan(s, f, lo, hi, step=.006):
        """Lưới của vùng f(P) < 0."""
        lo, hi = v(lo, float), v(hi, float); n = np.ceil((hi - lo) / step).astype(int) + 1; g = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * step for i in range(3)], indexing='ij'), -1).reshape(-1, 3); d = np.concatenate([f(q) for q in np.array_split(g, max(1, len(g) // 300000))]).reshape(n); d = np.pad(d, 1, constant_values=1.); a, t, _, _ = marching_cubes(d, 0); return (a - 1) * step + lo, t[:, ::-1]
    def vat(s, ten, V_, F, vl, W=None, xuong=None, min_=0, muot=0, W_k=12):
        """Dựng vật. W: trọng số xương (đỉnh × xương); xuong: gắn cứng một xương; để trống thì theo da gần nhất."""
        me = bpy.data.meshes.new(ten); me.from_pydata(v(V_, float).tolist(), [], [list(map(int, q)) for q in F]); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); a = me.attributes.new('nghi', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', v(V_, 'f4').ravel()); me.update(); o = bpy.data.objects.new(ten, me); bpy.context.collection.objects.link(o); o.data.materials.append(vl)
        if muot: m = o.modifiers.new('m', 'SMOOTH'); m.iterations = muot; m.factor = .5
        if xuong: s.n.gan_cung(o, xuong)
        else: s.n.gan(o, s.theo(V_, k=W_k) if W is None else W)
        if min_: m = o.modifiers.new('min', 'SUBSURF'); m.levels = m.render_levels = min_
        return o
    def theo(s, P, ten='het', k=12):
        t, p, _ = s.cay_(ten); e, j = t.query(v(P, float), k); i = getattr(s, '_i_' + ten, None)
        if i is None: i = cKDTree(s.p).query(p)[1]; setattr(s, '_i_' + ten, i)
        w = 1 / (e + .01); return ((s.w[i[j]] * w[..., None]).sum(1) / w.sum(1, keepdims=True)).astype('f4')
    def do_than(s, NZ=90, NA=144):
        """Đo bán kính thân theo góc và độ cao, đã làm phồng chỗ lõm như vải phủ. Góc 0 là trước mặt, tăng về bên trái người."""
        n = s.n; s.z0, s.z1 = n.H['thigh_l'].z - .02, n.H['upperarm_l'].z + .015; s.zz = np.linspace(s.z0, s.z1, NZ); s.aa = np.linspace(0, 2 * np.pi, NA, endpoint=False); s.truc = lambda z: np.interp(z, [n.H['pelvis'].z, n.H['spine_03'].z, n.H['neck_01'].z], [n.H['pelvis'].y - .01, n.H['spine_03'].y - .045, n.H['neck_01'].y - .01]); r = np.linspace(.03, .34, 110); A, Z, R_ = np.meshgrid(s.aa, s.zz, r, indexing='ij'); P = np.stack([np.sin(A) * R_, s.truc(Z) - np.cos(A) * R_, Z], -1).reshape(-1, 3); d = s.sdf(P, 'than', 4).reshape(A.shape); k = np.where((d > 0).any(-1), (d > 0).argmax(-1), 109); k = np.maximum(k, 1); d0, d1 = np.take_along_axis(d, k[..., None] - 1, -1)[..., 0], np.take_along_axis(d, k[..., None], -1)[..., 0]; R1 = r[k - 1] + (r[1] - r[0]) * np.clip(-d0 / np.where(d1 - d0 == 0, 1, d1 - d0), 0, 1); a = maximum_filter1d(R1, 9, axis=0, mode='wrap'); a = gaussian_filter1d(a, 3, axis=0, mode='wrap'); a = gaussian_filter1d(np.maximum(a, R1 + .001), 2., axis=1, mode='nearest'); s.Rd = np.maximum(a, R1)
    def ban(s, a, z):
        """Bán kính thân ở góc a, độ cao z (nội suy)."""
        from scipy.interpolate import RegularGridInterpolator
        if not hasattr(s, '_nk'): s._nk = RegularGridInterpolator((np.r_[s.aa, 2 * np.pi], s.zz), np.r_[s.Rd, s.Rd[:1]])
        q = np.stack(np.broadcast_arrays(np.mod(a, 2 * np.pi), np.clip(z, s.z0, s.z1)), -1); return s._nk(q).reshape(q.shape[:-1])
    def diem(s, a, z, day=0., xoe=0., nep=0., so_nep=9, seed=0, ha=None):
        """Điểm trên lớp áo cách thân day. Dưới hông thì buông xuống, xoè và gợn nếp."""
        a, z = np.broadcast_arrays(v(a, float), v(z, float)); g = RS(seed); ha = s.z0 + .07 if ha is None else ha; x = np.clip(ha - z, 0, None); R_ = s.ban(a, np.maximum(z, ha)); R_ = R_ * 1. + (R_.mean() - R_) * mem(x / .25) * .35; ph = g.uniform(0, 6.28, 3); gap = (np.cos(a * so_nep + ph[0] + .5 * np.sin(2 * a + ph[1])) * .65 + .35 * np.cos(a * (so_nep * 2 - 3) + ph[2])); R_ = R_ + day + xoe * x + nep * gap * np.clip(x / .3, 0, 1.2); return np.stack([np.sin(a) * R_, s.truc(np.maximum(z, ha)) - np.cos(a) * R_, z], -1)
    def W_ao(s, P):
        """Trọng số cho áo buông: trên theo thân, dưới hông chia cho chậu và hai đùi."""
        W = s.theo(P, 'than', 16); j = {n: i for i, n in enumerate(s.ten)}; z = P[:, 2]; ha = s.n.H['thigh_l'].z; t = mem((ha + .02 - z) / .06); u = mem((ha - z) / .34) * .62; b = mem(P[:, 0] / .16 * .5 + .5); V_ = np.zeros_like(W); V_[:, j['pelvis']] = 1 - u; V_[:, j['thigh_l']] = u * b; V_[:, j['thigh_r']] = u * (1 - b); return W * (1 - t[:, None]) + V_ * t[:, None]
    def tam(s, ten, vl, a0, a1, z0, z1, day, na=120, nz=60, bien=None, **k):
        """Một tấm vải hay da quấn quanh thân từ góc a0 tới a1 (độ), cao từ z0 xuống z1, có bề dày. bien(u, w): nhích mép dưới."""
        kin = a1 - a0 >= 359.9; dt = k.pop('dt', .006); thu = k.pop('thu', None); mn = k.pop('min_', 1); U = np.linspace(math.radians(a0), math.radians(a1), na, endpoint=not kin); w = np.linspace(0, 1, nz); Aa, Ww = np.meshgrid(U, w, indexing='ij'); U0 = Aa; Aa = math.pi + (Aa - math.pi) * (thu + (1 - thu) * mem(Ww * 1.6)) if thu else Aa; zz1 = z1 + (bien(Aa) if bien else 0); Z = z0 + (zz1 - z0) * Ww; day_ = day(Aa, Ww) if callable(day) else day
        ngoai = s.diem(Aa, Z, day_, **k); trong = s.diem(Aa, Z, day_ - dt, **k); m = na * nz; I = np.arange(m).reshape(na, nz); B = np.roll(I, -1, 0) if kin else I[1:]; I_ = I if kin else I[:-1]; F = np.stack([I_[:, :-1], I_[:, 1:], B[:, 1:], B[:, :-1]], -1).reshape(-1, 4); F = np.r_[F, F[:, ::-1] + m]
        for c in (0, -1): x = np.stack([I_[:, c], B[:, c], B[:, c] + m, I_[:, c] + m], -1); F = np.r_[F, x if c == 0 else x[:, ::-1]]
        if not kin:
            for c in (0, -1): x = np.stack([I[c, :-1], I[c, 1:], I[c, 1:] + m, I[c, :-1] + m], -1); F = np.r_[F, x[:, ::-1] if c == 0 else x]
        P = np.r_[ngoai.reshape(-1, 3), trong.reshape(-1, 3)]; o = s.vat(ten, P, F, vl, s.W_ao(P), min_=mn); o['tam'] = [na, nz, int(kin)]; at = o.data.attributes.new('mep', 'FLOAT', 'POINT'); L = np.minimum(Ww * abs(z1 - z0), (1 - Ww) * abs(z1 - z0)) if not kin else (1 - Ww) * abs(z1 - z0); L = np.minimum(L, np.minimum(U0 - U[0], U[-1] - U0) * .16) if not kin else L; at.data.foreach_set('value', np.tile(L.ravel(), 2).astype('f4')); return o
    def day_(s, ten, L, r, vl, xuong=None, ten_cay='het', M=10, kin=False, xoan=0):
        """Dây hoặc ống tròn theo đường L."""
        L = v(L, float); k = len(L); T = np.gradient(L, axis=0) if not kin else np.roll(L, -1, 0) - np.roll(L, 1, 0); T /= np.linalg.norm(T, axis=1, keepdims=True); u = v([0, 0, 1.]) if abs(T[0, 2]) < .8 else v([0, 1., 0]); Us = []
        for t in T: u = u - t * (u @ t); u = u / np.linalg.norm(u); Us.append(u)
        Us = v(Us); B = np.cross(T, Us); a = np.linspace(0, 2 * np.pi, M, endpoint=False); r = np.broadcast_to(r, k); P = L[:, None] + r[:, None, None] * (np.cos(a)[None, :, None] * Us[:, None] + np.sin(a)[None, :, None] * B[:, None]); I = np.arange(k * M).reshape(k, M); J = np.roll(I, -1, 1); F = np.stack([I[:-1], J[:-1], J[1:], I[1:]], -1).reshape(-1, 4).tolist(); F += np.stack([I[-1], J[-1], J[0], I[0]], -1).tolist() if kin else [I[0][::-1].tolist(), I[-1].tolist()]; P = P.reshape(-1, 3); return s.vat(ten, P, F, vl, None if xuong else s.theo(P, ten_cay), xuong)
    def vay(s, ten, C, N, U, rong, cao, vl, W, day=.0045, tron=1., nghieng=14, le=None):
        """Đính vảy: C tâm, N hướng ra, U hướng lên (nhiều hàng). Mỗi vảy phồng nhẹ, vát mép, gối lên hàng dưới."""
        n = len(C); N = N / np.linalg.norm(N, axis=1, keepdims=True); U = U - (U * N).sum(1, keepdims=True) * N; U /= np.linalg.norm(U, axis=1, keepdims=True); a = math.radians(nghieng); U, N = U * math.cos(a) - N * math.sin(a) * -1, N * math.cos(a) - U * math.sin(a) * 1; U /= np.linalg.norm(U, axis=1, keepdims=True); N = N - (N * U).sum(1, keepdims=True) * U; N /= np.linalg.norm(N, axis=1, keepdims=True); X = np.cross(U, N); M = 16; t = np.linspace(0, 2 * np.pi, M, endpoint=False); x, y = np.sin(t), np.cos(t); e = 2.6; x, y = np.sign(x) * abs(x) ** (2 / e), np.where(y > 0, np.sign(y) * abs(y) ** (2 / 4.), y * tron)
        vong = [(1., 0.), (1., .45), (.86, .95), (.45, 1.25)]; H = [np.c_[x * k * rong / 2, y * k * cao / 2, np.full(M, h * day)] for k, h in vong]; H = np.r_[tuple(H)]; H = np.r_[H, [[0, 0, 1.35 * day]]]; m = len(H); P = C[:, None] + H[None, :, 0:1] * X[:, None] + H[None, :, 1:2] * U[:, None] + H[None, :, 2:3] * N[:, None]; F = [[k * M + i, k * M + (i + 1) % M, (k + 1) * M + (i + 1) % M, (k + 1) * M + i] for k in range(3) for i in range(M)] + [[3 * M + i, 3 * M + (i + 1) % M, m - 1] for i in range(M)] + [list(range(M))[::-1]]; F = [[x + b * m for x in q] for b in range(n) for q in F]; P = P.reshape(-1, 3); o = s.vat(ten, P, F, vl, np.repeat(W, m, 0)); at = o.data.attributes.new('le', 'FLOAT', 'POINT'); at.data.foreach_set('value', np.repeat(RS(3).uniform(size=n) if le is None else v(le, float), m).astype('f4')); return o
# ---------- Vật liệu ----------
PHE = [None]
def vl_phe(N, w=None): N.phe = w; return tuple(hx(PHE[0] or '#c9c9ce'))
def nep_vai(A, w, sau=.02, seed=1, day=(3, 5, 8, 13), xien=1.6):
    """Nếp vải rủ không đều: vài nếp to, nhiều nếp nhỏ, sống nhọn, càng xuống càng sâu."""
    g = RS(seed); y = 0; k0 = 0
    for k in day: a = g.uniform(.6, 1) / k ** .55; f = k * A + g.uniform(0, 6.28) + xien * g.uniform(-1, 1) * w + .8 * np.sin(2 * A + g.uniform(0, 6.28)) + .35 * np.sin(5 * w + g.uniform(0, 6.28)); y = y + a * (np.cos(f) * .5 + .5) ** 1.7; k0 += a
    return sau * y / k0 * np.clip(w, 0, 1) ** .55
def cu_ky(N, c, h, p, ban=(.10, .065, .04), mon=None, manh=.75, tam=.045):
    """Dùng lâu ngày: bụi đất đọng ở khe, cạnh lồi mòn sáng, vệt bẩn loang."""
    khe = N.nut('AmbientOcclusion', 'AO', {'Distance': tam}); n = N.on(p, 26, 6); k = N.tinh('ADD', khe, N.tinh('MULTIPLY', N.tinh('SUBTRACT', n, .5), .7)); c = N.tron(N.ti(k, .35, .92, manh, 0), c, N.tron(.78, c, ban))
    if mon: g = N.nut('AmbientOcclusion', 'AO', {'Distance': .010}, inside=True); w = N.ti(N.tinh('ADD', g, N.tinh('MULTIPLY', N.tinh('SUBTRACT', N.on(p, 70, 5), .5), 1.1)), .25, .75, .8, 0); c = N.tron(w, c, mon)
    return c
def vl_vai(mau, det=520, vien=None, phe=False, nham=.92, nhau=.35):
    """Vải dệt thô: thấy sợi ngang dọc, bạc màu, gấu lấm đất. vien: (màu, rộng) viền ở mép."""
    N = Nut('vai', Roughness=nham); p = N.tt('nghi'); goc_ = hx(mau) if not phe else v(vl_phe(N)); c = tuple(goc_); M = N.tinh
    big = N.on(p, 9, 6); c = N.tron(N.ti(big, .35, .68, 0, .55), c, tuple(np.clip(goc_ * [.60, .58, .70], 0, 1))); c = N.tron(N.ti(N.on(p, 17, 5), .52, .72, 0, .16), c, tuple(np.clip(goc_ * .6 + .2, 0, 1)))
    if vien: e = N.tt('mep', 'Fac'); w = M('LESS_THAN', M('ADD', e, M('MULTIPLY', M('SUBTRACT', N.on(p, 60, 3), .5), .006)), vien[1]); c = N.tron(w, c, tuple(hx(vien[0])))
    q = N.t.nodes.new('ShaderNodeSeparateXYZ'); N.dat(0, p, q); g = M('ARCTAN2', q.outputs[0], q.outputs[1]); L = N.on(p, 40, 3); f1 = M('SINE', M('ADD', M('MULTIPLY', q.outputs[2], 2100.), M('MULTIPLY', L, 9.))); f2 = M('SINE', M('ADD', M('MULTIPLY', g, 330.), M('MULTIPLY', L, 9.))); det_ = M('MULTIPLY', f1, f2); soi = N.on(p, 260, 3, (1, 1, .16)); c = N.tron(N.ti(det_, -.9, .9, .30, 0), c, N.tron(1., c, (.45, .43, .45), 'MULTIPLY')); c = N.tron(N.ti(soi, .35, .7, .28, 0), c, N.tron(1., c, (.6, .58, .56), 'MULTIPLY'))
    h = N.go(det_, .45, .0014); h = N.go(N.on(p, 34, 6, (1, 1, .35)), .5, .012, h)
    if vien: h = N.go(w, .8, .004, h); c = N.tron(N.ti(M('MULTIPLY', f2, w), .3, .9, 0, .35), c, (.20, .10, .05))
    c = cu_ky(N, c, h, p, manh=.55); z = M('ADD', q.outputs[2], M('MULTIPLY', M('SUBTRACT', N.on(p, 14, 6), .5), .34)); c = N.tron(N.ti(z, .42, .66, .6, 0), c, (.16, .10, .06))
    N.dat('Base Color', c).dat('Normal', h).dat('Sheen Weight', .12).dat('Sheen Roughness', .6).dat('Specular IOR Level', .15); return N.m
def vl_da(mau, nham=.5, theo_le=None, vien=None, son=None, chi=False, mon=True):
    """Da thuộc cũ: vân da, xước, mép mòn, vết ố, đường khâu chạy dọc mép."""
    N = Nut('dathuoc', Roughness=nham); p = N.tt('nghi'); M = N.tinh; c = tuple(hx(mau))
    if theo_le: c = N.tron(N.tt('le', 'Fac'), c, tuple(hx(theo_le)))
    if son: c = N.tron(N.tt('son', 'Fac'), c, tuple(hx(son)))
    big = N.on(p, 7, 7); vua = N.on(p, 32, 6); c = N.tron(N.ti(big, .36, .66, 0, .6), c, N.tron(1., c, (.45, .32, .30), 'MULTIPLY')); c = N.tron(N.ti(vua, .5, .72, 0, .5), c, N.tron(.4, c, (.62, .36, .18)))
    x1 = N.on(p, 55, 3, (1, .5, .05)); x2 = N.on(p, 48, 3, (.06, .4, 1)); xuoc = M('MAXIMUM', N.ti(x1, .655, .685), N.ti(x2, .665, .69)); xuoc = M('MULTIPLY', xuoc, N.ti(vua, .42, .56)); c = N.tron(M('MULTIPLY', xuoc, .6), c, N.tron(.55, c, (.78, .55, .34)))
    van = N.nut('TexVoronoi', 0, {'Vector': p, 'Scale': 230.}); h = N.go(van, .35, .0016); h = N.go(vua, .35, .006, h); h = N.go(big, .5, .016, h); h = N.go(xuoc, -.5, .002, h)
    if vien or chi: e = N.tt('mep', 'Fac')
    if vien: w = M('LESS_THAN', e, vien[1]); c = N.tron(w, c, tuple(hx(vien[0]))); h = N.go(w, .8, .005, h)
    if chi: q = N.t.nodes.new('ShaderNodeSeparateXYZ'); N.dat(0, p, q); d = M('ABSOLUTE', M('SUBTRACT', e, .013)); g = M('MULTIPLY', M('ARCTAN2', q.outputs[0], M('MULTIPLY', q.outputs[1], -1.)), 62.); k = M('MULTIPLY', N.ti(d, .0010, .0021, 1, 0), N.ti(M('SINE', g), -.45, -.2)); r_ = N.ti(d, .002, .0055, 1, 0); c = N.tron(M('MULTIPLY', r_, .5), c, N.tron(1., c, (.3, .24, .2), 'MULTIPLY')); c = N.tron(k, c, tuple(hx('#d9bf90'))); h = N.go(r_, -.6, .003, h); h = N.go(k, 1., .003, h)
    c = cu_ky(N, c, h, p, mon=tuple(np.clip(hx(mau) * 1.6 + [.07, .045, .025], 0, 1)) if mon else None)
    N.dat('Base Color', c).dat('Normal', h).dat('Roughness', M('ADD', N.ti(vua, .3, .7, nham - .22, nham + .10), M('MULTIPLY', van, .1))).dat('Specular IOR Level', .5); return N.m
def vl_thung(mau='#a88a5e'):
    """Dây gân, dây gai bện: sợi xoắn, sẫm ở rãnh."""
    N = Nut('thung', Roughness=.9); p = N.tt('nghi'); M = N.tinh; q = N.t.nodes.new('ShaderNodeSeparateXYZ'); N.dat(0, p, q); s = M('SINE', M('ADD', M('MULTIPLY', M('ADD', M('ADD', q.outputs[0], q.outputs[1]), M('MULTIPLY', q.outputs[2], 1.6)), 900.), M('MULTIPLY', N.on(p, 30, 2), 6.))); b = N.on(p, 40, 5); c = N.tron(N.ti(b, .3, .7), tuple(hx(mau) * .55), tuple(hx(mau) * 1.15)); c = N.tron(N.ti(s, -.9, .3, .75, 0), c, N.tron(1., c, (.35, .27, .2), 'MULTIPLY')); h = N.go(s, .9, .002); c = cu_ky(N, c, h, p, manh=.9, tam=.02); N.dat('Base Color', c).dat('Normal', h).dat('Specular IOR Level', .2); return N.m
def vl_xuong(mau='#e6d6b4', nham=.42, theo_le=None):
    """Xương, ngà: thớ dọc, ố vàng, khe nâu, nứt chân chim."""
    N = Nut('xuong', Roughness=nham); p = N.tt('nghi'); M = N.tinh; c = tuple(hx(mau)); c = N.tron(N.tt('le', 'Fac'), c, tuple(hx(theo_le))) if theo_le else c; big = N.on(p, 24, 6, (1, 1, .4)); c = N.tron(N.ti(big, .38, .66, 0, .75), c, N.tron(1., c, (.66, .46, .28), 'MULTIPLY')); tho = N.on(p, 210, 4, (1, 1, .10)); c = N.tron(N.ti(tho, .35, .6, .4, 0), c, N.tron(1., c, (.5, .36, .24), 'MULTIPLY')); nut = N.nut('TexVoronoi', 0, {'Vector': N.nut('Mapping', 0, {'Vector': p, 'Scale': (1, 1, .35)}), 'Scale': 75.}, feature='DISTANCE_TO_EDGE'); nu = M('MULTIPLY', N.ti(nut, .0, .035, 1, 0), N.ti(big, .5, .6)); c = N.tron(M('MULTIPLY', nu, .65), c, (.12, .07, .04))
    h = N.go(tho, .3, .0015); h = N.go(nu, -.6, .002, h); h = N.go(big, .3, .005, h); c = cu_ky(N, c, h, p, ban=(.13, .075, .04), manh=.9, tam=.022); N.dat('Base Color', c).dat('Normal', h).dat('Roughness', N.ti(big, .3, .7, nham - .12, nham + .2)).dat('Specular IOR Level', .45); return N.m
def vl_go(mau='#8a5a34'):
    N = Nut('go', Roughness=.6); p = N.tt('nghi'); g = N.on(p, 75, 7, (1, 1, .05)); c = N.tron(N.ti(g, .36, .62), tuple(hx(mau) * .32), tuple(np.clip(hx(mau) * 1.45, 0, 1))); b = N.on(p, 12, 5); c = N.tron(N.ti(b, .4, .7, 0, .6), c, N.tron(1., c, (.42, .34, .3), 'MULTIPLY')); h = N.go(g, .8, .005); c = cu_ky(N, c, h, p, mon=tuple(hx('#c79a68'))); N.dat('Base Color', c).dat('Normal', h).dat('Roughness', N.ti(g, .3, .7, .75, .45)); return N.m
class Ong:
    """Đo một đoạn tay hay chân thành ống: bán kính theo góc và theo chiều dài, để mặc tay áo, bao tay, ống ủng."""
    def __init__(s, may, cay, A, B, truoc=(0, -1, 0), nt=40, na=48, t0=-.1, t1=1.1, phong=5):
        s.may = may; s.A, s.B = v(A, float), v(B, float); s.cay = cay; d = s.B - s.A; s.L = np.linalg.norm(d); s.d = d / s.L; f = v(truoc, float); f -= s.d * (f @ s.d); s.f = f / np.linalg.norm(f); s.g = np.cross(s.d, s.f); s.tt = np.linspace(t0, t1, nt); s.aa = np.linspace(0, 2 * np.pi, na, endpoint=False); r = np.linspace(.008, .16, 60); A_, T_, R_ = np.meshgrid(s.aa, s.tt, r, indexing='ij'); P = s.A + s.d * (T_ * s.L)[..., None] + R_[..., None] * (np.cos(A_)[..., None] * s.f + np.sin(A_)[..., None] * s.g); q = may.sdf(P.reshape(-1, 3), cay, 4).reshape(A_.shape); k = np.where((q > 0).any(-1), (q > 0).argmax(-1), 59); R1 = r[k]; R1 = np.minimum(R1, 1.32 * np.median(R1, axis=0, keepdims=True)) if cay.startswith('chan') else R1; R1 = np.maximum(gaussian_filter1d(maximum_filter1d(R1, phong, axis=0, mode='wrap'), 2, axis=0, mode='wrap'), 0); s.R = gaussian_filter1d(R1, 1.2, axis=1, mode='nearest')
    def diem(s, a, t, day=0.):
        from scipy.interpolate import RegularGridInterpolator
        if not hasattr(s, '_k'): s._k = RegularGridInterpolator((np.r_[s.aa, 2 * np.pi], s.tt), np.r_[s.R, s.R[:1]])
        a, t = np.broadcast_arrays(v(a, float), v(t, float)); R_ = s._k(np.stack([np.mod(a, 2 * np.pi), np.clip(t, s.tt[0], s.tt[-1])], -1)) + day; return s.A + s.d * (t * s.L)[..., None] + R_[..., None] * (np.cos(a)[..., None] * s.f + np.sin(a)[..., None] * s.g)
    def ao(s, ten, vl, t0, t1, day, dt=.005, na=56, nt=40, min_=1, a0=0, a1=360, nep=0., so=7, seed=1):
        kin = a1 - a0 >= 359.9; U = np.linspace(math.radians(a0), math.radians(a1), na, endpoint=not kin); w = np.linspace(0, 1, nt); Aa, Ww = np.meshgrid(U, w, indexing='ij'); T = t0 + (t1 - t0) * Ww; g = RS(seed).uniform(0, 6.28, 4); dd = (day(Aa, Ww) if callable(day) else day) + nep * (np.sin(Ww * so * 6.28 + 1.3 * np.sin(Aa + g[0]) + g[1]) * .7 + .4 * np.sin(Ww * so * 10 - 1.6 * np.sin(Aa * 2 + g[2]) + g[3])); P = np.r_[s.diem(Aa, T, dd).reshape(-1, 3), s.diem(Aa, T, dd - dt).reshape(-1, 3)]; m = na * nt; I = np.arange(m).reshape(na, nt); B = np.roll(I, -1, 0) if kin else I[1:]; I_ = I if kin else I[:-1]; F = np.stack([I_[:, :-1], B[:, :-1], B[:, 1:], I_[:, 1:]], -1).reshape(-1, 4); F = np.r_[F, F[:, ::-1] + m]
        for c in (0, -1): x = np.stack([I_[:, c], I_[:, c] + m, B[:, c] + m, B[:, c]], -1); F = np.r_[F, x if c == 0 else x[:, ::-1]]
        if not kin:
            for c in (0, -1): x = np.stack([I[c, :-1], I[c, 1:], I[c, 1:] + m, I[c, :-1] + m], -1); F = np.r_[F, x if c == 0 else x[:, ::-1]]
        o = s.may.vat(ten, P, F, vl, s.may.theo(P, s.cay, 10), min_=min_); L = np.minimum(Ww, 1 - Ww) * abs(t1 - t0) * s.L; L = L if kin else np.minimum(L, np.minimum(Aa - U[0], U[-1] - Aa) * .06); o.data.attributes.new('mep', 'FLOAT', 'POINT').data.foreach_set('value', np.tile(L.ravel(), 2).astype('f4')); return o
    def quan(s, ten, vl, t0, t1, vong, r, day=.004, cheo=False):
        a = np.linspace(0, 2 * np.pi * vong, int(vong * 28)); t = np.linspace(t0, t1, len(a)); return s.may.day_(ten, s.diem(-a if cheo else a, t, day), r, vl, ten_cay=s.cay)
def long_khoi(may, vung, so, dai, r, huong, mau, seed=5, min_=.0045, day=.012, xoan=.05, lot=.01, det=.7, sang=None, ngon=None, lang=1):
    """Lông thú nặn khối, mọc trên thân, gắn mềm theo da."""
    n = may.n; Q = moc_toc(n, vung, so, dai, huong, xoan=xoan, cung=.75, day=day, nang=.5, k=8, seed=seed, xuong='', tra=True, tan=.25); s0 = n.gan_cung; n.gan_cung = lambda o, x: o; o = khoi_toc(n, [(Q, r * .62, det)], mau, (vung, lot), min_=min_, lang=lang, bac=sang, ranh=1.6); n.gan_cung = s0; P = np.empty(len(o.data.vertices) * 3, 'f4'); o.data.vertices.foreach_get('co', P); n.gan(o, may.theo(P.reshape(-1, 3), k=12)); from soi import con, soi_luoi, vl_soi; C = con(Q, 34, r * 1.25, .22, (.75, 1.25), .003); e = soi_luoi('soilong', C, .00075, vl_soi(mau, ngon or mau, .7)); n.gan(e, np.repeat(may.theo(C[:, 0], k=12), C.shape[1] * 3, 0)); return o
