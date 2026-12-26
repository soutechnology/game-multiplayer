"""Dựng thế: đưa lòng bàn tay trùng cán, bàn tay xuôi cẳng tay."""
from khung_linh import *
chuan = lambda a: v(a, float) / np.linalg.norm(v(a, float))
def long(n, b): return v(n.Hd['hand_' + b] + n.Q['hand_' + b] @ (n.diem_nam(b) - n.H['hand_' + b]))
def the(n, goc_, chan, tay, dat=(0, 0, 0), ban_chan=None, nhin=None, bu=10):
    """tay[b]: dict(p: chỗ lòng bàn tay phải tới, d: trục chuôi, ban: hướng bàn tay, cam: hướng lòng bàn tay, khuyu, nam). Dò nhiều lượt cho lòng bàn tay trùng chuôi."""
    if nhin is not None:  # đầu quay theo mục tiêu, phần còn lại (bu độ) để mắt liếc
        than = sum(goc_[k][2] for k in goc_ if k not in ('neck_01', 'head')); q = math.degrees(math.atan2(nhin[0], -nhin[1])); can = float(np.clip(q - than - bu, -74, 74)); goc_ = {**goc_, 'neck_01': (*goc_['neck_01'][:2], can * .45), 'head': (*goc_['head'][:2], can * .55)}; n.huong_mat = than + can; print('NHIN', round(q), 'mat', round(than + can))
    if ban_chan:  # bàn chân bẹt đúng độ dốc lúc đứng nghỉ để đế chạm đất
        for b, d in list(ban_chan.items()):
            if abs(d[2] + .42) < .01: r = n.K['foot_' + b] - n.H['foot_' + b]; ban_chan[b] = (d[0], d[1], r.z / math.hypot(r.x, r.y) * math.hypot(d[0], d[1]))
    ban, cam = {}, {}
    for b, t in tay.items():
        u = chuan(t['ban'])
        gu = v(n.K['hand_' + b] - n.H['hand_' + b]); dau_ = np.sign(np.cross(gu, v(n.truc_nam[b])) @ v(n.long_tay[b])); long_ = v(t['cam'], float)  # hàng khớp ngón (trỏ tới út) phải song song với cán
        if 'd' in t: d = chuan(t['d']); u = chuan(u - d * (u @ d)); c = -d if t.get('ngon_cai', 1) or dau_ * np.cross(u, -d) @ long_ > 0 else d
        else: c = np.cross(long_, u) * dau_
        ban[b], cam[b] = tuple(u), tuple(c)
    X = {b: v(t['p'], float) - ban[b] * v([.07] * 3) for b, t in tay.items()}
    for i in range(12):
        dang(n, goc_, chan, {b: (tuple(X[b]), t['khuyu']) for b, t in tay.items()}, tuple(tay[b].get('nam', .95) for b in 'lr'), ban, cam, dat, ban_chan); E_ = {b: v(tay[b]['p'], float) - long(n, b) for b in tay}
        for b in X:
            X[b] = X[b] + E_[b]; t = tay[b]
            if 'd' in t and i < 5:  # bàn tay xuôi theo cẳng tay hết mức cán cho phép, cổ tay khỏi gập gãy
                d = chuan(t['d']); f = chuan(n.Hd['hand_' + b] - n.Hd['lowerarm_' + b]); u = f + .25 * v(ban[b]); u = u - d * (u @ d)
                if np.linalg.norm(u) > .15: ban[b] = tuple(chuan(u))
    print('LECH', {b: round(float(np.linalg.norm(e)) * 1000, 1) for b, e in E_.items()}, 'mm', 'TRUC', {b: round(math.degrees(math.acos(min(1, abs(v(n.Q['hand_' + b] @ n.truc_nam[b]) @ chuan(t['d'])))))) for b, t in tay.items() if 'd' in t}, 'do', 'GAP CO TAY', {b: round(math.degrees(math.acos(np.clip(chuan(n.Hd['hand_' + b] - n.Hd['lowerarm_' + b]) @ v(ban[b]), -1, 1)))) for b in tay}); return ban, cam
