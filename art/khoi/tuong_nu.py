"""Các tướng nữ dựng trên mẫu Rain (CC-BY, Blender Foundation)."""
import tuong_hoa_si as th
from tuong_hoa_si import *
import tuong_nam as tn
from tuong_nam import Do, voc, khuon, bam, bang_tran, vo_dau, da_tang, vat_la, la, mo, chum_long
def nu(da=None, nhan_da=(1.30, 1.06, .96), sang=1.22, mat_=('#5a2c08', '#d98a1e', '#ffd36a'), toc_=(.49, 1.5, 1.35, (1.25, .82, .62)), may=('#2b150c', '#3d2012', '#221009'), moi='#c4564a', do=.55, vach=None, khuonf=None, mi=.0088, bo=('hair_ponytail', 'hairband', 'jeans', 'scarf', 'shoes'), gia=0.):
    m = Mau(os.environ.get('RAIN', '/tmp/oga/rain.blend'), 'rain'); vat(m); th.VL['la'] = vat_la(); khuonf and voc(m, lambda P: khuonf(P + A(0, .007, .1485)) - A(0, .007, .1485), 'head', 'eyebrows'); da_mat(m, nhan_da, sang, vach, nen=da); an(m, 'body_nomask', *bo); m.hien(m.o('body')); ct.mat_sau(m, mat_); ct.da_ky(m, do=do, mau_moi=moi, gia=gia, mat_=(.047, 1.474)); toc_ and nhuom(bpy.data.materials['MAT-rain.hair'], *toc_); m.xong = lambda: (ct.long_mi(m, '#0a0504', dai=mi), ct.long_may(m, may)); nghi_(m.o('top')); return m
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
    m.bien('ACT-Lips_Corner.', loc=((0, .010, .004), (0, .019, .012))); m.bien('ACT-Cheek_Outer.', loc=((0, .004, 0), (0, .009, 0))); m.bien('ACT-Eyelid_Upper.', loc=(0, -.0050, 0)); m.bien('ACT-Eyelid_Lower.', loc=(0, .006, 0)); m.bien('MSTR-Eyebrow.', loc=((0, -.004, 0), (0, .004, 0)), xoay=((0, 0, 16), (0, 0, -16)), co=(1, .55, 1)); m.nhin(V(-.35, -6, 1.52), (.07, .10)); m.xong(); d = Do(m)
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
from scipy.spatial import cKDTree as cKDTree_
TUONG = {'nhuoc_lan': (sa_nhuoc_lan, 'sa_lu')}
