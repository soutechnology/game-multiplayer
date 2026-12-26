"""Mỏ vật liệu và bãi xương cá của bản đồ đêm, thêm vào VAT của canh_vat. mo_<vật liệu> là mỏ thường, thêm _lon là mỏ lớn ở vùng giữa.
Chụp: python xuat_dem.py <thư mục ra> mo_nhua_cay mo_nhua_cay_lon …   Gói: python goi_vat_lieu.py <thư mục ra> ../../assets"""
from ban_do_dem import *
HO_PHACH, PHIEN, BAC, CAT, BUN = '#f0982a', ('#5f7088', '#74879e', '#4f5e76'), ('#cdbfa6', '#b9a98e', '#ded2bb'), '#c79c58', '#2b2530'
def dong_dau(g, x, y, z, r, mau, seed=0):
    """Giọt nhựa hay vệt bùn đặc, bóng và tròn."""
    s = RS(seed); f = [cau([x + s.normal() * r * .4, y + s.normal() * r * .4, z + r * .3 * i], r * (1 - .22 * i), mau) for i in range(3)]; dung(g, gop(.05 * r / .2, *f), [x - r * 2.4, y - r * 2.4, z - r * 1.2], [x + r * 2.4, y + r * 2.4, z + r * 2.4], r / 8, 'vo')
def nhua_cay(g):
    """Gốc cây to bị khía, nhựa hổ phách chảy thành dòng xuống vũng."""
    coc(g, (0, .22, -.05), (.05, .26, 1.12), .36, M['go'][1], seed=3, thon=.86, phang=True); [coc(g, (math.cos(a) * .2, .22 + math.sin(a) * .2, .16), (math.cos(a) * .66, .22 + math.sin(a) * .56, -.04), .11, M['go'][1], thon=.4, seed=i) for i, a in enumerate((.2, 1.8, 3.1, 4.2, 5.3))]
    for i, (x, z0) in enumerate(((-.20, .92), (.04, .80), (.24, .96))): dung(g, gop(.05, *[cau([x * (1 + .1 * j), -.10 - .045 * j, z0 - .17 * j], .065 + .014 * j, HO_PHACH) for j in range(6 if i == 1 else 5)]), [x - .3, -.6, -.05], [x + .3, .2, 1.15], .018, 'vo')
    dung(g, gop(.06, cau([0, -.42, .02], [.42, .24, .10], HO_PHACH), cau([.3, -.36, .02], [.2, .15, .08], HO_PHACH)), [-.6, -.8, -.05], [.7, 0, .25], .02, 'vo'); [dong_dau(g, x, y, .09, r, '#ffb547', i) for i, (x, y, r) in enumerate(((-.62, -.30, .13), (-.80, -.12, .09), (.70, -.42, .12)))]; sang(g, (0, -.62, .55), 26, (1, .56, .16), .2)
def da_phien(g):
    """Vách đá phiến tách lớp, dựng nghiêng, kèm mấy chồng tấm đã xẻ."""
    r = RS(4)
    for i, (x, y, h, w, n) in enumerate(((-.42, .34, 1.00, .34, -9), (-.12, .28, 1.28, .38, -3), (.20, .30, 1.10, .34, 5), (.50, .34, .78, .28, 12))): o = khop_x('p', g, (x, y, 0), y=n, x=-9, z=r.uniform(-8, 8)); dung(o, gon(hop([0, 0, h / 2 - .06], [w / 2, .085, h / 2 + .04], .02, PHIEN[i % 3]), .02, 6, i, .15), [-w, -.2, -.12], [w, .2, h + .1], .018, 'da_tang')
    for x, y, n, s in ((-.52, -.36, 5, 1), (.40, -.40, 7, 2), (.02, -.62, 3, 5)):
        for i in range(n): o = khop_x('t', g, (x + r.normal() * .03, y + r.normal() * .03, .05 + i * .078), z=r.uniform(-24, 24)); dung(o, gon(hop([0, 0, 0], [.25, .19, .030], .012, PHIEN[(i + s) % 3]), .01, 8, i + s, .1), [-.33, -.27, -.07], [.33, .27, .07], .014, 'da_tang')
def go_noi(g):
    """Gỗ nổi bạc trắng dạt đống, có khúc còn trơ rễ."""
    for i, (a, b, r) in enumerate((((-.95, .16, .14), (.62, .34, .20), .15), ((-.62, -.30, .12), (.92, -.12, .16), .14), ((-.50, .20, .36), (.74, -.10, .44), .13), ((-.18, -.52, .10), (.40, .52, .60), .10), ((-.80, -.10, .30), (.10, .40, .70), .09))): coc(g, a, b, r, BAC[i % 3], seed=i, thon=.72)
    for (x, y, z), ds in (((.66, .34, .22), ((.36, .10, .30), (.40, -.14, .10), (.22, .28, .24), (.30, .06, -.10))), ((-.62, -.30, .14), ((-.34, -.12, .24), (-.36, .08, .04), (-.26, -.26, .06)))): [coc(g, (x, y, z), (x + u, y + v, z + w), .060, BAC[2], thon=.35, seed=i) for i, (u, v, w) in enumerate(ds)]
    so_diep(g, (.10, -.66, .09), .5, '#f3d9a8')
def sung_thu(g):
    """Đống sừng cong lớn quanh một sọ thú."""
    for x, y, cao, cong, r, s, z in ((-.52, .30, 1.10, .50, .13, -1, 8), (.52, .30, 1.10, .50, .13, 1, -8), (-.22, .46, .92, .36, .11, -1, 0), (.24, .46, .92, .36, .11, 1, 0), (-.78, -.12, .66, .40, .10, -1, 20), (.80, -.14, .66, .40, .10, 1, -20)): nga(khop_x('s', g, (x, y, .02), z=z), (0, 0, 0), cao, cong, r, -.12, s)
    q = khop('so', g, (0, -.18, .30)); q.scale = [2.3] * 3; from_so(q)
    for x, y, z, s in ((-.42, -.52, 24, 1), (.46, -.56, 160, 1), (.02, -.72, 80, 1)): nga(khop_x('n', g, (x, y, .07), x=84, z=z), (0, 0, 0), .58, .28, .085, 0, s)
def cat_min(g):
    """Ba đụn cát mịn vàng nhạt, sàng và giỏ đựng."""
    def dun(x, y, R, H, seed):
        def f(P): q = np.hypot(P[:, 0] - x, P[:, 1] - y); n = nhieu(P, 3, seed); d = np.maximum((P[:, 2] - H * np.clip(1 - q / R, 0, 1) ** .88 - .02 * n) * .62, q - R); return np.maximum(d, -.05 - P[:, 2]), (hx(CAT) * (1 + .05 * n + .06 * np.sin(P[:, 2] * 46 + 3 * n))[:, None]).clip(0, 1)
        dung(g, f, [x - R * 1.1, y - R * 1.1, -.05], [x + R * 1.1, y + R * 1.1, H + .06], R / 34, 'vai')
    dun(-.10, .26, .82, .96, 1); dun(.56, -.18, .48, .52, 2); dun(-.66, -.26, .42, .42, 3); gio(g, (-.12, -.60, .03), 1.15, trong=None); dung(g, cau([-.12, -.60, .24], [.27, .27, .14], CAT), [-.45, -.93, .08], [.21, -.27, .42], .018, 'vai'); gio(g, (.36, -.70, .02), .8); coc(g, (.12, .02, .52), (.42, -.30, 1.12), .035, M['go'][0]); dung(khop_x('x', g, (.08, .06, .50), y=30, x=20), hop([0, 0, 0], [.13, .03, .17], .02, M['nga']), [-.18, -.08, -.22], [.18, .08, .22], .016, 'xuong')
def bun_den(g):
    """Hố bùn đen bóng đang sủi, bờ lau, hai hũ hứng bùn."""
    s = RS(6)
    def f(P): R = np.hypot(P[:, 0] / 1.02, (P[:, 1] + .05) / .74) * (1 + .07 * nhieu(P * [1, 1, 0], 1.6, 3)); d = np.maximum((R - 1) * .62, P[:, 2] - .10 - .012 * np.sin(R * 24)); return np.maximum(d, -P[:, 2] - .04), hx(BUN) * (1 + .3 * np.clip(np.sin(R * 24), 0, 1))[:, None]
    dung(g, f, [-1.2, -.95, -.04], [1.2, .9, .18], .022, 'vo'); [dung(g, cau([x, y, .09], [r, r, r * .85], '#443b4c'), [x - r * 1.3, y - r * 1.3, .02], [x + r * 1.3, y + r * 1.3, .10 + r], r / 9, 'vo') for x, y, r in ((-.34, -.10, .19), (.18, -.34, .13), (.02, .22, .15), (-.62, .18, .10), (.48, .06, .10))]
    lau(khop('l', g, (-.70, .52, 0)), 3, 12, .95); lau(khop('l2', g, (.42, .62, 0)), 8, 10, .8)
    for x, y, k in ((.80, -.30, 1.), (.98, .06, .78)): dung(g, to(gop(.05, cau([x, y, .22 * k], [.23 * k, .23 * k, .23 * k], '#a8643c'), ong([x, y, .40 * k], [x, y, .52 * k], .13 * k, .16 * k, '#a8643c')), lambda P, k=k: ((P[:, 2] > .44 * k) * 1., BUN)), [x - .32, y - .32, -.03], [x + .32, y + .32, .62 * k], .018, 'men' if False else 'vo')
def san_ho_nhon(g):
    """Bụi san hô đỏ nhọn hoắt như chông."""
    r = RS(9); f = []
    for i in range(26): a, l = r.uniform(0, 6.283), r.uniform(.15, .95); d = np.array([math.cos(a) * l, math.sin(a) * l * .8, 1.15 - .5 * l]); d /= np.linalg.norm(d); p = np.array([math.cos(a) * l * .46, math.sin(a) * l * .34 + .06, 0]); f.append((p, d, r.uniform(.62, 1.22) * (1.15 - .42 * l), r.uniform(.07, .115), i))
    for p, d, L, k, i in f: coc(g, tuple(p), tuple(p + d * L), k, ('#ef5b56', '#f47a5e', '#e2456a')[i % 3], nhon=L * .55, seed=i, loai='vo')
    [tang(g, (x, y, .04), q, i, '#8fa3a8') for i, (x, y, q) in enumerate(((-.72, -.26, .17), (.70, -.32, .20), (.10, -.62, .13)))]; so_diep(g, (-.30, -.62, .09), .5, '#f3d9a8')
def xuong_ca(g):
    """Bộ xương cá khổng lồ nhô khỏi mặt nước: hàng sườn, sống lưng và đầu há."""
    [cb.suon(g, x, c, .062, d) for x, c, d in ((-.92, .62, .30), (-.62, .98, .42), (-.28, 1.18, .50), (.08, 1.20, .50), (.42, 1.02, .42))]
    t = np.linspace(-1.35, .60, 30); lung = np.c_[t, 0 * t, 1.12 - .55 * (t + .1) ** 2 * (1 + .25 * (t < 0))]; soi([(lung, [.075] * 30)], XUONG, 'xuong', g); [dung(g, cau([x, 0, z + .06], [.045, .05, .13], XUONG), [x - .1, -.1, z - .1], [x + .1, .1, z + .25], .016, 'xuong') for x, _, z in lung[2::4]]
    dau = khop_x('d', g, (.98, 0, .30), y=16); to_ = gop(.08, cau([0, 0, .22], [.44, .27, .23], XUONG), ong([.18, 0, .20], [.62, 0, .10], .20, .09, XUONG)); ham = ong([-.12, 0, -.06], [.56, 0, -.20], .11, .06, XUONG)
    dung(dau, to(gop(.02, to_, ham), lambda P: ((np.hypot(P[:, 0] + .02, P[:, 2] - .27) < .10) * 1., '#1b1720')), [-.6, -.4, -.35], [.85, .4, .55], .018, 'xuong'); [coc(dau, (x, y, .06), (x + .02, y, -.10), .03, XUONG, nhon=.1, loai='xuong') for x in (.12, .26, .40, .52) for y in (-.09, .09)]
    for x, y, a in ((-1.42, 0, 130), (-1.42, 0, 235)): coc(g, (-1.32, 0, .30), (-1.32 + .46 * math.cos(math.radians(a)), 0, .30 + .46 * math.sin(math.radians(a)) * .9), .07, XUONG, nhon=.25, loai='xuong')
    for x, y, R in ((-.28, 0, .92), (1.02, 0, .52), (-1.3, 0, .30)):  # vòng sóng quanh chỗ nhô lên
        for q, w in ((1., .020), (1.18, .011)): a = np.linspace(0, 6.284, 60); soi([(np.c_[x + np.cos(a) * R * q, y + np.sin(a) * R * q * .62, 0 * a + .012], [w] * 60)], '#cfeaf5', 'vai', g)
XUONG = '#efe4cc'; cb.XUONG = XUONG
DAT = dict(nhua_cay='#7a6345', da_phien='#6d6a72', go_noi='#a8926c', sung_thu='#8f7a4a', cat_min='#c2a267', bun_den='#4c4038', san_ho_nhon='#8a8f86')
NAN = dict(nhua_cay=nhua_cay, da_phien=da_phien, go_noi=go_noi, sung_thu=sung_thu, cat_min=cat_min, bun_den=bun_den, san_ho_nhon=san_ho_nhon)
def mo_vat_lieu(ma, lon):
    def f(g):
        san_mo(g, 1.62 if lon else 1.22, DAT[ma], 3); NAN[ma](khop_x('m', g, (0, .10 if lon else 0, 0), k=1.18 if lon else .94)); duoc(g, -1.18 if lon else -1.02, -.50, .42, .72)
        if lon: duoc(g, 1.26, -.42, .42, .72); co_to(g, 1.30, .56, 1.9)
    return f
for ma in NAN: them(f'mo_{ma}', 2.9, .45, mo_vat_lieu(ma, False), px=80); them(f'mo_{ma}_lon', 4.0, .55, mo_vat_lieu(ma, True), px=100)
them('mo_xuong_ca', 3.6, .5, xuong_ca, px=100)
