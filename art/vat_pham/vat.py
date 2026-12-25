"""Đồ vật dùng lại nhiều lần: cán gỗ, lưỡi đá, sừng, sọ, khiên, mây, lửa, tay."""
from khoi import *


def quay(q, a, c=(0, 0)):
    a = math.radians(a)
    return [(c[0] + (x - c[0]) * math.cos(a) - (y - c[1]) * math.sin(a), c[1] + (x - c[0]) * math.sin(a) + (y - c[1]) * math.cos(a)) for x, y in q]


def can(a, b, r=.07, mau='go', seed=1):
    """Cán gỗ hơi cong, có mắt."""
    a, b = V(*a), V(*b)
    t = (b - a) / np.linalg.norm(b - a)
    n = np.cross(t, V(0, 0, 1))
    n /= max(np.linalg.norm(n), 1e-6)
    nan(san(cong([a, a + (b - a) * .35 + n * .025, a + (b - a) * .7 - n * .02, b], [r * 1.12, r * .92, r, r * 1.05]), .008, 9, seed), mau, truc=tuple(t))


def quan_day(a, b, r, n=5, day=.034, mau='day'):
    nan(day_quan(a, b, r, n, day), mau)


def mui_giao(goc, a, dai=.62, rong=.24, mau='luoi_da', z=0, seed=2):
    """Mũi đá hình lá, gốc ở goc, chĩa theo góc a (độ, 90 là lên)."""
    q = [(0, -rong * .35), (dai * .3, -rong), (dai * .7, -rong * .62), (dai, 0), (dai * .7, rong * .62), (dai * .3, rong), (0, rong * .35)]
    q = [(goc[0] + x, goc[1] + y) for x, y in quay(q, a)]
    nan(luoi(q, .1, z, .5, seed), mau)


def giao(a, b, r=.06, dai=.62, rong=.23, mau='luoi_da', day='day', go='go', seed=2):
    """Ngọn giáo từ đuôi a tới cổ b, mũi đá nối tiếp phía trước."""
    a, b = V(*a), V(*b)
    t = (b - a) / np.linalg.norm(b - a)
    can(a, b + t * .06, r, go, seed)
    mui_giao(b[:2] - t[:2] * .02, math.degrees(math.atan2(t[1], t[0])), dai, rong, mau, float(b[2]), seed)
    quan_day(b - t * .2, b + t * .08, r * 1.05, 5, .034, day)


def sung(diem, r, mau='sung', gan=True, n=40):
    """Sừng thuôn nhọn theo đường cong, có gân."""
    r = [r, r * .92, r * .7, r * .4, .008]
    f = cong(diem, r, n)
    if gan:
        g, q = f, muot(diem, 90)
        dai = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
        def f(p):
            i = ((p[:, None, :] - q[None, ::3]) ** 2).sum(2).argmin(1)
            return (g(p) + .014 * np.sin(dai[::3][i] * 52)) * .8
    nan(f, mau, res=130)


def nga(goc, a, dai=.3, r=.06, cong_=.25, z=0, mau='xuong'):
    """Nanh vuốt ngắn, chĩa theo góc a."""
    a = math.radians(a)
    t, n = V(math.cos(a), math.sin(a), 0), V(-math.sin(a), math.cos(a), 0)
    g = V(goc[0], goc[1], z)
    nan(cong([g, g + t * dai * .5 + n * dai * cong_ * .5, g + t * dai * .98 + n * dai * cong_ * .1], [r, r * .72, .006], 12), mau, res=60)


def so_thu(c=(0, 0, 0), s=1, mat='sang_vang', nanh=True, mau='xuong'):
    """Sọ thú dữ: hốc mắt xếch cháy sáng, gò má bạnh, nanh dài."""
    th = guong(gop(
        bong((0, .22, 0), (.46, .40, .40)), bong((.30, .06, .14), (.2, .13, .2)), que((0, .1, .2), (0, -.36, .34), .22, .17),
        que((.10, .27, .36), (.42, .33, .18), .075, .05), bong((.1, -.34, .36), (.13, .13, .13)), k=.12))
    ho = guong(gop(xoay(bong((.22, .10, .40), (.17, .105, .2)), 24, (.22, .10, 0)), bong((.055, -.2, .56), (.05, .085, .14)), que((.31, -.16, .3), (.24, -.3, .3), .06, .05), k=.02))
    nan(doi(san(khoet(th, ho, k=.05), .012, 7, 2), *c, s), mau, truc=(0, 1, 0), res=130)
    nan(doi(guong(xoay(bong((.215, .095, .25), (.15, .085, .1)), 24, (.215, .095, 0))), *c, s), mat, res=70)
    if nanh:
        r = [(.17, .50, .062), (.07, .2, .04)]
        nan(doi(guong(gop(*[cong([(x, -.40, .40), (x + .035, -.40 - d * .5, .47), (x - .01, -.40 - d, .42)], [b, b * .8, .006], 12) for x, d, b in r])), *c, s), 'xuong', truc=(0, 1, 0))


def khien(c=(0, 0, 0), R=.8, mau='da_thu', vien='go_sam', son=None):
    """Khiên da căng trên khung gỗ."""
    x, y, z = c
    nan(san(giao_khoi(bong((x, y, z - .42), (R * 1.12, R * 1.12, .72)), hop((x, y, z + .35), (2, 2, .42), .01)), .012, 5), mau, res=120)
    nan(san(vong((x, y, z), R, .085), .012, 8), vien, res=130)
    if son:
        nan(gop(*[vong((x, y, z + math.sqrt(max(0, 1 - (k / (R * 1.12)) ** 2)) * .72 - .43), k, .034) for k in (R * .66,)]), son)
    for i in range(12):
        a = i * math.tau / 12 + .13
        q = V(math.cos(a), math.sin(a), 0)
        nan(vong(V(x, y, z) + q * R, .1, .03, (-q[1], q[0], 0)), 'day', res=40)


giao_khoi = lambda *f: (lambda p: np.max([g(p) for g in f], 0))


def ngon_lua(c=(0, 0, 0), s=1, ngoai='sang_lua', trong='sang_vang'):
    """Ngọn lửa ba lưỡi."""
    f = gop(cong([(0, -.1, 0), (-.06, .3, 0), (.10, .62, 0), (0, 1.0, 0)], [.34, .30, .15, .01]), cong([(-.2, -.05, 0), (-.36, .22, .02), (-.27, .5, 0)], [.2, .15, .01]),
            cong([(.2, -.05, 0), (.37, .14, .02), (.33, .42, .02), (.42, .62, 0)], [.2, .15, .09, .01]), k=.1)
    nan(doi(f, *c, s), ngoai)
    f = gop(cong([(0, -.12, .26), (.03, .15, .27), (-.03, .42, .2)], [.2, .15, .01]), cong([(.16, -.1, .2), (.22, .08, .2), (.2, .24, .16)], [.1, .08, .01]), k=.06)
    nan(doi(f, *c, s), trong)


def dam_may(c=(0, 0, 0), s=1, mau='may_toi'):
    f = gop(bong((-.45, 0, 0), .33), bong((-.05, .22, 0), .44), bong((.42, .08, .02), .36), bong((.72, -.07, 0), .24), bong((-.74, -.09, 0), .22), bong((.1, -.08, .18), .34), bong((-.24, -.06, .16), .28), k=.07)
    nan(doi(f, *c, s), mau)


def giot(c, s=.2, mau='nuoc', a=0):
    """Giọt nước nhọn đầu."""
    f = gop(bong((0, 0, 0), 1), que((0, .3, 0), (0, 1.9, 0), .82, .02), k=.3)
    nan(doi(xoay(f, a), *c, s), mau, res=60)


def la_cay(goc, a, dai=.7, rong=.24, mau='la', z=0, vong_=.2):
    """Chiếc lá dày có gân giữa."""
    q = [(0, 0), (dai * .2, rong * .75), (dai * .45, rong), (dai * .75, rong * .62), (dai, 0), (dai * .75, -rong * .62), (dai * .45, -rong), (dai * .2, -rong * .75)]
    q = [(goc[0] + x, goc[1] + y) for x, y in quay(q, a)]
    t = math.radians(a)
    g = V(goc[0], goc[1])
    def cz(x, y):
        u = (x - g[0]) * math.cos(t) + (y - g[1]) * math.sin(t)
        w = np.abs(-(x - g[0]) * math.sin(t) + (y - g[1]) * math.cos(t))
        return vong_ * np.sin(u / dai * 3.1) + w * .5 + .02 * np.sin(u * 40 - w * 45)
    nan(tam(q, .045, z, .035, cz), mau, truc=(math.cos(t), math.sin(t), 0))


def ong_long(goc, a, dai=.7, rong=.13, mau='vai_xanh', z=0, chot='vai_trang'):
    """Lông vũ có khía."""
    q = [(0, -.02), (dai * .15, -rong * .8), (dai * .5, -rong), (dai * .55, -rong * .55), (dai * .62, -rong * .98), (dai * .85, -rong * .7), (dai, 0), (dai * .85, rong * .7), (dai * .4, rong), (dai * .36, rong * .5), (dai * .3, rong * .95), (dai * .12, rong * .7), (0, .02)]
    Q = [(goc[0] + x, goc[1] + y) for x, y in quay(q, a)]
    nan(tam(Q, .032, z, .02), mau, truc=(math.cos(math.radians(a)), math.sin(math.radians(a)), 0))
    t = V(math.cos(math.radians(a)), math.sin(math.radians(a)), 0)
    g = V(goc[0], goc[1], z + .03)
    nan(que(g - t * .06, g + t * dai * .88, .025, .01), chot, res=60)


def gio(c=(0, 0, 0), s=1):
    """Giỏ đan."""
    f = khoet(que((0, -.42, 0), (0, .22, 0), .42, .62), que((0, .2, 0), (0, .9, 0), .53, .75), hop((0, .75, 0), (1.5, .5, 1.5), .01), hop((0, -1.0, 0), (1.5, .4, 1.5), .01))
    def dan(p):
        a = np.arctan2(p[:, 2], p[:, 0])
        return (f(p) - .028 * np.sign(np.sin(p[:, 1] * 30)) * np.sin(a * 12)) * .7
    nan(doi(xoay(dan, 24, truc='x'), *c, s), 'day', res=130)
    nan(doi(xoay(vong((0, .25, 0), .6, .06, (0, 1, 0)), 24, truc='x'), *c, s), 'da_thu', res=120)


def tay(c, a, mau, cuon, day='day'):
    """Cẳng tay vạm vỡ đang nắm, cổ tay quấn da. a: hướng cẳng tay đi ra xa."""
    f = gop(bong((0, 0, 0), (.32, .30, .25)), que((.1, 0, 0), (.72, 0, -.02), .22, .33), k=.12)
    for i in range(4):
        y = .235 - i * .155
        f = gop(f, cong([(-.02, y, .17), (-.27, y, .2), (-.42, y - .01, .04), (-.33, y - .01, -.14)], [.1, .098, .09, .07], 12), k=.018)
    g = lambda h: doi(xoay(h, a), *c)
    nan(g(f), mau, res=130)
    nan(g(san(que((.40, 0, -.01), (.74, 0, -.01), .29, .35), .015, 8)), cuon)
    nan(g(day_quan((.40, 0, 0), (.74, 0, 0), .315, 3, .045)), day)
