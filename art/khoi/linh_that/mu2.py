"""Mũ da mỏng cho người thật."""
from giap import *
def mu2(n, vl, vlv, vlx, sung=1., che=True, mao=None, vlm=None):
    """Mũ trụ chỏm sừng: vòm da dày nẹp xương, sống giữa có gai, hai sừng lớn, che mũi, che má."""
    b = mat_nguoi(n); M = n.moc; e = M['mat']; T = v(n.tam_dau); na, nt = 96, 30; A = np.arange(na) / na * 2 * np.pi; k = M['dinh'][2] - e[2]; ph = np.minimum(1, abs(((A + np.pi) % (2 * np.pi)) - np.pi) / np.pi); rim = e[2] + np.interp(ph, [0, .16, .34, .50, .62, .80, 1], [.036, .040, .044, .052, .02, -.03, -.045]) * k / .125; R = np.zeros((na, nt)); c0 = T.copy(); c0[2] = e[2] + .02
    zs = np.linspace(0, 1, nt); D_ = np.zeros((na, nt, 3))
    for i in range(na):
        lo = math.atan2(rim[i] - c0[2], .10)
        for j in range(nt):
            f = math.pi / 2 - (math.pi / 2 - lo) * zs[j]; d = v([math.sin(A[i]) * math.cos(f), -math.cos(A[i]) * math.cos(f), math.sin(f)]); D_[i, j] = d; h_ = b.ray_cast(Vector(c0 + d * .45), Vector(-d)); r = .45 - h_[3] if h_[0] else .1; R[i, j] = min(r, .158 * k / .125 if abs(d[0]) < .8 else .112 * k / .125)
    R[:, 0] = R[:, 0].mean(); R = gaussian_filter(np.maximum(R, gaussian_filter(R, (4, 2), mode=('wrap', 'nearest'))), (3, 1.6), mode=('wrap', 'nearest')); q = moc_('mu'); G = lambda x: (c0 + D_ * (R + x)[..., None]); go_ = .004 * np.cos(A * 8)[:, None] * zs[None] ; P = np.r_[G(.0135 + go_ * .4).reshape(-1, 3), G(.008).reshape(-1, 3)]; I = np.arange(na * nt).reshape(na, nt); J = np.roll(I, -1, 0); F = np.stack([I[:, :-1], I[:, 1:], J[:, 1:], J[:, :-1]], -1).reshape(-1, 4); F = np.r_[F, F[:, ::-1] + na * nt, np.stack([I[:, -1], I[:, -1] + na * nt, J[:, -1] + na * nt, J[:, -1]], -1)]; luoi_(q, P, F, vl, 1, le=np.zeros(len(P)), mep=np.ones(len(P)))
    O = G(.0155); vong = O[:, -1]; ong_(q, np.r_[vong, vong[:2]], .0060, vlv, 12); ong_(q, np.r_[O[:, -4], O[:2, -4]], .0022, vlx, 8)
    sg = np.r_[O[0, ::-1][:-1], O[na // 2, :]]; ong_(q, sg, .0062 * np.interp(np.linspace(0, 1, len(sg)), [0, .1, .9, 1], [.8, 1, 1, .7]), vlx, 12)
    for a in (na // 4, 3 * na // 4, na // 8, 7 * na // 8): ong_(q, O[a, 3:], .0036, vlv, 8)
    for a in range(0, na, 8): p = O[a, -1]; d = D_[a, -1]; ong_(q, [p + d * .006, p + d * .005, p + d * .007], [.0042, .0035, .001], vlx, 8)
    for g_ in (1, -1) if sung else ():  # sừng cong ra rồi vút lên
        a = na // 4 if g_ > 0 else 3 * na // 4; p = O[a, int(nt * .60)]; Lx = v([[0, 0, 0], [.055, -.005, .004], [.115, -.020, .035], [.150, -.045, .095], [.150, -.075, .160], [.128, -.100, .215]]) * [g_ * sung, sung, sung]; Q = cong(p + Lx - [g_ * .02, 0, 0], 40); t = np.linspace(0, 1, 40); ong_(q, Q, .034 * sung * (1 - t ** 1.3) ** .8 * (1 + .05 * np.sin(t * 60)) + .001, vlx, 18, 1); [ong_(q, cong(np.r_[[p - [g_ * .01, 0, 0]], [p + [g_ * .022, 0, 0]]], 5) if 0 else [p + v([g_ * (.004 + z * .012), 0, 0]) + v([0, math.cos(x), math.sin(x)]) * .0355 * sung for x in np.linspace(0, 6.4, 26)], .0032, vlv, 8) for z in np.arange(0, 2, .5)]
    if che:  # che mũi
        p0 = O[0, -1]; mu_ = M['mui']; Q = cong([p0 + [0, -.004, .012], [0, (p0[1] + mu_[1]) / 2 - .010, (p0[2] + mu_[2]) / 2 + .01], [0, mu_[1] - .012, mu_[2] + .006]], 12); t = np.linspace(0, 1, 12); X = v([1., 0, 0]); w_ = .0085 + .005 * t; pr = [(-1, .002), (-.7, -.006), (0, -.011), (.7, -.006), (1, .002)]; P = np.stack([Q + X * a * w_[:, None] + [0, b_, 0] for a, b_ in pr], 1).reshape(-1, 3); I = np.arange(60).reshape(12, 5); F = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4); o = luoi_(q, P, F, vlx, 1, le=np.zeros(60)); z = o.modifiers.new('d', 'SOLIDIFY'); z.thickness = .006
    for g_ in (1, -1):  # che má: tấm cong ôm má
        S = So(n); P = []; U = np.linspace(0, 1, 9); 
        for t in np.linspace(0, 1, 10):
            for u in U: a = math.radians(np.interp(u, [0, 1], [np.interp(t, [0, .4, 1], [50, 47, 62]), np.interp(t, [0, .4, 1], [98, 90, 78])])) * g_; z = e[2] + (.040 - .150 * t) * k / .125; c = v([0, T[1], z]); d = v([math.sin(a), -math.cos(a), 0]); h_ = b.ray_cast(Vector(c + d * .3), Vector(-d)); r = min(.3 - h_[3] if h_[0] else .08, .105 * k / .125); P.append(c + d * (r + .006))
        P = v(P).reshape(10, 9, 3); P = gaussian_filter(P, (1.4, 1.4, 0), mode='nearest'); I = np.arange(90).reshape(10, 9); F = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4); F = F if g_ > 0 else F[:, ::-1]; o = luoi_(q, P.reshape(-1, 3), F, vl, 1, le=np.zeros(90), mep=np.ones(90)); z = o.modifiers.new('d', 'SOLIDIFY'); z.thickness = .005; z.offset = 1; vm = np.r_[P[0], P[1:, -1], P[-1, ::-1][1:], P[::-1, 0][1:]]; ong_(q, vm + 0, .0020, vlx, 8)
    if mao:  # mào lông dựng dọc sống mũ
        g = RS(3); so = 5200; u = g.uniform(.10, .80, so) * (len(sg) - 1); i = u.astype(int); p = sg[i] + (sg[np.minimum(i + 1, len(sg) - 1)] - sg[i]) * (u - i)[:, None]; r_ = p - c0; r_[:, 0] = 0; r_ /= np.linalg.norm(r_, axis=1)[:, None]; dai = mao * np.interp(u / len(sg), [.1, .4, .8], [.7, 1, .9]) * g.uniform(.8, 1.08, so); t = np.linspace(0, 1, 8); p = p + v([1, 0, 0]) * g.normal(size=so)[:, None] * .0045; h = r_ + v([0, .35, 0]) + g.normal(size=(so, 3)) * v([.05, .07, .07]); Q = p[:, None] + h[:, None] * (dai[:, None] * t[None])[..., None] + v([0, .05, -.03]) * (dai[:, None] * t[None] ** 2.2)[..., None] * 3; n.gan_cung(soi_luoi('mao', Q, .0008, vlm), 'head')
    gan_xuong(n, q, 'head')
