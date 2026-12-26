"""Mỗi lính một bộ cử động riêng và cách cầm đồ. Đồ nghề là xương riêng trong khung lính, thế tính theo toạ độ thế giới."""
from tay import *
def T_(d): return np.arange(int(round(d * FPS))) / FPS
def Mh(p, z, x=None, ti=1.):
    """Ma trận đồ: gốc p, trục Z theo z, trục X gần x."""
    z = hd.chuan(v(z, float)); x = v(x if x is not None else (1, .01, 0), float); x = hd.chuan(x - z * (x @ z)); y = np.cross(z, x); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = x, y, z * ti, v(p); return Matrix(M.tolist())
def xuong_do(n, x): return Matrix.Translation(n.Hd[x]) @ n.Q[x].to_matrix().to_4x4()
def long(n, b): return n.Hd['hand_' + b] + n.Q['hand_' + b] @ (n.diem_nam(b) - n.H['hand_' + b])
def truc(n, b): return n.Q['hand_' + b] @ n.truc_nam[b]
def dan(X, *K):
    """Nội suy êm giữa các mốc (t, giá trị)."""
    for (a, A), (b, B) in zip(K, K[1:]):
        if X <= b: w = ms(X, a, b); return v(A, float) * (1 - w) + v(B, float) * w
    return v(K[-1][1], float)
def giat(I, x, s1, s2, manh=1.):
    """Thế trúng đòn trên nền thế đứng."""
    q = dict(I[int(x * FPS) % len(I)]); R = dict(q['R'])
    for k_, a in (('pelvis', (-5, 0, -8)), ('spine_01', (-9, 0, -14)), ('spine_02', (-15, 2, -20)), ('spine_03', (-21, 4, -26)), ('neck_01', (-10, 4, -16)), ('head', (2, 6, -8))): R[k_] = xoay(v(a) * manh * (s1 if k_ != 'head' else s2)) @ R[k_]
    b = ms(x, .0, .12) * (1 - ms(x, .30, .58)); nh = .07 * math.sin(math.pi * min(1, x / .12)) * (x < .12) + .05 * math.sin(math.pi * np.clip((x - .30) / .28, 0, 1)); return dict(q, R=R, dat=q['dat'] + C_(-.03, .22, -.05) * s2, chan=dict(l=q['chan']['l'], r=q['chan']['r'] + C_(-.04, .28 * b, nh)))
def xoay_than(T, g, chan=True):
    """Quay cả người quanh trục đứng g độ."""
    Z = xoay((0, 0, g)); q = dict(T, R={k: Z @ r for k, r in T['R'].items()}, dat=v(T['dat'])); q['chan'] = {b: Z @ p for b, p in T['chan'].items()}; q['goi'] = {b: Z @ p for b, p in T['goi'].items()}; return q
def van(T, g):
    """Vặn thân trên: hông ít, ngực nhiều."""
    R = dict(T['R'])
    for k_, w in (('spine_01', .35), ('spine_02', .7), ('spine_03', 1), ('clavicle_l', 1), ('clavicle_r', 1), ('upperarm_l', 1), ('upperarm_r', 1), ('lowerarm_l', 1), ('lowerarm_r', 1), ('hand_l', 1), ('hand_r', 1)): R[k_] = xoay((0, 0, g * w)) @ R[k_]
    return dict(T, R=R)
def tr_(A, B, w):
    """Trộn hai bộ số cùng khoá."""
    return {k: v(A[k], float) * (1 - w) + v(B[k], float) * w for k in A}
def moc(x, *K):
    """Nội suy êm bộ số giữa các mốc (t, bộ)."""
    return {k: dan(x, *[(t, a[k]) for t, a in K]) for k in K[0][1]}
def doi(T):
    """Soi gương trái phải một thế."""
    S = np.diag([-1., 1, 1]); d_ = lambda x: x[:-1] + dict(l='r', r='l')[x[-1]] if x[-2:] in ('_l', '_r') else x; g = lambda q: {b: v(q[c]) * [-1, 1, 1] for b, c in ('lr', 'rl')}
    return dict(T, R={d_(x): S @ r @ S for x, r in T['R'].items()}, dat=v(T['dat']) * [-1, 1, 1], chan=g(T['chan']), goi=g(T['goi']), tay=g(T['tay']))
def nghieng_than(q, g):
    """Gập thân trước sau g độ: hông ít, ngực nhiều."""
    R = dict(q['R'])
    for k_, w in (('pelvis', .3), ('spine_01', .5), ('spine_02', .8), ('spine_03', 1)): R[k_] = xoay((g * w, 0, 0)) @ R[k_]
    return dict(q, R=R)
def buoc(q, b, dx, dy, cao): return dict(q, chan=dict(q['chan'], **{b: q['chan'][b] + C_(dx, dy, cao)}))
def vong_(x, a, b): return math.sin(math.pi * float(np.clip((x - a) / (b - a), 0, 1)))
def nga(D, I, ham, kieu='ngua', g=0., d=1.62):
    """Ngã: ngua (khuỵu rồi đổ ngửa), bat (bị hất văng); g: hướng đổ xoay bao nhiêu độ, guong: đổi bên."""
    t = T_(d); guong = kieu.endswith('guong'); bat = kieu.startswith('bat'); G = D.lay(2, 'Hit_Knockback', np.clip(t / d * 1.18, 0, 1) * .83) if bat else D.lay(1, 'Death01', t); L = []
    for x, q in zip(t, G):
        if guong: q = doi(q)
        if g: q = xoay_than(q, g * ms(x, .1, .8))
        k_ = ms(x, 0, d * .26) if bat else ms(x, d * .45, d * .80)  # nằm rồi thì chân duỗi ra cho váy phủ xuống
        if k_:
            H = D.n.H; hg = v(H['pelvis']) + v(q['dat']); f = v(q['chan']['l'] + q['chan']['r']) / 2 - hg; f = hd.chuan(f * [1, 1, 0]); ng = np.cross(C_(0, 0, 1), f); dai = (H['calf_l'] - H['thigh_l']).length + (H['foot_l'] - H['calf_l']).length; q = dict(q, chan=dict(q['chan']), goi=dict(q['goi']))
            for b, sg, dd in (('l', 1, .97), ('r', -1, .90)): t_ = hg * [1, 1, 0] + ng * sg * (abs(H['thigh_l'].x) + .09) + f * dai * dd + C_(0, 0, .10); q['chan'][b] = v(q['chan'][b]) * (1 - k_) + t_ * k_; q['goi'][b] = v(q['goi'][b]) * (1 - k_) + (C_(0, 0, .5) + ng * sg * .25) * k_
        L.append((tron_T(I[0], q, ms(x, 0, .22)), ham(x)))
    return L
def trung(I, ham, manh=1.): return [(giat(I, x, ms(x, 0, .09) * (1 - ms(x, .16, .60)), ms(x, .02, .13) * (1 - ms(x, .26, .60)), manh), ham(x, ms(x, .02, .13) * (1 - ms(x, .26, .60)))) for x in T_(.62)]
class HaiTay:
    """Lính cầm một cán dài: g = G chỗ tay phải (theo độ dài tay, gốc giữa vai), z hướng cán về mũi, c khoảng tay trái, s tay phải cách đuôi cán (m)."""
    HX = None; TEN = 'giao'; nl = .92
    def vu(s, x, *K): return moc(x, *K)
    def ve(s, d, n, o):
        g = o['g']; z = hd.chuan(v(g['z'], float)); G = d.P(*v(g['G'], float)); sau = float(g['s']); truoc = s.DAI - sau; w = o.get('wl', 1.); nam = o.get('nam', 0.)
        if o.get('chong'): k = o['chong']; m = float(np.clip((G[2] - .05) / max(z[2], .3), .3, s.DAI - .35)); sau = sau * (1 - k) + m * k; truoc = s.DAI - sau  # đuôi cán chống vừa chạm đất
        def dat_dat(G, z):  # không cắm xuống đất
            G = G.copy(); G[2] = max(G[2], .05)
            for h, dr in ((truoc, 1), (sau, -1)):
                if G[2] + dr * z[2] * h < .035: q = np.clip(dr * (.035 - G[2]) / h, -.999, .999); k = math.hypot(z[0], z[1]) or 1e-6; z = np.r_[z[:2] * math.sqrt(1 - q * q) / k, q]
            return G, z
        G, z = dat_dat(G, z); G = G + d.day('can', G - z * sau, G + z * truoc, .035); S = v(n.Hd['upperarm_r']); r = G - S; m = np.linalg.norm(r); G = S + r * min(1, .94 * d.AL / m); G, z = dat_dat(G, z); c = d.truot('c', 'l', G, z, float(g['c']) * d.AL) if w > 0 else 0
        if w > .99:  # tay trái còn với không tới thì dời cả cán lại gần
            e = G + z * c - v(n.Hd['upperarm_l']); m = np.linalg.norm(e); G = G - e / m * max(0, m - .94 * d.AL); r = G - S; m = np.linalg.norm(r); G = S + r * min(1, .97 * d.AL / m)
        d.nam('r', G, -z, k=o.get('kr')); d.nam('l', G + z * c, -z, w=w, k=o.get('kl')) if w > 0 or not d.luot else None
        if w <= 0 and not d.luot: d.ghi('c', np.nan)
        return {s.TEN: Mh(G - z * sau, z, o['g'].get('hx', s.HX)), **s.them(d, n, o)}
    def them(s, d, n, o): return {}
class SaoVot(HaiTay):
    """Giáo dài: đứng thủ mũi chếch, đi nghiêm vác giáo dựng, đánh là lao tới đâm thẳng."""
    cao, do, vay = 1.94, ('giao',), (.33, .56); day_vay = .06; DAI = 2.80
    A = dict(G=(-.55, -.35, -.72), z=(.33, -.80, .50), c=.78, s=.75)
    def dong(s, D):
        ra = {}; A = s.A; I = [van(q, -20) for q in D.lay(1, 'Sword_Idle', T_(D.K[1].dai('Sword_Idle')))]; n_ = len(I); f = lambda i: dict(A, G=v(A['G']) + C_(0, 0, .02 * math.sin(2 * math.pi * i / n_ - .6)), z=v(A['z']) + C_(0, 0, .012 * math.sin(2 * math.pi * i / n_)))
        ra['dung'] = [(q, dict(g=f(i), ngua=15)) for i, q in enumerate(I)]
        W = D.lay(1, 'Walk_Formal_Loop', T_(D.K[1].dai('Walk_Formal_Loop'))); m = len(W); DI = dict(G=(-.86, -.52, -.42), z=(-.04, .06, 1), c=.5, s=1.05); ra['di'] = [(q, dict(g=dict(DI, G=v(DI['G']) + C_(0, .05 * math.sin(2 * math.pi * i / m), .025 * math.sin(4 * math.pi * i / m + .8))), wl=0., ngua=16, nghieng=dict(pelvis=(1, 0, 0)))) for i, q in enumerate(W)]
        LUI = dict(G=(-.62, .20, -.42), z=(.12, -1, .08), c=.85, s=.75); DAM = dict(G=(-.44, -.44, -.30), z=(.04, -1, -.03), c=.50, s=.55); L = []
        for x in T_(1.15):
            q = I[int(x * FPS) % n_]; l = ms(x, .0, .32) * (1 - ms(x, .36, .50)); dm = ms(x, .34, .50) * (1 - ms(x, .72, 1.12)); b = ms(x, .30, .48) * (1 - ms(x, .74, 1.08)); q = nghieng_than(van(q, -14 * l - 26 * dm), 16 * dm - 5 * l); q = dict(buoc(q, 'l', 0, -.36 * b, .09 * vong_(x, .30, .48) + .06 * vong_(x, .74, 1.08)), dat=q['dat'] + C_(0, .10 * l - .32 * dm, -.03 * l - .13 * dm)); L.append((q, dict(g=moc(x, (0, A), (.32, LUI), (.36, LUI), (.48, DAM), (.70, DAM), (1.13, A)), ngua=15 + 6 * dm)))
        ra['danh'] = L; TR = dict(A, G=(-.62, -.10, -.55), z=(.40, -.70, .60)); ra['trung'] = trung(I, lambda x, w: dict(g=tr_(A, TR, w), ngua=15)); N = dict(A, G=(-1.05, -.25, -.4), z=(-.25, -1, .0)); ra['guc'] = nga(D, I, lambda x: dict(g=tr_(A, N, ms(x, .25, 1.0)), wl=1 - ms(x, .10, .35), ngua=15 * (1 - ms(x, .2, .6)))); return ra
class LoiBun(HaiTay):
    """Móc dài: đứng chống móc, đi lội nặng nề chống gậy dò, đánh là quét ngang từ phải sang rồi giật về."""
    cao, do, vay = 1.88, ('moc',), (.32, .55, False); DAI = 2.05; TEN = 'moc'; HX = (-1, 0, .1)
    A = dict(G=(-1.0, -.50, -.30), z=(.02, .03, 1), c=.34, s=1.2, hx=(1, .3, 0))
    def dong(s, D):
        ra = {}; A = s.A; J = D.lay(2, 'Zombie_Idle_Loop', T_(1.33)); d = 2.5; I = D.lay(1, 'Idle_Loop', T_(d)); n_ = len(I); I = [tron_T(q, J[int(0)], .42) for q in I]; f = lambda i: dict(A, G=v(A['G']) + C_(0, 0, .012 * math.sin(2 * math.pi * i / n_ - .6))); ra['dung'] = [(q, dict(g=f(i), chong=1., wl=0., ngua=26)) for i, q in enumerate(I)]
        K = D.K[2].dai('Zombie_Walk_Fwd_Loop'); m = 96; W = D.lay(2, 'Zombie_Walk_Fwd_Loop', np.arange(m) / m * K); DI = dict(G=(-.98, -.60, -.16), z=(.03, -.02, 1), c=.4, s=1.2, hx=(1, .3, 0)); ra['di'] = []
        for i, q in enumerate(W): p = 2 * math.pi * i / m; q = dict(q, chan={b: c * [1.15, .86, 1.35] for b, c in q['chan'].items()}); ra['di'].append((q, dict(g=dict(DI, G=v(DI['G']) + C_(0, .16 * math.sin(p + 1.2), .06 * math.sin(p + 2.6)), z=v(DI['z']) + C_(0, -.10 * math.sin(p + 1.2), 0)), chong=1., wl=0., ngua=32, nghieng=dict(spine_02=(-4, 0, 0)))))
        LUI = dict(G=(-.12, -.70, -.30), z=(-.80, -.34, .42), c=.36, s=.42, hx=(.2, 1, .2)); QUET = dict(G=(-.40, -.55, -.42), z=(.05, -1, -.05), c=.42, s=.40, hx=(-1, .1, .1)); SANG = dict(G=(-.30, -.55, -.42), z=(.62, -.80, -.05), c=.48, s=.40, hx=(-.6, -.8, 0)); GIAT = dict(G=(-.62, -.12, -.48), z=(.24, -1, .08), c=.72, s=.55, hx=(-1, -.2, .1)); L = []
        for x in T_(1.35):
            q = I[int(x * FPS) % n_]; l = ms(x, 0, .36) * (1 - ms(x, .38, .54)); dm = ms(x, .38, .56) * (1 - ms(x, .66, .86)); k2 = ms(x, .70, .88) * (1 - ms(x, .98, 1.32)); b = ms(x, .34, .50) * (1 - ms(x, .74, .98)); q = nghieng_than(van(q, -36 * l + 46 * dm - 22 * k2), 12 * dm - 8 * l - 14 * k2); q = dict(buoc(q, 'l', 0, -.24 * b, .07 * vong_(x, .34, .50) + .05 * vong_(x, .74, .98)), dat=q['dat'] + C_(0, .08 * l - .20 * dm + .14 * k2, -.02 * l - .10 * dm - .06 * k2)); L.append((q, dict(g=moc(x, (0, A), (.34, LUI), (.38, LUI), (.48, QUET), (.58, SANG), (.66, SANG), (.88, GIAT), (.98, GIAT), (1.16, dict(tr_(GIAT, A, .5), hx=(.1, -1, 0))), (1.33, A)), chong=1 - ms(x, 0, .3) * (1 - ms(x, 1.05, 1.33)), wl=ms(x, .02, .24) * (1 - ms(x, 1.04, 1.30)), ngua=26 - 6 * dm)))
        ra['danh'] = L; TR = dict(A, G=(-.95, -.42, -.26), z=(-.04, .18, 1)); ra['trung'] = trung(I, lambda x, w: dict(g=tr_(A, TR, w), chong=1., wl=0., ngua=22)); N = dict(A, G=(-1.0, -.72, -.4), z=(-.55, .85, 0), s=.35, hx=(.8, .5, .2)); ra['guc'] = nga(D, I, lambda x: dict(g=tr_(A, N, ms(x, .10, .65)), chong=1 - ms(x, .05, .45), wl=0., ngua=22 * (1 - ms(x, .2, .6))), 'ngua', 38); return ra
class BayHo(HaiTay):
    """Xẻng xương: đứng cầm chéo trước ngực, đi vác vai, đánh là giơ cao rồi bổ xuống."""
    cao, do, vay = 1.76, ('xeng', 'gui'), (.36, .56); day_vay = .07; ru = 20.; DAI = 1.45; TEN = 'xeng'; HX = (1, .2, 0)
    A = dict(G=(-.52, -.58, -.86), z=(.62, -.30, .74), c=.72, s=.25)
    def dong(s, D):
        ra = {}; A = s.A; I = D.lay(1, 'Idle_Loop', T_(2.5)); n_ = len(I); I = [dict(q, chan={b: c + C_(.05 if b == 'l' else -.05, 0, 0) for b, c in q['chan'].items()}, dat=q['dat'] + C_(.012 * math.sin(2 * math.pi * i / n_), 0, -.035)) for i, q in enumerate(I)]; f = lambda i: dict(A, G=v(A['G']) + C_(0, 0, .02 * math.sin(2 * math.pi * i / n_ - .6))); ra['dung'] = [(q, dict(g=f(i), ngua=14)) for i, q in enumerate(I)]
        m = 72; W = D.lay(2, 'Walk_Carry_Loop', np.arange(m) / m * D.K[2].dai('Walk_Carry_Loop')); DI = dict(G=(-.62, -.72, -.38), z=(-.16, .72, .68), c=.4, s=.22); ra['di'] = [(q, dict(g=dict(DI, G=v(DI['G']) + C_(0, 0, .03 * math.sin(4 * math.pi * i / m + .8))), wl=0., ngua=14, nghieng=dict(pelvis=(6, 3 * math.sin(2 * math.pi * i / m), 0), spine_02=(4, 0, 0)))) for i, q in enumerate(W)]
        NANG = dict(G=(-.38, -.80, -.30), z=(.10, -.35, .95), c=.40, s=.25); CAO = dict(G=(-.22, -.72, .20), z=(-.34, .10, .95), c=.30, s=.25); GIUA = dict(G=(-.26, -.88, .02), z=(-.08, -.70, .70), c=.34, s=.25); BO_ = dict(G=(-.52, -.48, -.58), z=(.50, -.72, -.50), c=.46, s=.25); L = []
        for x in T_(1.40):
            q = I[int(x * FPS) % n_]; l = ms(x, .05, .44) * (1 - ms(x, .46, .60)); dm = ms(x, .46, .62) * (1 - ms(x, .82, 1.32)); b = ms(x, .42, .58) * (1 - ms(x, .90, 1.24)); q = nghieng_than(van(q, -14 * l - 24 * dm), 28 * dm - 12 * l); q = dict(buoc(q, 'l', 0, -.24 * b, .08 * vong_(x, .42, .58) + .05 * vong_(x, .90, 1.24)), dat=q['dat'] + C_(0, .08 * l - .20 * dm, .02 * l - .14 * dm)); L.append((q, dict(g=moc(x, (0, A), (.24, NANG), (.44, CAO), (.48, CAO), (.56, GIUA), (.64, BO_), (.80, BO_), (1.36, A)), ngua=14 + 12 * dm)))
        ra['danh'] = L; TR = dict(A, G=(-.55, -.62, -.70), z=(.45, -.30, .9)); ra['trung'] = trung(I, lambda x, w: dict(g=tr_(A, TR, w), ngua=14)); N = dict(A, G=(-1.05, .0, -.4), z=(-.9, -.4, 0)); ra['guc'] = nga(D, I, lambda x: dict(g=tr_(A, N, ms(x, .25, 1.0)), wl=1 - ms(x, .10, .35), ngua=14 * (1 - ms(x, .2, .6))), 'ngua_guong', -20); return ra
    def them(s, d, n, o): c = n.H['spine_05']; return dict(gui=xuong_do(n, 'spine_05') @ Matrix.Translation(-c) @ Mh((c.x, n.moc['lung'] + .09, c.z - .44), (0, .10, 1), (1, 0, 0)))
AN = lambda: Mh((0, 0, -3), (0, 0, 1), None, .01)
def O_(**k): return dict(dict(wr=1.), **k)
class CungBup:
    """Cung: đứng hạ cung, đi nhẹ cung bên hông, đánh là rút tên ở ống, lắp, kéo tới má rồi buông."""
    cao, do, vay = 1.74, ('cung', 'day1', 'day2', 'ten', 'ong'), (.36, .56)
    HA = dict(P=(.86, -.42, -.62), z=(.22, -.30, .93), x=(.10, -1, -.28))
    def dong(s, D):
        ra = {}; A = s.HA; J = D.lay(1, 'Sword_Idle', T_(D.K[1].dai('Sword_Idle'))); I = D.lay(1, 'Idle_Loop', T_(2.5)); n_ = len(I); I = [van(tron_T(q, J[i * len(J) // n_], .30), -10) for i, q in enumerate(I)]; O = lambda **k: dict(dict(cung=A, wr=0., ngua=18, mo=dict(r=.45), keo=0., ten=0.), **k); f = lambda i, m: dict(A, P=v(A['P']) + C_(0, .05 * math.sin(2 * math.pi * i / m), .02 * math.sin(4 * math.pi * i / m)))
        ra['dung'] = [(q, O(cung=dict(A, P=v(A['P']) + C_(0, 0, .02 * math.sin(2 * math.pi * i / n_ - .6))))) for i, q in enumerate(I)]
        m = 68; W = D.lay(1, 'Walk_Loop', np.arange(m) / m * D.K[1].dai('Walk_Loop')); ra['di'] = [(dict(q, dat=q['dat'] + C_(0, 0, .012 * math.sin(4 * math.pi * i / m))), O(cung=f(i, m), nghieng=dict(pelvis=(4, 0, 4 * math.sin(2 * math.pi * i / m)), spine_02=(3, 0, 0)))) for i, q in enumerate(W)]
        ra['danh'] = s.ban(D); TR = dict(A, P=(.95, -.20, -.50)); ra['trung'] = trung(I, lambda x, w: O(cung=tr_(A, TR, w))); N = dict(P=(1.0, -.25, -.3), z=(.35, -.95, .05), x=(.95, .35, .2)); ra['guc'] = nga(D, I, lambda x: O(gan=ms(x, .05, .4), cung=tr_(A, N, ms(x, .2, 1.0)), ngua=18 * (1 - ms(x, .2, .6))), 'bat', 0); return ra
    lap, DAI_BAN, THA = ('danh',), 2.40, 1.90  # đánh là bắn liên tiếp: phát này nối thẳng sang phát sau
    def ban(s, D):
        """Bắn như cung thủ thật: đứng nghiêng, vai trái và mặt hướng về đích. Hạ cung, với tay qua vai rút tên, lắp vào dây, vừa nâng cung vừa kéo
        tới khóe miệng, khuỷu tay phải ra sau thẳng hàng với mũi tên, giữ một nhịp, thả thì tay kéo trượt theo hàm ra sau tai còn tay cung đứng yên."""
        d = s.DAI_BAN; tha = s.THA; I = D.lay(1, 'Idle_Loop', T_(d) / d * 2.5); L = []
        GI = dict(P=(-.22, -1.60, .13), z=(.05, .02, 1), x=(0, -1, 0)); CHO = dict(P=(-.34, -1.14, -.28), z=(-.30, -.14, .94), x=(.10, -1, -.20))
        NEO = C_(-.278, -.09, .135); SAU = C_(-.37, .07, .14); LEN = C_(-.38, .42, .64); QUA = C_(-.66, .02, .16)
        for x, q in zip(T_(d), I):
            g = 1 - ms(x, .02, .40) + ms(x, .98, 1.45); ng = 58 + 18 * g; q = xoay_than(q, -ng); R = dict(q['R'])  # ngực mở bớt lúc lắp tên cho tay với tới dây
            for k_, w in (('neck_01', .45), ('neck_02', .7), ('head', .94)):
                if k_ in R: R[k_] = xoay((0, 0, ng * w)) @ R[k_]
            Z = xoay((0, 0, -80)); f = D.n.H['foot_l'].z; q = dict(q, R=R, dat=q['dat'] + C_(0, .02 - .03 * g, -.025), chan=dict(l=C_(.03, -.22, f), r=C_(-.03, .24, f)), goi=dict(l=C_(-.35, -.45, 0), r=C_(-.5, .1, 0)))
            for b, a in (('l', 38), ('r', -4)): R['foot_' + b] = xoay((0, 0, a + ng - 80)) @ R['foot_' + b]
            y = x if x < tha else x - d  # y: giờ tính từ đầu vòng, âm lúc đã thả tên và tay bắt đầu với về ống
            dt = x - tha; rg = math.exp(-dt * 13) * math.sin(dt * 62) if dt > 0 else 0.
            nang = 1 - ms(x, 0, .36) + ms(x, .98, 1.40); c = tr_(CHO, GI, nang); keo = ms(x, 1.04, 1.52); c['P'] = c['P'] + C_(0, -.03 * ms(x, tha, tha + .05) * (1 - ms(x, tha + .1, tha + .4)), .012 * rg); c['x'] = c['x'] + C_(0, 0, -.10 * ms(x, tha + .02, tha + .22) * (1 - ms(x, 2.2, 2.4)))
            r = dan(y, (-.5, NEO), (-.465, NEO + C_(-.05, .02, -.01)), (-.37, SAU), (-.16, SAU), (.08, C_(-.50, .26, .50)), (.30, LEN), (.44, LEN), (.58, LEN), (.74, QUA), (.90, QUA), (.98, NEO), (tha, NEO))
            q['R'] = R; vo = ms(y, -.10, .26) * (1 - ms(y, .46, .70)); L.append((q, O_(vai_r=(0, 26 * vo + 8 * ms(x, 1.1, 1.5) * (1 - ms(x, 2.1, 2.4)), 0), cung=c, r=r, neo=NEO, ong=ms(x, .08, .36) * (1 - ms(x, .40, .56)), od=ms(y, -.10, .24) * (1 - ms(y, .39, .60)), ot=ms(y, -.10, .30) * (1 - ms(y, .54, .86)), kr=dan(y, (.60, (-.72, .55, .45)), (.90, (-.95, .25, -.12))), ra=ms(y, -.16, .02) * (1 - ms(y, .62, .80)), ngang=xoay((0, 0, -58)) @ C_(1, .3, 0), huong=dan(x, (0, GI['x']), (.30, GI['x']), (.44, (.30, .85, -.42)), (.52, (-.10, .95, -.28)), (.58, (-.60, .75, -.25)), (.64, (-.92, .20, -.28)), (.71, (-.80, -.55, -.28)), (.78, (-.40, -.90, -.25)), (.86, CHO['x']), (1.2, GI['x'])), bam=ms(x, .62, .88) if x < tha else 0., k=ms(y, 1.0, 1.4) if y > .5 else 1 - ms(y, -.12, .12),
                keo=1. if .90 <= x < tha else 0., kk=keo + .012 * ms(x, 1.55, tha), rung=.045 * rg, ten=1. if .38 <= x < tha else 0., ngua=9, mo=dict(r=.40 + .55 * (ms(x, .34, .42) if x < tha else 1 - ms(x, tha - .001, tha + .035))))))
        return L
    def ve(s, d, n, o):
        m = n.moc['cung']; c = o['cung']; z = hd.chuan(v(c['z'], float)); X = v(c['x'], float); X = hd.chuan(X - z * (X @ z)); P = d.P(*v(c['P'], float)); hz = m['tren'][2]; P[2] = max(P[2], .06 + hz * abs(z[2])); day = P + X * m['day']
        if 'k' not in o and not o.get('keo'): P = P + d.day('cung', day - z * hz * .9, day + z * hz * .9, .03)
        elif not d.luot: d.ghi('cung', np.zeros(3))
        r_ = P - v(n.Hd['upperarm_l']); P = v(n.Hd['upperarm_l']) + r_ * min(1, (1.14 if 'k' in o else .95) * d.AL / np.linalg.norm(r_)); d.nam('l', P, -z, k=(.6, .1, -.75)); C = Mh(P, z, X); C3 = C.to_3x3(); nghi = C @ Vector((m['day'], 0, 0)); a, b = C @ Vector(m['tren']), C @ Vector(m['duoi']); g = xuong_do(n, 'spine_02') @ Matrix.Translation(-n.H['spine_02']); ong = g @ Mh(n.moc['ong'] + C_(.03, -.025, .18) + C_(.05, -.04, .04) * o.get('gan', 0), (-.30, .13, .94), (.8, .6, 0)); w = o['wr']; ra = dict(cung=C, ong=ong, ten=AN()); q = nghi
        if w > 0:
            Po = v(ong @ Vector((0, 0, .66))); S = v(n.Hd['upperarm_r']); k = o['ong']; R = Po * k + d.P(*o['r']) * (1 - k); bam = o.get('bam', 0); nk = o.get('kk'); trai = hd.chuan(np.cross(z, X)) * (-1 if np.cross(z, X)[0] < 0 else 1)
            if bam: R = R * (1 - bam) + bam * (v(nghi) if not nk else v(nghi) * (1 - nk) + d.P(*o['neo']) * nk)
            e = R - S; R = S + e * min(1, .95 * d.AL / np.linalg.norm(e)); hq = -v(ong.to_3x3() @ Vector((0, 0, 1))) if 'ra' not in o else hd.chuan(v(ong @ Vector((0, 0, .02))) - R); od = o['od']; h = hd.chuan(hq * od + v(o['huong'], float) * (1 - od) + 1e-6); toi = P + z * .050 - trai * .040
            if o['keo']: h = hd.chuan(toi - R)
            elif bam: h = hd.chuan(h * (1 - bam) + hd.chuan(toi - R) * bam)
            e0 = hd.chuan(np.cross(h, o.get('ngang', C_(1, .3, 0)))); e1 = hd.chuan(-z + h * (z @ h)); g_ = math.atan2(np.cross(e0, e1) @ h, e0 @ e1) % (2 * math.pi); tay_ = o.get('ot', od); kw = dict(k=(C_(-.8, .25, .35) * (1 - od) + C_(-.8, .3, -.4) * od) if 'k' not in o else v(o['kr'], float) * (1 - od) * (1 - o['k']) + C_(-.35, .85, .50) * (1 - od) * o['k'] + C_(-.80, .62, .40) * od, wu=2., wk=.6 + 14 * o.get('k', 0) + 5 * o.get('ra', 0))
            g_ = d.lan('r', R, h, e0, g_, o['ra'], tudo=not o['ten'], **kw) if 'ra' in o else g_ * (1 - tay_); d.nam('r', R, rot(h, g_)[0] @ e0, u=h, w=w, **kw)
            if o['ten']: ra['ten'] = Mh(R, h, v(n.Q['hand_r'] @ Vector(n.truc_nam['r'])))
            if o['keo']: q = Vector(R)
        elif not d.luot: d.nam('r', P, z, w=0.)
        if q is nghi: q = nghi + C3 @ Vector((o.get('rung', 0), 0, 0))
        for t, e in (('day1', a), ('day2', b)): h = e - q; ra[t] = Mh(q, h, (0, 1, .01), h.length)
        return ra
class LaoDay:
    """Lao: đứng rình mũi lao chúc xuống, đi rón rén giơ lao ngang tai, đánh là lấy đà ném rồi với ra lưng rút cây khác."""
    cao, do, vay = 1.86, ('lao', 'bao'), (.30, .57, False); ru = 15.
    A = dict(P=(-.82, -.42, -.40), z=(.10, -.82, -.55), u=(.05, -1, -.3), k=(-.6, .6, -.5)); DI = dict(P=(-.80, .02, .34), z=(.10, -1, .06), u=(.1, -.1, 1), k=(-.8, .1, -.6)); T = dict(P=(.62, -.72, -.36), a=(-.15, .10, -1), u=(-.15, -1, .15))
    def dong(s, D):
        ra = {}; A, TT = s.A, s.T; cr = D.lay(1, 'Crouch_Idle_Loop', np.zeros(1))[0]; J = D.lay(1, 'Sword_Idle', T_(D.K[1].dai('Sword_Idle'))); n_ = len(J); I = [van(tron_T(q, cr, .30), -12) for q in J]; O = lambda **k: dict(dict(r=A, l=TT, wl=1., ngua=24, mo=dict(l=.25), lao=1.), **k); lc = lambda a, x, y, z: dict(a, P=v(a['P']) + C_(x, y, z))
        ra['dung'] = [(q, O(r=lc(A, 0, 0, .02 * math.sin(2 * math.pi * i / n_ - .6)), l=lc(TT, 0, 0, .02 * math.sin(2 * math.pi * i / n_ - .2)))) for i, q in enumerate(I)]
        m = 90; W = D.lay(1, 'Walk_Loop', np.arange(m) / m * D.K[1].dai('Walk_Loop')); K = D.lay(1, 'Crouch_Fwd_Loop', np.arange(m) / m * 2.0); ra['di'] = [(tron_T(a, b, .42), O(r=lc(s.DI, 0, .05 * math.sin(2 * math.pi * i / m), .03 * math.sin(4 * math.pi * i / m)), l=lc(TT, 0, -.08 * math.sin(2 * math.pi * i / m), .06), ngua=30)) for i, (a, b) in enumerate(zip(W, K))]
        LUI = dict(P=(-.80, .42, .36), z=(.10, -1, .16), u=(-.1, .2, 1), k=(-.8, .3, -.4)); NEM = dict(P=(-.36, -.80, .36), z=(.02, -1, -.10), u=(0, -.8, .6), k=(-.8, .1, -.3)); QUA = dict(P=(-.05, -.72, -.55), z=(.2, -.5, -.8), u=(.2, -.7, -.7), k=(-.8, .2, .0)); RUT = dict(P=(-.52, .42, .34), z=(-.15, .10, 1), u=(.1, 1, .1), k=(-.8, -.3, .7)); CHI = dict(P=(.62, -1.20, .24), a=(.0, -.35, -1), u=(.05, -1, .25)); L = []
        for x in T_(1.80):
            q = I[int(x * FPS) % n_]; l = ms(x, .0, .40) * (1 - ms(x, .42, .58)); dm = ms(x, .40, .58) * (1 - ms(x, .78, 1.25)); b = ms(x, .34, .54) * (1 - ms(x, 1.25, 1.62)); q = nghieng_than(van(q, -36 * l + 44 * dm), 18 * dm - 14 * l); q = dict(buoc(q, 'l', 0, -.30 * b, .10 * vong_(x, .34, .54) + .06 * vong_(x, 1.25, 1.62)), dat=q['dat'] + C_(0, .12 * l - .24 * dm, .05 * l - .06 * dm))
            r = moc(x, (0, A), (.18, s.DI), (.40, LUI), (.43, LUI), (.56, NEM), (.74, QUA), (.82, QUA), (1.00, dict(P=(-1.02, -.35, .40), z=(-.45, -.85, .25), u=(-.3, -.3, 1), k=(-.8, .1, -.4))), (1.16, RUT), (1.22, RUT), (1.48, s.DI), (1.78, A)); L.append((q, O(r=r, l=tr_(TT, CHI, ms(x, .02, .34) * (1 - ms(x, .42, .62))), ngua=24 - 4 * dm, mo=dict(l=.15, r=.95 - .6 * ms(x, .55, .60) * (1 - ms(x, 1.10, 1.20))), lao=0. if .56 <= x < 1.20 else 1.)))
        ra['danh'] = L; TR = dict(A, P=(-.85, -.15, -.30)); ra['trung'] = trung(I, lambda x, w: O(r=tr_(A, TR, w))); N = dict(P=(-1.20, -.60, -.4), z=(-.75, .65, .0), u=(-1, -.5, 0), k=(-.6, .6, .4)); ra['guc'] = nga(D, I, lambda x: O(r=tr_(A, N, ms(x, .25, 1.0)), wl=1 - ms(x, .10, .35), ngua=24 * (1 - ms(x, .2, .6))), 'ngua', 24); return ra
    def ve(s, d, n, o):
        r, l = o['r'], o['l']; z = hd.chuan(v(r['z'], float)); P = d.P(*v(r['P'], float)); P[2] = max(P[2], .05); w = o['wl']
        for h, dr in ((.85, 1), (.62, -1)):
            if P[2] + dr * z[2] * h < .035: q = dr * (.035 - P[2]) / h; k = math.hypot(z[0], z[1]); z = np.r_[z[:2] * math.sqrt(max(0, 1 - q * q)) / k, q]
        if o['lao']: P = P + d.day('lao', P - z * .62, P + z * .85, .035)
        elif not d.luot: d.ghi('lao', np.zeros(3))
        S = v(n.Hd['upperarm_r']); e = P - S; P = S + e * min(1, .94 * d.AL / np.linalg.norm(e)); d.nam('r', P, z, u=r['u'], k=r['k'], wu=.6)
        if w > 0 or not d.luot: d.nam('l', d.P(*v(l['P'], float)), l['a'], L='long', u=l['u'], k=C_(.45, .15, -1), w=w, wu=.35, wk=1.4)
        c = n.H['spine_05']; bao = xuong_do(n, 'spine_05') @ Matrix.Translation(-c) @ Mh((c.x + .06, n.moc['lung'], c.z - .80), (-.20, .08, 1), (1, 0, .0)); return dict(bao=bao, lao=Mh(P - z * .62, z) if o['lao'] else AN())
class QuangLua:
    """Quăng lửa: tay phải nâng nồi lửa, tay trái cầm đuốc; đánh là vung nồi qua vai ném, móc nồi khác ở hông rồi châm lửa."""
    cao, do, vay = 1.80, ('noi', 'duoc', 'lua1', 'lua2'), (.24, .56, False); ru = 38.
    R_ = dict(P=(-.62, -.72, -.42), a=(.0, .0, 1), u=(-.10, -1, .05), k=(-.5, .4, -.8)); L_ = dict(P=(.72, -.70, -.30), z=(.18, -.12, 1), k=(.6, .3, -.8))
    def dong(s, D):
        ra = {}; R0, L0 = s.R_, s.L_; I = D.lay(2, 'Idle_Lantern_Loop', T_(2.5)); n_ = len(I); I = [van(q, -4) for q in I]; dc = lambda a, x, y, z: dict(a, P=v(a['P']) + C_(x, y, z)); O = lambda i, **k: dict(dict(r=R0, l=L0, wr=1., wl=1., mo=dict(r=.38), ngua=16, noi=1., chay=1., tat=1., i=i, nghieng=dict(spine_02=(5, 0, 0))), **k)
        ra['dung'] = [(q, O(i, r=dc(R0, 0, 0, .025 * math.sin(2 * math.pi * i / n_ - .6)), l=dc(L0, .02 * math.sin(2 * math.pi * i / n_), 0, .02 * math.sin(2 * math.pi * i / n_ + .7)))) for i, q in enumerate(I)]
        m = 100; W = D.lay(2, 'Walk_Carry_Loop', np.arange(m) / m * D.K[2].dai('Walk_Carry_Loop')); W = [doi(q) for q in W]; ra['di'] = [(q, O(i * 5 // 5, r=dc(R0, 0, .03 * math.sin(2 * math.pi * i / m), .03 * math.sin(4 * math.pi * i / m + .8)), l=dc(L0, 0, -.03 * math.sin(2 * math.pi * i / m), .10 + .03 * math.sin(4 * math.pi * i / m + .8)), nghieng=dict(pelvis=(5, 0, 0), spine_02=(9, 0, 0)), ngua=18)) for i, q in enumerate(W)]
        LUI = dict(P=(-.80, .22, .42), a=(.0, -.25, 1), u=(-.2, .9, .3), k=(-.8, -.1, -.5)); NEM = dict(P=(-.40, -.80, .42), a=(.1, -1, .35), u=(0, -.3, 1), k=(-.8, .1, -.4)); QUA = dict(P=(-.18, -.75, -.55), a=(.4, .2, -1), u=(.1, -1, -.4), k=(-.8, .2, -.2)); HONG = dict(P=(-.88, -.20, -.80), a=(.15, -.45, .9), u=(-.2, -.8, -.5), k=(-.5, .8, -.2)); CHAM = dict(P=(-.30, -.92, -.40), a=(0, 0, 1), u=(.2, -1, .05), k=(-.6, .4, -.7)); DC = dict(P=(.46, -.92, .02), z=(-.90, -.10, .34), k=(.8, .1, -.4)); L = []
        for x in T_(2.0):
            q = I[int(x * FPS) % n_]; l = ms(x, 0, .42) * (1 - ms(x, .44, .60)); dm = ms(x, .42, .60) * (1 - ms(x, .76, 1.15)); b = ms(x, .36, .56) * (1 - ms(x, 1.1, 1.45)); q = nghieng_than(van(q, -28 * l + 34 * dm), 18 * dm - 12 * l); q = dict(buoc(q, 'l', 0, -.24 * b, .08 * vong_(x, .36, .56) + .05 * vong_(x, 1.1, 1.45)), dat=q['dat'] + C_(0, .10 * l - .18 * dm, -.03 * l - .06 * dm))
            r = moc(x, (0, R0), (.40, LUI), (.44, LUI), (.57, NEM), (.76, QUA), (.82, QUA), (1.10, HONG), (1.16, HONG), (1.44, CHAM), (1.66, CHAM), (1.97, R0)); L.append((q, O(int(x * 60), r=r, l=tr_(L0, DC, ms(x, 1.18, 1.48) * (1 - ms(x, 1.62, 1.92))), ngua=16 + 4 * dm, noi=1. if x < .565 or x >= 1.13 else 0., chay=1. if x < .565 else ms(x, 1.48, 1.66), mo=dict(r=.38 - .22 * ms(x, .55, .6) * (1 - ms(x, .95, 1.1))))))
        ra['danh'] = L; ra['trung'] = trung(I, lambda x, w: O(int(x * 60), r=tr_(R0, dc(R0, -.1, .10, .10), w), l=tr_(L0, dc(L0, .1, .05, .10), w))); Nl = dict(P=(1.05, .1, -.3), z=(.25, -.95, .15), k=(.6, .6, .4)); Nr = dict(P=(-1.0, -.3, -.2), a=(-.1, 0, 1), u=(-1, -.2, 0), k=(-.6, .6, 0)); ra['guc'] = nga(D, I, lambda x: O(int(x * 60), r=tr_(R0, Nr, ms(x, .15, .9)), l=tr_(L0, Nl, ms(x, .15, .9)), ngua=16 * (1 - ms(x, .2, .6)), nghieng=dict(spine_02=(5 * (1 - ms(x, .2, .6)), 0, 0)), chay=1 - .999 * ms(x, 1.0, 1.5), tat=1 - .999 * ms(x, 1.1, 1.6)), 'bat_guong', 25); return ra
    def ve(s, d, n, o):
        r, l, i = o['r'], o['l'], o['i']; nl = lambda p: 1 + .16 * math.sin(i * .628 + p) + .09 * math.sin(i * 1.257 + p * 2); up = Vector((0, 0, 1)); ra = {}; tam = lambda b, P: v(n.Hd['upperarm_' + b]) + (P - v(n.Hd['upperarm_' + b])) * min(1, .94 * d.AL / np.linalg.norm(P - v(n.Hd['upperarm_' + b]))); a = hd.chuan(v(r['a'], float)); P = d.P(*v(r['P'], float)); P[2] = max(P[2], .06); P = tam('r', P)
        P = P + d.day('noi', P - a * .02, P + a * .14, .10); d.nam('r', P, a, L='long', u=r['u'], k=r['k'], wu=.8); t = Vector(a).lerp(up, .3).normalized() if a[2] > -.3 else Vector(a); N = Mh(P - a * .012, t); ra['noi'] = N if o['noi'] else AN()
        z = hd.chuan(v(l['z'], float)); Q = d.P(*v(l['P'], float)); Q[2] = max(Q[2], .05 + .2 * max(z[2], 0)); Q = tam('l', Q); Q = Q + d.day('duoc', Q - z * .20, Q + z * .36, .04); d.nam('l', Q, -z, k=l['k']); ra['duoc'] = Mh(Q - z * .20, z); m1, m2 = N @ Vector((0, 0, .17)), Vector(Q + z * .27); m2.z = max(m2.z, .03)
        ra['lua1'] = Mh(m1, up * 2 + t, None, nl(0)) @ Matrix.Scale(max(o['chay'], .001), 4) if o['noi'] and o['chay'] > 0 else AN(); ra['lua2'] = Mh(m2, up * 2 + Vector(z), None, nl(2)) @ Matrix.Scale(o['tat'], 4); return ra
class KeoLuy:
    """Kéo xe cọc: hai tay nắm dây vắt qua vai, đi còng lưng kéo; đánh là quay người quăng cả xe cọc một vòng ra trước."""
    cao, do, vay = 2.18, ('truot', 'day1', 'day2'), (.27, .57); ru = 20.
    def dong(s, D):
        ra = {}; I = D.lay(1, 'Sword_Idle', T_(D.K[1].dai('Sword_Idle'))); n_ = len(I); N0 = dict(pelvis=(6, 0, 0), spine_02=(5, 0, 0)); O = lambda **k: dict(dict(ngua=22, nghieng=N0, goc=-180., cao_=0., xa=1.75, vai=1., wl=1., nh=0.), **k); ra['dung'] = [(q, O(nh=.02 * math.sin(2 * math.pi * i / n_ - .6))) for i, q in enumerate(I)]
        m = 104; P = D.lay(1, 'Push_Loop', np.arange(m) / m * D.K[1].dai('Push_Loop')); W = D.lay(1, 'Walk_Loop', np.zeros(1))[0]; ra['di'] = [(q, O(nh=.03 * math.sin(4 * math.pi * i / m), nghieng=dict(pelvis=(-4, 0, 0), spine_02=(-10, 0, 0)), ngua=34, xa=1.95 + .04 * math.sin(4 * math.pi * i / m), cao_=.008 * (1 + math.sin(8 * math.pi * i / m)))) for i, q in enumerate(P)]; L = []
        for x in T_(2.1):
            a = float(dan(x, (0, -180), (.30, -180), (.62, -165), (1.02, -18), (1.24, -12), (2.05, -180))); g = float(dan(x, (0, 0), (.50, -118), (.62, -106), (1.02, 38), (1.24, 43), (1.66, -36), (2.06, 0))); q = xoay_than(I[int(x * FPS) % n_], g); u_ = xoay((0, 0, a)) @ C_(0, -1, 0); tr = ms(x, .10, .46) * (1 - ms(x, 1.60, 1.98)); lui = ms(x, .34, .60) * (1 - ms(x, .98, 1.25)); n2 = ms(x, .62, .80) * (1 - ms(x, 1.05, 1.30)); q = dict(q, dat=q['dat'] - v(u_) * [1, 1, 0] * .17 * n2 + C_(0, 0, -.09 * lui)); R = q['R'] = dict(q['R']); tn = np.cross(C_(0, 0, 1), u_); q['chan'] = {b: q['chan'][b] + C_(0, 0, .10 * sum(vong_(x, *t) for t in ts)) for b, ts in dict(r=((.10, .30), (.62, .80), (1.30, 1.52), (1.78, 1.92)), l=((.28, .48), (.80, .98), (1.50, 1.72), (1.92, 2.06))).items()}
            for k_, w in (('pelvis', .4), ('spine_01', .6), ('spine_02', .8), ('spine_03', 1)): R[k_] = v(Quaternion(Vector(tn), math.radians(-13 * n2 * w)).to_matrix()) @ R[k_]
            for k_, w in (('neck_01', .5), ('head', 1)): R[k_] = xoay((0, 0, -46 * w * ms(x, .62, .85) * (1 - ms(x, 1.24, 1.6)))) @ R[k_]
            bay = vong_(x, .60, 1.02); L.append((q, O(nghieng={k_: tuple(v(b_) * (1 - tr)) for k_, b_ in N0.items()}, goc=a, cao_=.34 * bay, xa=1.75 + .12 * bay, vai=1 - tr, g=g, lat=ms(x, .06, .30) * (1 - ms(x, 1.58, 1.84)))))
        ra['danh'] = L; ra['trung'] = trung(I, lambda x, w: O(nh=.05 * w), .8); ra['guc'] = nga(D, I, lambda x: O(ngua=22 * (1 - ms(x, .2, .6)), nghieng={k_: tuple(v(b_) * (1 - ms(x, .2, .6))) for k_, b_ in N0.items()}, xa=1.75 + .95 * ms(x, .25, 1.1), vai=1 - ms(x, .3, .8), wl=1 - ms(x, .10, .35), nga=ms(x, .3, .9)), 'ngua_guong', 12); return ra
    def ve(s, d, n, o):
        k = o['vai']; u = xoay((0, 0, o['goc'])) @ C_(0, -1, 0); S = {b: v(n.Hd['upperarm_' + b]) for b in 'lr'}; m_ = v(n.Q['spine_05'].to_matrix()); V_ = v(xuong_do(n, 'spine_05') @ (n.moc['vai'] - n.H['spine_05'])); T = V_ + m_ @ C_(-.01, -.17, -.02); h1 = hd.chuan(m_ @ C_(.24, -.55, -.78)); G1 = T + h1 * (.30 + o['nh']) * d.AL; ft = xoay((0, 0, o.get('g', 0.))) @ C_(0, -1, 0); G2 = d.P(0, 0, -.42) + xoay((0, 0, o.get('g', 0.))) @ C_(-.1, 0, 0) * d.AL + hd.chuan(u + ft * 1.2) * d.AL; M2 = u * (o['xa'] + .02) + C_(0, 0, .34 + o['cao_']); h2 = hd.chuan(G2 - M2)
        ng = o.get('nga', 0.); G2 = G2 * (1 - ng) + (S['r'] + d.AL * C_(-.42, -.80, -.12)) * ng; G = G1 * k + G2 * (1 - k); G[2] = max(G[2], .05); h = hd.chuan(h1 * k + h2 * (1 - k) + 1e-6); G = G + d.day('day', G - h * .04, G + h * .44 * d.AL, .05); e = G - S['r']; G = S['r'] + e * min(1, .94 * d.AL / np.linalg.norm(e)); kn = xoay((0, 0, o.get('g', 0.))); d.nam('r', G, h, k=kn @ C_(-.6, .2, -.9), wk=1.6); c = (.34 * k + .24 * (1 - k)) * d.AL; lat = o.get('lat', 0.); w = o['wl'] * (1 - math.sin(math.pi * lat) ** 2) if 0 < lat < 1 else o['wl']; hl = rot(hd.chuan(np.cross(h, C_(0, 0, -1))), math.pi * lat)[0] @ h if lat else h; Gl = G + h * c; e = Gl - S['l']
        if w > 0 or not d.luot: d.nam('l', S['l'] + e * min(1, .95 * d.AL / np.linalg.norm(e)), hl, w=w, k=kn @ C_(.6, .2, -.9), wk=1.6)
        cuoi = G + h * (c * (1 if w > .5 else .3) + .10); cuoi[2] = max(cuoi[2], .03); u = Vector(u); P = u * (o['xa'] + .95); P.z = o['cao_']; ra = dict(truot=Mh(P, (0, 0, 1), u)); M = P - u * .93; M.z = .34 + o['cao_']; W = Vector(V_) + Vector((0, 0, .012)); dau = Vector(cuoi); kv = ms(k, .45, 1); giua = W * kv + Vector(G - h * .06) * (1 - kv)
        a_ = Vector(cuoi); b_ = giua if k > .5 else giua; 
        for t, a, b in (('day1', a_, b_), ('day2', b_, M)): h_ = b - a; ra[t] = Mh(a, h_, (1, .01, 0), h_.length)
        return ra
class VachDa:
    """Khiên và chùy, năm động tác đã duyệt."""
    cao, do, vay = 2.02, ('khien', 'chuy'), (.30, .525); day_vay = 0.
    def dong(s, D):
        if not D.n.do: D.n.do = [bpy.data.objects.new(x, None) for x in s.do]; [bpy.context.scene.collection.objects.link(o) for o in D.n.do]; D.n.do[0].scale = [.72] * 3
        return canh_vach(D)
    def dat(s, n, o):
        ra = {}
        for x, g in zip(s.do, n.do): q = g.rotation_quaternion if g.rotation_mode == 'QUATERNION' else g.rotation_euler.to_quaternion(); ra[x] = Matrix.Translation(g.location) @ q.to_matrix().to_4x4() @ Matrix.Diagonal((*g.scale, 1))
        return ra
BO = dict(vach_da=VachDa, sao_vot=SaoVot, cung_bup=CungBup, lao_day=LaoDay, quang_lua=QuangLua, loi_bun=LoiBun, bay_ho=BayHo, keo_luy=KeoLuy)
