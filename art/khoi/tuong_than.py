"""Thân tướng vạm vỡ: tỉ lệ, dáng đứng, cơ bắp, bàn tay, đồ mặc chung. Mượn chất liệu, lông và khối của tuong_dem.py.
Mỗi mặt lưới và mỗi búi lông được ghi vào CU_DONG để uon_hinh() bẻ theo nhịp thở và gió khi làm hình chuyển động."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
_argv, sys.argv = sys.argv, [sys.argv[0], 'dam']
import tuong_dem as td
sys.argv = _argv
import numpy as np, bpy
from hinh_khoi import *
from tuong_dem import V, RS, _huong, cong, giua, dung, dung_o, ong_cong, rai, long, ban_tay

# ---------- Ghi lại mọi vật để cử động ----------
CU_DONG = []  # (vật, điểm gốc, loại, độ mềm từng điểm)
NHAN = ['than', None]  # loại vật đang nặn: than, dau, tay, vai_bay, vu_khi
def nhan(loai, mem=None): NHAN[:] = [loai, mem]
def _ghi(o, P): m = NHAN[1](P) if callable(NHAN[1]) else np.zeros(len(P)); CU_DONG.append((o, np.array(P, 'f4'), NHAN[0], np.asarray(m, 'f4')))
_luoi, _long = td.luoi, td.long
def luoi(v, t, mau, loai):
    v = np.asarray(v, float); mau = np.broadcast_to(hx(mau) if isinstance(mau, str) else mau, (len(v), 3)); o = _luoi(v, t, mau, loai); _ghi(o, v); return o
def long_ghi(goc, *a, **kw):
    goc = np.asarray(goc, float); truoc = set(bpy.data.objects); _long(goc, *a, **kw); o = (set(bpy.data.objects) - truoc).pop(); n = o.data.attributes['position'].data; P = np.empty(len(n) * 3, 'f4'); n.foreach_get('vector', P); P = P.reshape(-1, 3); doan = len(P) // len(goc)
    m = NHAN[1](P) if callable(NHAN[1]) else np.zeros(len(P)); u = np.tile(np.linspace(0, 1, doan) ** 1.6, len(goc)); g = np.repeat(goc, doan, 0); dai = np.linalg.norm(P - g, axis=1); CU_DONG.append((o, P, NHAN[0], np.asarray(m + u * np.clip(dai / .12, .3, 3) * .35, 'f4')))
td.CHAT['sang'] = (.5, 0, [], 0, 0, 5)  # dịu lại để giữ được màu mắt và lửa
td.luoi, td.long = luoi, long_ghi; long = long_ghi

# ---------- Dáng ----------
THE = {  # tay trái: khuỷu và cổ tay, tính từ vai
    'hong': ((.30, .07, -.26), (-.07, -.13, -.42)), 'gio': ((.27, -.07, -.27), (.23, -.37, -.10)), 'dang': ((.33, .0, -.22), (.44, -.22, -.40)), 'xuoi': ((.25, .08, -.30), (.27, -.10, -.56))}
def dang(vai=.40, co=1.42, dau=1.12, chan=.80, tay=1.55, vk=1.42, da='#a9694a', da2='#83492f', phe='#7d5fc7', cui=0., khuyu_p=(-.24, -.02, -.30), nam_p=(-.56, -.36, 1.12), khuyu_t=(.29, .07, -.285), co_t=(.33, -.13, -.525), nghieng=(6, 0, 6), the=None, buoc=(1., 1.)):
    """Đặt tỉ lệ và khớp. nam_p: chỗ tay phải nắm vũ khí (toạ độ thật). khuyu, co_t: tính từ vai. cui: khom lưng. nghieng: đầu cúi, nghiêng, quay (độ)."""
    if the: khuyu_t, co_t = THE[the]
    dz = -(1 - chan) * .98; s_ = vai - .285; g = {}; g.update(TL=dict(vai=vai, dau=dau, co=co, tay=tay, vk=vk, chan=chan, sung=1.25), k=co, vai=vai, ch=chan, dz=dz, s_=s_, DA=da, DA2=da2, PHE=phe)
    g['hong'] = V(.02, 0, 1.0 + dz); g['nguc'] = V(0, -.02 - cui * .5, 1.44 + dz - cui * .2); g['co_'] = V(-.01, -.045 - cui, 1.69 + dz - cui * .5); g['dau'] = V(-.02, -.165 - cui * 1.5, 1.80 + dz - cui * .7 + .03 * (dau - 1))
    vz = 1.575 + dz - cui * .35; g['VT'], g['VP'] = V(vai, .01 - cui * .7, vz), V(-vai, .01 - cui * .7, vz); g['KP'] = g['VP'] + V(*khuyu_p); g['NAM'] = V(*nam_p); e = g['KP'] - g['NAM']; g['CP'] = g['NAM'] + e / np.linalg.norm(e) * .118
    g['KT'] = g['VT'] + V(*khuyu_t); g['CT'] = g['VT'] + V(*co_t)
    g['HT'], g['HP'] = V(.12, 0, .98 + dz), V(-.10, 0, .98 + dz); g['GT'], g['GP'] = V(.27 + s_, -.05, .53 * chan), V(-.25 - s_, -.15, .54 * chan); g['BT'], g['BP'] = V(.36 + s_, .10, .09), V(-.33 - s_, -.02, .09)
    for q, w in (('GT', buoc[0]), ('BT', buoc[0]), ('GP', buoc[1]), ('BP', buoc[1])): g[q] = g[q] * [w, 1, 1]
    g['Rd'] = quay(x=nghieng[0], y=nghieng[1], z=nghieng[2]); g['qd'] = dau * 1.18
    g['KC'], g['EOX'], g['DAIR'] = co, .215 + s_ * .62, (.184 + s_ * .38, .146)
    for a, b in g.items(): setattr(td, a, b)
    CU_DONG.clear(); nhan('than'); return g
def D(p): return np.asarray(p, float) * td.qd @ td.Rd.T + td.dau  # từ toạ độ đầu sang toạ độ thật: mặt nhìn về -y, mắt ở (±.05, -.11, .02)
def Dh(h): return np.asarray(h, float) @ td.Rd.T

def truoc(f, x, z, tu=-.6, s=1):
    """Mặt trước của khối f tại (x, z): đi từ ngoài vào theo trục y."""
    x, z = np.broadcast_arrays(np.atleast_1d(np.asarray(x, float)), np.asarray(z, float)); y = np.full(len(x), float(tu))
    for _ in range(60): y += s * np.clip(f(np.c_[x, y, z])[0], -.02, .05) * .8
    return y

# ---------- Cơ thể ----------
THAN = {}
def co_the(ve_son=None):
    """Lồng ngực, ngực, bụng sáu múi, cơ liên sườn, vai ba múi, tay, đùi. Rãnh giữa các múi được khoét riêng nên nhìn rõ khối."""
    k, vai, dz, s_, ch, DA, DA2 = td.k, td.vai, td.dz, td.s_, td.ch, td.DA, td.DA2; hong, nguc, co_ = td.hong, td.nguc, td.co_; VT, VP = td.VT, td.VP; day = .6 + .4 * k; T = '#5b2f20'
    nen = gop(.05, cau(nguc + V(0, .02, .01), [.215 * (.5 + .5 * k) + s_ * .55, .142 * day, .215], DA), cau(giua(hong, nguc, .42), [.150 * (.55 + .45 * k) + s_ * .22, .112 * (.7 + .3 * k), .17], DA), cau(hong, [.162 + s_ * .3, .122, .12], DA2), ong(co_ + V(0, .04, -.11), co_ + V(0, 0, .09), .078 * day, .064 * day, DA))
    Y = lambda x, z: float(truoc(nen, x, z)[0]); B, S = [], []; A = lambda s, *f: (B.extend(f), S.extend([s] * len(f)))
    for s in (-1, 1):
        A(.030, ong(co_ + V(s * .03, .045, .02), V(s * (vai - .05), .030 + VT[1], VT[2] + .035), .064 * k, .056 * k, DA))                        # cầu vai
        A(.030, cau(nguc + V(s * (.170 + s_ * .42), .05, -.05), [.070 * k ** .5, .11, .20], DA, quay(y=s * -17)))                              # xô
        px = .100 + s_ * .42; pz = nguc[2] + .075; py = Y(s * px, pz)
        A(.012, cau([s * px, py + .012, pz], [.112 + s_ * .42, .050 * k ** .5, .080], DA, quay(y=s * 14, z=s * 14)), cau([s * (px + .055), py + .032, pz + .045], [.085 + s_ * .3, .044 * k ** .5, .050], DA, quay(y=s * -22, z=s * 20)))  # ngực dưới, ngực trên
        for i in range(4):                                                                                                                     # bụng: bốn hàng múi, so le nhẹ
            z = giua(hong, nguc, .82)[2] - .072 * i * (.9 + .1 * k); x = s * (.043 - .004 * i) * (1 + .3 * s_ * 4); A(.007, hop([x, Y(x, z) + .008, z + s * .004], [.037 * (1 + s_), .021, .031 if i < 3 else .045], .017, DA, quay(z=s * 10)))
        for i in range(4): z = nguc[2] - .055 - .045 * i; x = s * (.150 + s_ * .75 - .012 * i); A(.009, cau([x, Y(x, z) + .006, z], [.040, .020, .017], DA, quay(y=s * 32, z=s * 40)))  # cơ răng cưa
        for i in range(2): z = hong[2] + .15 - .075 * i; x = s * (.118 + s_ * .35 - .006 * i); A(.012, cau([x, Y(x, z) + .008, z], [.036, .024, .052], DA, quay(y=s * -24, z=s * 34)))   # chéo bụng
        A(.012, ong(co_ + V(s * .042, -.040, .06), V(s * .022, nguc[1] - .125 * day, VT[2] + .005), .020, .013, DA), ong([s * .022, nguc[1] - .120 * day, VT[2] + .0], VT * [s, 1, 1] + V(-s * .05, -.055, .045), .017, .020, DA))  # gân cổ, xương đòn
    for a, b, c, s in ((VT, td.KT, td.CT, 1), (VP, td.KP, td.CP, -1)):
        d = b - a; d /= np.linalg.norm(d); e = c - b; e /= np.linalg.norm(e); tr = V(0, -1, 0) - d * (d @ V(0, -1, 0)); tr /= np.linalg.norm(tr); ng = np.cross(d, tr); ng *= np.sign(ng[0] * s) or 1; H = _huong(d); E = _huong(e)
        A(.020, ong(a, b, .060 * k, .043 * k, DA)); A(.010, cau(a + d * .035 + ng * .030 * k, [.062 * k, .068 * k, .108 * k ** .8], DA, H), cau(a + d * .025 + tr * .045 * k, [.050 * k, .046 * k, .098 * k ** .8], DA, H), cau(a + d * .025 - tr * .048 * k, [.052 * k, .046 * k, .095 * k ** .8], DA, H))
        A(.009, cau(giua(a, b, .62) + tr * .030 * k, [.047 * k, .044 * k, .092], DA, H), cau(giua(a, b, .52) - tr * .032 * k + ng * .012, [.043 * k, .044 * k, .105], DA, H), cau(giua(a, b, .60) - tr * .018 * k - ng * .024 * k, [.034 * k, .036 * k, .085], DA, H))
        A(.014, ong(b, c, .045 * k, .031 * (.4 + .6 * k), DA)); A(.010, cau(giua(b, c, .25) + ng * .020 * k, [.040 * k, .044 * k, .098], DA, E), cau(giua(b, c, .30) - ng * .018 * k + tr * .01, [.038 * k, .042 * k, .095], DA, E), cau(b - tr * .02, .035 * k, DA))
    q0 = .35 + .65 * k; q1 = .4 + .6 * k
    for a, b, c, s in ((td.HT, td.GT, td.BT, 1), (td.HP, td.GP, td.BP, -1)):
        d = b - a; d /= np.linalg.norm(d); e = c - b; e /= np.linalg.norm(e); H = _huong(d)
        A(.03, ong(a, b, .098 * q0, .060 * q1, DA2)); A(.012, cau(giua(a, b, .48) + V(s * .045, -.040, 0), [.052 * k, .056 * k, .16 * ch], DA2, H), cau(giua(a, b, .50) + V(-s * .012, -.058, 0), [.044 * k, .046 * k, .15 * ch], DA2, H), cau(giua(a, b, .78) + V(-s * .036, -.036, 0), [.036 * k, .036 * k, .062], DA2, H), cau(b + V(0, -.050, .005), [.042, .030, .048], DA2))
        A(.016, ong(b, c, .050 * q1, .038 * q1, DA2), cau(giua(b, c, .30) + V(s * .010, .040, 0), [.052 * k, .050 * k, .105], DA2, _huong(e)))
    f0 = gop(S, nen, *B); yb = Y(0, nguc[2] - .1)
    f1 = khoet(.016, f0, ong([0, Y(0, nguc[2] + .12) - .016 - .02 * k, nguc[2] + .12], [0, Y(0, nguc[2] + .01) - .012 - .02 * k, nguc[2] + .0], .013, .013, DA)); f1 = khoet(.010, f1, ong([0, yb - .020, nguc[2] - .06], [0, Y(0, hong[2] + .05) - .018, hong[2] + .05], .0085, .0085, DA)); f1 = khoet(.006, f1, cau([0, Y(0, hong[2] + .085) - .010, hong[2] + .085], [.007, .016, .010], DA))
    def ve(P):
        d, c = f1(P); c = np.array(c); n = nhieu(P, 9, 8)[:, None]; c = c * (1 + .10 * n); lom = np.clip((f1(P + V(0, -.010, .004))[0] - d - .0066) / -.006, 0, 1)[:, None]; c = c * (1 - .45 * lom) + hx(T) * .45 * lom
        for a, b in ((VT, td.KT), (VP, td.KP)): e = b - a; t = (P - a) @ e / (e @ e); near = np.linalg.norm(P - a - t[:, None] * e, axis=1) < .15 * k; band = near & (np.abs(((t - .66) / .085) % 1 - .5) < .27) & (t > .62) & (t < .92) & (nhieu(P, 30, 5) > -.8); c = np.where(band[:, None], hx(td.PHE) * .85, c)
        if ve_son is not None: m, w = ve_son(P); c = c * (1 - w[:, None]) + m * w[:, None]
        for (x0, z0, x1, z1) in ((-.17, .10, -.05, .02), (.06, -.09, .15, -.05)): a = V(x0, 0, nguc[2] + z0); b = V(x1, 0, nguc[2] + z1); e = b - a; Q = P * [1, 0, 1]; t = np.clip((Q - a) @ e / (e @ e), 0, 1); r = np.linalg.norm(Q - a - t[:, None] * e, axis=1); w = (r < .0045 * np.sin(t * 2.6 + .3)) & (P[:, 1] < -.05); d = d + .0025 * w; c = np.where(w[:, None], hx('#d9a384') * .9, c)  # sẹo
        return d - .0012 * nhieu(P, 60, 2), c
    THAN['f'] = f1; x = max(abs(td.KP[0]), abs(td.CP[0]), abs(td.KT[0]), abs(td.CT[0])) + .13
    dung(ve, V(-x, min(td.CP[1], td.CT[1], nguc[1] - .24) - .12, .02), V(x, .30, max(td.VT[2] + .24, td.CP[2] + .1, td.CT[2] + .1)), .0088, 'da')
def ngoai(x, z, them=0.): return truoc(THAN['f'], x, z) - them  # mặt trước thân người, để đặt dây và giáp sát da

# ---------- Lá, vải, mảnh ----------
def tam(P, nu, nv, mau, loai):
    """Tấm lưới nv hàng, nu cột."""
    i = np.arange(nu * nv).reshape(nv, nu); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); luoi(P, np.r_[np.c_[a, b, c], np.c_[a, c, d]], mau, loai)
def la(ds, loai='vai', nu=9, nv=16):
    """Nhiều chiếc lá thành một lưới. ds: (gốc, hướng, mặt ngửa về phía nào, dài, rộng, độ cong rủ, màu)."""
    VV, TT, CC = [], [], []; i = np.arange(nu * nv).reshape(nv, nu); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); T0 = np.r_[np.c_[a, b, c], np.c_[a, c, d]]; U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); u, w = U.ravel(), W.ravel()
    for j, (g, h, n, dai, rong, ru, m) in enumerate(ds):
        h = V(*h) / np.linalg.norm(h); n = V(*n); n = n - h * (h @ n); n /= np.linalg.norm(n) + 1e-9; x = np.cross(h, n); be = np.sin(np.pi * w ** .75) ** .8 * (1 - .15 * w) * rong + .003; P = V(*g) + h * (w * dai)[:, None] + x * (u * be)[:, None] + n * (np.abs(u) * be * .45 - ru * dai * w * w)[:, None]
        gan = (np.abs(u) < .10) | (np.abs(((w * 7 - np.abs(u) * 1.4) % 1) - .5) < .07); cc = hx(m) * (.62 + .55 * w - .18 * np.abs(u))[:, None]; cc = np.where(gan[:, None], cc * 1.5 + .02, cc); VV.append(P); TT.append(T0 + j * nu * nv); CC.append(cc)
    luoi(np.concatenate(VV), np.concatenate(TT), np.concatenate(CC).clip(0, 1), loai)
def day_quan(o, truc, r, cao, vong_, day, mau='#8a6238', loai='da_thu', det=1.):
    """Dây quấn quanh một đoạn cán hoặc sừng."""
    H = _huong(truc); u = np.linspace(0, 1, int(vong_ * 16)); ong_cong(V(*o) + (np.cos(u * vong_ * 6.283)[:, None] * H[:, 0] + np.sin(u * vong_ * 6.283)[:, None] * H[:, 1] * det) * r + H[:, 2] * ((u - .5) * cao)[:, None], day, mau, loai, 8)
def nga(o, h, dai, r, uon=(0, 0, .1), mau='#e6d6b0', n=22, loai='xuong'):
    """Ngà, nanh, gai: từ o theo hướng h, cong về phía uon."""
    o, h = V(*o), V(*h); h = h / np.linalg.norm(h); q = cong([o - h * dai * .08, o + h * dai * .5 + V(*uon) * dai * .25, o + h * dai + V(*uon) * dai], n); ong_cong(q, np.linspace(1, .04, n) ** .8 * r, mau, loai, 12)
def da_khoi(o, R, h, mau, seed=0, k=1., vien=None, loai='da_tang', step=.0065):
    """Phiến đá ghè: hộp vát nhiều mặt, sứt mép."""
    r = RS(seed); N = r.normal(size=(9, 3)); N /= np.linalg.norm(N, axis=1, keepdims=True); h = V(*h); K = np.abs(N * h).sum(1) * r.uniform(.70, .86, 9)
    def f(P): q = np.abs(P) - h; d = np.maximum(q.max(1), (P @ N.T - K).max(1)); d = d - .0045 * nhieu(P, 18, seed); c = hx(mau) * (1 + .22 * nhieu(P, 7, seed + 1))[:, None]; e = np.sort(np.abs(P) / h, 1)[:, 1]; c = c * (1 + .8 * np.clip((e - .86) * 7, 0, 1))[:, None]; return d, (c if vien is None else np.where(vien(P)[:, None], hx(td.PHE) * .9, c))
    m = float(h.max()) * .12 + .012; dung_o(f, -h - m, h + m, step, loai, V(*o), np.asarray(R), k)

# ---------- Đồ mặc chung ----------
def ao_long(mau=('#3a271b', '#5a3d28', '#7a573a', '#2a1b14', '#94704c'), nen='#2c1d15', dai=.15, n=40000, to_=1., xa=.02):
    """Vai áo lông dày."""
    k, vai, dz, co_ = td.k, td.vai, td.dz, td.co_; tz = td.VT[2] + .025; y0 = td.VT[1] - .01; nhan('than')
    f = gop(.05, *[ong(co_ + V(s * .02, .07, -.03), V(s * (vai + xa), y0 + .05, tz), .085 * k ** .7 * to_, .078 * k ** .7 * to_, nen) for s in (-1, 1)], cau(co_ + V(0, .11, -.13), [vai * .9, .10, .15], nen)); v, t = dung(f, V(-vai - .18, -.32, tz - .32), V(vai + .18, .36, tz + .28), .012, 'da_thu')
    p, h = rai(v, t, n, 1); y = np.clip(-(p[:, 1] - .02) * 8, 0, 1); long(p, h * .75 + V(0, .10, -.55) + np.c_[np.sign(p[:, 0]) * .45, -y * .25, 0 * y], dai, .0016, mau, 2, .72, 560, .55)
def ao_choang(mau='#4a2c22', vien=None, dai=1.0, rong=1., rach=.18, lech=.30, loai='da_thu', van=None):
    """Áo choàng bay sau lưng, mép rách."""
    vai, ch = td.vai, td.ch; nhan('vai_bay', lambda P: np.clip((td.VT[2] - P[:, 2]) / .9, 0, 1) ** 1.3 * 1.6); nu, nv = 90, 110; U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); u, w = U.ravel(), W.ravel(); g = RS(8); rc = np.interp(u, np.linspace(-1, 1, 23), 1 - rach + rach * g.uniform(size=23)); w2 = w * rc * dai
    x = u * (vai * .95 + .26 * w2 * rong + .05 * w2 * np.sin(u * 5)) * rong ** .3 + lech * w2 ** 1.6; y = .16 + td.VT[1] + .20 * w2 + .055 * np.sin(u * 11 + w2 * 3) * w2 ** .6 + .10 * w2 * np.sin(u * 3 + 1); z = td.VT[2] + .025 - w2 * (1.36 * ch) + .16 * w2 ** 2 * (u > 0) * u; P = np.c_[x, y, z]
    m = hx(mau) * (1.1 - .5 * w)[:, None]; v = (w > .90) | (np.abs(np.abs(u) - .93) < .03); m = np.where(v[:, None], hx(vien or td.PHE) * .8, m)
    if van is not None: m = np.where(van(u, w)[:, None], hx(vien or td.PHE) * .7, m)
    tam(P, nu, nv, m * (1 + .15 * nhieu(P, 9, 2))[:, None], loai); nhan('than')
def dai_lung(khoa=True, mau='#5b3622', lop=(('#4a2c22', .115, .43), (None, .080, .36), ('#cbb58a', .034, .40)), long_=('#3a271b', '#5a3d28', '#7a573a', '#2a1b14')):
    """Đai da, khoá sọ, khố ba lớp có màu phe, váy lông."""
    s_, ch = td.s_, td.ch; nhan('than'); h0 = td.hong + V(0, 0, .045); e = V(*td.DAIR, 0); f = lambda P: (np.maximum(np.abs((np.hypot((P[:, 0] - h0[0]) / e[0], (P[:, 1] - h0[1]) / e[1]) - 1) * .15) - .013, np.abs(P[:, 2] - h0[2]) - .042) - .004, hx(mau) * (1 - .45 * (np.abs(np.abs(P[:, 2] - h0[2]) - .030) < .004))[:, None]); dung(f, h0 - [e[0] + .09, e[1] + .07, .08], h0 + [e[0] + .09, e[1] + .07, .08], .0062, 'da_thu')
    if khoa:
        X = '#d9c7a0'; f = gop(.02, cau([0, 0, .01], [.050, .034, .046], X), ong([0, -.01, -.01], [0, -.030, -.052], .030, .020, X))
        for s in (-1, 1): f = khoet(.004, f, cau([s * .021, -.035, .004], [.014, .03, .012], X), '#140b08')
        dung_o(f, V(-.07, -.07, -.09), V(.07, .05, .07), .0036, 'xuong', h0 + V(0, -e[1] - .014, 0), k=1.25)
    nhan('vai_bay', lambda P: np.clip((h0[2] - P[:, 2]) / .4, 0, 1) * .5)
    for l, (m, rong, dai) in enumerate(lop):
        U, W = np.meshgrid(np.linspace(-1, 1, 24), np.linspace(0, 1, 40)); u, w = U.ravel(), W.ravel(); x = h0[0] - .02 + u * rong * (1 - .18 * w) + .015 * w; z = h0[2] - .03 - w * dai * ch * (1 - .13 * np.abs(u) - .06 * np.sin(u * 13)); y = h0[1] - e[1] + .004 - .020 * l - .03 * w + .012 * np.sin(u * 6 + w * 5) * w; P = np.c_[x, y, z]
        hv = (m is None) & ((np.abs(np.abs(u) - .82) < .07) | (np.abs(((w * 7 + np.abs(u) * 1.2) % 1) - .5) < .10)); tam(P, 24, 40, np.where(hv[:, None], hx('#d8c79c'), hx(m or td.PHE) * (1 + .18 * nhieu(P, 16, l))[:, None]), 'da_thu')
    g = RS(9); n = 18000; a = g.uniform(.55, 2 * np.pi - .55, n) - np.pi / 2; long(np.c_[np.cos(a) * e[0] * 1.02 + h0[0], np.sin(a) * e[1] * 1.02 + h0[1], h0[2] - .035 + g.normal(size=n) * .010], np.c_[np.cos(a) * .42, np.sin(a) * .42, -np.ones(n)], .23 * ch, .0014, long_, 6, .75, 260, .35); nhan('than')
def boc(tay=True, chan=True, mau='#4a2d20', nep='#dccaa2', long_=('#5a3d28', '#7a573a', '#94704c', '#3a271b')):
    """Da quấn cẳng tay, ống chân, nẹp xương, ủng."""
    k = td.k; q1 = .4 + .6 * k; kc = td.KC; c1 = .4 + .6 * kc; g = RS(9)
    for a, b, r0, r1, t_ in ((td.KT, td.CT, .054 * k, .036 * q1, 1), (td.KP, td.CP, .054 * k, .036 * q1, 1), (td.GT, td.BT, .066 * c1, .050 * c1, 0), (td.GP, td.BP, .066 * c1, .050 * c1, 0)):
        if not (tay if t_ else chan): continue
        nhan('tay' if t_ else 'chan'); d = b - a; L = np.linalg.norm(d); d /= L; t0, t1 = (.40, .97) if t_ else (.22, .96); R = _huong(d); y0 = 0 if t_ else .012 * kc
        def f(P): t = np.clip(P[:, 2] / L, 0, 1); w = np.abs(np.sin(t * L * 95 + np.arctan2(P[:, 1], P[:, 0]))); return np.maximum(np.hypot(P[:, 0], P[:, 1] - y0) - (r0 * (1 - t) + r1 * t) - .010 - .0045 * w, np.abs(P[:, 2] - L * (t0 + t1) / 2) - L * (t1 - t0) / 2) * .8, hx(mau) * (.55 + .6 * w)[:, None]
        dung_o(f, V(-.17, -.17, L * t0 - .02) * (.7 + .3 * k), V(.17, .17, L * t1 + .02) * [.7 + .3 * k, .7 + .3 * k, 1], .0058, 'da_thu', a, R); nx = V(np.sign(a[0]) * .8, -.6, .15) if t_ else V(0, -1, 0); nx = nx - d * (d @ nx); nx /= np.linalg.norm(nx); ng = np.cross(d, nx)
        for j in (-1, 0, 1): h = nx * (1 - .25 * abs(j)) + ng * j * .75; ong_cong(cong([a + d * L * (t0 + .03) + h * (r0 + .018), a + d * L * (t0 + t1) / 2 + h * ((r0 + r1) / 2 + .022), a + d * L * (t1 - .10) + h * (r1 + .017)], 24), np.sin(np.linspace(.35, 2.9, 24)) * .0135 * k ** .6 + .003, nep, 'xuong', 12)
        n = 5000; aa = g.uniform(0, 2 * np.pi, n); p0 = a + d * L * t0 + (np.cos(aa)[:, None] * R[:, 0] + np.sin(aa)[:, None] * R[:, 1]) * (r0 + .008); long(p0 + d * (g.normal(size=n) * .012)[:, None], (p0 - a - d * L * t0) / (r0 + .008) * .8 - d * (.15 if t_ else -.7) + V(0, 0, -.35), .060 if t_ else .10, .0012, long_, 7, .7, 110, .3)
    if chan:
        nhan('chan')
        for b, s in ((td.BT, 1), (td.BP, -1)): f = gop(.03, ong(b + V(0, .035, -.045), b + V(s * .035, -.145, -.058), .050 * kc ** .6, .040 * kc ** .6, '#3f281d'), ong(b + V(0, .01, .05), b + V(0, .02, -.03), .052 * kc ** .7, .052 * kc ** .7, '#3f281d')); dung(lambda P: (np.maximum(f(P)[0] - .0025 * nhieu(P, 22, 1), .012 - P[:, 2]), f(P)[1] * (1 + .3 * nhieu(P, 12, 2))[:, None]), b - [.13, .25, .10], b + [.13, .14, .13], .0068, 'da_thu')
    nhan('than')
def duong_cheo(j=0, cach=.040, tu=1, lun=.0, n=90):
    """Đường vắt chéo từ trên vai xuống hông bên kia, ôm mặt trước thân."""
    from scipy.ndimage import gaussian_filter1d as g1; x = np.linspace(td.vai * .60, -td.EOX, n); u = np.linspace(0, 1, n); z = td.VT[2] + .055 - .02 * j - u * (.36 + .012 * j) - cach * j * .75 * np.sin(u * 1.6 + .25); y = ngoai(x * tu, z, lun); y = np.where(y > .10, .10, y); y = np.minimum(y, g1(y, 4, mode='nearest')); y[-6:] += np.linspace(0, .10, 6); C = np.c_[x * tu, y, z]; m = 14; w = np.linspace(1, 0, m)[:, None]; C[:m] = C[m] * (1 - w) + (V(td.vai * .66 * tu, td.VT[1] + .06, td.VT[2] + .10 - .02 * j)) * w + V(0, -.05, .035) * np.sin(w * np.pi); return C
def day_cheo(mau='#5b3826', n=2, r=.0145, tu=1, loai='da_thu', cach=.045):
    """Dây da vắt chéo ngực, ôm sát cơ."""
    nhan('than')
    for j in range(n): ong_cong(duong_cheo(j, cach, tu, r * .5), r, mau, loai, 10)
def vong_co(kieu='vuot', n=11, r0=.135, mau=('#e9dbb8', '#2a1f1c'), dai=.09, z0=None):
    """Vòng vuốt, răng hoặc hạt trước ngực."""
    s_ = td.s_; A = np.linspace(-1.05, 1.05, n); x = np.sin(A) * (r0 + s_ * .3); z = (z0 or td.VT[2] + .030) - .125 * np.cos(A) - .02; y = np.minimum(ngoai(x, z, .014), .02); C = np.c_[x, y, z]; ong_cong(cong(C, 60), .006, '#3a2418', 'da_thu', 8)
    for i, p in enumerate(C):
        l = dai * (.62 + .38 * math.cos(A[i])); m = mau[i % len(mau)]
        if kieu == 'vuot': ong_cong(cong([p, p + V(.003, -.014, -l * .5), p + V(0, .004, -l)], 14), np.linspace(1, .06, 14) ** .7 * .0105, m, 'xuong', 10)
        else: v, t, c = duc(cau([0, 0, 0], [l * .24] * 3, m), [-l * .3] * 3, [l * .3] * 3, l * .05); luoi(v + p + V(0, -.012, -.005), t, c, 'xuong')

# ---------- Cử động ----------
def uon_hinh(t, gio=1.):
    """Bẻ mọi lưới theo thời điểm t trong [0, 1), lặp liền: thở, đầu nhấp, vải và lông bay."""
    a = 2 * np.pi * t; nz = td.nguc[2]; hz = td.hong[2]; tho = .5 - .5 * math.cos(a)
    for o, P, loai, m in CU_DONG:
        Q = P.copy(); x, y, z = P.T; cao = np.clip((z - hz) / (td.VT[2] - hz), 0, 1.35); w = cao * cao * (3 - 2 * np.minimum(cao, 1))
        if loai != 'chan':
            Q[:, 2] += w * .012 * tho; Q[:, 0] += w * .007 * math.sin(a) + x * .018 * tho * np.exp(-((z - nz) / .20) ** 2) * (np.abs(x) < td.vai * 1.6); Q[:, 1] -= .016 * tho * np.exp(-((z - nz - .02) / .17) ** 2 - (x / .30) ** 2) * (y < .1)
        if loai == 'dau': Q[:, 2] += .004 * math.sin(a - .7); Q[:, 0] += .005 * math.sin(a - .6)
        if m.any(): f = 2.2 * P[:, 0] + 3.1 * P[:, 2]; Q[:, 0] += gio * m * (.022 * np.sin(a + f * 2.2) + .010 * np.sin(2 * a + f * 4.5)); Q[:, 1] += gio * m * .020 * np.sin(a + 1.3 + f * 2.4); Q[:, 2] += gio * m * .006 * np.sin(2 * a + f * 3)
        if o.type == 'MESH': o.data.vertices.foreach_set('co', Q.astype('f4').ravel()); o.data.update()
        else: o.data.attributes['position'].data.foreach_set('vector', Q.astype('f4').ravel()); o.data.update_tag()
