"""Mẫu tướng trong đêm lửa trại, nặn và dựng bằng Blender (Cycles): python tuong_dem.py <that|dam|muc> <tệp ra> [rộng cao mẫu]
that: dáng người thật, chất liệu thật. dam: phóng đại vai, tay, vũ khí, khối đậm. muc: nét mực và mảng tối kiểu truyện tranh."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy
from mathutils import Vector
from PIL import Image
from scipy.ndimage import gaussian_filter, maximum_filter, median_filter
from hinh_khoi import *
KIEU = sys.argv[1]; RS = np.random.RandomState; V = lambda *a: np.array(a, float)
# Tỉ lệ cơ thể: vai (nửa bề ngang), đầu, độ dày cơ, bàn tay, vũ khí, chân
TL = {'that': dict(vai=.292, dau=1.06, co=1.06, tay=1.05, vk=1.18, chan=1.0, sung=1.0), 'dam': dict(vai=.40, dau=1.02, co=1.42, tay=1.55, vk=1.42, chan=.80, sung=1.25), 'muc': dict(vai=.315, dau=.98, co=1.08, tay=1.1, vk=1.15, chan=1.04, sung=1.15)}[KIEU]
PHE = '#7d4fe0'  # màu phe của tướng mẫu
# ---------- Vật liệu ----------
VL = {}
CHAT = {  # nhám, tán xạ, [(cỡ vân, độ gồ, kéo dài z)], mòn gờ, tối khe, phát sáng
    'da': (.56, .10, [(38, .16, 1), (240, .16, 1)], .10, .65, 0), 'xuong': (.46, .10, [(16, .30, .5), (120, .14, 1)], .35, .85, 0), 'da_thu': (.72, 0, [(22, .45, 1), (150, .35, 1)], .45, .8, 0),
    'da_tang': (.62, 0, [(9, .5, 1), (70, .35, 1)], .55, .8, 0), 'kinh': (.10, 0, [(14, .25, 1)], .9, .2, 0), 'go': (.62, 0, [(26, .6, .12), (120, .3, .2)], .4, .8, 0), 'vai': (.85, 0, [(120, .35, 1)], .25, .7, 0), 'sang': (.5, 0, [], 0, 0, 14), 'dat': (.9, 0, [(5, .6, 1), (45, .5, 1)], .2, .7, 0)}
def vat_lieu(loai):
    if loai in VL: return VL[loai]
    nham, sss, van, mon, khe, phat = CHAT[loai]; m = bpy.data.materials.new(loai); m.use_nodes = True; t = m.node_tree; N, L = t.nodes.new, t.links.new; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = nham
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.03, .010, .006); b.inputs['Subsurface Scale'].default_value = 1
    c = N('ShaderNodeAttribute'); c.attribute_name = 'Col'; mau = c.outputs[0]; tc = N('ShaderNodeTexCoord'); pre = None
    for i, (co, go, keo) in enumerate(van if KIEU != 'dam' else [(a, g * .45, k) for a, g, k in van[:1]]):
        mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, keo); L(tc.outputs['Object'], mp.inputs[0]); z = N('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = co; z.inputs['Detail'].default_value = 6; L(mp.outputs[0], z.inputs[0]); bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = go; bp.inputs['Distance'].default_value = .5 / co; L(z.outputs[0], bp.inputs['Height'])
        if pre: L(pre.outputs[0], bp.inputs['Normal'])
        pre = bp; r = N('ShaderNodeMapRange'); r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[3].default_value, r.inputs[4].default_value = .3, .7, 1 - .45 * go, 1 + .25 * go; L(z.outputs[0], r.inputs[0]); x = N('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; L(mau, x.inputs[6]); L(r.outputs[0], x.inputs[7]); mau = x.outputs[2]
    if pre: L(pre.outputs[0], b.inputs['Normal'])
    if khe:  # gờ mòn sáng hơn, khe đọng bẩn
        g = N('ShaderNodeNewGeometry'); s = 1.7 if KIEU == 'dam' else 1
        for a, z_, tang, op in ((.505, .56, 1 + mon * 1.6 * s, 'MULTIPLY'), (.495, .43, 1 - khe * .85, 'MULTIPLY')): r = N('ShaderNodeMapRange'); r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[3].default_value, r.inputs[4].default_value = a, z_, 1, tang; L(g.outputs['Pointiness'], r.inputs[0]); x = N('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = op; x.inputs[0].default_value = 1; L(mau, x.inputs[6]); L(r.outputs[0], x.inputs[7]); mau = x.outputs[2]
    L(mau, b.inputs['Base Color'])
    if phat: L(mau, b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = phat
    VL[loai] = m; return m
def luoi(v, t, mau, loai):
    m = bpy.data.meshes.new('m'); m.from_pydata(np.asarray(v).tolist(), [], np.asarray(t).tolist()); m.polygons.foreach_set('use_smooth', np.ones(len(t), bool)); a = m.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.clip(mau, 0, 1), np.ones(len(v))].astype('f4').ravel()); m.materials.append(vat_lieu(loai)); o = bpy.data.objects.new('v', m); bpy.context.collection.objects.link(o); return o
def dung(f, lo, hi, step, loai): v, t, c = duc(f, lo, hi, step * MIN[0]); luoi(v, t, c, loai); return v, t
MIN = [1.]
def dat(f, goc, R=np.eye(3), k=1.):
    """Đặt một khối nặn ở gốc toạ độ vào chỗ goc, xoay R, phóng k."""
    return lambda P: (lambda q: (q[0] * k, q[1]))(f((P - goc) @ R / k))
def dung_o(f, lo, hi, step, loai, goc, R=np.eye(3), k=1.): v, t, c = duc(f, lo, hi, step / k * MIN[0]); v = v * k @ R.T + goc; luoi(v, t, c, loai); return v, t
def ong_cong(q, r, mau, loai, n=12):
    """Ống thuôn chạy theo đường cong: dây, sừng, ngà."""
    q = np.asarray(q, float); r = np.broadcast_to(r, len(q)); T = np.gradient(q, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9; u = np.cross(T, [.13, .31, .94]); u /= np.linalg.norm(u, axis=1, keepdims=True); w = np.cross(T, u); a = np.linspace(0, 2 * np.pi, n, endpoint=False); P = (q[:, None] + r[:, None, None] * (np.cos(a)[None, :, None] * u[:, None] + np.sin(a)[None, :, None] * w[:, None])).reshape(-1, 3); i = np.arange((len(q) - 1) * n).reshape(-1, n); j = np.roll(i, -1, 1); t = np.r_[np.c_[i.ravel(), j.ravel(), (j + n).ravel()], np.c_[i.ravel(), (j + n).ravel(), (i + n).ravel()]]; k = np.arange(1, n - 1); e = (len(q) - 1) * n; t = np.r_[t, np.c_[0 * k, k + 1, k], np.c_[0 * k + e, k + e, k + 1 + e]]  # bịt hai đầu ống
    c = np.broadcast_to(hx(mau), (len(P), 3)) if isinstance(mau, str) else np.repeat(mau, n, 0); luoi(P, t, c, loai)
def cong(p, n=40):  # đường cong trơn qua các điểm
    p = np.asarray(p, float); t = np.linspace(0, len(p) - 1, n); from scipy.interpolate import CubicSpline; return CubicSpline(np.arange(len(p)), p)(t)
# ---------- Lông thật bằng hệ sợi của Blender ----------
def long(goc, huong, dai, r, mau, seed=0, chum=.55, n_chum=0, cong_=.5, doan=6, xoan=.0):
    g = RS(seed); n = len(goc); huong = huong / (np.linalg.norm(huong, axis=1, keepdims=True) + 1e-9); dai = np.broadcast_to(dai, n) * g.uniform(.65, 1.15, n); t = np.linspace(0, 1, doan)[None, :, None]; ha = np.array([0, 0, -1.]); Q = goc[:, None] + huong[:, None] * dai[:, None, None] * t * (1 - cong_ * .4 * t) + ha * dai[:, None, None] * t * t * cong_
    if n_chum:
        from scipy.spatial import cKDTree
        c = g.choice(n, n_chum, replace=False); i = cKDTree(goc[c]).query(goc)[1]; Q = Q * (1 - chum * t ** 1.3) + Q[c][i] * chum * t ** 1.3
    Q = Q + g.normal(size=(n, 1, 3)) * dai[:, None, None] * .10 * t + xoan * dai[:, None, None] * np.sin(t * 9 + g.uniform(0, 6, (n, 1, 1))) * .1
    h = bpy.data.hair_curves.new('long'); h.add_curves([doan] * n); h.attributes['position'].data.foreach_set('vector', Q.astype('f4').ravel()); a = h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', (np.tile((1 - np.linspace(0, 1, doan) ** 2 * .9), n) * r * np.repeat(g.uniform(.7, 1.2, n), doan)).astype('f4')); mau = [hx(m) for m in mau]; k = np.array(mau)[g.randint(0, len(mau), n)] * g.uniform(.6, 1.25, (n, 1)); a = h.attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.repeat(k, doan, 0) * np.tile(.45 + .75 * np.linspace(0, 1, doan), n)[:, None], np.ones(n * doan)].astype('f4').ravel())
    if 'soi' not in VL: m = bpy.data.materials.new('soi'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; c = m.node_tree.nodes.new('ShaderNodeAttribute'); c.attribute_name = 'Col'; m.node_tree.links.new(c.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .5; b.inputs['Sheen Weight'].default_value = .3; VL['soi'] = m
    h.materials.append(VL['soi']); o = bpy.data.objects.new('long', h); bpy.context.collection.objects.link(o)
def rai(v, t, n, seed=0, loc=None):
    """Chọn n điểm rải đều trên lưới, kèm pháp tuyến hướng ra ngoài."""
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; f = np.cross(b - a, c - a); s = np.linalg.norm(f, axis=1); g = RS(seed); w = s * (loc(a) if loc else 1); i = g.choice(len(t), n, p=w / w.sum()); u, q = g.uniform(size=(2, n)); m = u + q > 1; u[m], q[m] = 1 - u[m], 1 - q[m]; p = a[i] + (b - a)[i] * u[:, None] + (c - a)[i] * q[:, None]; h = f[i] / s[i][:, None]; return p, h * np.sign(((p - v.mean(0)) * h).sum(1).mean())
# ---------- Dáng đứng ----------
k, vai = TL['co'], TL['vai']; ch = TL['chan']; dz = -(1 - ch) * .98
hong = V(.02, 0, 1.0 + dz); nguc = V(0, -.02, 1.44 + dz); co_ = V(-.01, -.035, 1.67 + dz + .02 * (k > 1.2)); dau = V(-.02, -.115 - .05 * (k > 1.2), 1.80 + dz)
VT, VP = V(vai, .01, 1.575 + dz), V(-vai, .01, 1.575 + dz); s_ = vai - .285
KT, CT = V(vai + .25 + s_ * .5, .09, 1.29 + dz), V(vai + .27 + s_ * .6, -.12, 1.05 + dz); KP, CP = V(-vai - .27 - s_ * .5, .04, 1.32 + dz), V(-vai - .37 - s_ * .5, -.22, 1.17 + dz)
HT, HP = V(.12, .0, .98 + dz), V(-.10, 0, .98 + dz); GT, GP = V(.27 + s_, -.05, .53 * ch), V(-.25 - s_, -.15, .54 * ch); BT, BP = V(.36 + s_, .10, .09), V(-.33 - s_, -.02, .09)
DA, DA2 = '#8f5f45', '#744a37'
def giua(a, b, t): return a * (1 - t) + b * t
def co_the():
    B = []; A = lambda *f: B.extend(f)
    # Thân: lồng ngực, eo, xô, cầu vai, ngực, bụng tám múi
    A(cau(nguc + V(0, .02, .02), [.222 * (.5 + .5 * k) + s_ * .55, .140 * (.6 + .4 * k), .21], DA), cau(hong + V(0, 0, .17), [.158 * (.55 + .45 * k) + s_ * .2, .112 * (.7 + .3 * k), .18], DA), cau(hong, [.165 + s_ * .3, .12, .12], DA2), ong(co_ + V(0, .03, -.10), co_ + V(0, -.02, .10), .075 * (.6 + .4 * k), .062 * (.6 + .4 * k), DA))
    for s in (-1, 1):
        A(ong(co_ + V(s * .03, .03, .0), V(s * (vai - .05), .035, 1.60 + dz), .062 * k, .055 * k, DA), cau(nguc + V(s * (.095 + s_ * .45), -.100 - .02 * (k - 1), .082), [.122 + s_ * .5, .046 * k ** .4, .070], DA, quay(y=s * 18)), cau(nguc + V(s * (.160 + s_ * .42), .04, -.06), [.066 * k ** .5, .11, .19], DA, quay(y=s * -17)))
        for i in range(4): A(cau(hong + V(s * .042, -.103 - .012 * (k - 1) - .012 * math.sin(i), .07 + i * .070), [.040, .027, .034], DA))
        A(ong(co_ + V(s * .035, -.055, .05), nguc + V(s * .015, -.10, .175), .020, .014, DA), ong(nguc + V(s * .02, -.115, .170), V(s * vai * .95, -.045, 1.625 + dz), .018, .020, DA))  # gân cổ và xương đòn
    n0 = len(B)
    for a, b, c, s in ((VT, KT, CT, 1), (VP, KP, CP, -1)):
        d = b - a; d /= np.linalg.norm(d); e = c - b; e /= np.linalg.norm(e); tr = V(0, -1, 0) - d * (d @ V(0, -1, 0)); tr /= np.linalg.norm(tr)
        A(cau(a + V(s * .012, -.005, -.02), [.092 * k, .090 * k, .108 * k], DA), ong(a, b, .062 * k, .045 * k, DA), cau(giua(a, b, .56) + tr * .026 * k, [.050 * k, .050 * k, .088], DA, _huong(d)), cau(giua(a, b, .50) - tr * .028 * k, [.050 * k, .046 * k, .10], DA, _huong(d)), ong(b, c, .046 * k, .032 * (.4 + .6 * k), DA), cau(giua(b, c, .28) + V(s * .016, 0, .006) * k, [.050 * k, .054 * k, .095], DA, _huong(e)), cau(b - tr * .02, .036 * k, DA))
    for a, b, c, s in ((HT, GT, BT, 1), (HP, GP, BP, -1)):
        d = b - a; d /= np.linalg.norm(d); e = c - b; e /= np.linalg.norm(e)
        A(ong(a, b, .100 * (.35 + .65 * k), .062 * (.4 + .6 * k), DA2), cau(giua(a, b, .45) + V(s * .035, -.035, 0), [.068 * k, .062 * k, .16 * ch], DA2, _huong(d)), cau(giua(a, b, .74) + V(-s * .030, -.040, 0), [.040 * k, .036 * k, .065], DA2, _huong(d)), cau(b + V(0, -.045, .005), [.044, .032, .052], DA2), ong(b, c, .052 * (.4 + .6 * k), .038 * (.4 + .6 * k), DA2), cau(giua(b, c, .30) + V(s * .008, .036, 0), [.054 * k, .050 * k, .105], DA2, _huong(e)))
    f = gop([.045 if i in (1, 2, 3, 4, 5, 6, 13, 14, 15) else .017 for i in range(1, len(B))], *B)
    def ve(P):  # sơn chiến trận và sẹo
        d, c = f(P); x, y, z = P.T; u_ = x * .82 + (z - nguc[2]) * .57; w_ = -x * .57 + (z - nguc[2]) * .82; son = (np.abs(((w_ + .10) / .052 % 1) - .5) < .17) & (np.abs(w_ + .02) < .078) & (np.abs(u_ - .02) < .14 - .5 * np.abs(w_)) & (y < -.02) & (x > 9); c = np.where(son[:, None], hx('#e9dcc4') * .85, c)
        for a, b_, s in ((VT, KT, 1), (VP, KP, -1)): e = b_ - a; t = (P - a) @ e / (e @ e); near = np.linalg.norm(P - a - t[:, None] * e, axis=1) < .16 * k; band = near & (np.abs(((t - .62) / .075) % 1 - .5) < .26) & (t > .60) & (t < .90); c = np.where((band & (nhieu(P, 30, 5) > -.8))[:, None], hx(PHE) * .85, c)
        return d - .0016 * nhieu(P, 55, 2), c * (1 + .10 * nhieu(P, 9, 8))[:, None]
    dung(ve, V(-vai - .50, -.34, .02), V(vai + .44, .27, 1.80 + dz), .0092, 'da')
def _huong(d):  # ma trận đưa trục z về hướng d
    d = np.asarray(d, float) / np.linalg.norm(d); u = np.cross(d, [0, 1, .01]); u /= np.linalg.norm(u); return np.stack([u, np.cross(d, u), d], 1)
def ban_tay(c, truc, long_, s, nam=.022):
    """Nắm tay quanh cán: truc là hướng cán, long_ là hướng từ cán về cổ tay."""
    q = TL['tay']; z = truc / np.linalg.norm(truc); y = long_ - z * (long_ @ z); y /= np.linalg.norm(y); x = np.cross(y, z); F = [cau([0, nam + .020, 0], [.022, .026, .046], DA), ong([0, nam + .02, 0], [0, nam + .085, .0], .030, .031, DA)]
    for i in range(4):
        h = .033 - i * .0225; r = .0125 - .0010 * (i == 3); a = np.linspace(1.35, 4.9 + .15 * (i % 2), 5) * s; P = np.c_[np.sin(a) * (nam + r * .9), np.cos(a) * (nam + r * .9), 0 * a + h]; F += [ong(P[j], P[j + 1], r, r * .97, DA) for j in range(4)]; F.append(cau(P[1], r * 1.18, DA))
    F += [ong([-s * .012, nam + .015, .040], [-s * (nam + .008), .0, .052], .016, .014, DA), ong([-s * (nam + .008), 0, .052], [-s * .010, -nam - .010, .046], .014, .010, DA)]
    f = gop([.012] + [.005] * (len(F) - 2), *F); dung_o(lambda P: (lambda d, m: (d - .0008 * nhieu(P, 120, 3), m * (1 + .12 * nhieu(P, 30, 1))[:, None]))(*f(P)), V(-.07, -.07, -.075), V(.07, .13, .085), .0038 * q, 'da', c, np.stack([x, y, z], 1), q)
# ---------- Mặt nạ sọ thú, sừng, hàm và râu ----------
def mat_na():
    X, X2 = '#d9c7a0', '#b89f74'; q = TL['dau'] * 1.18; R = quay(x=8 if KIEU != 'dam' else 10, z=5); goc = dau
    F = [cau([0, .035, .065], [.100, .125, .092], X), cau([0, -.055, .070], [.078, .060, .060], X), ong([0, -.090, .010], [0, -.215, -.060], .050, .034, X)]
    for s in (-1, 1): F += [ong([s * .012, -.128, .040], [s * .098, -.070, .075], .021, .020, X), ong([s * .104, -.020, .000], [s * .060, -.140, -.045], .024, .021, X), ong([s * .104, -.020, .0], [s * .092, .06, .02], .024, .018, X), ong([s * .030, -.120, -.030], [s * .030, -.215, -.070], .024, .020, X), cau([s * .018, -.120, .100], [.016, .030, .012], X)]
    f = gop([.030, .035] + [.020, .024, .024, .020, .02] * 2, *F)
    for s in (-1, 1): f = khoet(.008, f, cau([s * .050, -.128, .022], [.029, .058, .0185], X, quay(y=s * 24)), '#120a08'); f = khoet(.006, f, cau([s * .012, -.245, -.030], [.0095, .040, .020], X, quay(y=s * 14)), '#120a08'); f = khoet(.008, f, cau([s * .080, -.085, -.050], [.010, .030, .012], X), '#2a1a12')
    f = khoet(.012, f, cau([0, .03, -.075], [.088, .16, .085], X), '#1c110d')
    r = RS(5)
    def ve(P):  # nứt, ố và vệt sơn màu phe
        d, c = f(P); n = np.abs(nhieu(P, 20, 7)); nut = (n < .028) & (nhieu(P, 8, 9) > .1); d = d + .0035 * nut; o = np.clip(.5 + .6 * nhieu(P, 13, 3) - P[:, 2] * 5, 0, 1)[:, None] * .55; m = c * (1 - o) + hx(X2) * .7 * o; m = np.where(nut[:, None], hx('#3a2415'), m); x, y, z = P.T
        son = ((np.abs(x) < .013 + .010 * (z > .03)) & (z > .012) & (y < 0)) | ((np.abs(np.abs(x) - .050 - .10 * (z - .02)) < .0085) & (y < -.02) & (np.abs(z - .02) > .024) & (z > -.055) & (z < .12)); m = np.where((son & (nhieu(P, 45, 6) > -.7))[:, None], hx(PHE), m); return d, np.where(c.max(1, keepdims=True) < .03, c, m)
    dung_o(ve, V(-.15, -.27, -.13), V(.15, .19, .18), .0040, 'xuong', goc, R, q); D = lambda p: np.asarray(p) * q @ R.T + goc
    for s in (-1, 1):  # răng nanh kiếm, răng nhỏ, mắt cháy, sừng
        ong_cong(D(cong([[s * .030, -.205, -.070], [s * .036, -.220, -.105], [s * .035, -.212, -.140], [s * .031, -.196, -.165]], 24)), np.linspace(1, .05, 24) ** .8 * .0145 * q, '#efe3c4', 'xuong')
        for i in range(6): a = np.array([s * (.036 + .004 * i), -.190 + .022 * i, -.066 + .003 * i]); ong_cong(D(np.linspace(a, a + [0, -.004, -.026 - .004 * (i % 2)], 6)), np.linspace(.0075, .0012, 6) * q, '#dccba4', 'xuong', 8)
        a = np.array([s * .008, -.238, -.074]); ong_cong(D(np.linspace(a, a + [0, -.004, -.018], 5)), np.linspace(.006, .0015, 5) * q, '#dccba4', 'xuong', 8)
        v, t, c = duc(cau([0, 0, 0], [.0165, .009, .0078], '#ff9a2e', quay(y=s * 20)), [-.02] * 3, [.02] * 3, .0015); luoi(v * q @ R.T + D([s * .047, -.112, .021]), t, c, 'sang')
        H = cong([[s * .070, .030, .115], [s * .165, .035, .165], [s * .255, -.005, .205], [s * .300, -.075, .285], [s * .275, -.130, .385]], 90) * [TL['sung'], 1, TL['sung']] if True else 0; H = H + (np.array([s * .070, .030, .115]) - H[0]); u = np.linspace(0, 1, 90); ran = 1 + .10 * np.abs(np.sin(u * 46)) * (1 - u); ong_cong(D(H), (.040 * (1 - u) ** .75 + .0025) * ran * q, hx('#6d5a44') * (1 - u)[:, None] + hx('#1c1310') * u[:, None] + hx('#8a7354') * (.25 * np.abs(np.sin(u * 46)))[:, None], 'xuong', 18)
        L = cong([[s * .072, .030, .118], [s * .084, .012, .128], [s * .092, .0, .136]], 30); ong_cong(D(L + np.c_[0 * u[:30], .040 * np.cos(np.linspace(0, 25, 30)), .040 * np.sin(np.linspace(0, 25, 30))]), .0045 * q, '#6b4a30', 'da_thu', 8)
    # Hàm người ẩn trong bóng mặt nạ, râu tết
    f2 = gop([.02, .02], cau([0, -.045, -.085], [.066, .075, .055], DA2), ong([-.035, -.075, -.125], [.035, -.075, -.125], .030, .030, DA2), cau([0, -.108, -.085], [.030, .014, .010], '#6e3f30')); dung_o(f2, V(-.10, -.15, -.18), V(.10, .06, -.02), .006, 'da', goc, R, q)
    g = RS(3); n = 5200; a = g.uniform(-1.5, 1.5, n); goc_ = np.c_[np.sin(a) * .060, -.050 - np.cos(a) * .058, -.105 - g.uniform(0, .045, n)]; long(goc_ * q @ R.T + goc, (np.c_[np.sin(a) * .3, -np.cos(a) * .55, -np.ones(n)]) @ R.T, .15 * q, .00075, ('#1d1310', '#2c1c14', '#4a2f1e'), 4, .75, 60, .3)
    n = 9000; u = g.normal(size=(n, 3)); u[:, 2] = np.abs(u[:, 2]) * .8 - .25; u[:, 1] = np.abs(u[:, 1]) * 1.1; u /= np.linalg.norm(u, axis=1, keepdims=True); long((u * [.095, .13, .085] + [0, .045, .045]) * q @ R.T + goc, (u * [.6, .9, .2] + [0, .5, -.7]) @ R.T, .34 * q, .00085, ('#1d1310', '#2a1a14', '#3d281c'), 5, .7, 90, .75, 8)  # tóc dài sau gáy
# ---------- Áo choàng lông, giáp vai, đai, khố, bọc tay chân ----------
def do_mac():
    tz = 1.60 + dz
    f = gop(.05, *[ong(co_ + V(s * .02, .07, -.03), V(s * (vai + .02), .05, tz + .005), .085 * k ** .7, .078 * k ** .7, '#2c1d15') for s in (-1, 1)], cau(co_ + V(0, .11, -.13), [vai * .9, .10, .15], '#2c1d15')); lo, hi = V(-vai - .16, -.16, 1.32 + dz), V(vai + .16, .32, 1.85 + dz); v, t = dung(f, lo, hi, .012, 'da_thu')
    n = 46000; p, h = rai(v, t, n, 1); y = np.clip(-(p[:, 1] - .02) * 8, 0, 1)[:, None]; long(p, h * .75 + V(0, .10, -.55) + np.c_[np.sign(p[:, 0]) * .45, -y[:, 0] * .25, 0 * y[:, 0]], .125 if KIEU != 'dam' else .15, .0010 if KIEU != 'dam' else .0016, ('#3a271b', '#5a3d28', '#7a573a', '#2a1b14', '#94704c'), 2, .72, 620, .55)
    # Áo choàng da bay sau lưng, mép rách
    nu, nv = 90, 110; U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); u, w = U.ravel(), W.ravel(); g = RS(8); rach = np.interp(u, np.linspace(-1, 1, 23), .82 + .18 * g.uniform(size=23)); w2 = w * rach; x = u * (vai * .95 + .26 * w2 + .05 * w2 * np.sin(u * 5)) + .30 * w2 ** 1.6; y = .16 + .20 * w2 + .055 * np.sin(u * 11 + w2 * 3) * w2 ** .6 + .10 * w2 * np.sin(u * 3 + 1); z = 1.60 + dz - w2 * (1.36 * ch) + .16 * w2 ** 2 * (u > 0) * u; P = np.c_[x, y, z]; i = np.arange(nu * nv).reshape(nv, nu); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); m = hx('#4a2c22') * (1.1 - .5 * w)[:, None]; vien = (w > .90) | (np.abs(np.abs(u) - .93) < .03); m = np.where(vien[:, None], hx(PHE) * .75, m); luoi(P, np.r_[np.c_[a, b, c], np.c_[a, c, d]], m * (1 + .15 * nhieu(P, 9, 2))[:, None], 'da_thu')
    # Giáp vai trái bằng sọ và ngà
    q = k ** .8; c0 = VT + V(.035, -.01, .055); f = khoet(.01, cau(c0, V(.135, .135, .115) * q, '#cdb98f'), cau(c0 + V(-.05, .0, -.07), V(.150, .150, .115) * q, '#2a1a12'), '#2a1a12'); dung(lambda P: (lambda d, m: (d + .004 * (np.abs(((P[:, 0] - c0[0]) / .036) % 1 - .5) < .07) - .002 * nhieu(P, 30, 3), m * (1 + .25 * nhieu(P, 12, 5))[:, None]))(*f(P)), c0 - .19 * q, c0 + .19 * q, .0062, 'xuong')
    for i, (a, l) in enumerate(((-50, .16), (-15, .21), (22, .24), (58, .19))): a = math.radians(a); d = V(.62 + .1 * i, math.sin(a) * .8, .75); d /= np.linalg.norm(d); o = c0 + d * .118 * q; ong_cong(cong([o - d * .02, o + d * l * .5 * q + V(0, 0, .015), o + (d * l + V(-.02, 0, .10)) * q], 24), np.linspace(1, .04, 24) ** .8 * .023 * q, '#e6d6b0', 'xuong', 14)
    for j in range(2): ong_cong(cong([VT + V(.06, -.10, .02 - .03 * j) * q, nguc + V(.06 + s_ * .4, -.170 - .045 * (k - 1), .085 - .055 * j), nguc + V(-.07 - s_ * .2, -.170 - .045 * (k - 1), -.03 - .055 * j), nguc + V(-.185 - s_ * .5, -.095, -.13 - .055 * j), nguc + V(-.22 - s_ * .6, .04, -.18 - .055 * j)], 60), .0145, '#5b3826', 'da_thu', 10)
    # Vòng vuốt thú trước ngực
    A = np.linspace(-1.05, 1.05, 11); C = np.c_[np.sin(A) * (.135 + s_ * .3), -.075 - .080 * np.cos(A) * k ** .5 - .012, 1.60 + dz - .125 * np.cos(A)]; ong_cong(cong(C, 60), .006, '#3a2418', 'da_thu', 8)
    for i, p in enumerate(C): l = .055 + .035 * math.cos(A[i]); ong_cong(cong([p, p + V(.003, -.014, -l * .5), p + V(0, .004, -l)], 14), np.linspace(1, .06, 14) ** .7 * .0095, '#e9dbb8' if i % 2 else '#2a1f1c', 'xuong', 10)
    # Đai lưng: da dày, khoá sọ, túi, khố và lông
    h0 = hong + V(0, 0, .045); e = V(.180 + s_ * .35, .140, 0); f = lambda P: (np.maximum(np.abs((np.hypot((P[:, 0] - h0[0]) / e[0], (P[:, 1] - h0[1]) / e[1]) - 1) * .15) - .013, np.abs(P[:, 2] - h0[2] - .10 * (P[:, 0]) ** 2 * 3) - .042) - .004, hx('#5b3622') * (1 - .45 * ((np.abs(np.abs(P[:, 2] - h0[2]) - .030) < .004)))[:, None]); dung(f, h0 - [.32 + s_, .24, .08], h0 + [.32 + s_, .24, .10], .0062, 'da_thu')
    F = [cau([0, 0, .01], [.050, .034, .046], '#d9c7a0'), ong([0, -.01, -.01], [0, -.030, -.052], .030, .020, '#d9c7a0')]; f = gop(.02, *F)
    for s in (-1, 1): f = khoet(.004, f, cau([s * .021, -.035, .004], [.014, .03, .012], DA), '#140b08')
    dung_o(f, V(-.07, -.07, -.09), V(.07, .05, .07), .0036, 'xuong', h0 + V(0, -.155, 0), k=1.25)
    for l, (rong, dai, m, y0) in enumerate(((.115, .43, '#4a2c22', -.135), (.080, .36, PHE, -.158), (.034, .40, '#cbb58a', -.172))):  # vạt khố trước ba lớp
        U, W = np.meshgrid(np.linspace(-1, 1, 24), np.linspace(0, 1, 40)); u, w = U.ravel(), W.ravel(); x = u * rong * (1 - .18 * w) + .015 * w; z = h0[2] - .03 - w * dai * ch * (1 - .13 * np.abs(u) - .06 * np.sin(u * 13)); y = y0 - .03 * w + .012 * np.sin(u * 6 + w * 5) * w - .02 * math.sin(l); i = np.arange(24 * 40).reshape(40, 24); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); P = np.c_[x, y, z]; hv = (l == 1) & ((np.abs(np.abs(u) - .82) < .07) | (np.abs(((w * 7 + np.abs(u) * 1.2) % 1) - .5) < .10)); luoi(P, np.r_[np.c_[a, b, c], np.c_[a, c, d]], np.where(np.broadcast_to(hv, u.shape)[:, None], hx('#d8c79c'), hx(m) * (1 + .18 * nhieu(P, 16, l))[:, None]), 'da_thu')
    g = RS(9); n = 21000; a = g.uniform(.55, 2 * np.pi - .55, n) - np.pi / 2; p = np.c_[np.cos(a) * e[0] * 1.02 + h0[0], np.sin(a) * e[1] * 1.02 + h0[1], h0[2] - .035 + g.normal(size=n) * .010]; long(p, np.c_[np.cos(a) * .42, np.sin(a) * .42, -np.ones(n)], .23 * ch, .0011, ('#3a271b', '#5a3d28', '#7a573a', '#2a1b14'), 6, .75, 260, .35)
    # Bọc cẳng tay và ống chân: dây da quấn, nẹp xương, lông viền
    for a, b, r0, r1, m, nep in ((KT, CT, .052 * k, .036 * (.4 + .6 * k), '#4a2d20', 1), (KP, CP, .052 * k, .036 * (.4 + .6 * k), '#4a2d20', 1), (GT, BT, .064 * (.4 + .6 * k), .050 * (.4 + .6 * k), '#4a2d20', 2), (GP, BP, .064 * (.4 + .6 * k), .050 * (.4 + .6 * k), '#4a2d20', 2)):
        d = b - a; L = np.linalg.norm(d); d /= L; tay = nep == 1; t0, t1 = (.40, .97) if tay else (.22, .96); R = _huong(d); f = lambda P, r0=r0, r1=r1, L=L, t0=t0, t1=t1: (lambda t, rr: (np.maximum(rr - (r0 * (1 - t) + r1 * t) - .010 - .0045 * np.abs(np.sin(t * L * 95 + np.arctan2(P[:, 1], P[:, 0]) * 1.0)), np.abs(P[:, 2] - L * (t0 + t1) / 2) - L * (t1 - t0) / 2) * .8, hx(m) * (.55 + .6 * np.abs(np.sin(t * L * 95 + np.arctan2(P[:, 1], P[:, 0]))))[:, None]))(np.clip(P[:, 2] / L, 0, 1), np.hypot(P[:, 0], P[:, 1] - (.012 * k if not tay else 0)))
        dung_o(f, V(-.13, -.13, L * t0 - .02) * [k, k, 1], V(.13, .13, L * t1 + .02) * [k, k, 1], .0058, 'da_thu', a, R)
        ngoai = V(0, -1, 0) if not tay else V(np.sign(a[0]) * .8, -.6, .15); ngoai = ngoai - d * (d @ ngoai); ngoai /= np.linalg.norm(ngoai); ngang = np.cross(d, ngoai)
        for j in (-1, 0, 1): A = [a + d * L * (t0 + .03) + (ngoai * (1 - .25 * abs(j)) + ngang * j * .75) * (r0 + .018), a + d * L * (t0 + t1) / 2 + (ngoai * (1 - .25 * abs(j)) + ngang * j * .75) * ((r0 + r1) / 2 + .022), a + d * L * (t1 - .10) + (ngoai * (1 - .25 * abs(j)) + ngang * j * .7) * (r1 + .017)]; ong_cong(cong(A, 24), np.sin(np.linspace(.35, 2.9, 24)) * .0135 * k ** .6 + .003, '#dccaa2', 'xuong', 12)
        n = 6000; aa = g.uniform(0, 2 * np.pi, n); p0 = a + d * L * t0 + (np.cos(aa)[:, None] * R[:, 0] + np.sin(aa)[:, None] * R[:, 1]) * (r0 + .008); long(p0 + d * (g.normal(size=n) * .012)[:, None], (p0 - a - d * L * t0) / (r0 + .008) * .8 - d * (.15 if tay else -.7) + V(0, 0, -.35), .060 if tay else .10, .0009, ('#5a3d28', '#7a573a', '#94704c', '#3a271b'), 7, .7, 110, .3)
    for b, s in ((BT, 1), (BP, -1)):  # ủng da thú
        F = [ong(b + V(0, .035, -.045), b + V(s * .035, -.145, -.058), .050 * k ** .6, .040 * k ** .6, '#3f281d'), ong(b + V(0, .01, .05), b + V(0, .02, -.03), .052 * k ** .7, .052 * k ** .7, '#3f281d')]; f = gop(.03, *F); dung(lambda P: (lambda d, m: (np.maximum(d - .0025 * nhieu(P, 22, 1), .012 - P[:, 2]), m * (1 + .3 * nhieu(P, 12, 2))[:, None]))(*f(P)), b - [.13, .25, .10], b + [.13, .14, .13], .0065, 'da_thu'); ong_cong(b + np.c_[.056 * k ** .7 * np.cos(np.linspace(0, 19, 60)), .056 * k ** .7 * np.sin(np.linspace(0, 19, 60)) + .012, np.linspace(-.01, .05, 60)], .0055, '#8a6a46', 'da_thu', 8)
# ---------- Rìu đá lửa ----------
def riu():
    q = TL['vk']; c = CP + V(-.055, -.055, -.010) * TL['tay'] ** .8; d = V(-.13, .06, 1.); d /= np.linalg.norm(d); a, b = c - d * .74 * min(1.05, ch * 1.02), c + d * .86; a[2] = max(a[2], .03); r = RS(2); t = np.linspace(0, 1, 60); H = a + (b - a) * t[:, None] + np.c_[.006 * np.sin(t * 9), .006 * np.cos(t * 7), 0 * t]; ong_cong(H, .0205 * q ** .4 * (1 + .10 * np.sin(t * 23) * .5 + .12 * (t > .93)), '#4d3122', 'go', 16); ong_cong(np.linspace(a, a - d * .09, 12), np.linspace(1, .05, 12) * .022, '#e0d0aa', 'xuong')
    ban_tay(c, d, CP - c, -1, .0215 * q ** .4 / TL['tay'] + .001)
    R = np.stack([V(-1, 0, 0) - d * (d @ V(-1, 0, 0)), np.cross(d, V(-1, 0, 0)), d], 1); R /= np.linalg.norm(R, axis=0); m = b - d * .13; C = r.uniform([-.24, -.30], [.36, .30], (70, 2)); G = r.normal(size=(70, 2)) * .16; K = r.uniform(-.004, .004, 70)
    def f(P):  # lưỡi: hình trăng khuyết lởm chởm, ghè từng mảng
        x, y, z = P.T; bien = .012 * nhieu(np.c_[x, 0 * y, z], 34, 5); ngoai = np.hypot((x - .02) / 1.0, z / 1.02) - .265 - bien; tren = -(np.hypot((x - .03), z - .325) - .225 - bien * .5); duoi = -(np.hypot((x - .03), z + .325) - .225 - bien * .5); w = np.maximum.reduce([ngoai, tren, duoi, -x - .17 + .25 * np.abs(z)]); j = ((x[:, None] - C[:, 0]) ** 2 + (z[:, None] - C[:, 1]) ** 2).argmin(1); th = np.clip(-w * .42, 0, .036) + (((np.c_[x, z] - C[j]) * G[j]).sum(1) + K[j]) * np.clip(-w * 14, 0, 1) * (1 if True else 0); dd = np.maximum(w, (np.abs(y) - np.clip(th, .0015, .05)) * .75)
        ria = np.clip(1 + w / .040, 0, 1)[:, None]; van = (np.abs(nhieu(np.c_[x, 0 * y, z], 15, 11)) < .050)[:, None] & (w < -.02)[:, None] & (x > -.03)[:, None]; m_ = hx('#2b2440') * (.7 + .9 * (j % 3))[:, None] * (1 - ria * .5) + hx('#8f7fb8') * ria * .5; return dd, np.where(van, hx('#ff7a1e'), m_)
    v, t_, col = duc(f, V(-.20, -.07, -.31), V(.32, .07, .31), .0042 * MIN[0]); v2 = v * q @ R.T + m; nong = col[:, 0] > .8; luoi(v2, t_, np.where(nong[:, None], hx('#241a2c'), col), 'kinh'); tt = t_[nong[t_].all(1)]
    if len(tt): f_ = np.cross(v2[t_[:, 1]] - v2[t_[:, 0]], v2[t_[:, 2]] - v2[t_[:, 0]]); nm = np.zeros_like(v2); [np.add.at(nm, t_[:, i], f_) for i in range(3)]; nm /= np.linalg.norm(nm, axis=1, keepdims=True) + 1e-12; luoi(v2 + nm * .0012, tt, col, 'sang')
    for s in (-1, 1): u = np.linspace(0, 1, 90); ong_cong(m + d * (s * .045) + np.c_[np.cos(u * 38), np.sin(u * 38)] @ np.stack([R[:, 0] * .036, R[:, 1] * .046]) * q ** .7 + d * ((u - .5) * .075)[:, None], .0062 * q ** .5, '#8a6238', 'da_thu', 8)
    ong_cong(cong([m - R[:, 0] * .02, m - R[:, 0] * .13 * q + d * .01, m - R[:, 0] * .24 * q - d * .06], 24), np.linspace(1, .05, 24) ** .7 * .032 * q, '#e0d0aa', 'xuong', 14)
    for i in range(3): p = b - d * (.29 + .012 * i) * (1 + .3 * (q - 1)) + R[:, 1] * -.02; e = V(-.08 + .07 * i, -.05, -.30 - .03 * i); g = cong([p, p + e * .5 + V(.012, 0, 0), p + e], 26); u = np.linspace(0, 1, 26); n = 1500; j = RS(i).uniform(.18, 1, n); gx = np.c_[[np.interp(j, u, g[:, z]) for z in range(3)]].T; ong_cong(g, .0022, '#d8c79c', 'xuong', 6); sd = np.where(np.arange(n) % 2, 1, -1); long(gx, np.c_[sd * .9, 0 * j, -.9 - 0 * j], .040 * np.sin(j * 2.9) + .008, .0009, (PHE, PHE, '#2a1f3c') if i != 1 else ('#d8c79c', '#8a6238'), i, .3, 40, .3)
    return m
# ---------- Nền, đèn, máy quay ----------
def boi_canh():
    r = RS(4); f = lambda P: (P[:, 2] - .020 * nhieu(P, 2.2, 1) - .006 * nhieu(P, 11, 2) + .010, (hx('#4b3a30') * (1 + .4 * nhieu(P, 4, 3))[:, None])); dung(f, V(-2.6, -3.2, -.12), V(2.6, 2.4, .10), .035, 'dat')
    from do_vat import RS as _
    for i in range(46):
        a = r.uniform(0, 6.283); R = r.uniform(.55, 2.3); p = V(math.cos(a) * R, math.sin(a) * R * .9 + .2, .01); k_ = r.uniform(.03, .12) * (1 + .9 * (R > 1.4)); N_ = r.normal(size=(12, 3)); N_ /= np.linalg.norm(N_, axis=1, keepdims=True); K = r.uniform(.6, 1, 12); f = lambda P: ((P @ N_.T - K * k_).max(1) - .003 * nhieu(P, 20, i), np.broadcast_to(hx('#5a5260'), P.shape)); dung_o(f, V(-1, -1, -1) * k_ * 1.4, V(1, 1, 1) * k_ * 1.4, k_ / 9, 'da_tang', p)
    n = 2600; c = r.uniform([-2.4, -1.2], [2.4, 2.0], (170, 2)); c = c[np.hypot(c[:, 0], c[:, 1]) > .62]; i = r.randint(0, len(c), n); p = np.c_[c[i] + r.normal(size=(n, 2)) * .035, np.zeros(n)]; long(p, np.c_[r.normal(size=(n, 2)) * .4, np.ones(n)], .17, .0032, ('#4d6b3c', '#6d8448', '#35502f'), 11, .1, 0, -.1 + .35)
def den(huong=None, manh=1, mau=(1, 1, 1), co=.1, p=None, dich=None):
    l = bpy.data.lights.new('d', 'AREA' if p is not None else 'SUN'); l.energy = manh; l.color = mau; o = bpy.data.objects.new('d', l); bpy.context.collection.objects.link(o)
    if p is not None: l.size = co; o.location = p; o.rotation_euler = (Vector(dich) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
    else: l.angle = co; o.rotation_euler = (-Vector(huong)).to_track_quat('-Z', 'Y').to_euler()
    return o
def main(ra, w=800, h=1060, mau=48):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = mau; c.use_denoising = True; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.max_bounces = 4; c.diffuse_bounces = 2; s.render.film_transparent = True; s.render.resolution_x, s.render.resolution_y = w, h; s.view_settings.view_transform = 'Standard'
    MIN[0] = float(os.environ.get('THO', 1)); wd = bpy.data.worlds.new('t'); s.world = wd; wd.use_nodes = True; b = wd.node_tree.nodes['Background']; b.inputs[0].default_value = (.10, .20, .52, 1); b.inputs[1].default_value = .30
    co_the(); mat_na(); do_mac(); riu(); c_ = CT + V(.0, -.055, -.065) * TL['tay'] ** .8; ban_tay(c_, V(0, -.95, .35), CT - c_, 1, .010); boi_canh()
    T = V(-.24, 0, 1.13 + dz * .6)
    den(p=(-1.5, -2.1, .35), dich=T + V(0, 0, .15), manh=62, mau=(1, .43, .14), co=.55); den(p=(1.7, -2.4, 2.6), dich=T + V(0, 0, .4), manh=26, mau=(.55, .62, 1), co=1.2); den(p=(1.9, 2.0, 2.7), dich=T + V(0, 0, .35), manh=330, mau=(.34, .56, 1), co=.7); den(p=(-1.9, 1.7, 2.2), dich=T + V(0, 0, .5), manh=170, mau=(.40, .60, 1), co=.6)
    m = bpy.data.cameras.new('m'); m.lens = 62; o = bpy.data.objects.new('m', m); bpy.context.collection.objects.link(o); o.location = Vector((.12, -5.1, .70 + dz * .5)); o.rotation_euler = (Vector(T) - o.location).to_track_quat('-Z', 'Y').to_euler(); m.sensor_fit = 'VERTICAL'; m.sensor_height = 32.5 if KIEU != 'dam' else 36; m.dof.use_dof = False; s.camera = o
    L_ = bpy.context.view_layer; L_.use_pass_z = L_.use_pass_normal = L_.use_pass_diffuse_color = L_.use_pass_emit = True; i = s.render.image_settings
    if hasattr(i, 'media_type'): i.media_type = 'MULTI_LAYER_IMAGE'
    i.file_format = 'OPEN_EXR_MULTILAYER'; i.color_depth = '16'; f = ra + '.exr'; s.render.filepath = f; bpy.ops.render.render(write_still=True); hoan(f, ra)
# ---------- Hoàn thiện: nền đêm, trăng, khói lửa, tàn than ----------
srgb = lambda m: np.where(m <= .0031308, m * 12.92, 1.055 * np.maximum(m, 1e-6) ** (1 / 2.4) - .055)
def bam(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mo(h, w, seed, *co):
    r = RS(seed); v = 0
    for s, k_ in co: n = r.normal(size=(h // 8 + 1, w // 8 + 1)); n = gaussian_filter(n, (s[0] / 8 * h / 1000, s[1] / 8 * h / 1000)); v = v + k_ * np.asarray(Image.fromarray((n / n.std()).astype('f4')).resize((w, h), 3))
    return v
def nen_dem(h, w):
    y, x = np.mgrid[:h, :w]; u, v = x / w, y / h; C = np.array([.035, .050, .115])[None, None] * (1 - v[..., None]) + np.array([.10, .085, .13]) * v[..., None]; d = np.hypot((u - .66) * w / h, v - .23); C = C + np.exp(-(d / .30) ** 2)[..., None] * np.array([.16, .25, .42]) + np.exp(-(d / .75) ** 2)[..., None] * np.array([.05, .10, .20]); tr = bam(.172, .166, d)[..., None]; n = mo(h, w, 3, ((26, 26), 1), ((9, 9), .5)); C = C * (1 - tr) + (np.array([.70, .80, .95]) * (1 + .09 * n[..., None])) * tr * .92 + 0
    for i, (cao, m, amp) in enumerate(((.50, (.085, .13, .24), .05), (.60, (.05, .078, .155), .08), (.70, (.028, .040, .085), .10))):  # rặng cây xa dần
        r = RS(20 + i); xs = np.arange(w); g = np.full(w, cao * h)
        for _ in range(26): c0 = r.uniform(-.05, 1.05) * w; hh = r.uniform(.5, 1.7) * amp * h * 1.6; bb = r.uniform(.03, .06) * w; t = np.clip(1 - np.abs(xs - c0) / bb, 0, 1); g = np.minimum(g, cao * h - hh * t * (1 - .30 * np.abs(np.sin(t * 9))))
        k_ = bam(-1.5, 1.5, y - g[None])[..., None]; C = C * (1 - k_) + np.array(m) * (1 + .5 * (v[..., None] - cao)) * k_
    k_ = np.clip(.5 + .28 * mo(h, w, 5, ((40, 200), 1), ((14, 70), .5)), 0, 1) * bam(.35, .75, v) * .55; C = C * (1 - k_[..., None]) + np.array([.17, .22, .36]) * k_[..., None]; C = C + np.exp(-(((u + .02) / .42) ** 2 + ((v - .93) / .30) ** 2))[..., None] * np.array([.85, .30, .06]) * .75; return C
def hoan(f, ra):
    import OpenEXR; L = {}
    for p in OpenEXR.File(f, separate_channels=True).parts:
        for q, v in p.channels.items(): L['.'.join(q.split('.')[-2:])] = v.pixels.astype('f4')
    os.remove(f); B = lambda n, ks='RGB': np.stack([L[f'{n}.{q}'] for q in ks], -1); A = L['Combined.A'][..., None].clip(0, 1); h, w = A.shape[:2]; m = B('Combined'); N = nen_dem(h, w); y, x = np.mgrid[:h, :w]; np.savez_compressed('/tmp/art/' + KIEU + '.npz', **{q.replace('.', '_'): v for q, v in L.items()}) if os.environ.get('GIU') else None
    if KIEU == 'muc':
        v = srgb((m * 1.25).clip(0, 6)); c = B('Diffuse Color') if 'Diffuse Color.R' in L else B('DiffCol'); n = B('Normal', 'XYZ'); z = (L.get('Depth.Z') if 'Depth.Z' in L else L['Depth.V']).clip(0, 9); l = gaussian_filter(median_filter(m.mean(-1), 5), .8); g = srgb(c.clip(0, 1)); am = np.clip((m[..., 0] - m[..., 2]) / (m.mean(-1) + .02), -1.5, 2.5); am = gaussian_filter(am, 2)[..., None]; tong = np.where(am > .25, np.array([1.12, .62, .30]), np.array([.52, .68, 1.10])); tong = np.stack([gaussian_filter(tong[..., i], 1.2) for i in range(3)], -1); g = np.clip(g * 1.25 + .10, 0, 1); s1, s2, s3 = (bam(a, b, l)[..., None] for a, b in ((.018, .026), (.075, .095), (.26, .32))); toi = np.array([.030, .024, .060]); a = g * tong; q = toi * (1 - s1) + (a * .42 + .02) * s1; q = q * (1 - s2) + (a * .95 + .03) * s2; q = q * (1 - s3) + (a * 1.25 + .30 * tong) * s3
        gach = (np.sin((x + y) * 2 * np.pi / (7 * h / 1060)) > .15)[..., None] * bam(.010, .018, l)[..., None] * (1 - s1); q = q + gach * a * .22; e = B('Emission') if 'Emission.R' in L else B('Emit'); em = bam(.05, .3, e.max(-1))[..., None]; q = q * (1 - em) + np.array([1, .72, .30]) * em; vien = np.zeros((h, w))
        for d in ((0, 1), (1, 0), (1, 1), (1, -1)): dn = 1 - (n * np.roll(n, d, (0, 1))).sum(-1); dd = np.abs(z - np.roll(z, d, (0, 1))); vien = np.maximum(vien, np.maximum(bam(.55, .95, median_filter(dn, 3)) * .8, bam(.045, .09, dd)))
        da = np.abs(A[..., 0] - np.roll(A[..., 0], 1, 0)) + np.abs(A[..., 0] - np.roll(A[..., 0], 1, 1)); vien = np.maximum(vien, bam(.2, .5, da)); vien[:2] = vien[-2:] = 0; vien[:, :2] = vien[:, -2:] = 0; vien = gaussian_filter(maximum_filter(vien * (vien > .5), 3), .8).clip(0, 1)[..., None] * (1 - em); q = q * (1 - vien) + np.array([.018, .012, .035]) * vien
        N = N; v = N * (1 - A) + q * A; glow = em[..., 0]
    else:
        v = m / np.maximum(A, 1e-4); v = srgb((v * (1.35 if KIEU == 'that' else 1.6)).clip(0, 8)); v = v / (1 + .32 * np.clip(v - .65, 0, 9)); l = v.mean(-1, keepdims=True); v = l + (v - l) * (1.08 if KIEU == 'that' else 1.28); v = v * .6 + np.clip(v, 0, 1) ** 2 * (3 - 2 * np.clip(v, 0, 1)) * .4
        if KIEU == 'dam': v = v + (v - np.stack([gaussian_filter(v[..., i], 2) for i in range(3)], -1)) * .6
        v = N * (1 - A) + v * A
    # Sương thấp, tàn lửa, quầng sáng, tối góc
    k_ = np.clip(.45 + .30 * mo(h, w, 9, ((30, 160), 1), ((12, 50), .5)), 0, 1) * bam(.80, 1.02, y / h) * .55; v = v * (1 - k_[..., None]) + np.array([.34, .20, .19]) * k_[..., None]; r = RS(6)
    for i in range(70): u = r.uniform(); px, py = (.02 + .75 * r.beta(1.2, 2.2) + .10 * (1 - u)) * w, (1.0 - u ** .8 * .95) * h; R = r.uniform(.8, 2.6) * h / 1060 * (1 + (r.uniform() > .94) * 2.2); X, Y = int(px), int(py); q = int(R * 7) + 2; yy, xx = np.mgrid[max(0, Y - q):min(h, Y + q), max(0, X - q):min(w, X + q)]; dd = np.hypot((xx - px), (yy - py) * .6); gl = (np.exp(-(dd / R) ** 2) * 1.4 + np.exp(-(dd / R / 3) ** 2) * .3) * r.uniform(.35, 1); v[max(0, Y - q):min(h, Y + q), max(0, X - q):min(w, X + q)] += gl[..., None] * np.array([1, .50, .14])
    s = np.clip(v - .68, 0, 1.2); v = v + sum(np.stack([gaussian_filter(s[..., i], r_ * h / 1060) for i in range(3)], -1) * q for r_, q in ((4, .35), (18, .5), (60, .6))); d = np.hypot(x / w - .5, (y / h - .47) * .95)[..., None]; v = v * (1 - .9 * np.clip(d - .40, 0, 1)); g = RS(1).normal(size=(h, w))[..., None]; v = v + g * (.010 if KIEU != 'muc' else .006); Image.fromarray((v.clip(0, 1) * 255 + .5).astype('u1')).save(ra, quality=95)
if __name__ == '__main__': main(sys.argv[2], *map(int, sys.argv[3:6]))
