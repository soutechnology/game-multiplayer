"""Vách Da bản người thật: người chụp da thật, áo vải mô phỏng, giáp da mỏng, lông thú từng sợi."""
import sys; from vai_that import *
from mu2 import mu2; from mac_do import May, Ong; import do2 as vd_, giap as gp, dac_nhiem as dn
from khung_linh import vl_xuong, vl_thung, vl_go, ong_, moc_, cam_do
from mathutils.kdtree import KDTree
def vl_chup(ten, tep, co=1., mau=(1, 1, 1), sang=1., bao=1., noi=.5, sau=.0015, nham=(.75, .95), ban=.4, muc=None, day=0., boc=0.):
    """Vật liệu từ ảnh chụp, chiếu ba mặt theo toạ độ nghỉ nên không trượt khi cử động."""
    N = Nut(ten); p = N.tt('nghi'); q = N.nut('Mapping', 0, {'Vector': p, 'Scale': (1 / co,) * 3}); A = anh(N, tep, q); A.projection = 'BOX'; A.projection_blend = .25; c = A.outputs[0]; bw = N.nut('RGBToBW', 0, {'Color': c}); h = N.go(bw, noi, sau)
    c = N.nut('HueSaturation', 0, {'Color': c, 'Saturation': bao, 'Value': sang}); c = N.tron(1., c, tuple(mau), 'MULTIPLY'); lo = N.on(p, 7, 7); c = N.tron(N.ti(lo, .32, .66, .55, 0), c, N.tron(1., c, (.50, .46, .42), 'MULTIPLY')); c = N.tron(N.ti(N.on(p, 14, 8), .52, .72, 0, ban), c, lin('#5b4a36')); c = N.tron(N.ti(N.on(p, 3.5, 5), .45, .7, 0, .35), c, N.tron(1., c, (1.35, 1.3, 1.22), 'MULTIPLY'))
    if muc: z = N.t.nodes.new('ShaderNodeSeparateXYZ'); N.dat(0, p, z); c = N.tron(N.ti(N.tinh('ADD', z.outputs[2], N.tinh('MULTIPLY', N.on(p, 9, 6), .35)), muc, muc + .35, .8, 0), c, lin('#4d3d2b'))
    if boc: g = N.nut('NewGeometry', 'Pointiness'); c = N.tron(N.tinh('MULTIPLY', N.ti(g, .505, .56), boc), c, lin('#b08a62'))
    N.dat('Base Color', c).dat('Normal', h).dat('Roughness', N.ti(N.on(p, 22, 5), .3, .7, *nham)).dat('Specular IOR Level', .3)
    if day: N.dat('Sheen Weight', day).dat('Sheen Roughness', .5)
    return N.m
def vl_da2(mau='#4a2c1a', sang=1.5):
    """Da thuộc cũ: hạt da nổi, vết xước, gờ mòn sáng màu, bóng loang."""
    N = Nut('dathuoc'); p = N.tt('nghi'); c = N.tron(N.ti(N.on(p, 9, 7), .3, .7), v(lin(mau)) * .55, v(lin(mau)) * sang); c = N.tron(N.ti(N.on(p, 60, 5), .35, .7, .5, 0), c, N.tron(1., c, (.55, .5, .46), 'MULTIPLY')); g = N.nut('NewGeometry', 'Pointiness'); ro = N.on(p, 45, 5); mon = N.tinh('MULTIPLY', N.ti(g, .505, .55), N.ti(ro, .35, .6)); c = N.tron(N.tinh('MULTIPLY', mon, .7), c, v(lin(mau)) * 2.6 + .05)
    xu = N.ti(N.on(p, 26, 4, (.10, 1, 1.4)), .665, .69); xu = N.tinh('MAXIMUM', xu, N.ti(N.on(p, 31, 4, (1.2, .8, .12)), .67, .69)); c = N.tron(N.tinh('MULTIPLY', xu, .5), c, v(lin(mau)) * 2.4 + .03); c = N.tron(N.ti(N.on(p, 12, 8), .54, .74, 0, .45), c, lin('#57442f'))
    q = N.nut('Mapping', 0, {'Vector': p, 'Scale': (1 / .24,) * 3}); A = anh(N, KHO + '/da.jpg', q); A.projection = 'BOX'; A.projection_blend = .3; w = N.nut('RGBToBW', 0, {'Color': A.outputs[0]}); c = N.nut('HueSaturation', 0, {'Color': c, 'Value': N.ti(w, .05, .34, .35, 1.25)}); h = N.go(w, .7, .0014); h = N.go(N.on(p, 95, 7), .45, .0022, h); h = N.go(N.on(p, 14, 5), .5, .010, h); h = N.go(xu, -.6, .0015, h); N.dat('Base Color', c).dat('Normal', h).dat('Roughness', N.tinh('ADD', N.ti(N.on(p, 18, 6), .3, .7, .46, .76), N.tinh('MULTIPLY', mon, .1))).dat('Specular IOR Level', .42); return N.m
def nan_da(n, Q, day=0.):
    """Đưa sợi lông mọc ở thế nghỉ sang thế hiện tại, theo da chỗ gốc sợi."""
    i = nhom_dinh('body'); from scipy.spatial import cKDTree; e, j = cKDTree(n.P[i]).query(Q[:, 0], 4); w = 1 / (e + 1e-4); W = (n.W[i][j] * w[..., None]).sum(1) / w.sum(1, keepdims=True); R = np.stack([v(n.Q[b].to_matrix()) for b in n.ten_x]); T = np.stack([v(n.Hd[b]) - R[k] @ v(n.H[b]) for k, b in enumerate(n.ten_x)]); A = np.einsum('ij,jkl->ikl', W, R); t = W @ T; return np.einsum('ikl,iml->imk', A, Q) + t[:, None]
def cat(o, f):
    """Cắt lưới trơn theo đường f(P)=0, giữ phần f>0."""
    import bmesh; b = bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); g = f(v([x.co[:] for x in b.verts])); g = {x: float(e) for x, e in zip(b.verts, g)}; moi = set()
    for e in [e for e in b.edges if g[e.verts[0]] * g[e.verts[1]] < 0]:
        p, q = e.verts; t = g[p] / (g[p] - g[q]); _, w = bmesh.utils.edge_split(e, p, t); g[w] = 0.; moi.add(w)
    for m in list(b.faces):
        w = [x for x in m.verts if x in moi]
        if len(w) == 2:
            try: bmesh.utils.face_split(m, w[0], w[1])
            except ValueError: pass
    bmesh.ops.delete(b, geom=[m for m in b.faces if sum(g[x] for x in m.verts) < 0], context='FACES'); b.to_mesh(o.data); b.free()
def mo_vl(m, co=.3, nham=.8, dam=.45, tep=None):
    """Trộn vân da chụp thật vào vật liệu vẽ, bỏ bóng nhựa."""
    N = Nut.__new__(Nut); N.m = m; N.t = m.node_tree; b = next(q for q in N.t.nodes if q.type == 'BSDF_PRINCIPLED'); p = N.tt('nghi'); q = N.nut('Mapping', 0, {'Vector': p, 'Scale': (1 / co,) * 3}); A = anh(N, tep or KHO + '/da.jpg', q); A.projection = 'BOX'; A.projection_blend = .3; w = N.nut('RGBToBW', 0, {'Color': A.outputs[0]}); f = N.ti(w, .06, .34, 1 - dam, 1.15) if not tep else N.ti(w, .12, .62, 1 - dam, 1.25); L = b.inputs['Base Color'].links; c = L[0].from_socket if L else tuple(b.inputs['Base Color'].default_value)[:3]; k = N.nut('HueSaturation', 0, {'Color': c, 'Value': f, 'Saturation': .88}); N.t.links.new(k, b.inputs['Base Color'])
    for l in list(b.inputs['Roughness'].links): N.t.links.remove(l)
    b.inputs['Roughness'].default_value = nham; b.inputs['Specular IOR Level'].default_value = .28; return m
def gaussian_n(P, N, Q):
    from scipy.spatial import cKDTree; e, j = cKDTree(P).query(Q, 24); w = np.exp(-(e / .03) ** 2)[..., None]; m = (N[j] * w).sum(1); return m / np.linalg.norm(m, axis=1, keepdims=True)
def giap_da(n, loc, day, vl, dayy=.005, min_=2, ten='giapda', f=None):
    o = manh(n, 'helper-tights', loc); o.name = ten; chia(o, min_)
    if f: cat(o, f)
    o.data.update(); m = o.modifiers.new('sm', 'SMOOTH'); m.iterations = 6; m.factor = .5
    phong(o, day); q = o.modifiers.new('d', 'SOLIDIFY'); q.thickness = dayy; q.offset = 1; q = o.modifiers.new('b', 'BEVEL'); q.width = .0012; q.segments = 2; o.data.materials.append(vl); return o
def soi_day(L, r, vl, cha=None):
    e = moc_(); o = ong_(e, L, r, vl, 8); return e
def vong_cat(o, p, h):
    """Đường cắt của vật với mặt phẳng, xếp theo góc."""
    import bmesh; b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.transform(b, matrix=Matrix(), verts=b.verts); g = bmesh.ops.bisect_plane(b, geom=[*b.verts, *b.edges, *b.faces], plane_co=p, plane_no=h, dist=1e-5)['geom_cut']; P = v([x.co[:] for x in g if isinstance(x, bmesh.types.BMVert)]); b.free(); c = P.mean(0); h = hd.chuan(h); x = hd.chuan(np.cross(h, [0, 0, 1.]) if abs(h[2]) < .9 else [1., 0, 0]); y = np.cross(h, x); a = np.arctan2((P - c) @ y, (P - c) @ x); i = np.argsort(a); r = np.linalg.norm(P - c, axis=1); u = np.linspace(-np.pi, np.pi, 60); r = np.interp(u, np.r_[a[i] - 2 * np.pi, a[i], a[i] + 2 * np.pi], np.tile(r[i], 3)); return c + r[:, None] * (np.cos(u)[:, None] * x + np.sin(u)[:, None] * y)
def yem(R_, z0, z1, a0, a1, vl, n, day=.012):
    """Tấm da treo ở thắt lưng, lấy đúng hình váy đã mô phỏng nên rủ theo váy."""
    me = R_.data.copy(); o = bpy.data.objects.new('yem', me); bpy.context.collection.objects.link(o); k = len(me.vertices); C = np.empty(k * 3, 'f4'); me.vertices.foreach_get('co', C); C = C.reshape(-1, 3); Q = np.empty(k * 3, 'f4'); me.attributes['nghi'].data.foreach_get('vector', Q); Q = Q.reshape(-1, 3); from scipy.spatial import cKDTree; N = np.empty(k * 3, 'f4'); me.vertices.foreach_get('normal', N); N = N.reshape(-1, 3)
    me.vertices.foreach_set('co', Q.ravel()); at = me.attributes.new('that', 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', (C + N * day).ravel()); a0, a1 = np.radians([a0, a1]); am = (a0 + a1) / 2
    def f(P): a = np.arctan2(P[:, 0], -P[:, 1]); e = np.minimum(a - a0, a1 - a) * .19; return np.minimum(np.minimum(z0 - P[:, 2], P[:, 2] - z1 - .035 * (np.abs(a - am) / (a1 - am)) ** 4 - .006 * np.sin(a * 23)), e)
    cat(o, f); me = o.data; k = len(me.vertices); q = np.empty(k * 3, 'f4'); me.attributes['that'].data.foreach_get('vector', q); me.vertices.foreach_set('co', q); me.update(); me.materials.clear(); me.materials.append(vl); z = o.modifiers.new('m', 'SMOOTH'); z.factor = .6; z.iterations = 30; z = o.modifiers.new('d', 'SOLIDIFY'); z.thickness = .0045; z.offset = 1; z = o.modifiers.new('b', 'BEVEL'); z.width = .001; return o
GIAN = {'browDown': 1.0, 'eyeSquint': .55, 'noseSneer': 1.0, 'cheekSquint': .6, 'jawOpen': .20, 'mouthUpperUp': 1.0, 'mouthLowerDown': 1.0, 'mouthStretch': .85, 'mouthFrown': .30}
def lam(s, phe='#2b507c'):
    n = Nguoi2('v', dau=1., tay=1., **{**VACH2, 'mat': GIAN}); H = n.H; ng = H['upperarm_l'].z; ho = H['thigh_l'].z; go = H['calf_l'].z; nk = H['neck_01'].z; eo = ho + .13; tay_ = lambda W, I: W[:, [i for k, i in I.items() if k.startswith(('lowerarm', 'hand'))]].sum(1); vaitay = lambda W, I: W[:, [i for k, i in I.items() if k.startswith(('upperarm', 'lowerarm', 'hand'))]].sum(1)
    da2(n, 'middleage_lightskinned_male_diffuse2.png', .60, (1, .84, .70), .92, .45, .6); mat2(n, 'brown', 0, 4); may2(n, '#060302', 900, 1., 1.15); n.ban_kinh = dict(l=.0165, r=.0186)
    da = vl_da2('#4b2d1b'); da_s = vl_da2('#6b4427'); da_t = vl_da2('#2a1a12'); da_g = vl_da2('#4a3322', 1.35); mo_vl(da_g, .10, .88, .5); xg = vl_xuong('#cdbb98'); lanh = KHO + '/lanh.jpg'; vp = vl_chup('vaiphe', lanh, .42, v(lin(phe)) * 1.75, 1.05, .35, .8, .0012, ban=.45, muc=go - .10, day=.25); vq = vl_chup('vaiquan', lanh, .42, (.17, .155, .15), .8, .6, .8, .0012, ban=.6, muc=.05, day=.2)
    m = May(n); m.do_than()
    x0 = abs(H['upperarm_l'].x); cy = H['neck_01'].y
    def fg(P):  # viền áo giáp: hở nách, hở cổ, gấu ngang hông
        x = abs(P[:, 0]); z = P[:, 2]; tr = P[:, 1] < cy; return np.minimum(np.minimum((np.sqrt((x - x0 - .015) ** 2 + ((z - ng + .035) / 1.3) ** 2) - .078) * np.where(z > ng + .06, -1, 1) , np.sqrt((x / .092) ** 2 + ((z - ng - .065) / np.where(tr, .125, .06)) ** 2) * .1 - .1), z - eo + .07)
    # vải
    a = manh(n, 'helper-tights', lambda P, W, I: (P[:, 2] > eo - .05) & (tay_(W, I) < .62) & (P[:, 2] < nk + .03)); b = manh(n, 'helper-skirt', lambda P, W, I: (P[:, 2] > go + .02) & (P[:, 2] < eo + .06)); q = manh(n, 'helper-tights', lambda P, W, I: (P[:, 2] < eo) & (P[:, 2] > .16) & (tay_(W, I) < .01)); a.name, b.name, q.name = 'ao', 'vay', 'quan'
    for o in (a, b, q): chia(o, 2 if o is not b else 3)
    phong(a, lambda P: .008 + .020 * np.clip((abs(P[:, 0]) - .19) / .06, 0, 1)); phong(b, lambda P: .018 + (lambda t, a: t * (.022 + .017 * np.sin(15 * a + 1.2 * np.sin(3 * a)) + .010 * np.sin(8 * a + 1)))(np.clip((eo - .03 - P[:, 2]) / .45, 0, 1) ** .8, np.arctan2(P[:, 0], -P[:, 1]))); phong(q, lambda P: .008 + .016 * np.clip((ho - P[:, 2]) / .2, 0, 1) * np.clip((P[:, 2] - go) / .1, 0, 1)); than_cham(n)
    # thế
    f = hd.chuan((.42, -1, .02)); zk = hd.chuan((-.06, .10, 1)); f = hd.chuan(f - zk * (f @ zk)); ngang = np.cross(f, zk); dr = hd.chuan((-.34, .62, .72))
    hd.the(n, {'pelvis': (9, 0, -20), 'spine_01': (6, 0, -5), 'spine_02': (6, 0, -8), 'spine_03': (4, 0, -4), 'neck_01': (-8, 0, 16), 'head': (-12, 0, 20)}, dict(l=((.20, -.42, 0), (.28, -1, 0)), r=((-.27, .36, .02), (-.75, -1, 0))), dict(l=dict(p=(.46, -.42, ng - .28), d=zk, ban=-ngang, cam=f, khuyu=(.9, .4, -.7)), r=dict(p=(-.40, -.16, ng + .25), d=dr, ban=(.2, -.5, .8), cam=(.4, -.9, 0), khuyu=(-1, .1, -.35))), (0, -.04, -.125), dict(l=(.25, -1, -.42), r=(-.55, -1, -.75)), nhin=(.22, -1), bu=2)
    print('XOAN', n.xoan, n.xoan_vai); cuoi = dung_san(n)
    vai(a, lambda P: np.maximum(np.clip(fg(P) / .02, 0, 1), np.clip((x0 + .035 - abs(P[:, 0])) / .04, 0, 1) * (P[:, 2] > ng - .13)), rong=.05); vai(b, lambda P: np.clip((P[:, 2] - eo + .02) / .03, 0, 1), rong=.02); vai(q, lambda P: np.maximum(np.clip((P[:, 2] - eo + .05) / .03, 0, 1), np.clip((go + .0 - P[:, 2]) / .06, 0, 1)), rong=.05); k = q.modifiers.new('c', 'COLLISION'); q.collision.thickness_outer = .006; b.modifiers['vai'].collision_settings.distance_min = .008
    het = int(os.environ.get('HET', '44')); tep = '/tmp/v2vai_%s.blend'; nh = dict(d=[q, b], t=[a]); ph = os.environ.get('PHAN')
    if ph: R = chay(s, n, nh[ph], het=het); [setattr(o_.data, 'name', 'mp_' + t_.name) for o_, t_ in zip(R, nh[ph])]; bpy.data.libraries.write(tep % ph, {o_.data for o_ in R}); sys.exit()
    R = []; s.frame_set(26); [o_.modifiers.clear() for o_ in (a, b, q)]
    for ph, l in nh.items():
        with bpy.data.libraries.load(tep % ph) as (co_, lay): lay.meshes = list(co_.meshes)
        for o_ in l: me = next(m_ for m_ in lay.meshes if m_.name.startswith('mp_' + o_.name)); me.materials.clear(); x_ = bpy.data.objects.new(o_.name, me); bpy.context.collection.objects.link(x_); R.append(x_); bpy.data.objects.remove(o_)
    for o, vl in zip(R, (vq, vp, vp)): o.data.materials.clear(); o.data.materials.append(vl); z = o.modifiers.new('d', 'SOLIDIFY'); z.thickness = .0022; z = o.modifiers.new('s', 'SUBSURF'); z.levels = z.render_levels = 1
    z = R[2].modifiers.new('m', 'SMOOTH'); z.factor = .5; z.iterations = 5; R[2].modifiers.move(2, 0)
    for g_ in (-1, 1): yem(R[1], eo - .040, ho - .15, 46 * g_ if g_ > 0 else -104, 104 if g_ > 0 else -46, da, n, .017)
    # giáp da
    ngoai = lambda P, W, I: (abs(P[:, 0]) < x0 + .03) & (P[:, 2] > eo - .12) & (P[:, 2] < nk + .02) & (tay_(W, I) < .01)
    giap_da(n, ngoai, lambda P: .019 + 0 * P[:, 0], da, .0055, 3, f=fg)
    for i, (z0, z1) in enumerate(((ng - .11, ng - .165), (ng - .19, ng - .245), (ng - .27, ng - .325))): m.tam('nep', da_s, 0, 360, z0, z1, lambda A, w, i=i: .031 + .0015 * np.sin(5 * A + i) * w, na=120, nz=8, dt=.0045)
    m.tam('dai', da_t, 0, 360, eo + .012, eo - .055, lambda A, w: .036 + 0 * w, na=140, nz=8, dt=.006)
    for i in range(3):
        for g in (-1, 1): c = m.diem(np.radians([g * 9.]), v([ng - .137 - .08 * i]), .040)[0]; m.vay('khuy', c[None], v([[g * .15, -1, 0]]), v([[0, 0, 1.]]), .016, .016, xg, m.theo(c[None], 'than'), day=.005, nghieng=0)
    c = m.diem(0., eo - .021, .046); m.vay('khoa', c[None], v([[0, -1., 0]]), v([[0, 0, 1.]]), .066, .056, xg, m.theo(c[None], 'than'), day=.007, nghieng=0)
    for b_ in 'lr':  # bọc tay, xà cạp, ủng
        E = Ong(m, 'tay_' + b_, H['lowerarm_' + b_], H['hand_' + b_]); E.ao('baotay', da_s, .30, .94, lambda A, w: .0065 + .001 * np.sin(3 * A + 9 * w), dt=.0035); [E.quan('daytay', vl_thung('#6e5a3c'), t, t + .012, 2, .0017, .0085) for t in (.38, .52, .66, .80)]
        C = Ong(m, 'chan_' + b_, H['calf_' + b_], H['foot_' + b_]); C.ao('xacap', da, .22, 1.02, lambda A, w: .020 + .004 * (1 - w) + .0015 * np.sin(4 * A + 11 * w), dt=.004); [C.quan('daychan', vl_thung('#6e5a3c'), t, t + .16, 2, .0028, .0265, h) for t in (.28, .46, .64, .80) for h in (0, 1)]; gi = vd_.giay(m, b_, da_g, None); F_, T_ = v(H['foot_' + b_]), v(n.K['ball_' + b_]); d_ = hd.chuan(T_ - F_)
        for t, ng__, r_ in ((.35, .55, .0034), (.50, .45, .0034), (.42, .5, 0), (.92, .12, .0034), (.86, .12, .0034)):
            if r_: L_ = vong_cat(gi, F_ + (T_ - F_) * t + [0, 0, .01], hd.chuan(d_ * [1, 1, 0] - v([0, 0, ng__]))); L_ = L_ + hd.chuan(L_ - L_.mean(0)) * 0 + (L_ - L_.mean(0)) / np.linalg.norm(L_ - L_.mean(0), axis=1, keepdims=True) * .002; m.day_('daygiay', L_, r_, vl_thung('#6e5a3c'), ten_cay='chan_' + b_)
    # lông thú trên vai
    def vung(P, N): x = abs(P[:, 0]); sau = np.clip((P[:, 1] - cy + .02) / .05, 0, 1); t = np.interp(x, [0, .06, .13, x0, x0 + .07], [ng - .01, ng - .005, ng - .03, ng - .075, ng - .09]) - .13 * sau; return ((P[:, 2] > t) & (P[:, 2] < nk + .012 + .03 * sau) & (x < x0 + .075) & (N[:, 2] > -.35)) * 1.
    Qf = moc_toc(n, vung, 2600, lambda P: .055 + .030 * np.clip((P[:, 1] - cy) / .06, 0, 1), lambda P, N: N * .55 + [0, 0, -.62], k=9, xoan=.12, cung=.7, day=.022, seed=5, nang=.35, tan=.30, xuong='than', tra=True)
    from scipy.spatial import cKDTree as kd_; ib = nhom_dinh('body'); me = n.luoi('tam', 'body'); Vn = np.empty(len(me.data.vertices) * 3, 'f4'); me.data.vertices.foreach_get('normal', Vn); Vp = np.empty(len(me.data.vertices) * 3, 'f4'); me.data.vertices.foreach_get('co', Vp); bpy.data.objects.remove(me); Qf = Qf + gaussian_n(Vp.reshape(-1, 3), Vn.reshape(-1, 3), Qf[:, 0])[:, None] * .038
    g_ = n.luoi('long_nen', 'body'); V = v(g_['goc']); import bmesh; bm = bmesh.new(); bm.from_mesh(g_.data); bm.verts.ensure_lookup_table(); w_ = vung(n.P[V] - [0, 0, .040], np.ones((len(V), 3))) * vung(n.P[V], np.ones((len(V), 3))) * (n.P[V][:, 2] < nk - .012); bmesh.ops.delete(bm, geom=[f_ for f_ in bm.faces if any(w_[x.index] == 0 for x in f_.verts)], context='FACES'); bm.to_mesh(g_.data); z = g_.modifiers.new('d', 'DISPLACE'); z.strength = .035; z.mid_level = 0; g_.data.materials.append(da_t)
    G_ = con(Qf, 26, .0080, .62, (.5, 1.15), .0026, 9); G_ = nan_da(n, G_); o = soi_toc('long', G_, .00013, vl=vl_soi2('#2c190d', .04, .5)); print('soi', len(G_))
    rau2(n, '#0d0704', .015, .062, 1700, 18); mu2(n, da, da_t, xg, .55)
    for t in n.cung: pass
    n.dang.__func__; [setattr(o_, 'matrix_basis', Matrix.Translation(n.Hd[x_]) @ n.Q[x_].to_matrix().to_4x4() @ Matrix.Translation(-n.H[x_]) @ M_) for o_, x_, M_ in n.cung]
    hb = {b_: (v(H['lowerarm_' + b_]), v(H['hand_' + b_])) for b_ in 'lr'}
    def vt(P, N):
        r = 0 * P[:, 0]
        for A_, B_ in hb.values(): d_ = B_ - A_; t = (P - A_) @ d_ / (d_ @ d_); e = np.linalg.norm(P - A_ - t[:, None] * d_, axis=1); r = np.maximum(r, (t > -.25) & (t < 1.15) & (e < .09))
        return r * 1.
    L_ = moc_toc(n, vt, 5000, .016, lambda P, N: N * .35 + np.c_[np.sign(P[:, 0]) * .8, 0 * P[:, 0], 0 * P[:, 0] - .7], k=5, xoan=.12, cung=.7, day=.004, seed=8, nang=.2, tan=.35, xuong='than', tra=True); soi_toc('longtay', nan_da(n, L_), .000028, vl=vl_soi2('#2a160b', 0, .4))
    # khiên, chùy
    sau_ = vl_da2('#8a6a45', 1.3); mo_vl(sau_, .3, .85, .4)
    kh = vd_.khien2(vd_.vl_khien('#8a6440', phe)); s_ = .74; ong_(kh, np.stack([0 * np.linspace(0, 1, 30), .015 + .09 * np.sin(np.linspace(0, np.pi, 30)) ** .5, np.linspace(-.13, .13, 30)], 1), .0165 / s_, vl_go('#5a3c26'), 12); [mo_vl(q_, .35, .82, .55) if 'khien' in q_.name else mo_vl(q_, .30, .82, .6, KHO + '/go.jpg') for q_ in {o_.active_material for o_ in kh.children if o_.active_material}]; mk = next(x_ for x_ in kh.children if x_.name.startswith('mat')).data; mk.materials.append(sau_); k_ = len(mk.polygons); mk.polygons.foreach_set('material_index', [0] * (k_ // 2) + [1] * (k_ - k_ // 2)); P1 = Vector(hd.long(n, 'l')); hd_M(kh, zk, -f); kh.scale = (s_,) * 3; kh.location = P1 - kh.rotation_euler.to_matrix() @ Vector((0, .105, 0)) * s_ if 0 else P1 - hd_R(zk, -f) @ Vector((0, .105, 0)) * s_
    ch = vd_.chuy2(); [mo_vl(q_, .30, .80, .7, KHO + '/go.jpg') for q_ in {o_.active_material for o_ in ch.children if o_.active_material} if not q_.name.startswith('da')]; ch.location = Vector(hd.long(n, 'r')); ch.rotation_mode = 'QUATERNION'; ch.rotation_quaternion = Vector(dr).to_track_quat('Z', 'Y'); ch.scale = (.92,) * 3; return n
def hd_R(z, y): z = hd.chuan(z); y = hd.chuan(v(y, float) - z * (v(y, float) @ z)); x = np.cross(y, z); return Matrix([[*r] for r in np.stack([x, y, z], 1)])
def hd_M(o, z, y): o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = hd_R(z, y).to_quaternion()
def canh2(s, w, bg):
    """Đồng khô lúc xế chiều."""
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = .55; bg.inputs[0].default_value = (.46, .50, .56, 1); bg.inputs[1].default_value = .55; gp.troi(w, bg, (.42, .33, .24), (.20, .19, .20), (.05, .065, .09), (.33, .31, .30)); den((-1.3, -.9, 1.0), 4.2, (1, .84, .66), .06); den((1.5, 1.3, .9), 1.7, (.74, .84, 1), .10); [setattr(q, 'rotation_euler', (-h_).to_track_quat('-Z', 'Y').to_euler()) for q, h_ in DEN]
    bpy.ops.mesh.primitive_plane_add(size=80); g = bpy.context.object; N = Nut('dat', Roughness=.95); p = N.nut('TexCoord', 3); a, b = N.on(p, 1.3, 8), N.on(p, 26, 8); c = N.tron(N.ti(a, .42, .60), lin('#54412c'), lin('#4a4128')); c = N.tron(N.ti(b, .32, .66, .75, 0), c, N.tron(1., c, (.45, .38, .30), 'MULTIPLY')); c = N.tron(N.ti(N.nut('CameraData', 'View Distance'), 6., 24.), c, lin('#6b5a48')); h = N.go(b, .9, .05); h = N.go(N.on(p, 120, 6), .7, .010, h); N.dat('Base Color', c).dat('Normal', h); g.data.materials.append(N.m)
def co_soi():
    co_ = Nut('co', Roughness=.85); i_ = co_.nut('HairInfo', 'Random'); j_ = co_.nut('HairInfo', 'Intercept'); co_.dat('Base Color', co_.tron(j_, lin('#3d3320'), co_.tron(i_, lin('#76653c'), lin('#9c8a5a')))).dat('Specular IOR Level', .1); co_ = co_.m
    g = RS(2); cum = g.uniform(-1, 1, (420, 2)) * [5, 8] + [0, 3]; cum = cum[np.hypot(*(cum - [0, -.1]).T) > .45]; so = 34; g0 = np.repeat(cum, so, 0) + g.normal(size=(len(cum) * so, 2)) * .035; k = len(g0); L = np.repeat(g.uniform(.05, .20, len(cum)), so) * g.uniform(.5, 1.1, k); a = g.uniform(0, 6.28, k); t = np.linspace(0, 1, 6); d = np.stack([np.cos(a), np.sin(a)], 1) * g.uniform(.15, .8, k)[:, None]; Q = np.concatenate([g0[:, None] + d[:, None] * (L[:, None] * t ** 1.8)[..., None], (L[:, None] * (t - .3 * t ** 2.5))[..., None]], -1); soi_toc('co', Q, .0011, vl=co_)
    N = Nut('soi', Roughness=.9); p = N.nut('TexCoord', 3); r = N.nut('ObjectInfo', 'Random'); c = N.tron(r, lin('#4c463e'), lin('#7d7366')); c = N.tron(N.ti(N.on(p, 9, 6), .35, .7, .5, 0), c, lin('#3a3229')); N.dat('Base Color', c).dat('Normal', N.go(N.on(p, 14, 7), .7, .02)); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1); o = bpy.context.object; P = v([x.co[:] for x in o.data.vertices]); [P.__isub__((np.maximum(P @ e - q_, 0))[:, None] * e) for e, q_ in zip((lambda z: z / np.linalg.norm(z, axis=1)[:, None])(g.normal(size=(16, 3))), g.uniform(.55, .9, 16))]; o.data.vertices.foreach_set('co', P.ravel()); o.data.materials.append(N.m)
    for i in range(420): x, y = g.uniform(-1, 1, 2) * [3.5, 5] + [0, 1.4]; r_ = .006 + .035 * g.uniform() ** 5; q_ = bpy.data.objects.new('soi', o.data); bpy.context.collection.objects.link(q_); q_.scale = (r_ * g.uniform(.8, 1.4), r_, r_ * .7); q_.location = (x, y, r_ * .25) if math.hypot(x, y) > .4 else (x + 2, y, r_ * .25); q_.rotation_euler = (0, 0, g.uniform(0, 6))
    o.hide_render = True; N = Nut('doi', Roughness=1.); N.dat('Base Color', lin('#5d564f')); x = np.linspace(-60, 60, 240); z = 1.2 + 2.6 * sum(np.sin(x * f_ + p_) * a_ for f_, p_, a_ in ((.07, 1, .6), (.17, 2, .3), (.41, .4, .12), (1.3, 0, .03))) + .8; P = np.r_[np.c_[x, 0 * x + 70, 0 * x - 1], np.c_[x, 0 * x + 74, np.maximum(z, .1)]]; I = np.arange(480).reshape(2, 240); me = bpy.data.meshes.new('doi'); me.from_pydata(P.tolist(), [], np.stack([I[0, :-1], I[0, 1:], I[1, 1:], I[1, :-1]], -1).tolist()); q_ = bpy.data.objects.new('doi', me); bpy.context.collection.objects.link(q_); me.materials.append(N.m); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
if __name__ == '__main__':
    s, w, bg = canh(); s.cycles.samples = int(MAU); s.cycles.max_bounces = 7; n = lam(s); print('dung', time.time() - t0); canh2(s, w, bg); co_soi()
    if os.environ.get('LUU'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['LUU'], compress=False)
    c = bpy.data.cameras.new('c'); O = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(O); s.camera = O; c.dof.use_dof = True; c.dof.aperture_fstop = 4.; md = n.Hd['head'] + n.Q['head'] @ (Vector(n.moc['mat']) - n.H['head']); hl, hr = Vector(hd.long(n, 'l')), Vector(hd.long(n, 'r')); s.render.resolution_percentage = int(os.environ.get('TO', '60'))
    A = dict(than=((0, -.1, 1.00), 6, 5.6, -4, (900, 1200), 70), mat=(md - Vector((0, 0, .02)), 14, 1.5, 0, (900, 900), 85), tay=(hr, 0, 1.0, 5, (600, 600), 85), tay2=(hr, 115, .8, 5, (900, 900), 85), tay3=(hr, -70, .8, 5, (900, 900), 85), nua=((0, -.05, 1.42), -14, 3.2, -2, (900, 900), 85), sau=((0, 0, 1.0), 160, 5.6, 2, (900, 1200), 70), can=(md - Vector((0, 0, .045)), 22, .80, 2, (900, 900), 85), tayt=(hl, 175, 1.3, 8, (900, 900), 85), hong=((.02, 0, .92), 5, 2.4, 0, (900, 900), 85))
    for k in os.environ.get('ANH', 'than mat').split():
        t, g, xa, cao, co, ok = A[k]; t = Vector(t); a, e = math.radians(g), math.radians(cao); c.lens = ok; O.location = t + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * xa; O.location.z = max(O.location.z, .15); O.rotation_euler = (t - O.location).to_track_quat('-Z', 'Y').to_euler(); c.dof.aperture_fstop = 9. if xa < 1.6 else 4.; c.dof.focus_distance = (t - O.location).length - (.07 if xa < 1.6 else .1); s.render.resolution_x, s.render.resolution_y = co; s.render.filepath = f'/tmp/v2_{k}.png'; bpy.ops.render.render(write_still=True); print(k, time.time() - t0)
