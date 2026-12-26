"""Doanh trại dựng ngoài bản đồ: đang dựng dở và dựng xong. Nhỏ hơn trại chính, mỗi phe một kiểu lều và một kiểu vây trại.
Lâm Ước: chòi lá, võng, bờ cây. Thạch Trấn: bạt căng từ vách đá. Hải Đăng: thuyền úp và buồm. Kỵ Nguyên: lều chóp vằn xoáy, giáo cắm. Sa Lữ: bạt rộng thấp, bao cát, chum nước.
Chụp: MAU=16 python xuat_dem.py <thư mục> doanh_trai_<phe> doanh_trai_dung_<phe>      Gói: python doanh_trai.py <thư mục> ../../assets"""
import sys, os, json
from ban_do_dem import *

TRAI = ('doanh_trai', 'doanh_trai_dung')
CAC_PHE = tuple(LOI)


# ---------- Đồ dùng chung ----------
def bat(o, f, soc, nen=None, m=90, n=48, vien=.05):
    """Tấm bạt da: f(u, w) cho chỗ của từng điểm, soc(u, w) cho biết điểm nào nhuộm màu phe. Mép viền da sẫm."""
    u, w = (q.ravel() for q in np.meshgrid(np.linspace(0, 1, m), np.linspace(0, 1, n))); i = np.arange(m * n).reshape(n, m); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); V = f(u, w)
    C = np.where(soc(u, w)[:, None], hx(PHE), hx(nen or M['vai']) * (1 + .10 * nhieu(V, 6, 2))[:, None]); C[(np.minimum(w, 1 - w) < vien) | (np.minimum(u, 1 - u) < vien * .6)] = hx('#5b3c2a'); luoi(V, np.r_[np.c_[a, b, c], np.c_[a, c, d]], np.where(C > 1.5, C, C.clip(0, 1)), 'vai', o)
def doc(k, be=.22): return lambda u, w: np.abs(((u * k + .5) % 1) - .5) < be


def noi_treo(g, x, y):
    """Bếp lửa giữa trại, nồi đá treo trên giá ba chân: chỗ quân ăn uống."""
    lua_hoi(g, x, y, .56); dinh = (x, y, 1.02)
    [khoi_go(g, (x + math.cos(rad(t)) * .42, y + math.sin(rad(t)) * .36, 0), dinh, .038, j) for j, t in enumerate((25, 150, 268))]
    soi([(np.array([dinh, (x, y, .72)]), [.014] * 2)], DAY, 'long', g)
    dung(khop('noi', g, (x, y, .58)), khoet(.02, cau([0, 0, 0], [.19, .19, .16], M['da'][1]), cau([0, 0, .13], [.15, .15, .10], '#d98b3c')), [-.24, -.24, -.2], [.24, .24, .22], .018, 'da_tang')


def bep_nuc(g, x, y):
    """Bếp lửa giữa trại, hai khúc gỗ ngồi, giỏ quả và bao lương."""
    noi_treo(g, x, y); [coc(g, p, c, .10, M['go'][j], seed=j, phang=True) for j, (p, c) in enumerate((((x - .66, y - .58, .10), (x - .26, y - .70, .10)), ((x + .24, y - .68, .10), (x + .64, y - .56, .10))))]


def chua_thuong(g, x, y, z=62):
    """Giường lót da dưới dây lá thuốc phơi."""
    giuong(g, (x, y), z); [khoi_go(g, (x + s * .40, y + .36, 0), (x + s * .40, y + .36, .92), .042, 5) for s in (-1, 1)]; coc(g, (x - .48, y + .36, .86), (x + .48, y + .36, .86), .032, M['go'][0])
    k = np.arange(6); phien(np.c_[x - .30 + .12 * k, 0 * k + y + .34, 0 * k + .84], np.c_[.1 * np.sin(k * 2.), 0 * k - .1, 0 * k - 1.], np.tile([0, -1., 0], (6, 1)), .30, .10, np.array([hx('#8cc07a'), hx('#5f9a63')] * 3), 'vai', .1, .1, g)


def cuon_bat(g, x, y, z=0):
    """Hai cuộn bạt chờ căng, một cuộn màu phe."""
    o = K(g, x, y, z); [coc(o, (-.34, -.2 * j, .13), (.34, -.2 * j - .06, .13), .13, PHE if j == 0 else M['vai'], seed=j, loai='vai', day=(.25, .75), phang=True) for j in (0, 1)]


def do_nghe(g, x, y): riu(g, (x + .05, y - .02, .26), 1.25, -28); coc(g, (x, y, -.02), (x, y, .28), .20, M['go'][0], phang=True)


# ---------- Lâm Ước ----------
def coc_choi(g, x, y, k, cao):
    for a in (45, 135, 225, 315): c, s = math.cos(rad(a)), math.sin(rad(a)); khoi_go(g, (x + c * .60 * k, y + s * .50 * k, 0), (x + c * .46 * k, y + s * .40 * k, cao), .06, a)
def choi_la(g, x, y, k, seed):
    coc_choi(g, x, y, k, 1.02 * k); do_vat.mai_ra(g, (x, y, .84 * k), .82 * k, .86 * k, seed, mau=(LA2, LA, '#a9c767')); do_vat.hoa(g, [(x, y)], ('#fff3dc',), 1.76 * k, .13 * k, seed)
    dung(g, cau([x, y, .08], [.44 * k, .38 * k, .08], '#6f8a4c'), [x - .5 * k, y - .45 * k, -.02], [x + .5 * k, y + .45 * k, .2], .03, 'dathu'); den_long(g, (x, y - .46 * k, .66 * k), .085)
def vong(g, a, b):
    """Võng vải màu phe mắc giữa hai cọc."""
    a, b = np.array(a, float), np.array(b, float); [khoi_go(g, (*p, 0), (*p, .98), .065, 4) for p in (a, b)]; d = (b - a) / np.linalg.norm(b - a); n = np.array([-d[1], d[0]]); p, q = a + d * .10, b - d * .10
    def f(u, w): r = .27 * np.sin(np.pi * u) ** .6 + .02; k = (w - .5) * 2; t = p + (q - p) * u[:, None] + n * (k * r)[:, None]; return np.c_[t, .82 - .42 * np.sin(np.pi * u) + .20 * k * k * np.sin(np.pi * u)]
    bat(g, f, doc(5, .27), n=14)
def bo_cay(g, a0, a1, n): [cv.bui(khop('b', g, (math.cos(rad(a)) * 1.72, math.sin(rad(a)) * 1.50, 0)), 40 + i, .62, hoa_='#fff3dc' if i % 2 else None) for i, a in enumerate(np.linspace(a0, a1, n))]
def lam_uoc(g):
    san_mo(g, 1.95, '#5f6844', 6); bo_cay(g, 8, 172, 9); choi_la(g, -.86, .40, 1.02, 1); choi_la(g, .84, .52, .88, 5); vong(g, (-1.66, -.34), (-.68, -.62))
    bep_nuc(g, .0, -.62); chua_thuong(g, 1.18, -.86); tui(g, (1.62, -.42), .85); gio(g, (-.80, -1.04, .03), 1.1, trong=('#ff4a5c', '#ffb52e')); co_to(g, -.02, 1.12, 2.3, 1, .92)
def lam_uoc_dung(g):
    san_mo(g, 1.95, '#5f6844', 6); bo_cay(g, 95, 172, 5); coc_choi(g, -.86, .40, 1.02, 1.04); coc_choi(g, .84, .52, .88, .90); do_vat.mai_ra(g, (-.86, .40, .86), .84, .5, 1, lop=2, mau=(LA2, LA, '#a9c767')); [cv.bui(khop('l', g, (x, y, -.12)), 60 + i, .5) for i, (x, y) in enumerate(((1.25, -.55), (1.0, -.78)))]
    go_dong(g, .25, -1.05, 2, .95, r=.075); do_nghe(g, -.30, -.50); cuon_bat(g, -1.05, -.72); lua_hoi(g, .15, -.25, .42)


# ---------- Thạch Trấn ----------
def vach_da(g, x, y, z, n, rong, sau, seed):
    """Vách phiến đá xếp chồng, trả về độ cao."""
    r = RS(seed); o = K(g, x, y, z); h = 0
    for j in range(n): d = .15 + .05 * r.rand(); k = 1 - j / n * .22; q = khop_x('p', o, (r.normal() * .03, r.normal() * .02, h + d / 2), z=r.uniform(-7, 7)); dung(q, gon(hop([0, 0, 0], [rong * k, sau * k, d / 2], .04, ('#8f87a0', '#a59db2', '#7d7590')[j % 3]), .02, 6, j + seed), [-rong * 1.12, -sau * 1.3, -d], [rong * 1.12, sau * 1.3, d], .032, 'da_tang'); h += d * .96
    return h
def bat_vach(g, x, y, z, k=1.):
    """Bạt căng từ đỉnh vách đá xuống hai cọc thấp phía trước, dưới bạt là chỗ nằm."""
    o = K(g, x, y, z, k); vach_da(o, 0, .56, 0, 7, .74, .20, 23 + int(z)); [khoi_go(o, (s * .74, -.52, 0), (s * .70, -.50, .66), .055, 3 + s) for s in (-1, 1)]
    bat(o, lambda u, w: np.c_[(u - .5) * (1.30 + .22 * w), .50 - 1.08 * w, 1.20 - .60 * w - .10 * np.sin(np.pi * w) - .05 * np.sin(np.pi * u) * w], doc(4)); [da(o, (s * .52, .52, 1.20), .13, 8 + s) for s in (-1, 1)]
    dung(o, cau([0, -.02, .07], [.46, .40, .08], '#5c4636'), [-.55, -.5, -.02], [.55, .45, .2], .03, 'dathu'); den_long(o, (0, -.44, .42), .085)
def luy_da(g, goc): [vach_da(g, math.cos(rad(a)) * 1.74, math.sin(rad(a)) * 1.54, a + 90, 2 + i % 2, .30, .15, 20 + i) for i, a in enumerate(goc)]
def ngoc_tim(g, x, y, k=1.): cb.tinh_the(khop_x('t', g, (x, y, 0), k=k), ((0, 0, .52, .10, 0, 0), (.14, 0, .30, .07, 20, 0), (-.13, .02, .26, .06, -20, 0)), '#a98be0'); DIEM['sang'].append((g, (x, y, .3 * k), .35))
def thach_tran(g):
    san_mo(g, 1.95, '#6d6476', 6, co_=False); luy_da(g, np.linspace(6, 174, 9)); bat_vach(g, -.88, .30, 20); bat_vach(g, .90, .34, -20, .96)
    bep_nuc(g, .0, -.62); chua_thuong(g, 1.20, -.88); ngoc_tim(g, -1.55, -.42, 1.1); ngoc_tim(g, .10, .62, .9); [tang(g, (x, y, .12), r, i, '#8f87a0') for i, (x, y, r) in enumerate(((-1.28, -.86, .20), (-1.02, -1.02, .14)))]; tui(g, (-.84, -.80), .9); co_to(g, 0, 1.12, 2.3, 1, .92)
def thach_tran_dung(g):
    san_mo(g, 1.95, '#6d6476', 6, co_=False); luy_da(g, np.linspace(96, 174, 5)); vach_da(g, -.98, .84, 20, 7, .74, .20, 23); vach_da(g, .98, .84, -20, 3, .74, .20, 24); [khoi_go(g, (x, y, 0), (x, y, .66), .055, 4) for x, y in ((-1.42, -.40), (-.10, .02))]
    for i, (x, y, z, n) in enumerate(((.70, -.92, 8, 3), (1.30, -.45, -30, 2))): vach_da(g, x, y, z, n, .36, .26, 30 + i)
    do_nghe(g, -.22, -.62); cuon_bat(g, -1.05, -.80); lua_hoi(g, .22, -.20, .42)


# ---------- Hải Đăng ----------
def buom(g, x, y, z, k=1.):
    """Cột buồm dựng giữa đất, lá buồm kéo xiên xuống làm mái, chèo chống hai góc."""
    o = K(g, x, y, z, k); khoi_go(o, (0, .52, 0), (0, .50, 1.72), .07, 3)
    bat(o, lambda u, w: np.c_[(u - .5) * (.16 + 1.56 * w), .48 - 1.10 * w, 1.62 - 1.10 * w - .16 * np.sin(np.pi * w) - .06 * np.sin(np.pi * u) * w], lambda u, w: np.abs(((w * 4 + .5) % 1) - .5) < .22)
    for s in (-1, 1): soi([(np.array([[0, .5, 1.68], [s * 1.02, .55, .02]]), [.018] * 2)], DAY, 'long', o); khoi_go(o, (s * .86, -.66, 0), (s * .80, -.58, .62), .045, 6)
    dung(o, cau([0, .0, .07], [.44, .36, .08], '#4d6070'), [-.55, -.5, -.02], [.55, .45, .2], .03, 'dathu'); den_long(o, (0, -.42, .34), .08)
def thuyen_nha(g, x, y, z, k):
    o = K(g, x, y, z); cb.thuyen_up(o, (0, 0, .58), k); [khoi_go(o, (a * .74 * k, b * .30, 0), (a * .74 * k, b * .30, .66), .065, 3) for a in (-1, 1) for b in (-1, 1)]; bat(o, lambda u, w: np.c_[(u - .5) * 1.0 * k, 0 * u - .40 + .05 * np.sin(u * 22) * w, .66 - .42 * w], doc(5), n=8); den_long(o, (.62 * k, -.46, .46), .085)
def gia_ca(g, x, y, z=0):
    """Giá phơi lưới và cá."""
    o = K(g, x, y, z); [khoi_go(o, (s * .44, 0, 0), (s * .42, 0, .86), .042, 5) for s in (-1, 1)]; coc(o, (-.54, 0, .82), (.54, 0, .82), .032, M['go'][0]); [cb.ca(o, (-.26 + .26 * i, -.05, .60), .62, 0, 90, '#8fb6c9') for i in range(3)]
def coc_ben(g, goc):
    """Hàng cọc bến thấp nối bằng dây chão."""
    P = [(math.cos(rad(a)) * 1.76, math.sin(rad(a)) * 1.56) for a in goc]; [coc(g, (x, y, -.05), (x, y, .56 + .10 * (i % 2)), .10, M['go'][i % 2], seed=i, day=(.72,)) for i, (x, y) in enumerate(P)]
    for (a, b), (c, d) in zip(P, P[1:]): t = np.linspace(0, 1, 9); soi([(np.c_[a + (c - a) * t, b + (d - b) * t, .46 - .17 * 4 * t * (1 - t)], [.030] * 9)], M['vai'], 'long', g)
def hai_dang(g):
    san_mo(g, 1.95, '#84765a', 6); coc_ben(g, np.linspace(4, 176, 12)); thuyen_nha(g, -.80, .50, 16, .92); buom(g, .92, .42, -22)
    bep_nuc(g, .0, -.62); chua_thuong(g, 1.22, -.90); gia_ca(g, -1.32, -.46, 24); gio(g, (-.98, -.92, .03), 1.1, trong='#7fb6d6'); cb.oc(g, (-1.40, -.90, .12), .55, '#ffe2a8', '#f2b45c', 200); co_to(g, .02, 1.14, 2.3, 1, .92)
def hai_dang_dung(g):
    san_mo(g, 1.95, '#84765a', 6); coc_ben(g, np.linspace(92, 176, 6)); o = K(g, -.80, .50, 16); [khoi_go(o, (a * .68, b * .30, 0), (a * .68, b * .30, .66), .065, 3) for a in (-1, 1) for b in (-1, 1)]; cb.thuyen_up(g, (-.72, -.42, .02), .82, 8); khoi_go(g, (1.0, .80, 0), (1.0, .78, 1.72), .07, 3); [soi([(np.array([[1.0, .78, 1.68], [1.0 + s * .80, .70 - s * .3, .02]]), [.018] * 2)], DAY, 'long', g) for s in (-1, 1)]
    go_dong(g, .85, -.98, 2, 1.0, r=.08); do_nghe(g, .18, -.72); cuon_bat(g, 1.12, -.30, -14); lua_hoi(g, .28, -.05, .42)


# ---------- Kỵ Nguyên ----------
def sao_leu(o, R, H, n=9):
    for i, a in enumerate(np.linspace(-60, 240, n)): c, s = math.cos(rad(a)), math.sin(rad(a)); khoi_go(o, (c * R * 1.02, s * R * 1.02, 0), (-c * R * .17, -s * R * .17, H * 1.20), .040, i)
def leu_chop(g, x, y, k, z=0):
    """Lều chóp da ngựa, vằn màu phe xoáy từ chân lên đỉnh, cửa vén tròn."""
    o = K(g, x, y, z, k); R, H = .80, 1.52; sao_leu(o, R, H)
    def f(u, w): a = np.radians(-90 + 27 * (1 - .55 * w) + u * (360 - 54 * (1 - .55 * w))); r = R * (1 - w * .90) * (1 + .025 * np.cos(a * 9)); return np.c_[np.cos(a) * r, np.sin(a) * r, H * w + .03]
    bat(o, f, lambda u, w: ((u * 1.0 + w * 2.3) % .62) < .26, m=200, n=110, vien=.035); den_long(o, (0, -.34, .46), .09); dung(o, cau([0, .05, .06], [.55, .52, .07], '#5a3a34'), [-.65, -.6, -.02], [.65, .65, .18], .03, 'dathu')
def giao_cam(g, goc):
    """Vòng giáo cắm chéo, buộc dải vải màu phe."""
    for i, a in enumerate(goc):
        x, y = math.cos(rad(a)) * 1.74, math.sin(rad(a)) * 1.54; [khoi_go(g, (x + s * .17, y, 0), (x - s * .15, y, .92), .038, i) for s in (-1, 1)]; [dung(g, ong([x - s * .15, y, .90], [x - s * .20, y, 1.16], .050, .004, M['nga']), [x - s * .18 - .09, y - .08, .84], [x - s * .18 + .09, y + .08, 1.2], .013, 'xuong') for s in (-1, 1)]
        if i % 2: bat(g, lambda u, w: np.c_[x + (u - .5) * .20, 0 * u + y - .08 - .03 * np.sin(w * 6), .56 - .36 * w], lambda u, w: 0 * u < 1, m=6, n=8, vien=0)
def cot_ngua(g, x, y, z=0):
    """Dóng buộc thú cưỡi, vắt yên da, máng cỏ bên dưới."""
    o = K(g, x, y, z); [khoi_go(o, (s * .42, 0, 0), (s * .42, 0, .58), .055, 4) for s in (-1, 1)]; coc(o, (-.56, 0, .54), (.56, 0, .54), .05, M['go'][1]); bat(o, lambda u, w: np.c_[(u - .5) * .42, .20 * np.sin((w - .5) * 2.6), .62 - .34 * np.abs(w - .5) ** 1.6 * 2.4], lambda u, w: np.abs(w - .5) < .30, m=8, n=16)
def ky_nguyen(g):
    san_mo(g, 1.95, '#80604f', 6); giao_cam(g, np.linspace(6, 174, 11)); leu_chop(g, -.86, .32, 1.06, 12); leu_chop(g, .84, .50, .90, -14)
    bep_nuc(g, .0, -.66); chua_thuong(g, 1.20, -.88); cot_ngua(g, -1.28, -.76, 18); cb.oc(g, (-.72, -.98, .10), .5, '#e6d2b8', '#a8484e', 30); tui(g, (1.60, -.34), .85); co_to(g, 0, 1.12, 2.35, 1, .92)
def ky_nguyen_dung(g):
    san_mo(g, 1.95, '#80604f', 6); giao_cam(g, np.linspace(94, 174, 6)); sao_leu(K(g, -.86, .32, 12, 1.06), .80, 1.52); sao_leu(K(g, .84, .50, -14, .90), .80, 1.52, 5)
    go_dong(g, .78, -.98, 2, 1.15, r=.06); do_nghe(g, -.12, -.66); cuon_bat(g, -1.02, -.80); lua_hoi(g, .12, -.12, .42)


# ---------- Sa Lữ ----------
COT_BAT = tuple((x, y, h) for x, h in ((-1.18, .66), (-.42, .84), (.42, .84), (1.18, .66)) for y in (-.52,)) + ((-.72, .12, 1.18), (.72, .12, 1.18))
def bat_rong(g, x, y, k=1.):
    """Bạt rộng thấp chống bằng nhiều cọc, đỉnh nhọn ở hai cọc giữa, dây neo ra bốn phía."""
    o = K(g, x, y, 0, k); [khoi_go(o, (a, b, 0), (a, b, h), .05, i) for i, (a, b, h) in enumerate(COT_BAT)]
    def f(u, w):
        X, Y = (u - .5) * 2.62, -.62 + 1.36 * w; h = .60 - .38 * np.clip((w - .55) / .45, 0, 1) ** 1.3 + 0 * u
        for a, b, H in COT_BAT: h = np.maximum(h, H + .03 - (.95 if H > 1 else .55) * np.hypot(X - a, Y - b) ** .80)
        return np.c_[X, Y, h]
    bat(o, f, doc(7), m=96, n=48, vien=.035); [soi([(np.array([[s * 1.28, b, .60], [s * 1.62, b * 1.25, .02]]), [.016] * 2)], DAY, 'long', o) for s in (-1, 1) for b in (-.52, .40)]
    dung(o, cau([0, .05, .05], [1.05, .45, .06], '#7a4a34'), [-1.15, -.5, -.02], [1.15, .6, .15], .035, 'dathu'); [den_long(o, (s * .42, -.50, .56), .085) for s in (-1, 1)]
def bao_cat(g, goc):
    """Tường bao cát xếp hai lớp so le."""
    d = goc[1] - goc[0]
    for t in (0, 1):
        for i, a in enumerate(goc[:len(goc) - t]): b = a + d / 2 * t; dung(K(g, math.cos(rad(b)) * 1.76, math.sin(rad(b)) * 1.56, b + 90), gon(cau([0, 0, .13 + .21 * t], [.26, .15, .125], ('#c2a071', '#b08f63')[(i + t) % 2]), .012, 9, i), [-.32, -.2, -.04], [.32, .2, .5], .026, 'da')
def chum(g, x, y, k=1.):
    o = K(g, x, y, 0, k); dung(o, to(khoet(.02, gop(.05, cau([0, 0, .24], [.20, .20, .24], '#b5673f'), ong([0, 0, .42], [0, 0, .54], .10, .12, '#b5673f')), cau([0, 0, .55], [.085, .085, .10], '#3a2418')), lambda P: ((np.abs(P[:, 2] - .28) < .03) * .8, '#f0dcb0')), [-.25, -.25, -.03], [.25, .25, .6], .018, 'da_tang')
def gieng(g, x, y, k=1.):
    o = K(g, x, y, 0, k); [da(o, (math.cos(a) * .32, math.sin(a) * .29, .10), .13, i) for i, a in enumerate(np.linspace(0, 6.283, 10)[:-1])]; dung(o, ong([0, 0, .02], [0, 0, .13], .26, .26, '#3fc0c0'), [-.3, -.3, -.02], [.3, .3, .2], .02, 'vo'); DIEM['sang'].append((o, (0, 0, .2), .35))
def sa_lu(g):
    san_mo(g, 1.95, '#927650', 6, co_=False); bao_cat(g, np.linspace(2, 178, 13)); bat_rong(g, 0, .42, .98)
    bep_nuc(g, .10, -.72); chua_thuong(g, 1.28, -.86); gieng(g, -.88, -.84, .95); chum(g, -1.42, -.48, 1.05); chum(g, -1.62, -.20, .85); chum(g, -1.36, -.80, .7); co_to(g, 0, 1.22, 2.25, 1, .92)
def sa_lu_dung(g):
    san_mo(g, 1.95, '#927650', 6, co_=False); bao_cat(g, np.linspace(92, 178, 7)); o = K(g, 0, .42, 0, .98); [khoi_go(o, (a, b, 0), (a, b, h), .05, i) for i, (a, b, h) in enumerate(COT_BAT)]; coc(o, (-.80, .12, 1.12), (.80, .12, 1.12), .04, M['go'][1])
    [dung(K(g, x, y, z), gon(cau([0, 0, .13], [.26, .15, .125], '#c2a071'), .012, 9, i), [-.32, -.2, -.04], [.32, .2, .3], .026, 'da') for i, (x, y, z) in enumerate(((1.22, -.72, 10), (.92, -.94, -14), (1.40, -.98, 24)))]
    chum(g, -1.40, -.42); do_nghe(g, -.10, -.80); cuon_bat(g, -1.02, -.90); lua_hoi(g, .30, -.42, .42)


for p in CAC_PHE:
    them(f'doanh_trai_{p}', 5.0, .80, globals()[p], px=80); them(f'doanh_trai_dung_{p}', 5.0, .80, globals()[f'{p}_dung'], px=80)


def goi(vao, ra):
    from PIL import Image
    from goi_vat import mep, PHE as MAU_PHE
    from goi_ban_do import PX, nhuom_dem, tam as tam_
    hinh, den, diem = {}, {}, {}
    for t_ in TRAI:
        for p, c in MAU_PHE.items():
            k = f'{t_}_{p}'; t = json.load(open(f'{vao}/{k}.json')); w = round(t['khung'] * PX / 4) * 4; bp = t['khung'] * PX / 2
            hinh[k] = (nhuom_dem(mep(Image.open(f'{vao}/{k}.png').convert('RGBA'), .12), Image.open(f'{vao}/{k}_mau.png'), c).resize((w, w), 3), t['neo'])
            den[k] = (Image.open(f'{vao}/{k}_den.png').convert('RGB').resize((w // 2, w // 2), 3), t['neo'])
            diem[k] = {q: [[round(v * bp, 1) for v in d] for d in t[q]] for q in ('lua', 'khoi', 'sang', 'co') if q in t}
    tam_('doanh_trai', hinh, f'{ra}/canh', 'RGBA', 90, 2); tam_('doanh_trai_den', den, f'{ra}/canh', 'RGB', 82, 1)
    with open(f'{ra}/canh/doanh_trai_diem.json', 'w') as f: json.dump(diem, f, separators=(',', ':'))


if __name__ == '__main__': goi(*sys.argv[1:])
