"""Bốn tướng của cảnh trang đầu: hai người gồng đỡ phiến đá, hai người giao đấu trên phiến đá. Nền trong.
Lấy nguyên người và đồ của bộ tướng (tuong_hoa_si.py, tuong_nam.py, manh.py), chỉ thay dáng, nét mặt và vũ khí.

    RAIN=rain.blend SNOW=snow.blend KHOI=<thư mục art/khoi có bộ tướng> python dang.py <mã> <tệp png> <cao> <mẫu>

mã: thach_kien, cu_moc (đỡ đá); phi_van, hai_trieu (giao đấu, cả hai quay mặt sang trái, trang lật một người);
phien_da, ngoc (phiến đá trên đầu hai người đỡ, và viên Ngọc Triều đang bị tranh).
"""
import inspect
import os
import sys

MA, RA, CAO, MAU = sys.argv[1], os.path.abspath(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
sys.argv = [sys.argv[0], "x"]
sys.path.insert(0, os.environ.get("KHOI", os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
import tuong_hoa_si as th
import tuong_nam as tn
import nam_can
from tuong_nam import *

rad = math.radians
_da_goc = tn.da_tang
tn.da_tang = da_tang = lambda P0, h, xoay, mau="#8b8983", so=1, reu=False: _da_goc(P0, h, xoay, mau, so, False)  # đá không rêu: dưới nắng chiều rêu ngả xanh gắt


def sua(mod, ten, *doi):
    """Dịch lại một hàm dựng tướng với vài khối dòng được thay: (dòng đầu chứa, dòng cuối chứa, đoạn mới)."""
    dong = inspect.getsource(getattr(mod, ten)).split("\n")
    for dau, cuoi, moi in doi:
        i = next(k for k, d in enumerate(dong) if dau in d)
        j = next(k for k in range(i, len(dong)) if cuoi in dong[k])
        dong[i:j + 1] = ["    " + d for d in moi.strip("\n").split("\n")] if moi else []
    exec(compile("\n".join(dong), ten, "exec"), mod.__dict__)


def thay(mod, ten, *cap):
    ma = inspect.getsource(getattr(mod, ten))
    for cu, moi in cap:
        assert cu in ma, cu
        ma = ma.replace(cu, moi)
    exec(compile(ma, ten, "exec"), mod.__dict__)


CAN = [None, None]  # một điểm trên cán và hướng cán, tay nắm và vũ khí cùng dựng theo đường này


def _khuyu(vai, co, l1, l2, a):
    """Khuỷu tay khi biết vai, cổ tay và góc xoay a quanh đường vai - cổ tay."""
    d = co - vai; L = min(np.linalg.norm(d), (l1 + l2) * .999); d = d / np.linalg.norm(d); k = (l1 * l1 - l2 * l2 + L * L) / (2 * L)
    x = ct.dv(np.cross(d, A(0, 0, 1))); y = np.cross(d, x)
    return vai + d * k + (x * math.cos(a) + y * math.sin(a)) * math.sqrt(max(l1 * l1 - k * k, 0)), max(0, np.linalg.norm(co - vai) - (l1 + l2) * .97)


def om(m, sau, truoc, bung=.25):
    """Hai tay ôm một cán theo khớp người thật. Dò chỗ cầm, hướng cán và hai khuỷu tay sao cho cổ tay gần thẳng,
    cẳng tay không vặn quá tầm, khuỷu không gập sát, cán và tay không xuyên thân, không che mặt; rồi khép từng đốt ngón (nam_can.py).
    sau, truoc: bán kính cán ở tay sau (L) và tay trước (R). bung: nửa bề dày thân. CAN là chỗ và hướng mong muốn."""
    from scipy.optimize import minimize
    k = lambda x: np.array(m.p[x].matrix.translation); dai = lambda x, y: (m.p[y].bone.head_local - m.p[x].bone.head_local).length
    V_ = {t: k("FK-Upperarm_Parent." + t) for t in "LR"}; l1, l2 = dai("FK-Upperarm_Parent.L", "FK-Forearm.L"), dai("FK-Forearm.L", "FK-Hand.L")
    giua = (V_["L"] + V_["R"]) / 2; ngang = V_["L"] - V_["R"]; rong = np.linalg.norm(ngang) / 2; ngang = ct.dv(ngang * A(1, 1, 0)); toi = np.cross(ngang, A(0, 0, 1)) * 1.
    if toi[1] > 0: toi = -toi
    dau = k("FK-Head") + A(0, 0, .06) + toi * .05; d0 = ct.dv(np.array(CAN[1])); c0 = np.array(CAN[0])

    def tinh(v):
        c = v[:3]; d = ct.dv(v[3:6]); ra = {}; diem = [c + d * z for z in np.linspace(-.25, .75, 14)]; phat = 0
        for t, r, z, a in (("L", sau, 0, v[7]), ("R", truoc, v[6], v[8])):
            g = 1 if t == "L" else -1; h = c + d * z; u = ct.dv(h - V_[t])
            for _ in range(4):  # cổ tay phụ thuộc hướng cẳng tay, lặp vài lần là đứng yên
                f = ct.dv(u - d * (u @ d)); n = np.cross(f, d) * g; co = h - n * (r + .034) - f * .085; e, thieu = _khuyu(V_[t], co, l1, l2, a); u = ct.dv(co - e)
            lech = math.degrees(math.asin(np.clip(abs(u @ d), 0, 1))); len_ = V_[t] - e; len_ = ct.dv(len_ - u * (len_ @ u)); cai = ct.dv(d - u * (d @ u))
            van = math.degrees(math.atan2(np.cross(len_, cai) @ u, len_ @ cai)) * g; gap = math.degrees(math.acos(np.clip(ct.dv(V_[t] - e) @ -u * -1, -1, 1)))
            ra[t] = dict(h=h, f=f, n=n, e=e, co=co, lech=lech, van=van, gap=gap); diem += [h, co, co * .7 + e * .3, co * .4 + e * .6, e]
            phat += (lech / 22) ** 2 * 1.5 + max(0, lech - 28) ** 2 * .1 + (van / 60) ** 2 + max(0, abs(van) - 75) ** 2 * .02 + max(0, 75 - gap) ** 2 * .012 + max(0, gap - 150) ** 2 * .01 + thieu ** 2 * 4e4
            phat += max(0, (e - V_[t])[2] + .05) ** 2 * 300  # khuỷu thấp hơn vai
        for q in diem:
            w = q - giua; x, y = w @ ngang / (rong * 1.02), w @ toi / (bung + .055); s_ = math.hypot(x, y)
            phat += max(0, 1 - s_) ** 2 * 90; phat += max(0, .21 - np.linalg.norm(q - dau)) ** 2 * 1500
            phat += max(0, -y) ** 2 * (2 if abs(x) < 1 else 0)
        phat += ((d - d0) ** 2).sum() * 14 + ((c - c0) ** 2).sum() * 18 + max(0, .30 - v[6]) ** 2 * 900 + max(0, v[6] - .48) ** 2 * 900
        return phat, ra, d

    g = RS(3); tot = None
    for i in range(26):
        x0 = np.r_[c0 + g.normal(0, .07, 3), d0 + g.normal(0, .15, 3), .38, g.uniform(-3.1, 3.1, 2)]
        o = minimize(lambda v: tinh(v)[0], x0, method="Powell", options=dict(maxiter=14, xtol=1e-3, ftol=1e-3))
        if tot is None or o.fun < tot.fun: tot = o
    _, ra, d = tinh(tot.x); CAN[0], CAN[1] = V(*tot.x[:3]), V(*d)
    print("OM", MA, "phạt", round(tot.fun, 2), "chỗ", tot.x[:3].round(3), "hướng", d.round(2), "cách", round(tot.x[6], 2), {t: {x: round(q[x]) for x in ("lech", "van", "gap")} for t, q in ra.items()}, flush=True)
    for t, r in (("L", sau), ("R", truoc)):
        q = ra[t]; nam_can.cam(m, t, r, q["h"], d, q["n"], tuple(q["e"] - V_[t]), thu=True)
    m.can = np.array(CAN[0]), np.array(CAN[1])


def tan(m, rong, hong, nguc):
    """Đứng tấn nghiêng người, mặt trước quay sang trái ảnh. hong, nguc là góc xoay thêm của hông và ngực."""
    m.quay("MSTR-Hips", (0, 0, 1), hong); m.quay("MSTR-Hips", (0, 1, 0), -6)
    m.chi("FK-Thigh_Parent.R", "FK-Shin.R", V(-rong, .05, .092), V(-1, -.4, 0), "FK-Foot.R"); m.dinh("FK-Foot.R", Matrix.Rotation(rad(-80), 3, "Z"))
    m.chi("FK-Thigh_Parent.L", "FK-Shin.L", V(rong, -.06, .092), V(-.3, -1, 0), "FK-Foot.L"); m.dinh("FK-Foot.L", Matrix.Rotation(rad(-28), 3, "Z"))
    m.quay("FK-Spine", (0, 1, 0), -6); m.quay("FK-RibCage", (0, 1, 0), -8); m.quay("FK-Chest", (0, 0, 1), nguc)


def nhin_dich(m, xoay, cui=0):
    """Quay đầu về phía địch rồi liếc thẳng vào mặt địch. xoay là góc quay thêm so với ngực."""
    m.quay("FK-Neck", (0, 0, 1), xoay * .35); m.quay("FK-Head", (0, 0, 1), xoay * .65); m.quay("FK-Head", (0, 1, 0), 12 + cui)


def riu(m):
    """Rìu đá hai tay: cán gỗ quấn da, lưỡi đá đẽo to bản buộc chéo."""
    c, ax = np.array(CAN[0]), np.array(CAN[1]); a, b = c - ax * .26, c + ax * .92
    t = np.linspace(0, 1, 60)[:, None]
    td.ong_cong(a + (b - a) * t, .0185 + .0012 * np.sin(t[:, 0] * 40), "#6b4528", "go")
    ngang = ct.dv(np.cross(A(0, -1, 0), ax)); ngang = ngang if ngang[0] < 0 else -ngang  # lưỡi quay về phía địch
    day = np.cross(ax, ngang); dau = c + ax * .82
    R = np.stack([ngang, day, ax], 1)
    if np.linalg.det(R) < 0: R[:, 1] *= -1
    def luoi(P):
        x, y, z = P.T; rong = np.interp(x, [-.14, -.04, .06, .19, .22], [.050, .045, .060, .135, .120])
        n1 = nhieu(P, .022, 7); e = np.maximum(np.maximum(np.abs(z) - rong, np.abs(y) - .034 * np.clip((.225 - x) / .20, .05, 1)), np.maximum(x - .215 + 2.2 * z ** 2, -.14 - x)) + .0035 * n1
        canh = np.clip((x - .13) / .08, 0, 1)[:, None]; return e * .6, hx("#6f6b66") * (1 + .25 * n1)[:, None] * (1 - canh) + hx("#b9b2a6") * canh
    khoi(luoi, dau, (.24, .06, .16), .0034, "da_tang", R)
    for z0, z1, r, mau in ((-.12, .12, .0195, NAU2), (.26, .54, .0195, NAU2)):
        n = 260; g = np.linspace(0, 1, n); w = g * 6.2832 * (z1 - z0) / .0095
        td.ong_cong(c + ax * (z0 + (z1 - z0) * g)[:, None] + (ngang * np.cos(w)[:, None] + day * np.sin(w)[:, None]) * r, np.full(n, .0048), mau, "da_tron")
    for s in (1, -1):
        w = np.linspace(0, 6.2832, 70); td.ong_cong(dau + ngang * (.040 * np.sin(w))[:, None] + day * (.040 * np.cos(w))[:, None] + ax * (s * .050 * np.sin(w))[:, None], np.full(70, .0095), "#4a3222", "da_tron")


def _quan(c, ax, z0, z1, r, mau):
    n = 260; g = np.linspace(0, 1, n); w = g * 6.2832 * (z1 - z0) / .0095; R = truc(ax)
    td.ong_cong(c + ax * (z0 + (z1 - z0) * g)[:, None] + (R[:, 0] * np.cos(w)[:, None] + R[:, 1] * np.sin(w)[:, None]) * r, np.full(n, .0048), mau, "da_tron")


def bua(m):
    """Búa đá hai tay của thợ đá: đầu búa là tảng đá nguyên, buộc dây da chéo vào cán."""
    c, ax = np.array(CAN[0]), np.array(CAN[1]); t = np.linspace(0, 1, 60)[:, None]; a, b = c - ax * .30, c + ax * .98
    td.ong_cong(a + (b - a) * t, .0190 + .0012 * np.sin(t[:, 0] * 40), "#6b4528", "go")
    ngang = ct.dv(np.cross(A(0, -1, 0), ax)); day = np.cross(ax, ngang); R = np.stack([ngang, day, ax], 1); dau = c + ax * .84
    da_tang(dau, (.225, .115, .130), R, "#8d8a83", 31, False)
    _quan(c, ax, -.12, .12, .0205, NAU2); _quan(c, ax, .28, .54, .0205, NAU2)
    for sx in (-1, 1):
        w = np.linspace(0, 6.2832, 70); td.ong_cong(dau + ngang * (sx * .058 + .004 * np.sin(w * 2))[:, None] + day * (.128 * np.cos(w))[:, None] + ax * (.150 * np.sin(w))[:, None], np.full(70, .0095), "#4a3222", "da_tron")


def chuy(m):
    """Chuỳ gỗ của người thả bè: gốc cây thon về tay cầm, đầu cắm mảnh đá."""
    c, ax = np.array(CAN[0]), np.array(CAN[1]); R = truc(ax); goc = c + ax * .40
    def than(P):
        x, y, z = P.T; q = np.hypot(x, y); a = np.arctan2(y, x); n1, n2 = nhieu(P * A(1, 1, .3), .024, 6), nhieu(P, .09, 9)
        r = np.interp(z, [-.66, -.30, .0, .22, .50, .60], [.024, .0225, .032, .070, .100, .080]); k = np.clip((z - .05) / .15, 0, 1)
        soi_ = np.abs(np.sin(a * 11 + n2 * 2.5)); e = np.maximum(q - r - k * (.007 * soi_ + .006 * n1), np.maximum(z - .60, -.66 - z))
        return e * .5, (hx("#5e4430") * (.62 + .5 * k * soi_ + .25 * (1 - k))[:, None] * (1 + .2 * n1)[:, None]).clip(0, 1)
    khoi(than, goc, (.15, .15, .68), .0050, "da_tang", R)
    g = RS(8)
    for i in range(16):
        w = i * 2.4; z = .24 + .33 * (i / 15); o = R[:, 0] * math.cos(w) + R[:, 1] * math.sin(w); r = np.interp(z, [.22, .50, .60], [.070, .100, .080]); p = goc + ax * z + o * (r - .01)
        td.ong_cong(np.array([p, p + o * .04 + ax * .006, p + o * g.uniform(.075, .10) + ax * .02]), np.array([.020, .014, .001]), "#b9b2a6", "da_tang")
    for z in (.17, .22): _quan(goc, ax, z - .02, z + .02, np.interp(z, [.0, .22], [.036, .082]), "#4a3222")
    _quan(c, ax, -.12, .12, .0245, NAU2); _quan(c, ax, .27, .46, .034, NAU2)


th.dang = tn.dang = sys.modules["__main__"]

def dao_cu():
    """Phiến đá có đai đồng, hoặc viên ngọc trên bệ đá nứt. Trả về đủ thứ khung chụp cần."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    class M: pass
    m = M(); m.s = bpy.context.scene; vat(m)
    DONG = "#b98a45"
    if MA == "phien_da":
        def f(P):
            x, y, z = P.T; n1, n2, n3 = nhieu(P, .16, 3), nhieu(P, .045, 5), nhieu(P * A(1, 1, 2.4), .30, 8)
            ria = .034 * n1 + .014 * n2 + .02 * n3; e = np.maximum(np.maximum(np.abs(x) - 1.42 - .05 * n3, np.abs(y) - .26 - .02 * n3), np.abs(z) - .085) + ria
            nut_ = np.abs(nhieu(P * A(1, 1, .5), .21, 12)); k = np.clip(1 - nut_ / .035, 0, 1) * (z < .10); e = e + .022 * k
            v = 1 + .22 * n1 + .16 * n2; return e * .55, (hx("#77716a") * v[:, None] * (1 - .6 * k[:, None])).clip(0, 1)
        khoi(f, A(0, 0, 0), (1.55, .36, .20), .011, "da_tang")
        for x in (-1.02, -.40, .40, 1.02):  # đai da và đinh xương
            w = np.linspace(0, 6.2832, 90); q = np.c_[0 * w + x, .29 * np.sign(np.cos(w)) * np.abs(np.cos(w)) ** .35, .108 * np.sign(np.sin(w)) * np.abs(np.sin(w)) ** .35]
            for dx in (-.030, -.010, .010, .030): td.ong_cong(q + A(dx, 0, 0), np.full(90, .0125), "#4a3020", "da_tron")
        for x in np.linspace(-.27, .27, 5): khoi(cau([0, 0, 0], [.028, .028, .018], DONG), A(x, -.272, 0), .04, .003, "xuong", truc(A(0, -1, 0)))
    else:
        g_ = bpy.data.materials.new("ngoc"); td.VL["sang"] = g_; b = g_.node_tree.nodes["Principled BSDF"]
        for ten, v in (("Base Color", (.16, .62, .72, 1)), ("Roughness", .12), ("Coat Weight", 1.), ("Emission Color", (.10, .75, 1, 1)), ("Emission Strength", .32), ("Subsurface Weight", .3)): b.inputs[ten].default_value = v
        khoi(lambda P: (lambda r, n: ((r - .150) * .8, hx("#8ff2ff") * (.45 + .55 * np.clip(n, -.4, 1))[:, None]))(np.linalg.norm(P, axis=1), np.sin(P[:, 0] * 30 + 6 * nhieu(P, .10, 4))), A(0, 0, .30), .17, .004, "sang")
        g = RS(4)  # vuốt đá ôm lấy viên ngọc
        for i in range(7):
            a = i / 7 * 6.2832 + .3; o = A(math.cos(a), math.sin(a), 0); h = g.uniform(.19, .30)
            td.ong_cong(td.cong(np.array([o * .10 + A(0, 0, .02), o * .19 + A(0, 0, .10), o * .185 + A(0, 0, .22), o * .13 + A(0, 0, .16 + h)]), 30), np.linspace(.042, .004, 30), "#3c3a40", "go")
        khoi(lambda P: (lambda n: (np.maximum(np.hypot(P[:, 0], P[:, 1]) - .24 - .05 * n, np.abs(P[:, 2]) - .05) * .6 + .006 * n, hx("#5d5852") * (1 + .3 * n)[:, None]))(nhieu(P, .07, 2)), A(0, 0, .03), (.33, .33, .09), .006, "da_tang")
    return dict(m=m)


if MA in ("phien_da", "ngoc"):
    dung = dao_cu
elif MA == "thach_kien":
    sua(tn, "do_thach_kien", ("m.doi(", "m.nhin(", """
m.doi((0, .02, -.14)); dang.tan(m, .40, -56, 6)
dang.CAN[:] = V(.17, -.315, 1.00), V(-.86, -.22, .44).normalized()
dang.om(m, 0.0245, 0.0245)
dang.nhin_dich(m, -62)
for k, v in {'EyebrowsDown': 1., 'EyebrowsIn': .55, 'LipsDown': .4, 'LipsWide': .7, 'JawOpen': .12, 'CheekRaise': .45, 'Eyelid_Upper_CloseOpen': .50, 'Eyelid_Lower_CloseOpen': .42}.items(): m.hanh(k, v)
hd = m.cho('MSTR-Eye.L'); m.nhin(V(-6, -1.6, hd.z)); m.xong(); an(m, 'hair_base', 'pants'); d = Do(m); TIM = '#4b3a86'; son(m.o('shirt'), hx('#6f6253'), VL['vai']); chan_tay(m, '#4c3e33', '#33271f', .33, '#4a382b', .004); giau_chan(m)
"""), ("# búa đá", "for sx in (-1, 1)", "dang.bua(m)"))
    dung = tn.do_thach_kien
elif MA == "cu_moc":
    sua(tn, "bui_cu_moc", ("m.doi(", "m.nhin(", """
m.doi((0, .02, -.14)); dang.tan(m, .42, -54, 6)
dang.CAN[:] = V(.18, -.325, .93), V(-.86, -.24, .40).normalized()
dang.om(m, 0.0275, 0.036)
dang.nhin_dich(m, -62)
for k, v in {'JawOpen': .26, 'LipsWide': .85, 'LipsDown': .3, 'Lip_Upper_RollIn': .5, 'Lip_Lower_RollIn': .4, 'EyebrowsDown': 1., 'EyebrowsIn': .45, 'CheekRaise': .45, 'Eyelid_Upper_CloseOpen': .56, 'Eyelid_Lower_CloseOpen': .46}.items(): m.hanh(k, v)
hd = m.cho('MSTR-Eye.L'); m.nhin(V(-6, -1.6, hd.z)); m.xong(); an(m, 'pants', 'hair_base'); d = Do(m); REU, VO = '#4f6a3a', '#5e4430'
"""), ("# khúc gỗ vác vai", "return", "dang.chuy(m); return dict(m=m, D=d.D, C=d.C, H=d.H)"))
    dung = tn.bui_cu_moc
elif MA == "phi_van":
    sua(th, "ma_phi_van", ("m.p['MSTR-Hips'].location", "m.nhin(", """
m.p['MSTR-Hips'].location = (-.03, 0, -.13); m.cap(); m.quay('MSTR-Hips', (0, 0, 1), -52); m.quay('MSTR-Hips', (0, 1, 0), -8)
m.chi('FK-Thigh_Parent.R', 'FK-Shin.R', V(-.36, .06, .092), V(-1, -.5, 0), 'FK-Foot.R'); m.dinh('FK-Foot.R', Matrix.Rotation(rad(-72), 3, 'Z')); m.chi('FK-Thigh_Parent.L', 'FK-Shin.L', V(.36, -.08, .092), V(-.2, -1, 0), 'FK-Foot.L'); m.dinh('FK-Foot.L', Matrix.Rotation(rad(-12), 3, 'Z'))
m.quay('FK-Spine', (0, 1, 0), -7); m.quay('FK-RibCage', (0, 1, 0), -10); m.quay('FK-Chest', (0, 0, 1), 8)
dang.CAN[:] = V(.10, -.225, 1.06), V(-.82, -.36, .56).normalized()
dang.om(m, 0.017, 0.017, .17)
dang.nhin_dich(m, -62)
m.bien('ACT-Lips_Corner.', loc=((0, .005, -.006), (0, .005, -.006))); m.bien('ACT-Eyelid_Lower.', loc=(0, .005, 0)); m.bien('ACT-Eyelid_Upper.', loc=(0, -.0040, 0)); m.bien('MSTR-Eyebrow.', loc=((0, -.008, 0), (0, -.008, 0)), xoay=((0, 0, 18), (0, 0, -18)), co=(1, .85, 1)); m.nhin(V(-6, -1.6, 1.42), (0, 0))
"""))
    thay(th, "giao", ("a = c - d * (c[2] / d[2])", "a = c - d * .55"), ("(.48, .60, DO)", "(.58, .67, DO)"), ("(-.09, .10, NAU2)", "(.28, .47, NAU2)"), ("g.uniform(.455, .485, n)", "g.uniform(.555, .585, n)"), ("A(.7, .3, -.35), .15,", "A(.25, .2, -1), .10,"))
    dung = th.ma_phi_van
else:
    sua(tn, "le_hai_trieu", ("m.doi(", "m.nhin(", """
m.doi((-.02, 0, -.15)); m.quay('MSTR-Hips', (0, 0, 1), -50); m.quay('MSTR-Hips', (0, 1, 0), -6)
m.chi('FK-Thigh_Parent.R', 'FK-Shin.R', V(-.40, .06, .092), V(-1, -.5, 0), 'FK-Foot.R'); m.dinh('FK-Foot.R', Matrix.Rotation(rad(-72), 3, 'Z')); m.chi('FK-Thigh_Parent.L', 'FK-Shin.L', V(.40, -.08, .092), V(-.2, -1, 0), 'FK-Foot.L'); m.dinh('FK-Foot.L', Matrix.Rotation(rad(-12), 3, 'Z'))
m.quay('FK-Spine', (0, 1, 0), -7); m.quay('FK-RibCage', (0, 1, 0), -10); m.quay('FK-Chest', (0, 0, 1), 10)
dang.CAN[:] = V(.13, -.325, .99), V(-.80, -.22, .52).normalized()
dang.om(m, 0.0235, 0.0235, .21)
dang.nhin_dich(m, -62)
for k, v in {'JawOpen': .50, 'LipsWide': .45, 'LipsDown': .45, 'Lip_Upper_RollIn': .3, 'Lip_Lower_RollIn': .3, 'EyebrowsDown': 1., 'EyebrowsIn': .5, 'CheekRaise': .75, 'Eyelid_Upper_CloseOpen': .46, 'Eyelid_Lower_CloseOpen': .44}.items(): m.hanh(k, v)
hd = m.cho('MSTR-Eye.L'); m.nhin(V(-6, -1.6, hd.z), 0); m.xong(); an(m, 'hair_base', 'pants'); d = Do(m); BIEN, SAM, KEM = '#23708f', '#1c3f5c', '#cfc2a6'
"""), ("# đèn vỏ sò", "return", "dang.riu(m); return dict(m=m, D=d.D, C=d.C, H=d.H)"))
    dung = tn.le_hai_trieu

d = dung()
m = d["m"]
s = m.s
if MA == "phi_van":  # áo trong đỏ phủ kín ngực dưới cổ lông, không để da lòi qua khi xoay người
    t = m.o("top"); print("TOP", t.name, t.hide_render, [q.type for q in t.modifiers]); q = t.modifiers.new("phong", "DISPLACE"); q.strength, q.mid_level = .010, 0
th.canh(m, CAO, CAO)
for o in list(bpy.data.objects):
    if o.type == "LIGHT":
        bpy.data.objects.remove(o)
w = s.world.node_tree.nodes["Background"]
w.inputs[0].default_value = (.42, .52, .80, 1)
w.inputs[1].default_value = .16


def den(p, nhin, e, z, k):
    l = bpy.data.lights.new("l", "AREA"); l.energy = e; l.size = z; l.color = k
    o = bpy.data.objects.new("l", l); s.collection.objects.link(o); o.location = p
    o.rotation_euler = (V(*nhin) - V(*p)).to_track_quat("-Z", "Y").to_euler()


den((-1.9, -2.4, 3.0), (0, 0, 1.2), 210, .28, (1, .86, .68))   # nắng xiên gắt
den((2.2, 1.7, 2.0), (0, 0, 1.2), 300, .5, (1, .52, .20))      # lửa sau phải
den((-2.2, 1.7, 1.8), (0, 0, 1.2), 190, .5, (1, .60, .28))     # lửa sau trái
den((.2, -1.8, .1), (0, 0, 1.0), 9, 1.4, (1, .45, .2))         # hắt đất
for M in bpy.data.materials:  # bớt bóng nhựa
    for b in M.node_tree.nodes if M.node_tree else ():
        if b.type == "BSDF_PRINCIPLED" and "eye" not in M.name.lower() and "toc" not in M.name:
            for ten, f in (("Specular IOR Level", lambda v: v * .5), ("Roughness", lambda v: max(v, .55)), ("Coat Weight", lambda v: v * .2), ("Subsurface Weight", lambda v: v * .5)):
                i = b.inputs[ten]
                if not i.links:
                    i.default_value = f(i.default_value)
if RA.endswith(".blend"):  # cất tướng đã dựng, để canh_chung.py đặt cả bốn người vào một cảnh
    for o in list(bpy.data.objects):
        if o.type in ("LIGHT", "CAMERA"):
            bpy.data.objects.remove(o)
    an_ = set()
    def duyet(c, an):
        an = an or c.hide_render
        for o in c.objects:
            if an or o.hide_render: an_.add(o)
        for x in c.children: duyet(x, an)
    duyet(s.collection, False)
    giu = [o for o in bpy.data.objects if o not in an_ and o.type in ("MESH", "CURVE", "CURVES") and s in o.users_scene]
    for o in giu:  # xem trên màn hình giống hệt lúc chụp, rồi đóng cứng, bỏ bộ xương
        o.hide_viewport = False; o.hide_set(False)
        for q in o.modifiers:
            q.show_viewport = q.show_render
            if q.type == "SUBSURF": q.levels = q.render_levels
    bpy.context.view_layer.update(); cay = bpy.context.evaluated_depsgraph_get(); cung = []
    for o in giu:
        e = o.evaluated_get(cay)
        if o.type == "CURVES" and not o.modifiers: d_ = o.data.copy()
        else: d_ = bpy.data.meshes.new_from_object(e, preserve_all_data_layers=True, depsgraph=cay)
        moi = bpy.data.objects.new("k_" + o.name, d_); moi.matrix_world = e.matrix_world.copy(); cung.append(moi)
        for i_, z_ in enumerate(o.material_slots):
            if z_.link == "OBJECT" and i_ < len(moi.material_slots): moi.material_slots[i_].link = "OBJECT"; moi.material_slots[i_].material = z_.material
        print("K", o.name, o.type, len(o.modifiers), len(getattr(d_, "vertices", ())))
    for a_ in bpy.data.images:
        if a_.has_data and not a_.packed_file: a_.pack()
    bpy.data.libraries.write(RA, set(cung), compress=False)
    sys.exit()
s.view_settings.view_transform = "AgX"
s.view_settings.look = "AgX - Medium High Contrast"
s.view_settings.exposure = 0
# Khung ngang bằng khung cao, 2.3 mét mỗi chiều, chân ở mép dưới.
k = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", k); s.collection.objects.link(co); s.camera = co
k.sensor_height = 36; k.sensor_fit = "VERTICAL"; KH = {'phien_da': 3.1, 'ngoc': .72}.get(MA, 2.3)
g = V(0, -1, .02).normalized() * 6
g = V(0, -1, .16).normalized() * 6 if MA in ('phien_da', 'ngoc') else g
co.location = V(0, 0, {'phien_da': 0, 'ngoc': .27}.get(MA, KH / 2 - .05)) + g; k.lens = 36 * 6 / KH; co.rotation_euler = (-g).to_track_quat("-Z", "Y").to_euler()
s.cycles.samples = MAU; s.render.resolution_x = s.render.resolution_y = CAO
i = s.render.image_settings; i.media_type = "IMAGE"; i.file_format = "PNG"; i.color_mode = "RGBA"
s.render.filepath = RA
bpy.ops.render.render(write_still=True)
