"""Tám quân riêng từng vùng, dựng khối."""
from binh_chung import *
from binh_chung import thu_nho, luoi_da, quan_day, chuy_gai, luoi_hai, soi_cong, DA_LUA, BO_LONG, QuanBo, CungBup, LoiBun, CuoiGio, tay_nam, huong, coc_nhon, la, gio, noi, xoay, S, V, HAI_TAY
from vat_tinh import tang
R = np.random.RandomState
def oc_khoi(cha, r, m1, m2, vong_=2.7, day=.011, gai=0):
    """Vỏ ốc cuộn phẳng quanh trục x, bán kính r."""
    M = 110; t = np.linspace(0, 1, M); a = math.radians(200) - t * math.radians(360 * vong_ / 1.5); e = np.exp(-t * 2.3); p = np.c_[.22 * r * t, np.cos(a) * .52 * r * e, np.sin(a) * .52 * r * e]; q = .52 * r * e
    def f(P):
        d = np.full(len(P), 9.); w = np.zeros(len(P))
        for i in range(M): k = np.linalg.norm((P - p[i]) * [1.15, 1, 1], axis=1) - q[i]; m = k < d; d = np.where(m, k, d); w = np.where(m, t[i], w)
        g = np.abs(np.sin(w * 40)); k = np.clip(1 - g * 2.3, 0, 1)[:, None]; c = hx(m1) * (1 - w[:, None]) + hx(m2) * w[:, None]; return d - .05 * r * g ** .6 * (1 - w), c * (1 - .7 * k) + hx(m2) * .5 * k
    luoi(*duc(f, [-.75 * r, -1.25 * r, -1.25 * r], [.85 * r, 1.25 * r, 1.25 * r], day), 'vo', cha)
class LeoTan(CungBup):
    """Rừng: thợ săn trên cây, trùm lá sẫm từ đầu tới gối, gạc hươu, bắn cung."""
    ma = 'leo_tan'
    mu, kho_ = 'bong', dict(long='bun', giap=0)
    def do(s, th):
        super().do(th); g = R(6); M = ('#24412f', '#355a38', '#4d6e38', '#2c4c3c', '#6b6a34'); dau = s.J['dau']
        for h, z, r, n in ((0, .60, .33, 15), (1, .46, .37, 16), (2, .32, .36, 15), (3, .18, .34, 14), (4, .04, .34, 13)):
            for i in range(n):
                a = i / n * 6.28 + h * .26
                if math.sin(a) < -.72 and h < 4: continue
                la(th, (math.cos(a) * r, math.sin(a) * r * .72 + .03, z), (math.cos(a) * .75, math.sin(a) * .6, -1), g.uniform(.24, .33), M[int(g.randint(5))], .62, .015)
        for z, r, n in ((.24, .12, 7), (.14, .20, 10), (.02, .22, 10)):
            for i in range(n):
                a = i / n * 6.28 + z * 9
                if math.sin(a) < -.55 and z < .2: continue
                la(dau, (math.cos(a) * r * .8, .035 + math.sin(a) * r * .8, z), (math.cos(a), math.sin(a), -.35 if z < .2 else .1), g.uniform(.20, .27), M[int(g.randint(5))], .62, .014)
        la(dau, (0, -.10, .27), (0, -1, -.1), .24, 'phe', .7, .012); [la(dau, (k * .08, -.08, .26), (k * .7, -1, -.1), .20, 'phe', .6, .012) for k in (-1, 1)]
        from nguoi_dam import sung; sung(dau, 'gac', '#8c7250')
class LanDa(QuanBo):
    """Đồi núi: đẩy tảng đá tròn, dồn sức hất đá vào địch."""
    ma, o, khung, tam = 'lan_da', 176, 2.915, .66
    mu, kho_ = 'da', dict(long='trang', giap=2, da=('#9a8078', '#74605c'))
    def do(s, th):
        s.da = khop('da', s.goc); r = .46
        def f(P): n = np.linalg.norm(P, axis=1); d = n - r - .075 * nhieu(P, 4, 2) - .035 * np.abs(nhieu(P, 9, 3)); k = np.clip(np.sin(P[:, 0] * 9 + nhieu(P, 3, 5) * 14) * 4 - 3.2, 0, 1)[:, None]; v = ((np.abs(P[:, 0]) < .055) | (np.abs(np.abs(P[:, 0]) - .20) < .022))[:, None] * 1.; c = hx('#6a6c80') * (1 + .3 * nhieu(P, 9, 1)[:, None]); return d + .012 * k[:, 0], (c * (1 - .4 * k)) * (1 - v) + mau_phe() * v
        luoi(*duc(f, [-.6] * 3, [.6] * 3, .02), 'da_tang', s.da); g_ = R(5); soi_cong([([a * .44, a * .56, a * .72], .060, .005, 7) for a in (lambda q: q / np.linalg.norm(q, axis=1)[:, None])(g_.normal(size=(15, 3))) if abs(a[0]) > .30], '#d8c49a', s.da); s.J['hong'].location.y = .32
        gio(th, (.0, .34, .28), 1.2, '#6b4a2c'); [tang(th, (x * 1.3, .34 + y, .42), .095, i + 3) for i, (x, y) in enumerate(((-.06, 0), (.07, .02), (0, .07), (.01, -.06)))]
    def dat(s, dt, t):
        super().dat(dt, t); s.J['hong'].location.y += .34; goc, y = 0, -.42
        if dt == 'di': goc = 360 * t * .5 + 0; y = -.42
        elif dt == 'danh': y, goc = noi([(0, (-.42, 0)), (.3, (-.32, -20)), (.55, (-.80, 70)), (.75, (-.76, 62))], t)
        elif dt == 'guc': y = -.42 - .12 * t; goc = 25 * t
        s.da.location = (0, y, .45); xoay(s.da, goc)
    def ty(s, y, z): tay_nam(s.J, 'p', (-.17, y, z), (.9, .3, -.3)); tay_nam(s.J, 't', (.17, y, z), (.9, .3, -.3))
    def dung(s, b): xoay(s.J['than'], 0); xoay(s.J['dau'], -16); s.ty(-.37, .22)
    def di(s, b): xoay(s.J['than'], 24, 0, -3 * b); xoay(s.J['dau'], -20); s.ty(-.36, .30)
    def danh(s, t): th, y, ha, dp, dtt = noi([(0, (12, -.36, .6, 10, -10)), (.3, (-4, -.27, .58, 20, -20)), (.55, (30, -.42, .56, 30, -44)), (.75, (27, -.41, .565, 28, -42))], t); s.nguoi_nghieng(th, 0, ha, dp, dtt, .1 if th > 20 else 0); s.ty(y, .27)
class ThaLuoi(QuanBo):
    """Ven nước: quăng lưới có chì đá."""
    ma, o, khung, tam, giu = 'tha_luoi', 176, 2.915, .74, ('gay',)
    mu, kho_ = 'ca', dict(long='bien', da=('#8c7a68', '#5d5650'), giap=0)
    def do(s, th):
        s.luoi_ = khop('luoi', th); ds = []; n = 14; v = lambda i, r: [math.cos(i / n * 6.283) * r, math.sin(i / n * 6.283) * r, -.55 * r * r]
        for i in range(n): ds.append((np.array([v(i, r) for r in np.linspace(0, .62, 8)]), [.0115] * 8))
        for r in (.16, .30, .44, .62): ds.append((np.array([v(i + (.5 if r != .62 else 0), r) for i in range(n + 1)]), [.0115 if r < .6 else .020] * (n + 1)))
        soi(ds, '#c9b487', 'long', s.luoi_)
        for i in range(0, n, 2): tang(s.luoi_, v(i, .64), .065, i)
        s.bo = khop('bo', th, (-.33, .02, .56)); s.bo.scale = [1.5] * 3; soi([(np.array([[math.cos(a) * .10 * (1 + .1 * math.sin(3 * a)), math.sin(a) * .16, .05 * math.sin(a * 2.3)] for a in np.linspace(0, 50, 170)]), [.012] * 170)], '#efe0b8', 'long', s.bo)
        gio(th, (.24, .14, .05), .85); g = R(4)
        for i in range(3):  # cá trong giỏ
            c = khop('ca', th, (.21 + .035 * i, .12 + .03 * (i % 2), .14)); huong(c, (g.normal() * .25, .1, 1)); luoi(*duc(gop(.02, cau([0, 0, .06], [.022, .045, .1], '#5fb8bd'), hop([0, 0, .17], [.008, .05, .03], .01, '#3f97a3')), [-.05, -.08, -.06], [.05, .08, .23], .007), 'mat', c)
        s.gay = khop('gay', th); coc_nhon(s.gay, -.62, .66, .034, GO, dm=0); soi_cong([([[x * .3, 0, .60], [x, 0, .70], [x * .95, 0, 1.0 + .10 * (x == 0)]], .034, .003, 9) for x in (-.13, 0, .13)], '#d8c49a', s.gay); quan_day(s.gay, .50, .68, .048, DAY, 7); soi(tua(np.array([0, 0, .50]), .04, .04, 60, .20, .014, 5, .35), 'phe', 'vai', s.gay)
    def dang(s, k, p=(0, 0, 0), d=(0, 0, 1)): s.luoi_.scale = [max(k, .001)] * 3; s.luoi_.location = p; huong(s.luoi_, d); s.bo.scale = [1.5 if k < .05 else .001] * 3
    def dung(s, b): s.dang(0); A = (.40, -.26, .20 + .008 * b); s.gay.location = A; huong(s.gay, (.05, -.06, 1)); tay_nam(s.J, 't', A); tay_nam(s.J, 'p', (-.40, -.20, .36 + .006 * b), (.9, .3, -.6))
    def danh(s, t):
        k, px, py, pz, dy, dz, ng, th, dtt = noi([(0, (0.02, -.3, .1, .4, .2, 1, -10, 2, -6)), (.3, (.42, -.36, .24, .62, .5, 1, -40, -10, -20)), (.5, (.85, .0, -.42, .66, -.7, 1, 18, 16, -36)), (.72, (1.0, .05, -.78, .10, -.12, 1, 22, 26, -38)), (.9, (1.0, .05, -.78, .02, -.05, 1, 16, 20, -34))], t); s.nguoi_nghieng(th, ng, .59, 18, dtt); s.dang(k, (px, py, pz), (0, dy, dz)); tay_nam(s.J, 'p', (px * .7 - .1, max(py, -.38), min(pz, .6)), (.9, .3, -.4)); A = (.40, -.18, .22); s.gay.location = A; huong(s.gay, (.35, .25, 1)); tay_nam(s.J, 't', A)
class LuaBay(CuoiGio):
    """Đồng cỏ: cưỡi thú gió, lùa hai thú con lao lên trước."""
    ma, o, khung, tam, mu, long = 'lua_bay', 256, 4.24, .92, 'soi', 'cat'
    def __init__(s):
        super().__init__(); s.con = []
        for x, y, k in ((-.86, -.42, .46), (.86, -.18, .50)): g = khop('con', s.goc, (x, y, 0)); s.con.append((g, thu_nho('thu_gio', g, k, 7.), x, y))
        soi([(np.array([[0, 0, .9], [.02, -.25, 1.12], [-.05, -.5, .98], [.06, -.74, .80]]), [.016, .015, .012, .005])], DAY, 'long', s.giao)
    def cam_dung(s, b): return (-.44, .02, .80 + .01 * b), (-.45, .10, 1)  # vung roi trên đầu, thúc bầy
    def dat(s, dt, t):
        super().dat(dt, t)
        for i, (g, C, x, y) in enumerate(s.con):
            lao = noi([(0, (0,)), (.3, (.12,)), (.55, (-.34,)), (.75, (-.28,))], t)[0] if dt == 'danh' else 0; g.location = (x, y + lao, 0)
            C.dat(dt, max(0, min(1, t * 1.2 - .1 * i)) if dt == 'guc' else (t + (.3 * (i + 1) if dt != 'danh' else 0)) % 1)
class VuiCat(QuanBo):
    """Cát: nửa thân dưới vùi trong cồn cát, chồm lên móc địch."""
    ma, o, khung, tam, mu, giu, kho_ = 'vui_cat', 160, 2.65, .50, 'khan', ('gay',), dict(long='cat', da=('#8a5836', '#5e3a26'), giap=1)
    def do(s, th):
        s.gay = khop('gay', th); coc_nhon(s.gay, -.46, .62, .038, GO, dm=0); luoi_hai(s.gay, .60, .92); s.con = khop('con', s.goc)
        def cat(P): r = np.hypot(P[:, 0] / .80, P[:, 1] / .72); n = nhieu(P, 3, 4); h = .30 * np.clip(1 - r ** 1.7, 0, 1) + .05 * np.exp(-((r - .42) / .12) ** 2) + .014 * np.sin(P[:, 1] * 24 + 3 * np.sin(P[:, 0] * 5)) * np.clip(1.1 - r, 0, 1) + .05 * n * np.clip(1 - r, 0, 1); d = np.maximum((P[:, 2] - h) * .7, (r - 1 - .12 * n) * .5); return d, hx('#97784c') * (1 + .35 * nhieu(P, 30, 2)[:, None] - .10 * np.sin(P[:, 1:2] * 24))
        luoi(*duc(cat, [-1, -.95, -.05], [1, .95, .48], .02), 'da_tang', s.con)
        for x, y, a in ((-.58, -.28, -.3), (.56, -.32, .35), (.66, .2, .5), (-.66, .22, -.45), (-.30, -.58, -.1), (.28, -.60, .1)): c = khop('gai', s.goc, (x, y, .0)); soi_cong([([[0, 0, 0], [a * .25, -.03, .20], [a * .25 - x * .25, -.03 - y * .2, .40]], .055, .004, 10)], '#d8c49a', c)
        for q in 'pt': s.J['dui_' + q].scale = [.001] * 3
        luoi(*duc(gop(.03, *[cau([x, y, .60], [.13, .09, .035], '#97784c') for x, y in ((-.2, .02), (.19, .04))]), [-.38, -.12, .5], [.38, .18, .67], .011), 'da_tang', th)
    def dat(s, dt, t):
        super().dat(dt, t); h = s.J['hong']; z = {'dung': .30 + .012 * S(t), 'di': .24 + .03 * math.cos(4 * math.pi * t)}.get(dt); s.con.scale = (1, 1, 1 + (.06 * S(2 * t) if dt == 'di' else 0))
        if dt == 'guc': k = t * t * (3 - 2 * t); h.location = (0, .05, .30 - .10 * k); xoay(h); xoay(s.J['than'], 62 * k, 8 * k); xoay(s.J['dau'], 16 * k)
        elif z: h.location.z = z
        else: h.location.z = noi([(0, (.30,)), (.3, (.16,)), (.55, (.44,)), (.75, (.40,))], t)[0]
    def cam(s, A, d, kc=.27): A, d = Vector(A), Vector(d).normalized(); s.gay.location = A; huong(s.gay, d); tay_nam(s.J, 'p', A); tay_nam(s.J, 't', A + d * kc)
    def dung(s, b): s.cam((-.22, -.22, .16), (.45, -.35, 1))
    def danh(s, t): a, ng, th = noi([(0, (70, -8, 6)), (.32, (120, -26, 16)), (.55, (0, 22, 26)), (.75, (6, 18, 22))], t); xoay(s.J['than'], th, 0, ng); xoay(s.J['dau'], -th * .7, 0, -ng * .8); r = math.radians(a); s.cam((-.14, -.22, .22 + .1 * math.sin(r)), (.1, -math.cos(r), math.sin(r)))
def luoi_la(c, dai, mau): soi([(np.array([[0, 0, 0], [0, .02, dai * .5], [0, .10, dai]]), [.020, .022, .003])], mau, 'long', c)
class ThoiOng(QuanBo):
    """Đầm bùn: thổi kim qua ống sậy dài."""
    ma, o, khung, tam = 'thoi_ong', 160, 2.65, .74
    mu, kho_, giu = 'bong', dict(long='bun', da=('#77805f', '#4e573f'), giap=0, mat='#c8ff4a'), ('ong_',)
    def do(s, th):
        s.ong_ = khop('ong', th); d = lambda P: (np.clip(1 - np.min(np.abs(P[:, 2:3] - np.array([[0, .28, .56, .84]])), 1) / .014, 0, 1), '#3c3f22'); luoi(*duc(to(gon(gop(.004, ong([0, 0, -.03], [0, 0, 1.08], .056, .046, '#7a7a3c'), *[cau([0, 0, z], [.066, .066, .026], '#7a7a3c') for z in (0, .28, .56, .84)]), .002, 20, 2, .15), d), [-.09, -.09, -.07], [.09, .09, 1.13], .009), 'go', s.ong_); soi([(np.array([[math.cos(a) * .058, math.sin(a) * .058, .36 + a * .0065] for a in np.linspace(0, 25, 70)]), [.009] * 70)], 'phe', 'vai', s.ong_)
        s.kim = khop('kim', th); coc_nhon(s.kim, 0, .13, .008, XUONG, XUONG, .05); luoi(*duc(ong([0, 0, -.05], [0, 0, .02], .035, .008, '#e0486a'), [-.05, -.05, -.1], [.05, .05, .04], .007), 'vai', s.kim)
        o = khop('ong_kim', th, (.24, -.06, .02)); luoi(*duc(gon(ong([0, 0, -.12], [0, 0, .06], .07, .08, DATHU), .004, 18, 4, .15), [-.12, -.12, -.24], [.12, .12, .17], .011), 'dathu', o); [luoi(*duc(cau([x, y, .17], .026, m), [x - .04, y - .04, .1], [x + .04, y + .04, .23], .008), 'vai', o) for x, y, m in ((-.035, 0, '#e0486a'), (.035, .02, '#e0486a'), (0, -.035, '#e3c25c'))]
        for q in 'pt': luoi(*duc(gon(gop(.03, ong([0, .01, -.10], [0, 0, -.27], .078, .09, '#6b584c'), cau([0, -.05, -.30], [.095, .15, .055], '#6b584c')), .014, 16, 5, .25), [-.16, -.26, -.38], [.16, .16, .0], .012), 'mat', s.J['goi_' + q])
        g = R(3); dau = s.J['dau']
        for i in range(34):  # áo tơi lau sậy
            a = g.uniform(-.5, 3.64); c = khop('lau', th, (math.cos(a) * .30, .04 + math.sin(a) * .20, .56 + g.uniform(-.05, .08))); huong(c, (math.cos(a) * g.uniform(.6, 1.3), .15 + math.sin(a) * g.uniform(.5, 1.1), g.uniform(-.2, 1.0))); luoi_la(c, g.uniform(.30, .52), ('#5d6334', '#7d7a40', '#454a2a', '#8a7440')[i % 4])
        for x, d_ in ((-.13, (-.5, .3, 1)), (-.05, (-.15, .4, 1)), (.05, (.2, .3, 1)), (.13, (.6, .3, 1))): c = khop('lau', dau, (x, .04, .20)); huong(c, d_); coc_nhon(c, 0, .30, .012, '#5d6334', dm=0); luoi(*duc(cau([0, 0, .36], [.040, .040, .10], '#4b2f22'), [-.06, -.06, .22], [.06, .06, .5], .010), 'dathu', c)
        [soi(__import__('nguoi_dam').tua(np.array([0, .04, .17 - .07 * i]), .13 + .05 * i, .14 + .05 * i, 60, .24, .018, 40 + i, .7, .2, .5), ('#7d7a40', '#5d6334', '#8a7440')[i], 'long', dau) for i in range(3)]
        so = cau([0, -.10, .09], [.150, .110, .075], '#d8c49a')
        for k in (-1, 1): so = khoet(.006, so, cau([k * .058, -.19, .045], [.045, .07, .030], '#1a1010'), '#1a1010')
        luoi(*duc(to(so, lambda P: ((np.abs(P[:, 0]) < .030) * 1., 'phe')), [-.17, -.23, .0], [.17, .03, .18], .009), 'xuong', dau); soi_cong([([[k * .10, -.16, .10], [k * .22, -.22, .10], [k * .26, -.30, .18]], .036, .004, 10) for k in (-1, 1)], '#d8c49a', dau)
    def cam(s, A, d, kim=0): A, d = Vector(A), Vector(d).normalized(); s.ong_.location = A; huong(s.ong_, d); tay_nam(s.J, 'p', A + d * .10); tay_nam(s.J, 't', A + d * .34); s.kim.location = A + d * (1.12 + .5 * kim); huong(s.kim, d); s.kim.scale = [1 if kim > 0 else .001] * 3
    def dung(s, b): s.cam((-.27, -.13, .0), (.33, -.42, 1))
    def di(s, b): s.cam((-.24, -.14, .06 + .01 * b), (.45, -.7, .75))
    def danh(s, t):
        k, th, ha, kim = noi([(0, (0, 4, .58, 0)), (.3, (1, -6, .55, 0)), (.5, (1, -8, .55, 0)), (.56, (1, 10, .54, .05)), (.72, (1, 10, .54, .9)), (.8, (1, 6, .55, 0))], t); s.nguoi_nghieng(th, 0, ha, 26, -34); A = Vector((-.24, -.14, .06)).lerp(GoiTrieu.mieng(s), k); s.cam(A, Vector((.45, -.7, .75)).lerp(Vector((0, -1, .02)), k), kim); xoay(s.J['dau'], -th * .5)
class VoOc(QuanBo):
    """San hô: mặc giáp ghép vỏ ốc, khiên vỏ, chùy san hô."""
    ma, o, khung, tam = 'vo_oc', 144, 2.385, .72
    mu, kho_, giu = 'oc', dict(long='bien', da=('#97795f', '#665244'), giap=0), ('chuy',)
    def do(s, th):
        for i, (z, r) in enumerate(((.50, .375), (.35, .385), (.20, .355), (.05, .325))):  # vòng giáp chồng nhau
            def f(P, z=z, r=r, i=i): R_ = np.hypot(P[:, 0], P[:, 1] / .86); a = np.arctan2(P[:, 1], P[:, 0]); g = np.abs(np.sin(a * 9 + i)); q = r + .05 * np.clip((z - P[:, 2]) / .14, -1, 1) + .014 * g; d = np.maximum(np.abs(R_ - q) - .022, np.abs(P[:, 2] - z) - .085 + .02 * (1 - g)); return d * .8, hx(('#a5814f', '#6d5238')[i % 2]) * (1 - .35 * np.clip(1 - g * 2.6, 0, 1)[:, None])
            luoi(*duc(f, [-.50, -.45, z - .12], [.50, .45, z + .12], .012), 'vo', th)
        for q, g in HAI_TAY:
            o = khop('vai', s.J['vai_' + q], (g * .06, 0, .07)); oc_khoi(o, .25, '#a88452', '#4a372c'); o.rotation_euler = (0, 0, math.radians(90 if g > 0 else -90))
            for a in (-35, 0, 35): c = khop('g', o, (.02, .11 * math.sin(math.radians(a)), .11 * math.cos(math.radians(a)))); xoay(c, -a); luoi(*duc(ong([0, 0, -.02], [0, 0, .11], .026, .004, '#fbf0dd'), [-.04, -.04, -.05], [.04, .04, .13], .007), 'xuong', c)
        s.khien = khop('khien', th); oc_khoi(s.khien, .46, '#ab8856', '#41504c', day=.017); k = khop('dia', s.khien, (.20, 0, 0)); luoi(*duc(gop(.03, cau([0, 0, 0], [.05, .17, .17], 'phe'), cau([.04, 0, 0], [.05, .06, .06], '#d8c49a')), [-.07, -.2, -.2], [.11, .2, .2], .011), 'vai', k); soi_cong([([[.06, math.cos(a) * .40, math.sin(a) * .40], [.10, math.cos(a) * .55, math.sin(a) * .55], [.18, math.cos(a) * .66, math.sin(a) * .66]], .052, .004, 8) for a in np.linspace(0, 5.6, 8)], '#d8c49a', s.khien)
        s.chuy = khop('chuy', th); coc_nhon(s.chuy, -.24, .50, .040, GO, dm=0); C = '#7a3038'; g = R(8); d = [cau([0, 0, .56], [.13, .13, .15], C)]; mui = []
        for i in range(15): a = g.normal(size=3); a = a / np.linalg.norm(a); a[2] = a[2] * .7 + .2; b = np.array([0, 0, .56]) + a * .19; d += [ong([0, 0, .56], b, .060, .042, C)]; mui.append(([b - a * .02, b + a * .07, b + a * .15 + [0, 0, .03]], .044, .004, 7))
        luoi(*duc(gon(gop([.03] * (len(d) - 1), *d), .008, 18, 2, .25), [-.30, -.30, .32], [.30, .30, .88], .014), 'da_tang', s.chuy); soi_cong(mui, '#e0c3ae', s.chuy); quan_day(s.chuy, .26, .40, .050, 'phe', 5)
    def cam(s, A, d, B=(.26, -.27, .22), xz=68): A = Vector(A); s.chuy.location = A; huong(s.chuy, d); tay_nam(s.J, 'p', A, (.9, .4, -.4)); s.khien.location = Vector(B) + V(.04, -.17, .02); xoay(s.khien, 0, 0, -xz); tay_nam(s.J, 't', B, (.8, .4, -.4))
    def dung(s, b): s.cam((-.35, -.18, .10 + .006 * b), (-.12, -.55, 1))
    def di(s, b): s.cam((-.33, -.14 - .07 * b, .12), (-.1, -.7, .9), (.25, -.27, .24 + .01 * b))
    def danh(s, t): a, ng, th, ha, dp, dtt = noi([(0, (70, -6, 2, .6, 2, -6)), (.34, (155, -26, -10, .62, 12, -14)), (.55, (-10, 24, 24, .55, 22, -38)), (.74, (-4, 20, 20, .555, 22, -38))], t); s.nguoi_nghieng(th, ng, ha, dp, dtt); r = math.radians(a); s.cam((-.24, -.10 - .26 * math.cos(r), .28 + .28 * math.sin(r)), (.08, -math.cos(r), math.sin(r)), (.30, -.2, .22), 60)
class GoiTrieu(QuanBo):
    """Rốn Nước: thổi tù và ốc, sóng xanh lan ra giữ tinh thần quân."""
    ma, o, khung, tam = 'goi_trieu', 176, 2.915, .80
    mu, kho_ = 'bien', dict(long='bien', da=('#6f8a88', '#48605f'), giap=0)
    def do(s, th):
        s.tu = khop('tu', th); s.tu.scale = (1.5, 1.5, 1.35); t = np.linspace(0, 1, 16); p = np.c_[0 * t, .02 * np.sin(t * 5), .52 * t]; r = .020 + .105 * t ** 1.6
        def f(P): d, c = gop([.02] * 14, *[ong(p[i], p[i + 1], r[i], r[i + 1], '#9fa79a') for i in range(15)])(P); w = np.abs(np.sin(P[:, 2] * 34 + np.arctan2(P[:, 1], P[:, 0]))); k = np.clip(1 - w * 2.2, 0, 1)[:, None]; return d - .012 * w * np.clip(P[:, 2] * 3, 0, 1), c * (1 - .5 * k) + hx('#2f4d55') * .5 * k
        luoi(*duc(khoet(.015, f, ong([0, .0, .40], [0, .0, .75], .03, .13, '#1d7f80'), '#1d7f80'), [-.2, -.2, -.04], [.2, .2, .66], .010), 'vo', s.tu)
        for i, (z, a) in enumerate(((.33, 0), (.42, 40), (.42, -40), (.5, 0))): c = khop('g', s.tu, (.10 * math.sin(math.radians(a)), .10 * math.cos(math.radians(a)), z)); huong(c, (math.sin(math.radians(a)), math.cos(math.radians(a)), .3)); luoi(*duc(ong([0, 0, -.02], [0, 0, .10], .024, .004, '#fbf0dd'), [-.04, -.04, -.05], [.04, .04, .12], .007), 'xuong', c)
        s.song = [khop('song', th) for _ in range(3)]
        for o in s.song: soi([(np.array([[math.cos(a) * .2, math.sin(a) * .2, 0] for a in np.linspace(0, 6.41, 34)]), [.017] * 34)], '#4fe0d4', 'lua', o)
        def ao(P):  # áo choàng dài màu phe, viền sóng
            x, y, z = P.T; a = np.arctan2(x, y); R_ = np.hypot(x, y / .75); q = .345 + .15 * np.clip(.42 - z, 0, 1) + .013 * np.sin(a * 12) * np.clip(.4 - z, 0, 1); d = np.maximum.reduce([np.abs(R_ - q) - .017, z - .58, -(z + .46 + .06 * np.sin(a * 12)), (np.abs(a) - 2.25) * R_ * .8]); k = (np.abs(z + .32 - .025 * np.sin(a * 12)) < .022)[:, None] * 1.; return d * .8, mau_phe() * (1 - k) + hx('#4ff0e2') * k
        luoi(*duc(ao, [-.60, -.46, -.54], [.60, .46, .62], .014), 'vai', th)
    def cam(s, A, d, song=-1):
        A, d = Vector(A), Vector(d).normalized(); s.tu.location = A; huong(s.tu, d, 180); tay_nam(s.J, 'p', A + d * .12 + V(-.03, 0, -.03)); tay_nam(s.J, 't', A + d * .33 + V(.05, 0, -.06))
        for i, o in enumerate(s.song): k = song * 1.5 - i * .25; hien = song >= 0 and 0 < k < 1; o.location = A + d * (.56 + .62 * max(k, 0)); huong(o, d); o.scale = [(.4 + 1.5 * k) if hien else .001] * 3
    def dung(s, b): xoay(s.J['than'], -6); s.cam(s.mieng(), (.10, -1, .55 + .02 * b)); xoay(s.J['dau'], -12)  # ngẩng mặt thổi
    def mieng(s): c = s.J['co'].location + s.J['dau'].location; k = s.J['tay']; return (c + V(0, -.20 * s.J['voc']['dau'], -.09) - k.location) / k.scale.x
    def danh(s, t): k, th, w = noi([(0, (0, 4, -.01)), (.25, (1, -10, 0)), (.32, (1, -14, .02)), (.9, (1, -10, 1.1))], t) if t < .9 else (.6, 0, 1.1); s.nguoi_nghieng(th, 0, .6, 8, -14); s.cam(Vector((-.16, -.25, .08)).lerp(s.mieng(), k), Vector((.62, -.35, .55)).lerp(Vector((.0, -1, .38)), k), w); xoay(s.J['dau'], -th * .4 - 6 * k)
VUNG = {c.ma: c for c in (LeoTan, LanDa, ThaLuoi, LuaBay, VuiCat, ThoiOng, VoOc, GoiTrieu)}
