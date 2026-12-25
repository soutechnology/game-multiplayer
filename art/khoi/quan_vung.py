"""Tám quân riêng từng vùng, dựng khối."""
from binh_chung import *
from binh_chung import QuanBo, CungBup, LoiBun, CuoiGio, tay_nam, huong, coc_nhon, la, gio, thu_gio, thu_guc, noi, xoay, S, V, HAI_TAY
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
    """Rừng: thợ săn trên cây, khoác áo lá dày, bắn cung."""
    ma = 'leo_tan'
    mu = 'trum'
    def do(s, th):
        super().do(th); g = R(6)
        for h, z, r, n in ((0, .50, .24, 12), (1, .36, .27, 13), (2, .22, .28, 13), (3, .08, .29, 12)):
            for i in range(n):
                a = i / n * 6.28 + h * .26
                if math.sin(a) < -.82 and h < 3: continue
                la(th, (math.cos(a) * r, math.sin(a) * r * .82, z), (math.cos(a) * .55, math.sin(a) * .5, -1), g.uniform(.19, .25), ('#4f8f50', '#6fae52', '#8dbb5a', '#5b9a58')[int(g.randint(4))], .6, .014)
        for i in range(7): a = i / 7 * 6.28; la(s.J['dau'], (math.cos(a) * .12, .03 + math.sin(a) * .12, .27), (math.cos(a), math.sin(a), .55), .24, ('#5b9a58', '#8dbb5a')[i % 2], .6)
        c = khop('canh', s.J['dau'], (.06, .06, .34)); huong(c, (.35, .3, 1)); coc_nhon(c, 0, .24, .018, '#7d5444', dm=0); la(c, (0, 0, .2), (.4, 0, 1), .2, '#8dbb5a', .6); la(c, (0, 0, .13), (-.8, 0, .8), .17, '#6fae52', .6)
class LanDa(QuanBo):
    """Đồi núi: đẩy tảng đá tròn, dồn sức hất đá vào địch."""
    ma, o, khung, tam = 'lan_da', 176, 2.915, .66
    mu = 'cuu'
    def do(s, th):
        s.da = khop('da', s.goc); r = .46
        def f(P): n = np.linalg.norm(P, axis=1); d = n - r - .05 * nhieu(P, 4, 2) - .02 * nhieu(P, 11, 3); k = np.clip(np.sin(P[:, 0] * 9 + nhieu(P, 3, 5) * 14) * 4 - 3.2, 0, 1)[:, None]; v = (np.abs(P[:, 0]) < .055)[:, None] * 1.; c = hx('#a39bb0') * (1 + .3 * nhieu(P, 9, 1)[:, None]); return d + .012 * k[:, 0], (c * (1 - .4 * k)) * (1 - v) + mau_phe() * v
        luoi(*duc(f, [-.6] * 3, [.6] * 3, .02), 'da_tang', s.da); s.J['hong'].location.y = .32
        gio(th, (.0, .24, .24), 1., '#a8743f'); [tang(th, (x, .24 + y, .36), .065, i + 3) for i, (x, y) in enumerate(((-.06, 0), (.07, .02), (0, .07), (.01, -.06)))]
    def dat(s, dt, t):
        super().dat(dt, t); s.J['hong'].location.y += .34; goc, y = 0, -.42
        if dt == 'di': goc = 360 * t * .5 + 0; y = -.42
        elif dt == 'danh': y, goc = noi([(0, (-.42, 0)), (.3, (-.32, -20)), (.55, (-.80, 70)), (.75, (-.76, 62))], t)
        elif dt == 'guc': y = -.42 - .12 * t; goc = 25 * t
        s.da.location = (0, y, .45); xoay(s.da, goc)
    def ty(s, y, z): tay_nam(s.J, 'p', (-.17, y, z), (.9, .3, -.3)); tay_nam(s.J, 't', (.17, y, z), (.9, .3, -.3))
    def dung(s, b): xoay(s.J['than'], 10); s.ty(-.37, .22)
    def di(s, b): xoay(s.J['than'], 24, 0, -3 * b); xoay(s.J['dau'], -20); s.ty(-.36, .30)
    def danh(s, t): th, y, ha, dp, dtt = noi([(0, (12, -.36, .6, 10, -10)), (.3, (-4, -.27, .58, 20, -20)), (.55, (30, -.42, .56, 30, -44)), (.75, (27, -.41, .565, 28, -42))], t); s.nguoi_nghieng(th, 0, ha, dp, dtt, .1 if th > 20 else 0); s.ty(y, .27)
class ThaLuoi(QuanBo):
    """Ven nước: quăng lưới có chì đá."""
    ma, o, khung, tam = 'tha_luoi', 176, 2.915, .74
    mu = 'nga'
    def do(s, th):
        s.luoi_ = khop('luoi', th); ds = []; n = 14; v = lambda i, r: [math.cos(i / n * 6.283) * r, math.sin(i / n * 6.283) * r, -.55 * r * r]
        for i in range(n): ds.append((np.array([v(i, r) for r in np.linspace(0, .62, 8)]), [.0085] * 8))
        for r in (.16, .30, .44, .62): ds.append((np.array([v(i + (.5 if r != .62 else 0), r) for i in range(n + 1)]), [.0085 if r < .6 else .015] * (n + 1)))
        soi(ds, '#efe0b8', 'long', s.luoi_)
        for i in range(0, n, 2): tang(s.luoi_, v(i, .64), .042, i)
        s.bo = khop('bo', th, (-.24, .02, .47)); soi([(np.array([[math.cos(a) * .10 * (1 + .1 * math.sin(3 * a)), math.sin(a) * .16, .05 * math.sin(a * 2.3)] for a in np.linspace(0, 50, 170)]), [.012] * 170)], '#efe0b8', 'long', s.bo)
        gio(th, (.24, .14, .05), .85); g = R(4)
        for i in range(3):  # cá trong giỏ
            c = khop('ca', th, (.21 + .035 * i, .12 + .03 * (i % 2), .14)); huong(c, (g.normal() * .25, .1, 1)); luoi(*duc(gop(.02, cau([0, 0, .06], [.022, .045, .1], '#5fb8bd'), hop([0, 0, .17], [.008, .05, .03], .01, '#3f97a3')), [-.05, -.08, -.06], [.05, .08, .23], .007), 'mat', c)
        for x in (-.09, .09): luoi(*duc(cau([x, -.02, .30], [.05, .05, .05], '#3f97a3'), [x - .07, -.1, .22], [x + .07, .06, .38], .009), 'vo', s.J['dau'])
    def dang(s, k, p=(0, 0, 0), d=(0, 0, 1)): s.luoi_.scale = [max(k, .001)] * 3; s.luoi_.location = p; huong(s.luoi_, d); s.bo.scale = [1 if k < .05 else .001] * 3
    def dung(s, b): s.dang(0); tay_nam(s.J, 'p', (-.30, -.17, .32 + .006 * b), (.9, .3, -.6)); tay_nam(s.J, 't', (.33, -.12, .06))
    def danh(s, t):
        k, px, py, pz, dy, dz, ng, th, dtt = noi([(0, (0.02, -.3, .1, .4, .2, 1, -10, 2, -6)), (.3, (.42, -.36, .24, .62, .5, 1, -40, -10, -20)), (.5, (.85, .0, -.42, .66, -.7, 1, 18, 16, -36)), (.72, (1.0, .05, -.78, .10, -.12, 1, 22, 26, -38)), (.9, (1.0, .05, -.78, .02, -.05, 1, 16, 20, -34))], t); s.nguoi_nghieng(th, ng, .59, 18, dtt); s.dang(k, (px, py, pz), (0, dy, dz)); tay_nam(s.J, 'p', (px * .7 - .1, max(py, -.38), min(pz, .6)), (.9, .3, -.4)); tay_nam(s.J, 't', (.24, -.30, .36))
class LuaBay(CuoiGio):
    """Đồng cỏ: cưỡi thú gió, lùa thú con lao lên trước."""
    ma, o, khung, tam = 'lua_bay', 208, 3.445, .92
    mu = 'gac'
    def __init__(s):
        super().__init__(); s.con = []
        for x, y, k in ((-.72, -.35, .5), (.74, -.12, .54)): g = khop('con', s.goc, (x, y, 0)); g.scale = [k] * 3; s.con.append((g, thu_gio(g, .024, False), x, y))
        soi([(np.array([[0, 0, .9], [.02, -.25, 1.12], [-.05, -.5, .98], [.06, -.74, .80]]), [.013, .012, .010, .005])], DAY, 'long', s.giao)
    def dat(s, dt, t):
        super().dat(dt, t)
        for i, (g, C, x, y) in enumerate(s.con):
            p = t + .3 * (i + 1); b = S(p); c = math.cos(4 * math.pi * p); lao = 0
            if dt == 'guc': thu_guc(C, max(0, min(1, t * 1.2 - .1 * i))); continue
            chay = dt != 'dung'; lao = (noi([(0, (0,)), (.3, (.12,)), (.55, (-.42,)), (.75, (-.36,))], t)[0]) if dt == 'danh' else 0; g.location = (x, y + lao, 0)
            C['than'].location = (0, 0, .985 + (.05 * c if chay else .01 * b)); xoay(C['than'], 5 + 3 * c if chay else 0); xoay(C['dau'], -5 * c if chay else 5 * b, 0, 6 * b); xoay(C['duoi'], 0, 0, 10 * b)
            for q, k in HAI_TAY: u = p + (.5 if k > 0 else 0); xoay(C['dui_' + q], -40 * S(u) if chay else 0); xoay(C['goi_' + q], 12 + 48 * max(0, S(u + .25)) if chay else 0); xoay(C['tai_' + q], -14 if chay else 0, k * 6)
class VuiCat(QuanBo):
    """Cát: nửa thân dưới vùi trong cồn cát, chồm lên móc địch."""
    ma, o, khung, tam = 'vui_cat', 160, 2.65, .50
    mu = 'trum'
    def do(s, th):
        s.gay = khop('gay', th); coc_nhon(s.gay, -.42, .58, .026, GO, dm=0); from binh_chung import moc_xuong; moc_xuong(s.gay, .58, 1.05); s.con = khop('con', s.goc)
        def cat(P): r = np.hypot(P[:, 0] / .80, P[:, 1] / .72); n = nhieu(P, 3, 4); h = .30 * np.clip(1 - r ** 1.7, 0, 1) + .05 * np.exp(-((r - .42) / .12) ** 2) + .014 * np.sin(P[:, 1] * 24 + 3 * np.sin(P[:, 0] * 5)) * np.clip(1.1 - r, 0, 1) + .05 * n * np.clip(1 - r, 0, 1); d = np.maximum((P[:, 2] - h) * .7, (r - 1 - .12 * n) * .5); return d, hx('#e3bf85') * (1 + .35 * nhieu(P, 30, 2)[:, None] - .10 * np.sin(P[:, 1:2] * 24))
        luoi(*duc(cat, [-1, -.95, -.05], [1, .95, .48], .02), 'da_tang', s.con)
        for x, y, a in ((-.58, -.28, -.3), (.56, -.32, .35), (.62, .2, .5), (-.62, .22, -.45)): c = khop('gai', s.goc, (x, y, .02)); huong(c, (a, -.35, 1)); coc_nhon(c, -.02, .14, .024, GO, XUONG, .16)
        for q in 'pt': s.J['dui_' + q].scale = [.001] * 3
        la(s.J['dau'], (0, .05, .27), (.2, .6, .6), .3, '#d8b06a', .7); luoi(*duc(gop(.03, *[cau([x, y, .47], [.10, .07, .03], '#e3bf85') for x, y in ((-.2, .02), (.19, .04))]), [-.34, -.1, .4], [.34, .14, .53], .011), 'da_tang', th)
    def dat(s, dt, t):
        super().dat(dt, t); h = s.J['hong']; z = {'dung': .30 + .012 * S(t), 'di': .24 + .03 * math.cos(4 * math.pi * t)}.get(dt); s.con.scale = (1, 1, 1 + (.06 * S(2 * t) if dt == 'di' else 0))
        if dt == 'guc': k = t * t * (3 - 2 * t); h.location = (0, .05, .30 - .10 * k); xoay(h); xoay(s.J['than'], 62 * k, 8 * k); xoay(s.J['dau'], 16 * k)
        elif z: h.location.z = z
        else: h.location.z = noi([(0, (.30,)), (.3, (.16,)), (.55, (.44,)), (.75, (.40,))], t)[0]
    def cam(s, A, d, kc=.27): A, d = Vector(A), Vector(d).normalized(); s.gay.location = A; huong(s.gay, d); tay_nam(s.J, 'p', A); tay_nam(s.J, 't', A + d * kc)
    def dung(s, b): s.cam((-.22, -.22, .16), (.45, -.35, 1))
    def danh(s, t): a, ng, th = noi([(0, (70, -8, 6)), (.32, (120, -26, 16)), (.55, (0, 22, 26)), (.75, (6, 18, 22))], t); xoay(s.J['than'], th, 0, ng); xoay(s.J['dau'], -th * .7, 0, -ng * .8); r = math.radians(a); s.cam((-.14, -.22, .22 + .1 * math.sin(r)), (.1, -math.cos(r), math.sin(r)))
class ThoiOng(QuanBo):
    """Đầm bùn: thổi kim qua ống sậy dài."""
    ma, o, khung, tam = 'thoi_ong', 160, 2.65, .74
    mu = 'mao'
    def do(s, th):
        s.ong_ = khop('ong', th); d = lambda P: (np.clip(1 - np.min(np.abs(P[:, 2:3] - np.array([[0, .28, .56, .84]])), 1) / .014, 0, 1), '#6f7f33'); luoi(*duc(to(gon(gop(.004, ong([0, 0, -.03], [0, 0, 1.08], .036, .030, '#a9b84a'), *[cau([0, 0, z], [.043, .043, .018], '#a9b84a') for z in (0, .28, .56, .84)]), .002, 20, 2, .15), d), [-.06, -.06, -.07], [.06, .06, 1.13], .009), 'go', s.ong_); soi([(np.array([[math.cos(a) * .038, math.sin(a) * .038, .36 + a * .005] for a in np.linspace(0, 25, 70)]), [.009] * 70)], 'phe', 'vai', s.ong_)
        s.kim = khop('kim', th); coc_nhon(s.kim, 0, .13, .008, XUONG, XUONG, .05); luoi(*duc(ong([0, 0, -.05], [0, 0, .02], .035, .008, '#e0486a'), [-.05, -.05, -.1], [.05, .05, .04], .007), 'vai', s.kim)
        o = khop('ong_kim', th, (.24, -.06, .02)); luoi(*duc(gon(ong([0, 0, -.12], [0, 0, .06], .07, .08, DATHU), .004, 18, 4, .15), [-.12, -.12, -.24], [.12, .12, .17], .011), 'dathu', o); [luoi(*duc(cau([x, y, .17], .026, m), [x - .04, y - .04, .1], [x + .04, y + .04, .23], .008), 'vai', o) for x, y, m in ((-.035, 0, '#e0486a'), (.035, .02, '#e0486a'), (0, -.035, '#e3c25c'))]
        for q in 'pt': luoi(*duc(gon(gop(.03, ong([0, .01, -.10], [0, 0, -.27], .078, .09, '#6b584c'), cau([0, -.05, -.30], [.095, .15, .055], '#6b584c')), .014, 16, 5, .25), [-.16, -.26, -.38], [.16, .16, .0], .012), 'mat', s.J['goi_' + q])
        for x, z, d_ in ((-.1, .24, (-.4, .1, 1)), (.02, .27, (.1, .2, 1)), (.12, .24, (.5, .1, 1))): c = khop('lau', s.J['dau'], (x, .02, z)); huong(c, d_); coc_nhon(c, 0, .2, .008, '#7f9a55', dm=0); luoi(*duc(cau([0, 0, .25], [.028, .028, .075], '#7d5444'), [-.045, -.045, .15], [.045, .045, .35], .008), 'dathu', c)
        la(th, (-.12, .17, .42), (-.3, .5, -1), .26, '#7f9a55', .4); la(th, (.1, .18, .42), (.25, .5, -1), .3, '#93a95c', .4)
    def cam(s, A, d, kim=0): A, d = Vector(A), Vector(d).normalized(); s.ong_.location = A; huong(s.ong_, d); tay_nam(s.J, 'p', A + d * .10); tay_nam(s.J, 't', A + d * .34); s.kim.location = A + d * (1.12 + .5 * kim); huong(s.kim, d); s.kim.scale = [1 if kim > 0 else .001] * 3
    def dung(s, b): s.cam((-.27, -.13, .0), (.33, -.42, 1))
    def di(s, b): s.cam((-.24, -.14, .06 + .01 * b), (.45, -.7, .75))
    def danh(s, t):
        k, th, ha, kim = noi([(0, (0, 4, .58, 0)), (.3, (1, -6, .55, 0)), (.5, (1, -8, .55, 0)), (.56, (1, 10, .54, .05)), (.72, (1, 10, .54, .9)), (.8, (1, 6, .55, 0))], t); s.nguoi_nghieng(th, 0, ha, 26, -34); A = Vector((-.24, -.14, .06)).lerp(Vector((0, -.27, .665)), k); s.cam(A, Vector((.45, -.7, .75)).lerp(Vector((0, -1, .02)), k), kim); xoay(s.J['dau'], -th * .5)
class VoOc(QuanBo):
    """San hô: mặc giáp ghép vỏ ốc, khiên vỏ, chùy san hô."""
    ma, o, khung, tam = 'vo_oc', 144, 2.385, .72
    mu = 'bo'
    def do(s, th):
        for i, (z, r) in enumerate(((.44, .285), (.30, .300), (.16, .295), (.02, .300))):  # vòng giáp chồng nhau
            def f(P, z=z, r=r, i=i): R_ = np.hypot(P[:, 0], P[:, 1] / .86); a = np.arctan2(P[:, 1], P[:, 0]); g = np.abs(np.sin(a * 9 + i)); q = r + .05 * np.clip((z - P[:, 2]) / .14, -1, 1) + .014 * g; d = np.maximum(np.abs(R_ - q) - .022, np.abs(P[:, 2] - z) - .085 + .02 * (1 - g)); return d * .8, hx(('#f0d2bd', '#e6a893')[i % 2]) * (1 - .35 * np.clip(1 - g * 2.6, 0, 1)[:, None])
            luoi(*duc(f, [-.42, -.38, z - .12], [.42, .38, z + .12], .012), 'vo', th)
        for q, g in HAI_TAY:
            o = khop('vai', s.J['vai_' + q], (g * .03, 0, .05)); oc_khoi(o, .15, '#f0d2bd', '#c77a70'); o.rotation_euler = (0, 0, math.radians(90 if g > 0 else -90))
            for a in (-35, 0, 35): c = khop('g', o, (.02, .11 * math.sin(math.radians(a)), .11 * math.cos(math.radians(a)))); xoay(c, -a); luoi(*duc(ong([0, 0, -.02], [0, 0, .11], .026, .004, '#fbf0dd'), [-.04, -.04, -.05], [.04, .04, .13], .007), 'xuong', c)
        s.khien = khop('khien', th); oc_khoi(s.khien, .29, '#f3dccb', '#c98273', day=.013); k = khop('dia', s.khien, (.175, 0, 0)); luoi(*duc(cau([0, 0, 0], [.035, .105, .105], 'phe'), [-.05, -.13, -.13], [.05, .13, .13], .009), 'vai', k)
        s.chuy = khop('chuy', th); coc_nhon(s.chuy, -.2, .42, .028, GO, dm=0); C = '#e2786c'; g = R(8); d = [cau([0, 0, .5], [.09, .09, .1], C)]
        for i in range(11): a = g.normal(size=3); a = a / np.linalg.norm(a); a[2] = a[2] * .7 + .25; b = np.array([0, 0, .5]) + a * .19; d += [ong([0, 0, .5], b, .042, .026, C), cau(b, .034, '#f6b3a2')]
        luoi(*duc(gon(gop([.03] * (len(d) - 1), *d), .006, 20, 2, .1), [-.26, -.26, .32], [.26, .26, .78], .012), 'da', s.chuy)
    def cam(s, A, d, B=(.26, -.27, .22), xz=68): A = Vector(A); s.chuy.location = A; huong(s.chuy, d); tay_nam(s.J, 'p', A, (.9, .4, -.4)); s.khien.location = Vector(B) + V(.02, -.10, .02); xoay(s.khien, 0, 0, -xz); tay_nam(s.J, 't', B, (.8, .4, -.4))
    def dung(s, b): s.cam((-.35, -.18, .10 + .006 * b), (-.12, -.55, 1))
    def di(s, b): s.cam((-.33, -.14 - .07 * b, .12), (-.1, -.7, .9), (.25, -.27, .24 + .01 * b))
    def danh(s, t): a, ng, th, ha, dp, dtt = noi([(0, (70, -6, 2, .6, 2, -6)), (.34, (155, -26, -10, .62, 12, -14)), (.55, (-10, 24, 24, .55, 22, -38)), (.74, (-4, 20, 20, .555, 22, -38))], t); s.nguoi_nghieng(th, ng, ha, dp, dtt); r = math.radians(a); s.cam((-.24, -.10 - .26 * math.cos(r), .28 + .28 * math.sin(r)), (.08, -math.cos(r), math.sin(r)), (.30, -.2, .22), 60)
class GoiTrieu(QuanBo):
    """Rốn Nước: thổi tù và ốc, sóng xanh lan ra giữ tinh thần quân."""
    ma, o, khung, tam = 'goi_trieu', 176, 2.915, .80
    mu = 'gac'
    def do(s, th):
        s.tu = khop('tu', th); t = np.linspace(0, 1, 16); p = np.c_[0 * t, .02 * np.sin(t * 5), .52 * t]; r = .020 + .105 * t ** 1.6
        def f(P): d, c = gop([.02] * 14, *[ong(p[i], p[i + 1], r[i], r[i + 1], '#f0dcc6') for i in range(15)])(P); w = np.abs(np.sin(P[:, 2] * 34 + np.arctan2(P[:, 1], P[:, 0]))); k = np.clip(1 - w * 2.2, 0, 1)[:, None]; return d - .012 * w * np.clip(P[:, 2] * 3, 0, 1), c * (1 - .5 * k) + hx('#c77a70') * .5 * k
        luoi(*duc(khoet(.015, f, ong([0, .0, .40], [0, .0, .75], .03, .13, '#d97f8c'), '#d97f8c'), [-.2, -.2, -.04], [.2, .2, .66], .010), 'vo', s.tu)
        for i, (z, a) in enumerate(((.33, 0), (.42, 40), (.42, -40), (.5, 0))): c = khop('g', s.tu, (.10 * math.sin(math.radians(a)), .10 * math.cos(math.radians(a)), z)); huong(c, (math.sin(math.radians(a)), math.cos(math.radians(a)), .3)); luoi(*duc(ong([0, 0, -.02], [0, 0, .10], .024, .004, '#fbf0dd'), [-.04, -.04, -.05], [.04, .04, .12], .007), 'xuong', c)
        s.song = [khop('song', th) for _ in range(3)]
        for o in s.song: soi([(np.array([[math.cos(a) * .2, math.sin(a) * .2, 0] for a in np.linspace(0, 6.41, 34)]), [.017] * 34)], '#4fe0d4', 'lua', o)
        def ao(P):  # áo choàng dài màu phe, viền sóng
            x, y, z = P.T; a = np.arctan2(x, y); R_ = np.hypot(x, y / .85); q = .235 + .13 * np.clip(.42 - z, 0, 1) + .013 * np.sin(a * 12) * np.clip(.4 - z, 0, 1); d = np.maximum.reduce([np.abs(R_ - q) - .017, z - .46, -(z + .42), (np.abs(a) - 2.25) * R_ * .8]); k = (np.abs(z + .30 - .025 * np.sin(a * 12)) < .022)[:, None] * 1.; return d * .8, mau_phe() * (1 - k) + hx('#d9fff6') * k
        luoi(*duc(ao, [-.42, -.36, -.46], [.42, .36, .5], .013), 'vai', th)
        for x, h in ((-.12, .2), (0, .27), (.12, .2)): c = khop('giot', s.J['dau'], (x, .0, .26)); huong(c, (x * 1.6, .1, 1)); luoi(*duc(gop(.03, cau([0, 0, .07], [.045, .03, .055], '#35cfc3'), ong([0, 0, .1], [0, 0, h], .035, .003, '#35cfc3')), [-.07, -.06, -.02], [.07, .06, h + .02], .008), 'lua', c)
    def cam(s, A, d, song=-1):
        A, d = Vector(A), Vector(d).normalized(); s.tu.location = A; huong(s.tu, d, 180); tay_nam(s.J, 'p', A + d * .12 + V(-.03, 0, -.03)); tay_nam(s.J, 't', A + d * .33 + V(.05, 0, -.06))
        for i, o in enumerate(s.song): k = song * 1.5 - i * .25; hien = song >= 0 and 0 < k < 1; o.location = A + d * (.56 + .62 * max(k, 0)); huong(o, d); o.scale = [(.4 + 1.5 * k) if hien else .001] * 3
    def dung(s, b): s.cam((-.16, -.25, .08), (.62, -.35, .55))
    def danh(s, t): k, th, w = noi([(0, (0, 4, -.01)), (.25, (1, -10, 0)), (.32, (1, -14, .02)), (.9, (1, -10, 1.1))], t) if t < .9 else (.6, 0, 1.1); s.nguoi_nghieng(th, 0, .6, 8, -14); s.cam(Vector((-.16, -.25, .08)).lerp(Vector((0, -.27, .68)), k), Vector((.62, -.35, .55)).lerp(Vector((.0, -1, .38)), k), w); xoay(s.J['dau'], -th * .4 - 6 * k)
VUNG = {c.ma: c for c in (LeoTan, LanDa, ThaLuoi, LuaBay, VuiCat, ThoiOng, VoOc, GoiTrieu)}
