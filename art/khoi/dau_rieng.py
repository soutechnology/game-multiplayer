"""Đầu và đồ mặc riêng cho từng loại quân, nhìn là biết làm việc gì. Đầu nặn trong khớp 'dau'; đồ mặc nặn trên khuôn thân chung rồi voc_linh bóp theo vóc.
Mặt nhìn về -y."""
import math
import numpy as np
from hinh_khoi import *
from canh import luoi, soi, khop
R = np.random.RandomState; v = np.array; SAM = '#241712'; XUONG_ = '#d8c49a'
def _nd(): import nguoi_dam; return nguoi_dam
def mat_nguoi(cha, da, son=None, ham=1., mui=1.):
    """Khuôn mặt người để trần. son(P): chỗ sơn màu phe. ham: hàm to nhỏ."""
    A, B = da; f = gop([.04, .03, .03, .02, .02], cau([0, .01, .01], [.150, .162, .172], A), cau([0, -.085, -.095], [.100 * ham, .085, .075 * ham], A), ong([-.085, -.140, .048], [.085, -.140, .048], .022, .022, B), ong([0, -.165, .04], [0, -.165 - .040 * mui, -.025], .020, .034 * mui, B), cau([0, .02, -.02], [.172, .05, .05], A))
    if son: f = to(f, lambda P: (son(P) * 1., 'phe'))
    for g in (-1, 1): f = khoet(.008, f, cau([g * .062, -.175, .018], [.036, .035, .022], SAM), SAM)
    f = khoet(.006, f, cau([0, -.185, -.105], [.045 * ham, .03, .010], SAM), SAM); luoi(*duc(f, [-.21, -.27, -.2], [.21, .22, .22], .0095), 'da', cha)
    for g in (-1, 1): luoi(*duc(cau([g * .060, -.142, .018], [.021, .014, .015], '#f3e9d0'), [g * .06 - .03, -.17, -.01], [g * .06 + .03, -.12, .045], .004), 'mat', cha)
def _soi(cha, ds, mau, loai='long'): soi(ds, mau, loai, cha)
def lau(cha, da, L):
    """Sào Vót: mặt sơn dọc, búi tóc dựng cao như ngọn sào, cắm lông dài."""
    mat_nguoi(cha, da, lambda P: (np.abs(np.abs(P[:, 0]) - .055) < .018) & (P[:, 1] < 0) & (P[:, 2] < .16), .85); g = R(3)
    luoi(*duc(gop([.03, .03, .02], cau([0, .03, .09], [.150, .150, .100], SAM), ong([0, .05, .16], [0, .07, .42], .070, .050, SAM), ong([0, .07, .42], [0, .10, .60], .050, .012, SAM)), [-.18, -.15, 0], [.18, .22, .66], .011), 'long', cha)
    for z in (.22, .30, .38): soi([(v([[math.cos(a) * .068, .06 + math.sin(a) * .068, z] for a in np.linspace(0, 6.4, 20)]), [.017] * 20)], 'phe' if z != .30 else XUONG_, 'vai', cha)
    _soi(cha, [(v([[0, .09, .50], [x, .16, .72], [x * 2.2, .28, .84]]), [.012, .036, .004]) for x in (-.09, 0, .09)], 'phe', 'vai')
def chuot(cha, da, L):
    """Bẫy Hố: trùm da chuột chũi, mõm hồng dài, răng cửa, ria."""
    nd = _nd(); nd.mat_toi(cha, .012, '#ffcf6a'); C = L[0]
    f = gop([.06, .04, .03, .03], nd.trum(C), ong([0, -.04, .16], [0, -.36, .10], .135, .058, C), cau([0, -.42, .10], [.052, .045, .045], '#d98a80'), cau([-.18, .04, .19], [.055, .035, .060], '#c98a78'), cau([.18, .04, .19], [.055, .035, .060], '#c98a78'))
    f = to(f, lambda P: (((np.abs(P[:, 2] - .19 + .1 * P[:, 1]) < .030) & (P[:, 1] > -.12) & (P[:, 1] < .14) & (np.abs(P[:, 0]) < .16)) * 1., 'phe')); luoi(*duc(gon(f, .007, 16, 3, .25), [-.27, -.50, -.24], [.27, .32, .32], .012), 'dathu', cha)
    luoi(*duc(gop(.006, hop([-.022, -.375, .025], [.019, .014, .050], .008, '#efe3c4'), hop([.022, -.375, .025], [.019, .014, .050], .008, '#efe3c4')), [-.06, -.41, -.05], [.06, -.34, .09], .006), 'xuong', cha)
    for g in (-1, 1): luoi(*duc(cau([g * .078, -.235, .185], [.022, .018, .020], '#120c0d'), [g * .078 - .03, -.27, .15], [g * .078 + .03, -.20, .22], .005), 'mat', cha)
    _soi(cha, [(v([[g * .04, -.37, .09], [g * .16, -.40, .10 + z], [g * .24, -.36, .09 + 2 * z]]), [.007, .006, .002]) for g in (-1, 1) for z in (-.04, 0, .04)], '#e8dcc0')
def bup(cha, da, L):
    """Cung Búp: cô xạ thủ, mũ là búp hoa hồng tía bọc lá, bím tóc dài."""
    mat_nguoi(cha, da, lambda P: (np.abs(P[:, 2] - .010) < .030) & (np.abs(P[:, 0]) > .075) & (P[:, 1] < .0), .72, .75); T = '#3a1f1a'
    luoi(*duc(cau([0, .035, .035], [.168, .160, .165], T), [-.2, -.05, -.16], [.2, .22, .22], .012), 'long', cha)
    for i in range(6):  # đài lá
        a = i / 6 * 6.283 + .3; d = v([math.sin(a), math.cos(a) , 0]); luoi(*duc(ong(d * .13 + [0, .03, .10], d * .235 + [0, .03, .19], .050, .012, '#5d8a3c'), [-.32, -.30, .02], [.32, .34, .27], .012), 'vai', cha)
    def f(P):
        x, y, z = P.T; y = y - .03 - .35 * (z - .1) ** 2; t = np.clip((z - .10) / .42, 0, 1); a = np.arctan2(x, y); r = .165 * np.sin(np.pi * np.clip(t * .93 + .07, 0, 1) ** .62) ** .8 * (1 + .10 * np.cos(a * 3 + t * 4)) + .003; d = np.maximum(np.hypot(x, y) - r, np.maximum(.10 - z, z - .52)); return d * .7, hx('#e06a96') * (1 - t[:, None]) + hx('#8f2f6d') * t[:, None] + .25 * np.clip(np.cos(a * 3 + t * 4), 0, 1)[:, None] * .3
    luoi(*duc(f, [-.21, -.20, .08], [.21, .30, .54], .011), 'vai', cha)
    b = [ong([.02 * (-1) ** i, .17 + .035 * i ** .5, -.02 - .075 * i], [-.02 * (-1) ** i, .19 + .035 * i ** .5, -.08 - .075 * i], .046 - .003 * i, .044 - .003 * i, T) for i in range(8)]; luoi(*duc(gop([.008] * 7, *b), [-.09, .08, -.72], [.09, .36, .05], .011), 'long', cha); luoi(*duc(cau([0, .30, -.62], [.045, .045, .035], 'phe'), [-.07, .22, -.68], [.07, .37, -.56], .010), 'vai', cha)
def phi(cha, da, L):
    """Lao Dây: đầu cạo hai bên, bờm lông dựng, quai xanh ngang mắt, khuyên xương."""
    mat_nguoi(cha, da, lambda P: (np.abs(P[:, 2] - .020) < .038) & (P[:, 1] < .05), 1.12); _nd().sung(cha, 'mao'); 
    for g in (-1, 1): soi([(v([[g * .17, .0 + .055 * math.cos(a), -.07 + .055 * math.sin(a)] for a in np.linspace(0, 6.4, 20)]), [.012] * 20)], XUONG_, 'xuong', cha)
def cua(cha, da, L):
    """Cưỡi Mai: mũ mai cua tím, hai mắt cuống, râu bện dài phủ ngực."""
    mat_nguoi(cha, da, None, 1.2, 1.3); C = '#5a2c86'
    f = gop([.04, .03, .03, .02, .02], cau([0, .03, .12], [.235, .215, .130], C), ong([-.20, .0, .10], [-.33, -.02, .15], .055, .008, '#d98a3c'), ong([.20, .0, .10], [.33, -.02, .15], .055, .008, '#d98a3c'), ong([-.08, -.12, .20], [-.10, -.16, .34], .026, .024, C), ong([.08, -.12, .20], [.10, -.16, .34], .026, .024, C)); f = khoet(.015, f, cau([0, -.03, -.03], [.175, .22, .125], SAM), SAM); f = to(f, lambda P: (((np.abs(P[:, 0]) < .045) & (P[:, 2] > .15)) * 1., 'phe'))
    luoi(*duc(gon(f, .006, 18, 3, .2), [-.36, -.24, .0], [.36, .28, .40], .011), 'vo', cha)
    for g in (-1, 1): luoi(*duc(cau([g * .10, -.165, .365], .042, '#ffb52e'), [g * .1 - .06, -.23, .30], [g * .1 + .06, -.10, .43], .008), 'mat_lua', cha)
    rau_dai(cha, '#c9b48c', .42, 90)
def rau_dai(cha, mau, dai, n, rong=.115, seed=5):
    g = R(seed); ds = []
    for i in range(n): a = v([g.uniform(-rong, rong), -.13 + g.uniform(-.03, .03), -.09 - g.uniform(0, .05)]); l = dai * (1 - 2.2 * abs(a[0])) * g.uniform(.8, 1.1); ds.append((v([a, a + [0, -.06, -l * .4], [a[0] * .5, -.17, a[2] - l]]), [.020, .024, .004]))
    soi(ds, mau, 'long', cha)
def gio_(cha, da, L):
    """Cưỡi Gió: khăn che mũi miệng, tóc đỏ lửa bay ngược ra sau."""
    mat_nguoi(cha, da, lambda P: (P[:, 2] < -.015) & (P[:, 1] < .12), .8); g = R(6); ds = []
    luoi(*duc(cau([0, .035, .045], [.170, .165, .165], '#7a2f1c'), [-.2, -.07, -.1], [.2, .23, .24], .012), 'long', cha)
    for i in range(110): t = g.uniform(-1.5, 1.5); a = v([math.sin(t) * .14, .06 + math.cos(t) * .08, g.uniform(0, .19)]); l = g.uniform(.35, .75); ds.append((v([a, a + [0, l * .4, .07], a + [g.normal() * .06, l * .8, .02 + g.normal() * .05], a + [g.normal() * .09, l, -.05 + g.normal() * .06]]), [.022, .026, .018, .003]))
    soi(ds, '#a8431f', 'long', cha); soi([(v([[math.sin(a) * .176, .03 - math.cos(a) * .172, .095] for a in np.linspace(0, 6.4, 30)]), [.018] * 30)], XUONG_, 'vai', cha)
def da_(cha, da, L):
    """Lăn Đá: đầu trọc đội phiến đá, râu trắng to như mây."""
    mat_nguoi(cha, da, None, 1.25, 1.5); D = '#6a6c80'
    luoi(*duc(gon(gop([.012] * 4, hop([0, .03, .165], [.185, .175, .040], .03, D), hop([-.07, .06, .235], [.105, .110, .040], .03, '#7d7f92'), hop([.07, .02, .235], [.095, .110, .036], .03, '#5b5d70'), hop([.0, .05, .295], [.085, .080, .035], .025, D), hop([0, -.12, .13], [.145, .05, .028], .02, '#5b5d70')), .012, 11, 4, .3), [-.24, -.22, .08], [.24, .26, .37], .011), 'da_tang', cha)
    rau_dai(cha, '#d9d3c4', .34, 150, .150); soi(_nd().tua(v([0, .05, -.02]), .15, .14, 60, .16, .02, 4, .6, .6, .9), '#d9d3c4', 'long', cha)
def tho(cha, da, L):
    """Thợ rìu: trọc đầu, băng trán, râu quai nón rậm."""
    mat_nguoi(cha, da, lambda P: (P[:, 2] > .085) & (P[:, 2] < .135), 1.15, 1.3); rau_dai(cha, '#7a3a1e', .22, 120, .135); soi(_nd().tua(v([0, .02, -.06]), .148, .13, 60, .09, .018, 4, .4, .5, .7), '#7a3a1e', 'long', cha)
def khan_co(cha, da, L):
    """Cô vác gỗ: khăn đội đầu màu phe thắt nút sau gáy, tóc thả."""
    mat_nguoi(cha, da, None, .75, .75); luoi(*duc(gop([.02, .02], khoet(.01, cau([0, .035, .06], [.175, .172, .150], 'phe'), hop([0, -.12, -.06], [.2, .2, .13], .02, 'phe')), cau([-.05, .23, .02], [.06, .05, .035], 'phe'), cau([.05, .23, .02], [.06, .05, .035], 'phe')), [-.21, -.16, -.12], [.21, .30, .24], .011), 'vai', cha); g = R(2)
    _soi(cha, [(v([[x, .15, -.02], [x * 1.4, .20, -.16], [x * 1.2 + g.normal() * .02, .17, -.36 + g.normal() * .04]]), [.024, .026, .004]) for x in np.linspace(-.12, .12, 26)], SAM)
def ach_trau(cha, da, L):
    """Kéo Lũy: đầu trâu nguyên con, sừng quặp rộng, khoen mũi."""
    C, D = '#4a3a3a', '#2c2224'; nd = _nd()
    f = gop([.06, .05, .03, .03], cau([0, .02, .06], [.200, .200, .180], C), ong([0, -.08, .02], [0, -.30, -.10], .140, .110, C), cau([0, -.355, -.12], [.115, .070, .085], '#8f7468'), ong([-.12, -.08, .14], [.12, -.08, .14], .055, .055, D), cau([0, .02, -.12], [.15, .15, .10], C)); 
    for g in (-1, 1): f = khoet(.006, f, cau([g * .045, -.42, -.10], [.022, .03, .018], D), D)
    f = to(f, lambda P: (((np.abs(P[:, 0]) < .040 + .06 * np.clip(P[:, 2], 0, 1)) & (P[:, 1] < .02) & (P[:, 2] > -.02)) * 1., 'phe')); luoi(*duc(gon(f, .007, 16, 3, .22), [-.25, -.46, -.26], [.25, .26, .28], .012), 'dathu', cha)
    nd.soi_cong([([[g * .14, .02, .16], [g * .42, .06, .16], [g * .62, .0, .36], [g * .60, -.08, .66]], .092, .006, 20) for g in (-1, 1)], '#cdb88e', cha)
    for g in (-1, 1): luoi(*duc(ong([g * .18, .04, .06], [g * .34, .08, .0], .050, .022, C), [min(g * .1, g * .4), -.03, -.05], [max(g * .1, g * .4), .15, .13], .011), 'dathu', cha)
    nd.mat_chay(cha, .075, -.175, .125, '#ff8a2e', 1.1); soi([(v([[.055 * math.cos(a), -.425, -.165 + .055 * math.sin(a)] for a in np.linspace(0, 6.4, 22)]), [.014] * 22)], XUONG_, 'xuong', cha)
DAU = {'lau': lau, 'chuot': chuot, 'bup': bup, 'phi': phi, 'cua': cua, 'gio': gio_, 'da': da_, 'tho': tho, 'khan_co': khan_co, 'trau': ach_trau}
# ---------- Đồ mặc, nặn trên khuôn thân chung ----------
def _bao(z0, z1, rx, ry, mau, day=.018, ho=0., nep=0., seed=0):
    """Vỏ ống quanh thân. rx, ry: hàm của z. ho: nửa góc hở sau lưng."""
    def f(P):
        x, y, z = P.T; X, Y = rx(z), ry(z); a = np.arctan2(x, -y); r = np.hypot(x / X, y / Y); w = np.sin(a * 11 + seed); d = np.maximum.reduce([np.abs(r - 1) * np.minimum(X, Y) - day - nep * w, z - z1, z0 + .02 * w - z, (np.abs(a) - math.pi + ho) * .2 if ho else z * 0 - 1]); mep = np.minimum(z1 - z, z - z0 - .02 * w) < .022; c = hx(mau) * (.85 + .25 * nhieu(P, 11, 3))[:, None]; return d * .7, np.where(mep[:, None], hx('phe') if mau != 'phe' else hx(XUONG_), c)
    return f
THAN_X = lambda z: np.interp(z, [-.4, 0, .12, .34, .48], [.30, .225, .215, .345, .40]); THAN_Y = lambda z: np.interp(z, [-.4, 0, .12, .34, .48], [.27, .185, .185, .245, .21])
def giap_da(th):
    """Vách Da: năm lớp da thú dày chồng nhau như vách."""
    for i, (z, k) in enumerate(((-.16, 1.34), (-.02, 1.28), (.12, 1.22), (.26, 1.12), (.40, 1.06))): luoi(*duc(_bao(z - .12, z + .06, lambda t, k=k: THAN_X(t) * k + .05 * np.clip(z - t, 0, 1), lambda t, k=k: THAN_Y(t) * k + .05 * np.clip(z - t, 0, 1), ('#6b4630', '#54352a')[i % 2], .020, 0, .008, i), [-.60, -.46, z - .16], [.60, .46, z + .09], .014), 'dathu', th)
def tap_de(th, mau='#6b4a2c'):
    """Tạp dề da lấm đất, túi đồ nghề."""
    def f(P): x, y, z = P.T; Y = THAN_Y(z) + .030; r = np.interp(z, [-.32, 0, .3, .42], [.20, .22, .17, .13]); d = np.maximum.reduce([np.abs(np.hypot(x / THAN_X(z), np.minimum(y, 0) / Y) - 1.04) * Y - .016, np.abs(x) - r, z - .43, -.32 - z, y]); mep = np.minimum(r - np.abs(x), np.minimum(.43 - z, z + .32)) < .020; k = ((np.abs(z - .10) < .06) & (np.abs(x) < .12)); c = np.where(k[:, None], hx('#8a6238'), hx(mau) * (.9 + .5 * nhieu(P, 8, 4))[:, None]); return d * .7, np.where(mep[:, None], hx('phe'), c)
    luoi(*duc(f, [-.26, -.36, -.35], [.26, .02, .46], .011), 'dathu', th)
def cuon_day(th, n=5):
    """Lao Dây: dây thừng quấn chéo cả ngực và vòng quanh hông."""
    t = np.linspace(0, 6.283, 40)
    for i in range(n): z0 = .28 + .030 * i; soi([(v([[math.sin(a) * (.33 + .012), -math.cos(a) * .275 , z0 + .20 * math.sin(a) - .02 * math.cos(a)] for a in t]), [.0165] * 40)], ('#d9b98a', '#c4a070')[i % 2], 'long', th)
    for i in range(3): soi([(v([[math.sin(a) * .255, -math.cos(a) * .215, .08 + .033 * i] for a in t]), [.0165] * 40)], '#d9b98a', 'long', th)
def ach(th):
    """Kéo Lũy: ách gỗ đè ngang gáy, dây kéo chéo ngực."""
    luoi(*duc(gon(gop([.03, .03], ong([-.70, .20, .56], [0, .22, .64], .062, .085, '#7a4b35'), ong([0, .22, .64], [.70, .20, .56], .085, .062, '#7a4b35')), .008, 14, 3, .25), [-.80, .05, .44], [.80, .36, .78], .014), 'go', th)
    for g in (-1, 1): soi([(v([[g * .60 + .068 * math.cos(a) * .3, .205 + .078 * math.cos(a), .575 + .078 * math.sin(a)] for a in np.linspace(0, 19, 60)]) + v([[.004 * i * -g, 0, 0] for i in range(60)]), [.014] * 60)], 'phe', 'vai', th)
    for g in (-1, 1): soi([(v([[g * .40, .10, .64], [g * .33, -.15, .56], [g * .10, -.255, .36], [g * -.10, -.235, .16], [g * -.24, -.10, .04]]), [.032] * 5)], '#c4a070', 'long', th)
def lo_lung(th):
    """Quăng Lửa: vò than cháy đeo sau lưng, chưa kể mấy quả bầu dầu."""
    luoi(*duc(gon(khoet(.02, gop(.04, cau([0, .40, .26], [.235, .215, .235], '#8f4a30'), ong([0, .40, .44], [0, .40, .56], .130, .165, '#8f4a30')), ong([0, .40, .40], [0, .40, .7], .10, .13, '#ff8a2e'), '#ff8a2e'), .008, 14, 3, .3), [-.28, .14, .0], [.28, .66, .60], .013), 'da_tang', th)
    soi([(v([[math.cos(a) * .232, .40 + math.sin(a) * .212, .27 + .02 * math.sin(a * 7)] for a in np.linspace(0, 6.3, 40)]), [.018] * 40)], 'phe', 'vai', th); return khop('lo', th, (0, .40, .52))
def khoac_luoi(th):
    """Thả Lưới: tấm lưới cá vắt từ vai xuống lưng, treo phao gỗ."""
    ds = []; g = lambda u, w: [(-.42 + .84 * u), .20 + .10 * w + .03 * math.sin(u * 9), .56 - .95 * w - .10 * math.sin(u * 3.14)]
    for i in range(11): ds += [(v([g((i + k * 10 * w) / 10 % 1.0001, w) for w in np.linspace(0, .099, 2)]), [.009] * 2) for k in ()]; ds.append((v([g(i / 10, w) for w in np.linspace(0, 1, 9)]), [.0115] * 9))
    for w in np.linspace(0, 1, 9): ds.append((v([g(u, w) for u in np.linspace(0, 1, 11)]), [.0115 if w else .022] * 11))
    soi(ds, '#e3d3a4', 'long', th)
    for i in range(0, 11, 2): p = g(i / 10, 1.03); luoi(*duc(cau(p, .052, '#b5573a'), v(p) - .07, v(p) + .07, .011), 'go', th)
def khan_bay(th):
    """Cưỡi Gió: khăn dài màu phe quấn cổ, hai đuôi bay thẳng ra sau."""
    soi([(v([[math.sin(a) * .155, -.03 - math.cos(a) * .145, .61 + .012 * a % .07] for a in np.linspace(0, 12.6, 50)]), [.040] * 50)], 'phe', 'vai', th)
    for g in (-1, 1):
        def f(P, g=g): x, y, z = P.T; t = np.clip((y - .08) / .85, 0, 1); d = np.maximum.reduce([np.abs(z - .62 - .07 * np.sin(t * 7 + g) - .05 * t) - .013, np.abs(x - g * (.06 + .10 * t)) - .055 - .035 * t, .08 - y, y - .93 + .1 * np.abs(np.sin(x * 40))]); return d * .7, np.where((t > .88)[:, None], hx(XUONG_), hx('phe') * 1.)
        luoi(*duc(f, [-.30, .05, .48], [.30, .96, .80], .013), 'vai', th)
def dai_cheo(th, mau='phe'): soi([(v([[.26, .06, .55], [.18, -.16, .50], [0, -.275, .33], [-.16, -.21, .16], [-.23, .0, .06], [-.10, .24, .22], [.14, .24, .44], [.26, .06, .55]]), [.030] * 8)], mau, 'vai', th)
MAC_DO = {'giap_da': giap_da, 'tap_de': tap_de, 'cuon_day': cuon_day, 'ach': ach, 'lo_lung': lo_lung, 'khoac_luoi': khoac_luoi, 'khan_bay': khan_bay, 'dai_cheo': dai_cheo}
# ---------- Sơn mình: mỗi loại quân một kiểu, đều dùng màu phe ----------
def son_minh(kieu, P):
    x, y, z = P.T; tr = (y < .06) & (z > .02) & (z < .54)
    if kieu == 'doc': return tr & (np.abs(np.abs(x) - .10) < .022)  # hai sọc dọc
    if kieu == 'ngang': return (np.abs(((z + .02 * np.sin(x * 20)) / .085) % 1 - .5) < .20) & (z > .08) & (z < .50)  # vằn ngang quanh mình
    if kieu == 'dom': return tr & (np.hypot((x / .11) % 1 - .5, (z / .11) % 1 - .5) < .26)
    if kieu == 'tron': return tr & (np.abs(np.hypot(x, z - .33) - .13) < .024)  # vòng tròn giữa ngực
    if kieu == 'suon': return tr & (np.abs(x) > .05) & (np.abs(((z - .35 * np.abs(x)) / .075) % 1 - .5) < .22) & (z > .16)  # vẽ xương sườn
    if kieu == 'cheo': return (np.abs(np.abs(x * .62 + (z - .33) * .8 + .02) - .05) < .024) & (y < .02) & (z < .52) & (z > .16)
    return np.zeros(len(P), bool)
