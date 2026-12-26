"""Bàn tay ôm khít vật tròn (cán giáo, cán búa, khúc gỗ): đặt lòng bàn tay sát mặt vật, khép từng đốt ngón tới khi vừa chạm."""
import math, numpy as np
from mathutils import Vector, Matrix
from scipy.optimize import minimize
from mau_hoa_si import he
A = lambda *a: np.array(a, float)
NGON = ('Index', 'Middle', 'Ring', 'Pinky')
dv = lambda x: np.asarray(x, float) / np.linalg.norm(x)
def _quay(r): c, s = np.cos(r), np.sin(r); X = np.array([[1, 0, 0], [0, c[0], -s[0]], [0, s[0], c[0]]]); Y = np.array([[c[1], 0, s[1]], [0, 1, 0], [-s[1], 0, c[1]]]); Z = np.array([[c[2], -s[2], 0], [s[2], c[2], 0], [0, 0, 1]]); M = np.eye(4); M[:3, :3] = Z @ Y @ X; return M
def _khung(m, n, ben):
    """Ba đốt của một ngón lúc duỗi thẳng: ma trận đốt gốc, các ma trận nối, chiều dài."""
    p = [m.p[f'FK-{n}{j}.{ben}'] for j in (1, 2, 3)]; M = [np.array(q.matrix) for q in p]; return M[0], [np.linalg.inv(M[0]) @ M[1], np.linalg.inv(M[1]) @ M[2]], p[2].length * np.linalg.norm(M[2][:3, 1])
def _dot(K, goc):
    """Bốn khớp (gốc, giữa, đầu, chóp ngón) sau khi gập; goc: ba bộ góc xoay, radian."""
    M = K[0] @ _quay(goc[0]); R = [M[:3, 3]]
    for n, g in zip(K[1], goc[1:]): M = M @ n @ _quay(g); R.append(M[:3, 3])
    y = M[:3, 1] / np.linalg.norm(M[:3, 1]); return np.array(R + [M[:3, 3] + y * K[2]])
def cam(m, ben, r, tam, truc, long_, cuc, ngon=.0, thu=False, giu=False):
    """Đưa tay ben ('L' hoặc 'R') tới nắm vật bán kính r có trục đi qua tam theo hướng truc (chỉ về phía ngón cái).
    long_: hướng lòng bàn tay nhìn tới, None thì tự xoay sao cho cổ tay thẳng nhất (nên dùng); cuc: hướng khuỷu tay; giu: giữ nguyên cánh tay, chỉ khép ngón (True: nắm đấm; hoặc hướng trục vật). Tâm nắm lưu ở m.tam[ben]. Trả về tâm nắm."""
    s = 1 if ben == 'L' else -1; tam, d = A(*tam), dv(truc); tu = long_ is None; k = lambda x: np.array(m.p[x].matrix.translation); n = np.cross(tam - k('FK-Upperarm_Parent.' + ben), d) * s if tu else A(*long_); n = dv(n - d * (n @ d)); f = np.cross(d, n) * s
    m.nam(ben, (0, 0, 0, 0))
    if giu:
        d0 = dv(k(f'FK-Index1.{ben}') - k(f'FK-Pinky1.{ben}')); f = k(f'FK-Middle2.{ben}') - k(f'FK-Middle1.{ben}'); d = d0 if giu is True else dv(giu) * (1 if d0 @ A(*giu) >= 0 else -1); f = dv(f - d * (f @ d)); n = np.cross(f, d) * s
        if giu is not True: m.dinh('FK-Hand.' + ben, he((s, 0, 0), (0, -1, 0), f, d))
    dich = tam - n * (r + .02) - f * .08
    for lan in range(6 if tu else 3):
        if not giu: m.chi('FK-Upperarm_Parent.' + ben, 'FK-Forearm.' + ben, Vector(dich), Vector(cuc), 'FK-Hand.' + ben); m.dinh('FK-Hand.' + ben, he((s, 0, 0), (0, -1, 0), f, d))
        if tu and lan < 3:  # xoay bàn tay quanh cán cho ngón nối thẳng hướng cẳng tay, cổ tay khỏi gập ngược
            c_ = dv(k(f'FK-Hand.{ben}') - k(f'FK-Forearm.{ben}')); f = dv(c_ - d * (c_ @ d)); n = np.cross(f, d) * s; dich = tam - n * (r + .02) - f * .08; m.dinh('FK-Hand.' + ben, he((s, 0, 0), (0, -1, 0), f, d))
        J = np.array([k(f'FK-{x}1.{ben}') for x in NGON]); g = (J[0] + J[3]) / 2
        if lan == 0:  # bề dày lòng tay và ngón, đo trên da
            P = m.luoi(m.o('body'))[0]; q = P - g; w = np.linalg.norm(J[0] - J[3]) / 2; o = (np.abs(q @ d) < w) & (np.abs(q @ f + .006) < .010) & (np.abs(q @ n) < .05); day = np.percentile(q[o] @ n, 85) if o.sum() > 5 else .014
            a, b = k(f'FK-Middle2.{ben}'), k(f'FK-Middle3.{ben}'); t = (P - a) @ (b - a) / ((b - a) @ (b - a)); e = np.linalg.norm(P - a - t[:, None] * (b - a), axis=1); o = (t > .2) & (t < .8) & (e < .022); mong = np.percentile(e[o], 60) if o.sum() > 5 else .010
        c = g - f * .004 + n * (r + day); h = tam - c; tam = c if giu else tam; dich = dich + h
        if (np.linalg.norm(h) < .0008 and not (tu and lan < 3)) or giu: break
    c = tam; _goc_ngon = {x: _khung(m, x, ben) for x in NGON}; cach = lambda Q: np.linalg.norm((Q - c) - np.outer((Q - c) @ d, d), axis=1); R = r + mong * .92; ra = {}
    for i, x in enumerate(NGON):
        K = _goc_ngon[x]; G = np.zeros((3, 3)); u = np.linspace(.35, 1, 8)[:, None]
        for j, tran in enumerate((92, 108, 72)):
            for a in np.radians(np.arange(0, tran + 1, 2.)):
                G[j, 0] = a; Q = _dot(K, G)
                if cach(Q[j] + (Q[j + 1] - Q[j]) * u).min() <= R + (.0006 * i): break
        ra[x] = G
        for j in range(3): m.bien(f'FK-{x}{j + 1}.{ben}', xoay=tuple(np.degrees(G[j])))
    # ngón cái áp dọc thân cán, phía đối diện bốn ngón
    m.p[f'FK-Thumb1.{ben}'].rotation_mode = 'XYZ'; K = _khung(m, 'Thumb', ben); u = np.linspace(.3, 1, 6)[:, None]; cao = (J[0] - c) @ d; Rc = r + mong * 1.10; huong = dv(-f + n * ngon); dich_c = c + d * (cao + .042) + huong * Rc
    dam = giu is True  # nắm đấm: ngón cái gập ngang, đè lên đốt giữa của ngón trỏ và ngón giữa
    if dam:
        q_ = [(lambda Q: (Q[1] + Q[2]) / 2)(_dot(_goc_ngon[x], ra[x])) for x in ('Index', 'Middle')]; ngoai = dv((q_[0] - c) - d * ((q_[0] - c) @ d)); dich_c = q_[0] * .35 + q_[1] * .65 + ngoai * mong * 2.0; san = min((x - c) @ ngoai for x in q_) + mong * 1.9
    def phat(v):
        Q = _dot(K, np.array([[v[0], v[1], v[2]], [v[3], 0, 0], [v[4], 0, 0]])); e = 0
        if dam: h_ = (Q[2] + (Q[3] - Q[2]) * u - c) @ ngoai - san; return ((Q[3] - dich_c) ** 2).sum() * 3e4 + np.mean(np.minimum(h_, 0) ** 2) * 6e5 + .02 * (v @ v)
        for j in (1, 2): h_ = cach(Q[j] + (Q[j + 1] - Q[j]) * u) - Rc; e += np.mean(h_ ** 2) * 3 + np.mean(np.minimum(h_, 0) ** 2) * 60
        return e * 1e4 + ((Q[3] - dich_c) ** 2).sum() * .7e4 + .01 * (v @ v)
    b = [(-1.5, 1.5)] * 3 + [(-.2, 1.3), (-.1, 1.3)]; v = min((minimize(phat, x0, method='L-BFGS-B', bounds=b) for x0 in ([0, 0, 0, .3, .3], [.4, 0, .4, .4, .4], [.4, 0, -.4, .4, .4], [-.3, .4, 0, .4, .4], [-.3, -.4, 0, .4, .4], [0, 1, 0, .4, .4], [0, -1, 0, .4, .4], [.8, 0, 1, .4, .4], [.8, 0, -1, .4, .4], [-.8, 0, 1, .4, .4], [-.8, 0, -1, .4, .4])), key=lambda o: o.fun).x
    for j, g in enumerate(((v[0], v[1], v[2]), (v[3], 0, 0), (v[4], 0, 0))): m.bien(f'FK-Thumb{j + 1}.{ben}', xoay=tuple(np.degrees(g)))
    if thu:
        P = m.luoi(m.o('body'))[0]; q = P - c; o = np.abs(q @ d) < .10; e = np.linalg.norm(q - np.outer(q @ d, d), axis=1); print('cam', ben, 'day', round(day, 4), 'mong', round(mong, 4), 'sai', np.round(np.linalg.norm(h), 4), 'da_lun', round(float(r - e[o].min()), 4), 'gap', {x: np.degrees(G[:, 0]).round().tolist() for x, G in ra.items()}, 'cai_cach', np.round(cach(_dot(K, np.array([[v[0], v[1], v[2]], [v[3], 0, 0], [v[4], 0, 0]]))) - Rc, 3), 'cai', np.degrees(v).round(), flush=True)
    m.__dict__.setdefault('tam', {})[ben] = c; return c
def khep(m, ben, r, truc=None, thu=False): return cam(m, ben, r, (0, 0, 0), (0, 0, 1), (1, 0, 0), None, thu=thu, giu=True if truc is None else tuple(truc))
def long_tu(ngon, truc, ben): return np.cross(A(*ngon), dv(truc)) * (1 if ben == 'L' else -1)
def chong_hong(m, ben, z=.985, cuc=(1, .45, .1), day=.016, goc=60, xuong_=.30, gap=(16, 18, 20, 22), cai=((0, 0, 0), 8, 10)):
    """Bàn tay chống hông: lòng bàn tay áp lên thắt lưng, bốn ngón xoè ra trước, mu bàn tay quay ra ngoài nên nhìn thấy trọn bàn tay.
    goc: vị trí các khớp ngón quanh eo, 0 là chính giữa bụng, 90 là sườn; day: bề dày thắt lưng và áo; xuong_: ngón chúc xuống bao nhiêu."""
    s = 1 if ben == 'L' else -1; k = lambda x: np.array(m.p[x].matrix.translation); H = []
    for x in ('body', 'pants', 'shirt', 'top'):
        try: H.append(m.luoi(m.o(x))[0])
        except KeyError: pass
    c0 = k('MSTR-Hips'); H = np.concatenate(H); H = H[(np.abs(H[:, 2] - z) < .03) & (np.abs(H[:, 0] - c0[0]) < .24)]; tam = A((H[:, 0].min() + H[:, 0].max()) / 2, (H[:, 1].min() + H[:, 1].max()) / 2, z)
    a = math.radians(goc); ra_ = A(s * math.sin(a), -math.cos(a), 0); q = (H - tam) @ ra_; ban = np.percentile(q[q > 0], 99); n = -ra_; f = dv(A(-s * math.cos(a), -math.sin(a), 0) - A(0, 0, xuong_)); d = np.cross(n, f) * s; m.nam(ben, gap, cai, 5)
    dau = tam + ra_ * (ban + day + .016); dich = dau - f * .085
    for _ in range(5):
        m.chi('FK-Upperarm_Parent.' + ben, 'FK-Forearm.' + ben, Vector(dich), Vector((cuc[0] * s, cuc[1], cuc[2])), 'FK-Hand.' + ben); m.dinh('FK-Hand.' + ben, he((s, 0, 0), (0, -1, 0), f, d)); dich = dich + dau - (k(f'FK-Index1.{ben}') + k(f'FK-Pinky1.{ben}')) / 2
    # ngón cái xoè lên trên, nằm ngoài mặt áo
    dt = dv(d); m.p[f'FK-Thumb1.{ben}'].rotation_mode = 'XYZ'; [m.bien(f'FK-Thumb{j}.{ben}', xoay=(0, 0, 0)) for j in (1, 2, 3)]; K = _khung(m, 'Thumb', ben); g = k(f'FK-Index1.{ben}'); dai = np.linalg.norm(np.diff(_dot(K, np.zeros((3, 3))), axis=0), axis=1).sum(); goc_ = K[0][:3, 3]; dich_c = goc_ + dv(dt + f * .55) * dai * .96; dich_c = dich_c + ra_ * ((dau - dich_c) @ ra_ + .001)
    def phat(v): Q = _dot(K, np.array([[v[0], v[1], v[2]], [v[3], 0, 0], [v[4], 0, 0]])); return ((Q[3] - dich_c) ** 2).sum() * 2e4 + np.sum(np.minimum((Q[1:] - dau) @ ra_ + .003, 0) ** 2) * 3e4 + .05 * (v @ v)
    v = min((minimize(phat, x0, method='L-BFGS-B', bounds=[(-1.3, 1.3)] * 3 + [(-.1, .7)] * 2) for x0 in ([0, 0, 0, .1, .1], [.5, 0, .5, .1, .1], [-.5, 0, .5, .1, .1], [.5, 0, -.5, .1, .1], [-.5, 0, -.5, .1, .1])), key=lambda o: o.fun).x
    for j, x in enumerate(((v[0], v[1], v[2]), (v[3], 0, 0), (v[4], 0, 0))): m.bien(f'FK-Thumb{j + 1}.{ben}', xoay=tuple(np.degrees(x)))
    m.__dict__.setdefault('tam', {})[ben] = dau; return dau
def co_tay(m, ben):
    """Góc gập cổ tay (độ) giữa cẳng tay và bàn tay; quá 70 là trông như gãy."""
    k = lambda x: np.array(m.p[x].matrix.translation); a, b = dv(k('FK-Hand.' + ben) - k('FK-Forearm.' + ben)), dv(k('FK-Middle1.' + ben) - k('FK-Hand.' + ben)); return math.degrees(math.acos(np.clip(a @ b, -1, 1)))
