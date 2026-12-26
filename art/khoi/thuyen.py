"""Ba thuyền thô sơ mùa 1. Điểm neo ở mép nước, phần chìm được mặt nước che."""
from binh_chung import *
from binh_chung import luoi_da, quan_day, soi_cong, ngon_lua, khien_so, BO_LONG, tay_nam, huong, coc_nhon, la, gio, noi, xoay, S, V, HAI_TAY
FOAM = '#a9d3dc'
def duoc(cha, p, cao=.5, k=.6):
    """Đuốc cắm trên thuyền, trả về khớp ngọn lửa."""
    o = khop('duoc', cha, p); coc_nhon(o, 0, cao, .028, GO, dm=0); quan_day(o, cao - .10, cao + .02, .042, '#4b2f22', 4); f = khop('ngon', o, (0, 0, cao + .02)); ngon_lua(f, k); return f
def so_thu(cha, p, k=1., sung_=True, phe=True):
    """Sọ thú khổng lồ gắn mũi thuyền, mặt nhìn về -y."""
    o = khop('so', cha, p); o.scale = [k] * 3; S = '#d8c49a'; T = '#160f10'
    f = gop([.06, .05, .04, .04, .04, .04], cau([0, .02, .10], [.24, .26, .19], S), ong([0, -.16, .06], [0, -.52, -.04], .135, .085, S), ong([-.03, -.24, .16], [-.21, -.10, .21], .055, .05, S), ong([.03, -.24, .16], [.21, -.10, .21], .055, .05, S), ong([-.21, -.06, .0], [-.13, -.28, -.06], .05, .045, S), ong([.21, -.06, .0], [.13, -.28, -.06], .05, .045, S))
    for g in (-1, 1): f = khoet(.012, f, cau([g * .125, -.25, .075], [.070, .10, .052], T, quay(y=g * 20)), T); f = khoet(.008, f, cau([g * .040, -.58, .0], [.022, .07, .035], T), T)
    if phe: f = to(f, lambda P: (((np.abs(P[:, 0]) < .045 + .12 * np.clip(P[:, 2] - .1, 0, 1)) & (P[:, 2] > .05) & (P[:, 1] > -.45)) * 1., 'phe'))
    luoi(*duc(gon(f, .006, 14, 4, .2), [-.32, -.66, -.16], [.32, .32, .34], .014), 'xuong', o)
    for g in (-1, 1): luoi(*duc(cau([g * .118, -.225, .072], [.040, .026, .024], '#ffb52e', quay(y=g * 20)), [g * .118 - .06, -.27, .02], [g * .118 + .06, -.18, .12], .007), 'mat_lua', o)
    soi_cong([([[g * x, y, -.08], [g * x * 1.1, y - .02, -.08 - l], [g * x, y + .02, -.08 - 1.5 * l]], r_, .003, 8) for g in (-1, 1) for x, y, l, r_ in ((.050, -.55, .13, .034), (.080, -.44, .07, .022), (.095, -.36, .07, .022))], '#efe3c4', o)
    if sung_: soi_cong([([[g * .16, .04, .20], [g * .36, .10, .26], [g * .48, .02, .42], [g * .44, -.10, .60]], .085, .005, 18) for g in (-1, 1)], '#8f7852', o)
    return o
def bot(cha, rx, ry, n=3):
    """Vành bọt nước quanh thân thuyền."""
    g = np.random.RandomState(5); ds = []
    for k in range(n):
        a = np.linspace(0, 6.283, 60); r = 1 + .07 * k + .018 * np.sin(a * 7 + k) + .012 * np.sin(a * 13 + 2 * k); w = np.clip(.5 + .8 * np.sin(a * (3 + k) + k * 1.7), .05, 1) * (.020 - .005 * k); ds.append((np.c_[np.cos(a) * rx * r, np.sin(a) * ry * r, 0 * a + .006], w))
    soi(ds, FOAM, 'vai', cha)
def cheo(cha):
    luoi(*duc(gon(gop(.03, ong([0, 0, -.75], [0, 0, .5], .024, .028, GO), hop([0, 0, -.88], [.085, .016, .17], .03, '#a56f50'), ong([-.07, 0, .5], [.07, 0, .5], .026, .026, GO)), .003, 20, 2, .15), [-.13, -.06, -1.1], [.13, .06, .56], .012), 'go', cha)
class Thuyen:
    o, khung, tam, duoi_nuoc = 208, 4.24, .42, True
    def __init__(s): s.goc = khop('goc'); s.than = khop('thuyen', s.goc); s.ng = []; s.do(s.than); s.vanh = khop('vanh', s.goc); bot(s.vanh, *s.co_bot)
    def nguoi(s, x, y, z, k=.8, quay_=0, seed=0, **ao):
        g = khop('ng', s.than, (x, y, z - .62 * k)); g.scale = [k] * 3; g.rotation_euler = (0, 0, math.radians(quay_)); J = nguoi(g, 'phe', seed=seed, ngoi=True, **{'giap': seed % 2, **ao}); s.ng.append(J)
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
        for i, f in enumerate(getattr(s, 'lua', ())): f.scale = [.62, .62, .62 * (1 + .18 * S(2 * t + .3 * i) + .07 * S(3 * t))]; f.rotation_euler.y = .15 * S(t + .3 * i)
        for J in s.ng:
            if 'choang' in J: xoay(J['choang'], 14 + 6 * b, 0, 5 * c)
        if dt == 'guc':
            k = t * t * (3 - 2 * t); T.location = (.1 * k, 0, -.34 * k); xoay(T, 9 * k, 40 * k); s.vanh.scale = (1 + .25 * k, 1 + .12 * k, 1)
            for J in s.ng: xoay(J['than'], 20 * k, -20 * k); xoay(J['dau'], 14 * k)
class ThuyenKhoet(Thuyen):
    """Thân cây khoét rỗng, ba người chèo, chạy nhanh nhất."""
    ma, co_bot, o, khung = 'thuyen_khoet', (.42, 1.48), 224, 4.566
    def do(s, th):
        def than(P, k=0.):
            x, y, z = P.T; u = np.clip(np.abs(y) / 1.42, 0, 1); w = (.34 - k) * np.sqrt(np.clip(1 - u ** 2.6, 0, 1)) + .012; day = -.20 + .30 * u ** 3.2 + k; mep = .27 + .26 * u ** 3.4; v = np.clip((z - day) / (mep - day + 1e-6), 0, 1); r = w * np.sqrt(np.clip(1 - (1 - v) ** 2.4, 0, 1)) + .004; return np.maximum.reduce([(np.abs(x) - r) * .75, day - z, z - mep, np.abs(y) - 1.42 + k])
        def f(P):
            d = np.maximum(than(P), -(np.maximum(than(P, .055), -9))); x, y, z = P.T; tr = np.maximum(than(P, .055), z - 2); d = np.maximum(than(P), -np.where(z > -.2, than(P * [1, 1, 1] - [0, 0, .05], .055), 9)); u = np.clip(np.abs(y) / 1.42, 0, 1); mep = .27 + .26 * u ** 3.4
            c = hx('#7d5039') * (1 + .5 * nhieu(P * [2, .35, 2], 9, 2)[:, None]); trong = (than(P - [0, 0, .05], .05) < .012)[:, None] * 1.; c = c * (1 - trong) + hx('#5b3a30') * trong; k = (np.abs(mep - z - .10) < .024)[:, None] * (1 - trong); return d - .006 * np.sin(y * 9 + 4 * np.sin(z * 9)) * (1 - trong[:, 0]), c * (1 - k) + mau_phe() * k
        luoi(*duc(f, [-.42, -1.5, -.25], [.42, 1.5, .62], .017), 'go', th)
        luoi(*duc(gon(gop([.05, .04], ong([0, -1.30, .36], [0, -1.55, .62], .11, .09, '#6d4632'), ong([0, -1.55, .62], [0, -1.58, .86], .09, .085, '#6d4632')), .008, 14, 3, .25), [-.16, -1.72, .2], [.16, -1.15, 1.0], .013), 'go', th); so_thu(th, (0, -1.60, .98), .86, False); soi_cong([([[0, y, z], [0, y + .08, z + .16], [0, y + .22, z + .25]], .040, .004, 8) for y, z in ((-1.46, 1.04), (-1.44, .86), (-1.36, .68))] + [([[g * .13, -1.55, 1.10], [g * .24, -1.38, 1.22], [g * .26, -1.18, 1.42]], .050, .004, 12) for g in (-1, 1)], '#8f7852', th)
        soi_cong([([[0, 1.30, .44], [0, 1.58, .70], [0, 1.60, 1.02], [0, 1.42, 1.16]], .085, .010, 14)], '#6d4632', th); s.lua = [duoc(th, (0, 1.12, .34), .62, .62)]
        for g in (-1, 1):  # khiên tròn treo dọc mạn
            for i, y in enumerate((-.98, -.30, .38, 1.02)):
                w = .34 * math.sqrt(1 - (abs(y) / 1.42) ** 2.6); o = khop('khien', th, (g * (w + .03), y, .27)); o.rotation_euler = (0, 0, 0)
                luoi(*duc(to(cau([0, 0, 0], [.040, .17, .17], 'phe' if i % 2 else '#7d5236'), lambda P: ((np.hypot(P[:, 1], P[:, 2]) > .135) * 1., '#cdb88e')), [-.06, -.2, -.2], [.06, .2, .2], .011), 'dathu', o); luoi(*duc(cau([g * .03, 0, 0], [.045, .055, .055], '#d8c49a'), [g * .03 - .06, -.07, -.07], [g * .03 + .06, .07, .07], .010), 'xuong', o)
        for y in (-.72, .02, .76): luoi(*duc(ong([-.29, y + .12, .2], [.29, y + .12, .2], .035, .035, GO), [-.35, y + .06, .14], [.35, y + .18, .26], .012), 'go', th)
        s.mai = []
        for i, y in enumerate((-.66, .08, .82)): J = s.nguoi(0, y, .32, .80, seed=i, kieu=('soi', 'gai', 'gio')[i], long=('xam', 'nau', 'hung')[i], choang_=i == 0, giap=i == 0, voc=('cheo_to', 'cheo_beo', 'cheo_nu')[i]); o = khop('cheo', J['tay']); cheo(o); s.mai.append(o)
        s.giao = khop('giao', s.ng[0]['tay']); coc_nhon(s.giao, -.6, .70, .036, GO, dm=0); luoi_da(s.giao, (0, 0, .66), (0, 0, 1), .40, .10)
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
    ma, co_bot, o, khung = 'be_lao', (.82, 1.36), 224, 4.566
    def do(s, th):
        for i, x in enumerate(np.linspace(-.6, .6, 6)): khuc_go(th, x, .125, 1.08 + .08 * (i % 2), .06, ('#7a5039', '#5f3d2c')[i % 2], i)
        day_ngang(th, .7, (-.78, .8), .19)
        g = s.gian = khop('gian', th, (0, -.12, .18)); ds = []
        for x in (-.26, .26): ds += [ong([x, -.34, 0], [x * .8, .02, .62], .045, .04, GO), ong([x, .36, 0], [x * .8, .02, .62], .045, .04, GO)]
        ds += [ong([-.32, .02, .60], [.32, .02, .60], .05, .05, '#9b6748'), ong([-.24, -.16, .28], [.24, -.16, .28], .03, .03, '#9b6748')]; luoi(*duc(gon(gop([.01] * 5, *ds), .004, 15, 3, .2), [-.42, -.45, -.06], [.42, .48, .72], .014), 'go', g)
        soi_cong([([[k * .24, .02, .56], [k * .52, -.10, .62], [k * .74, .06, .80], [k * .80, .26, 1.0]], .070, .006, 18) for k in (-1, 1)], '#cdb88e', g); so_thu(th, (0, -1.10, .20), .80, True)
        s.lua = [duoc(th, (-.62, -.92, .12), .50), duoc(th, (.62, -.92, .12), .50)]; s.can = khop('can', g, (0, .02, .66)); luoi(*duc(gon(gop(.02, ong([0, .55, 0], [0, -.42, 0], .055, .05, '#9b6748'), ong([-.16, -.34, .03], [.16, -.34, .03], .032, .032, GO), ong([-.16, .34, .03], [.16, .34, .03], .032, .032, GO)), .004, 15, 1, .2), [-.24, -.52, -.1], [.24, .64, .12], .013), 'go', s.can)
        s.lao = []
        for x in (-.14, 0, .14): c = khop('lao', s.can, (x, .1, .10)); huong(c, (0, -1, 0)); coc_nhon(c, -.60, .60, .036, '#a07850', dm=0); luoi_da(c, (0, 0, .56), (0, 0, 1), .34, .075, .026); soi(tua(np.array([0, 0, -.5]), .03, .03, 36, .16, .013, 3, .5), 'phe', 'vai', c); s.lao.append(c)
        s.nguoi(-.42, .62, .24, .82, seed=1, kieu='phi', long='xam', giap=0, voc='cheo_gay'); s.nguoi(.46, .34, .24, .86, seed=2, kieu='cuu', long='hung', choang_=True, voc='cheo_to'); s.mai = khop('cheo', s.ng[0]['tay']); cheo(s.mai)
        c = khop('cot', th, (.52, .92, .1)); luoi(*duc(gon(ong([0, 0, 0], [0, 0, 1.25], .035, .028, GO), .003, 12, 2, .2), [-.07, -.07, -.06], [.07, .07, 1.32], .012), 'go', c); from vat_tinh import vai_co; vai_co(c, 1.2, .62, .52)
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
    ma, co_bot, o, khung, tam = 'be_huc', (.96, 1.60), 256, 5.218, .46
    def do(s, th):
        for i, x in enumerate(np.linspace(-.66, .66, 5)): khuc_go(th, x, .165, 1.22, .07, ('#6d4634', '#553526')[i % 2], i + 9)
        day_ngang(th, .8, (-.5, .3, 1.0), .24, .024)
        for g in (-1, 1):  # mạn khiên da
            for i, y in enumerate(np.linspace(-.62, .92, 5)):
                o = khop('man', th, (g * .74, y, .42)); o.rotation_euler = (0, math.radians(g * 8), 0); m = 'phe' if i % 2 else DATHU
                def f(P, m=m): x, y, z = P.T; r = np.maximum(np.abs(y) - .165 + .03 * np.cos(z * 8) ** 2, np.abs(z) - .24 + .04 * np.cos(y * 9) ** 2); d = np.maximum(np.abs(x) - .02, r); k = (np.abs(r + .045) < .012)[:, None] * 1.; return d, (hx(m) if m != 'phe' else mau_phe()) * (1 - k) + hx('#fbf3e0') * k
                luoi(*duc(gon(f, .004, 14, i, .1 if m != 'phe' else 0), [-.05, -.2, -.28], [.05, .2, .28], .012), 'dathu', o)
            soi([(np.array([[g * .77, y, .52 + .02 * math.sin(y * 20)] for y in np.linspace(-.85, 1.15, 18)]), [.018] * 18)], DAY, 'long', th)
        luoi(*duc(gon(gop([.05, .02], hop([0, -1.12, .30], [.62, .10, .15], .05, '#7d5444'), hop([0, -1.02, .52], [.46, .07, .10], .04, '#8f5f49')), .010, 9, 3, .25), [-.72, -1.3, .08], [.72, -.88, .68], .016), 'go', th)
        so_thu(th, (0, -1.22, .46), 1.35, False); soi_cong([([[g * .24, -1.38, .34], [g * .62, -1.72, .16], [g * .66, -2.12, .30], [g * .36, -2.34, .66]], .135, .008, 24) for g in (-1, 1)], '#d8c49a', th)
        soi_cong([([[g * .62, y, .26], [g * .88, y - .10, .34], [g * 1.02, y - .22, .56]], .065, .005, 10) for g in (-1, 1) for y in (-.92, -.30, .32, .94)], '#cdb88e', th); quan_t = [([[g * (.24 + .10 * i), -1.40 - .09 * i, .34 - .05 * i]]) for g in (-1, 1) for i in range(1)]
        [soi(tua(np.array([0, -1.02, .74 - .05 * i]), .34, .16, 90, .24, .020, 5 + i, .5), m, 'long', th) for i, m in enumerate(BO_LONG['nau'])]; s.lua = [duoc(th, (-.60, 1.10, .14), .72), duoc(th, (.60, 1.10, .14), .72)]
        s.mai = []
        for i, (x, y) in enumerate(((-.36, -.42), (.36, -.32), (-.36, .42), (.36, .52), (0, .98))):
            J = s.nguoi(x, y, .32, .78, seed=i, kieu=('bo', 'tho', 'gio', 'lau', 'cuu')[i], long=('nau', 'hung', 'xam', 'den', 'trang')[i], choang_=i == 4, giap=i in (0, 4), voc=('cheo_to', 'cheo_beo', 'cheo_nu', 'cheo_gay', 'cheo_to')[i])
            if i in (2, 3): o = khop('cheo', J['tay']); cheo(o); s.mai.append((J, o, -1 if x < 0 else 1))
        s.giao = []
        for J in (s.ng[0], s.ng[1], s.ng[4]): c = khop('giao', J['tay']); coc_nhon(c, -.5, .70, .034, GO, dm=0); luoi_da(c, (0, 0, .67), (0, 0, 1), .34, .085); s.giao.append((J, c))
    def dien(s, dt, t):
        y, th = 0, 4
        if dt == 'danh': y, rx, th = noi([(0, (0, 0, 4)), (.35, (.26, -3, -8)), (.52, (-.30, 4, 22)), (.62, (-.24, 5, 20)), (.8, (-.12, 1, 10))], t); s.than.location.y = y; s.than.rotation_euler.x = math.radians(rx); s.vanh.scale = (1.03, 1.06, 1)
        for J, o, b in s.mai: s.cheo_tay(J, o, b, t + .5 if dt in ('di', 'danh') else .12, 1 if dt in ('di', 'danh') else .4); xoay(J['than'], (8 + 7 * math.cos(2 * math.pi * t)) if dt == 'di' else th)
        for i, (J, c) in enumerate(s.giao): xoay(J['than'], th); A = V(-.29, -.2, .2 + .008 * S(t + .2 * i)); d = V(-.05, -.12, 1) if dt != 'danh' else V(0, -max(0, th) * .05 - .1, 1); c.location = A; huong(c, d); tay_nam(J, 'p', A); tay_nam(J, 't', (.24, -.24, .10))
THUYEN = {c.ma: c for c in (ThuyenKhoet, BeLao, BeHuc)}
