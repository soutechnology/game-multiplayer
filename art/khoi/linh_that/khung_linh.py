"""Khung chung cho mọi loại lính dựng từ người thật: đầu tóc, đồ mặc cơ bản, đồ cầm, ánh sáng, chụp thử."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mac_do import *; from soi import *; import thu2; from vach_da import giay
RA = os.environ.get('RA', '/tmp'); up = v([0, 0, 1.])
# ---------- Đầu ----------
def mat_nguoi(n): return BVHTree.FromPolygons(n.P.tolist(), [[y[0] for y in q] for q in goc()['F']['body']])
def phu(n, Q, R, so, mau, ngon, r=.00034, tum=.35, dai=(.75, 1.1), roi=.0008, bac=None, seed=3): return n.gan_cung(soi_luoi('soi', con(Q, so, R, tum, dai, roi, seed), r, vl_soi(mau, ngon), bac), 'head')
def toc(n, kieu, mau='#33211a', ngon='#6a4128', tran=.054, bac=None, dai=1., sua=None, seed=1):
    """bui, duoi (cột đuôi), xoan (xoăn ngắn), dung (dựng ngược), chai (chải ngược, dài sau gáy), dai (hai đốt bện), mao (mào giữa đầu)."""
    M = n.moc; e = M['mat']; T = n.tam_dau; V0 = vung_dau(n, tran); V_ = (lambda P, N: V0(P, N) * sua(P)) if sua else V0; mang = (V_, .0045)
    k = dict(tra=True, tan=.02, nang=0, seed=seed)
    if kieu in ('bui', 'duoi', 'mao'):
        B = T + {'bui': [0, .072, .082], 'duoi': [0, .105, .050], 'mao': [0, .11, .02]}[kieu]; d = lambda f: (lambda P: np.linalg.norm(P - B, axis=1) * f); h = lambda P, N: B - P + N * 0.
        Q = moc_toc(n, V_, 260, d(1.1), h, xoan=.012, cung=1., day=.007, k=10, **k); Q2 = moc_toc(n, V_, 900, d(1.06), h, xoan=.01, cung=1., day=.0085, k=12, **{**k, 'seed': seed + 5}); khoi_toc(n, [(Q, .0085, .72)], mau, mang, bac=bac, min_=.0019, lang=2, goc_=.3); phu(n, Q2, .0042, 14, mau, ngon, tum=.5, roi=.0005, bac=bac)
        if kieu == 'bui': bui(n, B + [0, .016, .012], .030, mau)
        else:
            g = RS(seed); t = np.linspace(0, 1, 16)[:, None]; L = []
            for i in range(26): a = g.uniform(0, 6.28); r = .018 * g.uniform(.2, 1) ** .5; o = v([math.cos(a) * r, 0, math.sin(a) * r]); s = .5 + 1.2 * np.sin(t * 3.1) ** .8; L.append(B + o * s + [0, .012, .006] + np.c_[.012 * np.sin(t * 5 + a), .075 * np.sin(np.clip(t * 2.2, 0, 1.57)) - .03 * t, .018 * np.sin(t * 3) - .30 * dai * t ** 1.35])
            L = v(L); khoi_toc(n, [(L, .0075, .8)], mau, min_=.0021, lang=2, goc_=.8); phu(n, L, .010, 34, mau, ngon, tum=.45, dai=(.8, 1.08)); m = np.linspace(0, 2 * np.pi, 20)
        return B
    if kieu == 'xoan':
        ds = moc_toc(n, V_, 900, lambda P: np.full(len(P), .034 * dai), lambda P, N: N + [0, .1, .1], xoan=.9, cung=.7, day=.010, k=10, **{**k, 'tan': .5}); khoi_toc(n, [(ds, .0052, .9)], mau, (V_, .012), bac=bac, min_=.0018, lang=1, goc_=.6); phu(n, ds, .0052, 26, mau, ngon, tum=.7, roi=.003, bac=bac); return
    if kieu == 'dung':
        ds = moc_toc(n, V_, 420, lambda P: .075 * dai * (1 + .5 * np.clip((P[:, 2] - e[2]) / .1, 0, 1)), lambda P, N: N * [1.2, 1, .6] + [0, .55, .55], xoan=.16, cung=.9, day=.02, k=10, **{**k, 'tan': .4}); khoi_toc(n, [(ds, .0048, .7)], mau, (V_, .006), bac=bac, min_=.0018, lang=1, goc_=.6); phu(n, ds, .0095, 40, mau, ngon, tum=.22, dai=(.7, 1.25), roi=.004, bac=bac); return
    if kieu == 'chai':
        h = lambda P, N: np.c_[P[:, 0] * 2.2, 0 * P[:, 0] + .8, -.10 - 1.1 * np.clip((P[:, 1] - T[1] + .02) / .06, 0, 1)] + N * .12
        ds = moc_toc(n, V_, 520, lambda P: (.15 + .05 * np.clip((P[:, 1] - T[1]) / .05, -1, 1)) * dai, h, xoan=.05, cung=.95, day=.014, k=12, **{**k, 'tan': .08, 'nang': .3}); khoi_toc(n, [(ds, .0060, .7)], mau, (V_, .006), bac=bac, min_=.0019, lang=2, goc_=.3); phu(n, ds, .0078, 30, mau, ngon, tum=.3, dai=(.8, 1.18), roi=.0018, bac=bac); return
def rau(n, kieu, mau='#33211a', ngon='#7d4a2a', bac=None, dai=1.):
    """ria, de (chòm cằm và ria), quai (quai nón ngắn), bac (dài xoã)."""
    M = n.moc; m, C, e = M['mieng'], M['cam'], M['mat']; bv = mat_nguoi(n); R0 = vung_rau(n, 1.1, 0., 0.); mep = []
    for k in (1, -1):
        for a in range(5):
            L = []
            for t in np.linspace(0, 1, 9): x = k * (.003 + t * .038); z = m[2] + .0145 - .0018 * a - .002 * t - .026 * t ** 2.2; h = bv.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0))); L.append(v(h[0]) - [0, .0035, 0])
            mep.append(L)
    mep = v(mep); khoi_toc(n, [(mep, .0046, .8)], mau, min_=.0016, bac=bac, lang=2, goc_=.15); phu(n, mep, .0050, 46, mau, ngon, tum=.3, dai=(.85, 1.12), roi=.0006, bac=bac)
    if kieu == 'ria': return
    R_ = (lambda P, N: R0(P, N) * (abs(P[:, 0]) < .030) * (P[:, 2] < m[2] - .012)) if kieu == 'de' else R0
    dich = C + [0, -.014, {'de': -.075, 'quai': -.045, 'bac': -.16}[kieu] * dai]; f = {'de': .85, 'quai': .42, 'bac': .95}[kieu]
    d = lambda P: f * np.interp(abs(P[:, 0]), [0, .03, .05, .07], [1, .92, .62, .40]) * np.linalg.norm(P - dich, axis=1)
    def h(P, N): H = dich - P; H /= np.linalg.norm(H, axis=1, keepdims=True); return H * [.9, 1, 1.] + N * .16 + np.c_[.12 * np.sin(P[:, 2] * 160 + P[:, 0] * 60), 0 * P[:, 0], 0 * P[:, 0]]
    so = 110 if kieu == 'de' else 300; Q = moc_toc(n, R_, so, d, h, xoan=.08, cung=.95, day=.009, nang=.15, k=11, tra=True, tan=.12, seed=4); khoi_toc(n, [(Q, .0046, .65)], mau, (R_, .004), min_=.0016, bac=bac, lang=2, goc_=.15); phu(n, Q, .0075, 44, mau, ngon, r=.0004, tum=.25, dai=(.55, 1.3), bac=bac)
def dau(n, nen, mau_mat='#6b3d1a', may='#2a1a14', nhich=(0, 0), day_may=1., nhan=0., **k):
    n.nhich = dict(l=nhich[0], r=nhich[1]); da(n, nen, nep_=thu2.nep_mat(n, nhan) if nhan else (), **k); mat(n, mau_mat); thu2.long_may_khoi(n, may, day_may)
# ---------- Đồ mặc ----------
def ao_than(m, vl, day=.012, tay_=0., co=0., ten='ao'):
    """Áo ôm thân tới cổ. tay_: rộng hơn vai bao nhiêu."""
    H = m.n.H; ho = H['thigh_l'].z; f = lambda P: np.maximum.reduce([m.sdf(P, 'het', 10) - day, ho + .03 - P[:, 2], P[:, 2] - (H['neck_01'].z + .012 - co - 1.6 * co * np.clip((-P[:, 1] + H['neck_01'].y) / .1, 0, 1)), abs(P[:, 0]) - (abs(H['upperarm_l'].x) + tay_)]); V_, F = m.nan(f, (-.36, -.32, ho), (.36, .28, H['neck_01'].z + .04), .0075); return m.vat(ten, V_, F, vl, muot=4)
def quan(m, vl, ben='lr', toi=.45, r=.014, tu=.30):
    for b in ben:
        H = m.n.H; O = Ong(m, 'chan_' + b, H['thigh_' + b], H['calf_' + b]); C = Ong(m, 'chan_' + b, H['calf_' + b], H['foot_' + b]); f = lambda a, w: r + .008 * (np.cos(2 * a + 13 * w) * .5 + .5) ** 1.7 * mem(w * 2)
        O.ao('quan', vl, tu, 1.06, f, nep=.0015, so=4, seed=3); C.ao('quan2', vl, -.08, toi, lambda a, w: r + .006 * (np.cos(2 * a - 15 * w) * .5 + .5) ** 1.7, nep=.0015, so=2)
def ung(m, vl, day, tu=.18, day_=.017):
    for b in 'lr':
        H = m.n.H; C = Ong(m, 'chan_' + b, H['calf_' + b], H['foot_' + b]); C.ao('ung', vl, tu, 1.02, lambda A, w: day_ + .008 * (1 - w) ** 4, dt=.007); giay(m, b, vl, day)
        for t, ch in ((tu + .12, 0), (tu + .13, 1)): C.quan('dayung', day, t, .95, 4, .0055, day_ + .004, ch)
def xa_cap(m, vl, b, tu=.1, toi=.95, vong=9, r=.010, chi='chan'):
    """Dải vải hay da quấn quanh cẳng tay, cẳng chân."""
    H = m.n.H; A, B = (H['calf_' + b], H['foot_' + b]) if chi == 'chan' else (H['lowerarm_' + b], H['hand_' + b]); O = Ong(m, f'{chi}_{b}', A, B); O.ao('xacap', vl, tu, toi, lambda a, w: r + .0045 * np.abs(((w * vong + a / 6.283) % 1) - .5) * 2, dt=.006, na=72, nt=110); return O
def dai_lung(m, vl, day, ho, cao=.06, r=.046, vx=None, rong=.10):
    m.tam('dai', vl, 0, 360, ho + .018 + cao, ho + .018, r, na=140, nz=10, dt=.012)
    for z in (ho + .014 + cao, ho + .022): m.day_('vien', m.diem(np.linspace(0, 2 * np.pi, 120, endpoint=False), np.full(120, z), r + .004), .0045, day, ten_cay='than', kin=True)
    if vx: p = m.diem(0., ho + .018 + cao / 2, r + .006); m.vay('khoa', p[None], v([[0, -1., 0]]), up[None], rong, cao * 1.35, vx, m.theo(p[None], 'than'), day=.014, nghieng=0)
def vat_the(m, a0, a1, z0, z1, vl, r=.03, xoe=.2, nep=.05, seed=7, k=(7, 11, 17, 23), **o): return m.tam('vat', vl, a0, a1, z0, z1, lambda A, w: r + .010 * w + nep_vai(A, w, nep, seed, k), na=320 if a1 - a0 > 300 else 140, nz=60, xoe=xoe, nep=0, dt=.006, **o)
def day_cheo(m, vl, z0, z1, a=62, r=.044, w=.022, dau_=1, n=60):
    A = np.radians(np.linspace(-a, a, n)) * dau_; z = np.linspace(z0, z1, n); V_ = m.diem(A, z, r); T = np.gradient(V_, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); N = np.c_[np.sin(A), -np.cos(A), 0 * A]; B = np.cross(T, N); B /= np.linalg.norm(B, axis=1, keepdims=True); P = np.stack([V_ + B * x + N * y for x, y in [(-w, 0), (-w, .007), (-w * .7, .010), (w * .7, .010), (w, .007), (w, 0)]], 1).reshape(-1, 3); I = np.arange(n * 6).reshape(n, 6); J = np.roll(I, -1, 1); F = np.stack([I[:-1], J[:-1], J[1:], I[1:]], -1).reshape(-1, 4); m.vat('daycheo', P, F if dau_ > 0 else F[:, ::-1], vl, m.theo(P, 'than'), min_=1); return V_, T, N, B
def co_than(m, a, z, r=.016):
    """Điểm trên áo quanh cổ và vai, dò từ ngoài vào."""
    c = v([0, m.n.H['neck_01'].y, 0]); D = np.c_[np.sin(a), -np.cos(a), 0 * a]; t = np.linspace(.32, .03, 120); P = c + D[:, None] * t[None, :, None] + np.stack([0 * z, 0 * z, z], -1)[:, None]; d = m.sdf(P.reshape(-1, 3), 'het', 6).reshape(len(a), -1); i = (d < r).argmax(1); return P[np.arange(len(a)), i]
def vai_da(m, vl, ben='lr', hang=3, t0=.06, rong=.085, cao=.085, day=.007, r=.022, na=8):
    """Miếng che vai xếp lớp."""
    for b in ben:
        A = Ong(m, 'tay_' + b, m.n.H['upperarm_' + b], m.n.H['lowerarm_' + b], t0=-.25); rows = []
        for i in range(hang): t = t0 + .15 * i; a = (np.arange(na) + .5 * (i % 2)) / na * 2 * np.pi; P = A.diem(a, np.full(na, t), r + .002 * i); rows.append((P, P - (A.A + A.d * (t * A.L)), np.tile(-A.d, (na, 1))))
        P, N, U = (np.concatenate([x[k] for x in rows]) for k in range(3)); gi = m.sdf(P, 'than', 4) > .045; m.vay('vai', P[gi], N[gi], U[gi], rong, cao, vl, m.theo(P[gi], 'tay_' + b, 14), day=day, nghieng=8)
def vong_co(m, vx, day, z=None, n=11, dai=.034, rong=38):
    """Dây chuyền răng thú."""
    z0 = z or m.n.H['neck_01'].z - .035; A = np.radians(np.linspace(-rong, rong, 40)); L = m.diem(A, z0 - .055 * np.cos(A * 90 / rong), .020) if z else co_than(m, A, z0 - .075 * np.cos(A * 90 / rong)); m.day_('chuyen', L, .0036, day, ten_cay='than')
    for i in np.linspace(4, 35, n).astype(int): k = dai * (1 - .4 * abs(i - 19.5) / 19.5); c = L[i]; m.day_('rang', v([c + [0, -.004, .004], c + [0, -.007, -k * .4], c + [0, -.004, -k]]), [.0062, .0060, .0010], vx, ten_cay='than')
# ---------- Đồ cầm ----------
def moc_(ten='do'): e = bpy.data.objects.new(ten, None); bpy.context.collection.objects.link(e); return e
def luoi_(cha, P, F, vl, min_=0, **at):
    me = bpy.data.meshes.new('d'); me.from_pydata(v(P, float).tolist(), [], [list(map(int, q)) for q in F]); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.attributes.new('nghi', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', v(P, 'f4').ravel()); [me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', v(x, 'f4')) for k, x in at.items()]; me.update(); o = bpy.data.objects.new('d', me); bpy.context.collection.objects.link(o); o.data.materials.append(vl); o.parent = cha
    if min_: q = o.modifiers.new('m', 'SUBSURF'); q.levels = q.render_levels = min_
    return o
def ong_(cha, L, r, vl, M=14, min_=0, det=1.):
    L = v(L, float); k = len(L); T = np.gradient(L, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); u = v([0, 1., 0]) if abs(T[0, 1]) < .8 else v([1., 0, 0]); U = []
    for t in T: u = u - t * (u @ t); u /= np.linalg.norm(u); U.append(u)
    U = v(U); B = np.cross(T, U); a = np.linspace(0, 2 * np.pi, M, endpoint=False); r = np.broadcast_to(r, k); P = (L[:, None] + r[:, None, None] * (np.cos(a)[None, :, None] * U[:, None] * det + np.sin(a)[None, :, None] * B[:, None])).reshape(-1, 3); I = np.arange(k * M).reshape(k, M); J = np.roll(I, -1, 1); return luoi_(cha, P, np.stack([I[:-1], J[:-1], J[1:], I[1:]], -1).reshape(-1, 4).tolist() + [I[0][::-1].tolist(), I[-1].tolist()], vl, min_)
def quan_day(cha, z0, z1, r, vl, day=.0045, L0=None):
    k = max(2, int(abs(z1 - z0) / (day * 1.75))); a = np.linspace(0, 2 * np.pi * k, k * 18); return ong_(cha, np.c_[np.cos(a) * r, np.sin(a) * r, np.linspace(z0, z1, len(a))], day, vl, 7)
def xoay_tron(cha, z, r, vl, M=48, min_=1):
    """Vật tiện tròn theo trục z: hũ, bầu."""
    a = np.linspace(0, 2 * np.pi, M, endpoint=False); P = np.stack([np.cos(a)[None] * v(r)[:, None], np.sin(a)[None] * v(r)[:, None], np.tile(v(z, float)[:, None], (1, M))], -1).reshape(-1, 3); I = np.arange(len(z) * M).reshape(len(z), M); J = np.roll(I, -1, 1); return luoi_(cha, P, np.stack([I[:-1], J[:-1], J[1:], I[1:]], -1).reshape(-1, 4), vl, min_)
def la_(cha, goc_, d, N, dai, rong, vl, cong=.25):
    """Một chiếc lá hay lông chim."""
    d = v(d, float); d /= np.linalg.norm(d); N = v(N, float); N -= d * (N @ d); N /= np.linalg.norm(N); X = np.cross(d, N); t = np.linspace(0, 1, 9); w = rong * np.sin(np.pi * t ** .75) ** .9 * .5 + .0012; P = []
    for s in (-1, -.5, 0, .5, 1): P.append(v(goc_) + d * (t * dai)[:, None] + N * (cong * dai * t ** 2)[:, None] + X * (w * s)[:, None] + N * (abs(s) * w * .35)[:, None])
    P = np.concatenate(P); I = np.arange(45).reshape(5, 9); F = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4); o = luoi_(cha, P, F, vl, 1, le=np.tile(t, 5), song=np.repeat(np.abs(np.linspace(-1, 1, 5)), 9)); q = o.modifiers.new('d', 'SOLIDIFY'); q.thickness = .0016; return o
def vl_la(mau='#5f8f2f', ngon='#b4c84a'):
    N = Nut('la', Roughness=.45); p = N.tt('nghi'); t = N.tt('le', 'Fac'); s = N.tt('song', 'Fac'); c = N.tron(t, tuple(hx(mau)), tuple(hx(ngon))); c = N.tron(N.ti(s, .0, .16, .7, 0), c, tuple(hx(ngon) * 1.2)); gan = N.tinh('SINE', N.tinh('ADD', N.tinh('MULTIPLY', t, 70.), N.tinh('MULTIPLY', s, -9.))); c = N.tron(N.ti(gan, .5, 1, 0, .35), c, tuple(hx(mau) * .5)); N.dat('Base Color', c).dat('Normal', N.go(gan, .4, .0015)).dat('Subsurface Weight', .15); return N.m
def vl_phe_long(): N = Nut('long', Roughness=.6); s = N.tt('song', 'Fac'); t = N.tt('le', 'Fac'); m = N.tinh('SINE', N.tinh('ADD', N.tinh('MULTIPLY', t, 150.), N.tinh('MULTIPLY', s, -30.))); c = N.tron(N.ti(m, -.4, .9, 0, .4), v_(vl_phe(N)), v_(v(vl_phe(N)) * .4)); c = N.tron(N.ti(s, 0, .12, 1, 0), c, (.85, .78, .6)); N.dat('Base Color', c); return N.m
v_ = lambda x: tuple(float(a) for a in x)
def vl_gom(mau='#8a4a2c'):
    N = Nut('gom', Roughness=.7); p = N.tt('nghi'); g = N.on(p, 30, 6); c = N.tron(N.ti(g, .35, .7), tuple(hx(mau)), tuple(hx(mau) * [.45, .4, .4])); q = N.t.nodes.new('ShaderNodeSeparateXYZ'); N.dat(0, p, q); h = N.go(N.tinh('SINE', N.tinh('MULTIPLY', q.outputs[2], 700.)), .25, .002); h = N.go(g, .4, .006, h); c = cu_ky(N, c, h, p, mon=tuple(hx('#d08a5a'))); N.dat('Base Color', c).dat('Normal', h); return N.m
def vl_luoi_da(mau='#4a4e57'):
    N = Nut('daden', Roughness=.45); p = N.tt('nghi'); vo = N.nut('TexVoronoi', 0, {'Vector': p, 'Scale': 60.}); g = N.on(p, 90, 6); c = N.tron(N.ti(g, .35, .65), tuple(hx(mau) * .6), tuple(hx(mau) * 1.4)); h = N.go(vo, 1., .010); h = N.go(g, .3, .002, h); c = cu_ky(N, c, h, p, mon=tuple(hx('#aeb4b8')), tam=.02); N.dat('Base Color', c).dat('Normal', h); return N.m
LUA_ = (5.5, 2.2)  # độ sáng gốc, ngọn
def lua(cha, c, cao=.3, r=.07, seed=1):
    """Ngọn lửa cách điệu: nhiều lưỡi cong, lõi vàng, ngoài cam đỏ, mép trong."""
    N = Nut('lua'); t = N.tt('le', 'Fac'); f = N.nut('LayerWeight', 'Facing', {'Blend': .35}); mau = N.tron(N.ti(t, .05, .55), (1., .78, .22), (1., .25, .02)); mau = N.tron(N.ti(t, .55, 1.), mau, (.8, .05, .01)); em = N.nut('Emission', 0, {'Color': mau, 'Strength': N.ti(t, 0, 1, *LUA_)}); tr = N.nut('BsdfTransparent', 0); mx = N.t.nodes.new('ShaderNodeMixShader'); a = N.tinh('MULTIPLY', N.ti(f, .35, .95, .92, 0), N.ti(t, .75, 1., 1, .15)); N.dat(0, a, mx); N.dat(1, tr, mx); N.dat(2, em, mx); N.t.links.new(mx.outputs[0], N.o.inputs[0]); g = RS(seed); t = np.linspace(0, 1, 18)
    for i in range(9): a = i * 2.4; q = r * .55 * (i / 9) ** .5; h = cao * (1.05 - .5 * i / 9) * g.uniform(.85, 1.1); L = v(c) + np.c_[math.cos(a) * q * (1 + t * .3) + .10 * h * np.sin(t * 6 + a) * t, math.sin(a) * q * (1 + t * .3) + .10 * h * np.cos(t * 5 + a) * t, h * t]; o = ong_(cha, L, r * .75 * np.sin(np.pi * np.clip(t * .82 + .16, 0, 1)) ** 1.1 + .0008, N.m, 14, 1); o.data.attributes.new('le', 'FLOAT', 'POINT').data.foreach_set('value', np.repeat(t, 14).astype('f4')); o.visible_shadow = False
    l = bpy.data.lights.new('l', 'POINT'); l.energy = 9; l.color = (1, .42, .10); l.shadow_soft_size = .08; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.parent = cha; o.location = v(c) + [0, 0, cao * .5]
# ---------- Cảnh ----------
def canh():
    s = bpy.context.scene; bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = int(os.environ.get('MAU', '20')); s.cycles.use_denoising = True; s.cycles.max_bounces = 5; s.cycles.transparent_max_bounces = 24; s.view_settings.view_transform = 'Standard'; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.55, .70, 1., 1); bg.inputs[1].default_value = .70; return s, w, bg
DEN = []
def den(h, e, c, a=.15): l = bpy.data.lights.new('d', 'SUN'); l.energy = e; l.color = c; l.angle = a; o = bpy.data.objects.new('d', l); bpy.context.collection.objects.link(o); DEN.append((o, Vector(h)))
def sang():
    den((-1.1, -1.2, 1.25), 5.0, (1, .90, .76), .18); den((1.4, 1.5, .6), 6., (.42, .72, 1), .10); den((-1.6, 1.0, .6), 7., (1, .62, .28), .10); den((1.2, -1.4, .3), .7, (1, .80, .70), 1.)
def phong(w, bg):
    bpy.ops.mesh.primitive_plane_add(size=60); g = bpy.context.object; N = Nut('nen', Roughness=.95); p = N.nut('TexCoord', 3); a_ = N.on(p, 1.4, 8); b_ = N.on(p, 28, 6); C_ = N.tron(N.ti(a_, .42, .60), tuple(hx('#6b5535')), tuple(hx('#4c5a2a'))); C_ = N.tron(N.ti(b_, .35, .65, .55, 0), C_, N.tron(1., C_, (.5, .45, .38), 'MULTIPLY')); C_ = N.tron(N.ti(N.nut('CameraData', 'View Distance'), 6., 26.), C_, (.075, .105, .135)); N.dat('Base Color', C_).dat('Normal', N.go(b_, .6, .03)); g.data.materials.append(N.m)
    t = w.node_tree; L = t.links; nn = lambda k: t.nodes.new('ShaderNode' + k); tc = nn('TexCoord'); x = nn('SeparateXYZ'); L.new(tc.outputs['Generated'], x.inputs[0]); ra = nn('ValToRGB'); L.new(x.outputs[2], ra.inputs[0]); e = ra.color_ramp.elements; e[0].position = 0.; e[0].color = (.40, .50, .62, 1); e[1].position = .30; e[1].color = (.07, .17, .40, 1); b2 = nn('Background'); L.new(ra.outputs[0], b2.inputs[0]); lp = nn('LightPath'); ms = nn('MixShader'); L.new(lp.outputs[0], ms.inputs[0]); L.new(bg.outputs[0], ms.inputs[1]); L.new(b2.outputs[0], ms.inputs[2]); L.new(ms.outputs[0], t.nodes['World Output'].inputs[0])
def cam_do(n, o, b, d, lan=0, dich=(0, 0, 0)):
    """Đặt đồ vào lòng bàn tay b, trục z của đồ theo hướng d."""
    n.arm.data.pose_position = 'POSE'; M = n.Hd['hand_' + b] + n.Q['hand_' + b] @ (n.diem_nam(b) - n.H['hand_' + b]); R = Vector(d).to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(math.radians(lan), 4, 'Z'); o.parent = n.arm; o.matrix_basis = Matrix.Translation(M) @ R @ Matrix.Translation(dich)
def gan_xuong(n, o, x):
    """Đồ đeo cứng theo xương x, nặn ở toạ độ nghỉ."""
    for c in list(o.children): c.parent = None; n.gan_cung(c, x)
def dang(n, goc_, chan, tay, nam_=(.9, .9), ban=None, cam=None, dat=(0, 0, -.012), ban_chan=None):
    """chan/tay: {l: (điểm, hướng gập)}; ban: hướng bàn tay; cam: hướng lòng bàn tay."""
    n.dang(goc_, dat=dat); z = n.H['foot_l'].z; T = {}; T.update(n.nam('l', nam_[0])); T.update(n.nam('r', nam_[1])); H = {}
    for b in 'lr':
        p, g = chan[b]; H['thigh_' + b], H['calf_' + b] = n.chan_toi(b, (p[0], p[1], z + (p[2] if len(p) > 2 else 0)), g); p, g = tay[b]; H['upperarm_' + b], H['lowerarm_' + b] = n.tay_toi(b, p, g); H['foot_' + b] = (ban_chan or dict(l=(.35, -1, -.42), r=(-.45, -1, -.42)))[b]
        if ban and b in ban: H['hand_' + b] = ban[b]
    n.dang(goc_, H, dat, truc=T, cam=cam or {})
def chup(s, ten, anh, cao=.90, xa=5.2, x=0.):
    c = bpy.data.cameras.new('c'); c.lens = 80; c.dof.use_dof = True; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); s.camera = o; md = MAT[0]
    for k in anh.split():
        g, t, d, co = dict(truoc=(0, (x, 0, cao), xa, (700, 900)), sau=(150, (x, 0, cao), xa, (700, 900)), cheo=(38, (x, 0, cao), xa, (700, 900)), mat=(md[1], tuple(md[0]), 1.5, (900, 900)))[k]; a = math.radians(g); e = math.radians(4); o.location = Vector(t) + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * d; o.rotation_euler = (Vector(t) - o.location).to_track_quat('-Z', 'Y').to_euler(); c.dof.focus_distance = d - .12; c.dof.aperture_fstop = 1.4 if d > 3 else 7.
        for q, h in DEN: q.rotation_euler = (-(Matrix.Rotation(a if abs(g) > 60 else 0, 3, 'Z') @ h)).to_track_quat('-Z', 'Y').to_euler()
        s.render.resolution_x, s.render.resolution_y = co; s.render.filepath = f'{RA}/{ten}_{k}.png'; bpy.ops.render.render(write_still=True)
MAT = [None]
def ngam(n, goc_=8, ha=.05): p = n.Hd['head'] + n.Q['head'] @ (Vector(n.moc['mat']) - n.H['head']); MAT[0] = (p - Vector((0, 0, ha)), goc_)
