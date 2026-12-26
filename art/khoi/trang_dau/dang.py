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
from tuong_nam import *

rad = math.radians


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


def _nam_tay(m, t):
    """Tâm lỗ nắm tay và hướng xuyên qua lỗ, về phía ngón cái."""
    q = {n: [m.p[f"FK-{n}{j}.{t}"].matrix.translation for j in (1, 2, 3)] + [m.p[f"FK-{n}3.{t}"].matrix @ V(0, m.p[f"FK-{n}3.{t}"].bone.length, 0)] for n in ("Index", "Middle", "Ring", "Pinky")}
    tam = sum((sum(v, V(0, 0, 0)) / 4 for v in q.values()), V(0, 0, 0)) / 4
    return tam, (sum((q["Index"][j] - q["Pinky"][j] for j in range(3)), V(0, 0, 0))).normalized()


def cam(m, t, doan, f, cuc, do=(70, 74, 78, 80)):
    """Tay t nắm cán ở cách điểm gốc một đoạn. f là hướng ngón tay, cuc là phía khuỷu tay. Chỉnh dần tới khi cán lọt đúng lỗ nắm."""
    s = 1 if t == "L" else -1
    p, d = V(*CAN[0]) + V(*CAN[1]) * doan, V(*CAN[1])
    f = V(*f)
    m.nam(t, do, (0, 28, 34))
    w = p - (f - d * f.dot(d)).normalized() * .07
    R = he((s, 0, 0), (0, -1, 0), f - d * f.dot(d), d)
    for _ in range(7):
        m.chi("FK-Upperarm_Parent." + t, "FK-Forearm." + t, w, V(*cuc), "FK-Hand." + t)
        m.dinh("FK-Hand." + t, R)
        tam, h = _nam_tay(m, t)
        R = h.rotation_difference(d).to_matrix() @ R
        w = w + (p - tam)
    m.dinh("FK-Hand." + t, R)
    tam, h = _nam_tay(m, t)
    lech = tam - p
    print("CAM", MA, t, "lệch mm", round((lech - d * lech.dot(d)).length * 1000, 1), "góc", round(math.degrees(h.angle(d)), 1))


def ngua(m, t):
    """Bàn tay ngửa đỡ vật nặng trên đầu, ngón chĩa ra sau."""
    s = 1 if t == "L" else -1
    m.dinh("FK-Hand." + t, he((s, 0, 0), (0, 0, -1), (.45 * s, .85, .12), (0, -.12, 1)))


def do_da(m, ha, chan, tay, nghieng):
    """Đứng tấn, hai tay giơ quá đầu chống phiến đá."""
    m.doi((0, .02, -ha))
    for s, t in ((1, "L"), (-1, "R")):
        m.chi("FK-Thigh_Parent." + t, "FK-Shin." + t, V(chan * s, -.03 * s, .092), V(1.1 * s, -1, 0), "FK-Foot." + t)
        m.dinh("FK-Foot." + t, Matrix.Rotation(rad(38 * s), 3, "Z"))
    m.quay("FK-Spine", (1, 0, 0), 5); m.quay("FK-RibCage", (1, 0, 0), 5)
    m.quay("FK-Chest", (0, 1, 0), nghieng)
    for s, t in ((1, "L"), (-1, "R")):
        m.chi("FK-Upperarm_Parent." + t, "FK-Forearm." + t, V((tay + .02 * s) * s, -.08, 1.93 - ha), V(1 * s, -.55, -.1), "FK-Hand." + t)
        ngua(m, t); m.nam(t, (14, 12, 12, 16), (0, 8, 10), 7)
    m.quay("FK-Neck", (1, 0, 0), 10)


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
dang.do_da(m, .15, .31, .34, 0); m.quay('FK-Head', (1, 0, 0), 4); m.quay('FK-Head', (0, 0, 1), 16)
for k, v in {'EyebrowsDown': 1., 'EyebrowsIn': .55, 'LipsDown': .4, 'LipsWide': .7, 'JawOpen': .12, 'CheekRaise': .45, 'Eyelid_Upper_CloseOpen': .50, 'Eyelid_Lower_CloseOpen': .42}.items(): m.hanh(k, v)
hd = m.cho('MSTR-Eye.L'); m.nhin(V(2.2, -6, hd.z + .5)); m.xong(); an(m, 'hair_base', 'pants'); d = Do(m); TIM = '#4b3a86'; son(m.o('shirt'), hx('#6f6253'), VL['vai']); chan_tay(m, '#4c3e33', '#33271f', .33, '#4a382b', .004); giau_chan(m)
"""), ("# búa đá", "for sx in (-1, 1)", ""))
    dung = tn.do_thach_kien
elif MA == "cu_moc":
    sua(tn, "bui_cu_moc", ("m.doi(", "m.nhin(", """
dang.do_da(m, .17, .34, .37, 0); m.quay('FK-Head', (1, 0, 0), 4); m.quay('FK-Head', (0, 0, 1), -16)
for k, v in {'JawOpen': .26, 'LipsWide': .85, 'LipsDown': .3, 'Lip_Upper_RollIn': .5, 'Lip_Lower_RollIn': .4, 'EyebrowsDown': 1., 'EyebrowsIn': .45, 'CheekRaise': .45, 'Eyelid_Upper_CloseOpen': .56, 'Eyelid_Lower_CloseOpen': .46}.items(): m.hanh(k, v)
hd = m.cho('MSTR-Eye.L'); m.nhin(V(-2.2, -6, hd.z + .5)); m.xong(); an(m, 'pants', 'hair_base'); d = Do(m); REU, VO = '#4f6a3a', '#5e4430'
"""), ("# khúc gỗ vác vai", "return", "return dict(m=m, D=d.D, C=d.C, H=d.H)"))
    dung = tn.bui_cu_moc
elif MA == "phi_van":
    sua(th, "ma_phi_van", ("m.p['MSTR-Hips'].location", "m.nhin(", """
m.p['MSTR-Hips'].location = (-.03, 0, -.13); m.cap(); m.quay('MSTR-Hips', (0, 0, 1), -52); m.quay('MSTR-Hips', (0, 1, 0), -8)
m.chi('FK-Thigh_Parent.R', 'FK-Shin.R', V(-.36, .06, .092), V(-1, -.5, 0), 'FK-Foot.R'); m.dinh('FK-Foot.R', Matrix.Rotation(rad(-72), 3, 'Z')); m.chi('FK-Thigh_Parent.L', 'FK-Shin.L', V(.36, -.08, .092), V(-.2, -1, 0), 'FK-Foot.L'); m.dinh('FK-Foot.L', Matrix.Rotation(rad(-12), 3, 'Z'))
m.quay('FK-Spine', (0, 1, 0), -7); m.quay('FK-RibCage', (0, 1, 0), -10); m.quay('FK-Chest', (0, 0, 1), 8)
dang.CAN[:] = V(.10, -.225, 1.02), V(-.82, -.36, .40).normalized()
dang.cam(m, 'L', 0, (-.55, .7, .1), (.9, -.3, -.5)); dang.cam(m, 'R', .37, (-.5, -.75, .1), (-.4, -.3, -1))
m.quay('FK-Head', (0, 0, 1), 4); m.quay('FK-Head', (0, 1, 0), 15)
m.bien('ACT-Lips_Corner.', loc=((0, .005, -.006), (0, .005, -.006))); m.bien('ACT-Eyelid_Lower.', loc=(0, .005, 0)); m.bien('ACT-Eyelid_Upper.', loc=(0, -.0040, 0)); m.bien('MSTR-Eyebrow.', loc=((0, -.008, 0), (0, -.008, 0)), xoay=((0, 0, 18), (0, 0, -18)), co=(1, .85, 1)); m.nhin(V(-2.3, -6, 1.25), (0, 0))
"""))
    thay(th, "giao", ("c = np.mean(q, 0)", "c = np.array(dang.CAN[0])"), ("d = k('DEF-Index2.R') - k('DEF-Pinky2.R'); d = d / np.linalg.norm(d); d = d * .3 + A(.02, 0, 1) * .7;", "d = np.array(dang.CAN[1]);"), ("a = c - d * (c[2] / d[2])", "a = c - d * .55"), ("(.48, .60, DO)", "(.58, .67, DO)"), ("(-.09, .10, NAU2)", "(.28, .47, NAU2)"), ("g.uniform(.455, .485, n)", "g.uniform(.555, .585, n)"), ("A(.7, .3, -.35), .15,", "A(.25, .2, -1), .10,"))
    dung = th.ma_phi_van
else:
    sua(tn, "le_hai_trieu", ("m.doi(", "m.nhin(", """
m.doi((-.02, 0, -.15)); m.quay('MSTR-Hips', (0, 0, 1), -50); m.quay('MSTR-Hips', (0, 1, 0), -6)
m.chi('FK-Thigh_Parent.R', 'FK-Shin.R', V(-.40, .06, .092), V(-1, -.5, 0), 'FK-Foot.R'); m.dinh('FK-Foot.R', Matrix.Rotation(rad(-72), 3, 'Z')); m.chi('FK-Thigh_Parent.L', 'FK-Shin.L', V(.40, -.08, .092), V(-.2, -1, 0), 'FK-Foot.L'); m.dinh('FK-Foot.L', Matrix.Rotation(rad(-12), 3, 'Z'))
m.quay('FK-Spine', (0, 1, 0), -7); m.quay('FK-RibCage', (0, 1, 0), -10); m.quay('FK-Chest', (0, 0, 1), 10)
dang.CAN[:] = V(.13, -.325, 1.06), V(-.78, -.17, .60).normalized()
dang.cam(m, 'L', 0, (-.55, .7, .1), (.9, -.3, -.5), (62, 66, 70, 72)); dang.cam(m, 'R', .40, (-.5, -.75, .1), (-.4, -.3, -1), (62, 66, 70, 72))
m.quay('FK-Head', (0, 0, 1), 6); m.quay('FK-Head', (0, 1, 0), 15)
for k, v in {'JawOpen': .50, 'LipsWide': .45, 'LipsDown': .45, 'Lip_Upper_RollIn': .3, 'Lip_Lower_RollIn': .3, 'EyebrowsDown': 1., 'EyebrowsIn': .5, 'CheekRaise': .75, 'Eyelid_Upper_CloseOpen': .46, 'Eyelid_Lower_CloseOpen': .44}.items(): m.hanh(k, v)
hd = m.cho('MSTR-Eye.L'); m.nhin(V(-2.4, -6, hd.z - .1), 0); m.xong(); an(m, 'hair_base', 'pants'); d = Do(m); BIEN, SAM, KEM = '#23708f', '#1c3f5c', '#cfc2a6'
"""), ("# đèn vỏ sò", "return", "dang.riu(m); return dict(m=m, D=d.D, C=d.C, H=d.H)"))
    dung = tn.le_hai_trieu

d = dung()
m = d["m"]
s = m.s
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
