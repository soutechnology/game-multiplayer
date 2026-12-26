"""Mỗi lính một bộ cử động riêng và cách cầm đồ. Đồ nghề là xương riêng trong khung lính, thế tính theo toạ độ thế giới."""
from dong_bo import *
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
def tron_o(a, b, w):
    """Trộn hai tuỳ chọn tay."""
    ra = {}
    for k in ('l', 'r'):
        A, B = a.get(k), b.get(k)
        if A is None and B is None: continue
        if A is None: ra[k] = dict(B, w=B.get('w', 1) * w); continue
        if B is None: ra[k] = dict(A, w=A.get('w', 1) * (1 - w)); continue
        f = lambda x, m: v(A.get(x, m), float) * (1 - w) + v(B.get(x, m), float) * w; g = lambda x, m: A.get(x, m) * (1 - w) + B.get(x, m) * w; kh = (.6 if k == 'l' else -.6, .4, -.8); ra[k] = dict(p=f('p', 0), d=f('d', 0), u=f('u', 0), k=f('k', kh), w=g('w', 1), theo=g('theo', 0))
    return ra
def nga(D, I, ham, d=1.62):
    """Ngã ngửa, ham(x)->tuỳ chọn tay lúc còn đứng."""
    t = T_(d); G = D.lay(1, 'Death01', t); L = []
    for x, g in zip(t, G):
        k_ = ms(x, .85, 1.45); tb = (g['chan']['l'][0] + g['chan']['r'][0]) / 2
        for b, dx in (('l', .11), ('r', -.13)): g['chan'][b] = g['chan'][b] + C_((tb + dx - g['chan'][b][0]) * k_ * .75, 0, 0)
        L.append((tron_T(I[0], g, ms(x, 0, .25)), ham(x)))
    return L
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
class SaoVot:
    """Giáo dài hai tay: đứng thủ mũi chếch, đi ôm giáo, đánh là lao tới đâm thẳng."""
    cao, do, vay = 1.94, ('giao',), (.33, .56); DAI = 2.80
    THU = dict(p=(-.20, -.10, -.34), z=(.36, -.72, .66), cach=.60)
    def tay(s, g):
        z = hd.chuan(v(g['z'], float)); p = v(g['p'], float); return dict(r=dict(p=p, d=-z, u=(.30, -.35, -.9), k=(-.55, .75, -.35)), l=dict(p=p + z * g['cach'], d=-z, u=(-.75, -.45, .30), k=(.7, .1, -.75)))
    def g(s, x, *K): return dict(p=dan(x, *[(t, a['p']) for t, a in K]), z=dan(x, *[(t, a['z']) for t, a in K]), cach=float(dan(x, *[(t, a['cach']) for t, a in K])))
    def dong(s, D):
        ra = {}; O = lambda g, **k: dict(tay=s.tay(g), giao=1., **k); A = s.THU
        I = [van(q, -18) for q in D.lay(1, 'Sword_Idle', T_(D.K[1].dai('Sword_Idle')))]; ra['dung'] = [(q, O(dict(A, p=v(A['p']) + C_(0, 0, .010 * math.sin(2 * math.pi * i / len(I) - .6)), z=v(A['z']) + C_(0, 0, .012 * math.sin(2 * math.pi * i / len(I)))), ngua=15)) for i, q in enumerate(I)]
        W = D.lay(1, 'Walk_Loop', T_(D.K[1].dai('Walk_Loop'))); DI = dict(p=(-.22, -.16, -.36), z=(.42, -.42, .80), cach=.58); n_ = len(W); ra['di'] = [(q, O(dict(DI, p=v(DI['p']) + C_(0, .02 * math.sin(2 * math.pi * i / n_), .012 * math.sin(4 * math.pi * i / n_ + .8)), z=v(DI['z']) + C_(.03 * math.sin(2 * math.pi * i / n_), 0, 0)), ngua=16, nghieng=dict(pelvis=(3, 0, 0), spine_02=(2, 0, 0)))) for i, q in enumerate(W)]
        LUI = dict(p=(-.30, .20, -.28), z=(.16, -.98, .10), cach=.60); DAM = dict(p=(-.02, -.42, -.16), z=(.02, -1, -.02), cach=.40); L = []
        for x in T_(1.15):
            q = I[int(x * FPS) % len(I)]; l = ms(x, .0, .32) * (1 - ms(x, .36, .50)); dm = ms(x, .34, .50) * (1 - ms(x, .72, 1.12)); b = ms(x, .30, .48) * (1 - ms(x, .74, 1.08)); nh = .09 * math.sin(math.pi * np.clip((x - .30) / .18, 0, 1)) + .06 * math.sin(math.pi * np.clip((x - .74) / .34, 0, 1)); q = van(q, -14 * l + 34 * dm)
            q = dict(q, dat=q['dat'] + C_(0, .10 * l - .32 * dm, -.03 * l - .13 * dm), chan=dict(l=q['chan']['l'] + C_(0, -.36 * b, nh), r=q['chan']['r'])); R = q['R'] = dict(q['R'])
            for k_, w in (('pelvis', .3), ('spine_01', .5), ('spine_02', .8), ('spine_03', 1)): R[k_] = xoay(((16 * dm - 5 * l) * w, 0, 0)) @ R[k_]
            L.append((q, O(s.g(x, (0, A), (.32, LUI), (.36, LUI), (.48, DAM), (.70, DAM), (1.13, A)), ngua=15 + 6 * dm)))
        ra['danh'] = L; TR = dict(p=(-.26, .0, -.26), z=(.42, -.62, .66), cach=.56)
        ra['trung'] = [(giat(I, x, ms(x, 0, .09) * (1 - ms(x, .16, .60)), ms(x, .02, .13) * (1 - ms(x, .26, .60))), O(s.g(x, (0, A), (.13, TR), (.26, TR), (.60, A)), ngua=15)) for x in T_(.62)]
        ham = lambda x: dict(tay=tron_o(s.tay(A), {}, ms(x, .12, .5)), giao=1 - ms(x, .15, .5), ngua=15 * (1 - ms(x, .2, .6))); ra['guc'] = nga(D, I, ham); return ra
    def dat(s, n, o):
        """Thế của giáo: gốc là chỗ tay phải nắm."""
        r, l = long(n, 'r'), long(n, 'l'); w = o['giao']; z2 = truc(n, 'r') * -1; zt = (l - r).normalized(); z = Matrix(Mh((0, 0, 0), zt).to_3x3()).to_quaternion().slerp(Matrix(Mh((0, 0, 0), z2).to_3x3()).to_quaternion(), 1 - w) @ Vector((0, 0, 1)); sau, truoc = 0.75, s.DAI - .75
        for h, dr in ((truoc, 1), (sau, -1)):  # không cắm xuống đất
            if r.z + dr * z.z * h < .03: z.z = dr * (.03 - r.z) / h; q = math.sqrt(max(1e-6, 1 - z.z ** 2)); k = math.hypot(z.x, z.y); z.x *= q / k; z.y *= q / k
        return dict(giao=Mh(r - z * sau, z))
class CungBup:
    """Cung: đứng hạ cung, đi ôm cung, đánh là rút tên, lắp, kéo tới má rồi buông."""
    cao, do, vay = 1.74, ('cung', 'day1', 'day2', 'ten', 'ong'), (.36, .56)
    HA = dict(l=dict(p=(.30, -.30, -.40), d=(.25, .30, -1), u=(-.1, -1, -.35), k=(.8, .5, -.4)), r=dict(p=(-.30, -.16, -.42), d=(-.1, -.6, -.8), u=(.2, -.5, -.85), k=(-.6, .8, -.3)))
    def dong(s, D):
        ra = {}; A = s.HA; bt = lambda a, dz: {b: dict(q, p=v(q['p']) + C_(0, 0, dz)) for b, q in a.items()}
        J = D.lay(1, 'Sword_Idle', T_(D.K[1].dai('Sword_Idle'))); I = D.lay(1, 'Idle_Loop', T_(D.K[1].dai('Idle_Loop'))); I = [dict(van(tron_T(q, J[i * len(J) // len(I)], .30), -10)) for i, q in enumerate(I)]; n_ = len(I); ra['dung'] = [(q, dict(tay=bt(A, .010 * math.sin(2 * math.pi * i / n_ - .6)), mo=dict(r=.45), ngua=18, keo=0., ten=0., ngang=0.)) for i, q in enumerate(I)]
        W = D.lay(1, 'Walk_Loop', T_(D.K[1].dai('Walk_Loop'))); m = len(W); ra['di'] = [(q, dict(tay=dict(l=dict(A['l'], p=v(A['l']['p']) + C_(.02, .05 * math.sin(2 * math.pi * i / m), .012 * math.sin(4 * math.pi * i / m + .8)))), mo=dict(r=.45), ngua=18, keo=0., ten=0., ngang=0., nghieng=dict(pelvis=(3, 0, 0), spine_02=(2, 0, 0)))) for i, q in enumerate(W)]
        GI = dict(p=(.10, -.60, .06), d=(0, .08, -1), u=(-.10, -1, .02), k=(.75, .1, -.65)); LAP = dict(p=(.05, -.42, .02), d=(0, .1, -1), u=(.05, -1, 0), k=(-.8, .2, -.3)); KEO = dict(p=(.02, -.15, .10), d=(0, .05, -1), u=(.12, -1, -.04), k=(-.75, .6, .45)); ONG = dict(p=(-.24, .16, -.30), d=(-.4, .5, -.8), u=(-.1, .5, -.9), k=(-.9, .4, .2)); BUONG = dict(KEO, p=(-.13, .0, .11), u=(-.10, -.8, .45)); L = []
        for x in T_(1.70):
            q = I[int(x * FPS) % n_]; e = ms(x, .30, .80) * (1 - ms(x, 1.28, 1.66)); q = tron_T(q, J[int(x * FPS) % len(J)], .45 * e); dt = max(0., x - 1.10); g = math.exp(-dt * 14) * math.sin(dt * 60) * (dt > 0); q = van(q, -40 * e); q['dat'] = q['dat'] + C_(0, .05 * e, 0); b = e; q['chan'] = dict(l=q['chan']['l'] + C_(0, -.05 * b, 0), r=q['chan']['r'] + C_(-.02 * b, .10 * b, 0))
            f = lambda a, b_, w: tron_o(dict(z=0, r=a), dict(r=b_), w)['r']; r = A['r']
            for t0, t1, B_ in ((.0, .22, ONG), (.30, .58, LAP), (.64, .96, KEO), (1.10, 1.16, BUONG), (1.30, 1.68, A['r'])): r = f(r, B_, ms(x, t0, t1))
            l = tron_o(dict(l=A['l']), dict(l=GI), ms(x, .22, .62) * (1 - ms(x, 1.30, 1.66)))['l']; l['p'] = l['p'] + C_(0, -.012 * g, .01 * g)
            keo = 1. if .58 <= x < 1.10 else 0.; L.append((q, dict(tay=dict(l=l, r=r), mo=dict(r=.45 + .35 * ms(x, .15, .25) * (1 - ms(x, 1.10, 1.13))), ngua=18, keo=keo, rung=.05 * g, ten=1. if .22 <= x < 1.10 else 0., ngang=ms(x, .30, .58), bay=x >= 1.10)))
        ra['danh'] = L; ra['trung'] = [(giat(I, x, ms(x, 0, .09) * (1 - ms(x, .16, .60)), ms(x, .02, .13) * (1 - ms(x, .26, .60))), dict(tay=A, mo=dict(r=.45), ngua=18, keo=0., ten=0., ngang=0.)) for x in T_(.62)]
        ra['guc'] = nga(D, I, lambda x: dict(tay=tron_o(A, {}, ms(x, .12, .5)), mo=dict(r=.45), ngua=18 * (1 - ms(x, .2, .6)), keo=0., ten=0., ngang=0.)); return ra
    def dat(s, n, o):
        P, Q = n.moc['cung'], n.moc['ten']; l, r = long(n, 'l'), long(n, 'r'); z = -truc(n, 'l'); u = n.Q['hand_l'] @ (n.H['middle_01_l'] - n.H['hand_l']); C = Mh(l, z, u); nghi = C @ Vector((P['day'], 0, 0)); a, b = C @ Vector(P['tren']), C @ Vector(P['duoi']); k = o.get('keo', 0); giua = r.copy() if k else nghi + (C.to_3x3() @ Vector((1, 0, 0))) * o.get('rung', 0); ra = dict(cung=C)
        for t, e in (('day1', a), ('day2', b)): h = e - giua; ra[t] = Mh(giua, h, (0, 1, .01), h.length)
        if k: h = (l + Vector((0, 0, .02)) - r).normalized(); ra['ten'] = Mh(r, h)
        elif o.get('ten'): w = o['ngang']; h = (Vector((.1, .2, 1)).normalized() * (1 - w) + (l + Vector((0, 0, .02)) - r).normalized() * w).normalized(); ra['ten'] = Mh(r - h * .0, h)
        else: ra['ten'] = Mh((0, 0, -3), (0, 0, 1), None, .01)
        g = xuong_do(n, 'pelvis') @ Matrix.Translation(-n.H['pelvis']); ra['ong'] = g @ Mh(n.moc['ong'], (-.30, .42, .85), (.8, .6, 0)); return ra
class LaoDay(SaoVot):
    """Lao: cầm lao ngang vai sẵn ném, đi lom khom, đánh là lấy đà ném rồi với ra lưng rút cây khác."""
    cao, do, vay = 1.86, ('lao', 'bao'), (.30, .57, False)
    A = dict(p=(-.27, -.10, .10), d=(.10, -.95, .26), u=(-.1, .30, .95), k=(-.8, .2, -.6))
    def dong(s, D):
        ra = {}; A = s.A; I = [van(q, -14) for q in D.lay(1, 'Sword_Idle', T_(D.K[1].dai('Sword_Idle')))]; n_ = len(I); TT = dict(p=(.30, -.36, -.18), d=(-.5, .2, -.8), u=(.15, -1, .15), k=(.8, .1, -.6)); O = lambda r, l=None, **k: dict(dict(tay=dict(r=r, **(dict(l=l) if l else {})), mo=dict(l=.25), lao=1., ngua=16), **k); lc = lambda a, dz: dict(a, p=v(a['p']) + C_(0, 0, dz))
        ra['dung'] = [(q, O(lc(A, .010 * math.sin(2 * math.pi * i / n_ - .6)), lc(TT, .012 * math.sin(2 * math.pi * i / n_ - .2)))) for i, q in enumerate(I)]
        W = D.lay(1, 'Walk_Loop', T_(D.K[1].dai('Walk_Loop'))); m = len(W); ra['di'] = [(q, O(dict(A, p=v(A['p']) + C_(0, .03 * math.sin(2 * math.pi * i / m), .014 * math.sin(4 * math.pi * i / m + .8))), nghieng=dict(pelvis=(5, 0, 0), spine_02=(4, 0, 0)), ngua=20)) for i, q in enumerate(W)]
        LUI = dict(p=(-.40, .30, .20), d=(.06, -.96, .22), u=(-.2, .35, .9), k=(-.7, .5, -.3)); NEM = dict(p=(-.10, -.52, .22), d=(0, -1, -.05), u=(-.05, -.75, .65), k=(-.9, .2, -.1)); QUA = dict(p=(.12, -.42, -.30), d=(.2, -.6, -.8), u=(.1, -.8, -.5), k=(-.9, .2, .1)); RUT = dict(p=(-.17, .12, .24), d=(.10, .15, 1), u=(.1, .9, .15), k=(-.7, -.5, .7)); CHI = dict(p=(.22, -.58, .10), d=(-.2, .2, -1), u=(.05, -1, .1), k=(.8, .1, -.5)); L = []
        for x in T_(1.80):
            q = I[int(x * FPS) % n_]; l = ms(x, .0, .40) * (1 - ms(x, .42, .58)); dm = ms(x, .40, .58) * (1 - ms(x, .78, 1.30)); b = ms(x, .34, .54) * (1 - ms(x, 1.25, 1.62)); nh = .10 * math.sin(math.pi * np.clip((x - .34) / .20, 0, 1)) + .06 * math.sin(math.pi * np.clip((x - 1.25) / .37, 0, 1)); q = van(q, -34 * l + 44 * dm); q = dict(q, dat=q['dat'] + C_(0, .12 * l - .24 * dm, -.03 * l - .08 * dm), chan=dict(l=q['chan']['l'] + C_(0, -.30 * b, nh), r=q['chan']['r'])); R = q['R'] = dict(q['R'])
            for k_, w in (('pelvis', .3), ('spine_01', .5), ('spine_02', .8), ('spine_03', 1)): R[k_] = xoay(((20 * dm - 12 * l) * w, 0, 0)) @ R[k_]
            r = dict(A); f = lambda a, b_, w: tron_o(dict(r=a), dict(r=b_), w)['r']
            for t0, t1, B_ in ((0, .40, LUI), (.42, .56, NEM), (.58, .76, QUA), (.86, 1.22, RUT), (1.34, 1.78, A)): r = f(r, B_, ms(x, t0, t1))
            tl = tron_o(dict(l=TT), dict(l=CHI), ms(x, .02, .34) * (1 - ms(x, .42, .62)))['l']; L.append((q, O(r, tl, ngua=16 + 10 * dm, mo=dict(l=.15, r=.95 - .6 * ms(x, .55, .60) * (1 - ms(x, 1.10, 1.22))), lao=0. if .56 <= x < 1.24 else 1.)))
        ra['danh'] = L; TR = dict(A, p=(-.36, .10, -.02)); ra['trung'] = [(giat(I, x, ms(x, 0, .09) * (1 - ms(x, .16, .60)), ms(x, .02, .13) * (1 - ms(x, .26, .60))), O(tron_o(dict(r=A), dict(r=TR), ms(x, .02, .13) * (1 - ms(x, .26, .6)))['r'], TT)) for x in T_(.62)]
        ra['guc'] = nga(D, I, lambda x: dict(tay=tron_o(dict(r=A, l=TT), {}, ms(x, .12, .5)), mo=dict(l=.3), lao=1., ngua=16 * (1 - ms(x, .2, .6)))); return ra
    def dat(s, n, o):
        r = long(n, 'r'); z = truc(n, 'r').normalized(); gh = xuong_do(n, 'spine_05') @ Matrix.Translation(-n.H['spine_05']); c = n.H['spine_05']; ra = dict(bao=gh @ Mh((c.x + .02, n.moc['lung'], c.z - .80), (.22, .08, 1), (1, 0, .0)))
        for h, dr in ((.85, 1), (.62, -1)):
            if r.z + dr * z.z * h < .02: z.z = dr * (.02 - r.z) / h; q = math.sqrt(max(1e-6, 1 - z.z ** 2)); k = math.hypot(z.x, z.y) or 1; z.x *= q / k; z.y *= q / k
        ra['lao'] = Mh(r - z * .62, z) if o['lao'] else Mh((0, 0, -3), (0, 0, 1), None, .01); return ra
class QuangLua(SaoVot):
    """Quăng lửa: tay phải nâng nồi lửa, tay trái cầm đuốc; đánh là vung nồi qua đầu ném, móc nồi khác ở hông rồi châm lửa."""
    cao, do, vay = 1.80, ('noi', 'duoc', 'lua1', 'lua2'), (.30, .56, False)
    R_ = dict(p=(-.30, -.34, -.04), d=(-.45, .85, .0), u=(.62, -.45, .55), k=(-.7, .4, -.7)); L_ = dict(p=(.32, -.36, -.02), d=(-.12, .12, -1), u=(-.35, -1, .25), k=(.8, .2, -.7))
    def dong(s, D):
        ra = {}; R0, L0 = s.R_, s.L_; I = D.lay(1, 'Sword_Idle', T_(D.K[1].dai('Sword_Idle'))); J = D.lay(1, 'Idle_Loop', T_(D.K[1].dai('Idle_Loop'))); I = [van(tron_T(q, J[i * len(J) // len(I)], .35), -6) for i, q in enumerate(I)]; n_ = len(I); dc = lambda a, x, y, z: dict(a, p=v(a['p']) + C_(x, y, z)); O = lambda r, l, i, **k: dict(dict(tay=dict(r=r, l=l), mo=dict(r=.42), ngua=16, noi=1., chay=1., i=i), **k); nghi = dict(spine_02=(7, 0, 0))
        ra['dung'] = [(q, O(dc(R0, 0, 0, .014 * math.sin(2 * math.pi * i / n_ - .6)), dc(L0, .012 * math.sin(2 * math.pi * i / n_), 0, .010 * math.sin(2 * math.pi * i / n_ + .7)), i, nghieng=nghi)) for i, q in enumerate(I)]
        W = D.lay(1, 'Walk_Loop', T_(D.K[1].dai('Walk_Loop'))); m = len(W); ra['di'] = [(q, O(dc(R0, 0, .02 * math.sin(2 * math.pi * i / m), .016 * math.sin(4 * math.pi * i / m + .8)), dc(L0, 0, -.02 * math.sin(2 * math.pi * i / m), .016 * math.sin(4 * math.pi * i / m + .8)), i, nghieng=dict(pelvis=(4, 0, 0), spine_02=(7, 0, 0)), ngua=20)) for i, q in enumerate(W)]
        LUI = dict(p=(-.30, .28, .28), d=(.5, .6, .3), u=(-.1, .75, .5), k=(-.7, .1, .3)); NEM = dict(p=(-.08, -.50, .26), d=(-.8, .1, .2), u=(0, -.8, .5), k=(-.9, .2, 0)); QUA = dict(p=(.05, -.40, -.28), d=(-.9, .2, 0), u=(.1, -.8, -.6), k=(-.9, .2, .1)); HONG = dict(p=(-.25, -.12, -.52), d=(-.3, .9, -.1), u=(.25, -.2, -.95), k=(-.9, .4, .1)); CHAM = dict(p=(-.10, -.42, -.10), d=(-.45, .85, 0), u=(.62, -.45, .55), k=(-.7, .3, -.7)); DC = dict(p=(.10, -.42, .10), d=(.75, .1, -.65), u=(-.5, -.8, -.2), k=(.8, .2, -.3)); L = []
        for x in T_(2.0):
            q = I[int(x * FPS) % n_]; l = ms(x, 0, .42) * (1 - ms(x, .44, .60)); dm = ms(x, .42, .60) * (1 - ms(x, .76, 1.15)); b = ms(x, .36, .56) * (1 - ms(x, 1.1, 1.45)); nh = .08 * math.sin(math.pi * np.clip((x - .36) / .20, 0, 1)) + .05 * math.sin(math.pi * np.clip((x - 1.1) / .35, 0, 1)); q = van(q, -26 * l + 36 * dm); q = dict(q, dat=q['dat'] + C_(0, .10 * l - .18 * dm, -.03 * l - .06 * dm), chan=dict(l=q['chan']['l'] + C_(0, -.24 * b, nh), r=q['chan']['r'])); R = q['R'] = dict(q['R'])
            for k_, w in (('pelvis', .3), ('spine_01', .5), ('spine_02', .8), ('spine_03', 1)): R[k_] = xoay(((20 * dm - 12 * l) * w, 0, 0)) @ R[k_]
            f = lambda a, b_, w: tron_o(dict(r=a), dict(r=b_), w)['r']; r = dict(R0)
            for t0, t1, B_ in ((0, .42, LUI), (.44, .58, NEM), (.60, .78, QUA), (.84, 1.12, HONG), (1.18, 1.46, CHAM), (1.66, 1.96, R0)): r = f(r, B_, ms(x, t0, t1))
            tl = tron_o(dict(l=L0), dict(l=DC), ms(x, 1.20, 1.48) * (1 - ms(x, 1.62, 1.92)))['l']; L.append((q, O(r, tl, int(x * 60), nghieng=nghi, ngua=16 + 8 * dm, noi=1. if x < .57 or x >= 1.13 else 0., chay=1. if x < .57 else ms(x, 1.48, 1.66), mo=dict(r=.42 - .3 * ms(x, .55, .6) * (1 - ms(x, .95, 1.1))))))
        ra['danh'] = L; ra['trung'] = [(giat(I, x, ms(x, 0, .09) * (1 - ms(x, .16, .60)), ms(x, .02, .13) * (1 - ms(x, .26, .60))), O(R0, L0, int(x * 60), nghieng=nghi)) for x in T_(.62)]
        ra['guc'] = nga(D, I, lambda x: O(None, None, int(x * 60), tay=tron_o(dict(r=R0, l=L0), {}, ms(x, .12, .5)), ngua=16 * (1 - ms(x, .2, .6)), nghieng=dict(spine_02=(7 * (1 - ms(x, .2, .6)), 0, 0)), chay=1 - .999 * ms(x, 1.1, 1.6), tat=1 - .999 * ms(x, 1.1, 1.6))); return ra
    def dat(s, n, o):
        r, l = long(n, 'r'), long(n, 'l'); i = o['i']; nl = lambda p: 1 + .16 * math.sin(i * .628 + p) + .09 * math.sin(i * 1.257 + p * 2); up = Vector((0, 0, 1)); ra = {}; an = Mh((0, 0, -3), (0, 0, 1), None, .01); lt = n.Q['hand_r'] @ n.long_tay['r']; tr = lt.lerp(up, .35).normalized() if lt.dot(up) > -.3 else lt; P = r + tr * .015; P.z = max(P.z, .02); N = Mh(P, tr); ra['noi'] = N if o['noi'] else an; g = -truc(n, 'l'); goc = l - g * .20; ra['duoc'] = Mh(goc, g); m1, m2 = N @ Vector((0, 0, .17)), l + g * .27; m2.z = max(m2.z, .03)
        ra['lua1'] = Mh(m1, up * 2 + tr, None, nl(0)) @ Matrix.Scale(max(o['chay'], .001), 4) if o['noi'] and o['chay'] > 0 else an; ra['lua2'] = Mh(m2, up * 2 + g, None, nl(2)) @ Matrix.Scale(o.get('tat', 1.), 4); return ra
class LoiBun(SaoVot):
    """Móc dài hai tay: đánh là vung ngang từ phải sang rồi giật móc về."""
    cao, do, vay = 1.88, ('moc',), (.32, .55, False); DAI = 2.05; SAU = .62; TEN = 'moc'; HX = (-1, 0, .1)
    THU = dict(p=(-.22, -.14, -.36), z=(.52, -.50, .85), cach=.56)
    def dong(s, D):
        ra = SaoVot.dong(s, D); A = s.THU; O = lambda g, **k: dict(tay=s.tay(g), giao=1., **k); I = [q for q, _ in ra['dung']]
        LUI = dict(p=(-.34, -.06, -.14), z=(-.80, -.45, .55), cach=.42); QUET = dict(p=(-.06, -.42, -.28), z=(.10, -1, -.20), cach=.42); SANG = dict(p=(.06, -.38, -.28), z=(.72, -.80, -.16), cach=.42); GIAT = dict(p=(-.26, .10, -.24), z=(.22, -.95, .10), cach=.52); L = []
        for x in T_(1.35):
            q = I[int(x * FPS) % len(I)]; l = ms(x, 0, .36) * (1 - ms(x, .38, .54)); dm = ms(x, .38, .56) * (1 - ms(x, .66, .86)); k2 = ms(x, .70, .88) * (1 - ms(x, .98, 1.32)); b = ms(x, .34, .50) * (1 - ms(x, .74, .98)); nh = .07 * math.sin(math.pi * np.clip((x - .34) / .16, 0, 1)) + .05 * math.sin(math.pi * np.clip((x - .74) / .24, 0, 1)); q = van(q, -34 * l + 46 * dm - 20 * k2); q = dict(q, dat=q['dat'] + C_(0, .08 * l - .20 * dm + .14 * k2, -.02 * l - .10 * dm - .06 * k2), chan=dict(l=q['chan']['l'] + C_(0, -.24 * b, nh), r=q['chan']['r'])); R = q['R'] = dict(q['R'])
            for k_, w in (('pelvis', .3), ('spine_01', .5), ('spine_02', .8), ('spine_03', 1)): R[k_] = xoay(((16 * dm - 8 * l - 8 * k2) * w, 0, 0)) @ R[k_]
            L.append((q, O(s.g(x, (0, A), (.36, LUI), (.38, LUI), (.48, QUET), (.58, SANG), (.66, SANG), (.88, GIAT), (.98, GIAT), (1.33, A)), ngua=15 + 6 * dm)))
        ra['danh'] = L; return ra
    def dat(s, n, o):
        r, l = long(n, 'r'), long(n, 'l'); w = o['giao']; z2 = truc(n, 'r') * -1; zt = (l - r).normalized(); X = s.HX; z = Matrix(Mh((0, 0, 0), zt, X).to_3x3()).to_quaternion().slerp(Matrix(Mh((0, 0, 0), z2, X).to_3x3()).to_quaternion(), 1 - w) @ Vector((0, 0, 1)); sau, truoc = s.SAU, s.DAI - s.SAU
        for h, dr in ((truoc, 1), (sau, -1)):
            if r.z + dr * z.z * h < .04: z.z = dr * (.04 - r.z) / h; q = math.sqrt(max(1e-6, 1 - z.z ** 2)); k = math.hypot(z.x, z.y) or 1; z.x *= q / k; z.y *= q / k
        return {s.TEN: Mh(r - z * sau, z, X)}
class BayHo(LoiBun):
    """Xẻng xương hai tay: đứng chống xẻng, đi vác vai, đánh là bổ xẻng từ trên đầu xuống."""
    cao, do, vay = 1.76, ('xeng', 'gui'), (.36, .56); DAI = 1.45; SAU = .30; TEN = 'xeng'; HX = (1, .2, 0)
    THU = dict(p=(-.24, -.26, -.20), z=(.52, -.42, -.78), cach=.42)
    def tay(s, g):
        z = hd.chuan(v(g['z'], float)); p = v(g['p'], float); ho = max(0, z[2]); return dict(r=dict(p=p, d=-z, u=(.35, -.75, -.55), k=(-.8, .35, -.3)), l=dict(p=p + z * g['cach'], d=-z, u=(-.75, -.55, .1), k=(.8, .1, -.5)))
    def dong(s, D):
        A = s.THU; ra = LoiBun.dong(s, D); O = lambda g, **k: dict(tay=s.tay(g), giao=1., **k); I = [q for q, _ in ra['dung']]; W = [q for q, _ in ra['di']]; n_ = len(W); VAC = dict(p=(-.10, -.40, -.26), z=(-.42, .42, .80), cach=.34); ra['di'] = [(q, O(dict(VAC, p=v(VAC['p']) + C_(0, 0, .014 * math.sin(4 * math.pi * i / n_ + .8))), ngua=17, nghieng=dict(pelvis=(4, 0, 0), spine_02=(4, 0, 0)))) for i, q in enumerate(W)]
        CAO = dict(p=(-.02, -.36, .10), z=(-.42, .42, .84), cach=.27); GIUA = dict(p=(-.06, -.46, .14), z=(-.05, -.55, .84), cach=.34); BO_ = dict(p=(-.06, -.40, -.36), z=(.06, -.88, -.46), cach=.36); L = []
        for x in T_(1.40):
            q = I[int(x * FPS) % len(I)]; l = ms(x, .05, .44) * (1 - ms(x, .46, .60)); dm = ms(x, .46, .62) * (1 - ms(x, .82, 1.32)); b = ms(x, .42, .58) * (1 - ms(x, .90, 1.24)); nh = .08 * math.sin(math.pi * np.clip((x - .42) / .16, 0, 1)) + .05 * math.sin(math.pi * np.clip((x - .90) / .34, 0, 1)); q = van(q, -16 * l + 20 * dm); q = dict(q, dat=q['dat'] + C_(0, .08 * l - .20 * dm, .02 * l - .14 * dm), chan=dict(l=q['chan']['l'] + C_(0, -.24 * b, nh), r=q['chan']['r'])); R = q['R'] = dict(q['R'])
            for k_, w in (('pelvis', .3), ('spine_01', .5), ('spine_02', .8), ('spine_03', 1)): R[k_] = xoay(((30 * dm - 14 * l) * w, 0, 0)) @ R[k_]
            L.append((q, O(s.g(x, (0, A), (.24, dict(p=(-.14, -.44, -.04), z=(.10, -.75, .60), cach=.36)), (.44, CAO), (.48, CAO), (.56, GIUA), (.64, BO_), (.80, BO_), (1.36, A)), ngua=16 + 14 * dm)))
        ra['danh'] = L; ra['trung'] = [(q, O(s.g(x, (0, A), (.13, dict(A, p=(-.28, -.18, -.12))), (.26, dict(A, p=(-.28, -.18, -.12))), (.60, A)), ngua=15)) for (q, _), x in zip(ra['trung'], T_(.62))]; return ra
    def dat(s, n, o):
        ra = LoiBun.dat(s, n, o); c = n.H['spine_05']; ra['gui'] = xuong_do(n, 'spine_05') @ Matrix.Translation(-c) @ Mh((c.x, n.moc['lung'] + .09, c.z - .44), (0, .10, 1), (1, 0, 0)); return ra
class KeoLuy(SaoVot):
    """Kéo xe cọc: đi còng lưng kéo dây qua vai, đánh là túm dây quăng cả xe cọc một vòng ra trước."""
    cao, do, vay = 2.18, ('truot', 'day1', 'day2'), (.33, .57)
    KE = dict(p=(-.17, -.24, .06), d=(.10, -.35, -.95), u=(.55, -.5, .55), k=(-.8, -.1, -.7))
    def dong(s, D):
        ra = {}; A = s.KE; I = D.lay(1, 'Sword_Idle', T_(D.K[1].dai('Sword_Idle'))); n_ = len(I); N0 = dict(pelvis=(4, 0, 0), spine_02=(4, 0, 0)); lc = lambda a, y, dz: dict(a, p=v(a['p']) + C_(0, y, dz)); TT = dict(p=(.38, -.10, -.50), d=(-.1, -1, -.2), u=(.1, -.25, -1), k=(.8, .6, 0)); O = lambda **k: dict(dict(ngua=20, nghieng=N0, goc=-180., cao_=0., xa=1.75, vai=1.), **k)
        ra['dung'] = [(q, O(tay=dict(r=lc(A, 0, .012 * math.sin(2 * math.pi * i / n_ - .6)), l=lc(TT, 0, .012 * math.sin(2 * math.pi * i / n_ - .6))))) for i, q in enumerate(I)]
        W = D.lay(1, 'Walk_Loop', T_(D.K[1].dai('Walk_Loop'))); m = len(W); ra['di'] = [(q, O(tay=dict(r=lc(A, .02 * math.sin(4 * math.pi * i / m), .014 * math.sin(4 * math.pi * i / m + .8))), nghieng=dict(pelvis=(13, 0, 0), spine_02=(9, 0, 0)), ngua=30, xa=1.85 + .035 * math.sin(4 * math.pi * i / m), cao_=.008 * (1 + math.sin(8 * math.pi * i / m)))) for i, q in enumerate(W)]; L = []
        for x in T_(2.1):
            w1 = ms(x, .05, .55); a = float(dan(x, (0, -180), (.30, -180), (.62, -165), (1.02, 12), (1.24, 18), (2.05, -180))); g = float(dan(x, (0, 0), (.50, -88), (.62, -84), (1.02, 14), (1.24, 16), (1.62, -70), (2.06, 0))); q = I[int(x * FPS) % n_]; q = xoay_than(q, g); u_ = xoay((0, 0, a)) @ C_(0, -1, 0); tr = ms(x, .10, .46) * (1 - ms(x, 1.72, 2.06)); lui = ms(x, .34, .60) * (1 - ms(x, .98, 1.25)); nga_ = ms(x, .62, .80) * (1 - ms(x, 1.05, 1.30)); q = dict(q, dat=q['dat'] - v(u_) * [1, 1, 0] * .17 * nga_ + C_(0, 0, -.09 * lui)); R = q['R'] = dict(q['R']); tn = np.cross(C_(0, 0, 1), u_)
            for k_, w in (('pelvis', .4), ('spine_01', .6), ('spine_02', .8), ('spine_03', 1)): R[k_] = v(Quaternion(Vector(tn), math.radians(-13 * nga_ * w)).to_matrix()) @ R[k_]
            H1 = dict(p=v(u_) * .40 + C_(0, 0, -.24), d=-u_, u=np.cross(u_, C_(0, 0, 1)) * .3 + C_(0, 0, -.9), k=-np.cross(u_, C_(0, 0, 1)) * .0 + xoay((0, 0, g)) @ C_(-.9, .2, -.4)); H2 = dict(p=v(u_) * .55 + C_(0, 0, -.27), d=-u_, u=C_(0, 0, -.9) - np.cross(u_, C_(0, 0, 1)) * .3, k=xoay((0, 0, g)) @ C_(.9, .2, -.4))
            t_ = tron_o(dict(r=A, l=TT), dict(r=H1, l=H2), tr); bay = math.sin(math.pi * float(np.clip((x - .60) / .42, 0, 1))); L.append((q, O(tay=t_, nghieng={k_: tuple(v(b_) * (1 - tr)) for k_, b_ in N0.items()}, goc=a, cao_=.34 * bay, xa=1.75 + .12 * bay, vai=1 - ms(x, .12, .40) * (1 - ms(x, 1.75, 2.05)))))
        ra['danh'] = L; ra['trung'] = [(giat(I, x, ms(x, 0, .09) * (1 - ms(x, .16, .60)), ms(x, .02, .13) * (1 - ms(x, .26, .60))), O(tay=dict(r=A, l=TT))) for x in T_(.62)]
        ra['guc'] = nga(D, I, lambda x: O(tay=tron_o(dict(r=A, l=TT), {}, ms(x, .12, .5)), ngua=20 * (1 - ms(x, .2, .6)), nghieng={k_: tuple(v(b_) * (1 - ms(x, .2, .6))) for k_, b_ in N0.items()}, xa=1.75 + .75 * ms(x, .25, 1.1), vai=1 - ms(x, .3, .8))); return ra
    def dat(s, n, o):
        r = long(n, 'r'); u = Vector(xoay((0, 0, o['goc'])) @ C_(0, -1, 0)); P = u * (o['xa'] + .95); P.z = o['cao_']; ra = dict(truot=Mh(P, (0, 0, 1), u)); M = P - u * .93; M.z = .34 + o['cao_']; V_ = xuong_do(n, 'spine_05') @ (n.moc['vai'] - n.H['spine_05']); G = V_ * o['vai'] + (r * .5 + M * .5) * (1 - o['vai'])
        for t, a, b in (('day1', r, G), ('day2', G, M)): h = b - a; ra[t] = Mh(a, h, (1, .01, 0), h.length)
        return ra
class VachDa:
    """Khiên và chùy, năm động tác đã duyệt."""
    cao, do, vay = 2.02, ('khien', 'chuy'), (.30, .525)
    def dong(s, D):
        if not D.n.do: D.n.do = [bpy.data.objects.new(x, None) for x in s.do]; [bpy.context.scene.collection.objects.link(o) for o in D.n.do]; D.n.do[0].scale = [.72] * 3
        return canh_vach(D)
    def dat(s, n, o):
        ra = {}
        for x, g in zip(s.do, n.do): q = g.rotation_quaternion if g.rotation_mode == 'QUATERNION' else g.rotation_euler.to_quaternion(); ra[x] = Matrix.Translation(g.location) @ q.to_matrix().to_4x4() @ Matrix.Diagonal((*g.scale, 1))
        return ra
BO = dict(vach_da=VachDa, sao_vot=SaoVot, cung_bup=CungBup, lao_day=LaoDay, quang_lua=QuangLua, loi_bun=LoiBun, bay_ho=BayHo, keo_luy=KeoLuy)
