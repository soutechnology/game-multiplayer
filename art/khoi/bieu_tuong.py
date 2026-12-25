"""Biểu tượng dựng khối, chung vật liệu và ánh sáng với công trình: python bieu_tuong.py <thư mục ra> [mã …]"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from do_vat import *
import do_vat, canh, bpy
from cong_trinh import so, binh, oc, thu, tui, khien, gia_giao, bia, cay_la, giuong
from PIL import Image
VANG, SAN, NGOC, LAM, NGA_ = '#f0b03c', '#d9533b', '#2fc4b2', '#2f86c9', '#f6e7c8'
B = {}
def bt(khung=2.2, tam=.7, cao=24, xoay=0):
    def g(f): B[f.__name__] = (f, khung, tam, cao, xoay); return f
    return g
def tam_da(g, w, h, mau='#ecd3a2', day=.05, ve=None, p=(0, 0, 0), seed=1, cong=.06):
    """Tấm da phẳng đứng, mép sờn, có hình vẽ."""
    def f(P):
        x, y, z = P.T; m = .025 * nhieu(P * [1, 0, 1], 6, seed); d = np.maximum(np.maximum(np.abs(x) - w, np.abs(z) - h) + m, np.abs(y - cong * (x / w) ** 2) - day) * .8; r = np.clip(1 + (np.maximum(np.abs(x) - w, np.abs(z) - h) + m) / .09, 0, 1); c = hx(mau) * (1 - .35 * r)[:, None]
        for mau2, dk in (ve or ()): c = np.where((dk(x, z) & (y < cong * (x / w) ** 2))[:, None], hx(mau2), c)
        return d, c
    dung(khop('tam', g, p), f, [-w - .1, -.2, -h - .1], [w + .1, .25, h + .1], .0135, 'dathu')
def cuon(g, p, L, r, mau='#d9b27c', z=False): coc(g, (p[0] - (0 if z else L / 2), p[1], p[2] - (L / 2 if z else 0)), (p[0] + (0 if z else L / 2), p[1], p[2] + (L / 2 if z else 0)), r, mau, phang=True, seed=3)
def dia(g, p, r, day, mau, loai='xuong', x=0, tr=None):
    o = khop_x('dia', g, p, x=x)
    def f(P): R = np.hypot(P[:, 0], P[:, 2]); a = np.arctan2(P[:, 2], P[:, 0]); d = np.maximum(R - r, np.abs(P[:, 1]) - day) - .02; c = np.broadcast_to(hx(mau), P.shape); return d, tr(R / r, a, c) if tr else c
    dung(o, f, [-r - .06, -day - .06, -r - .06], [r + .06, day + .06, r + .06], .0145, loai); return o
def vong_oc(g, p, k, mau='#f3e3cd', soc='#c98f7a'):
    t = np.linspace(0, 1, 70); th = -.6 - t * 13; e = np.exp(-t * 2.2); q = np.c_[np.cos(th) * .42 * e, 0 * t, np.sin(th) * .42 * e]; o = khop('oc', g, p); o.scale = [k] * 3; dung(o, gop([.008] * 68, *[ong(q[i], q[i + 1], .28 * e[i], .28 * e[i + 1], mau if i % 6 > 1 else soc) for i in range(69)]), [-.8, -.34, -.8], [.8, .34, .8], .02, 'vo')
@bt(2.7, .8, 26, -14)
def trai(g): leu(g, (0, 0, 0), .95, 1.35, 5, cot=6, mau=('#dc9a64', '#c98450', '#e8ab74', '#b87248'), vien='#d9533b'); [nga(g, (s * 1.02, -.3, 0), 1.25, -.3, .09, .2, s) for s in (-1, 1)]
@bt(2.3, 0, 14, 12)
def ban_do(g):
    ve = (('#7fae5c', lambda x, z: (np.hypot(x + .35, z - .15) < .30 + .06 * np.sin(x * 22)) | (np.hypot(x - .42, z + .28) < .26 + .05 * np.sin(z * 25))), ('#2f93a8', lambda x, z: np.abs(z - .10 - .25 * np.sin(x * 4 + .4)) < .055), ('#c23a2c', lambda x, z: ((np.abs(x - .42 - (z - .35)) < .05) | (np.abs(x - .42 + (z - .35)) < .05)) & (np.hypot(x - .42, z - .35) < .17)), ('#8a5a3e', lambda x, z: (np.abs(z - (.30 + .10 * np.sin(x * 7))) < .02) & (np.sin(x * 40) > 0) & (x < .28) & (x > -.75)))
    tam_da(g, .88, .66, '#f0d9a8', .04, ve, cong=-.10); [cuon(g, (0, -.05, s * .74), 2.0, .10, '#a8744e') for s in (-1, 1)]
@bt(2.3, 0, 14, -12)
def nhiem_vu(g):
    tam_da(g, .62, .78, '#f2dcae', .04, tuple(('#7c4f35', lambda x, z, k=k: (np.abs(z - k) < .035) & (x > -.12) & (x < .42)) for k in (.38, .02, -.34)) + tuple(('#c23a2c', lambda x, z, k=k: (np.hypot(x + .32, z - k) < .085)) for k in (.38, .02, -.34)), cong=-.06); cuon(g, (0, -.02, .84), 1.6, .10, '#a8744e')
    o = khop_x('b', g, (.52, -.28, -.42), y=32); f = gop(.02, ong([0, 0, -.42], [0, 0, .5], .055, .07, '#d9b27c'), ong([0, 0, -.42], [0, 0, -.62], .055, .004, '#3a2824')); dung(o, f, [-.12, -.12, -.7], [.12, .12, .62], .014, 'go'); phien([[0, 0, .3], [0, 0, .3], [0, 0, .42]], [[.5, 0, 1], [-.5, 0, 1], [0, 0, 1]], [[0, -1, 0]] * 3, .5, .2, np.tile(hx(SAN), (3, 1)), 'vai', .1, 0, o)
@bt(2.3, 0, 16, -16)
def kham_pha(g):  # nhật ký: xấp vỏ cây khâu gáy
    for i, m in enumerate(('#b87848', '#f0d9a8', '#e2c58b', '#c98450')): o = khop_x('t', g, (.03 * i, .13 - .12 * i, 0), z=-3 * i); tam_da(o, .60, .76, m, .05, ((NGOC, lambda x, z: (np.abs(((np.hypot(x - .05, z) / .11 - np.arctan2(z, x - .05) / 6.283) % 1) - .5) < .2) & (np.hypot(x - .05, z) < .33)),) if i == 3 else None, seed=i, cong=0)
    [soi([(np.array([[-.50, -.42, z], [-.70, -.1, z], [-.56, .26, z]]), [.035] * 3)], DAY, 'long', g) for z in (-.45, 0, .45)]
@bt(2.3, .1, 14, 0)
def lien_minh(g):
    for s, m in ((-1, LAM), (1, SAN)): o = khop_x('c', g, (s * -.52, .05 * s, -.85), y=s * 33); coc(o, (0, 0, 0), (0, 0, 2.0), .07, '#a8744e', .1); co_phe(o, (0, 0, .15), 1.75, .72, .85, 1, m, s)
    dia(g, (0, -.28, -.05), .46, .07, '#c98450', 'dathu', tr=lambda R, a, c: np.where((R > .8)[:, None], hx(NGA_), np.where((np.abs(R - .46) < .10)[:, None], hx(NGOC), np.where((R < .2)[:, None], hx(VANG), c))))
@bt(2.5, 0, 12, -18)
def thu(g):  # chat: tù và ốc
    t = np.linspace(0, 1, 30); q = np.c_[-.85 + 1.5 * t, 0 * t, -.35 + .55 * t ** 2 + .1 * np.sin(t * 5)]; r = .07 + .42 * t ** 2.2; f = khoet(.03, gop([.02] * 28, *[ong(q[i], q[i + 1], r[i], r[i + 1], NGA_ if i % 5 else '#c98f7a') for i in range(29)]), cau([.95, -.12, .22], [.34, .34, .36], '#c0566a'), '#c0566a'); dung(g, f, [-1.0, -.55, -.6], [1.2, .55, .85], .021, 'vo'); soi([(np.array([[-.55, 0, -.36], [-.4, -.1, -.85], [.25, -.1, -.75], [.35, 0, -.2]]), [.03] * 4)], SAN, 'long', g)
    for i, k in enumerate((.18, .30)): soi([(np.array([[1.0 + k * math.cos(a), -.1, .62 + k * math.sin(a) + .06 * i] for a in np.linspace(-.3, 1.5, 10)]), [.035] * 10)], VANG, 'lua', g)
@bt(2.3, .72, 20, 0)
def mua(g): coc(g, (0, 0, 0), (0, 0, .5), .07, LA, loai='vai'); la_ = [[(-.05, 0, .35), (-.85, -.1, .85), (.4, -.6, 1), 1.05, .62], [(.05, 0, .35), (.75, -.1, 1.05), (-.5, -.6, 1), 1.2, .70]]; phien([l[0] for l in la_], [l[1] for l in la_], [l[2] for l in la_], [l[3] for l in la_], [l[4] for l in la_], np.array([hx('#8fd05a'), hx('#4fae6a')]), 'vai', .22, -.16, g, 14); dat(g, .72, '#8a6a45', 4, .22, vien='#6fae58'); hoa(g, [(.42, -.4), (-.38, -.42)], ('#f29ab0', '#fff3dc'), .3, .14)
@bt(2.3, .62, 14, -10)
def tuong(g):  # mũ thủ lĩnh
    f = khoet(.03, gop(.05, cau([0, 0, .55], [.52, .56, .52], '#c98450'), ong([-.5, -.22, .42], [.5, -.22, .42], .07, .07, NGA_)), cau([0, -.10, .18], [.44, .62, .40], '#5a3328'), '#3a231d'); dung(g, f, [-.7, -.7, 0], [.7, .7, 1.2], .022, 'dathu'); [nga(g, (s * .46, -.02, .62), .75, .52, .12, -.1, s) for s in (-1, 1)]; n = 9; a = np.linspace(-1.05, 1.05, n); phien(np.c_[np.sin(a) * .2, 0 * a + .05, .95 + .1 * np.cos(a)], np.c_[np.sin(a), 0 * a, np.cos(a)], np.tile([0, -1., 0], (n, 1)), .62, .22, np.array([hx((SAN, NGOC, VANG)[i % 3]) for i in range(n)]), 'vai', .05, .1, g, 8); dung(g, cau([0, -.60, .52], [.12, .07, .12], NGOC), [-.2, -.75, .35], [.2, -.45, .7], .014, 'mat')
@bt(2.5, .35, 22, -28)
def ben(g):
    f = khoet(.03, cau([0, 0, .32], [1.05, .36, .32], '#a8744e'), gop(.02, cau([0, 0, .52], [.92, .27, .32], '#7a4b35'), hop([0, 0, .9], [1.3, .6, .42], .02, '#7a4b35')), '#6b4030'); dung(g, gon(f, .008, 10, 2, .15), [-1.15, -.45, -.05], [1.15, .45, .6], .022, 'go'); [nga(g, (s * .98, 0, .40), .55, .16, .10, 0, s) for s in (-1, 1)]; coc(g, (0, 0, .15), (0, 0, 1.35), .04); o = khop('buom', g, (0, -.02, .72)); tam_da(o, .50, .48, NGA_, .02, ((LAM, lambda x, z: np.abs(z) < .13),), cong=-.16)
@bt(2.3, .62, 16, 0)
def bang_dua(g):  # cúp bằng vỏ ốc trên bệ đá
    tang(g, (0, 0, .12), .5, 3, '#8f8799', .6); f = khoet(.02, gop(.05, cau([0, 0, .88], [.46, .46, .44], VANG), ong([0, 0, .2], [0, 0, .5], .16, .10, VANG)), cau([0, 0, 1.18], [.40, .40, .34], '#c9842a'), '#a8641e'); f = khoet(.01, f, hop([0, 0, 1.5], [1, 1, .36], .01, '#c9842a')); dung(g, f, [-.6, -.6, 0], [.6, .6, 1.3], .02, 'vo'); [nga(g, (s * .40, 0, .62), .62, -.30, .08, 0, -s) for s in (-1, 1)]; dung(g, cau([0, -.44, .86], [.14, .06, .14], NGOC), [-.2, -.56, .68], [.2, -.34, 1.06], .013, 'mat')
@bt(2.3, .55, 24, -10)
def giao_thuong(g): gio(g, (-.38, .05, 0), 2.3, trong='#d8344a', seed=1); binh(g, (.48, .05), 1.5, '#d08a4c'); qua(g, [(.12, -.55, .09), (.34, -.62, .09), (.22, -.6, .2)], .11, VANG)
@bt(1.5, .22, 34, 0)
def luong(g): qua(g, [(-.24, 0, .24), (.22, -.06, .22), (0, .16, .30), (-.02, -.22, .18), (.05, 0, .46)], .235, ('#e0343f', '#d42a4a', '#e8483c')); phien([[.05, .05, .62], [.05, .05, .62], [.05, .05, .6]], [[.8, -.2, .5], [-.8, -.1, .5], [.1, .3, 1]], [[-.3, -.6, 1], [.3, -.6, 1], [0, -1, .2]], .46, .26, np.array([hx('#6fbf4a'), hx('#4f9f4a'), hx('#8dcb5a')]), 'vai', .2, -.1, g, 8)
@bt(1.9, .25, 30, -30)
def go(g): [coc(g, (-.62, y, z), (.62, y, z), .20, m, phang=True, seed=i, thon=1) for i, (y, z, m) in enumerate(((-.21, .2, '#a8683e'), (.21, .2, '#8f5636'), (0, .55, '#b8784a')))]; [soi([(np.array([[x, .43 * math.cos(a), .32 + .46 * math.sin(a)] for a in np.linspace(0, 6.4, 30)]), [.032] * 30)], DAY, 'long', g) for x in (-.33, .33)]
@bt(1.7, .22, 32, 0)
def da(g): tang(g, (-.18, .08, .28), .52, 3, '#c3cbd8', .95); tang(g, (.40, -.10, .18), .34, 8, '#d3d9e4', .9); tang(g, (-.12, -.46, .10), .22, 5, '#b3bccb', .9)
@bt(1.7, .5, 20, 0)
def quang(g):
    from cong_trinh import tinh_the
    for i, (x, y, h, r, q) in enumerate(((0, .1, 1.15, .24, 2), (-.36, 0, .78, .18, -16), (.36, -.02, .7, .19, 16), (.08, -.28, .48, .15, 4))): tinh_the(g, (x, y, 0), h, r, i + 2, q)
    sang(g, (0, -.9, .5), 14, (1, .6, .3))
@bt(1.7, .45, 18, -8)
def suc_ben(g):  # đùi thịt nướng
    o = khop_x('d', g, (-.05, 0, .42), y=48); f = gop([.08, .04], cau([0, 0, .28], [.36, .32, .42], '#b85a32'), cau([0, 0, .02], [.22, .2, .26], '#c97040'), ong([0, 0, -.1], [0, 0, -.52], .075, .065, NGA_)); f = gop(.03, f, cau([-.07, 0, -.56], .095, NGA_), cau([.07, 0, -.56], .095, NGA_)); dung(o, to(f, lambda P: (((np.abs(np.sin(P[:, 0] * 11 + P[:, 2] * 5)) > .93) & (P[:, 2] > .0)) * .6, '#6b2f1c')), [-.45, -.4, -.7], [.45, .4, .78], .017, 'vo')
@bt(1.7, .5, 10, 0)
def thoi_gian(g):  # đồng hồ nước: hai bầu quả khô
    [coc(g, (-.42, 0, z), (.42, 0, z), .085, '#a8744e', phang=True) for z in (0, 1.06)]; [coc(g, (s * .36, 0, 0), (s * .36, 0, 1.06), .035, '#8a5a3e') for s in (-1, 1)]; f = gop(.05, cau([0, 0, .30], [.27, .27, .23], '#8fd8e0'), cau([0, 0, .76], [.27, .27, .23], '#cfeef0'), ong([0, 0, .4], [0, 0, .66], .05, .05, '#cfeef0')); dung(g, to(f, lambda P: ((P[:, 2] < .33) * 1., '#e8b35c')), [-.35, -.35, .02], [.35, .35, 1.04], .016, 'mat')
@bt(1.7, .5, 12, 0)
def toc_do(g):  # bó lông chim gió
    n = 5; a = np.linspace(-.75, .75, n); phien(np.tile([0, 0, .05], (n, 1)), np.c_[np.sin(a), 0 * a, np.cos(a)], np.tile([0, -1., 0], (n, 1)), [.95, 1.1, 1.2, 1.1, .95], .28, np.array([hx(c) for c in (NGOC, VANG, SAN, VANG, NGOC)]), 'vai', .04, .16, g, 12); coc(g, (0, 0, -.18), (0, 0, .28), .10, '#a8744e', day=(.3, .7))
@bt(1.9, 0, 10, -14)
def phong_thu(g): dia(g, (0, 0, 0), .78, .09, '#c98450', 'dathu', tr=lambda R, a, c: np.where((R > .86)[:, None], hx(NGA_), np.where((R > .62)[:, None], hx(LAM), np.where((R > .54)[:, None], hx(NGA_), hx('#c98450'))))); dung(g, cau([0, -.14, 0], [.24, .12, .24], NGOC), [-.32, -.32, -.32], [.32, .02, .32], .017, 'mat')
@bt(1.9, 0, 12, 0)
def cai_dat(g):
    def f(P): R = np.hypot(P[:, 0], P[:, 2]); a = np.arctan2(P[:, 2], P[:, 0]); k = .60 + .13 * np.clip(np.cos(a * 8) * 2.4, -1, 1); d = np.maximum.reduce([(R - k) * .8, .26 - R, np.abs(P[:, 1]) - .13]) - .025; return d, np.where((np.abs(R - .43) < .035)[:, None], hx(NGOC), hx('#cfc6d2') * (1 + .12 * nhieu(P, 6, 2))[:, None])
    dung(g, f, [-.85, -.2, -.85], [.85, .2, .85], .017, 'da_tang')
@bt(1.7, .5, 12, 0)
def nang_cap(g): [dung(khop('m', g, (0, 0, z)), lambda P, m=m: (np.maximum(np.abs(P[:, 2] + np.abs(P[:, 0]) * .8) - .15, np.maximum(np.abs(P[:, 0]) - .55, np.abs(P[:, 1]) - .12)) * .75 - .03, np.broadcast_to(hx(m), P.shape)), [-.65, -.2, -.72], [.65, .2, .25], .018, 'vo') for z, m in ((.95, '#ffc24a'), (.52, '#f0a030'))]
@bt(1.9, .55, 20, -14)
def xay_dung(g):
    from cong_trinh import riu
    o = khop_x('b', g, (.62, .1, .0), y=-42); coc(o, (0, 0, 0), (0, 0, 1.35), .075, '#a8744e', phang=True, day=(.70, .78)); dung(o, gon(hop([0, 0, 1.22], [.36, .19, .20], .07, '#a59db2'), .012, 7, 2, .15), [-.45, -.3, .95], [.45, .3, 1.5], .018, 'da_tang')
    o = khop_x('r', g, (-.62, -.12, .0), y=42, z=0); coc(o, (0, 0, 0), (0, 0, 1.45), .065, '#c08a5a', phang=True); dung(o, gon(gop(.04, hop([.05, 0, 1.18], [.12, .09, .15], .03, '#8a829c'), hop([.32, 0, 1.18], [.14, .025, .27], .02, '#dfe4ee')), .008, 9, 2, .12), [-.12, -.2, .85], [.52, .2, 1.52], .016, 'da_tang'); soi([(np.array([[.09 * math.cos(a), .09 * math.sin(a), 1.02 + a * .014] for a in np.linspace(0, 25, 70)]), [.018] * 70)], DAY, 'long', o)
@bt(1.9, .45, 22, -12)
def kho_do(g): tui(g, (0, 0), 1.9); qua(g, [(.46, -.34, .1), (.26, -.5, .1), (-.4, -.42, .1)], .115, ('#ffc24a', NGOC, '#e8483c'))
@bt(1.9, .55, 14, 0)
def diem_trieu(g): f = gop(.10, cau([0, 0, .40], [.42, .36, .40], '#35d6c6'), ong([0, 0, .6], [0, 0, 1.2], .24, .01, '#7df0e2')); dung(g, to(f, lambda P: (np.clip(1.1 - np.hypot(P[:, 0] + .16, P[:, 2] - .52) / .14, 0, 1), '#f2fffb')), [-.55, -.5, -.08], [.55, .5, 1.3], .02, 'mat'); tang(g, (0, .1, -.02), .4, 3, '#8f8799', .4)
@bt(1.9, 0, 10, 0)
def dong(g): [coc(khop_x('x', g, (0, 0, 0), y=s * 45), (0, 0, -.72), (0, 0, .72), .13, '#e0563c', loai='vo') for s in (-1, 1)]
@bt(1.7, .4, 14, -14)
def khoa(g): dung(g, gon(hop([0, 0, .32], [.42, .20, .36], .10, '#a8744e'), .006, 12, 2, .15), [-.5, -.3, -.1], [.5, .3, .78], .017, 'go'); soi([(np.array([[.25 * math.cos(a), 0, .68 + .32 * math.sin(a)] for a in np.linspace(-.1, 3.24, 16)]), [.065] * 16)], NGA_, 'xuong', g); dung(g, cau([0, -.2, .34], [.10, .05, .13], '#33201c'), [-.15, -.3, .15], [.15, -.1, .5], .012, 'mat')
@bt(2.0, .5, 16, 0)
def tan_cong(g):
    for s in (-1, 1): o = khop_x('g', g, (-s * .55, .05 * s, -.12), y=s * 40); coc(o, (0, 0, 0), (0, 0, 1.25), .05, '#a8744e', day=(.88,)); dung(o, gop(.01, hop([0, 0, 1.30], [.12, .04, .10], .02, '#cfd6e4'), ong([0, 0, 1.32], [0, 0, 1.68], .11, .005, '#e4e9f2')), [-.2, -.15, 1.1], [.2, .15, 1.75], .014, 'da_tang')
@bt(2.0, .5, 16, -10)
def hanh_quan(g):  # hai mũi tên chỉ đường và cờ
    for i, y in enumerate((-.34, .10)): dung(khop_x('ch', g, (-.62 + i * .42, -.25, .30)), lambda P: (np.maximum(np.abs(P[:, 0] + np.abs(P[:, 2]) * .8) - .15, np.maximum(np.abs(P[:, 2]) - .40, np.abs(P[:, 1]) - .09)) * .75 - .03, np.broadcast_to(hx(VANG), P.shape)), [-.6, -.18, -.5], [.25, .18, .5], .017, 'vo')
    co_phe(g, (.18, .15, 0), 1.45, .72, .70, 2, SAN)
@bt(2.3, .62, 22, -10)
def hoi_quan(g):  # mũi tên cong quay về lều
    leu(g, (.28, .25, 0), .62, .95, 5, cot=5, vien='#d9533b'); a = np.linspace(2.9, 5.0, 22); q = np.c_[.15 + 1.02 * np.cos(a), -.2 + .55 * np.sin(a), .18 + 0 * a]; dung(g, gop([.01] * 20, *[ong(q[i], q[i + 1], .10, .10, VANG) for i in range(21)]), q.min(0) - .15, q.max(0) + .15, .022, 'vo'); dung(khop_x('m', g, tuple(q[-1]), z=18), ong([0, 0, 0], [.42, 0, 0], .24, .005, VANG), [-.05, -.3, -.3], [.5, .3, .3], .02, 'vo')
@bt(1.9, .5, 18, -8)
def benh(g): binh(g, (0, .05), 1.9, '#e2c9a0'); phien([[-.1, -.42, .10], [.1, -.42, .10], [0, -.44, .12]], [[-.7, -.3, .5], [.7, -.3, .5], [0, -.3, 1]], [[.3, -.8, .7], [-.3, -.8, .7], [0, -1, .3]], [.62, .62, .66], .30, np.array([hx('#6fbf4a'), hx('#4f9f4a'), hx('#8fd05a')]), 'vai', .15, -.12, g, 10); qua(g, [(.34, -.5, .08), (-.36, -.5, .08), (.0, -.62, .08)], .09, '#e8483c')
@bt(1.8, .05, 12, 0)
def kinh_nghiem(g): dung(g, lambda P: (lambda a, R: (np.maximum(R - (.42 + .26 * np.cos(a * 5 - math.pi / 2 * 5 + math.pi * 2)) , np.abs(P[:, 1]) - .13 * np.clip(1.25 - R / .75, .15, 1)) * .62 - .04, np.where((np.abs(R - .20) < .035)[:, None], hx(SAN), hx(VANG))))(np.arctan2(P[:, 2], P[:, 0]), np.hypot(P[:, 0], P[:, 2])), [-.85, -.25, -.85], [.85, .25, .85], .017, 'vo')
@bt(1.9, 0, 14, 0)
def do_tham(g):  # mắt đại bàng chạm trên vỏ
    def f(P): x, y, z = P.T; k = np.clip(1 - (x / .82) ** 2, 0, 1); d = np.maximum(np.abs(z) - .46 * k, np.abs(y) - .10) * .7 - .03; R = np.hypot(x, z); c = np.where((np.abs(z) > .46 * k - .09)[:, None], hx('#a8744e'), hx(NGA_)); return d, c
    dung(g, f, [-.95, -.2, -.6], [.95, .2, .6], .017, 'xuong'); dung(g, cau([0, -.12, 0], [.32, .14, .32], NGOC), [-.4, -.3, -.4], [.4, .05, .4], .016, 'mat'); dung(g, cau([0, -.24, 0], [.15, .07, .15], '#14303a'), [-.2, -.34, -.2], [.2, -.1, .2], .012, 'mat'); dung(g, cau([-.08, -.31, .09], .045, '#ffffff'), [-.15, -.37, .02], [0, -.24, .16], .009, 'mat'); a = np.linspace(-.9, .9, 7); phien(np.c_[np.sin(a) * .55, 0 * a, .30 + .16 * np.cos(a)], np.c_[np.sin(a), 0 * a, np.cos(a)], np.tile([0, -1., 0], (7, 1)), .36, .15, np.array([hx((SAN, VANG)[i % 2]) for i in range(7)]), 'vai', .04, .1, g, 8)
@bt(2.1, .75, 14, -10)
def dau_hang(g): coc(g, (-.45, 0, 0), (-.45, 0, 1.6), .06, '#a8744e', .08, day=(.85,)); co_phe(g, (-.45, 0, .0), 1.6, .95, .85, 3, '#fbf4e4'); tang(g, (-.45, 0, .06), .28, 3, '#8f8799', .5)
@bt(2.0, 0, 16, -12)
def hiep_dinh(g):  # vỏ sò buộc dây, vật làm tin
    [dia(g, (s * .34, .05 * s, .06), .40, .07, m, 'xuong', tr=lambda R, a, c, m=m: hx(m) * (1 + .16 * np.cos(a * 18))[:, None]) for s, m in ((-1, '#f29a86'), (1, '#8fd0cc'))]; soi([(np.array([[-.6 + 1.2 * t, -.16 - .06 * math.sin(t * 9), .06 + .08 * math.sin(t * 12)] for t in np.linspace(0, 1, 40)]), [.045] * 40)], DAY, 'long', g); [soi([(np.array([[.02, -.2, .04], [s * .16, -.24, -.3], [s * .24, -.2, -.62]]), [.04] * 3)], SAN, 'vai', g) for s in (-1, 1)]
def may(g, p, k, mau): f = [cau([x, y, z], r, mau) for x, y, z, r in ((0, 0, 0, .42), (-.46, .02, -.10, .30), (.46, .02, -.08, .32), (.20, -.05, .22, .32), (-.22, -.05, .16, .30))]; o = khop('may', g, p); o.scale = [k] * 3; dung(o, gop(.06, *f), [-.9, -.6, -.5], [.9, .6, .7], .024, 'long')
@bt(1.9, .55, 12, 0)
def tt_giong_set(g):
    may(g, (0, .1, .95), .95, '#5d6f8e'); q = [(.10, .68), (-.22, .28), (.02, .30), (-.16, -.12), (.30, .40), (.08, .40), (.30, .68)]
    def f(P):
        x, z = P[:, 0], P[:, 2]; ins = np.zeros(len(P), bool); d = np.full(len(P), 9.); n = len(q)
        for i in range(n): (x0, z0), (x1, z1) = q[i], q[(i + 1) % n]; e = np.array([x1 - x0, z1 - z0]); t = np.clip(((x - x0) * e[0] + (z - z0) * e[1]) / (e @ e), 0, 1); d = np.minimum(d, np.hypot(x - x0 - e[0] * t, z - z0 - e[1] * t)); ins ^= ((z0 > z) != (z1 > z)) & (x < (x1 - x0) * (z - z0) / (z1 - z0 + 1e-9) + x0)
        return np.maximum(np.where(ins, -d, d), np.abs(P[:, 1] + .35) - .06) - .03, np.broadcast_to(hx('#ffd23f'), P.shape)
    dung(g, f, [-.4, -.5, -.3], [.45, -.2, .8], .014, 'lua')
@bt(1.9, .55, 12, 0)
def tt_mua_dam(g): may(g, (0, .1, .92), .95, '#8ea6bd'); [dung(khop('g', g, (x, -.2, z)), gop(.03, cau([0, 0, 0], .085, '#4fb8ea'), ong([0, 0, .04], [.05, 0, .26], .07, .004, '#8fdcf6')), [-.12, -.12, -.12], [.16, .12, .32], .012, 'mat') for x, z in ((-.45, .28), (0, .20), (.42, .30), (-.24, -.05), (.20, -.10))]
@bt(2.35, .5, 14, 0)
def tt_lu_tuyet_tan(g):  # sóng cuộn
    def f(P): x, y, z = P.T; h = .30 + .62 * np.exp(-((x + .30) / .42) ** 2) - .10 * x; r = np.hypot(x - .20, z - .52); d = np.maximum(np.maximum(z - h, -z), np.abs(y) - .36); d = np.maximum(d, .30 - r) * .7; k = np.clip((.40 - r) / .07, 0, 1)[:, None] * (z > .30)[:, None]; return d, hx('#2f9fd0') * (.75 + .5 * np.clip(z, 0, 1))[:, None] * (1 - k) + hx('#f4fcff') * k
    dung(g, f, [-1, -.42, -.05], [1, .42, 1.1], .021, 'mat'); may(g, (.0, -.1, .98), .30, '#f4fcff'); qua(g, [(.62, -.36, .30), (.80, -.32, .24), (-.72, -.36, .20)], .11, '#f4fcff')
@bt(1.8, 0, 10, 12)
def tt_ret_muon(g):  # bông tuyết băng
    for i in range(6): o = khop_x('n', g, (0, 0, 0), y=i * 60); coc(o, (0, 0, 0), (0, 0, .78), .075, '#bfeaf8', loai='mat'); [coc(o, (0, 0, .44), (s * .22, 0, .66), .055, '#e2f7ff', loai='mat') for s in (-1, 1)]
    dung(g, cau([0, -.05, 0], [.18, .14, .18], '#ffffff'), [-.25] * 3, [.25] * 3, .015, 'mat')
@bt(2.3, .45, 18, 0)
def tt_sat_lo(g): dung(g, lambda P: ((lambda x, y, z: np.maximum.reduce([(z - (.95 - .62 * (x + .75)) - .05 * nhieu(P, 5, 2)) * .75, -z, np.abs(y) - .42, -.85 - x, x - .75]))(*P.T), hx('#a5785a') * (1 + .18 * nhieu(P, 6, 3))[:, None]), [-.95, -.5, -.05], [.9, .5, 1.15], .024, 'da_tang'); [tang(g, p, r, s, '#b7a59a', .9) for p, r, s in (((-.15, -.2, .78), .22, 2), ((.35, -.25, .52), .26, 3), ((.80, -.3, .20), .24, 5), ((.45, -.6, .14), .16, 7))]; phien([[-.70, 0, 1.0]] * 3, [[-.3, 0, 1], [.3, 0, 1], [0, -.3, 1]], [[0, -1, 0]] * 3, .35, .16, np.tile(hx('#6fae58'), (3, 1)), 'vai', .1, 0, g)
@bt(1.9, .0, 14, 0)
def mua_xuan(g): a = np.arange(6) * 1.0472; phien(np.c_[np.sin(a) * .10, 0 * a, np.cos(a) * .10], np.c_[np.sin(a), 0 * a - .15, np.cos(a)], np.tile([0, -1., 0], (6, 1)), .72, .58, np.array([hx('#f7a6bd'), hx('#fcc3d2')] * 3), 'vai', -.12, -.12, g, 12); dung(g, cau([0, -.10, 0], [.20, .12, .20], '#ffcf4a'), [-.28, -.28, -.28], [.28, .1, .28], .014, 'long')
def vai(mau, f, k=.78):  # huy hiệu vai trò: hình trên mặt da căng tròn
    def v(g): dia(g, (0, .14, 0), .80, .07, mau, 'dathu', tr=lambda R, a, c: np.where((R > .86)[:, None], hx(NGA_), hx(mau) * (1.1 - .3 * R)[:, None])); o = khop('n', g, (0, -.16, 0)); o.scale = [k] * 3; f(o)
    return v
def _giao(o, z=0): m = khop_x('gi', o, (0, 0, 0), y=z); coc(m, (0, 0, -.95), (0, 0, .55), .055, '#c08a5a', day=(.93,)); dung(m, ong([0, 0, .55], [0, 0, .98], .16, .004, '#e4e9f2'), [-.2, -.2, .4], [.2, .2, 1.02], .015, 'da_tang')
def _cung(o): a = np.linspace(-1.15, 1.15, 26); q = np.c_[.05 + .62 * np.cos(a), 0 * a, .90 * np.sin(a)]; soi([(q, [.075] * 26)], '#a8623a', 'go', o); soi([(q[[0, -1]], [.018] * 2)], '#fbf3e0', 'long', o); m = khop_x('t', o, (0, -.05, 0), y=90); coc(m, (0, 0, -.62), (0, 0, .62), .035, '#e2c58b'); dung(m, ong([0, 0, .60], [0, 0, .86], .11, .004, '#6fbf4a'), [-.15] * 2 + [.5], [.15] * 2 + [.9], .012, 'vai')
def _gio(o): a = np.linspace(-.2, 1.25, 6); phien(np.c_[-.5 + .10 * np.arange(6), 0 * a, -.45 + .05 * np.arange(6)], np.c_[np.cos(a), 0 * a, np.sin(a)], np.tile([0, -1., 0], (6, 1)), np.linspace(1.35, .85, 6), .26, np.array([hx('#fbf4e4'), hx('#bfe3e6')] * 3), 'vai', .10, .12, o, 10)
def _mai(o):
    def f(P): d = np.maximum(np.linalg.norm(P / [.80, .55, .62], axis=1) - 1, -1) * .55; d = np.maximum(d, -P[:, 2] - .22); u = np.sin(P[:, 0] * 9) * np.sin(P[:, 2] * 9 + 1); return d - .02 * np.clip(u * 2, 0, 1), hx('#5f9a62') * (1 + .35 * np.clip(u * 3, -1, 1))[:, None]
    dung(o, f, [-.9, -.65, -.3], [.9, .65, .75], .022, 'vo'); dung(o, cau([.86, -.1, -.18], [.24, .20, .18], '#c9a06a'), [.5, -.4, -.45], [1.2, .2, .1], .016, 'da'); [dung(o, cau([x, -.2, -.36], [.16, .16, .18], '#c9a06a'), [x - .2, -.42, -.6], [x + .2, .05, -.12], .015, 'da') for x in (-.45, .42)]
def _lao(o): _giao(o, 40); t = np.linspace(0, 1, 60); soi([(np.c_[-.45 + .34 * np.cos(t * 13), -.12 + 0 * t, -.35 + .28 * np.sin(t * 13)], [.045] * 60)], DAY, 'long', o)
def _bun(o): dung(o, gop(.06, cau([0, 0, -.12], [.34, .2, .46], '#8a6242'), cau([.02, 0, .36], [.34, .18, .24], '#8a6242'), *[cau([(i - 1.7) * .19, 0, .80 - abs(i - 1.2) * .09], .105 - .008 * i, '#8a6242') for i in range(5)]), [-.55, -.3, -.7], [.55, .3, .9], .02, 'vo'); qua(o, [(-.62, 0, .1), (.58, 0, -.28), (.6, 0, .42)], .10, '#8a6242')
def _lua(o): m = khop('l', o, (0, 0, -.62)); m.scale = [2.7] * 3; dung(m, to(gop([.05, .04, .04], ong([0, 0, .06], [.02, 0, .24], .14, .09, '#ff7a24'), ong([.02, 0, .24], [-.02, 0, .52], .09, .004, '#ff5a1c'), ong([-.07, 0, .08], [-.17, 0, .36], .07, .004, '#ff7a24'), ong([.08, 0, .08], [.18, 0, .32], .06, .004, '#ff7a24')), lambda P: (np.clip(1.3 - np.hypot(P[:, 0] / .10, (P[:, 2] - .10) / .18), 0, 1), '#ffe27a')), [-.28, -.18, -.1], [.28, .18, .56], .012, 'lua')
def _vot(o): m = khop_x('v', o, (0, 0, 0), y=35); coc(m, (0, 0, -1.0), (0, 0, .0), .065, '#c08a5a'); dung(m, cau([0, 0, .42], [.26, .06, .50], '#b87848'), [-.35, -.15, -.15], [.35, .15, 1.0], .016, 'go'); z = np.linspace(.08, .76, 6); [phien(np.c_[0 * z + s * .20, 0 * z, z], np.c_[0 * z + s, 0 * z, 0 * z + .3], np.tile([0, -1., 0], (6, 1)), .22, .15, np.tile(hx('#fbf4e4'), (6, 1)), 'xuong', 0, .2, m) for s in (-1, 1)]
def _luy(o): [coc(o, (x, 0, -.55), (x + .02, 0, h), .12, m, .16) for x, h, m in ((-.52, .45, '#a8683e'), (-.26, .60, '#8f5636'), (0, .50, '#b8784a'), (.26, .62, '#8f5636'), (.52, .46, '#a8683e'))]; [soi([(np.array([[-.68, -.12, z], [0, -.15, z - .03], [.68, -.12, z]]), [.05] * 3)], DAY, 'long', o) for z in (-.22, .16)]
def _ho(o): dung(o, cau([0, 0, -.25], [.80, .12, .36], '#2b1a14'), [-.9, -.2, -.7], [.9, .2, .2], .018, 'da'); [coc(o, (x, -.10, -.40), (x, -.10, h), .07, NGA_, .26, loai='xuong') for x, h in ((-.44, .28), (-.15, .48), (.15, .44), (.44, .26))]
for _k, _m, _f in (('vach_da', '#8f87a0', _giao), ('cung_bup', '#4f9f5a', _cung), ('cuoi_gio', '#3f9fb0', _gio), ('cuoi_mai', '#c9a45a', _mai), ('lao_day', '#2f86c9', _lao), ('loi_bun', '#d3b98a', _bun), ('quang_lua', '#5a3a4a', _lua), ('sao_vot', '#2f8f86', _vot), ('keo_luy', '#8dab5a', _luy), ('bay_ho', '#c9804a', _ho)): B[f'vai_{_k}'] = (vai(_m, _f), 1.95, 0, 8, 0)
def main(ra, ds):
    from xuat_vat import len_mau
    os.makedirs(ra, exist_ok=True)
    for k in ds or B:
        try:
            f, khung, tam, cao, xoay = B[k]; canh.moi(320, 320, int(os.environ.get('MAU', 32))); do_vat.CO_LUA[0] = True; g = canh.khop('goc'); f(g); g.rotation_euler = (0, 0, rad(xoay)); canh.den((-1, -1.1, 1.7), 3.9, (1, .92, .78), 14); canh.den((1.2, .8, .9), 3.0, (.55, .85, 1), 10).data.use_shadow = False; canh.may(cao, (0, 0, tam), khung * {'hanh_quan': 1.22, 'do_tham': 1.14, 'hoi_quan': 1.08}.get(k, 1)); canh.xuat(f'{ra}/{k}.png'); len_mau(Image.open(f'{ra}/{k}.png')).save(f'{ra}/{k}.png')
        except Exception: import traceback; print('LOI', k); traceback.print_exc()
if __name__ == '__main__': main(sys.argv[1], sys.argv[2:])
