"""Tranh bìa trang đầu: bốn tướng, bàn thờ đá, hai đạo quân và núi xa trong cùng một cảnh, chung nắng và ống kính.

    TUONG=<thư mục .blend do dang.py lưu> QUAN=<thư mục .blend quân từ xuat_quan.py> python canh_chung.py <ra.exr> <rộng> <cao> <mẫu> [dt]

Ra từng lớp riêng (_sau, _giua, _truoc, _troi) và mặt nạ chuyển động (_mn_sau, _mn_truoc); tranh.py ghép sương, quầng sáng và chỉnh màu. dt: khung cho điện thoại nằm ngang.
"""
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector as V

RA, W, H, MAU = os.path.abspath(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
DT = "dt" in sys.argv[5:]
TUONG, QUAN = os.environ["TUONG"], os.environ["QUAN"]
R = np.random.RandomState(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene


def hx(q):
    c = np.array([int(q[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


class VL:
    """Vật liệu bằng nút, viết gọn."""
    def __init__(o, ten, **k):
        o.m = bpy.data.materials.new(ten); o.m.use_nodes = True; o.t = o.m.node_tree; o.b = o.t.nodes["Principled BSDF"]
        for a, x in k.items(): o.dat(a.replace("_", " "), x)
    def noi(o, x, i):
        if isinstance(x, bpy.types.NodeSocket): o.t.links.new(x, i)
        else: i.default_value = (*hx(x), 1) if isinstance(x, str) else x
    def dat(o, a, x): o.noi(x, o.b.inputs[a]); return o
    def n(o, l, ra=0, v=None, **k):
        q = o.t.nodes.new("ShaderNode" + l)
        for a, b in k.items(): setattr(q, a, b)
        for a, x in (v or {}).items(): o.noi(x, q.inputs[a])
        return q.outputs[ra]
    def on(o, c, d=6, k=(1, 1, 1), kieu="FBM"):
        return o.n("TexNoise", 0, {0: o.n("Mapping", 0, {0: o.n("NewGeometry", "Position"), 3: k}), "Scale": c, "Detail": d}, noise_type=kieu) if kieu != "FBM" else o.n("TexNoise", 0, {0: o.n("Mapping", 0, {0: o.n("NewGeometry", "Position"), 3: k}), "Scale": c, "Detail": d})
    def ti(o, x, a, b, c=0., d=1.): return o.n("MapRange", 0, {0: x, 1: a, 2: b, 3: c, 4: d})
    def ph(o, op, a, b=0.): return o.n("Math", 0, {0: a, 1: b}, operation=op)
    def tron(o, f, a, b):
        q = o.t.nodes.new("ShaderNodeMix"); q.data_type = "RGBA"
        for i, x in ((0, f), (6, a), (7, b)): o.noi(x, q.inputs[i])
        return q.outputs[2]
    def go(o, h, m, d): return o.n("Bump", 0, {"Height": h, "Strength": m, "Distance": d})


def luoi(P, F, m, muot=True, ten="l"):
    me = bpy.data.meshes.new(ten); me.from_pydata(np.asarray(P, float).tolist(), [], [list(map(int, f)) for f in F])
    me.polygons.foreach_set("use_smooth", [muot] * len(me.polygons)); me.materials.append(m)
    o = bpy.data.objects.new(ten, me); s.collection.objects.link(o); return o


def ong(L, r, m, k=12):
    L = np.array(L, float); q = len(L); r = np.broadcast_to(r, q); T = np.gradient(L, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    u = np.cross(T, [.31, .9, .2]); u /= np.linalg.norm(u, axis=1, keepdims=True); w = np.cross(T, u); a = np.linspace(0, 2 * np.pi, k, endpoint=False)
    P = (L[:, None] + r[:, None, None] * (u[:, None] * np.cos(a)[None, :, None] + w[:, None] * np.sin(a)[None, :, None])).reshape(-1, 3)
    i = np.arange(q - 1)[:, None] * k; j = np.arange(k)[None]; e = (j + 1) % k
    return luoi(P, np.stack([i + j, i + e, i + k + e, i + k + j], -1).reshape(-1, 4), m)


# ---- nhiễu numpy cho hình khối lớn
_T = R.rand(64, 64, 64)
def nh(P, c, lop=4):
    P = np.asarray(P, float) / c; ra = 0; k = 1.; tong = 0
    for _ in range(lop):
        i = np.floor(P).astype(int); f = P - i; f = f * f * (3 - 2 * f); v = 0
        for dx in (0, 1):
            for dy in (0, 1):
                for dz in (0, 1):
                    v = v + _T[(i[..., 0] + dx) % 64, (i[..., 1] + dy) % 64, (i[..., 2] + dz) % 64] * np.where(dx, f[..., 0], 1 - f[..., 0]) * np.where(dy, f[..., 1], 1 - f[..., 1]) * np.where(dz, f[..., 2], 1 - f[..., 2])
        ra = ra + k * v; tong += k; k *= .5; P = P * 2.03 + 11.3
    return ra / tong * 2 - 1


# ---- vật liệu
da = VL("da", Roughness=.78)
g1, g2, g3 = da.on(1.1, 12, (1, 1, 1.8)), da.on(6.5, 12), da.on(.42, 5)
_z = da.n("SeparateXYZ", 2, {0: da.n("NewGeometry", "Normal")})
mau = da.tron(da.ti(g1, .36, .66), "#3a3b40", "#6d655a"); mau = da.tron(da.ti(g2, .52, .72), mau, "#26262b")
reu = da.ph("MULTIPLY", da.ti(_z, .55, .92), da.ti(g3, .44, .56)); mau = da.tron(reu, mau, "#3a4228")
da.dat("Base Color", mau).dat("Roughness", da.ti(g2, .35, .7, .62, .9)).dat("Normal", da.go(da.ph("ADD", g1, da.ph("MULTIPLY", g2, .35)), .9, .06))

dat = VL("dat")
a1, a2, a3 = dat.on(.55, 9, (1, .6, 1)), dat.on(4.2, 12), dat.on(26, 6)
nuoc = dat.ti(a1, .47, .435)
c = dat.tron(dat.ti(a2, .36, .66), "#4a3f36", "#7b6a55"); c = dat.tron(dat.ti(a1, .43, .54, 1, 0), c, "#2b2724")
dat.dat("Base Color", dat.tron(nuoc, c, "#101418")).dat("Roughness", dat.n("MapRange", 0, {0: nuoc, 1: 0., 2: 1., 3: .82, 4: .04}))
dat.dat("Normal", dat.go(dat.ph("MULTIPLY", dat.ph("ADD", a2, dat.ph("MULTIPLY", a3, .3)), dat.ph("SUBTRACT", 1., nuoc)), .8, .09))

nui = VL("nui", Roughness=.95)
n1, nz = nui.on(.035, 12, (1, 1, .6)), nui.n("SeparateXYZ", 2, {0: nui.n("NewGeometry", "Normal")})
cao = nui.n("SeparateXYZ", 2, {0: nui.n("NewGeometry", "Position")})
tuyet = nui.ph("MULTIPLY", nui.ti(nz, .42, .62), nui.ti(nui.ph("ADD", cao, nui.ph("MULTIPLY", n1, 40.)), 30., 46.))
nui.dat("Base Color", nui.tron(tuyet, nui.tron(nui.ti(n1, .35, .65), "#3b4048", "#6a6460"), "#a9b5c6")).dat("Normal", nui.go(n1, 1., 6.))

nga = VL("nga", Roughness=.42, Subsurface_Weight=.15)
q = nga.on(2.2, 10, (1, 1, .5)); nga.dat("Base Color", nga.tron(nga.ti(q, .36, .66), "#e9d9b4", "#7b5c3a")).dat("Normal", nga.go(q, .5, .05))
go_ = VL("go", Roughness=.75); q = go_.on(5, 8, (1, 1, .15)); go_.dat("Base Color", go_.tron(q, "#2e1f15", "#6d4c30")).dat("Normal", go_.go(q, .8, .02))


# ---- mặt đất, trũng dần về trước bàn thờ
def dat_mat():
    x = np.concatenate([-np.geomspace(260, 7, 60), np.linspace(-6.8, 6.8, 220), np.geomspace(7, 260, 60)]); y = np.concatenate([np.linspace(-9, 7, 260), np.geomspace(7.1, 420, 130)])
    X, Y = np.meshgrid(x, y); P = np.stack([X, Y, 0 * X], -1); z = .10 * nh(P, 3.1, 5) + .022 * nh(P, .55, 4)
    z = z * np.clip(1 - np.exp(-((np.abs(X) - 2.45) ** 2 + (Y + 2.2) ** 2) / .5) * .85, .1, 1) + np.clip((Y - 30) / 300, 0, 1) * 6 * nh(P, 60., 3); P[..., 2] = z
    n_, k_ = len(x), len(y); i = np.arange(k_ - 1)[:, None] * n_; j = np.arange(n_ - 1)[None]
    luoi(P.reshape(-1, 3), np.stack([i + j, i + j + 1, i + n_ + j + 1, i + n_ + j], -1).reshape(-1, 4), dat.m, ten="dat")


def tang(p, h, seed, xoay=0., vat=.10, m=None):
    """Tảng đá vuông thành sắc cạnh bị mẻ: hộp chia nhỏ rồi đẩy theo nhiễu."""
    n = 26; u = np.linspace(-1, 1, n); P, F = [], []
    for t in range(3):
        for d in (-1, 1):
            a, b = np.meshgrid(u, u); q = np.zeros((n, n, 3)); q[..., t] = d; q[..., (t + 1) % 3] = a * d; q[..., (t + 2) % 3] = b; o = len(P) * n * n; P.append(q.reshape(-1, 3))
            i = np.arange(n - 1)[:, None] * n; j = np.arange(n - 1)[None]; F.append((np.stack([i + j, i + j + 1, i + n + j + 1, i + n + j], -1) + o).reshape(-1, 4))
    P = np.concatenate(P); l = np.maximum((np.abs(P) ** 9).sum(1) ** (1 / 9), 1e-6)[:, None]; P = P / l; hh = np.array(h); Q = P * hh; N = P / np.linalg.norm(P, axis=1, keepdims=True)
    c0 = min(h); e = nh(Q + seed * 7.7, c0 * 1.3, 5); e2 = nh(Q * [1, 1, 3] + seed * 3.1, c0 * .5, 4)
    e = np.where(e < -.12, (e + .12) * 2.1, 0) + .45 * e2 - .5 * np.clip(.06 - np.abs(nh(Q + seed * 5.3, c0 * 1.7, 3)), 0, 1) / .06 * (np.abs(P).min(1) < .5); Q = Q + N * (e * vat)[:, None]
    M = np.array(Matrix.Rotation(xoay, 3, "Z")); return luoi(Q @ M.T + np.array(p), np.concatenate(F), m or da.m, True, "tang")


CAO_BAN = 1.55
def ban_tho():
    """Bàn thờ ba bậc bằng tảng đá lớn; mặt trước là vách tối, chỗ đặt bảng đăng ký."""
    k = 0
    for z0, z1, rong, y0 in ((-.12, .38, 3.6, .15), (.34, .98, 2.75, .75), (.94, CAO_BAN, 2.25, .95)):
        x = -rong
        while x < rong - .2:
            w = min(R.uniform(.55, 1.5), rong - x); w = w if rong - x - w > .45 else rong - x
            tang((x + w / 2, y0 + .9 + R.uniform(-.09, .09), (z0 + z1) / 2), (w / 2 - .012, .9, (z1 - z0) / 2), k, R.normal() * .03, .13); k += 1; x += w
    tang((0, 3.4, CAO_BAN / 2), (2.3, 2.0, CAO_BAN / 2 - .01), 77, 0, .06)
    for sx in (-1, 1):  # tảng vỡ hai bên
        for x, y, r in ((3.2, .7, .50), (4.0, 1.6, .75), (2.75, .05, .20), (4.4, .1, .34), (2.3, -.35, .12), (3.7, -.7, .16)):
            tang((sx * x, y, r * .55), (r, r * R.uniform(.7, 1), r * R.uniform(.6, .85)), 90 + k, R.uniform(0, 3), .16 * r ** .5); k += 1


def nga_voi():
    """Hai cặp ngà ma mút dựng thành cổng sau bàn thờ."""
    for y, cao_, xa, r in ((6.6, 4.75, 4.15, .30), (10.8, 5.9, 5.5, .36)):
        for sx in (-1, 1):
            t = np.linspace(0, 1, 70); a = t * 2.15
            L = np.c_[sx * (xa + 1.0 * np.sin(a * 1.15) - 3.1 * t ** 2.4), y + .5 * np.sin(t * 3), cao_ * np.sin(t * 1.42) / np.sin(1.42) - .3]
            ong(L, r * (1 - t ** 1.7 * .99) + .003, nga.m, 26)
            for z in (.10, .13, .16, .30, .33):
                i = int(z * 69); w = np.linspace(0, 6.2832, 40); T = L[i + 1] - L[i]; T /= np.linalg.norm(T); u = np.cross(T, [0, 1, 0]); u /= np.linalg.norm(u); v = np.cross(T, u); rr = r * (1 - z ** 1.7 * .93) + .03
                ong(L[i] + rr * (np.cos(w)[:, None] * u + np.sin(w)[:, None] * v), .045, go_.m, 8)
            tang((sx * xa, y, .25), (.75, .7, .55), 200 + int(y) + sx, .3, .12)


def nui_xa():
    def day(y0, sau, cao_, rong, seed, c0):
        nx, ny = 260, 70; X, Y = np.meshgrid(np.linspace(-rong, rong, nx), np.linspace(0, sau, ny)); P = np.stack([X, Y + y0 + seed * 91., 0 * X], -1)
        g = 1 - np.abs(nh(P, c0, 6)); g = np.clip((g - .55) / .45, 0, 1) ** 1.5 + .25 * (1 - np.abs(nh(P + 40, c0 * .35, 5))) - .15
        giua = 1 - .86 * np.exp(-(X / (rong * .24)) ** 2)  # chừa khoảng trời sau hai người giao đấu
        P[..., 2] = cao_ * g * giua * np.sin(np.clip(Y / sau, 0, 1) * np.pi) ** .6 - 2; P[..., 1] = Y + y0; i = np.arange(ny - 1)[:, None] * nx; j = np.arange(nx - 1)[None]
        luoi(P.reshape(-1, 3), np.stack([i + j, i + j + 1, i + nx + j + 1, i + nx + j], -1).reshape(-1, 4), nui.m, ten="nui")
    day(150, 90, 24, 230, 1, 46); day(270, 130, 58, 360, 2, 80); day(470, 190, 118, 620, 3, 120)


def quan():
    do_ = {}
    def nhuom(me):  # quân bên trái mặc đỏ
        if me.name not in do_:
            b = me.copy(); do_[me.name] = b
            for i, m_ in enumerate(b.materials):
                m_ = m_.copy(); b.materials[i] = m_
                for n_ in m_.node_tree.nodes if m_.node_tree else ():
                    for q in list(n_.inputs) + [x for x in n_.outputs if n_.type == 'RGB']:
                        if q.type == 'RGBA':
                            v = np.array(q.default_value[:3])
                            if v[2] > v[0] * 1.35 and v[2] > .03: q.default_value = (*(hx('#b3231a') * max(v) / hx('#1f6fd0')[2]).clip(0, 1), 1)
        return do_[me.name]
    """Hai đạo quân dàn hai bên, nhìn vào nhau qua khoảng trống giữa."""
    C = []
    for t in ("vach_da", "sao_vot", "cung_bup", "lao_day", "quang_lua"):
        with bpy.data.libraries.load(f"{QUAN}/{t}.blend") as (a, b): b.objects = a.objects
        C.append(b.objects[0].data)
    for sx in (-1, 1):
        P = []
        while len(P) < 230:
            y = 13 + 60 * R.rand() ** 1.5; x = 2.6 + .10 * y + R.rand() * (10 + .62 * y); p = np.array([sx * x, y])
            if all(np.hypot(*(p - q)) > .95 for q in P[-90:]): P.append(p)
        for p in P:
            me = C[R.choice(5, p=(.34, .26, .14, .20, .06))]; o = bpy.data.objects.new("quan", nhuom(me) if sx < 0 else me); s.collection.objects.link(o); o.location = (*p, 0); o.rotation_euler = (0, 0, -sx * 1.05 + R.normal() * .2); o.scale = (R.uniform(1.02, 1.16),) * 3
        vai = VL("co" + str(sx), Roughness=.8, Subsurface_Weight=.25); nen, hinh = ("#9c130c", "#e9c27a") if sx < 0 else ("#0f4370", "#cfe3ee")
        at = lambda t_: vai.n("Attribute", 2, attribute_name=t_)
        u_, w_ = at("u"), at("w"); dx, dy = vai.ph("MULTIPLY", vai.ph("SUBTRACT", u_, .42), 1.85), vai.ph("SUBTRACT", w_, .5); r_ = vai.ph("SQRT", vai.ph("ADD", vai.ph("MULTIPLY", dx, dx), vai.ph("MULTIPLY", dy, dy)))
        vach = lambda x, t_, d: vai.ti(vai.ph("ABSOLUTE", vai.ph("SUBTRACT", x, t_)), d, d + .012, 1, 0)
        if sx < 0:  # mặt trời có tia
            g_ = vai.ph("ARCTAN2", dy, dx); k = vai.ph("MAXIMUM", vai.ti(r_, .13, .142, 1, 0), vai.ph("MULTIPLY", vai.ti(vai.ph("SINE", vai.ph("MULTIPLY", g_, 10.)), .1, .25), vach(r_, .235, .05)))
        else:  # vầng tròn ôm ba lớp sóng
            s_ = vai.ph("ADD", dy, vai.ph("MULTIPLY", vai.ph("SINE", vai.ph("MULTIPLY", dx, 24.)), .028)); k = vai.ph("MAXIMUM", vach(r_, .28, .022), vai.ph("MULTIPLY", vai.ti(r_, .24, .25, 1, 0), vai.ph("MAXIMUM", vach(s_, 0., .018), vai.ph("MAXIMUM", vach(s_, .10, .018), vach(s_, -.10, .018)))))
        k = vai.ph("MAXIMUM", k, vai.ph("MAXIMUM", vach(w_, .06, .012), vach(w_, .94, .012))); ban = vai.on(3.2, 8)
        vai.dat("Base Color", vai.tron(vai.ti(ban, .5, .75, 0, .45), vai.tron(vai.ph("MULTIPLY", k, .85), nen, hinh), "#241a16")).dat("Normal", vai.go(vai.on(55, 2), .3, .01))
        for x, y, h in ((4.8, 12.2, 5.2), (6.6, 15.5, 5.0), (8.8, 13.6, 5.8), (5.9, 21, 5.6), (11.5, 19, 5.8), (9, 28, 6), (15, 26, 6.2), (13, 38, 6.4), (20, 36, 6.5)):
            x = sx * (x + R.uniform(-.3, .3)); ong([[x, y, 0], [x + .05, y, h * .5], [x, y, h]], .05, go_.m, 8)
            u, w = np.meshgrid(np.linspace(0, 1, 90), np.linspace(0, 1, 56)); L, B = 2.1 + R.uniform(0, .6), 1.25; f = R.uniform(0, 6)
            Q = np.stack([x + L * u, y + (.26 * np.sin(u * 8 + f + w * 1.6) + .10 * np.sin(u * 19 + f * 2 + w * 3) + .05 * np.sin(u * 37 - w * 4)) * u ** .5, h - .1 - B * w * (1 - .10 * u) - B * .34 * u ** 1.4 - .12 * u * np.sin(u * 6 + f)], -1)
            i = np.arange(55)[:, None] * 90; j = np.arange(89)[None]; F = np.stack([i + j, i + j + 1, i + 91 + j, i + 90 + j], -1).reshape(-1, 4)
            rach = np.interp(np.arange(56), np.linspace(0, 55, 19), R.uniform(.80, 1.0, 19))[:, None]; Q[..., 0] = x + L * np.where(u < .76, u, .76 + (u - .76) * (rach - .76) / .24); # đuôi cờ rách: kéo lùi mép ngoài theo từng hàng
            o = luoi(Q.reshape(-1, 3), F, vai.m, ten="co")
            for t_, v_ in (("u", u), ("w", w)): o.data.attributes.new(t_, "FLOAT", "POINT").data.foreach_set("value", v_.reshape(-1).astype(np.float32))



def tan_tich():
    """Giáo gãy, khiên vỡ cắm quanh chân bệ: dấu vết của trận trước."""
    khien = VL("khien", Roughness=.7); q = khien.on(6, 8, (1, 1, .3)); khien.dat("Base Color", khien.tron(q, "#3a2417", "#7a5130")).dat("Normal", khien.go(q, .8, .02))
    dong = VL("dong", Metallic=.8, Roughness=.42); dong.dat("Base Color", "#a57a3e")
    for sx in (-1, 1):
        for x, y, nx, ny, h in ((1.30, -.30, .20, .10, 1.30), (1.52, -.12, -.12, .05, 1.12), (1.12, -.05, -.16, -.06, .95)):
            a, b = np.array([sx * x, y, -.05]), np.array([sx * (x + nx), y + ny, h]); ong([a, (a + b) / 2, b], .017, go_.m, 8); d_ = (b - a) / np.linalg.norm(b - a)
            ong([b - d_ * .02, b + d_ * .05, b + d_ * .16, b + d_ * .26], [.014, .040, .028, .002], da.m, 6)
        n = 40; a = np.linspace(0, 6.2832, n, endpoint=False); rr = np.linspace(0, .36, 10); P = np.stack([rr[:, None] * np.cos(a), .10 * (1 - (rr[:, None] / .36) ** 2) + 0 * a, rr[:, None] * np.sin(a)], -1)
        M = np.array(Matrix.Rotation(sx * .5, 3, "Z") @ Matrix.Rotation(.45, 3, "X")); P = (P * [1, -1, 1]) @ M.T + np.array([sx * 1.42, -.62, .27]); i = np.arange(9)[:, None] * n; j = np.arange(n)[None]; e = (j + 1) % n
        luoi(P.reshape(-1, 3), np.stack([i + j, i + e, i + n + e, i + n + j], -1).reshape(-1, 4), khien.m); ong(np.r_[P[-1], P[-1][:2]], .017, dong.m, 8); ong(np.r_[P[2], P[2][:2]], .012, dong.m, 8)


de_ = VL('de', Roughness=.85); de_.dat('Base Color', '#1d130c')
NHOM = {}
def tuong(ma, vi_tri, xoay, lat, cao_=1.):
    truoc = set(bpy.data.objects)
    with bpy.data.libraries.load(f"{TUONG}/{ma}.blend") as (a, b): b.objects = a.objects
    goc = bpy.data.objects.new("goc_" + ma, None); s.collection.objects.link(goc)
    for o in b.objects:
        if o is None: continue
        if o.name not in s.collection.objects and len(o.users_collection) == 0: s.collection.objects.link(o)
        if o.type == "ARMATURE" or o.name.startswith("WGT"): o.hide_render = True
        if o.parent is None: o.parent = goc
        o.pass_index = len(NHOM) + 1
        if o.name.startswith('k_de'):  # đế ủng dày phẳng, không hằn ngón chân
            q = o.modifiers.new('m', 'SMOOTH'); q.factor, q.iterations = .8, 40
            for z in o.material_slots: z.link = 'OBJECT'; z.material = de_.m
    goc.location = vi_tri; goc.rotation_euler = (0, 0, xoay); goc.scale = (-cao_ if lat else cao_, cao_, cao_); NHOM[ma] = goc
    # chân nào cũng phải chạm mặt đất: hạ cả người theo điểm thấp nhất, chìm 1,5 cm vào mặt đá gồ ghề
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); day = []
    for o in goc.children:
        if o.type != "MESH" or o.hide_render: continue
        g = o.evaluated_get(dg); L = g.to_mesh(); q = np.empty(len(L.vertices) * 3, "f4"); L.vertices.foreach_get("co", q); q = q.reshape(-1, 3); g.to_mesh_clear()
        if len(q): day.append((float((q @ np.array(o.matrix_world)[2, :3] + o.matrix_world[2][3]).min()), o.name))
    thap = min(day)[0]; goc.location.z += vi_tri[2] - .015 - thap; print("CHAN", ma, round(thap - vi_tri[2], 3), min(day)[1])


dat_mat(); nui_xa()
if not os.environ.get("NHANH"): quan()
SAU = set(s.objects)  # lớp xa: đất, núi, quân, cờ
ban_tho(); nga_voi(); tan_tich()
BAY = ("k_toc_bay", "k_tam.015")  # tóc đuôi ngựa và áo choàng của Mã Phi Vân
GOC_TOC = (-.86, 1.9, CAO_BAN + 1.62)
XA, Y_TR = (2.42, -2.3) if DT else (1.80, -2.3)
if not os.environ.get("TRONG"):
    tuong("thach_kien", (-XA, Y_TR, .0), 0, True, 1.06); tuong("cu_moc", (XA, Y_TR, .0), 0, False, 1.08)
    tuong("phi_van", (-.62, 1.9, CAO_BAN), 0, True, 1.08); tuong("hai_trieu", (.65, 1.9, CAO_BAN), 0, False, 1.08)
    tuong("ngoc", (0, 1.65, CAO_BAN), 0, False, 1.05)


# ---- ánh sáng: nắng chiều thấp sau lưng, trời xanh lạnh phía trước, lửa và ngọc hắt từ giữa ra hai bên
def nang(h, n, c, g):
    l = bpy.data.lights.new("nang", "SUN"); l.energy = n; l.color = c; l.angle = g; o = bpy.data.objects.new("nang", l); s.collection.objects.link(o); o.rotation_euler = (-V(h)).to_track_quat("-Z", "Y").to_euler()
def den(p, nhin, e, z, k, xa=False, rieng=()):
    l = bpy.data.lights.new("den", "AREA"); l.energy = e; l.size = z; l.color = k; o = bpy.data.objects.new("den", l); s.collection.objects.link(o); o.location = p; o.rotation_euler = (V(nhin) - V(p)).to_track_quat("-Z", "Y").to_euler(); o.visible_camera = False; o.visible_glossy = xa
    if rieng:  # đèn mặt chỉ chiếu vào tướng, không làm sáng vách đá
        c_ = bpy.data.collections.new('rieng'); o.light_linking.receiver_collection = c_
        for g in rieng:
            for q in NHOM[g].children: c_.objects.link(q)
NANG = (.02, 1, .105)
nang(NANG, 6., (1, .62, .32), .012)                           # mặt trời thấp sau hai người giao đấu
nang((-.3, -.9, .9), .55, (.55, .72, 1.), .5)                 # trời lạnh hắt vào mặt trước
if NHOM:
    den((-.15, -4.3, 2.3), (-XA, Y_TR, 1.4), 105, .5, (1, .82, .62), rieng=("thach_kien",)); den((.15, -4.3, 2.3), (XA, Y_TR, 1.4), 105, .5, (1, .82, .62), rieng=("cu_moc",))
    den((.2, -2.2, 4.6), (-.8, 1.9, CAO_BAN + 1.2), 150, .6, (1, .84, .64), rieng=("phi_van",)); den((-.2, -2.2, 4.6), (.8, 1.9, CAO_BAN + 1.2), 150, .6, (1, .84, .64), rieng=("hai_trieu",))
    den((-XA - 1.8, Y_TR + 1.8, 2.8), (-XA, Y_TR, 1.2), 190, .4, (1, .50, .18), rieng=("thach_kien",)); den((XA + 1.8, Y_TR + 1.8, 2.8), (XA, Y_TR, 1.2), 190, .4, (.36, .66, 1.), rieng=("cu_moc",))
l = bpy.data.lights.new("ngoc", "POINT"); l.energy = 24; l.color = (.30, .85, 1); l.shadow_soft_size = .16; o = bpy.data.objects.new("ngoc", l); s.collection.objects.link(o); o.location = (0, 1.25, CAO_BAN + .42)

# ---- trời
w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; t = w.node_tree; N = t.nodes.new; L = t.links.new
class T_(VL):
    def __init__(o): o.t = t
x = T_(); d = N("ShaderNodeTexCoord").outputs["Generated"]; sx_ = N("ShaderNodeSeparateXYZ"); L(d, sx_.inputs[0]); X, Y, Z = sx_.outputs
r = N("ShaderNodeValToRGB"); L(x.ti(Z, -.02, .40), r.inputs[0]); e = r.color_ramp.elements; e[0].position, e[0].color = 0, (*hx("#ffb765"), 1); e[1].position, e[1].color = 1, (*hx("#0f2440"), 1)
for p, c_ in ((.10, "#f59a5b"), (.24, "#b9757a"), (.42, "#4f6790"), (.70, "#1f3f66")): e.new(p).color = (*hx(c_), 1)
mt = x.n("VectorMath", 1, {0: d, 1: V(NANG).normalized()}, operation="DOT_PRODUCT")
xa_ = x.ph("ADD", Z, .10); m_ = x.n("CombineXYZ", 0, {0: x.ph("DIVIDE", X, xa_), 1: x.ph("DIVIDE", Y, xa_), 2: 0.})
m1 = x.n("TexNoise", 0, {0: x.n("Mapping", 0, {0: m_, 3: (1., .55, 1)}), "Scale": .95, "Detail": 12, "Roughness": .58, "Distortion": .5})
m2 = x.n("TexNoise", 0, {0: x.n("Mapping", 0, {0: m_, 1: (.10, .22, 0), 3: (1., .55, 1)}), "Scale": .95, "Detail": 12, "Roughness": .58, "Distortion": .5})
may = x.ph("MULTIPLY", x.ti(m1, .40, .56), x.ti(Z, .015, .09)); sang = x.ti(x.ph("SUBTRACT", m1, m2), -.07, .10)
mau_may = x.tron(sang, "#1c2740", x.tron(x.ti(mt, .60, .985), "#76809c", "#ffb877")); tr = x.tron(may, r.outputs[0], mau_may)
q = x.ph("ADD", x.ph("MULTIPLY", x.ph("POWER", x.ph("MAXIMUM", mt, 0.), 26.), .34), x.ph("MULTIPLY", x.ph("POWER", x.ph("MAXIMUM", mt, 0.), 3600.), 6.))
b_ = N("ShaderNodeVectorMath"); b_.operation = "MULTIPLY_ADD"; b_.inputs[0].default_value = (1., .74, .42); cc = N("ShaderNodeCombineXYZ"); [L(q, cc.inputs[i]) for i in range(3)]; L(cc.outputs[0], b_.inputs[1]); L(tr, b_.inputs[2])
bg = t.nodes["Background"]; L(b_.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .85

# ---- ống kính: đứng thấp nhìn ngang, đường chân trời ở gần giữa khung
k = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", k); s.collection.objects.link(o); s.camera = o
o.location = (0, -9.0, 1.18); o.rotation_euler = (math.radians(90), 0, 0); k.sensor_fit = "VERTICAL"; k.sensor_height = 24
k.lens = 24 / .425; k.shift_y = .025; k.clip_end = 3000
k.dof.use_dof = True; k.dof.focus_distance = 9.5; k.dof.aperture_fstop = 5.6

s.render.engine = "CYCLES"; c = s.cycles; c.samples = MAU; c.use_denoising = True; c.max_bounces = 5; c.diffuse_bounces = 2; c.glossy_bounces = 3; c.transparent_max_bounces = 12; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.sample_clamp_indirect = 6
s.render.resolution_x, s.render.resolution_y = W, H; s.render.use_persistent_data = False; s.render.threads_mode = "AUTO"
vl = s.view_layers[0]; vl.use_pass_z = True; vl.use_pass_object_index = True; vl.use_pass_mist = True; s.world.mist_settings.start = 0; s.world.mist_settings.depth = 800; s.world.mist_settings.falloff = 'LINEAR'
i = s.render.image_settings; i.media_type = "MULTI_LAYER_IMAGE"; i.file_format = "OPEN_EXR_MULTILAYER"; i.color_depth = "16"; i.exr_codec = "ZIP"
s.render.film_transparent = True
if os.environ.get("KHUNG"):  # chỉ chụp một ô để soi: x0,x1,y0,y1
    r_ = s.render; r_.use_border = True; r_.border_min_x, r_.border_max_x, r_.border_min_y, r_.border_max_y = map(float, os.environ["KHUNG"].split(","))


def chup(ten, hien):
    """Chụp riêng một lớp. Vật ngoài lớp chỉ ẩn khỏi ống kính, bóng đổ và ánh phản chiếu vẫn còn."""
    for o in s.objects:
        if o.type in ("MESH", "CURVES", "CURVE"): o.visible_camera = o in hien
    s.render.filepath = RA.replace(".exr", f"_{ten}.exr"); bpy.ops.render.render(write_still=True)


TUONG_ = {q for g in NHOM.values() for q in g.children_recursive}
GIUA = {o for o in s.objects if o not in TUONG_ and o not in SAU}
if "matna" not in sys.argv[5:]:
    chup("sau", SAU); chup("giua", GIUA); chup("truoc", TUONG_)
# mặt nạ chuyển động: đỏ là cờ (0 ở cán, 1 ở đuôi), lục là tóc và áo choàng bay, lam là người (0 ở chân, 1 ở đầu)
mn = VL("matna"); n_ = mn.t.nodes; tam_ = mn.n("ObjectInfo", "Color"); r_, g_, b_ = mn.n("SeparateColor", 0, {0: tam_}).node.outputs
P_ = mn.n("NewGeometry", "Position"); z_ = mn.n("SeparateXYZ", 2, {0: P_}); u_ = mn.n("Attribute", 2, attribute_name="u")
def tu(diem, a, b): return mn.ti(mn.n("VectorMath", 1, {0: P_, 1: diem}, operation="DISTANCE"), a, b)
nguoi = mn.n("MapRange", 0, {0: z_, 1: 0., 2: 1.8, 3: 0., 4: 1.}); tren = mn.n("MapRange", 0, {0: z_, 1: CAO_BAN, 2: CAO_BAN + 1.8, 3: 0., 4: 1.})
em = n_.new("ShaderNodeEmission"); ghep = n_.new("ShaderNodeCombineColor")
toc = tu(GOC_TOC, .12, .75)
for i_, v_ in enumerate((mn.ph("MULTIPLY", r_, u_), mn.ph("MULTIPLY", g_, toc), mn.ph("MULTIPLY", mn.ph("GREATER_THAN", b_, .25), mn.n("Mix", 0, {0: mn.ph("GREATER_THAN", b_, .75), 2: nguoi, 3: tren})))): mn.noi(v_, ghep.inputs[i_])
mn.t.links.new(ghep.outputs[0], em.inputs[0]); mn.t.links.new(em.outputs[0], n_["Material Output"].inputs[0])
for o in s.objects:
    ten = o.name.split(".")[0]; o.color = (0, 0, 0, 1)
    if ten == "co": o.color = (1, 0, 0, 1)
for ma, g in NHOM.items():
    for o in g.children_recursive:
        if ma != "ngoc": o.color = (0, float(ma == "phi_van" and o.name in BAY), 1. if ma in ("phi_van", "hai_trieu") else .5, 1)
vl.material_override = mn.m; c.samples = 4; c.use_denoising = False; k.dof.use_dof = False; s.render.resolution_x, s.render.resolution_y = 1280, round(1280 * H / W)
chup("mn_sau", SAU); chup("mn_truoc", TUONG_)
if "matna" in sys.argv[5:]: sys.exit()
vl.material_override = None; s.render.resolution_x, s.render.resolution_y = W, H
# lượt cuối chỉ có trời
for o in s.objects:
    if o.type != "CAMERA": o.hide_render = True
s.render.film_transparent = False; vl.use_pass_z = vl.use_pass_object_index = vl.use_pass_mist = False; c.samples = 8; chup("troi", ())
