"""Ba thuyền thô sơ mùa 1. Điểm neo ở mép nước, phần chìm được mặt nước che."""
from binh_chung import *
from binh_chung import tay_nam, huong, coc_nhon, la, gio, noi, xoay, S, V, HAI_TAY
FOAM = '#f4fffb'
def bot(cha, rx, ry, n=3):
    """Vành bọt nước quanh thân thuyền."""
    g = np.random.RandomState(5); ds = []
    for k in range(n):
        a = np.linspace(0, 6.283, 60); r = 1 + .07 * k + .018 * np.sin(a * 7 + k) + .012 * np.sin(a * 13 + 2 * k); w = np.clip(.5 + .8 * np.sin(a * (3 + k) + k * 1.7), .05, 1) * (.026 - .006 * k); ds.append((np.c_[np.cos(a) * rx * r, np.sin(a) * ry * r, 0 * a + .006], w))
    soi(ds, FOAM, 'vai', cha)
def cheo(cha):
    luoi(*duc(gon(gop(.03, ong([0, 0, -.75], [0, 0, .5], .024, .028, GO), hop([0, 0, -.88], [.085, .016, .17], .03, '#a56f50'), ong([-.07, 0, .5], [.07, 0, .5], .026, .026, GO)), .003, 20, 2, .15), [-.13, -.06, -1.1], [.13, .06, .56], .012), 'go', cha)
class Thuyen:
    o, khung, tam, duoi_nuoc = 208, 4.24, .42, True
    def __init__(s): s.goc = khop('goc'); s.than = khop('thuyen', s.goc); s.ng = []; s.do(s.than); s.vanh = khop('vanh', s.goc); bot(s.vanh, *s.co_bot)
    def nguoi(s, x, y, z, k=.8, quay_=0, seed=0):
        g = khop('ng', s.than, (x, y, z - .62 * k)); g.scale = [k] * 3; g.rotation_euler = (0, 0, math.radians(quay_)); J = nguoi(g, 'phe', seed=seed); s.ng.append(J)
        for q, d in HAI_TAY: xoay(J['dui_' + q], -78, -d * 14); xoay(J['goi_' + q], 74)
        return J
    def cheo_tay(s, J, o, ben, p, manh=1.):
        """Một nhịp chèo: mái chèo o cắm xuống nước bên trái (1) hoặc phải (-1)."""
        a = 2 * math.pi * p; y = -.16 + .16 * math.cos(a) * manh; z = .30 + .07 * math.sin(a) * manh; A = V(ben * .20, y - .04, z + .16); B = V(ben * .36, y - .10, z - .10); d = (A - B).normalized(); o.location = A - d * .42; huong(o, d, 90); q1, q2 = ('t', 'p') if ben > 0 else ('p', 't'); tay_nam(J, q1, B, (.8, .3, -.4)); tay_nam(J, q2, A - d * .02 + V(-ben * .05, 0, .02), (.6, .3, -.5))
    def dat(s, dt, t):
        b = S(t); c = math.cos(2 * math.pi * t); T = s.than; T.location = (0, 0, .012 * b); xoay(T, 1.2 * c, 1.5 * b); s.vanh.scale = (1 + .02 * b, 1 + .02 * b, 1)
        for J in s.ng: xoay(J['than'], 4); xoay(J['dau'])
        if dt == 'di': T.location.z = .02 * math.cos(4 * math.pi * t); xoay(T, 2 * math.cos(4 * math.pi * t), 2 * b); s.vanh.scale = (1 + .04 * b, 1.05 + .03 * c, 1)
        s.dien(dt, t)
        if dt == 'guc':
            k = t * t * (3 - 2 * t); T.location = (.1 * k, 0, -.34 * k); xoay(T, 9 * k, 40 * k); s.vanh.scale = (1 + .25 * k, 1 + .12 * k, 1)
            for J in s.ng: xoay(J['than'], 20 * k, -20 * k); xoay(J['dau'], 14 * k)
class ThuyenKhoet(Thuyen):
    """Thân cây khoét rỗng, ba người chèo, chạy nhanh nhất."""
    ma, co_bot = 'thuyen_khoet', (.40, 1.46)
    def do(s, th):
        def than(P, k=0.):
            x, y, z = P.T; u = np.clip(np.abs(y) / 1.42, 0, 1); w = (.34 - k) * np.sqrt(np.clip(1 - u ** 2.6, 0, 1)) + .012; day = -.20 + .30 * u ** 3.2 + k; mep = .27 + .26 * u ** 3.4; v = np.clip((z - day) / (mep - day + 1e-6), 0, 1); r = w * np.sqrt(np.clip(1 - (1 - v) ** 2.4, 0, 1)) + .004; return np.maximum.reduce([(np.abs(x) - r) * .75, day - z, z - mep, np.abs(y) - 1.42 + k])
        def f(P):
            d = np.maximum(than(P), -(np.maximum(than(P, .055), -9))); x, y, z = P.T; tr = np.maximum(than(P, .055), z - 2); d = np.maximum(than(P), -np.where(z > -.2, than(P * [1, 1, 1] - [0, 0, .05], .055), 9)); u = np.clip(np.abs(y) / 1.42, 0, 1); mep = .27 + .26 * u ** 3.4
            c = hx('#a56f50') * (1 + .5 * nhieu(P * [2, .35, 2], 9, 2)[:, None]); trong = (than(P - [0, 0, .05], .05) < .012)[:, None] * 1.; c = c * (1 - trong) + hx('#5b3a30') * trong; k = (np.abs(mep - z - .10) < .024)[:, None] * (1 - trong); return d - .006 * np.sin(y * 9 + 4 * np.sin(z * 9)) * (1 - trong[:, 0]), c * (1 - k) + mau_phe() * k
        luoi(*duc(f, [-.42, -1.5, -.25], [.42, 1.5, .62], .017), 'go', th)
        luoi(*duc(gop([.05, .03, .03, .02, .02], ong([0, -1.36, .42], [0, -1.52, .74], .075, .06, '#a56f50'), cau([0, -1.58, .82], [.085, .12, .085], '#a56f50'), ong([0, -1.64, .81], [0, -1.80, .76], .05, .03, '#a56f50'), cau([-.075, -1.61, .86], .035, '#f6ecd8'), cau([.075, -1.61, .86], .035, '#f6ecd8')), [-.16, -1.88, .36], [.16, -1.25, .98], .011), 'go', th); luoi(*duc(gop(.001, cau([-.10, -1.625, .865], .016, '#17101a'), cau([.10, -1.625, .865], .016, '#17101a')), [-.13, -1.66, .83], [.13, -1.59, .9], .004), 'mat', th)
        for y in (-.72, .02, .76): luoi(*duc(ong([-.29, y + .12, .2], [.29, y + .12, .2], .035, .035, GO), [-.35, y + .06, .14], [.35, y + .18, .26], .012), 'go', th)
        s.mai = []
        for i, y in enumerate((-.66, .08, .82)): J = s.nguoi(0, y, .32, .78, seed=i); o = khop('cheo', J['than']); cheo(o); s.mai.append(o)
        s.giao = khop('giao', s.ng[0]['than']); coc_nhon(s.giao, -.6, .75, .024, GO, XUONG, .22)
    def dien(s, dt, t):
        danh = dt == 'danh'
        for i, (J, o) in enumerate(zip(s.ng, s.mai)):
            ben = 1 if i % 2 else -1
            if danh and i == 0: continue
            if dt in ('di', 'danh'): xoay(J['than'], 10 + 8 * math.cos(2 * math.pi * t)); s.cheo_tay(J, o, ben, t + .5)
            else: s.cheo_tay(J, o, ben, .12 + .02 * S(t), .4)
        s.mai[0].scale = [.001 if danh else 1] * 3; s.giao.scale = [1 if danh else .001] * 3
        if danh:
            y, th, ng, ty = noi([(0, (-.05, 2, -10, 0)), (.32, (.12, -8, -28, .08)), (.52, (-.28, 20, 18, -.16)), (.72, (-.24, 17, 14, -.12))], t); J = s.ng[0]; xoay(J['than'], th, 0, ng); s.than.location.y = ty; A = V(-.16, y, .26); d = V(.15 - ng * .006, -1, -.05).normalized(); s.giao.location = A; huong(s.giao, d); tay_nam(J, 'p', A); tay_nam(J, 't', A + d * .32)
def khuc_go(cha, x, r, dai, z, m, seed): luoi(*duc(gon(gop(.01, ong([x, -dai, z], [x, dai, z], r, r, m), ong([x, -dai - .015, z], [x, -dai + .01, z], r * .8, r * .8, '#dcb487'), ong([x, dai - .01, z], [x, dai + .015, z], r * .8, r * .8, '#dcb487')), .008, 9, seed, .25), [x - r * 1.3, -dai - r - .06, z - r * 1.3], [x + r * 1.3, dai + r + .06, z + r * 1.3], .018), 'go', cha)
def day_ngang(cha, xs, ys, z, r=.02): soi([(np.array([[x, y + .02 * k, z + (.02 if i % 2 else -.02)] for i, x in enumerate(np.linspace(-xs, xs, 13))]), [r] * 13) for y in ys for k in (-1, 0, 1)], DAY, 'long', cha)
class BeLao(Thuyen):
    """Bè gỗ có giàn ném lao."""
    ma, co_bot = 'be_lao', (.80, 1.30)
    def do(s, th):
        for i, x in enumerate(np.linspace(-.6, .6, 6)): khuc_go(th, x, .125, 1.08 + .08 * (i % 2), .06, ('#a56f50', '#8f5f49')[i % 2], i)
        day_ngang(th, .7, (-.78, .8), .19)
        g = s.gian = khop('gian', th, (0, -.12, .18)); ds = []
        for x in (-.26, .26): ds += [ong([x, -.34, 0], [x * .8, .02, .62], .045, .04, GO), ong([x, .36, 0], [x * .8, .02, .62], .045, .04, GO)]
        ds += [ong([-.32, .02, .60], [.32, .02, .60], .05, .05, '#9b6748'), ong([-.24, -.16, .28], [.24, -.16, .28], .03, .03, '#9b6748')]; luoi(*duc(gon(gop([.01] * 5, *ds), .004, 15, 3, .2), [-.42, -.45, -.06], [.42, .48, .72], .014), 'go', g)
        s.can = khop('can', g, (0, .02, .66)); luoi(*duc(gon(gop(.02, ong([0, .55, 0], [0, -.42, 0], .055, .05, '#9b6748'), ong([-.16, -.34, .03], [.16, -.34, .03], .032, .032, GO), ong([-.16, .34, .03], [.16, .34, .03], .032, .032, GO)), .004, 15, 1, .2), [-.24, -.52, -.1], [.24, .64, .12], .013), 'go', s.can)
        s.lao = []
        for x in (-.10, 0, .10): c = khop('lao', s.can, (x, .1, .085)); huong(c, (0, -1, 0)); coc_nhon(c, -.55, .55, .021, '#d9b27c', XUONG, .22); s.lao.append(c)
        s.nguoi(-.42, .62, .24, .8, seed=1); s.nguoi(.46, .30, .24, .8, seed=2); s.mai = khop('cheo', s.ng[0]['than']); cheo(s.mai)
        c = khop('cot', th, (.52, .92, .1)); luoi(*duc(gon(ong([0, 0, 0], [0, 0, 1.25], .035, .028, GO), .003, 12, 2, .2), [-.07, -.07, -.06], [.07, .07, 1.32], .012), 'go', c); from vat_tinh import vai_co; vai_co(c, 1.2, .46, .42)
        g = gio(th, (-.48, -.62, .29), .85); [la(g, (0, 0, .05), (x, y, 1), .16, '#8dbb5a', .5) for x, y in ((.4, 0), (-.3, .3), (0, -.4))]
    def dien(s, dt, t):
        A, B = s.ng; ngang = -14; ban = 0; co = 1
        if dt == 'danh': ngang, ban, co, th = noi([(0, (-14, 0, 1, 4)), (.35, (-26, -.10, 1, -10)), (.45, (-26, -.12, 1, -12)), (.52, (-8, .75, 1, 18)), (.58, (-6, 1.5, 0, 18)), (.85, (-12, 0, 0, 8))], t); xoay(B['than'], th); s.than.location.y = .06 if ban > .5 else 0
        xoay(s.can, -ngang); 
        for i, l in enumerate(s.lao): l.location.y = .1 - ban; l.scale = [1 if co > .5 else .001] * 3
        if dt in ('di', 'danh'): xoay(A['than'], 10 + 8 * math.cos(2 * math.pi * t)); s.cheo_tay(A, s.mai, -1, t)
        else: s.cheo_tay(A, s.mai, -1, .12, .4)
        tay_nam(B, 'p', (-.34, -.12 + (.1 if ban < -.05 else 0), .52), (.7, .4, -.5)); tay_nam(B, 't', (.22, -.24, .12))
class BeHuc(Thuyen):
    """Bè nặng, mũi gắn sừng thú, mạn che da, chở được nhiều quân."""
    ma, co_bot, tam = 'be_huc', (.92, 1.56), .40
    def do(s, th):
        for i, x in enumerate(np.linspace(-.66, .66, 5)): khuc_go(th, x, .165, 1.22, .07, ('#935f49', '#7d5444')[i % 2], i + 9)
        day_ngang(th, .8, (-.5, .3, 1.0), .24, .024)
        for g in (-1, 1):  # mạn khiên da
            for i, y in enumerate(np.linspace(-.62, .92, 5)):
                o = khop('man', th, (g * .74, y, .42)); o.rotation_euler = (0, math.radians(g * 8), 0); m = 'phe' if i % 2 else DATHU
                def f(P, m=m): x, y, z = P.T; r = np.maximum(np.abs(y) - .165 + .03 * np.cos(z * 8) ** 2, np.abs(z) - .24 + .04 * np.cos(y * 9) ** 2); d = np.maximum(np.abs(x) - .02, r); k = (np.abs(r + .045) < .012)[:, None] * 1.; return d, (hx(m) if m != 'phe' else mau_phe()) * (1 - k) + hx('#fbf3e0') * k
                luoi(*duc(gon(f, .004, 14, i, .1 if m != 'phe' else 0), [-.05, -.2, -.28], [.05, .2, .28], .012), 'dathu', o)
            soi([(np.array([[g * .77, y, .52 + .02 * math.sin(y * 20)] for y in np.linspace(-.85, 1.15, 18)]), [.018] * 18)], DAY, 'long', th)
        luoi(*duc(gon(gop([.05, .02], hop([0, -1.12, .30], [.62, .10, .15], .05, '#7d5444'), hop([0, -1.02, .52], [.46, .07, .10], .04, '#8f5f49')), .010, 9, 3, .25), [-.72, -1.3, .08], [.72, -.88, .68], .016), 'go', th)
        for x, k in ((-.40, .85), (0, 1.1), (.40, .85)):  # sừng húc
            t = np.linspace(0, 1, 12); p = np.c_[x + x * .25 * t, -1.18 - .52 * k * np.sin(t * 1.5), .22 + .46 * k * t ** 2.2]; r = .10 * (1 - t) ** .8 + .008; luoi(*duc(gop([.02] * 10, *[ong(p[i], p[i + 1], r[i], r[i + 1], XUONG) for i in range(11)]), [x - .3, -1.85, .08], [x + .3, -1.05, .85], .013), 'xuong', th)
        soi([(np.array([[x + math.cos(a) * .12, -1.16 + math.sin(a) * .05 - .06, .26 + math.sin(a) * .13] for a in np.linspace(0, 12.6, 40)]), [.018] * 40) for x in (-.40, 0, .40)], DAY, 'long', th)
        s.mai = []
        for i, (x, y) in enumerate(((-.36, -.42), (.36, -.32), (-.36, .42), (.36, .52), (0, .98))):
            J = s.nguoi(x, y, .32, .76, seed=i)
            if i in (2, 3): o = khop('cheo', J['than']); cheo(o); s.mai.append((J, o, -1 if x < 0 else 1))
        s.giao = []
        for J in (s.ng[0], s.ng[1], s.ng[4]): c = khop('giao', J['than']); coc_nhon(c, -.5, .75, .023, GO, XUONG, .2); s.giao.append((J, c))
    def dien(s, dt, t):
        y, th = 0, 4
        if dt == 'danh': y, rx, th = noi([(0, (0, 0, 4)), (.35, (.26, -3, -8)), (.52, (-.30, 4, 22)), (.62, (-.24, 5, 20)), (.8, (-.12, 1, 10))], t); s.than.location.y = y; s.than.rotation_euler.x = math.radians(rx); s.vanh.scale = (1.03, 1.06, 1)
        for J, o, b in s.mai: s.cheo_tay(J, o, b, t + .5 if dt in ('di', 'danh') else .12, 1 if dt in ('di', 'danh') else .4); xoay(J['than'], (8 + 7 * math.cos(2 * math.pi * t)) if dt == 'di' else th)
        for i, (J, c) in enumerate(s.giao): xoay(J['than'], th); A = V(-.29, -.2, .2 + .008 * S(t + .2 * i)); d = V(-.05, -.12, 1) if dt != 'danh' else V(0, -max(0, th) * .05 - .1, 1); c.location = A; huong(c, d); tay_nam(J, 'p', A); tay_nam(J, 't', (.24, -.24, .10))
THUYEN = {c.ma: c for c in (ThuyenKhoet, BeLao, BeHuc)}
