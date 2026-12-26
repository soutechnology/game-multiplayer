"""Các tướng nữ dựng trên mẫu Rain (CC-BY, Blender Foundation)."""
import tuong_hoa_si as th
from tuong_hoa_si import *
import tuong_nam as tn
from tuong_nam import Do, voc, khuon, bam, bang_tran, vo_dau, da_tang, vat_la, la, mo, chum_long
def nu(da=None, nhan_da=(1.30, 1.06, .96), sang=1.22, mat_=('#5a2c08', '#d98a1e', '#ffd36a'), toc_=(.49, 1.5, 1.35, (1.25, .82, .62)), may=('#2b150c', '#3d2012', '#221009'), moi='#c4564a', do=.55, vach=None, khuonf=None, mi=.0088, bo=('hair_ponytail', 'hairband', 'jeans', 'scarf', 'shoes'), gia=0., vocf=None, moi_x=.034, da_=None, co=1.10):
    m = Mau(os.environ.get('RAIN', '/tmp/oga/rain.blend'), 'rain'); vat(m); th.VL['la'] = vat_la(); vocf and voc(m, vocf, 'body', 'top', 'head'); manh.mat_du(m, co); thu = manh.mat_nho(m); manh.dau_nho(m); khuonf and voc(m, lambda P: khuonf(P + A(0, .007, .1485)) - A(0, .007, .1485), 'head', 'eyebrows'); da_mat(m, nhan_da, sang, vach, nen=da); an(m, 'body_nomask', *bo); m.hien(m.o('body')); ct.mat_sau(m, mat_, .0150 * thu); ct.da_ky(m, moi=((0, 1.389), (moi_x, .0125)), do=do, mau_moi=moi, gia=gia, mat_=(.047, 1.474)); manh.da(m, **(da_ or {})); toc_ and nhuom(bpy.data.materials['MAT-rain.hair'], *toc_); m.xong = lambda: (ct.long_mi(m, '#0a0504', dai=mi), ct.long_may(m, may)); nghi_(m.o('top')); return m
def chan_tay_nu(m, quan='#7b5a3d', ung=NAU2, cao=.335, bao=NAU, vat_q='da', le=0.):
    for s in (1, -1):
        q = m.vo('quan', lambda c: c.x * s > -.02 and .05 < c.z < .98 and abs(c.x) < .25, [(V(0, 0, .95), V(0, 0, 1)), (V(0, 0, .16), V(0, 0, -1)), (V(-.001 * s, 0, 0), V(-s, 0, 0))], .002, .006 + le, 6); son(q, hx(quan), VL[vat_q]); q.data.attributes['mep'].data.foreach_set('value', np.zeros(len(q.data.vertices)))
        q = m.vo('ung', lambda c: c.x * s > 0 and c.z < cao + .11 and abs(c.x) < .25, [(V(0, 0, cao), V(0, .12, 1))], .006, .013, 6); son(q, hx(ung), VL['ung']); q = m.vo('de', lambda c: c.x * s > 0 and c.z < .1 and abs(c.x) < .25, [(V(0, 0, .024), V(0, 0, 1))], .010, .019, 3); son(q, hx('#3b2415'), VL['da'])
        if bao: q = m.vo('bao_tay', lambda c: .30 < c.x * s < .56, [(V(.375 * s, 0, 0), V(-s, 0, 0)), (V(.508 * s, 0, 0), V(s, 0, 0))], .005, .009, 6); son(q, hx(bao), VL['da'])
def lua_chay(p, cao, g, n=13):
    """Ngọn lửa: nhiều lưỡi tự phát sáng, gốc vàng trắng, ngọn đỏ cam."""
    s = vl._Cay(f'lua_{len(bpy.data.materials)}'); e = s.nut('Emission', {'Color': s.tt('Col'), 'Strength': 1.25}); s.t.links.new(e.outputs[0], next(x for x in s.t.nodes if x.type == 'OUTPUT_MATERIAL').inputs[0]); L = []
    for i in range(n): a = i / n * 6.283 * 2.4; r = cao * .16 * (i % 3) / 2; h = cao * (1 - .22 * (i % 3)) * g.uniform(.75, 1.05); o = A(math.cos(a), math.sin(a), 0) * r; w = g.uniform(-1, 1, 2) * cao * .10; L.append(lon([p + o * .8, p + o * 1.3 + A(0, 0, h * .25), p + o * 1.0 + A(w[0], 0, h * .55), p + o * .6 + A(-w[0] * .8 + .03 * cao, w[1], h * .8), p + o * .4 + A(w[0] + .10 * cao, 0, h * 1.05)], cao * g.uniform(.10, .15), 3, ('#ffc02a', '#f03a08'), i, .75, .8, 30, 14))
    for _ in range(n): DUONG.pop()
    dan('lua_chay', L, s.m); l = bpy.data.lights.new('lua', 'POINT'); l.energy = 5; l.color = (1, .52, .16); l.shadow_soft_size = .05; o = bpy.data.objects.new('lua', l); o.location = Vector(p + A(0, -.02, cao * .5)); bpy.context.scene.collection.objects.link(o)
def bat(p, r, mau='#6a5a4c', day_=True):
    """Bát đá đựng lửa, miệng khoét, có than hồng."""
    f0 = cau([0, 0, 0], [r, r, r * .72], mau); rong = cau([0, 0, r * .12], [r * .84, r * .84, r * .62], '#2a1c14')
    def f(P): d, c = f0(P); e, _ = rong(P); d = np.maximum(d, P[:, 2] - r * .10); t = -e; k = (t > d)[:, None]; d = np.maximum(d, t) + .0018 * nhieu(P, .02, 4); n1 = nhieu(P, .03, 9); vg = (np.abs(P[:, 2] + r * .22 + .10 * r * np.sin(np.arctan2(P[:, 1], P[:, 0]) * 9)) < r * .055)[:, None]; c = np.where(vg, hx('#e9b23c'), c * (1 + .3 * np.clip(n1, -1, 1))[:, None]); return d * .8, np.where(k, hx('#3a2014'), c).clip(0, 1)
    khoi(f, p, (r * 1.08, r * 1.08, r * .8), r / 30, 'da_tang')
def sa_nhuoc_lan():
    """Người giữ lửa sa mạc: da nâu, mắt ngọc, khăn trùm vàng viền xếp nếp, kính xương, hai bát lửa."""
    m = nu('#a4643f', (1, 1, 1), 1.0, ('#0a3b34', '#1fae93', '#b6ffe6'), (.5, .35, .30, (1, .9, .85)), ('#150d09', '#22150e', '#0e0806'), '#8e2f3a', .7, khuonf=khuon(.90, .86, .0, .004, .003, .004), mi=.0078); g = RS(31); rad = math.radians
    m.p['MSTR-Hips'].location = (.03, 0, -.012); m.cap(); m.quay('MSTR-Hips', (0, 1, 0), 6); m.quay('MSTR-Hips', (0, 0, 1), 16)
    m.chi('FK-Thigh_Parent.L', 'FK-Shin.L', V(.095, .050, .092), V(.25, -1, 0), 'FK-Foot.L'); m.dinh('FK-Foot.L', Matrix.Rotation(rad(34), 3, 'Z')); m.chi('FK-Thigh_Parent.R', 'FK-Shin.R', V(-.115, -.130, .092), V(-.05, -1, 0), 'FK-Foot.R'); m.dinh('FK-Foot.R', Matrix.Rotation(rad(2), 3, 'Z'))
    m.quay('FK-Spine', (0, 1, 0), -7); m.quay('FK-RibCage', (0, 1, 0), -5); m.quay('FK-RibCage', (1, 0, 0), -5); m.quay('FK-Chest', (0, 0, 1), -16); m.quay('FK-Chest', (0, 1, 0), 4)
    m.chi('FK-Upperarm_Parent.L', 'FK-Forearm.L', V(.36, -.20, 1.33), V(.75, .2, -1), 'FK-Hand.L'); m.dinh('FK-Hand.L', he((1, 0, 0), (0, 0, -1), (.62, -.62, .30), (-.05, .05, 1))); m.chi('FK-Upperarm_Parent.R', 'FK-Forearm.R', V(-.36, -.19, 1.00), V(-1, .6, -.2), 'FK-Hand.R'); m.dinh('FK-Hand.R', he((-1, 0, 0), (0, 0, -1), (-.50, -.80, .05), (.1, 0, 1)))
    m.nam('L', (22, 22, 24, 26), (0, 5, 10), 3); m.nam('R', (22, 22, 24, 26), (0, 5, 10), 3); m.quay('FK-Neck', (0, 1, 0), 3); m.quay('FK-Head', (0, 0, 1), 10); m.quay('FK-Head', (0, 1, 0), 7); m.quay('FK-Head', (1, 0, 0), -6)
    m.bien('ACT-Lips_Corner.', loc=((0, .002, .001), (0, .012, .007))); m.bien('ACT-Eyelid_Upper.', loc=(0, -.0052, 0)); m.bien('ACT-Eyelid_Lower.', loc=(0, .006, 0)); m.bien('MSTR-Eyebrow.', loc=((0, -.006, 0), (0, .001, 0)), xoay=((0, 0, 17), (0, 0, -17)), co=(1, .75, 1)); m.nhin(V(-.35, -6, 1.52), (.07, .10)); m.xong(); d = Do(m)
    VANG, VANG2, GACH = '#e2a324', '#c17f16', '#9a3b1c'; son(m.o('top'), hx(GACH), VL['vai']); chan_tay_nu(m, '#d8c39a', '#7a4d2c', .24, None, 'vai', .006); cat_chan(m); TOP = ('GEO-rain-top',)
    d.that_lung(.985, .075, VANG2, .010, TOP)
    d.ta(-1.5708 - .75, 1.5, .62, .10, VANG, VL['vai'], .018, son_=.022, gio=(.05, 0, 0), nu=36, nv=40); d.ta(1.5708, 2.9, .66, .13, VANG, VL['vai'], .018, son_=.030, gio=(.10, .06, 0), nu=60, nv=40); d.ta(-1.5708 + .25, .55, .50, .11, GACH, VL['vai'], .034, nhon=.15, gio=(.03, 0, 0)); d.khoa(.032, -1.5708 + .1)
    # vải quấn cẳng tay, vòng xương
    for s in (1, -1):
        for i, x in enumerate(np.linspace(.36, .50, 7)): q = m.vo('bang_tay', lambda c: .30 < c.x * s < .56, [(V((x - .012) * s, 0, 0), V(-s, 0, .25)), (V((x + .012) * s, 0, 0), V(s, 0, -.25))], .0035, .005 + .002 * (i % 2), 3); son(q, hx(('#e9dcc0', '#dccaa4')[i % 2]), VL['vai']); q.data.attributes['mep'].data.foreach_set('value', np.zeros(len(q.data.vertices)))
        q = m.vo('vong_tay', lambda c: .12 < c.x * s < .32, [(V(.215 * s, 0, 0), V(-s, 0, 0)), (V(.238 * s, 0, 0), V(s, 0, 0))], .007, .006, 4); son(q, hx('#efe3c6'), td.vat_lieu('xuong'))
    # tóc đen buộc bím trước vai
    L = []; g0 = d.D(-.085, -.020, 1.44); v_ = [g0, d.D(-.115, -.045, 1.38), d.C(-.105, -.115, 1.24), d.C(-.095, -.145, 1.12), d.C(-.085, -.140, 1.03)]; q = td.cong(np.array(v_), 100); t = np.linspace(0, 1, 100)
    for k in range(3): ph = t * 34 + k * 2.094; R_ = .013 * np.minimum(1, (1 - t) * 6) * (1 - .3 * t); L.append(lon((q + np.c_[np.cos(ph) * R_, -np.sin(2 * ph) * R_ * .55 - .004, 0 * t])[::3], .0155, 4, ('#120b08', '#2a1a12'), 300 + k, .7, .2, 120, 14, V(0, 1, 0)))
    dan('bim', L, VL['toc']); so = vl.toc('toc_soi', .28, .06); ct.soi_lon(DUONG, so, 2600, .00026); ct.soi_toc(m, 'hair_main', ('#0e0806', '#1c110c', '#2a1a12'), so); ct.soi_toc(m, 'hair_strand', ('#0e0806', '#1c110c', '#2a1a12'), so, 1800); td.long(np.repeat(q[-4:-3], 260, 0) + g.normal(size=(260, 3)) * .004, np.tile(A(0, 0, -1), (260, 1)) + g.normal(size=(260, 3)) * .25, .055, .0004, ['#1c110c', '#2a1a12'], 3, .3, 6, .2)
    for i in (4, 90): w = np.linspace(0, 6.2832 * 3, 90); td.ong_cong(q[i] + np.c_[.0185 * np.cos(w) * (1 if i < 50 else .7), .0185 * np.sin(w) * (1 if i < 50 else .7), np.linspace(-.007, .007, 90)], np.full(90, .0032), VANG, 'da_tron')
    # khăn trùm đầu viền xếp nếp, khăn vắt vai
    hq = d.nguoc(np.concatenate([m.luoi(m.o(x))[0] for x in ('head', 'hair_main')]), d.Md); hq = hq[hq[:, 2] > 1.36]; tam_ = A(0, .000, 1.500); hd = ct.dv(hq - tam_); hr = np.linalg.norm(hq - tam_, axis=1); kd = cKDTree_(hd); hu = lambda b, p: np.stack([np.sin(b) * np.cos(p), -np.cos(b), np.sin(b) * np.sin(p)], -1)
    def trum(u, v): p = np.pi * (-.36 + 1.72 * u); b = np.radians(70 + 104 * v) + .10 * np.clip(-np.sin(p), 0, 1); h = hu(b, p); R_ = np.minimum(hr[kd.query(h, 30)[1]].mean(-1), .17) + .016; xep = np.clip(1 - v / .16, 0, 1); R_ = R_ + xep ** 1.5 * (.016 + .011 * np.sin(p * 21)) + .004 * np.sin(p * 9 + v * 6) * v + .010 * np.exp(-((v - .5) / .3) ** 2); Q = tam_ + h * R_[:, None]; Q[:, 1] -= xep * .012; return np.array([d.D(*x) for x in Q])
    tam(trum, 220, 60, VANG, VL['vai'], .003)
    for j, (z, R1, R2, dz) in enumerate(((1.262, .150, .118, .060), (1.292, .118, .098, .055), (1.322, .092, .084, .045))):
        def khan(u, v, z=z, R1=R1, R2=R2, dz=dz, j=j): a = u * 6.2832; n1 = np.sin(a * 3 + j) * .010 + np.sin(a * 7 + j * 2) * .005; w = np.sin(v * np.pi); r = 1 + .16 * w + n1 * 3; Q = np.c_[np.cos(a) * R1 * r, -.005 + np.sin(a) * R2 * r, z + dz * (.5 - v) + n1 - .035 * np.clip(-np.sin(a), 0, 1) * (1.3 - .4 * j)]; return np.array([d.C(*x) for x in Q])
        tam(khan, 120, 14, (VANG, VANG2, VANG)[j], VL['vai'], .004)
    tam(lambda u, v: np.array([d.C(*x) for x in np.c_[.07 + (u - .5) * .15 * (1 + .5 * v) + .30 * v ** 1.2, .105 + .16 * v + .02 * np.sin(u * 14 + v * 4) * v, 1.27 - .46 * v + .10 * v ** 2]]), 40, 50, VANG, VL['vai'], .003)
    # kính xương khe hẹp đẩy lên trán, dây da
    HD = hq[hq[:, 1] < -.02]; be = vo_dau(d.nguoc(m.luoi(m.o('head'))[0], d.Md)); y0 = be(0, 1.545)[1]; bang_tran(d, y0 - .006, .135, .108, 1.548, 1.560, .012, '#4a2d1a')
    for s in (1, -1):
        p = be(.42 * s, 1.545, .012); n_ = d.D(math.sin(.42 * s), -math.cos(.42), .22) - d.D(0, 0, 0)
        def kinh(P): f0 = gop(.004, cau([0, 0, 0], [.037, .023, .011], '#efe3c6'), vong([0, 0, .004], .026, .004, '#e2d2ac', bep=.62)); d_, c = f0(P); k = np.clip(1 - np.abs(P[:, 1]) / .0032, 0, 1) * (np.abs(P[:, 0]) < .022) * (P[:, 2] > 0); return d_ + k * .008, c * (1 - np.minimum(k * 3, 1))[:, None] + hx('#1a100b') * np.minimum(k * 3, 1)[:, None]
        khoi(kinh, d.D(*p), (.044, .030, .018), .0013, 'xuong', truc(n_, d.D(1, 0, 0) - d.D(0, 0, 0)))
    td.ong_cong(np.array([d.D(*be(x, 1.545, .016)) for x in (-.12, 0, .12)]), .004, '#efe3c6', 'xuong')
    # hai bát lửa trên lòng bàn tay
    k = lambda x: np.array(m.p[x].matrix.translation)
    for t, r, h in (('L', .070, .24), ('R', .060, .17)): c = (k(f'FK-Middle1.{t}') + k(f'FK-Hand.{t}')) / 2 * .6 + k(f'FK-Middle1.{t}') * .4 + A(0, 0, .016 + r * .72); bat(c, r); lua_chay(c + A(0, 0, -.004), h, g)
    return dict(m=m, D=d.D, C=d.C, H=d.H, may_anh={'ca': (V(.0, 0, .92), 2.02, 1.33, (-.05, -1, .03)), 'than': (V(.03, 0, 1.24), 1.05, 1, (-.05, -1, .03))})
def voc_nu(tay=1., chan=1., nguc=(1., 1.), bung=(1., 1.), hong=(1., 1.), co=1., vai=0.):
    """Hàm nắn vóc nữ (toạ độ nghỉ của Rain): độ to tay, chân; bề ngang và dày của ngực, bụng, hông; cổ; vai nhô."""
    def f(P):
        x, y, z = P.T; sx = np.sign(x) + (x == 0); ax = np.abs(x); wt = bam(.11, .17, ax) * (z > 1.08); cy = np.interp(ax, [.113, .318, .529], [.004, .014, -.013]); cz = np.interp(ax, [.113, .318, .529], [1.251, 1.241, 1.231]); thu = 1 + (tay - 1) * (1 - .72 * bam(.49, .56, ax)); y1 = cy + (y - cy) * thu; z1 = cz + (z - cz) * thu + vai * np.exp(-((ax - .15) / .05) ** 2) * (z > cz)
        Z = [.74, .86, .98, 1.06, 1.17, 1.26, 1.30, 1.36]; kx = np.interp(z, Z, [hong[0], hong[0], bung[0], (bung[0] + nguc[0]) / 2, nguc[0], nguc[0] ** .5, co, 1]); ky = np.interp(z, Z, [hong[1], hong[1], bung[1], (bung[1] + nguc[1]) / 2, nguc[1], nguc[1] ** .5, co, 1]); m_ = -.02; x2 = x * kx; y2 = m_ + (y - m_) * ky; wl = 1 - bam(.72, .84, z); lx = sx * .078; ly = np.interp(z, [.077, .468, .856], [-.004, -.025, -.022]); k = 1 + (chan - 1) * bam(.05, .16, z); x3 = lx + (x - lx) * k; y3 = ly + (y - ly) * k
        X = x2 * (1 - wl) + x3 * wl; Y = y2 * (1 - wl) + y3 * wl; return np.c_[X * (1 - wt) + x * wt, Y * (1 - wt) + y1 * wt, z * (1 - wt) + z1 * wt]
    return f
def bim(q, r, mau, so=300, vong_=34):
    """Bím ba tao dọc đường q (điểm thế giới)."""
    q = td.cong(np.array(q), 100); t = np.linspace(0, 1, 100); L = []
    for k in range(3): ph = t * vong_ + k * 2.094; R_ = r * .85 * np.minimum(1, (1 - t) * 6) * (1 - .3 * t); L.append(lon((q + np.c_[np.cos(ph) * R_, -np.sin(2 * ph) * R_ * .55 - .004, 0 * t])[::3], r, 4, mau, so + k, .7, .2, 120, 14, V(0, 1, 0)))
    return q, L
def mai_cua(P0, r, xoay, mau='#a03a58', gai=9, det=.42, so=1):
    """Mai cua: vòm rộng có u nổi, mép trước (hướng -y) tua gai, rắc đốm sáng."""
    def f(P):
        x, y, z = P.T; X, Y = x / (r * 1.22), y / (r * .92); a = np.arctan2(X, -Y); q = q0 = np.hypot(X, Y); tr = np.clip(1.35 - np.abs(a) / 1.9, 0, 1); ga = np.abs(((np.abs(a) / np.pi * gai) % 1) - .5) * 2; mep = 1 + .20 * tr * ga ** 2.2 * (np.abs(a) > .30) + .03 * np.cos(a * 4); q = q / mep; h = r * det * np.sqrt(np.clip(1 - np.clip(q0 / 1.03, 0, 1) ** 2.4, 0, 1)) + r * .035 * np.clip(1.25 - q0, 0, 1); n1 = nhieu(P, r * .32, so); u_ = sum(np.exp(-(((X - ux) / .20) ** 2 + ((Y - uy) / .18) ** 2)) for ux, uy in ((.34, -.25), (-.34, -.25), (0, .05), (.42, .28), (-.42, .28), (0, -.48))); h = h + r * (.075 * u_ + .018 * n1) * (q < 1); e = np.maximum(np.maximum(z - h, (h * .62 - r * .085) - z), (q - 1) * r * .7)
        g = np.clip(q, 0, 1)[:, None]; c = hx(mau) * (1.15 - .30 * g) + hx('#e08a55') * .40 * np.clip(g - .78, 0, 1) * 3; n2 = nhieu(P, r * .085, so + 4); c = np.where((n2 > .42)[:, None], c * .5 + hx('#f6dcc0') * .5, c); return e * .5, (c * (1 + .18 * u_)[:, None]).clip(0, 1)
    khoi(f, P0, (r * 1.48, r * 1.15, r * .66), r / 30, 'xuong', xoay)
def cang_cua(P0, r, xoay, mau='#a03a58', mo_=.42, so=1):
    """Càng cua dài 2,6r theo +z: bàn càng phồng, ngón cố định và ngón động mở góc mo_."""
    def ngon(s, g, l, w): t = np.linspace(0, 1, 7); C_ = [A(s * r * (.22 + g * math.sin(k * 2.4) * .9), 0, r * (.95 + l * k)) for k in t]; return [ong(C_[i], C_[i + 1], r * w * (1 - .13 * i), r * w * (1 - .13 * (i + 1)), mau if i < 4 else '#3a2226') for i in range(6)]
    f0 = gop(r * .10, cau([0, 0, r * .55], [r * .62, r * .42, r * .72], mau), *ngon(1, .38 + mo_ * .5, 1.45, .30), *ngon(-1, .30 + mo_ * .4, 1.25, .22))
    def f(P): d, c = f0(P); n1, n2 = nhieu(P, r * .30, so), nhieu(P, r * .10, so + 3); d = d - r * .03 * np.clip(n2 - .25, 0, 1) - r * .02 * n1; return d * .75, np.where((n2 > .45)[:, None], c * .55 + hx('#f6dcc0') * .45, c * (1 + .22 * n1)[:, None]).clip(0, 1)
    khoi(lambda P: (lambda q: f(q))(P + A(0, 0, r * 1.1)), P0 + np.array(xoay) @ A(0, 0, r * 1.1), (r * 1.05, r * .62, r * 1.75), r / 22, 'xuong', xoay)
def quach_mai():
    """Nữ lực sĩ: vai rộng, tay chân to khoẻ, cười sảng khoái; mũ mai cua, giáp vai mai cua, vòng răng thú, chuỳ càng cua vác vai, khiên mai."""
    CUA, MAN = '#8e2b36', '#6b2434'; m = nu('#bf7f57', (1, 1, 1), 1.0, ('#2a0f08', '#8a3f1c', '#e09a54'), (.5, .45, .32, (1.1, .72, .68)), ('#2a1310', '#3d1d18', '#1c0c0a'), '#b0504c', .55, khuonf=khuon(1.16, 1.14, .003, .006, .012), mi=.0078, vocf=voc_nu(1.62, 1.52, (1.56, 1.26), (1.62, 1.36), (1.42, 1.28), 1.50, .018)); g = RS(81); rad = math.radians
    m.p['MSTR-Hips'].location = (.0, .0, -.045); m.cap(); m.quay('MSTR-Hips', (0, 0, 1), 8)
    for s, t, y, p in ((1, 'L', 28, (.225, -.06, .092)), (-1, 'R', -26, (-.215, .03, .092))): m.chi('FK-Thigh_Parent.' + t, 'FK-Shin.' + t, V(*p), V(.45 * s, -1, 0), 'FK-Foot.' + t); m.dinh('FK-Foot.' + t, Matrix.Rotation(rad(y), 3, 'Z'))
    m.quay('FK-Spine', (1, 0, 0), -3); m.quay('FK-RibCage', (1, 0, 0), -4); m.quay('FK-Chest', (0, 1, 0), 5); m.quay('FK-Chest', (0, 0, 1), -6)
    cv = ct.dv(A(-.30, .62, .72)); m.chi('FK-Upperarm_Parent.R', 'FK-Forearm.R', V(-.285, -.235, 1.255), V(-1, .1, -.8), 'FK-Hand.R'); m.dinh('FK-Hand.R', he((-1, 0, 0), (0, -1, 0), (.62, -.30, .66), tuple(cv)))
    m.chi('FK-Upperarm_Parent.L', 'FK-Forearm.L', V(.385, -.175, .925), V(1, .5, -.1), 'FK-Hand.L'); m.dinh('FK-Hand.L', he((1, 0, 0), (0, -1, 0), (.10, -.55, -.80), (.10, -.85, .50)))
    m.nam('L', (66, 70, 74, 76), (0, 25, 30)); m.nam('R', (64, 68, 72, 76), (0, 25, 30)); m.quay('FK-Head', (0, 1, 0), 6); m.quay('FK-Head', (0, 0, 1), -6); m.quay('FK-Head', (1, 0, 0), -4)
    m.bien('ACT-Lips_Corner.', loc=((0, .016, -.008), (0, .016, -.008))); m.bien('ACT-Cheek_Outer.', loc=((0, .010, 0), (0, .010, 0))); m.bien('ACT-Eyelid_Upper.', loc=(0, -.0045, 0)); m.bien('ACT-Eyelid_Lower.', loc=(0, .0065, 0)); m.bien('MSTR-Eyebrow.', loc=((0, -.007, 0), (0, -.007, 0)), xoay=((0, 0, 19), (0, 0, -19)), co=(1, 1.45, 1)); m.nhin(V(.02, -6, 1.50)); m.xong(); d = Do(m); TOP = ('GEO-rain-top',)
    son(m.o('top'), hx(MAN), VL['da']); chan_tay_nu(m, '#5a3a34', '#3d2620', .30, '#5e2f33'); cat_chan(m); d.that_lung(.975, .085, '#3d2320', .016, TOP)
    for i, a in enumerate(np.linspace(-np.pi, np.pi, 9)[:-1] + .2): d.ta(a, .92, .26 + .03 * (i % 2), .06, ('#8c3049', '#74273e')[i % 2], VL['da'], .014 + .005 * (i % 2), day=.006, nhon=.30)
    d.ta(-1.5708, .55, .38, .08, '#d98a4e', VL['vai'], .042, nhon=.12)
    y = d.c[1] - d.ban(-1.5708) - .022; mai_cua(d.H(d.c[0], y, .972), .046, truc(d.H(0, -1, .12) - d.H(0, 0, 0)), CUA, 7, .5, 3)
    # yếm da khâu, đai chéo
    for k_ in (0, 1): d.day_deo([((-1) ** k_ * .125, -.02, 1.27), ((-1) ** k_ * .06, -.11, 1.19), ((-1) ** k_ * -.07, -.12, 1.08), ((-1) ** k_ * -.12, -.03, 1.02)], .040, '#4a2a26', VL['da'], *TOP, ho=.005)
    # vòng răng thú
    Pq = d.nguoc(d.be_mat('GEO-rain-top', 'GEO-rain-body', 'tam'), d.Mc)
    def nguc(x, z): w = Pq[(np.abs(Pq[:, 0] - x) < .018) & (np.abs(Pq[:, 2] - z) < .016) & (Pq[:, 1] < .02)]; return A(x, w[:, 1].min() if len(w) else -.09, z)
    xs = np.linspace(-.105, .105, 11); vc = [nguc(x, 1.272 - .070 * (1 - (x / .115) ** 2)) + A(0, -.008, 0) for x in xs]; td.ong_cong(td.cong(np.array([d.C(*p) for p in vc]), 60), .0042, NAU2, 'da_tron')
    for i, p in enumerate(vc[1:-1]): L_ = .052 * (1 - .10 * abs(i - 4)); khoi(gop(.003, ong([0, 0, 0], [0, .002, L_ * .6], .0085, .0066, '#f2e8cf'), ong([0, .002, L_ * .6], [0, .010, L_], .0066, .0012, '#e6d3ab')), d.C(*(p + A(0, -.006, 0))), (.016, .020, L_ * 1.2), .0016, 'xuong', truc(d.C(0, 0, -1) - d.C(0, 0, 0)))
    # hai bím to trước vai
    so = vl.toc('toc_soi', .28, .06); MT = ('#2a0f12', '#5a2228', '#7a3232'); ct.soi_toc(m, 'hair_main', MT, so); ct.soi_toc(m, 'hair_strand', MT, so, 1500); an(m, 'hair_strand'); DUONG.clear(); L = []; dau_ = []
    for s in (1, -1): q, l_ = bim([d.D(.098 * s, -.010, 1.450), d.D(.125 * s, -.030, 1.385), d.C(.135 * s, -.115, 1.285), d.C(.120 * s, -.155, 1.180), d.C(.112 * s, -.160, 1.085)], .0225, ('#2a0f12', '#6e2a2e'), 800 + 10 * s, 26); L += l_; dau_.append(q)
    dan('bim', L, VL['toc']); ct.soi_lon(DUONG, so, 4200, .00028)
    for q in dau_:
        for i in (8, 90): w = np.linspace(0, 6.2832 * 3, 90); r_ = .026 if i < 50 else .019; td.ong_cong(q[i] + np.c_[r_ * np.cos(w), r_ * np.sin(w), np.linspace(-.008, .008, 90)], np.full(90, .0040), '#d98a4e', 'da_tron')
        td.long(np.repeat(q[-5:-4], 300, 0) + g.normal(size=(300, 3)) * .005, np.tile(A(0, 0, -1), (300, 1)) + g.normal(size=(300, 3)) * .28, .060, .0004, ['#5a2228', '#7a3232'], 3, .3, 6, .2)
    # mũ mai cua: mai lớn, mắt cuống, hai càng nhỏ
    Rd = np.array(d.Md[:3, :3]); goc_ = np.array(Matrix.Rotation(rad(12), 3, 'X')); mai_cua(d.D(0, -.018, 1.578), .172, Rd @ goc_, CUA, 11, .55, 7); t = np.linspace(0, 6.2832, 90); td.ong_cong(np.array([d.D(.150 * math.cos(a), -.018 + .136 * math.sin(a), 1.572 - .028 * math.sin(-a) * -1) for a in t]), .0085, '#5a2f2a', 'da_tron')
    for s in (1, -1):
        td.ong_cong(np.array([d.D(.040 * s, -.150, 1.625), d.D(.046 * s, -.180, 1.655), d.D(.048 * s, -.186, 1.678)]), .0075, CUA, 'xuong'); khoi(cau([0, 0, 0], .0155, '#1a1216'), d.D(.048 * s, -.188, 1.690), .018, .0016, 'xuong')
        h = ct.dv(d.D(.62 * s, -.25, .75) - d.D(0, 0, 0)); cang_cua(d.D(.165 * s, -.045, 1.600), .050, truc(h, (0, -1, .2)), CUA, .5, 5 + s)
    # giáp vai mai cua
    for t_ in 'LR': s = 1 if t_ == 'L' else -1; U, Mu = mo(m, 'FK-Upperarm_Parent.' + t_); n_ = ct.dv(U(.35 * s, -.10, 1) - U(0, 0, 0)); mai_cua(U(.150 * s, -.004, 1.322), .108, truc(n_, U(1, 0, 0) - U(0, 0, 0)), CUA, 9, .50, 11 + s); mai_cua(U(.225 * s, -.004, 1.300), .084, truc(ct.dv(U(.60 * s, -.10, 1) - U(0, 0, 0)), U(1, 0, 0) - U(0, 0, 0)), '#74232f', 9, .50, 15 + s)
    # chuỳ càng cua vác vai, khiên mai cua cầm tay trái
    c = tay_nam(m, 'R'); a, b = c - cv * .22, c + cv * .42; t = np.linspace(0, 1, 60)[:, None]; td.ong_cong(a + (b - a) * t, .0175 + .001 * np.sin(t[:, 0] * 40), '#6b4128', 'go'); quan_day(c, cv, -.08, .08, .0180, '#4a2a26'); quan_day(c, cv, .33, .42, .0190, '#d98a4e', .005); cang_cua(b - cv * .03, .155, truc(cv, (1, .2, 0)), CUA, .55, 21)
    c = tay_nam(m, 'L'); n_ = ct.dv(A(.62, -.75, .10)); mai_cua(c + n_ * .035 + A(.02, 0, -.10), .215, truc(n_, (.8, .6, 0)) @ np.array(Matrix.Rotation(rad(0), 3, 'Z')), CUA, 13, .40, 31)
    return dict(m=m, D=d.D, C=d.C, H=d.H, may_anh={'ca': (V(.0, 0, .92), 2.02, 1.33, (-.05, -1, .03)), 'than': (V(.0, 0, 1.24), 1.05, 1, (-.05, -1, .03)), 'mat': (V(.0, -.03, 1.46), .66, 1, (-.05, -1, .0))})
def vat_nuoc(ten='nuoc'):
    """Nước sống: trong, viền sáng xanh, hơi tự phát sáng."""
    s = vl._Cay(ten); n = s.noise(38., 3); s.dat(Base_Color=vl.rgba('#8fe6ee'), Roughness=.04, Transmission_Weight=.80, IOR=1.30, Normal=s.go(n, .5, .010), Emission_Color=vl.rgba('#39c3d6'), Emission_Strength=.22); return s.m
def vong_trieu():
    """Người của triều nước: không tuổi, da ánh ngọc, mắt sáng khép hờ, tóc ngọc bay như dưới nước, vầng vỏ xoắn sau đầu, dải nước lượn quanh người giữa hai bàn tay."""
    NGOC, SAM, TR = '#2fb8b0', '#0f5a66', '#dff3ea'; m = nu('#d3bfa6', (1, 1, 1), 1.0, ('#0b5a66', '#3fe0d4', '#e8fffa'), (.93, 1.0, 1.5, (.7, 1.25, 1.2)), ('#1f7f7c', '#2f9f98', '#125a5c'), '#b5786c', .40, vach=[((.052, 1.4385), .0045, .0045, 0, '#35d8d0'), ((.066, 1.4415), .0036, .0036, 0, '#35d8d0'), ((.078, 1.447), .0028, .0028, 0, '#35d8d0')], khuonf=khuon(.84, .84, .0, .005, -.005, .012), mi=.0098, moi_x=.0285, vocf=voc_nu(.88, .92, (.95, .95), (.90, .90), (.96, .96), .88)); g = RS(101); rad = math.radians
    for t in 'LR': s = 1 if t == 'L' else -1; m.chi('FK-Thigh_Parent.' + t, 'FK-Shin.' + t, V(.055 * s, .02, .092), V(.1 * s, -1, 0), 'FK-Foot.' + t)
    m.quay('MSTR-Hips', (0, 1, 0), 5); m.quay('FK-Spine', (0, 1, 0), -5); m.quay('FK-RibCage', (1, 0, 0), -5); m.quay('FK-Chest', (0, 1, 0), -3); m.quay('FK-Chest', (0, 0, 1), 6)
    m.chi('FK-Upperarm_Parent.R', 'FK-Forearm.R', V(-.435, -.145, 1.415), V(-.6, .4, -1), 'FK-Hand.R'); m.dinh('FK-Hand.R', he((-1, 0, 0), (0, 0, -1), (-.62, -.45, .62), (.30, .45, .85))); m.chi('FK-Upperarm_Parent.L', 'FK-Forearm.L', V(.360, -.260, 1.080), V(.9, .5, -.6), 'FK-Hand.L'); m.dinh('FK-Hand.L', he((1, 0, 0), (0, 0, -1), (.62, -.76, -.10), (.0, .12, 1)))
    m.nam('L', (6, 14, 22, 28), (0, 6, 8), 5); m.nam('R', (4, 12, 20, 28), (0, 6, 8), 6); m.quay('FK-Neck', (0, 1, 0), 3); m.quay('FK-Head', (0, 1, 0), -6); m.quay('FK-Head', (0, 0, 1), -8); m.quay('FK-Head', (1, 0, 0), -3)
    m.bien('ACT-Lips_Corner.', loc=((0, .001, -.001), (0, .001, -.001))); m.bien('ACT-Eyelid_Upper.', loc=(0, -.0055, 0)); m.bien('ACT-Eyelid_Lower.', loc=(0, .003, 0)); m.bien('MSTR-Eyebrow.', loc=((0, -.003, 0), (0, -.003, 0)), xoay=((0, 0, 15), (0, 0, -15)), co=(1, .65, 1)); m.nhin(V(-.05, -6, 1.42)); m.xong(); d = Do(m); TOP = ('GEO-rain-top',); th.VL['nuoc'] = td.VL['nuoc'] = vat_nuoc()
    son(m.o('top'), hx(TR), VL['lua']); chan_tay_nu(m, TR, '#cfe6dc', .20, None, 'vai'); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.name.startswith('de') and o.type == 'MESH']; cat_chan(m); d.that_lung(1.000, .100, SAM, .008, TOP)
    # váy dài chấm đất, lớp ngoài xẻ trước thêu sóng
    def vay(le, xoe, dai, nep, ph, a0=0., a1=6.2832):
        def f(u, v): a = -1.5708 + a0 + (a1 - a0) * u; ne = np.sin(a * nep + ph + 1.2 * v) * (.004 + .030 * v ** 1.3) + .012 * v * np.sin(a * 5 + ph * 2); R = d.ban(a) + le + xoe * (.45 * v + .55 * v ** 2.6) + ne; Q = np.c_[d.c[0] + R * np.cos(a), d.c[1] + R * np.sin(a), .975 - dai * v]; Q = np.array([d.H(*q) for q in Q]); Q += np.outer(v ** 1.8, [.10, .05, 0]); Q[:, 2] = np.maximum(Q[:, 2], .012); return Q
        return f
    tam(vay(.006, .13, .945, 17, 0.), 200, 60, lambda u, v: hx(TR) * (1 - v[:, None] ** 2) + hx('#7fd6cc') * v[:, None] ** 2, VL['lua'], .004)
    tam(vay(.020, .19, .90, 13, 1., .42, 5.86), 190, 60, lambda u, v: np.where(((np.abs(((v * 9 + .30 * np.abs(np.sin(u * 40))) % 1) - .5) < .07) & (v > .62))[:, None], hx('#d8f3e6'), hx(SAM) * (1 - v[:, None]) + hx(NGOC) * v[:, None]), VL['lua'], .004)
    tam(vay(.030, .075, .30, 11, 2., .55, 5.73), 170, 26, lambda u, v: np.where((v > .88)[:, None], hx('#e8d9a8'), hx('#1c8088')), VL['lua'], .004)
    y = d.c[1] - d.ban(-1.5708) - .012; d.dia(d.H(d.c[0], y, 1.000), d.H(0, -1, 0) - d.H(0, 0, 0), .040, '#f4ead6', '#2a8f92')
    for i in range(3): td.ong_cong(td.cong(np.array([d.H(.03 + .012 * i, y + .004, .965), d.H(.040 + .015 * i, y - .02, .84), d.H(.055 + .02 * i, y - .035, .72 - .06 * i)]), 40), .0028, '#e8d9a8', 'da_tron'); khoi(cau([0, 0, 0], .012, '#f7f3ea'), d.H(.055 + .02 * i, y - .035, .71 - .06 * i), .014, .0014, 'xuong')
    # yếm chéo, cổ áo cánh sò
    for s in (1, -1): d.day_deo([(.100 * s, -.02, 1.285), (.045 * s, -.09, 1.20), (-.045 * s, -.10, 1.12), (-.095 * s, -.03, 1.05)], .060, SAM if s > 0 else NGOC, VL['lua'], *TOP, ho=.004)
    def co_(u, v): a = 1.5708 + (u - .5) * 4.3; R1 = .088 + .105 * v ** .8; R2 = .080 + .085 * v ** .8; k = 1 + .07 * np.abs(np.sin(u * 40)) * v; return np.array([d.C(*x) for x in np.c_[np.cos(a) * R1 * k, .005 + np.sin(a) * R2 * k, 1.318 + .055 * v ** 1.6 * k - .02 * np.cos((u - .5) * 6.28) * 0 - .050 * (np.abs(u - .5) * 2) ** 3]])
    tam(co_, 150, 16, lambda u, v: hx(NGOC) * (1 - v[:, None]) + hx('#e9f8ee') * v[:, None], VL['lua'], .004)
    # tay áo rộng rủ như nước
    for t in 'LR':
        s = 1 if t == 'L' else -1; k = lambda x: np.array(m.p[x].matrix.translation); a, b, c = k('FK-Upperarm_Parent.' + t), k('FK-Forearm.' + t), k('FK-Hand.' + t); a = a + (b - a) * .30; tr = td.cong(np.array([a, (a + b) / 2, b, (b + c) / 2, b + (c - b) * .96]), 60)
        def tay_ao(u, v, tr=tr, s=s):  # u quanh cánh tay, v dọc tay
            t0 = np.linspace(0, 1, 60); C_ = np.stack([np.interp(v, t0, tr[:, j]) for j in range(3)], -1); T = ct.dv(np.stack([np.interp(v, t0, np.gradient(tr, axis=0)[:, j]) for j in range(3)], -1)); n_ = ct.dv(np.cross(T, A(0, 0, 1))); up = np.cross(n_, T); a = u * 6.2832; r = .046 - .004 * v; ru = np.clip(-np.cos(a), 0, 1) ** 1.6 * (.02 + .30 * v ** 1.7); w = 1 + .8 * v * np.clip(-np.cos(a), 0, 1); return C_ + n_ * (np.sin(a) * r * w)[:, None] + up * (np.cos(a) * r)[:, None] + np.outer(ru, [.10, .10, -1]) + n_ * (.018 * v * np.sin(a * 5 + v * 6) * np.clip(-np.cos(a), 0, 1))[:, None]
        tam(tay_ao, 80, 50, lambda u, v: np.where((v > .93)[:, None], hx('#e8d9a8'), hx(TR) * (1 - v[:, None]) + hx('#58c4bd') * v[:, None]), VL['lua'], .003)
    # tóc ngọc dài, bay chậm như dưới nước
    so = vl.toc('toc_soi', .22, .10); MT = ('#0f6f70', '#2aa79f', '#6fdccb'); ct.soi_toc(m, 'hair_main', MT, so); an(m, 'hair_strand'); P = d.nguoc(np.concatenate([m.luoi(m.o(x))[0] for x in ('head', 'hair_main')]), d.Md); be = vo_dau(P, (0, -.02)); DUONG.clear(); L = []
    for lop, (z0, n_, l0) in enumerate(((1.560, 15, .72), (1.500, 17, .80), (1.440, 15, .66))):
        for i in range(n_):
            a = (1.35 + (i + .5 * (lop % 2)) / (n_ - 1) * (6.2832 - 2.7)); aa = (a + np.pi) % (2 * np.pi) - np.pi; p = be(aa, z0, -.006); l_ = l0 * g.uniform(.8, 1.15); ph = i * .55 + lop; hu = ct.dv(A(.55 * math.sin(aa) + .30, .55, -.80 + .15 * lop)); q = [d.D(p[0] * .8, p[1] * .8 + .01, z0 + .02), d.D(*p)] + [d.D(*p) + hu * l_ * k_ + A(1, 0, .4) * (.050 * math.sin(k_ * 7 + ph) * k_) + A(0, 0, 1) * (.16 * k_ ** 2.2 * (1 + .5 * math.sin(ph))) for k_ in (.12, .28, .46, .64, .82, 1.)]; L.append(lon(q, .030 * g.uniform(.8, 1.15), 6, ('#0f6568', '#58d2c2'), 900 + i + 30 * lop, .5, .8, 70, 18, V(0, .4, 1)))
    for s in (1, -1): p = be(1.02 * s, 1.500, .006); L.append(lon([d.D(*p), d.D(p[0] * 1.06, p[1] - .012, 1.42), d.C(.115 * s, -.085, 1.30), d.C(.120 * s, -.125, 1.17), d.C(.095 * s + .03, -.130, 1.05), d.C(.125 * s + .03, -.125, .95)], .019, 6, ('#0f6568', '#58d2c2'), 980 + s, .55, .6, 60, 18, V(0, 1, 0)))
    dan('toc', L, VL['toc']); ct.soi_lon(DUONG, so, 13000, .00028)
    # vầng vỏ xoắn sau đầu, chuỗi ngọc trên trán
    u = np.linspace(0, 1, 420); a = u * 6.2832 * 2.6 + 2.2; r = (.018 + .175 * u ** 1.15) * 1.42; t = (.006 + .052 * u ** 1.1) * 1.12; goc_ = d.D(0, .165, 1.560); ex, ez, ey = [d.D(*q) - d.D(0, 0, 0) for q in ((1, 0, 0), (0, 0, 1), (0, 1, 0))]; Q = goc_ + np.outer(np.cos(a) * r, ex) + np.outer(np.sin(a) * r, ez) + np.outer(.03 * (1 - u), ey); soc = np.abs(np.sin(u ** .8 * 95)); c = hx('#e6cdae') * (.70 + .30 * soc)[:, None]; c = np.where((soc < .34)[:, None], hx('#3fa9a4'), c); td.ong_cong(Q, t * (1 + .06 * soc), c, 'xuong', 30)
    for i, a in enumerate(np.linspace(-1.0, 1.0, 13)): p = be(a, 1.556 - .020 * math.cos(a * 1.57), .006); khoi(cau([0, 0, 0], .0068 if i != 6 else .013, '#f7f3ea' if i != 6 else '#5fe0d6'), d.D(*p), .015, .0013, 'xuong')
    # dải nước từ tay này lượn quanh người sang tay kia, giọt nước bay
    hR, hL = tay_nam(m, 'R') + A(-.02, -.02, .085), tay_nam(m, 'L') + A(.03, -.03, .075); W = td.cong(np.array([hR + A(.02, 0, .13), hR + A(-.09, -.03, .10), hR + A(-.07, -.10, .0), A(-.40, -.36, 1.10), A(-.18, -.50, .88), A(.18, -.46, .80), A(.46, -.16, .84), A(.40, .30, .96), A(0, .44, 1.04), A(-.44, .20, 1.0), A(-.42, -.22, .80), A(-.05, -.46, .66), A(.36, -.44, .74), hL + A(.10, -.06, -.10), hL + A(.07, .02, .03), hL + A(-.02, .02, .10)]), 520); t = np.linspace(0, 1, 520); td.ong_cong(W, (.024 + .007 * np.sin(t * 41) + .004 * np.sin(t * 97)) * np.clip(np.minimum(t, 1 - t) * 14, .08, 1), '#8fe6ee', 'nuoc', 22)
    for h, r0 in ((hR + A(.02, .0, .14), .040), (hL + A(-.02, .02, .10), .032)): khoi(lambda P, r0=r0: (np.linalg.norm(P, axis=1) - r0 - .004 * nhieu(P, .03, 2), np.broadcast_to(hx('#8fe6ee'), P.shape)), h, r0 * 1.25, r0 / 14, 'nuoc')
    for i in range(34): q = W[g.randint(20, 500)] + g.normal(size=3) * .045 + A(0, 0, .04); r0 = g.uniform(.004, .012); khoi(cau([0, 0, 0], [r0, r0, r0 * 1.2], '#8fe6ee'), q, r0 * 1.4, r0 / 6, 'nuoc')
    return dict(m=m, D=d.D, C=d.C, H=d.H, may_anh={'ca': (V(-.04, 0, .92), 2.04, 1.33, (-.05, -1, .03)), 'than': (V(.03, 0, 1.24), 1.05, 1, (-.05, -1, .03)), 'mat': (V(.0, -.03, 1.48), .66, 1, (-.05, -1, .0))})
def dang_yen_ba():
    """Cô gái chèo thuyền nhanh như én: nhỏ người, rắn rỏi, da rám, tóc ngắn ướt vuốt ngược, nháy cười tinh nghịch; áo da cá, khăn đuôi én, mái chèo hai đầu gác ngang vai."""
    LAM, SAM, CAM = '#2b8fd0', '#174a6e', '#f08a3c'; m = nu('#c4875a', (1, 1, 1), 1.0, ('#0a2a4a', '#2f8fd8', '#bfeaff'), None, ('#15161c', '#22242e', '#0d0e12'), '#c0605a', .5, vach=[((.036 + .013 * i, 1.4400 + .0022 * (i % 2)), .0022, .0020, 0, '#8a4a2c') for i in range(4)] + [((.030 + .012 * i, 1.4335 - .002 * (i % 2)), .0018, .0017, 0, '#8a4a2c') for i in range(4)], khuonf=khuon(.94, .84, .0, .001, .006, -.004), mi=.0082, vocf=voc_nu(1.06, 1.05, (.98, .98), (.95, .95), (.94, .96), .95)); g = RS(121); rad = math.radians
    m.p['MSTR-Hips'].location = (.03, .0, -.020); m.cap(); m.quay('MSTR-Hips', (0, 1, 0), 7); m.quay('MSTR-Hips', (0, 0, 1), -14)
    m.chi('FK-Thigh_Parent.L', 'FK-Shin.L', V(.120, .030, .092), V(.2, -1, 0), 'FK-Foot.L'); m.dinh('FK-Foot.L', Matrix.Rotation(rad(16), 3, 'Z')); m.chi('FK-Thigh_Parent.R', 'FK-Shin.R', V(-.150, -.150, .110), V(-.55, -1, 0), 'FK-Foot.R'); m.dinh('FK-Foot.R', Matrix.Rotation(rad(-34), 3, 'Z') @ Matrix.Rotation(rad(-14), 3, 'X'))
    m.quay('FK-Spine', (0, 1, 0), -8); m.quay('FK-RibCage', (0, 1, 0), -5); m.quay('FK-RibCage', (1, 0, 0), -4)
    dg = ct.dv(A(-.985, .02, .17)); G0 = d_g = A(.0, .085, 1.330); PR, PL = G0 + dg * .40, G0 - dg * .38
    m.chi('FK-Upperarm_Parent.R', 'FK-Forearm.R', V(*(PR + A(.03, -.01, .055))), V(-.5, -.8, -1), 'FK-Hand.R'); m.dinh('FK-Hand.R', he((-1, 0, 0), (0, -1, 0), (-.10, .75, -.65), (.98, .05, -.15))); m.chi('FK-Upperarm_Parent.L', 'FK-Forearm.L', V(*(PL + A(-.03, -.01, .055))), V(.5, -.8, -1), 'FK-Hand.L'); m.dinh('FK-Hand.L', he((1, 0, 0), (0, -1, 0), (.10, .75, -.65), (-.98, .05, .15)))
    m.nam('L', (34, 44, 50, 54), (0, 10, 16), 3); m.nam('R', (34, 44, 50, 54), (0, 10, 16), 3); m.quay('FK-Head', (0, 1, 0), 9); m.quay('FK-Head', (0, 0, 1), -7); m.quay('FK-Head', (1, 0, 0), -2)
    m.bien('ACT-Lips_Corner.', loc=((0, .020, .012), (0, .005, .001))); m.bien('ACT-Cheek_Outer.', loc=((0, .012, 0), (0, .002, 0))); m.bien('ACT-Eyelid_Upper.', loc=((0, -.0055, 0), (0, -.004, 0))); m.bien('ACT-Eyelid_Lower.', loc=((0, .008, 0), (0, .004, 0))); m.bien('MSTR-Eyebrow.', loc=((0, -.006, 0), (0, .002, 0)), xoay=((0, 0, 17), (0, 0, -13)), co=(1, 1., 1)); m.nhin(V(-.05, -6, 1.46)); m.xong(); d = Do(m); TOP = ('GEO-rain-top',)
    n_ = len(m.o('top').data.vertices); son(m.o('top'), lambda P: np.where((np.abs(np.sin(P[:, 0] * 190)) * np.abs(np.sin(P[:, 2] * 150 + np.floor(P[:, 0] * 60) % 2 * 1.57)) > .80)[:, None], hx('#7fd0ea'), hx('#22789c')), VL['da']); chan_tay_nu(m, SAM, '#7a5334', .19, None, 'da'); cat_chan(m); d.that_lung(.985, .060, '#5a3a24', .010, TOP)
    for s in (1, -1):
        for j, (x0, x1, mau) in enumerate(((.40, .50, SAM), (.20, .222, CAM))): q = m.vo('bao_tay', lambda c: (x0 - .08) < c.x * s < x1 + .06, [(V(x0 * s, 0, 0), V(-s, 0, 0)), (V(x1 * s, 0, 0), V(s, 0, 0))], .005, .006, 5); son(q, hx(mau), VL['da'])
    d.ta(-1.5708 - .55, 1.35, .20, .06, LAM, VL['vai'], .010, nhon=.35, son_=.012); d.ta(1.5708, 2.2, .24, .07, LAM, VL['vai'], .010, nhon=.2, son_=.014); d.ta(-1.5708 + .75, .7, .26, .05, CAM, VL['vai'], .018, nhon=.2); d.khoa(.030)
    # yếm lưới: dây thừng chéo và vòng vỏ ốc
    for k_ in (0, 1): d.day_deo([((-1) ** k_ * .100, -.02, 1.285), (0, -.105, 1.17), ((-1) ** k_ * -.10, -.03, 1.05), (0, .06, 1.08), ((-1) ** k_ * .09, .05, 1.24)], .018, '#d8c39a', VL['da'], *TOP, ho=.004, kin=True)
    Pq = d.nguoc(d.be_mat('GEO-rain-top', 'GEO-rain-body'), d.Mc)
    def nguc(x, z): w = Pq[(np.abs(Pq[:, 0] - x) < .018) & (np.abs(Pq[:, 2] - z) < .016) & (Pq[:, 1] < .02)]; return A(x, w[:, 1].min() if len(w) else -.08, z)
    xs = np.linspace(-.070, .070, 9); vc = [nguc(x, 1.262 - .030 * (1 - (x / .075) ** 2)) + A(0, -.007, 0) for x in xs]; td.ong_cong(td.cong(np.array([d.C(*p) for p in vc]), 60), .0026, '#5a3a24', 'da_tron')
    for i, p in enumerate(vc[1:-1]): khoi(cau([0, 0, 0], [.0085, .007, .011], ('#f7e6d0', CAM, '#f7e6d0', '#7fd0ea')[i % 4]), d.C(*(p + A(0, -.004, -.005))), .013, .0011, 'xuong')
    # khăn đuôi én bay sau lưng
    for s in (1, -1):
        def duoi(u, v, s=s): goc_ = d.C(0, .075, 1.285) + np.outer((u - .5) * .10, [1, 0, 0]) + np.array([.045 * s, 0, 0]); w = (1 - .75 * v ** 1.6) * .11; h = A(.34 * s + .30, .30, -.52); return goc_ + np.outer(v, h) + np.outer((u - .5) * w * 1.4, [.8, -.3 * s, .5]) + np.outer(np.sin(v * 7 + s) * .035 * v, [.3, 1, .4])
        tam(duoi, 24, 60, lambda u, v: np.where((v > .82)[:, None], hx('#f5f1e6'), hx(SAM) * (1 - v[:, None]) + hx(LAM) * v[:, None]), VL['lua'], .003)
    # tóc ngắn ướt vuốt ngược, lông én cài tai, băng trán cam
    an(m, 'hair_main', 'hair_strand'); P = d.nguoc(m.luoi(m.o('head'))[0], d.Md); be = vo_dau(P, (0, -.02)); TOC = ('#0c0e16', '#2b3850'); tn.VL['toc_nen'] = VL['toc']; VL['toc_nen'] = td.vat_lieu('da_thu') if False else VL['da']; ch = lambda a: float(np.interp(abs(a), [0, .8, 1.25, 1.75, 2.4, 3.15], [1.580, 1.572, 1.520, 1.470, 1.400, 1.385])); tn.chup_dau(d, be, ch, 1.627, '#10131c', .006); DUONG.clear(); L = []
    for lop, (n, k0, l_, r) in enumerate(((26, .0, .085, .0165), (22, .35, .090, .0175), (15, .65, .095, .0175))):
        for i in range(n):
            a = -np.pi + (i + .5 * (lop % 2)) / n * 6.2832 + g.normal() * .04; z0 = ch(a); z = z0 + (1.622 - z0) * k0; p = be(a, z, .003); fr = math.cos(a) > .2
            if fr: q = [d.D(p[0] * .97, p[1] + .004, z - .004), d.D(p[0] * 1.02, p[1] + .016, z + .026), d.D(p[0] * 1.05 + .010, p[1] + .055, min(z + .046, 1.668)), d.D(p[0] * 1.02 + .020, p[1] + .10, min(z + .050, 1.672) - .010 * g.uniform()), d.D(p[0] + .030, p[1] + .135, min(z + .055, 1.680) - .02 * g.uniform())]
            else: o = A(math.sin(a), -math.cos(a), 0); q = [d.D(*(p + A(0, 0, .02))), d.D(*(p + o * .014 - A(0, 0, .015))), d.D(*(p + o * .020 + A(.004, .012, -.045))), d.D(*(p + o * .030 + A(.010, .022, -l_ * g.uniform(.75, 1.1))))]
            L.append(lon(q, r * g.uniform(.85, 1.2), 6, TOC, 1000 + i + lop * 40, .6, .7, 36, 16, V(0, .3, 1) if fr else V(-math.cos(a), math.sin(a), .1)))
    for i, (x, dx) in enumerate(((-.030, -.030), (-.010, -.036), (.018, -.020))): L.append(lon([d.D(x, -.110, 1.602), d.D(x + dx * .3, -.150, 1.606), d.D(x + dx * .9, -.168, 1.582), d.D(x + dx * 1.3, -.162, 1.548 - .006 * i)], .0105, 5, TOC, 1130 + i, .6, .6, 34, 14, V(0, 1, 0)))
    dan('toc', L, VL['toc']); ct.soi_lon(DUONG, vl.toc('toc_soi', .20, .12), 9000, .00028)
    bang_tran(d, be(0, 1.565)[1] - .004, .110, .124, 1.563, 1.520, .020, CAM, 'vai')
    for i, (dy, dz, l_) in enumerate(((.10, .055, .16), (.12, .005, .15))):
        g0 = d.D(.128, .010, 1.520); e_ = d.D(.150, .010 + dy, 1.520 + dz) - g0; e_ = e_ / np.linalg.norm(e_) * l_
        tam(lambda u, v, g0=g0, e_=e_: g0 + np.outer(v, e_) + np.outer((u - .5) * .030 * np.sin(np.clip(v * 1.02 + .02, 0, 1) * np.pi) ** .55, [.25, -.3, .9]), 11, 60, lambda u, v: np.where((v > .6)[:, None], hx('#101a30'), np.where((v > .42)[:, None], hx('#f5f1e6'), hx('#24508a'))) * (1 - .3 * (np.abs(u - .5) < .07))[:, None], VL['lua'], .0012, False)
    # mái chèo hai đầu
    c = (tay_nam(m, 'R') + tay_nam(m, 'L')) / 2; ax = ct.dv(tay_nam(m, 'R') - tay_nam(m, 'L')); t = np.linspace(-1, 1, 80)[:, None]; td.ong_cong(c + ax * t * .62, .0150, '#a8733e', 'go')
    for s in (1, -1):
        nb = ct.dv(np.cross(ax, A(0, 1, .15 * s))); nn = ct.dv(np.cross(ax, nb))
        tam(lambda u, v, s=s, nb=nb, nn=nn: c + ax * s * (.55 + .30 * v)[:, None] + nb * ((u - .5) * 2 * np.interp(v, [0, .12, .45, .85, .97, 1], [.014, .035, .068, .070, .045, .012]))[:, None] + nn * (.012 * (1 - (2 * u - 1) ** 2))[:, None], 19, 40, lambda u, v: np.where(((v > .52) & (v < .62) | (v > .68) & (v < .73))[:, None], hx('#f5f1e6'), np.where((v > .45)[:, None], hx(LAM), hx('#a8733e'))) * (.92 + .10 * np.sin(u * 40 + v * 9))[:, None], td.vat_lieu('go'), .012, False)
        quan_day(c, ax * s, .45, .54, .0158, CAM); quan_day(c, ax * s, .26, .40, .0155, '#5a3a24')
    return dict(m=m, D=d.D, C=d.C, H=d.H, may_anh={'ca': (V(-.01, 0, 1.0), 2.34, 1.33, (-.05, -1, .03)), 'than': (V(.0, 0, 1.24), 1.05, 1, (-.05, -1, .03)), 'mat': (V(.0, -.03, 1.47), .60, 1, (-.05, -1, .0))})
def dinh_lac_nham():
    """Bà đội trưởng thả đá: năm mươi, vai vuông, da sạm, tóc cua muối tiêu, sẹo ngang mày, nhe cười thách thức; nâng tảng đá quá đầu, đai lưới đá nhỏ, kính che gió đẩy trên trán."""
    TIM, SAM = '#7d5fc7', '#3b3148'; m = nu('#a5704c', (1, 1, 1), 1.0, ('#241a30', '#7a6a9a', '#d6c8f0'), None, ('#5a5250', '#8f8884', '#3e3836'), '#8f5a4c', .45, gia=.55, vach=[((.052, 1.5165), .0016, .010, .35, '#d9a88c')], khuonf=khuon(1.08, 1.10, .006, .008, .000, .004), mi=.0060, vocf=voc_nu(1.42, 1.24, (1.36, 1.14), (1.24, 1.14), (1.14, 1.12), 1.30, .012)); g = RS(151); rad = math.radians
    m.p['MSTR-Hips'].location = (.0, .0, -.055); m.cap(); m.quay('MSTR-Hips', (0, 0, 1), -6)
    for s, t, y, p in ((1, 'L', 32, (.205, .06, .092)), (-1, 'R', -22, (-.190, -.10, .092))): m.chi('FK-Thigh_Parent.' + t, 'FK-Shin.' + t, V(*p), V(.62 * s, -1, 0), 'FK-Foot.' + t); m.dinh('FK-Foot.' + t, Matrix.Rotation(rad(y), 3, 'Z'))
    m.quay('FK-RibCage', (1, 0, 0), -5); m.quay('FK-Chest', (0, 0, 1), 4)
    C0 = A(.0, -.02, 1.865)
    for s, t in ((1, 'L'), (-1, 'R')): m.chi('FK-Upperarm_Parent.' + t, 'FK-Forearm.' + t, V(.185 * s, -.050, 1.690), V(1 * s, -.25, -.15), 'FK-Hand.' + t); m.dinh('FK-Hand.' + t, he((s, 0, 0), (0, 0, -1), (.35 * s, -.35, .87), (-.90 * s, .05, .42)))
    m.nam('L', (16, 20, 24, 26), (0, 8, 12), 7); m.nam('R', (16, 20, 24, 26), (0, 8, 12), 7); m.quay('FK-Head', (0, 0, 1), -7); m.quay('FK-Head', (1, 0, 0), 5); m.quay('FK-Head', (0, 1, 0), 5)
    m.bien('ACT-Lips_Corner.', loc=((0, .008, -.007), (0, .008, -.007))); m.bien('ACT-Eyelid_Upper.', loc=(0, -.0055, 0)); m.bien('ACT-Eyelid_Lower.', loc=(0, .005, 0)); m.bien('MSTR-Eyebrow.', loc=((0, -.006, 0), (0, -.006, 0)), xoay=((0, 0, 17), (0, 0, -17)), co=(1, 1.2, 1)); m.nhin(V(-.05, -6, 1.44)); m.xong(); d = Do(m); TOP = ('GEO-rain-top',)
    son(m.o('top'), hx('#5b4a78'), VL['vai']); chan_tay_nu(m, '#5c5048', '#33282a', .34, '#4a3a34'); cat_chan(m); d.that_lung(.975, .090, '#33261f', .014, TOP)
    b = m.vo('giap', lambda c: abs(c.x) < .22 and .96 < c.z < 1.32, [(V(0, 0, 1.0), V(0, 0, -1)), (V(0, 0, 1.235), V(.25, 0, 1)), (V(0, 0, 1.235), V(-.25, 0, 1)), (V(.150, 0, 1.1), V(1, 0, 0)), (V(-.150, 0, 1.1), V(-1, 0, 0))], .008, .014, 6, nguon='top'); son(b, hx('#6a5244'), VL['da'])
    for i, a in enumerate(np.linspace(-np.pi, np.pi, 8)[:-1] + .45): d.ta(a, 1.0, .25 + .03 * (i % 2), .06, ('#6a5244', '#574236')[i % 2], VL['da'], .014 + .005 * (i % 2), day=.007, nhon=.18)
    d.ta(-1.5708, .60, .36, .08, TIM, VL['vai'], .046, nhon=.12); y = d.c[1] - d.ban(-1.5708) - .020; tn.da_tang(d.H(d.c[0], y, .975), (.046, .038, .013), truc(d.H(0, -1, 0) - d.H(0, 0, 0)), '#9a97a0', 3, False)
    # đai chéo gài đá nhỏ
    _, W, nn = d.day_deo([(.115, -.03, 1.285), (.03, -.11, 1.18), (-.07, -.11, 1.08), (-.125, -.02, 1.02), (-.05, .07, 1.06), (.07, .07, 1.22)], .040, '#33261f', VL['da'], *TOP, 'giap', kin=True, ho=.008)
    for i in np.linspace(8, 42, 5).astype(int): p = W[i] + nn[i] * .022; h = A(.021, .017, .019) * g.uniform(.9, 1.2); tn.da_tang(p, tuple(h), truc(nn[i] + g.normal(size=3) * .2), ('#8f8c96', '#7b7884', '#a09da6')[i % 3], int(i), False); w = np.linspace(0, 6.2832, 40); X = truc(nn[i]); td.ong_cong(p + np.outer(np.cos(w), X[:, 0]) * .026 + np.outer(np.sin(w), X[:, 1]) * .025 - nn[i] * .006, .0040, '#d8c39a', 'da_tron')
    # giáp vai phiến đá một bên, lông vai bên kia
    U, _ = mo(m, 'FK-Upperarm_Parent.L')
    for j, (x, zz, h) in enumerate(((.150, 1.345, (.060, .072, .018)), (.215, 1.330, (.052, .064, .016)))): tn.da_tang(U(x, 0, zz), h, truc(U(.25 + .2 * j, -.05, 1) - U(0, 0, 0), U(1, 0, 0) - U(0, 0, 0)), ('#8b8794', '#777382')[j], 40 + j)
    Ur, Mr = mo(m, 'FK-Upperarm_Parent.R'); LONG = ['#4a4048', '#6b5f6a', '#2f282e', '#8a7d86']; d.long_(m.o('body'), lambda k: (k[:, 2] > 1.17) & (k[:, 0] < -.115) & (k[:, 0] > -.215), 9000, .050, LONG, Mr, Ur(-.12, 0, 1.22), .8, A(0, 0, -.30), .0006, .55, 2, .6)
    # tóc cua muối tiêu
    an(m, 'hair_main', 'hair_strand'); P = d.nguoc(m.luoi(m.o('head'))[0], d.Md); be = vo_dau(P, (0, -.02)); VL['toc_nen'] = VL['da']; tn.VL['toc_nen'] = VL['da']; ch = lambda a: float(np.interp(abs(a), [0, .8, 1.25, 1.75, 2.4, 3.15], [1.582, 1.572, 1.525, 1.480, 1.420, 1.400])); o = tn.chup_dau(d, be, ch, 1.630, '#4a4548', .004); DUONG.clear(); L = []
    for lop, (n, k0) in enumerate(((30, .02), (24, .40), (15, .74))):
        for i in range(n):
            a = -np.pi + (i + .5 * (lop % 2)) / n * 6.2832 + g.normal() * .05; z0 = ch(a); z = z0 + (1.624 - z0) * k0; p = be(a, z, .002); o_ = A(math.sin(a), -math.cos(a) * .4 + .5, .85 + .4 * lop); o_ = ct.dv(o_); up = .040 + .022 * (lop > 0) + .012 * g.uniform(); BAC = i % 5 in (0, 1) and abs(a) < 2; L.append(lon([d.D(*(p - o_ * .010)), d.D(*(p + o_ * up * .4)), d.D(*(p + o_ * up * .8 + A(0, .010, 0))), d.D(*(p + o_ * up * 1.1 + A(g.normal() * .006, .024, 0)))], .0160 * g.uniform(.85, 1.15), 6, ('#6a6466', '#d8d4d2') if i % 3 == 0 else ('#2f2a2e', '#7a7478'), 1400 + i + lop * 40, .6, .6, 26, 14, V(0, 1, .2)))
    dan('toc', L, VL['toc']); ct.soi_lon(DUONG, vl.toc('toc_soi', .32, .04), 9000, .00028)
    # kính che gió bằng gỗ khoét khe, hoa tai xương
    y0 = be(0, 1.560)[1]; bang_tran(d, y0 - .006, .130, .124, 1.562, 1.545, .016, '#33261f')
    for s in (1, -1):
        p = be(.42 * s, 1.560, .012); n_ = d.D(math.sin(.42 * s), -math.cos(.42), .22) - d.D(0, 0, 0)
        def kinh(P): f0 = gop(.004, hop([0, 0, 0], [.036, .022, .008], .006, '#7a5334'), vong([0, 0, .005], .024, .0045, '#a87a4a', bep=.70)); d_, c = f0(P); k = np.clip(1 - np.abs(P[:, 1]) / .0040, 0, 1) * (np.abs(P[:, 0]) < .024) * (P[:, 2] > 0); return d_ + k * .008, c * (1 - np.minimum(k * 3, 1))[:, None] + hx('#150d10') * np.minimum(k * 3, 1)[:, None]
        khoi(kinh, d.D(*p), (.046, .032, .020), .0013, 'go', truc(n_, d.D(1, 0, 0) - d.D(0, 0, 0)))
        q = be(1.62 * s, 1.420, .022); td.ong_cong(td.cong(np.array([d.D(*q), d.D(q[0] * 1.03, q[1], q[2] - .022), d.D(q[0] * .99, q[1] - .004, q[2] - .046)]), 20), np.linspace(.0062, .0012, 20), '#efe3c6', 'xuong')
    # tảng đá nâng quá đầu, dây chằng
    huong_ = ct.dv(RS(9).normal(size=(26, 3)) * A(1, 1, 1.1))  # tảng đá đẽo thô nhiều mặt
    def tang(P): q = P / A(.245, .175, .150); n1, n2, n3 = nhieu(P, .07, 3), nhieu(P, .022, 5), nhieu(P, .11, 8); e = ((q @ huong_.T).max(1) - .90) * .15; c = hx('#918d9a') * (1 + .22 * n1 + .16 * n2)[:, None] * (.80 + .35 * np.clip(q[:, 2] * .5 + .5, 0, 1))[:, None]; k = np.clip(q[:, 2] * 1.1 + n3 * 1.6 - .55, 0, 1)[:, None] * .75; van = (np.abs(n3) < .035)[:, None]; return (e + .006 * n1 + .0028 * n2) * .7, np.where(van, c * .6, c * (1 - k) + hx('#6f7f48') * k).clip(0, 1)
    khoi(tang, C0, (.31, .225, .195), .0060, 'da_tang', np.array(Matrix.Rotation(-.10, 3, 'Y')))
    return dict(m=m, D=d.D, C=d.C, H=d.H, may_anh={'ca': (V(.0, 0, 1.02), 2.20, 1.33, (-.05, -1, .03)), 'than': (V(.0, 0, 1.34), 1.25, 1, (-.05, -1, .03)), 'mat': (V(.0, -.03, 1.47), .62, 1, (-.05, -1, .0))})
def tay_nam(m, t):
    k = lambda x: np.array(m.p[x].matrix.translation); return np.mean([k(f'FK-{n}{j}.{t}') for n in ('Index', 'Middle', 'Ring', 'Pinky') for j in (1, 2, 3)] + [k(f'FK-Thumb3.{t}')], 0)
def sao_tre(a, b, r, mau='#8fa650', dot=7, nhon=.10, so=0):
    """Sào tre vót nhọn đầu b, có đốt."""
    n = 220; t = np.linspace(0, 1, n); L = np.linalg.norm(b - a); q = (t * dot + .37 * so) % 1; e = np.minimum(q, 1 - q); R_ = r * (1 - .18 * t) * (1 + .13 * np.exp(-(e / .022) ** 2) - .05 * np.exp(-((e - .06) / .03) ** 2)); R_ = R_ * np.clip((1 - t) / (nhon / L), .02, 1); c = hx(mau) * (.88 + .2 * np.sin(t * 9 + so))[:, None]; c = np.where((e < .016)[:, None], hx('#5d6b2c'), c); c = np.where((t > 1 - nhon / L)[:, None], hx('#efe2b4'), c); td.ong_cong(a + (b - a) * t[:, None], R_, c, 'go', 16)
def quan_day(c, ax, z0, z1, R_, mau, r=.0042):
    X = truc(ax); n = max(60, int(abs(z1 - z0) / .0085 * 26)); s_ = np.linspace(0, 1, n); w = s_ * 6.2832 * (z1 - z0) / (r * 2.05); td.ong_cong(c + ax * (z0 + (z1 - z0) * s_)[:, None] + (X[:, 0][None] * np.cos(w)[:, None] + X[:, 1][None] * np.sin(w)[:, None]) * R_, np.full(n, r), mau, 'da_tron')
def lam_truc_vi():
    """Nữ tướng rừng sào: mảnh mà rắn, mặt lạnh, búi tóc đen cao cài que nảy mầm, ba vệt xanh trên má, giáp nan tre, sào vót cầm chéo người."""
    LUC = '#2f8a4e'; m = nu('#cf976c', (1, 1, 1), 1.0, ('#0d0a08', '#3d2a18', '#8a6a3c'), (.5, .30, .28, (.85, .9, 1.05)), ('#0e0b0c', '#1b1618', '#080607'), '#a8505a', .6, vach=[((.066 + .003 * i, 1.4445 - .0105 * i), .021 - .002 * i, .0030, -.30, '#1f9a52') for i in range(3)], khuonf=khuon(.84, .90, .0, .008, -.004, .010), mi=.0080, moi_x=.0285); g = RS(61); rad = math.radians
    m.p['MSTR-Hips'].location = (-.01, .0, -.050); m.cap(); m.quay('MSTR-Hips', (0, 0, 1), -18); m.quay('MSTR-Hips', (0, 1, 0), 3)
    m.chi('FK-Thigh_Parent.R', 'FK-Shin.R', V(-.200, -.090, .092), V(-.45, -1, 0), 'FK-Foot.R'); m.dinh('FK-Foot.R', Matrix.Rotation(rad(-30), 3, 'Z')); m.chi('FK-Thigh_Parent.L', 'FK-Shin.L', V(.215, .090, .092), V(.60, -1, 0), 'FK-Foot.L'); m.dinh('FK-Foot.L', Matrix.Rotation(rad(38), 3, 'Z'))
    m.quay('FK-RibCage', (0, 0, 1), 6); m.quay('FK-Chest', (0, 0, 1), 6); m.quay('FK-RibCage', (1, 0, 0), 4)
    dg = ct.dv(A(-.80, -.04, .60)); PR, PL = A(-.235, -.300, 1.275), A(-.235, -.300, 1.275) - dg * .52
    m.chi('FK-Upperarm_Parent.R', 'FK-Forearm.R', V(*(PR + A(0, .085, -.01))), V(-1, .3, -.5), 'FK-Hand.R'); m.dinh('FK-Hand.R', he((-1, 0, 0), (0, -1, 0), (.12, -1, .12), tuple(dg))); m.chi('FK-Upperarm_Parent.L', 'FK-Forearm.L', V(*(PL + A(.0, .085, .02))), V(1, .3, -.3), 'FK-Hand.L'); m.dinh('FK-Hand.L', he((1, 0, 0), (0, -1, 0), (-.10, -1, -.12), tuple(dg)))
    m.nam('L', (68, 72, 76, 78), (0, 25, 30)); m.nam('R', (68, 72, 76, 78), (0, 25, 30)); m.quay('FK-Neck', (0, 0, 1), -4); m.quay('FK-Head', (0, 0, 1), -12); m.quay('FK-Head', (1, 0, 0), 4); m.quay('FK-Head', (0, 1, 0), -3)
    m.bien('ACT-Lips_Corner.', loc=((0, -.003, -.002), (0, -.003, -.002))); m.bien('ACT-Eyelid_Upper.', loc=(0, -.0055, 0)); m.bien('ACT-Eyelid_Lower.', loc=(0, .006, 0)); m.bien('MSTR-Eyebrow.', loc=((0, -.007, 0), (0, -.007, 0)), xoay=((0, 0, 18), (0, 0, -18)), co=(1, .9, 1)); m.nhin(V(-.10, -6, 1.46)); m.xong(); d = Do(m); TOP = ('GEO-rain-top',)
    son(m.o('top'), hx('#e3d8bb'), VL['vai']); chan_tay_nu(m, '#3d4a35', '#4b3524', .30, None, 'vai', .004); cat_chan(m); d.that_lung(.985, .085, '#2b4a30', .012, TOP)
    for s in (1, -1):
        for i, x in enumerate(np.linspace(.345, .505, 9)): q = m.vo('bang_tay', lambda c: .30 < c.x * s < .56, [(V((x - .012) * s, 0, 0), V(-s, 0, .3)), (V((x + .012) * s, 0, 0), V(s, 0, -.3))], .0035, .005 + .002 * (i % 2), 3); son(q, hx(('#3f6b45', '#4b7a50')[i % 2]), VL['vai']); q.data.attributes['mep'].data.foreach_set('value', np.zeros(len(q.data.vertices)))
    # áo vạt chéo lá dệt
    for k_, (P_, w_, mau) in enumerate((([(.105, -.02, 1.275), (.045, -.09, 1.20), (-.045, -.10, 1.11), (-.115, -.02, 1.03)], .085, LUC), ([(-.105, -.02, 1.275), (-.045, -.09, 1.20), (.045, -.10, 1.11), (.115, -.02, 1.03)], .085, LUC))): d.day_deo(P_, w_, mau, VL['vai'], 'GEO-rain-top', *(('tam',) if k_ else ()), ho=.004, day=.005)
    # giáp nan tre: váy nan hai tầng, nan che vai
    def hang_nan(n, z0, dai, le, xoe, r, bo=.0, ho=0.):
        E = []
        for i in range(n):
            a = -1.5708 + ho + (i + .5) / n * (6.2832 - 2 * ho); R0 = d.ban(a) + le; dd = dai * (1 + .06 * math.sin(i * 2.1)); p0, p1 = [d.H(d.c[0] + R * math.cos(a), d.c[1] + R * math.sin(a), z) for R, z in ((R0, z0), (R0 + xoe, z0 - dd))]; sao_tre(p0, p1, r, ('#a3b25a', '#8fa04a', '#b9b368')[i % 3], 3, .035, i); E.append((p0, p1))
        for f in (.10, .52):
            Q = np.array([a + (b - a) * f for a, b in E]); c_ = Q.mean(0); o = ct.dv((Q - c_) * A(1, 1, 0)); td.ong_cong(np.concatenate([np.stack([Q[i] + o[i] * r * .95 * (1 if j else -.2) + (0 if j else 0) for j in (1, 0)]) for i in range(n)]), .0036, '#2e5a38', 'da_tron')
    hang_nan(26, .945, .30, .018, .075, .0135, ho=.42); hang_nan(24, .960, .15, .036, .050, .0135, ho=.62)
    d.ta(-1.5708, .55, .42, .07, LUC, VL['vai'], .012, nhon=.25, son_=.008); d.khoa(.032)
    for t in 'LR':
        s = 1 if t == 'L' else -1; U, _ = mo(m, 'FK-Upperarm_Parent.' + t)
        for j, x0 in enumerate((.150, .195, .240)):
            for i in range(9): a = (i - 4) * .27; R0 = .052 - .004 * j + .004; p0, p1 = U(s * (x0), .0 + (R0 + .004) * math.sin(a), 1.262 - .10 * (x0 - .15) + (R0) * math.cos(a)), U(s * (x0 + .068), .0 + (R0 + .010) * math.sin(a), 1.262 - .10 * (x0 - .08) + (R0 + .012) * math.cos(a)); sao_tre(p0, p1, .0095, ('#a3b25a', '#8fa04a', '#b9b368')[(i + j) % 3], 1, .012, i)
    # tóc: rẽ sát, búi cao, que nảy mầm
    so = vl.toc('toc_soi', .24, .08); MT = ('#0a0809', '#17131a', '#221c26'); ct.soi_lon(DUONG, so, 10, .0003) if DUONG else None; ct.soi_toc(m, 'hair_main', MT, so); ct.soi_toc(m, 'hair_strand', MT, so, 1800); L = []; bc = A(.0, .055, 1.660)
    for i in range(16):
        ph = i / 16 * 6.2832; t = np.linspace(0, 1, 9); a = ph + t * 3.6; r_ = .012 + .050 * np.sin(np.pi * (t * .92 + .04)); z = bc[2] - .040 + .092 * t; L.append(lon([d.D(bc[0] + r_[j] * math.cos(a[j]), bc[1] + r_[j] * math.sin(a[j]), z[j]) for j in range(9)], .0185, 5, ('#0b090b', '#1f1a22'), 700 + i, .6, .4, 50, 16, V(math.cos(ph), math.sin(ph), .2)))
    for i in range(5): a = 1.0 + i * .28; L.append(lon([d.D(bc[0], bc[1], bc[2] + .02), d.D(bc[0] + .05 * math.cos(a), bc[1] + .05, bc[2] + .035), d.D(bc[0] + .09 * math.cos(a), bc[1] + .13, bc[2] - .01), d.D(bc[0] + .10 * math.cos(a), bc[1] + .15 + .02 * g.uniform(), bc[2] - .10 - .06 * g.uniform())], .012, 5, ('#0b090b', '#241d28'), 730 + i, .6, .6, 40, 14, V(0, 1, 0)))
    dan('bui', L, VL['toc']); ct.soi_lon(DUONG, so, 5000, .00028); w = np.linspace(0, 6.2832 * 3, 110); td.ong_cong(np.array([d.D(bc[0] + .036 * math.cos(x), bc[1] + .036 * math.sin(x), bc[2] - .040 + .006 * x / 6.28) for x in w]), .0040, '#2f9a55', 'da_tron')
    M_ = []; que = td.cong(np.array([d.D(-.115, .045, 1.640), d.D(-.03, .052, 1.658), d.D(.06, .058, 1.682), d.D(.135, .060, 1.722)]), 60); td.ong_cong(que, np.linspace(.0052, .0036, 60), '#6b4a2c', 'go'); up = d.D(0, 0, 1) - d.D(0, 0, 0)
    for j, (k_, dd) in enumerate(((59, A(.55, -.2, .8)), (57, A(.9, -.3, .25)), (52, A(.0, -.4, .95)), (3, A(-.8, -.3, .5)), (1, A(-.6, -.3, -.4)))): la(M_, que[k_], dd, A(-.2, -.8, .5), .052 if j < 3 else .036, .015 if j < 3 else .011, ('#6fc24a', '#8fd65a', '#57a83c')[j % 3], g, .15)
    o = dan('mam', M_, th.VL['la']); e = o.modifiers.new('d', 'SOLIDIFY'); e.thickness = .0014
    # sào cầm tay, bó sào sau lưng
    cR, cL = tay_nam(m, 'R'), tay_nam(m, 'L'); ax = ct.dv(cR - cL); sao_tre(cL - ax * .42, cR + ax * .72, .0165, '#9db04c', 8, .16); quan_day(cR, ax, -.07, .07, .0165, '#2f5a3a'); quan_day(cL, ax, -.07, .07, .0168, '#2f5a3a')
    goc_ = d.C(.02, .155, 1.06)
    for i, x in enumerate((-.24, -.12, 0., .12, .24)): h = ct.dv(d.C(x, .10 + .02 * (i % 2), 1) - d.C(0, 0, 0)); sao_tre(goc_ - h * .22, goc_ + h * (.62 - .05 * abs(i - 2)), .0125, ('#8fa04a', '#a9b85a')[i % 2], 5, .11, i + 2)
    td.ong_cong(np.array([goc_ + (d.C(.052 * math.cos(x), .030 * math.sin(x), .006 * x) - d.C(0, 0, 0)) for x in np.linspace(0, 6.2832 * 5, 160)]), .0052, '#2f5a3a', 'da_tron')
    return dict(m=m, D=d.D, C=d.C, H=d.H, may_anh={'ca': (V(-.09, 0, .93), 2.08, 1.33, (-.05, -1, .03)), 'than': (V(.0, 0, 1.24), 1.05, 1, (-.05, -1, .03)), 'mat': (V(.0, -.03, 1.46), .56, 1, (-.05, -1, .0))})
from scipy.spatial import cKDTree as cKDTree_
TUONG = {'lac_nham': (dinh_lac_nham, 'thach_tran'), 'yen_ba': (dang_yen_ba, 'hai_dang'), 'vong_trieu': (vong_trieu, None), 'quach_mai': (quach_mai, 'ky_nguyen'), 'truc_vi': (lam_truc_vi, 'lam_uoc'), 'nhuoc_lan': (sa_nhuoc_lan, 'sa_lu')}
