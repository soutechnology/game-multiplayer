"""Toàn bộ biểu tượng, vật phẩm, vũ khí trong game, nặn và dựng bằng Blender.

  python bieu_tuong.py <thư mục ra> [mã ...]           hình thật 384 điểm ảnh
  THO=1 python bieu_tuong.py <thư mục ra> [mã ...]     bản nháp, nhanh

Rồi chạy: python goi.py <thư mục ra> để đưa vào assets/bieu_tuong.
"""
import os
import sys
import time
from pathlib import Path
from vat import *

B = {}
def bt(f):
    B[f.__name__] = f
    return f


# ================================================================== Tài nguyên và vật phẩm
@bt
def luong():  # đùi thú nướng trên xương, kèm quả mọng
    f = xoay(gop(bong((-.1, .08, 0), (.62, .52, .44)), que((.2, 0, 0), (.62, -.06, 0), .32, .16), k=.2), -38)
    nan(san(f, .02, 6), 'thit', truc=(1, -1, 0), res=130)
    f = xoay(gop(que((.55, -.06, 0), (1.12, -.06, 0), .1, .085), bong((1.18, .05, .02), .14), bong((1.18, -.17, .02), .14), k=.06), -38)
    nan(f, 'xuong', truc=(1, -1, 0))
    for y in (-.2, .05, .3):
        nan(xoay(cong([(y - .06, -.40 if y < .2 else -.3, .30), (y, .02, .47), (y + .05, .42 if y < .2 else .30, .24)], .03), -38), 'go_sam')
    for x, y, z, r in ((-.62, -.55, .3, .24), (-.22, -.72, .36, .23), (-.44, -.86, .1, .2)):
        nan(bong((x, y, z), r), 'mong', res=60)
    la_cay((-.58, -.38), 158, .42, .15, z=.38)


@bt
def go():  # ba khúc gỗ bó dây
    for x, y, z, s in ((-.36, -.34, 0, 1), (.38, -.38, .02, 2), (.0, .28, .04, 3)):
        a, b = V(x - .34, y - .06, z + .75), V(x + .34, y + .22, z - .75)
        nan(khoi_go(a, b, .37, s), 'go_sam', truc=tuple(b - a), res=130)
        t = (b - a) / np.linalg.norm(b - a)
        nan(dia(a, .30, .03, .015, t), 'loi_go')
        for r in (.1, .19):
            nan(vong(a - t * .035, r, .014, t), 'go', res=70)
    q = [(-.78, -.42), (-.36, -.80), (.42, -.84), (.82, -.42), (.42, .34), (.02, .72), (-.40, .34), (-.78, -.42)]
    for d in (-.05, .06):
        nan(cong([(x + d * .4, y + d * .4 + .06, .12 + d) for x, y in q], .045, 90), 'day', res=140)


def khoi_go(a, b, r, s):
    """Khúc gỗ còn vỏ, hai đầu cắt phẳng."""
    t = (b - a) / np.linalg.norm(b - a)
    u = np.cross(t, V(0, 1, 0)); u /= np.linalg.norm(u)
    w = np.cross(t, u)
    f = dia((a + b) / 2, r, float(np.linalg.norm(b - a)) / 2, .03, t)
    def g(p):
        q = p - a
        k = np.arctan2(q @ w, q @ u)
        return (f(p) + .02 * np.sin(k * 13 + 2 * nhieu(p * 3, s)) + .015 * nhieu(p * 8, s)) * .75
    return g


@bt
def da():  # tảng đá vỡ góc cạnh
    nan(tang((-.2, .2, -.1), (.66, .74, .55), 4, 14), 'da', res=130)
    nan(tang((.46, -.28, .2), (.5, .5, .46), 8, 13), 'da', res=120)
    nan(tang((-.48, -.52, .36), (.42, .34, .36), 12, 12), 'da', res=100)
    nan(tang((.12, -.72, .52), (.22, .17, .2), 5, 10), 'da_am', res=70)


@bt
def quang():  # mảnh đá lửa đen bóng, lòng nứt đỏ rực
    for x, y, a, d, r, s in ((-.42, -.55, 108, 1.15, .27, 3), (.46, -.55, 68, 1.12, .27, 5), (0, -.62, 90, 1.62, .36, 7)):
        q = [(0, -r * .8), (d * .3, -r), (d * .72, -r * .7), (d, r * .1), (d * .66, r * .85), (d * .25, r), (0, r * .75)]
        z = .28 if s == 7 else 0
        nan(luoi([(x + u, y + w) for u, w in quay(q, a)], .24, z, .75, s), 'lua_da', res=140)
    for q, r in (([(-.03, -.5, .55), (.05, -.2, .56), (-.05, .1, .54), (.04, .42, .5), (0, .7, .42)], .036), ([(.05, -.2, .56), (.2, -.02, .5)], .028), ([(-.05, .1, .54), (-.17, .28, .47)], .026)):
        nan(cong(q, [r, r * .9, r * .3]), 'sang_lua')
    nan(gop(*[tang((x, -.72, z), r, i, 9) for i, (x, z, r) in enumerate(((-.62, .3, .2), (-.2, .55, .22), (.28, .55, .2), (.66, .28, .18)))]), 'da_sam')


# Vật liệu theo loại đất, dùng luyện quân đặc biệt.
@bt
def nhua_cay():  # giọt nhựa hổ phách lớn chảy khỏi khúc gỗ
    nan(khoi_go(V(-.95, .52, -.1), V(.95, .78, -.1), .34, 2), 'go_sam', truc=(1, .1, 0), res=130)
    f = gop(que((0, .62, .24), (0, .12, .26), .20, .26), bong((0, -.34, .24), (.52, .56, .42)), que((-.52, .55, .22), (-.54, .16, .24), .11, .15), bong((-.54, .06, .24), .17), que((.52, .66, .22), (.56, .28, .24), .10, .13), bong((.56, .20, .24), .15), k=.14)
    nan(f, 'ho_phach', res=140)


@bt
def da_phien():  # chồng đá phiến mỏng tách lớp
    for i, (x, y, a, w) in enumerate(((.04, -.66, 3, .92), (-.08, -.36, -7, .84), (.10, -.06, 6, .80), (-.04, .24, -4, .70), (.08, .52, 9, .56))):
        r = np.random.RandomState(i + 3)
        q = [(-w, -.11), (-w * .5, -.14 - r.rand() * .03), (w * .4, -.13), (w, -.10 + r.rand() * .05), (w * .93, .11), (w * .2, .14), (-w * .7, .12)]
        nan(san(tam([(x + u, y + v) for u, v in quay(q, a)], .34 - i * .03, .06 * (i % 2), .03), .02, 5, i), 'da_phien', truc=(1, 0, 0), res=130)


@bt
def go_noi():  # khúc gỗ nổi bạc trắng trơ cành
    a, b = V(-.92, -.46, 0), V(.82, .30, 0)
    nan(khoi_go(a, b, .30, 5), 'go_bac', truc=tuple(b - a), res=140)
    for g, d, r in (((-.30, -.12, .08), (-.52, .62, .1), .13), ((.18, .10, .08), (.16, .78, .12), .14), ((.36, .04, .1), (.98, -.38, .16), .12)):
        nan(cong([g, ((g[0] + d[0]) / 2 + .06, (g[1] + d[1]) / 2, .14), d], [r, r * .75, r * .3]), 'go_bac', truc=(d[0] - g[0], d[1] - g[1], 0), res=100)
    nan(cong([(-1.05, -.78, .3), (-.6, -.66, .34), (-.2, -.80, .34), (.25, -.66, .34), (.7, -.80, .34), (1.05, -.70, .3)], [.05, .10, .10, .10, .10, .05]), 'nuoc', res=130)


@bt
def sung_thu():  # cặp sừng cong buộc dây da
    for s in (-1, 1):
        sung([(s * .10, -.70, .04 * s), (s * .62, -.42, .06 * s), (s * .86, .22, .06), (s * .50, .92, .1)], .27, 'xuong')
    nan(gop(*[vong((0, -.62 + i * .10, .02), .27, .055, (.05, 1, 0)) for i in range(3)]), 'day_do', res=120)


@bt
def cat_min():  # giỏ cát mịn đầy vun
    nan(gop(bong((0, .10, 0), (.74, .30, .66)), que((0, .10, 0), (0, .82, 0), .60, .03), k=.12), 'cat', res=130)
    f = khoet(que((0, -.78, 0), (0, .12, 0), .56, .84), que((0, -.5, 0), (0, .5, 0), .5, .82))
    nan(san(f, .012, 9), 'da_sang', res=140)
    nan(gop(*[vong((0, y, 0), r, .055, (0, 1, 0)) for y, r in ((.12, .84), (-.30, .72), (-.70, .60))]), 'day', res=130)
    nan(gop(*[bong((x, -.82, z), r) for x, z, r in ((-.78, .3, .11), (.74, .34, .13), (.92, .2, .08))]), 'cat', res=70)


@bt
def bun_den():  # bát đất đầy bùn đen bóng đang sủi
    nan(san(khoet(bong((0, .02, 0), (.92, .80, .80)), hop((0, .72, 0), (2, .70, 2), .01)), .012, 5), 'dat', res=140)
    f = gop(bong((0, .10, 0), (.84, .42, .72)), bong((-.30, .42, .1), (.30, .26, .3)), bong((.28, .36, .16), (.24, .20, .24)), bong((.02, .54, -.1), (.22, .20, .22)), que((-.46, .04, .62), (-.50, -.40, .60), .15, .17), que((.10, .04, .74), (.12, -.22, .76), .13, .15), k=.08)
    nan(f, 'bun', res=150)
    nan(gop(*[bong((x, y, z), r) for x, y, z, r in ((-.72, .70, .1, .10), (.62, .74, .1, .13), (.30, .92, 0, .08))]), 'bun', res=80)


@bt
def san_ho_nhon():  # bụi san hô đỏ nhọn như chông
    for x, y, a, d, r, z in ((-.10, -.60, 146, 1.0, .15, -.05), (.10, -.60, 34, 1.0, .15, -.05), (-.08, -.60, 118, 1.34, .18, .05), (.08, -.60, 62, 1.34, .18, .05), (0, -.62, 91, 1.62, .21, .18)):
        t = V(math.cos(math.radians(a)), math.sin(math.radians(a)), 0); g = V(x, y, z)
        nan(que(g, g + t * d, r, .012), 'san_ho', truc=tuple(t), res=110)
        for k, s in ((.36, 1), (.56, -1)):
            u = V(math.cos(math.radians(a + s * 48)), math.sin(math.radians(a + s * 48)), .3)
            nan(que(g + t * d * k, g + t * d * k + u * d * .27, r * .52, .01), 'san_ho', truc=tuple(u), res=70)
    nan(gop(*[tang((x, -.72, z), r, i + 2, 11) for i, (x, z, r) in enumerate(((-.42, .2, .25), (.02, .36, .28), (.44, .2, .24)))]), 'da_am')


@bt
def xuong_ca():  # bộ xương cá: đầu, sống lưng, xương sườn, đuôi
    nan(xoay(cong([(-.86, 0, 0), (0, .05, 0), (.5, 0, 0)], .085), 24), 'xuong', truc=(1, .4, 0), res=130)
    for x, d in ((-.56, .30), (-.30, .43), (-.04, .52), (.22, .52)):
        nan(xoay(cong([(x - .16, d, .05), (x + .02, d * .55, .1), (x + .06, 0, .02), (x + .02, -d * .55, .1), (x - .16, -d, .05)], [.02, .06, .075, .06, .02]), 24), 'xuong', truc=(0, 1, 0), res=110)
    f = khoet(gop(bong((.70, .02, 0), (.40, .38, .28)), que((.70, .0, 0), (1.06, -.04, 0), .26, .10), k=.1), bong((.74, .12, .30), (.12, .12, .16)), que((.80, -.16, .3), (1.25, -.12, .3), .035, .06), k=.02)
    nan(xoay(f, 24), 'xuong', truc=(1, 0, 0), res=140)
    nan(xoay(bong((.74, .12, .17), .085), 24), 'sang_ngoc', res=50)
    for s in (-1, 1):
        nan(xoay(cong([(-.82, 0, 0), (-1.0, s * .20, .02), (-1.18, s * .46, .02)], [.09, .09, .015]), 24), 'xuong', truc=(-1, s, 0), res=80)


@bt
def muoi_co():  # tinh thể muối cổ xanh ngọc
    for x, y, a, d, r, z in ((-.35, -.5, 122, .95, .17, 0), (.38, -.5, 56, 1.0, .18, 0), (0, -.55, 90, 1.5, .25, .15), (-.18, -.55, 104, .8, .14, .4), (.24, -.55, 74, .72, .14, .4)):
        t = V(math.cos(math.radians(a)), math.sin(math.radians(a)), 0)
        g = V(x, y, z)
        h = lang_tru(g, t, d, r)
        nan(h, 'tinh_the', res=100)
    nan(gop(*[tang((x, -.62, z), r, i + 3, 11) for i, (x, z, r) in enumerate(((-.5, .2, .3), (0, .42, .34), (.5, .2, .3)))]), 'da_sam')


def lang_tru(g, t, d, r, n=6):
    """Tinh thể sáu cạnh vót nhọn."""
    u = np.cross(t, V(0, 0, 1)); w = np.cross(u, t)
    ds = [(math.cos(i * math.tau / n), math.sin(i * math.tau / n)) for i in range(n)]
    def f(p):
        q = p - g
        x, y, h = q @ u, q @ w, q @ t
        k = np.max([x * a + y * b for a, b in ds], 0)
        return np.maximum(np.maximum(k - r, -h), (k - r * 1.0) * .75 + (h - d * .72) * .62)
    return f


@bt
def lua_thieng():  # viên ngọc lửa đỏ cam nhiều cạnh, ngọn lửa bốc trên đỉnh
    ngon_lua((.0, .30, .05), .95)
    for x, y, a, d, r, z in ((-.30, -.62, 112, .92, .25, .05), (.32, -.62, 68, .90, .25, .05), (0, -.82, 90, 1.42, .44, .3)):
        t = V(math.cos(math.radians(a)), math.sin(math.radians(a)), 0)
        nan(lang_tru(V(x, y, z), t, d, r), 'san_ho', res=120)
    nan(gop(*[tang((x, -.80, z), r, i + 2, 11) for i, (x, z, r) in enumerate(((-.56, .3, .25), (0, .62, .22), (.56, .3, .25)))]), 'da_sam')


@bt
def suc_ben():  # bầu nước xanh ngọc đeo dây
    f = gop(bong((0, -.36, 0), (.6, .56, .54)), bong((0, .34, 0), (.34, .33, .32)), que((0, .5, 0), (0, .74, 0), .16, .13), k=.22)
    nan(san(f, .012, 4), 'da_thu', res=130)
    nan(que((0, .76, 0), (0, .96, 0), .13, .16), 'go_sam')
    nan(gop(*[vong((0, .1 + i * .06, 0), .30, .042, (0, 1, .06)) for i in range(3)]), 'day', res=120)
    nan(gop(*[doi(gop(bong((0, 0, 0), 1), que((0, .3, 0), (0, 1.9, 0), .82, .02), k=.3), 0, -.45, .45, .23)]), 'sang_ngoc')
    nan(cong([(-.3, .13, .1), (-.72, .3, .1), (-.66, .8, 0), (-.1, 1.0, 0)], .038), 'day', res=130)
    nga((.32, .06), -62, .42, .075, -.3, .2)
    nga((.42, .12), -42, .36, .065, -.3, .12)


@bt
def kho_do():  # rương xương thú đầy của quý
    nan(san(hop((0, -.5, 0), (.86, .36, .5), .07), .015, 7), 'go', res=130)
    nap = lambda R, w: doi(xoay(khoet(giao_khoi(dia((0, 0, 0), R, w, .05, (1, 0, 0)), hop((0, .5, 0), (1, .5, 1), .02)), dia((0, -.04, 0), R - .12, w - .1 if w > .5 else 0.01, .02, (1, 0, 0))), -62, truc='x'), 0, .26, -.42)
    nan(san(nap(.52, .86), .015, 7), 'go', res=130)
    for x in (-.64, .64):
        nan(hop((x, -.5, .03), (.11, .4, .54), .05), 'xuong', truc=(0, 1, 0))
        nan(doi(nap(.57, .11), x), 'xuong')
    nan(bong((0, -.22, 0), (.72, .28, .42)), 'vang')
    r = np.random.default_rng(4)
    for i in range(20):
        x, z = r.uniform(-.6, .6), r.uniform(-.2, .38)
        nan(bong((x, .0 + .14 * (1 - abs(x)) - z * .22, z), r.uniform(.12, .17)), ('vang', 'mong', 'vang', 'tinh_the', 'sang_vang')[i % 5], res=42)
    so_thu((0, -.42, .5), .52, 'sang_lua')


@bt
def diem_trieu():  # vỏ ốc cổ xoắn, lòng sáng ngọc
    t = np.linspace(0, 1, 64)
    a = 1.1 + t * 13.5
    e = np.exp(-t * 2.3)
    q = np.c_[np.cos(a) * .62 * e, np.sin(a) * .62 * e, .3 * (1 - e)]
    f = gop(*[que(q[i], q[i + 1], .37 * e[i], .37 * e[i + 1]) for i in range(63)])
    nan(lambda p: (f(p) + .016 * np.sin(np.arctan2(p[:, 1], p[:, 0]) * 26)) * .8, 'xuong', res=140)
    k = np.c_[np.cos(a) * .80 * e, np.sin(a) * .80 * e, .3 * (1 - e) + .31 * e]
    nan(gop(*[que(k[i], k[i + 1], .06 * e[i] + .018, .06 * e[i + 1] + .018) for i in range(63)]), 'sang_ngoc', res=140)
    nan(xoay(bong((.62, 0, .05), (.3, .1, .3)), math.degrees(1.1)), 'mai')


# ================================================================== Lệnh quân
def riu(a, lat=1, z=0, seed=3):
    """Rìu đá lửa quá khổ, cán chéo góc a. lat: lưỡi xòe về bên trái (1) hay bên phải (-1) của cán."""
    t = V(math.cos(math.radians(a)), math.sin(math.radians(a)), 0)
    o = V(0, 0, z)
    can(o - t * 1.2, o + t * 1.0, .09, 'go', seed)
    q = [(.36, -.3), (.68, -.3), (.74, .14), (1.2, .4), (1.04, .7), (.6, .86), (.12, .78), (-.22, .5), (.3, .18)]
    nan(luoi(quay([(x, y * lat) for x, y in q], a), .15, z, .5, seed), 'luoi_da', res=140)
    quan_day(o + t * .34, o + t * .74, .13, 4, .055, 'day_do')
    nga(t[:2] * .96, a, .3, .1, 0, z)


@bt
def tan_cong():
    riu(124, 1, -.14, 5)
    riu(56, -1, .16, 3)


@bt
def phong_thu():  # khiên da gắn sọ sừng
    khien((0, 0, 0), .84, 'vai_xanh', 'go_sam')
    for s in (-1, 1):
        sung([(s * .2, .24, .42), (s * .52, .34, .5), (s * .74, .66, .46), (s * .62, 1.0, .4)], .16)
    so_thu((0, .0, .38), .95)


@bt
def toc_do():  # bàn chân lông thú mọc cánh
    nan(san(gop(que((-.12, .6, 0), (-.1, -.3, 0), .27, .24), bong((-.06, -.5, .02), (.32, .26, .27)), que((0, -.52, .04), (.56, -.60, .08), .24, .2), k=.14), .02, 7), 'da_thu', res=130)
    nan(san(gop(vong((-.12, .6, 0), .25, .15, (0, 1, 0)), vong((-.12, .46, 0), .25, .1, (0, 1, 0)), k=.05), .07, 13), 'da_sang', res=130)
    nan(hop((.17, -.80, .04), (.62, .07, .29), .05), 'go_sam')
    nan(gop(cong([(-.38, -.1, .1), (-.1, -.2, .29), (.16, -.32, .22)], .036), cong([(-.38, -.28, .1), (-.06, -.1, .29), (.12, -.0, .16)], .036)), 'day')
    for x in (.42, .58, .72):
        nga((x, -.60), -28, .24, .06, -.2, .24)
    for i, (a, d) in enumerate(((172, .74), (154, .92), (137, 1.0))):
        ong_long((-.26, -.06 + i * .1), a, d, .17, 'son_xanh' if i % 2 else 'vai_trang', .12 - i * .07)


@bt
def hanh_quan():  # cờ xung trận trên ngọn giáo
    giao((-.62, -1.1, 0), (-.34, .62, 0), .06, .58, .21)
    q = [(-.42, .5), (.95, .62), (.62, .24), (.9, -.2), (-.52, -.24)]
    nan(tam(q, .035, .06, .02, lambda x, y: .1 * np.sin((x + .4) * 5.2)), 'vai_do', res=140)
    q = [(-.14, .3), (.08, .32), (.34, .14), (.05, -.08), (-.17, -.08), (.07, .12)]
    for d in (0, .3):
        nan(tam([(x + d, y) for x, y in q], .05, .09, .015, lambda x, y: .1 * np.sin((x + .4) * 5.2)), 'vang', res=100)
    for y in (.44, .14, -.18):
        nan(vong((-.36 + (y - .5) * .16, y, 0), .095, .035, (0, 1, 0)), 'day', res=50)
    ong_long((-.42, -.34), -112, .5, .1, 'vai_xanh', .1)
    ong_long((-.42, -.34), -80, .46, .1, 'vai_trang', .14)


@bt
def do_tham():  # mặt nạ cú rình, mắt cháy
    f = guong(gop(bong((0, .02, 0), (.72, .62, .34)), que((.2, .4, .05), (.74, .82, 0), .2, .05), k=.16))
    ho = guong(xoay(bong((.33, .06, .34), (.25, .25, .22)), 0))
    nan(san(khoet(f, ho, k=.05), .015, 6), 'go', truc=(0, 1, 0), res=130)
    nan(guong(vong((.33, .06, .30), .27, .055)), 'xuong', res=120)
    nan(guong(bong((.33, .06, .13), (.24, .24, .12))), 'sang_vang')
    nan(guong(bong((.31, .06, .25), (.07, .17, .06))), 'den', res=70)
    nan(cong([(0, -.02, .36), (0, -.24, .52), (0, -.46, .40)], [.13, .12, .01]), 'xuong')
    for s in (-1, 1):
        for i in range(3):
            ong_long((s * (.18 + i * .2), -.42 + i * .13), -90 + s * (12 + i * 20), .56 - i * .04, .12, ('vai_xanh', 'vai_trang', 'son_xanh')[i], .02 - i * .04)
    nan(guong(cong([(.05, .3, .33), (.36, .44, .26), (.66, .62, .1)], [.045, .05, .02])), 'son_do')


@bt
def kham_pha():  # đuốc xua mây
    giao_duoc((0, -.1, .1), 1)
    dam_may((-.52, -.62, .3), .48, 'may')
    dam_may((.56, -.42, .02), .46, 'may_toi')


def giao_duoc(c, s):
    x, y, z = c
    can((x + .22, y - .98, z), (x - .02, y + .1, z), .1, 'go')
    nan(san(gop(que((x + .02, y - .12, z), (x - .04, y + .2, z), .16, .24)), .03, 9), 'da_thu')
    quan_day((x + .03, y - .18, z), (x - .02, y + .1, z), .19, 4, .04)
    ngon_lua((x - .05, y + .28, z), .9 * s)


@bt
def hoi_quan():  # mũi tên xương quay về lều
    q = [(-.16, -.78, .12), (.5, -.72, .16), (.82, -.2, .12), (.62, .4, .1), (.06, .56, .1)]
    nan(cong(q, .12, 40), 'son_do', res=130)
    nan(tam([(-.42, .56), (.12, .94), (.12, .18)], .11, .1, .05), 'son_do')
    f = que((-.4, -.72, 0), (-.4, .2, 0), .5, .06)
    nan(san(khoet(f, que((-.4, -.8, .5), (-.38, -.36, .3), .19, .04), hop((-.4, -1.2, 0), (1, .48, 1), .01), k=.02), .015, 6), 'da_sang', res=120)
    nan(bong((-.4, -.62, .1), (.2, .28, .24)), 'sang_lua')
    for s in (-1, 1):
        nan(que((-.4 - s * .06, .06, .04), (-.4 + s * .13, .44, 0), .04, .03), 'go_sam')
    nan(vong((-.4, .12, 0), .12, .035, (0, 1, 0)), 'day')


@bt
def dau_hang():  # cờ trắng rách trên giáo gãy
    can((-.5, -1.05, 0), (-.42, .78, 0), .075, 'go_sam')
    for i in range(4):
        nan(que((-.45 + i * .03, .7, .02), (-.5 + i * .06, .98 - (i % 2) * .1, .02 * i), .035, .005), 'loi_go', res=50)
    q = [(-.44, .66), (.2, .7), (.86, .56), (.72, .2), (.92, -.06), (.64, -.1), (.6, -.4), (.34, -.12), (.12, -.44), (-.1, -.16), (-.44, -.3)]
    nan(tam(q, .035, .05, .02, lambda x, y: .1 * np.sin((x + .5) * 5)), 'vai_trang', res=140)
    for y in (.56, .16, -.2):
        nan(vong((-.44, y, 0), .105, .035, (0, 1, .2)), 'day', res=50)
    nan(tang((-.5, -.95, 0), (.42, .24, .34), 3), 'da_sam')


# ================================================================== Trại và người
@bt
def xay_dung():  # búa đá khổng lồ
    can((-.62, -1.0, 0), (.42, .62, 0), .09)
    f = xoay(tang((.4, .55, .02), (.72, .46, .46), 6, 16), -32, (.4, .55, 0))
    nan(f, 'da', res=140)
    t = V(math.cos(math.radians(58)), math.sin(math.radians(58)), 0)
    n = V(-t[1], t[0], 0)
    for d in (-.14, .0, .14):
        c = V(.4, .55, .02) - n * d * .9
        nan(vong(c, .46, .05, n), 'day', res=110)
    quan_day((-.5, -.8, 0), (-.28, -.46, 0), .09, 5, .035, 'day_do')


@bt
def tho_xay():  # búa đá bắt chéo rìu đẽo
    can((.75, -.95, -.12), (-.5, .55, -.12), .08, 'go_sam', 2)
    q = [(-.98, .52), (-.62, .95), (-.3, .86), (-.16, .56), (-.42, .3), (-.62, .28), (-.78, .16), (-1.04, .22)]
    nan(luoi(q, .13, -.12, .5, 4), 'luoi_da', res=130)
    quan_day((-.3, .32, -.12), (-.6, .68, -.12), .1, 5, .04)
    can((-.75, -.95, .14), (.5, .55, .14), .08)
    nan(xoay(tang((.52, .56, .14), (.54, .33, .33), 6, 15), -40, (.52, .56, 0)), 'da', res=130)
    t = V(math.cos(math.radians(50)), math.sin(math.radians(50)), 0)
    n = V(-t[1], t[0], 0)
    for d in (-.09, .07):
        nan(vong(V(.52, .56, .14) + n * d, .335, .042, n), 'day_do', res=100)


@bt
def nang_cap():  # mũi tên lên, khắc sáng
    for y, m in ((-.36, 'go'), (.3, 'vang')):
        q = [(0, y + .62), (.86, y - .1), (.86, y - .46), (0, y + .2), (-.86, y - .46), (-.86, y - .1)]
        nan(san(tam(q, .17, .1 if y > 0 else 0, .07), .012, 7), m, res=130)
        if y < 0:
            nan(guong(cong([(0, y + .41, .18), (.4, y + .07, .18), (.76, y - .23, .18)], .035)), 'sang_vang')
    for s in (-1, 1):
        nga((s * .8, -.62), 90 + s * -158, .36, .09, .3 * -s, .05)


@bt
def cai_dat():  # bánh đá răng nanh
    nan(san(khoet(dia((0, 0, 0), .66, .17, .06), dia((0, 0, 0), .27, .5, .02)), .02, 6), 'da', res=130)
    for i in range(8):
        a = i * 45 + 22.5
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
        nan(san(xoay(hop((.76, 0, 0), (.2, .16, .16), .05), a), .015, 7), 'da', res=60)
    nan(vong((0, 0, .17), .47, .045), 'sang_ngoc', res=130)
    nan(vong((0, 0, .15), .29, .07), 'xuong', res=110)


@bt
def khoa():  # khóa gỗ quai xương
    nan(cong([(-.42, -.1, 0), (-.46, .5, 0), (0, .98, 0), (.46, .5, 0), (.42, -.1, 0)], .115, 50), 'xuong', truc=(0, 1, 0), res=120)
    nan(san(hop((0, -.4, 0), (.7, .54, .32), .13), .02, 6), 'go', res=130)
    for x in (-.48, .48):
        nan(hop((x, -.4, .02), (.085, .57, .345), .05), 'da_sam')
    nan(vong((0, -.34, .33), .2, .05), 'xuong')
    nan(gop(bong((0, -.32, .33), (.11, .11, .05)), que((0, -.36, .33), (0, -.6, .33), .045, .075)), 'sang_lua')


@bt
def dong():  # hai khúc xương bắt chéo
    for a, z in ((45, -.08), (-45, .1)):
        t = V(math.cos(math.radians(a)), math.sin(math.radians(a)), 0)
        n = V(-t[1], t[0], 0)
        o = V(0, 0, z)
        f = gop(que(o - t * .82, o + t * .82, .155), *[bong(o + t * s * .92 + n * k * .16, .2) for s in (-1, 1) for k in (-1, 1)], k=.12)
        nan(san(f, .01, 5), 'son_do', truc=tuple(t), res=130)


@bt
def thoi_gian():  # mặt đá khắc giờ, hai kim ngà
    nan(san(dia((0, 0, 0), .92, .15, .07), .02, 5), 'da_sam', res=140)
    nan(san(vong((0, 0, .1), .86, .1), .015, 8), 'go', res=140)
    for i in range(12):
        a = math.radians(i * 30)
        r = .62
        nan(bong((math.sin(a) * r, math.cos(a) * r, .15), .085 if i % 3 == 0 else .042), 'sang_vang' if i % 3 == 0 else 'xuong', res=40)
    nan(que((0, 0, .27), (0, .5, .27), .075, .02), 'xuong', truc=(0, 1, 0))
    nan(que((0, 0, .24), (.36, -.2, .24), .085, .03), 'xuong')
    nan(bong((0, 0, .27), (.13, .13, .1)), 'sang_lua')


@bt
def kinh_nghiem():  # bùa ngôi sao nanh thú
    for i in range(8):
        a = 90 + i * 45
        r = math.radians(a)
        dai = .62 if i % 2 == 0 else .42
        nga((math.cos(r) * .36, math.sin(r) * .36), a, dai, .14 if i % 2 == 0 else .1, 0, 0 if i % 2 == 0 else -.08, 'xuong' if i % 2 == 0 else 'vang')
    nan(san(dia((0, 0, .06), .42, .14, .06), .01, 6), 'go_sam')
    nan(vong((0, 0, .16), .36, .065), 'day', res=110)
    nan(bong((0, 0, .15), (.24, .24, .16)), 'sang_ngoc')


@bt
def trum():  # sọ trùm có sừng lớn, mắt đỏ rực
    for s in (-1, 1):
        sung([(s * .28, .42, -.05), (s * .74, .5, .02), (s * 1.02, .86, .08), (s * .82, 1.3, .12)], .23)
        nga((s * .44, -.12), -90 + s * 52, .36, .09, .4 * s, .05)
    so_thu((0, 0, 0), 1.15, 'sang_lua')
    nan(doi(gop(que((0, .30, .42), (0, .58, .22), .05), guong(que((.1, .42, .39), (.16, .58, .22), .03))), 0, .06, .03, 1.0), 'son_do')


@bt
def tuong():  # mũ thủ lĩnh sọ thú, lông vũ
    for i, a in enumerate((150, 126, 104, 76, 54, 30)):
        ong_long((.2 * math.cos(math.radians(a)), .36 + .1 * math.sin(math.radians(a))), a, .82, .16, ('son_do', 'vang', 'son_xanh')[min(i, 5 - i)], -.25 - .01 * i)
    for s in (-1, 1):
        sung([(s * .34, .18, 0), (s * .8, .16, .05), (s * 1.06, .5, .1), (s * .94, .92, .1)], .15)
    f = khoet(bong((0, .1, 0), (.56, .56, .52)), hop((0, -.72, 0), (1, .6, 1), .02))
    nan(san(f, .02, 6), 'da_thu', res=120)
    so_thu((0, -.12, .32), .85)
    nan(cong([(-.52, -.12, .1), (-.3, -.10, .45), (0, -.0, .55), (.3, -.10, .45), (.52, -.12, .1)], .05), 'day')


@bt
def trai():  # lều thủ lĩnh ngà lớn
    f = que((0, -.62, 0), (0, .62, 0), .74, .08)
    nan(san(khoet(f, que((0, -.9, .75), (0, -.12, .42), .32, .04), hop((0, -1.35, 0), (2, .62, 2), .01), k=.02), .025, 5), 'da_sang', res=130)
    nan(giao_khoi(que((0, -.62, 0), (0, .62, 0), .765, .105), hop((0, -.03, 0), (2, .075, 2), .01)), 'son_xanh', res=130)
    nan(bong((0, -.52, .3), (.3, .36, .34)), 'sang_lua')
    for a in (-24, 4, 28):
        t = V(math.sin(math.radians(a)), math.cos(math.radians(a)), .1)
        nan(que(V(0, .5, 0), V(0, .5, 0) + t * .56, .05, .035), 'go_sam', truc=tuple(t))
    quan_day((0, .52, 0), (0, .68, 0), .13, 3, .045, 'day_do')
    for s in (-1, 1):
        nan(cong([(s * .84, -.74, .3), (s * 1.06, -.1, .32), (s * .86, .42, .34), (s * .52, .66, .36)], [.14, .125, .08, .01]), 'xuong', truc=(0, 1, 0), res=130)


# ================================================================== Bản đồ, tin, liên minh
@bt
def ban_do():  # bản đồ da thú, dao găm cắm chỗ đánh dấu
    q = [(-.86, .62), (-.4, .7), (.1, .6), (.6, .7), (.92, .6), (.84, .1), (.94, -.3), (.86, -.68), (.3, -.62), (-.2, -.72), (-.6, -.62), (-.94, -.68), (-.84, -.2), (-.94, .2)]
    cz = lambda x, y: .07 * np.sin(x * 4)
    nan(san(tam(q, .04, 0, .03, cz), .008, 9), 'da_sang', res=150)
    ve = lambda ds, r: gop(*[cong([(x, y, float(cz(x, y)) + .045) for x, y in d], r, 30) for d in ds])
    nan(ve([[(-.84, .16), (-.5, .3), (-.2, .06), (.16, .1), (.4, -.3), (.86, -.44)]], .06), 'son_xanh', res=130)
    nan(gop(*[bong((x, y, float(cz(x, y)) + .05), .045) for x, y in ((-.66, -.42), (-.46, -.28), (-.24, -.3), (-.04, -.16), (.1, .14 - .1), (.2, .2))]), 'go_sam', res=130)
    nan(gop(*[khoet(que((x, y - .1, .0), (x, y + .14, .05), .13, .01), hop((x, y - .3, 0), (.3, .2, .3), .01)) for x, y in ((-.6, .44), (-.36, .5), (.62, .02))]), 'la', res=110)
    nan(ve([[(.18, .52), (.52, .18)], [(.18, .18), (.52, .52)]], .055), 'son_do')
    for s in (-1, 1):
        can((-1.0, s * .74, .04), (1.0, s * .74, .04), .1, 'go', s + 3)
        for x in (-.98, .98):
            nan(bong((x, s * .74, .04), .14), 'xuong', res=50)


@bt
def nhiem_vu():  # bảng gỗ khắc dấu đã xong
    nan(san(hop((0, -.05, 0), (.68, .84, .1), .06), .025, 6), 'go', truc=(0, 1, 0), res=140)
    nan(san(tam([(-.52, .56), (.5, .6), (.54, -.68), (.1, -.74), (-.2, -.66), (-.54, -.72)], .035, .12, .02), .006, 9), 'da_sang', res=130)
    for y in (.32, -.42):
        nan(cong([(-.02, y, .17), (.18, y + .02, .17), (.38, y - .01, .17)], .045), 'go_sam', res=60)
        nan(bong((-.28, y, .17), .085), 'son_do', res=50)
    nan(gop(que((-.42, .0, .24), (-.16, -.24, .26), .06, .1), que((-.16, -.24, .26), (.62, .5, .24), .1, .045)), 'sang_loc')
    so_thu((0, .84, .1), .36)
    for s in (-1, 1):
        nan(day_quan((s * .56, .66, 0), (s * .56, .8, 0), .13, 2, .035), 'day')


@bt
def thu():  # tù và ốc gọi hội
    t = np.linspace(0, 1, 40)
    q = np.c_[-.95 + 1.45 * t, -.42 + .1 * np.sin(t * 5) + .55 * t ** 2, 0 * t]
    r = .07 + .43 * t ** 2.1
    f = gop(*[que(q[i], q[i + 1], r[i] + (.02 if i % 6 == 0 else 0), r[i + 1]) for i in range(39)], k=.02)
    f = khoet(f, xoay(bong((.80, .20, .12), (.36, .34, .36)), 18, (.8, .2, 0)), k=.04)
    nan(f, 'xuong', truc=(1, .3, 0), res=150)
    nan(bong((.52, .13, -.02), (.30, .32, .3)), 'son_do')
    for x, y, a in ((.05, .06, 112), (.3, .32, 104), (-.2, -.13, 118)):
        nga((x, y), a, .28, .07, .2, 0)
    nan(cong([(-.6, -.42, .1), (-.42, -.86, .1), (.2, -.72, .12), (.34, -.34, .2)], .038), 'day', res=110)
    nan(gop(day_quan((-.7, -.4, 0), (-.5, -.4, 0), .1, 3, .03), day_quan((.24, -.12, 0), (.32, -.1, 0), .28, 2, .035)), 'day_do', res=110)
    for k in (.34, .54):
        nan(cong([(.66 + k * math.cos(a), .42 + k * math.sin(a), .1) for a in np.linspace(.05, 1.35, 7)], [.02, .055, .06, .055, .02]), 'sang_vang', res=100)


@bt
def lien_minh():  # hai cánh tay nắm chặt
    tay((-.12, -.05, -.12), 214, 'da_nguoi_2', 'vai_xanh')
    tay((.16, .09, .14), 34, 'da_nguoi', 'vai_do')
    nan(cong([(.0, .30, .26), (-.18, .44, .2), (-.40, .40, .04)], [.12, .115, .09]), 'da_nguoi', res=70)


@bt
def hiep_dinh():  # cuộn da buộc dây, dấu tay son
    nan(san(cuon_da(), .01, 7), 'da_sang', truc=(1, .4, 0), res=150)
    nan(gop(*[vong((x, x * .42, 0), .345, .045, (1, .42, 0)) for x in (-.13, 0, .13)]), 'day_do', res=120)
    nan(gop(bong((.02, -.02, .36), (.16, .16, .12))), 'son_do')
    nan(cong([(0, -.1, .34), (-.16, -.44, .3), (-.1, -.78, .16)], [.045, .05, .04]), 'day_do')
    nan(cong([(.04, -.1, .34), (.2, -.36, .32), (.34, -.62, .2)], [.045, .05, .04]), 'day_do')
    nga((-.1, -.72), -92, .3, .08, .1, .16)
    nga((.32, -.58), -64, .3, .08, .1, .2)


def cuon_da():
    t = V(1, .42, 0) / math.hypot(1, .42)
    f = que(-t * .92, t * .92, .27)
    e = [khoet(dia(t * s * .93, .36, .09, .04, t), dia(t * s * 1.03, .17, .07, .02, t)) for s in (-1, 1)]
    return gop(dia((0, 0, 0), .3, .95, .04, t), *e, k=.05)


@bt
def giao_thuong():  # hai mũi tên đổi chiều quanh túi hàng
    f = gop(bong((0, -.12, 0), (.5, .42, .4)), que((0, .16, 0), (0, .4, 0), .15, .3), k=.12)
    nan(san(f, .02, 6), 'da_sang', res=110)
    nan(vong((0, .22, 0), .19, .06, (0, 1, .1)), 'day_do')
    for x, y in ((-.12, .46), (.1, .5), (0, .4)):
        nan(bong((x, y, .06), .11), 'vang', res=40)
    for s, m in ((1, 'son_do'), (-1, 'son_xanh')):
        a = np.linspace(.62, 2.75, 9)
        q = [(s * .86 * math.cos(k), s * .82 * math.sin(k), .12) for k in a]
        nan(cong(q, [.12, .115, .1, .08], 40), m, res=130)
        x, y = s * .86 * math.cos(.5), s * .82 * math.sin(.5)
        g = math.degrees(math.atan2(y, x)) - 76
        nan(tam([(x + u, y + w) for u, w in quay([(-.12, -.32), (.40, 0), (-.12, .32)], g)], .11, .12, .05), m)


@bt
def bang_dua():  # cúp sọ sừng vàng
    nan(san(giao_khoi(khoet(bong((0, .3, 0), (.56, .62, .54)), bong((0, .62, 0), (.44, .5, .42))), hop((0, -.3, 0), (1, .82, 1), .02)), .008, 6), 'vang', res=130)
    nan(gop(que((0, -.24, 0), (0, -.56, 0), .12, .16), k=.04), 'vang')
    nan(vong((0, .5, 0), .5, .06, (0, 1, 0)), 'vang', res=110)
    for s in (-1, 1):
        sung([(s * .42, -.02, 0), (s * .86, .02, .02), (s * 1.04, .42, .02), (s * .86, .88, 0)], .17, 'xuong')
    nan(tang((0, -.78, 0), (.56, .26, .46), 3, 14), 'da_sam')
    ngon_lua((0, .5, 0), .5)
    so_thu((0, .16, .46), .66, 'sang_lua')


@bt
def ben():  # thuyền khoét đầu thú
    f = khoet(bong((0, -.12, 0), (1.05, .5, .42)), bong((0, .12, 0), (.92, .42, .32)), hop((0, .62, 0), (2, .58, 2), .01))
    nan(san(f, .012, 7), 'go', res=150)
    nan(cong([(-1.0, .02, 0), (-1.08, .3, 0), (-.92, .56, 0), (-.72, .5, 0)], [.13, .11, .09, .02]), 'xuong')
    nan(cong([(1.0, .02, 0), (1.12, .3, 0), (1.02, .55, 0)], [.13, .1, .01]), 'xuong')
    can((0, -.3, 0), (.02, 1.05, 0), .055)
    q = [(-.56, .88), (.6, .92), (.7, .2), (-.64, .16)]
    cz = lambda x, y: .2 - .34 * x * x
    nan(tam(q, .03, 0, .02, cz), 'vai_do', res=130)
    nan(giao_khoi(tam([(-.6, .62), (.66, .64), (.68, .44), (-.62, .42)], .045, 0, .01, cz)), 'vai_trang', res=130)
    can((-.68, .9, .08), (.72, .94, .08), .045, 'go_sam', 3)
    for x, s in ((-.8, 1), (-.25, 2), (.35, 3), (.88, 4)):
        nan(bong((x, -.56, .3), (.36, .14, .2)), 'nuoc', res=60)


# ================================================================== Trời đất, bệnh
@bt
def mua_xuan():  # mầm non đẫm nước cổ
    nan(san(bong((0, -.76, 0), (.62, .26, .42)), .05, 6), 'dat_nau')
    nan(cong([(0, -.66, .05), (.03, -.3, .08), (0, .05, .06)], [.09, .07, .06]), 'la')
    la_cay((-.02, -.05), 142, 1.08, .37, 'la', .08)
    la_cay((.02, .0), 40, 1.08, .37, 'la', .1)
    giot((0, .2, .3), .19, 'sang_ngoc')
    nga((-.44, -.7), 118, .3, .08, .2, .2)
    nan(tang((.42, -.72, .24), .2, 5), 'da')


@bt
def mua_ha():  # mặt trời lửa
    for i in range(12):
        a = i * 30 + 15
        r = math.radians(a)
        d = .52 if i % 2 else .36
        nan(cong([(math.cos(r) * .5, math.sin(r) * .5, 0), (math.cos(r + .12) * (.5 + d * .5), math.sin(r + .12) * (.5 + d * .5), 0), (math.cos(r) * (.5 + d), math.sin(r) * (.5 + d), 0)], [.15, .1, .005], 12), 'sang_lua' if i % 2 else 'vang', res=60)
    nan(san(bong((0, 0, .02), (.58, .58, .36)), .02, 5), 'vang', res=110)
    nan(vong((0, 0, .14), .5, .05), 'sang_lua')
    t = np.linspace(0, 1, 9)
    nan(cong([(math.cos(k * 9) * (.06 + .3 * k), math.sin(k * 9) * (.06 + .3 * k), .38 - .12 * k) for k in t], .04, 60), 'sang_lua')


@bt
def mua_thu():  # lá đỏ
    q = [(0, 1.0), (.17, .62), (.42, .74), (.4, .4), (.92, .44), (.72, .14), (.86, -.08), (.4, -.16), (.42, -.42), (.06, -.3), (0, -.36)]
    q = q + [(-x, y) for x, y in q[-2:0:-1]]
    cz = lambda x, y: .22 * np.abs(x) - .15 * y * y + .02 * np.sin(np.abs(x) * 22 + y * 14)
    nan(tam(quay(q, -14), .05, 0, .03, cz), 'la_cam', res=140)
    nan(xoay(gop(cong([(0, .8, -.02), (0, .2, .09), (0, -.34, .08), (.06, -.94, .1)], [.015, .04, .055, .06]), guong(que((0, -.18, .09), (.6, .26, .19), .04, .01))), -14), 'go_sam', res=120)


@bt
def tt_ret_muon():  # bông tuyết băng sáu cánh
    for i in range(6):
        a = 90 + i * 60
        t = V(math.cos(math.radians(a)), math.sin(math.radians(a)), 0)
        nan(lang_tru(V(0, 0, 0), t, 1.0, .1), 'bang', truc=tuple(t), res=90)
        for s in (-1, 1):
            u = V(math.cos(math.radians(a + s * 52)), math.sin(math.radians(a + s * 52)), 0)
            nan(lang_tru(t * .46, u, .4, .07), 'bang', res=60)
    nan(tang((0, 0, .06), .25, 3, 12), 'bang')
    nan(bong((0, 0, .24), .1), 'sang_ngoc', res=50)


@bt
def tt_giong_set():  # mây dông phóng sét
    dam_may((0, .42, 0), .95)
    q = [(.06, .22), (-.42, -.42), (-.1, -.4), (-.32, -1.05), (.42, -.24), (.08, -.24), (.4, .22)]
    nan(tam(q, .1, .34, .03), 'sang_vang', res=120)


@bt
def tt_mua_dam():  # mây nặng, mưa xiên
    dam_may((0, .42, 0), .95, 'may_toi')
    for x, y, s in ((-.55, -.22, .13), (-.12, -.36, .16), (.36, -.2, .13), (-.42, -.78, .14), (.12, -.86, .13), (.56, -.66, .15)):
        giot((x, y, .1), s, 'nuoc', -16)


@bt
def tt_lu_tuyet_tan():  # sóng lũ dựng, tảng băng trôi
    q = [(-1.0, -.72), (1.0, -.72), (1.0, -.38), (.6, -.3), (.36, -.06), (.3, .24), (.46, .46), (.7, .44), (.52, .74), (.12, .86), (-.36, .7), (-.7, .3), (-.9, -.2)]
    nan(san(tam(q, .34, 0, .12), .02, 4), 'nuoc', res=140)
    for d, r in ((.0, .06), (.18, .045)):
        nan(cong([(-.9 + d, -.4, .33), (-.62 + d, .12, .35), (-.26 + d * .8, .46 - d * .3, .35), (.1 + d * .3, .6 - d * .8, .34)], [.02, r, r, .02]), 'may')
    nan(gop(*[bong((x, y, z), r) for x, y, z, r in ((.62, .46, .1, .16), (.5, .66, .1, .17), (.28, .8, .05, .17), (.02, .86, .05, .15), (.56, .5, .28, .13), (.34, .72, .28, .14), (-.22, .8, .05, .12), (.74, .34, .16, .1))], k=.05), 'may')
    nan(tang((.62, -.28, .3), (.36, .28, .3), 9, 11), 'bang')
    nan(tang((-.44, -.56, .44), (.3, .2, .24), 6, 11), 'bang')


@bt
def tt_sat_lo():  # sườn núi đổ đá
    q = [(-1.0, -.84), (.98, -.84), (.9, -.62), (.3, -.36), (-.1, .16), (-.36, .74), (-.7, .92), (-1.0, .7)]
    nan(san(tam(q, .4, -.1, .1), .06, 4), 'dat_nau', res=140)
    nan(gop(que((-.98, .78, -.1), (-.62, .98, -.1), .14), que((-.62, .98, -.1), (-.34, .78, -.1), .13), k=.08), 'la')
    for x, y, z, r, s in ((.12, .42, .25, .32, 2), (.6, .0, .3, .27, 5), (.42, -.42, .42, .3, 7), (-.2, -.42, .44, .22, 9), (.86, -.52, .4, .2, 4), (.52, .66, .1, .15, 6)):
        nan(tang((x, y, z), r, s, 12), 'da', res=80)
    for x, y, a, d in ((-.1, .92, 128, .34), (.92, .34, 128, .32), (.3, .98, 128, .26)):
        t = V(math.cos(math.radians(a)), math.sin(math.radians(a)), 0)
        nan(que(V(x, y, .1), V(x, y, .1) + t * d, .045, .008), 'sang_lua', res=50)


@bt
def benh():  # cối thuốc, lá và hơi độc xanh
    f = khoet(gop(bong((0, -.36, 0), (.68, .5, .6)), que((0, -.78, 0), (0, -.7, 0), .36), k=.1), bong((0, .0, 0), (.52, .42, .46)), hop((0, .5, 0), (2, .5, 2), .01), k=.02)
    nan(san(xoay(f, 16, truc='x'), .015, 6), 'da_sam', res=130)
    nan(xoay(bong((0, -.12, 0), (.5, .1, .44)), 16, truc='x'), 'sang_loc')
    can((.14, -.1, .1), (.72, .82, -.05), .12, 'xuong')
    la_cay((-.12, -.1), 112, .92, .27, 'la', .05)
    la_cay((-.2, -.12), 152, .84, .25, 'la', .12)
    for x, y, r in ((.16, .22, .12), (.02, .5, .08), (.24, .52, .06)):
        nan(bong((x, y, .32), r), 'sang_loc', res=40)
    nan(cong([(-.6, -.3, .28), (-.3, -.42, .54), (0, -.45, .62), (.3, -.42, .54), (.6, -.3, .28)], .045), 'day')


@bt
def tro_choi():  # xúc xắc xương
    for c, a, b, r, ch in (((-.34, .3, 0), 18, 24, .46, [(0, 0), (.2, .2), (-.2, -.2), (.2, -.2), (-.2, .2)]), ((.42, -.4, .2), -22, 20, .42, [(0, 0), (.18, .18), (-.18, -.18)])):
        x = lambda f: doi(xoay(xoay(f, a), b, truc='y'), *c)
        nan(x(san(hop((0, 0, 0), (r, r, r), .13), .008, 5)), 'xuong')
        nan(x(gop(*[bong((u, v, r), .085) for u, v in ch], *[bong((r, u, v), .085) for u, v in ((.17, .17), (-.17, -.17))], *[bong((u, r, v), .085) for u, v in ((0, 0),)])), 'son_do')


# ================================================================== Vai quân: vũ khí của từng loại
@bt
def vai_vach_da():  # vách da và chùy xương
    can((-.7, -.98, -.35), (.55, .55, -.35), .1, 'xuong')
    nan(san(gop(bong((.66, .7, -.35), (.3, .32, .28)), bong((.86, .48, -.35), .2), bong((.42, .9, -.35), .2), k=.1), .015, 6), 'xuong')
    q = [(-.62, .72), (0, .92), (.62, .72), (.68, 0), (.5, -.72), (0, -.98), (-.5, -.72), (-.68, 0)]
    q = [(x * .92 - .12, y * .92 - .08) for x, y in q]
    cz = lambda x, y: -.3 * ((x + .12) ** 2)
    nan(san(tam(q, .06, .1, .04, cz), .012, 6), 'da_thu', res=140)
    nan(cong([(x, y, .12 + float(cz(x, y))) for x, y in q + q[:1]], .085, 80), 'go_sam', res=150)
    so_thu((-.12, .06, .22), .74)
    for x, y, a in ((-.12, .76, 90), (-.74, -.02, 180), (.5, -.02, 0)):
        nga((x, y), a, .3, .085, 0, .1)


@bt
def vai_sao_vot():  # ba cây sào vót nhọn
    for a, z, s in ((118, -.16, 2), (62, 0, 3), (90, .18, 4)):
        t = V(math.cos(math.radians(a)), math.sin(math.radians(a)), 0)
        o = V(0, -.36, z)
        can(o - t * .7, o + t * .92, .14, 'go', s)
        nan(que(o + t * .9, o + t * 1.42, .15, .008), 'loi_go', truc=tuple(t))
        quan_day(o + t * .7, o + t * .9, .145, 3, .04, 'day_do')
    nan(gop(*[vong((0, -.36 + d, 0), .3, .065, (0, 1, .12 * (-1) ** i)) for i, d in enumerate((-.1, 0, .1))]), 'day', res=110)


@bt
def vai_loi_bun():  # gậy móc xương và vũng bùn
    can((-.5, -.92, 0), (.12, .55, 0), .085)
    nan(cong([(.06, .42, 0), (.2, .92, .02), (.66, .98, .04), (.84, .52, .05), (.56, .2, .05)], [.13, .15, .13, .09, .01]), 'xuong', res=130)
    nan(cong([(.52, .98, .04), (.86, 1.04, .04), (1.0, .86, .04)], [.08, .06, .01]), 'xuong')
    quan_day((-.0, .26, 0), (.12, .56, 0), .11, 5, .042, 'day_do')
    nan(san(gop(bong((-.32, -.86, .1), (.72, .15, .42)), bong((-.72, -.7, .1), .14), bong((.2, -.68, .15), .11), que((-.46, -.86, .02), (-.36, -.5, .02), .2, .1), k=.12), .02, 5), 'dat_nau')
    ong_long((-.06, .1), -58, .52, .11, 'son_xanh', .1)


@bt
def vai_bay_ho():  # hàm bẫy cọc nhọn
    nan(san(vong((0, -.42, 0), .74, .15, (0, 1, .55)), .03, 5), 'dat_nau', res=130)
    nan(dia((0, -.46, 0), .68, .03, .01, (0, 1, .55)), 'den')
    for x, z, h in ((-.44, -.1, .92), (0, -.25, 1.2), (.44, -.1, .98), (-.24, .22, .92), (.26, .22, .86)):
        y = -.5 - z * .5
        nan(que((x, y, z), (x * 1.06, y + h * .72, z), .115, .105), 'go', truc=(0, 1, 0))
        nan(que((x * 1.06, y + h * .7, z), (x * 1.12, y + h * 1.12, z), .115, .006), 'loi_go', truc=(0, 1, 0), res=60)
    nan(gop(*[vong((x * 1.04, -.5 - z * .5 + h * .58, z), .115, .034, (0, 1, .15)) for x, z, h in ((-.44, -.1, .92), (0, -.25, 1.2), (.44, -.1, .98), (-.24, .22, .92), (.26, .22, .86))]), 'day_do', res=130)


@bt
def vai_cung_bup():  # cung sừng giương tên
    q = [(-.62, .98, 0), (-.36, .86, 0), (.12, .7, 0), (.42, .22, 0), (.42, -.22, 0), (.12, -.7, 0), (-.36, -.86, 0), (-.62, -.98, 0)]
    g = lambda f: xoay(f, 40)
    nan(g(cong(q, [.02, .07, .1, .115, .115, .1, .07, .02], 60)), 'go', truc=(.7, .7, 0), res=150)
    nan(g(gop(que((-.46, .9, 0), (-.62, 0, .02), .02), que((-.46, -.9, 0), (-.62, 0, .02), .02))), 'day', res=150)
    nan(g(gop(*[vong((.43, y, 0), .125, .04, (.05, 1, 0)) for y in (-.12, -.04, .04, .12)])), 'day_do')
    a = quay([(-.8, 0), (.62, 0)], 40)
    giao((*a[0], .16), (*a[1], .16), .042, .46, .2)
    for s in (-1, 1):
        ong_long(quay([(-.46, s * .02)], 40)[0], 40 + 180 - s * 22, .42, .1, 'la' if s > 0 else 'vai_trang', .18)


@bt
def vai_lao_day():  # lao ngạnh xương buộc dây
    can((-.86, -.9, .05), (.36, .4, .05), .07)
    a = math.degrees(math.atan2(1.3, 1.22))
    q = [(0, -.09), (.12, -.1), (.2, -.32), (.34, -.12), (.44, -.28), (.56, -.1), (.84, 0), (.56, .1), (.44, .28), (.34, .12), (.2, .32), (.12, .1), (0, .09)]
    nan(luoi([(.32 + x, .36 + y) for x, y in quay([(u * 1.05, w * 1.05) for u, w in q], a)], .1, .05, .6, 3, .02), 'xuong', res=140)
    quan_day((.14, .16, .05), (.4, .44, .05), .08, 5, .036, 'day_do')
    for i in range(4):
        nan(vong((.36 + i * .025, -.46 + i * .02, -.1 + i * .08), .36 - i * .015, .045, (.1 * (-1) ** i, .1, 1)), 'day', res=110)
    nan(cong([(.2, .2, .1), (.02, -.1, .2), (.1, -.3, .2)], .042), 'day')


@bt
def vai_quang_lua():  # hũ lửa quăng dây
    f = khoet(gop(bong((0, -.36, 0), (.6, .52, .56)), que((0, .02, 0), (0, .12, 0), .32), k=.12), que((0, 0, 0), (0, .5, 0), .24), k=.02)
    nan(san(f, .015, 5), 'dat', res=130)
    nan(vong((0, .13, 0), .3, .07, (0, 1, 0)), 'da_sam')
    ngon_lua((0, .2, 0), .84)
    nan(gop(cong([(-.3, -.36, .5), (-.12, -.5, .56), (.05, -.34, .57), (.2, -.52, .54), (.38, -.36, .46)], .04), que((-.06, -.42, .56), (-.1, -.7, .47), .03, .01)), 'sang_lua')
    nan(cong([(-.5, -.0, .1), (-.82, .3, .1), (-.86, .72, 0)], .045), 'day')
    nan(cong([(.5, -.0, .1), (.82, .26, .1), (.92, .62, 0)], .045), 'day')
    nan(gop(*[vong((0, -.1 - i * .07, 0), .53 + i * .045, .036, (0, 1, 0)) for i in range(2)]), 'day', res=120)


@bt
def vai_cuoi_gio():  # đầu thú gió tai dài đóng cương
    f = gop(bong((-.05, .06, 0), (.42, .36, .32)), que((.1, .0, 0), (.66, -.2, 0), .28, .17), que((-.2, -.1, 0), (-.42, -.92, 0), .27, .38), k=.16)
    nan(san(f, .015, 8), 'long_cam', truc=(1, -.4, 0), res=130)
    for z, a in ((-.16, 112), (.16, 132)):
        t = V(math.cos(math.radians(a)), math.sin(math.radians(a)), 0)
        n = V(-t[1], t[0], 0)
        o = V(-.18, .26, z)
        nan(cong([o, o + t * .5 + n * .02, o + t * .98 + n * .14], [.11, .15, .012]), 'long_cam', truc=tuple(t))
        nan(cong([o + V(0, 0, .08) + t * .15, o + V(0, 0, .1) + t * .5 + n * .02, o + V(0, 0, .02) + t * .84 + n * .1], [.05, .09, .01]), 'thit_do')
    nan(xoay(bong((.12, .14, .27), (.12, .07, .08)), -14, (.12, .14, 0)), 'sang_vang', res=60)
    nan(cong([(-.02, .28, .28), (.16, .26, .33), (.32, .12, .25)], [.05, .055, .02]), 'go_sam')
    nan(cong([(.84, -.2, .05), (.7, -.32, .16), (.36, -.24, .24)], [.02, .03, .015]), 'den')
    for x, y, d in ((.66, -.3, .2), (.54, -.3, .15), (.44, -.27, .13)):
        nga((x, y), -88, d, .045, 0, .14)
    nan(gop(cong([(.36, .12, .0), (.4, -.02, .27), (.32, -.36, .1)], .045), cong([(.4, -.02, .27), (.02, -.12, .33), (-.3, -.2, .3)], .045), cong([(-.24, .36, .1), (-.24, .0, .33), (-.14, -.34, .26)], .045)), 'vai_xanh', res=130)
    for i in range(4):
        ong_long((-.34 - i * .02, .16 - i * .2), 158 + i * 8, .52, .12, 'go_sam' if i % 2 else 'la_cam', -.02 * i)


@bt
def vai_cuoi_mai():  # cua mai tím càng lớn
    f = giao_khoi(bong((0, .0, -.1), (.82, .62, .56)), hop((0, .3, 0), (2, .56, 2), .04))
    nan(san(f, .03, 5, 4), 'mai', res=140)
    for x, y, a in ((0, .5, 90), (-.38, .42, 112), (.38, .42, 68), (-.66, .2, 146), (.66, .2, 34)):
        nga((x, y), a, .36, .11, 0, .04)
    t = np.linspace(0, 1, 10)
    nan(cong([(math.cos(k * 10) * (.02 + .24 * k), .3 + math.sin(k * 10) * (.02 + .2 * k), .42 - .12 * k) for k in t], .035, 60), 'sang_ngoc')
    nan(guong(cong([(.55, -.1, .1), (.95, -.02, .24), (.96, -.36, .36)], [.13, .12, .15])), 'mai')
    cang = gop(bong((.86, -.46, .38), (.27, .25, .22)), cong([(1.0, -.5, .4), (1.06, -.8, .42), (.84, -1.06, .44)], [.2, .15, .01]), cong([(.7, -.52, .42), (.58, -.72, .46), (.66, -.94, .46)], [.15, .1, .01]), k=.08)
    nan(guong(cang), 'mai', res=150)
    for s in (-1, 1):
        for i in range(2):
            nan(cong([(s * (.4 - i * .2), -.18, 0), (s * (.5 - i * .2), -.5, .1), (s * (.36 - i * .16), -.84, .08)], [.09, .08, .015]), 'mai')
    nan(guong(que((.16, -.12, .4), (.2, .02, .54), .05)), 'mai')
    nan(guong(bong((.2, -.02, .57), .12)), 'sang_vang', res=80)


@bt
def vai_keo_luy():  # húc gỗ đầu thú trên bè kéo
    t = V(.9, .2, .5); t /= np.linalg.norm(t)
    a, b = V(-.75, -.12, -.4), V(.42, .14, .25)
    nan(khoi_go(a, b, .31, 2), 'go', truc=tuple(t), res=140)
    for k in (.18, .42, .68):
        nan(vong(a + (b - a) * k, .33, .05, t), 'day', res=110)
    c = b + t * .06
    nan(san(gop(bong(c, (.38, .38, .38)), que(c, c + t * .34, .32, .2), k=.1), .012, 5), 'da', res=110)
    for s in (-1, 1):
        o = c + V(0, .22, 0) + V(-.12, 0, .26) * s
        sung([o, o + V(-.1 * s, .3, .16 * s), o + V(.12, .55, .16 * s), o + V(.4, .62, .1 * s)], .11, 'xuong')
    nan(bong(c + V(.16, .1, .34), (.1, .07, .08)), 'sang_lua', res=50)
    for z in (-.32, .4):
        can((-.95, -.78, z), (.95, -.6, z), .085, 'go_sam', 4)
        nan(que((-.5, -.74, z), (-.42, -.1, z * .4), .06), 'go_sam', truc=(0, 1, 0))
        nan(que((.42, -.66, z), (.22, .0, z * .5), .06), 'go_sam', truc=(0, 1, 0))
    nan(cong([(.8, -.62, .4), (1.0, -.86, .5), (.7, -.98, .6)], .04), 'day')


# ================================================================== Năm nghề
@bt
def nghe_hai_luom():  # giỏ đầy quả và củ
    gio((0, -.36, 0), 1.15)
    r = np.random.default_rng(3)
    for i, (x, y, z) in enumerate(((-.42, .06, .12), (-.14, .1, .32), (.2, .08, .3), (.46, .08, .06), (0, .28, .06), (-.24, .28, -.1), (.26, .26, -.08))):
        nan(bong((x, y, z), r.uniform(.2, .24)), 'mong' if i % 3 else 'vang', res=50)
    la_cay((-.12, .34), 128, .66, .22, 'la', .1)
    la_cay((.12, .34), 58, .66, .22, 'la', .12)
    nan(cong([(.42, .2, .2), (.6, .52, .2), (.78, .82, .1)], [.15, .1, .01]), 'la_cam')


@bt
def nghe_san_danh():  # sọ thú treo trên hai ngọn giáo
    giao((.78, -1.0, -.2), (-.52, .56, -.2), .065, .6, .22)
    giao((-.78, -1.0, -.12), (.52, .56, -.12), .065, .6, .22, seed=6)
    so_thu((0, -.02, .16), 1.0, 'sang_lua')
    for s in (-1, 1):
        ong_long((s * .42, -.36), -90 + s * 22, .56, .12, 'son_do', .0)


@bt
def nghe_do_duong():  # gậy dò đường, dấu chân sáng
    can((.42, -1.0, 0), (.62, .72, 0), .075)
    nan(cong([(.6, .62, 0), (.68, .98, 0), (.4, 1.12, 0), (.24, .92, 0), (.38, .78, 0)], [.09, .1, .09, .07, .04]), 'go', res=110)
    quan_day((.56, .3, 0), (.6, .56, 0), .09, 4, .036, 'day_do')
    ong_long((.52, .32), -118, .5, .11, 'son_xanh', .1)
    ong_long((.6, .32), -66, .48, .11, 'vai_trang', .1)
    for x, y, a, s in ((-.62, -.6, 14, 1), (-.22, .24, -10, -1)):
        f = gop(bong((0, -.24, 0), (.17, .19, .08)), bong((.02 * s, .1, 0), (.21, .22, .08)), k=.12)
        n = [bong((s * (-.19 + i * .1), .37 + (.07, .1, .08, .03, -.04)[i], 0), (.062 if i else .08, .08 if i else .1, .06)) for i in range(5)]
        nan(doi(xoay(gop(f, *n), a), x, y, .05), 'sang_vang', res=110)


@bt
def nghe_quay_quan():  # lửa trại, đá quây
    for i in range(7):
        a = i * math.tau / 7 + .2
        nan(tang((math.cos(a) * .72, -.66 + .24 * -math.sin(a), math.sin(a) * .56), .21, i + 1, 12), 'da', res=70)
    for a in (28, 152, 100):
        t = V(math.cos(math.radians(a)), 0, math.sin(math.radians(a)))
        nan(khoi_go(-t * .62 + V(0, -.52, .3), t * .62 + V(0, -.26, .3), .14, a), 'go', truc=tuple(t))
    ngon_lua((0, -.16, -.1), 1.12)


def ve(ma, ra, tho):
    canh()
    B[ma]()
    chup(Path(ra) / f'{ma}.png', 192 if tho else 384, 12 if tho else 40)


if __name__ == '__main__':
    ra = os.path.abspath(sys.argv[1])
    os.makedirs(ra, exist_ok=True)
    for ma in sys.argv[2:] or list(B):
        t = time.time()
        try:
            ve(ma, ra, os.environ.get('THO'))
            print(ma, round(time.time() - t, 1), file=sys.stderr)
        except Exception as e:
            print('LỖI', ma, repr(e), file=sys.stderr)
