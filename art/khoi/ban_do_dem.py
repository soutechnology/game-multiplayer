"""Cảnh vật bản đồ thế giới ban đêm, thay hoặc thêm vào VAT của canh_vat. Nạp sau canh_ban_do, chỉ dùng khi chụp đêm (xuat_dem.py).
Nền dưới trại và mỏ tan dần vào đất chung quanh. Lửa, khói và cờ chỉ ghi chỗ vào DIEM để game vẽ phần cử động."""
import cong_trinh_dem as ct
from cong_trinh_dem import *
import canh_vat as cv, canh_ban_do as cb
from canh_vat import them, VAT
from canh_ban_do import san_ho, so_diep, oc, lau, tinh_the, cay_kho
NGOC, LAM, TIM = (.16, 1, .82), (.30, .62, 1), (.62, .34, 1)
def _mo(ten, loai='da_tang'):
    """Chất liệu có độ đặc theo từng đỉnh (thuộc tính 'mo'), để mép tan vào nền."""
    k = ('mo', ten)
    if k in canh.VL: return canh.VL[k]
    m = canh.vat_lieu(loai).copy(); t = m.node_tree; a = t.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'mo'; t.links.new(a.outputs[2], t.nodes['Principled BSDF'].inputs['Alpha']); canh.VL[k] = m; return m
def tam_mo(g, V, T, C, mo, loai='da_tang'):
    o = luoi(V, T, C, loai, g); a = o.data.attributes.new('mo', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.clip(mo, 0, 1).astype('f4')); o.data.materials[0] = _mo('dat', loai); return o
def luoi_o(R, n, bop=1.):
    x, y = np.meshgrid(np.linspace(-R, R, n), np.linspace(-R * bop, R * bop, n), indexing='ij'); i = np.arange(n * n).reshape(n, n); a, b, c, d = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel(); return x.ravel(), y.ravel(), np.r_[np.c_[a, b, c], np.c_[a, c, d]]
def san_mo(g, r, mau='#8f7350', seed=1, bop=.94, co_=True):
    """Đất nện quanh trại: giữa đặc, mép loang lổ rồi tan hẳn."""
    x, y, T = luoi_o(r * 1.25, 150, bop); P = np.c_[x, y, 0 * x]; n1, n2 = nhieu(P, 1.3, seed), nhieu(P, 5, seed + 1); R = np.hypot(x, y / bop) / r; mo = np.clip((1.02 - R + .15 * n1 + .07 * n2) / .30, 0, 1); C = hx(mau) * (1 + .12 * n1 + .13 * n2)[:, None]; tam_mo(g, np.c_[x, y, .012 + .02 * n2 * mo + .01], T, C.clip(0, 1), mo * mo * (3 - 2 * mo))
    if co_: do_vat.co(g, int(9 * r), r * 1.02, ('#8fae5c', '#7b9a50', '#a4bd6c'), .19, seed, trong=.86, rong=.035)
def co_to(g, x, y, cao=1.9, s=1, k=1.): la_co(g, (x, y, 0), cao, .72 * k, 1.05 * k, s)
ct.san_dat = lambda g, r, seed: san_mo(g, r * 1.02, seed=seed)
cb.san_trai = lambda g, r=2., mau='#b39a6c', vien=None: san_mo(g, r * 1.06, mau)
cb.co_phe = lambda *a, **k: None
cb.bep = lambda *a, **k: None
def dich_den(g, s):
    """Thu nhỏ cả cụm thì đèn cũng phải yếu theo bình phương, không thì cháy sáng."""
    for o in bpy.data.objects:
        if o.type == 'LIGHT': o.data.energy *= s * s
# ---------- Núi ----------
def nui(g, seed, dinh, da_, tuyet, R=2.9, moc=.47, cay_=None):
    """Khối núi có sống, khe và bậc đá. Tuyết hay muối chỉ đọng ở chỗ thoải gần đỉnh. Chân núi tan vào đất."""
    x, y, T = luoi_o(R, 300, .86); P = np.c_[x, y, 0 * x]; w = np.c_[nhieu(P, 1.1, seed), nhieu(P, 1.1, seed + 9)] * .16 + np.c_[nhieu(P, 3.2, seed + 1), nhieu(P, 3.2, seed + 2)] * .06; h = np.full(len(x), -.05); Hm = max(q[3] for q in dinh)
    for i, (cx, cy, r, H) in enumerate(dinh):
        q = np.c_[x, y] + w - [cx, cy]; a = np.arctan2(q[:, 1], q[:, 0]); d = np.hypot(q[:, 0], q[:, 1] / .92) / r; g0 = RS(seed * 7 + i); f1, f2 = g0.uniform(0, 6.28, 2); song = 1 - np.abs(np.sin(a * 2.5 + f1 + 1.1 * np.sin(d * 5 + f2))); phu = 1 - np.abs(np.sin(a * 5.5 + f2 + d * 5)); D = d * (1.16 - .34 * song - .13 * phu * np.clip(d * 2, 0, 1)); h = np.maximum(h, H * np.clip(1 - D, 0, 1) ** 1.22 - .05)
    gan = 1 - np.abs(nhieu(P, 2.6, seed + 3)); nho = 1 - np.abs(nhieu(P, 6.5, seed + 4)); m = np.clip(h / .7, 0, 1); h = h + m * (.42 * (gan - .6) + .17 * (nho - .6)); bac = .42; b = h / bac + 1.1 * nhieu(P, 1.3, seed + 5); f = b - np.floor(b); h = h + m * bac * .30 * (np.clip((f - .25) / .5, 0, 1) - f)
    n = int(math.sqrt(len(x))); H2 = h.reshape(n, n); gx, gy = np.gradient(H2, 2 * R / n, 2 * R * .86 / n); doc = np.hypot(gx, gy).ravel(); lom = (gaussian_filter(H2, 3) - H2).ravel()
    c1, c2, c3 = (hx(q) for q in da_); k = np.clip(.5 + .5 * np.sin(h * 4 + nhieu(P, 2.4, seed + 6) * 3.5), 0, 1)[:, None]; C = c1 * k + c2 * (1 - k); C = C * (1 + .16 * nhieu(P, 7, seed + 7))[:, None] * np.clip(1 - lom * 9, .45, 1.35)[:, None]; reu = (np.clip((.75 - h) * 2.2, 0, 1) * np.clip(1.6 - doc * .55, 0, 1))[:, None]; C = C * (1 - reu * .8) + c3 * reu * .8
    t = np.clip((h / Hm - moc + .16 * nhieu(P, 3.2, seed + 8) + .05 * nhieu(P, 9, seed)) * 11, 0, 1) * np.clip((7.5 - doc) * .5, .25, 1); C = C * (1 - t[:, None]) + hx(tuyet) * t[:, None]; mo = np.clip(h / .16 + .15, 0, 1) * np.clip((R * .97 - np.hypot(x, y / .86)) / .5, 0, 1); V = np.c_[x, y, h]; giu = (mo[T] > 0).any(1); tam_mo(g, V, T[giu], C.clip(0, 1), mo)
    r = RS(seed + 20); chan_ = V[(h > .03) & (h < .42) & (doc < 1.6) & (y < .9)]; q = []
    for p in chan_[r.permutation(len(chan_))]:
        if len(q) >= 20: break
        if all(np.hypot(*(p[:2] - o[:2])) > .40 for o in q): q.append(p)
    for i, p in enumerate(q):
        if i % 4 == 0 or not cay_: tang(g, (p[0], p[1], p[2] + .04), r.uniform(.12, .24), seed + i, da_[0])
        else: o = khop('c', g, tuple(p - [0, 0, .05])); o.scale = [r.uniform(.30, .44)] * 3; cay_(o, 60 + i % 4)
from scipy.ndimage import gaussian_filter
XAM, NAU = ('#76758a', '#525268', '#4f6a48'), ('#94705a', '#6a4e44', '#66703f')
thong = lambda o, s: cv.cay_thap(o, s, 2.7)
tron = lambda o, s: cv.cay_tron(o, s, 2.0)
them('nui_da', 6.4, 1.35, lambda g: nui(g, 3, ((0, .35, 2.1, 3.7), (-1.25, .0, 1.5, 2.2), (1.25, -.05, 1.55, 2.5), (.2, -.85, 1.2, 1.2)), XAM, '#f2f5fb', cay_=thong), px=62)
them('nui_da_2', 6.4, 1.2, lambda g: nui(g, 14, ((-.75, .30, 1.9, 3.1), (.85, .25, 1.8, 3.4), (1.7, -.35, 1.1, 1.5), (-1.7, -.35, 1.1, 1.3)), XAM, '#f2f5fb', cay_=thong), px=62)
them('nui_dat', 6.4, 1.0, lambda g: nui(g, 8, ((-.3, .30, 2.2, 2.7), (1.3, .0, 1.5, 1.9), (-1.5, -.2, 1.3, 1.5), (.35, -.85, 1.2, 1.0)), NAU, '#e6d3ae', moc=.64, cay_=tron), px=62)
them('nui_dat_2', 6.4, .95, lambda g: nui(g, 27, ((.6, .30, 2.0, 2.5), (-1.0, .2, 1.8, 2.1), (1.8, -.3, 1.0, 1.2), (-.2, -.8, 1.3, 1.1)), NAU, '#e6d3ae', moc=.66, cay_=tron), px=62)
# ---------- Vật tự phát sáng: nước cổ xanh ngọc, tinh thể tím ----------
def sang_len(ma, ds, mau, manh, co_=.5):
    f = VAT[ma]['f']
    def g_(g):
        f(g)
        for x, y, z in ds: sang(g, (x, y, z), manh, mau, .10); DIEM['sang'].append((g, (x, y, z), co_))
    VAT[ma]['f'] = g_
sang_len('ron_1', ((0, -.55, .40),), NGOC, 10); sang_len('ron_3', ((-.1, -.42, .30),), NGOC, 9); sang_len('day_1', ((0, -.62, .45),), NGOC, 14); sang_len('day_2', ((0, -.34, .40),), LAM, 16); sang_len('bien_2', ((0, -.55, .40),), TIM, 12); sang_len('day_4', ((.02, -.34, .30),), NGOC, 9)
# ---------- Mỏ: dùng hình mỏ trong trại, thu nhỏ và đặt trên nền tan ----------
def mo_(nha, c, k):
    def f(g): ct.NHA[nha](ct.K(g, 0, 0, 0, k), c); dich_den(g, k)
    return f
for ma, nha in dict(mo_luong='ruong', mo_go='xuong_go', mo_da='mo_da', mo_quang='mo_quang').items(): them(ma, 2.9, .45, mo_(nha, 1, .66)); them(ma + '_lon', 4.0, .55, mo_(nha, 3, .90), px=100)
# ---------- Trại năm phe ----------
def rao_vong(g, r, a0, a1, cao, seed, bop=.90, tru=.11): rao(g, [(math.cos(rad(a)) * r, math.sin(rad(a)) * r * bop) for a in np.linspace(a0, a1, 14)], cao, tru, seed)
def lua_hoi(g, x, y, k=1.):
    q = K(g, x, y, 0, k); [da(q, (math.cos(a) * .52, math.sin(a) * .47, .06), .155, i + 20) for i, a in enumerate(np.linspace(0, 6.283, 11)[:-1])]; [coc(q, (math.cos(rad(a)) * .36, math.sin(rad(a)) * .36, .05), (-math.cos(rad(a)) * .38, -math.sin(rad(a)) * .36, .10), .075, M['go'][2], seed=a) for a in (15, 75, 140)]; ngon_lua(q, (0, 0, .16), .95); [setattr(l, 'energy', l.energy * .30 * k * k) for l in bpy.data.lights if abs(l.energy - .95 ** 2 * 380) < .5]
def so_coc(g, x, y, cao=1.1, k=.6): khoi_go(g, (x, y, 0), (x + .03, y, cao), .055, 3); q = khop('so', g, (x + .03, y - .04, cao)); q.scale = [k] * 3; from_so(q)
def choi(g, x, y, cao, seed, k=1.):
    """Chòi canh bốn chân, mái rạ, đèn da treo."""
    o = K(g, x, y, 0, k); [khoi_go(o, (a * .46, b * .40, 0), (a * .34, b * .30, cao + .55), .07, seed) for a in (-1, 1) for b in (-1, 1)]; dung(o, hop([0, 0, cao], [.48, .42, .05], .03, M['go'][0]), [-.6, -.55, cao - .1], [.6, .55, cao + .1], .03, 'go'); [khoi_go(o, (-.46, b * .40, cao + .24), (.46, b * .40, cao + .24), .035, seed) for b in (-1, 1)]; mai_cong(o, (0, 0, cao + .50), .52, .54, .55, .17, seed=seed, tang_=3, k=.6); den_long(o, (0, -.46, cao + .30), .10)
LOI = dict(lam_uoc=cb.trai_lam_uoc, thach_tran=cb.trai_thach_tran, hai_dang=cb.trai_hai_dang, ky_nguyen=cb.trai_ky_nguyen, sa_lu=cb.trai_sa_lu)
def trai_1(p):
    def f(g): LOI[p](g); lua_hoi(g, .02, -1.02, .60); co_to(g, -1.62, -.62, 2.0, -1); co_to(g, 1.62, -.62, 2.0, 1); rao_vong(g, 2.0, 20, 160, .62, 3); [so_coc(g, s * 1.05, -1.42, .85, .50) for s in (-1, 1)]
    return f
def trai_2(p):
    """Thành ở vùng giữa: luỹ cọc nhọn bao kín, cổng xương, hai chòi canh, bốn đuốc, bốn cờ lớn."""
    def f(g):
        san_mo(g, 3.2, '#7d664c', 5); LOI[p](K(g, 0, .42, 0, 1.12)); rao_vong(g, 2.85, -62, 242, 1.05, 5, tru=.125); lua_hoi(g, 0, -1.12, .80); [choi(g, s * 2.25, -1.30, 1.45, 4 + s, .95) for s in (-1, 1)]; [duoc(g, s * .98, -2.62, .46, .75) for s in (-1, 1)]
        for s in (-1, 1): coc(g, (s * 1.05, -2.42, -.05), (s * 1.02, -2.42, 1.75), .17, M['go'][1], 0, 5, (.5, .88), phang=True); nga(g, (s * 1.05, -2.50, 1.6), .9, -.30, .12, 0, s); co_to(g, s * 1.55, -2.28, 2.3, s); co_to(g, s * 1.9, 1.55, 2.6, s)
        coc(g, (-1.25, -2.42, 1.62), (1.25, -2.42, 1.62), .10, M['go'][0], day=(.1, .9)); q = khop('so', g, (0, -2.56, 1.66)); q.scale = [1.25] * 3; from_so(q)
    return f
for p in LOI: them(f'thanh_{p}_1', 5.2, .95, trai_1(p), px=80); them(f'thanh_{p}_2', 7.4, 1.05, trai_2(p), px=80)
# ---------- Bến, đàn cá ----------
def ben(g): cb.ben_thuyen(g); ngon_lua(g, (1.6, .42, 1.42), .30); khoi_go(g, (-1.6, .42, .5), (-1.6, .42, 1.75), .06, 2); coc(g, (-1.6, .42, 1.68), (-1.1, .30, 1.72), .035, M['go'][1]); den_long(g, (-1.12, .30, 1.42), .13); soi([(np.array([[-1.6 + 1.05 * t, -.42, .70 - .35 * 4 * t * (1 - t) * .5] for t in np.linspace(0, 1, 14)]), [.022] * 14)], M['vai'], 'long', g)
cb.duoc = lambda *a, **k: None
them('ben_thuyen', 4.6, .5, ben, px=80)
SO_CA = 12
def dan_ca(i):
    """Đàn cá phóng khỏi mặt nước rồi lao xuống, vòng sóng loang ở chỗ vọt lên và chỗ rơi."""
    def f(g):
        g.rotation_euler = (0, 0, math.radians(-12)); t0 = i / SO_CA
        for j, (x, y, z, k, cao, l) in enumerate(((-.55, .30, 12, 1.30, .85, 0.), (.45, .45, 188, 1.15, .70, .37), (.30, -.35, -8, 1.40, .95, .62), (-.60, -.40, 172, 1.05, .60, .81), (.0, .05, 20, 1.0, .55, .18))):
            u = (t0 + l) % 1; o = khop_x('c', g, (x, y, 0), z=z); L = .55
            for luc, xe in ((.0, -L), (.52, L)):  # vòng sóng
                v = ((u - luc) % 1) / .46
                if v < 1:
                    for q in (1., .62): R = .10 + .42 * v * q; a = np.linspace(0, 6.284, 40); soi([(np.c_[xe + np.cos(a) * R, np.sin(a) * R, 0 * a + .012], [.020 * (1 - v) * q + .002] * 40)], '#cfeaf5', 'vai', o)
                    if v < .45: r = RS(j); [dung(o, cau([xe + math.cos(b) * .16 * (1 + 3 * v), math.sin(b) * .14 * (1 + 3 * v), .05 + 1.5 * v - 3.3 * v * v], [.026] * 3, '#e4f6ff'), *(lambda c: (c - .04, c + .04))(np.array([xe + math.cos(b) * .16 * (1 + 3 * v), math.sin(b) * .14 * (1 + 3 * v), .05 + 1.5 * v - 3.3 * v * v])), .010, 'vo') for b in r.uniform(0, 6.28, 6)]
            if u > .56: continue
            s = u / .56; q = khop('k', o); cb.ca(q, (-L + 2 * L * s, 0, 4 * cao * k * .8 * s * (1 - s) - .06), k, 0, -math.degrees(math.atan2(4 * cao * k * .8 * (1 - 2 * s), 2 * L)), ('#9fc4d8', '#b8d6e2', '#8fb6c9')[j % 3])
        bpy.context.view_layer.update(); import bmesh; from mathutils import Vector
        for m in [m for m in bpy.data.objects if m.type == 'MESH']:  # bỏ phần chìm dưới nước
            b = bmesh.new(); b.from_mesh(m.data); n = m.matrix_world.to_3x3().transposed() @ Vector((0, 0, 1)); bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=m.matrix_world.inverted() @ Vector((0, 0, .001)), plane_no=n, clear_inner=True); b.to_mesh(m.data); b.free()
    return f
VAT.pop('bai_ca', None)
for i in range(SO_CA): them(f'bai_ca_{i:02d}', 2.7, .35, dan_ca(i), px=80)
def duoc_tay(g): coc(g, (0, 0, -.02), (.03, 0, .80), .050, M['go'][0], day=(.80,)); dung(g, ong([.03, 0, .74], [.035, 0, .92], .085, .12, '#3a2420'), [-.14, -.18, .64], [.22, .18, 1.06], .018, 'go'); [da(g, (math.cos(a) * .11, math.sin(a) * .11, .02), .07, i) for i, a in enumerate((.3, 2.2, 4.4))]
them('duoc_tay', 1.6, .35, duoc_tay, px=80)
