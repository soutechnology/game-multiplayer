"""Người Vỏ thời đồ đá và các binh chủng, chia khớp để diễn hoạt."""
import numpy as np, math
from hinh_khoi import *
from canh import luoi, soi, khop
R = np.random.RandomState
PHEMAU = 'phe'  # chỗ này để mã game nhuộm màu phe
DA, DATHU, DATHU2, GO, XUONG, VO, DAY, LONG = '#dc9a6c', '#b07a4c', '#7c4f35', '#7a4b35', '#eadbbd', '#ecd3b8', '#d9bd8c', '#e2cda6'
def mau_phe(): return hx(PHEMAU)
def tua(tam, rx, ry, n, dai, r, seed=0, xoe=.5, day=.35):
    """Vòng lông thú quanh cổ, cổ tay, ống chân."""
    g, ds = R(seed), []
    for i in range(n):
        t = g.uniform(0, 6.283); k = g.uniform(.86, 1.06); a = np.array([math.cos(t) * rx * k, math.sin(t) * ry * k, g.uniform(-1, 1) * dai * day]); l = dai * g.uniform(.7, 1.2)
        ra = np.array([math.cos(t), math.sin(t), 0]); b = a + ra * l * xoe + [0, 0, -l * .45]; c = b + ra * l * xoe * .3 + [g.normal() * l * .15, g.normal() * l * .15, -l * .6]
        ds.append((np.array([a, b, c]) + tam, [r * g.uniform(.8, 1.2), r * .85, r * .12]))
    return ds
def mu_vo(cha, step, seed=0):
    """Mũ vỏ ốc cuộn trong mặt phẳng dọc: miệng vỏ ôm lấy mặt, vòng xoắn nằm phía sau đầu."""
    N = 110; t = np.linspace(0, 1, N); th = math.radians(196) - t * math.radians(610); k = np.exp(-t * 2.25)
    tam = np.array([0, .135, .13]); ra = .185 * k
    path = np.c_[np.zeros(N), tam[1] + np.cos(th) * ra * 1.05, tam[2] + np.sin(th) * ra + .03 * (1 - t)]
    path[:, 1] -= .035 * (1 - t) ** 3; r = .178 * k
    def f(P):
        d = np.full(len(P), 9.); w = np.zeros(len(P)); Q = P * [.8, 1, 1]
        for i in range(N):
            e = np.linalg.norm(Q - path[i] * [.8, 1, 1], axis=1) - r[i]; m = e < d; d = np.where(m, e, d); w = np.where(m, t[i], w)
        go = np.abs(np.sin(w * 34 + .5)); khe = np.clip(1 - go * 2.2, 0, 1)[:, None]  # gân ngang vỏ và khe tối giữa các gân
        ben = np.clip(np.abs(P[:, 0]) / .15 - .55, 0, 1)[:, None]
        c = hx('#d9b48c') * (1 - ben) + hx('#b97f78') * ben; c = c * (1 - .75 * khe) + hx('#6f4038') * .75 * khe
        lom = np.clip((w - .3) * 3, 0, 1)[:, None]; c = c * (1 - .35 * lom) + hx('#8c4a5a') * .35 * lom
        return d - .020 * (go ** .6) * (1 - w * .6), c
    # Hàng gai chạy dọc sống vỏ
    gai = []
    for i in range(16, 74, 9):
        h = path[i] - tam; h[0] = 0; h = h / np.linalg.norm(h); p = path[i] + h * r[i] * .9
        for g in (-1, 1): q = p + [g * r[i] * .42, 0, 0] - h * r[i] * .1; gai.append(ong(q, q + (h + [g * .45, 0, 0]) * .115 * (1 - t[i] * .5), .034 * (1 - t[i] * .5), .006, '#f4e6cf'))
    f = gop(.018, f, *gai)
    g = khoet(.022, f, cau([0, -.085, -.075], [.172, .235, .185], '#5a3a30'), '#5a3328')
    luoi(*duc(g, [-.32, -.36, -.2], [.32, .5, .54], step * .8), 'vo', cha)
    # Vành miệng vỏ quấn da thú
    soi([(np.array([[.20 * math.sin(a), -.115 + .02 * math.cos(a), .02 + .175 * math.cos(a)] for a in np.linspace(-2.1, 2.1, 24)]), [.022] * 24)], '#e9cfa8', 'xuong', cha)
def dau_nguoi(cha, step, mat='#ffd27a'):
    d = gop([.05, .03, .03, .03, .02, .02], cau([0, .01, .0], [.165, .175, .19], DA), cau([0, -.085, -.085], [.105, .09, .075], DA), cau([-.075, -.115, -.035], [.055, .045, .04], DA), cau([.075, -.115, -.035], [.055, .045, .04], DA), ong([0, -.155, .035], [0, -.2, -.03], .018, .03, '#b9744f'), ong([-.125, -.138, .092], [-.030, -.178, .082], .015, .019, '#3a2420'), ong([.125, -.138, .092], [.030, -.178, .082], .015, .019, '#3a2420'))
    d = khoet(.02, d, gop(.01, cau([-.068, -.185, .012], [.050, .036, .054], DA), cau([.068, -.185, .012], [.050, .036, .054], DA)), '#5e3426')
    d = khoet(.012, d, ong([-.035, -.178, -.093], [.035, -.178, -.093], .007, .007, DA), '#6b3529')
    d = to(d, lambda P: (((np.abs(np.abs(P[:, 0]) - .09) < .042) & (np.abs(P[:, 2] + .035 + .25 * (np.abs(P[:, 0]) - .09)) < .012) & (P[:, 1] < 0)) * 1., PHEMAU))
    luoi(*duc(d, [-.24, -.27, -.24], [.24, .24, .24], step * .62), 'da', cha)
    for x in (-.068, .068): # mắt to, lòng đen lớn và một đốm sáng, nhìn từ xa vẫn ra mặt
        def m(P, x=x):
            q, c = cau([x, -.136, .012], [.050, .052, .058], '#fffaf0')(P); a = np.hypot(P[:, 0] - x * .95, (P[:, 2] - .008) * .88); c = np.where((a < .034)[:, None], hx('#2a1712'), c); return q, np.where((np.hypot(P[:, 0] - x * .95 + .012, P[:, 2] - .026) < .0115)[:, None], hx('#ffffff'), c)
        luoi(*duc(m, [x - .07, -.22, -.07], [x + .07, -.06, .09], .005), 'mat', cha)
def nguoi(cha, mau, step=.012, cao=1., mu=True, seed=0):
    """Trả về các khớp. Mặt nhìn về -y, tay phải ở -x."""
    J = {}; hong = J['hong'] = khop('hong', cha, (0, 0, .62)); hong.scale = [1.1, 1.1, 1.]; toi = mau
    than = J['than'] = khop('than', hong, (0, 0, .04))
    v = np.array
    # Thân: áo da thú vạt chéo, dải vải màu phe, đai dây
    ao = gop([.07, .06, .06, .05], cau([0, 0, .12], [.2, .15, .17], DATHU), cau([0, .005, .34], [.235, .165, .17], DATHU), cau([-.2, 0, .43], [.1, .1, .09], DATHU), cau([.2, 0, .43], [.1, .1, .09], DATHU), ong([0, 0, .45], [0, -.01, .58], .085, .075, DA))
    ao = to(gon(ao, .006, 16, seed, .10), lambda P: (((np.abs(P[:, 0] * .75 + (P[:, 2] - .3) * .8) < .115) & (P[:, 2] < .5)) * 1., toi))
    luoi(*duc(ao, [-.36, -.24, -.08], [.36, .24, .62], step), 'dathu', than)
    # Vạt váy
    vay = khoet(.02, gop(.03, ong([0, 0, .1], [0, 0, -.13], .195, .25, toi)), cau([0, 0, -.32], [.24, .2, .24], toi), '#3a2a2a')
    def rach(P):
        d, c = vay(P); a = np.arctan2(P[:, 1], P[:, 0]); d = np.maximum(d, -(P[:, 2] + .2 - .035 * np.abs(((a * 11 / 6.283 + 9) % 1) * 2 - 1))); d = d - .006 * np.sin(a * 11)
        k = np.clip((np.abs(P[:, 2] + .115) < .014) * 1., 0, 1)[:, None]; return d, c * (1 - k) + hx('#fbf3e0') * k
    luoi(*duc(rach, [-.36, -.36, -.3], [.36, .36, .2], step), 'vai', than)
    soi([(np.array([[math.cos(t) * .215, math.sin(t) * .175, .075 + z + .008 * math.sin(3 * t)] for t in np.linspace(0, 6.3, 26)]), [.017] * 26) for z in (0, .03)], DAY, 'long', than)
    soi(tua(v([0, .005, .47]), .17, .14, 260, .11, .0125, seed + 1, .75), LONG, 'long', than); soi(tua(v([0, .005, .46]), .19, .155, 150, .1, .0115, seed + 2, .8), '#a98558', 'long', than)
    # Vòng cổ nanh
    soi([(v([[x, -.155 - .02 * (1 - abs(x) * 6), .40 + abs(x) * .5], [x * 1.02, -.185, .37 + abs(x) * .5], [x * 1.04, -.19, .33 + abs(x) * .5]]), [.014, .012, .003]) for x in (-.1, -.06, -.02, .02, .06, .1)], XUONG, 'xuong', than)
    co = J['co'] = khop('co', than, (0, -.01, .56)); co.rotation_euler.x = math.radians(-9); dau = J['dau'] = khop('dau', co, (0, -.01, .235)); dau.scale = [1.36] * 3; dau_nguoi(dau, step)
    g = R(seed + 11); toc = []  # tóc sẫm che gáy
    for i in range(230):
        t = g.uniform(-1.9, 1.9); z = g.uniform(-.05, .1); a = v([math.sin(t) * .165, .01 + math.cos(t) * .172, z]); h = v([math.sin(t) * .3, math.cos(t) * .35, 0]); l = g.uniform(.2, .29)
        toc.append((np.array([a, a + h * l * .5 - [0, 0, l * .45], a + h * l * .45 - [g.normal() * .02, 0, l]]), [.013, .014, .003]))
    soi(toc, '#4a2c26', 'long', dau)
    if mu: q = khop('mu', dau, (0, .045, .088)); q.scale = [.84] * 3; q.rotation_euler = (math.radians(-25), 0, 0); mu_vo(q, step)
    for ten, g in (('p', -1), ('t', 1)):
        vai = J['vai_' + ten] = khop('vai', than, (g * .235, 0, .43)); luoi(*duc(gop(.03, cau([0, 0, 0], .078, DATHU), ong([0, 0, -.02], [0, 0, -.2], .062, .05, DA)), [-.12] * 2 + [-.28], [.12] * 2 + [.12], step * .9), 'da', vai)
        kh = J['khuyu_' + ten] = khop('khuyu', vai, (0, 0, -.21))
        tay = [ong([0, 0, 0], [0, 0, -.17], .052, .04, DA), cau([0, -.0, -.215], [.045, .05, .05], DA)] + [ong([x, -.03, -.235], [x, .025, -.255], .015, .015, DA) for x in (-.027, -.009, .009, .027)] + [ong([g * -.035, -.03, -.2], [g * -.02, -.055, -.235], .017, .014, DA)]
        luoi(*duc(gop(.022, *tay), [-.09] * 2 + [-.3], [.09] * 2 + [.08], step * .75), 'da', kh)
        soi([(np.array([[math.cos(t) * .053, math.sin(t) * .053, -.045 - t * .0045] for t in np.linspace(0, 18.8, 60)]), [.0105] * 60)], toi, 'vai', kh); soi(tua(v([0, 0, -.045]), .05, .05, 60, .055, .0085, seed + 5, .55), LONG, 'long', kh)
        J['ban_' + ten] = khop('ban', kh, (0, -.005, -.225))
        dui = J['dui_' + ten] = khop('dui', hong, (g * .105, 0, 0)); luoi(*duc(ong([0, 0, 0], [0, 0, -.27], .088, .064, DATHU2), [-.12] * 2 + [-.36], [.12] * 2 + [.1], step), 'dathu', dui)
        goi = J['goi_' + ten] = khop('goi', dui, (0, 0, -.28))
        luoi(*duc(gon(gop(.04, ong([0, 0, 0], [0, .01, -.24], .066, .058, DATHU), cau([0, -.045, -.292], [.07, .12, .05], DATHU2)), .004, 24, 3, .1), [-.12, -.22, -.36], [.12, .12, .1], step * .9), 'dathu', goi)
        soi(tua(v([0, .0, -.05]), .066, .066, 110, .085, .0105, seed + 9, .55), LONG, 'long', goi)
        soi([(np.array([[math.cos(t) * .066, math.sin(t) * .066 + .005, -.13 - t * .0065] for t in np.linspace(0, 12.6, 40)]), [.008] * 40)], DAY, 'long', goi)
    return J
def chuy_xuong(cha):
    f = gop(.05, ong([0, 0, -.16], [0, 0, .42], .026, .034, XUONG), cau([-.045, 0, .47], [.07, .062, .075], XUONG), cau([.05, 0, .46], [.066, .06, .07], XUONG), cau([0, .0, .40], [.05, .05, .07], XUONG), cau([0, 0, -.17], .04, XUONG))
    luoi(*duc(gon(f, .003, 26, 4, .12), [-.16, -.12, -.24], [.16, .12, .58], .009), 'xuong', cha)
    soi([(np.array([[math.cos(t) * .036, math.sin(t) * .036, -.09 + t * .0045] for t in np.linspace(0, 31, 90)]), [.0085] * 90)], DATHU2, 'vai', cha)
def vach_da(cha, anh, mau, step=.012):
    """Phiến da căng trên khung gỗ, khâu dây, có dấu phe."""
    def tam(P):
        x, z = P[:, 0], P[:, 2]; mep = np.maximum(np.abs(x) - (.285 - .05 * np.cos(z * 6.5) ** 2), np.abs(z - .02) - (.44 - .045 * np.cos(x * 9) ** 2)); y = P[:, 1] + .05 * (1 - (x / .3) ** 2) - .03
        d = np.maximum(np.abs(y + .006 * nhieu(P, 12, 2)) - .013, mep); t = np.clip((mep + .07) / .07, 0, 1)[:, None] * .6
        return d, hx('#9a6b45') * (1 - t) + hx('#4b2f22') * t
    luoi(*duc(tam, [-.34, -.12, -.5], [.34, .1, .54], .0085), 'dathu', cha, anh=anh)
    r = [([-.34, 0, -.5], [-.32, 0, .56]), ([.34, 0, -.5], [.31, 0, .55]), ([-.42, -.005, .47], [.42, -.005, .49]), ([-.41, -.005, -.42], [.41, -.005, -.4])]
    luoi(*duc(gon(gop(.004, *[ong(a, b, .034, .028, GO) for a, b in r]), .005, 22, 6, .2), [-.48, -.08, -.56], [.48, .08, .62], .011), 'go', cha)
    ds = []
    for g in (-1, 1):
        for z in np.linspace(-.3, .36, 6): ds.append((np.array([[g * .24, -.045, z], [g * .29, -.05, z + .012], [g * .37, -.03, z + .02], [g * .37, .03, z + .02], [g * .29, .03, z]]), [.0095] * 5))
        for x in np.linspace(-.2, .2, 5): ds.append((np.array([[x, -.05, .02 + g * .37], [x + .01, -.055, .02 + g * .41], [x + .01, -.04, .02 + g * .49], [x, .035, .02 + g * .47], [x, .03, .02 + g * .4]]), [.0095] * 5))
        for z in (.48, -.41):
            for k in (-1, 1): ds.append((np.array([[g * .33 - .05 * k, -.04, z - .05], [g * .33, -.05, z], [g * .33 + .05 * k, -.04, z + .05], [g * .33, .045, z], [g * .33 - .05 * k, -.03, z - .05]]), [.013] * 5))
    soi(ds, DAY, 'long', cha)
    soi(tua(np.array([0, -.02, .5]), .3, .02, 60, .1, .015, 3, .25), LONG, 'long', cha)
    for x, c in ((-.3, mau), (.3, mau)): soi([(np.array([[x, -.04, .5], [x * 1.06, -.06, .42], [x * 1.1, -.05, .33]]), [.012, .028, .004])], c, 'vai', cha)

def cua_dat(cha, step=.02, yen_da=True):
    """Cua đất: mai nhiều gờ, sáu chân, hai càng, mắt cuống. Trả về khớp."""
    J = {}; V, S = '#4a3350', '#d9b7a8'; than = J['than'] = khop('cua', cha, (0, 0, .6))
    def mai(P):
        x, y, z = P.T; a = np.arctan2(y / .72, x / .95); rr = np.hypot(x / .95, y / .72); h = .42 * np.sqrt(np.clip(1 - rr ** 2.4, 0, 1)); tren = z - h * .95; duoi = -z - .23 * np.sqrt(np.clip(1 - rr ** 3, 0, 1))
        e1, _ = cau([0, 0, 0], [.95, .72, .42], V)(P); e2, _ = cau([0, 0, 0], [.95, .72, .25], V)(P); d = np.where(z > 0, e1, e2)
        d = d - .022 * np.maximum(0, np.sin(rr * 21)) * (z > .03) - .016 * np.clip(np.cos(a * 11), 0, 1) * np.clip(rr * 2 - .8, 0, 1) * (z > 0)
        w = np.clip(z * 5 + .25, 0, 1)[:, None]; c = hx('#8a6a62') * (1 - w) + hx(V) * w; g = np.clip(np.sin(rr * 21) * .5 + .15, 0, 1)[:, None] * w; c = c * (1 - .5 * g) + hx('#8b5f78') * .5 * g
        do = np.clip(np.sin(rr * 21 + 2.6) - .55, 0, 1)[:, None] * w; return d, c * (1 - 1.1 * do.clip(0, .7))
    buou = [cau([x, y, z], r, '#8a6a78') for x, y, z, r in ((-.62, -.3, .26, .075), (.62, -.3, .26, .075), (-.7, .1, .27, .085), (.7, .1, .27, .085), (-.5, .42, .27, .08), (.5, .42, .27, .08), (-.36, -.52, .22, .06), (.36, -.52, .22, .06))]
    gai = [ong([math.cos(a) * .86, math.sin(a) * .64, .05], [math.cos(a) * 1.16, math.sin(a) * .88, .17], .085, .008, '#d8c49a') for a in np.radians([-28, -10, 9, 28, 48, 132, 152, 171, 190, 208])]
    luoi(*duc(gon(gop(.035, mai, *buou, *gai), .008, 11, 8, .14), [-1.15, -.9, -.35], [1.15, .9, .5], step), 'mai', than)
    for g in (-1, 1):
        luoi(*duc(gop(.02, ong([g * .17, -.62, .12], [g * .2, -.78, .36], .045, .035, V), cau([g * .2, -.79, .39], [.080, .080, .070], '#2a1a2c')), [min(g * .05, g * .35), -.95, 0], [max(g * .05, g * .35), -.55, .54], .012), 'mai', than)
        luoi(*duc(cau([g * .205, -.845, .395], [.050, .034, .026], '#ff8a24', quay(y=g * 24)), [g * .205 - .08, -.9, .33], [g * .205 + .08, -.79, .47], .007), 'mat_lua', than)
        luoi(*duc(ong([g * .10, -.84, .405], [g * .31, -.80, .50], .036, .026, V), [min(g * .04, g * .37), -.9, .34], [max(g * .04, g * .37), -.74, .56], .010), 'mai', than)
        for i, (px, py, a) in enumerate(((.78, -.3, -20), (.86, .02, 4), (.74, .34, 30))):
            c = J[f'chan_{"p" if g < 0 else "t"}{i}'] = khop('chan', than, (g * px, py, -.03)); c.rotation_euler = (0, 0, math.radians(g * a)); q = khop('q', c)
            f = gop([.03, .02, .02], ong([0, 0, 0], [g * .34, 0, .3], .095, .1, V), ong([g * .34, 0, .3], [g * .56, -.02, -.12], .095, .06, V), ong([g * .56, -.02, -.12], [g * .62, -.03, -.56], .062, .012, '#d8c49a'), cau([g * .34, 0, .31], .105, '#7d5570'))
            luoi(*duc(gon(f, .006, 18, i, .16), [min(0, g * .78) - .1, -.16, -.62], [max(0, g * .78) + .1, .16, .46], .02), 'mai', q); J[f'q_{"p" if g < 0 else "t"}{i}'] = q
        c = J['cang_' + ('p' if g < 0 else 't')] = khop('cang', than, (g * .56, -.46, -.03)); C2 = '#6d3f5c'
        luoi(*duc(gon(gop(.04, ong([0, 0, 0], [g * .24, -.22, .04], .1, .11, V), ong([g * .24, -.22, .04], [g * .1, -.5, -.06], .11, .12, C2)), .006, 16, 4, .15), [-.45, -.7, -.22], [.45, .16, .24], .02), 'mai', c)
        k = J['kep_' + ('p' if g < 0 else 't')] = khop('kep', c, (g * .06, -.6, -.08))
        def cong(P, g=g):
            f = gop([.05, .04], cau([0, -.02, 0], [.17, .2, .19], C2), ong([g * .07, -.15, -.02], [-g * .04, -.46, .02], .1, .018, '#d8c49a'), cau([g * .1, .02, .08], [.08, .1, .09], '#8b5a6c')); return f(P)
        luoi(*duc(gon(cong, .007, 14, 6, .15), [-.3, -.6, -.28], [.3, .28, .3], .018), 'mai', k)
        n = J['ngon_' + ('p' if g < 0 else 't')] = khop('ngon', k, (-g * .1, -.13, 0)); luoi(*duc(gop(.03, ong([0, 0, 0], [-g * .05, -.18, .02], .075, .055, C2), ong([-g * .05, -.18, .02], [g * .03, -.33, .03], .05, .012, '#d8c49a')), [-.22, -.42, -.12], [.22, .12, .14], .015), 'mai', n)
    if not yen_da: return J
    # Yên da, vải phe, dây chằng
    def yen(P):
        x, y, z = P.T; e, _ = cau([0, .02, 0], [.97, .74, .455], V)(P); mep = np.maximum(np.abs(x) - (.47 + .03 * np.sin(y * 24)), np.abs(y - .04) - .34 - .02 * np.sin(x * 21)); d = np.maximum(np.maximum(np.abs(e - .012) - .02, mep), -z + .1)
        w = ((np.abs(x) > .33) & (np.abs(x) < .43))[:, None] * 1.; return d, hx(DATHU) * (1 - w) + mau_phe() * w
    luoi(*duc(gon(yen, .006, 14, 2, .12), [-.6, -.42, .08], [.6, .5, .56], .016), 'dathu', than)
    for g in (-1, 1): soi(tua(np.array([g * .47, .04, .34]), .03, .3, 80, .13, .013, 7 + g, .35), LONG, 'long', than)
    soi([(np.array([[x, y, .47 * math.sqrt(max(.01, 1 - (x / 1.0) ** 2 - (y / .77) ** 2))] for x in np.linspace(-.93, .93, 24)]), [.018] * 24) for y in (-.2, .26)], DAY, 'long', than)
    J['ngoi'] = khop('ngoi', than, (0, .04, .43)); return J
def bua_da(cha, k=1.):
    cn = lambda P: hop([0, 0, .74 * k], [.23 * k, .115 * k, .125 * k], .03, '#8f8799', quay(4, 6, 0))(P)
    luoi(*duc(gon(cn, .017 * k, 9 / k, 5, .22), [-.32 * k, -.2 * k, .52 * k], [.32 * k, .2 * k, .96 * k], .013 * k), 'da_tang', cha)
    luoi(*duc(gon(ong([0, 0, -.3 * k], [0, 0, .92 * k], .026 * k, .031 * k, GO), .003, 24, 1, .2), [-.06, -.06, -.36 * k], [.06, .06, 1. * k], .01), 'go', cha)
    ds = []
    for g in (-1, 1):
        for o in (-.02, .02): ds.append((np.array([[-.09, -.13, .60 + o], [0, -.137, .74 + o], [.09, -.13, .88 + o], [.09, .13, .88 + o], [0, .137, .74 + o], [-.09, .13, .60 + o], [-.09, -.13, .60 + o]]) * k * [g, 1, 1], [.012 * k] * 7))
    soi(ds, DAY, 'long', cha)
