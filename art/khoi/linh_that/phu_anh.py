"""Mẫu có khung xương mang hình FLUX: nắn mẫu Blender cho khớp dáng hình vẽ rồi phủ hình trước, sau, bên lên."""
import vach2, sys
vach2.GIAN = {'browDown': 1., 'eyeSquint': .35, 'noseSneer': .35, 'mouthFrown': .7, 'jawOpen': 0.}
import vach3; vach3.GIAN = vach2.GIAN
from vach3 import *
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree
M_ = '/tmp/fx/m/'; S, CX, Z0 = .002, 439., 1117.
# mốc: điểm trên ảnh chụp mẫu (825x1100) -> điểm trên hình FLUX (880x1184), nửa trái người xem
MOC = [((340, -10), (371, 60)), ((337, 15), (357, 93)), ((366, 48), (388, 120)), ((361, 82), (381, 160)), ((393, 99), (417, 168)), ((377, 148), (396, 216)), ((228, 215), (237, 335)), ((275, 180), (290, 250)), ((355, 150), (375, 215)),
 ((293, 285), (325, 386)), ((293, 312), (326, 411)), ((305, 325), (331, 420)), ((310, 352), (334, 443)), ((316, 365), (338, 453)), ((316, 391), (340, 476)), ((311, 425), (336, 500)), ((308, 456), (335, 527)), ((260, 745), (290, 765)), ((270, 640), (302, 650)), ((280, 563), (307, 612)),
 ((274, 810), (301, 850)), ((365, 817), (394, 860)), ((274, 1000), (301, 1047)), ((336, 1000), (359, 1047)), ((272, 900), (299, 950)), ((354, 900), (381, 950)), ((305, 1055), (330, 1117)),
 ((176, 312), (215, 373)), ((222, 368), (277, 437)), ((163, 341), (151, 443)), ((200, 362), (190, 488)), ((115, 398), (100, 508)), ((143, 417), (139, 530)), ((81, 487), (50, 592)), ((147, 440), (129, 577))]
GIUA = [((412, 27), (437, 96)), ((412, 80), (437, 149)), ((412, 118), (437, 183)), ((412, 141), (437, 206)), ((412, 185), (437, 249)), ((412, 255), (437, 351)), ((412, 285), (438, 386)), ((412, 391), (438, 476)), ((412, 425), (434, 503)), ((412, 456), (434, 533)), ((412, 741), (438, 780))]
A = v([a for a, _ in MOC] + [(825 - a[0], a[1]) for a, _ in MOC] + [a for a, _ in GIUA], float); B = v([b for _, b in MOC] + [(2 * CX - b[0], b[1]) for _, b in MOC] + [b for _, b in GIUA], float)
AW = np.c_[(A[:, 0] - 412.5) / 500, 1 + (550 - A[:, 1]) / 500]; BW = np.c_[(B[:, 0] - CX) * S, (Z0 - B[:, 1]) * S]; nan_ = RBFInterpolator(AW, BW, smoothing=2e-5)
def nan3(P): P = v(P, float).reshape(-1, 3); Q = nan_(P[:, [0, 2]]); return np.c_[Q[:, 0], P[:, 1] * .95, Q[:, 1]]
TAY = [((50, 592), (30, 515)), ((100, 508), (97, 440)), ((139, 530), (111, 489)), ((151, 443), (157, 416)), ((190, 488), (176, 469)), ((213, 372), (217, 349)), ((277, 436), (287, 424))]; GI = [(325, 386), (338, 476), (336, 515), (290, 765), (301, 850), (301, 1047), (381, 950), (437, 100), (381, 160), (437, 250), (300, 250), (437, 780), (437, 400)]
C1 = v([a for a, _ in TAY] + [(2 * CX - a[0], a[1]) for a, _ in TAY] + GI + [(2 * CX - a, b) for a, b in GI if a != 437], float); C2 = v([b for _, b in TAY] + [(2 * CX - b[0], b[1]) for _, b in TAY] + GI + [(2 * CX - a, b) for a, b in GI if a != 437], float); sau_ = RBFInterpolator(C1, C2)
ANH = {k: bpy.data.images.load(M_ + k + '_p.png') if 0 else None for k in ()}
def anh_(k):
    if k not in ANH: ANH[k] = bpy.data.images.load(M_ + k + '_p.png'); ANH[k].pack()
    return ANH[k]
def vl_phu(ten, hai=('truoc', 'sau'), day=.0012, nham=.82):
    N = Nut(ten, Roughness=nham); C = []
    for k, a in zip(hai, ('uv_t', 'uv_s')): t = N.nut('Attribute', 2) if 0 else None; at = N.m.node_tree.nodes.new('ShaderNodeAttribute'); at.attribute_name = a; im = N.m.node_tree.nodes.new('ShaderNodeTexImage'); im.image = anh_(k); im.interpolation = 'Cubic'; N.m.node_tree.links.new(at.outputs['Vector'], im.inputs[0]); C.append(im.outputs[0])
    at = N.m.node_tree.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'sau'; c = N.tron(at.outputs['Fac'], C[0], C[1]); N.dat('Base Color', c); N.dat('Specular IOR Level', .18)
    b = N.m.node_tree.nodes.new('ShaderNodeRGBToBW'); N.m.node_tree.links.new(c, b.inputs[0]); 
    if day: N.dat('Normal', N.go(b.outputs[0], .5, day))
    return N.m
def uv(px, co=(880, 1184)): return np.c_[px[:, 0] / co[0], 1 - px[:, 1] / co[1], 0 * px[:, 0]].astype('f4')
def gan_uv(me, P, N, r, kieu='than', g0=58., k=.75, chan_=9999):
    """Tính chỗ lấy màu. Mặt nghiêng quá g0 độ thì gập mẫu vải vào trong cho khỏi kéo sọc."""
    e = N[:, [0, 2]]; s = np.linalg.norm(e, axis=1); e = e / np.maximum(s, 1e-6)[:, None]; f = np.arctan2(s, abs(N[:, 1])); a0 = math.radians(g0); lech = np.where(f > a0, r * (np.sin(f) - np.sin(a0) + (f - a0) * k), 0); Q = P[:, [0, 2]] - e * lech[:, None]
    px = np.c_[Q[:, 0] / S + CX, np.minimum(Z0 - Q[:, 1] / S, chan_)]; w = np.clip(.5 + N[:, 1] * 3.5, 0, 1)
    if kieu == 'mat': t = np.c_[437 + (px[:, 0] - 437) * 5.35, 450 + (px[:, 1] - 168) * 5.84]; w = np.clip((N[:, 1] - .25) * 4, 0, 1); b = sau_(px); b[:, 0] = 2 * CX - b[:, 0]
    elif kieu == 'giay':
        y = P[:, 1]; t = np.c_[344 + (y - y.min()) / np.ptp(y) * 169, 1123 - (P[:, 2] - P[:, 2].min()) / S * .98]; b = np.c_[343 + (P[:, 0] - P[:, 0].mean()) / S * .42, 586 - (P[:, 2] - .05) / S * .42]; w = np.clip((-N[:, 1] - .45) * 3, 0, 1)
    elif kieu in ('mu', 'tai'):
        y = P[:, 1]; t = px; b = np.c_[np.clip(360 + (y + .171) / .238 * 120, 364, 476), px[:, 1]] if kieu == 'mu' else np.c_[400 + (y - y.min()) / np.ptp(y) * 32, px[:, 1]]; w = np.clip((abs(N[:, 0]) - .45) * 4, 0, 1) if kieu == 'mu' else 1 + 0 * y
        if kieu == 'mu': sau__ = N[:, 1] > .5; t = np.where(sau__[:, None], np.c_[2 * CX - px[:, 0], px[:, 1]], t)
    else: b = sau_(px); b[:, 0] = 2 * CX - b[:, 0]; t = px
    for ten, x in (('uv_t', uv(t)), ('uv_s', uv(b))): (me.attributes.get(ten) or me.attributes.new(ten, 'FLOAT_VECTOR', 'POINT')).data.foreach_set('vector', x.ravel())
    (me.attributes.get('sau') or me.attributes.new('sau', 'FLOAT', 'POINT')).data.foreach_set('value', w.astype('f4'))
def lay(me, k): a = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get(k, a) if k != 'normal' else me.vertices.foreach_get('normal', a); return a.reshape(-1, 3).astype(float)
def mau_anh(k, px): a = np.empty(880 * 1184 * 4, 'f4'); anh_(k).pixels.foreach_get(a); a = a.reshape(1184, 880, 4)[::-1, :, :3]; x = np.clip(px[:, 0].astype(int), 0, 879); y = np.clip(px[:, 1].astype(int), 0, 1183); c = a[y, x].astype(float); return np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92)
def vl_soi3():
    N = Nut('soi3', Roughness=.75); at = N.m.node_tree.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'mau'; N.dat('Base Color', at.outputs['Color']).dat('Specular IOR Level', .15); return N.m
TAI = ('d.031', 'd.032', 'd.033', 'd.034')
def do_hon(n, P, xuong=False):
    """Nở vai, ngực, tay, chân cho đô như hình. Khớp xương chỉ nở theo thân."""
    P = v(P, float).reshape(-1, 3).copy(); J = n.H0; cy = J['spine_02'][1]; nk = J['neck_01'][2]; k = np.interp(P[:, 2], [.3, .9, nk - .04, nk + .06], [1.02, 1.07, 1.07, 1.]); 
    if not xuong:
        for b in 'lr':
            for a_, b_, s_ in (('upperarm_', 'lowerarm_', (1.04, 1.34, 1.30)), ('lowerarm_', 'hand_', (1.30, 1.26, 1.08)), ('thigh_', 'calf_', (1.0, 1.05, 1.12)), ('calf_', 'foot_', (1.12, 1.13, 1.08))):
                A, B = J[a_ + b], J[b_ + b]; d = B - A; u = (P - A) @ d / (d @ d); q = P - A - u[:, None] * d; e = np.linalg.norm(q, axis=1); gan = 1.5 if a_[0] in 'ul' else 1.2; w = ((u >= 0) & (u < 1)) * np.clip((.13 * gan - e) / .04, 0, 1) * (np.sign(P[:, 0]) == np.sign(A[0])); P = P + q * ((np.interp(u, [0, .5, 1], s_) - 1) * w)[:, None]
    P[:, 0] *= k; P[:, 1] = cy + (P[:, 1] - cy) * k; return P
BO = ('khoa', 'daychan', 'daygiay', 'daytay', 'khuy', 'luoi', 'rang', 'longtay', 'Sphere.001', 'Sphere.003', 'soi.')
def phu():
    s, w, bg = canh(); n = lam3(s); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); cung = {o.name: x for o, x, _ in n.cung}; L = []; T = []
    def goc_xuong(o):
        while o: 
            if o.name in cung: return cung[o.name]
            o = o.parent
        return 'head'
    soi = sorted(o.name for o in bpy.data.objects if o.type == 'CURVES' and o.name.startswith('soi')); print('SOI', soi)
    for o in list(bpy.data.objects):
        if o.name == n.arm.name or o.hide_render: continue
        e = o.evaluated_get(dg); W = np.array(e.matrix_world)
        if o.type == 'CURVES' and (o.name == 'long' or o.name == soi[-1]):
            Q = np.empty(len(o.data.points) * 3, 'f4'); o.data.points.foreach_get('position', Q); Q = Q.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]; T.append(('long' if o.name == 'long' else 'rau', Q.reshape(len(o.data.curves), -1, 3)))
        if o.type != 'MESH' or o.name.startswith(BO): continue
        me = bpy.data.meshes.new_from_object(e, preserve_all_data_layers=True, depsgraph=dg)
        if len(me.vertices): L.append((o.name, me, W, [g.name for g in o.vertex_groups], goc_xuong(o)))
    # nắn khung xương
    for o in list(bpy.data.objects):
        if o != n.arm: bpy.data.objects.remove(o)
    ten = list(n.B); H = nan3([n.H[k] for k in ten]); K = nan3([n.K[k] for k in ten]); n.H0 = dict(zip(ten, H)); n.H1 = {k: Vector(h) for k, h in n.H0.items()}; H = do_hon(n, H, True); K = do_hon(n, K, True); bpy.context.view_layer.objects.active = n.arm; [setattr(b, 'matrix_basis', Matrix()) for b in n.arm.pose.bones]; bpy.ops.object.mode_set(mode='EDIT'); eb = n.arm.data.edit_bones
    for b in eb: b.use_connect = False
    for k, h, t in zip(ten, H, K): eb[k].head = h; eb[k].tail = t
    bpy.ops.object.mode_set(mode='OBJECT'); a = n.arm.data; n.H = {k: a.bones[k].head_local.copy() for k in ten}; n.K = {k: a.bones[k].tail_local.copy() for k in ten}; n.nghi = {k: a.bones[k].matrix_local.to_3x3() for k in ten}; n.cung = []; n.moc = {k: (nan3([m])[0] if np.ndim(m) == 1 else m) for k, m in n.moc.items()}; n._ban_tay(); n.P = nan3(n.P); n.ban_kinh = dict(l=.0165, r=.0186)
    vl = {k: vl_phu('phu_' + k, *q) for k, q in dict(than=(('truoc', 'sau'),), mat=(('mat', 'sau'), .0006, .7), yem=(('yem', 'yem'),), tay=(('tay', 'tay'),), giay=(('giay', 'yem'),), vai=(('truocv', 'sauv'),), mu=(('truoc', 'ben'),)).items()}; n.phu = []
    for tn, me, W, nh, x in L:
        P = lay(me, 'co') @ W[:3, :3].T + W[:3, 3]; P = nan3(P)
        if tn == 'ao':  # ống tay ôm gần bắp tay, khỏi xoè như cánh
            for b_ in 'lr':
                A_, B_ = n.H0['upperarm_' + b_], n.H0['lowerarm_' + b_]; d_ = B_ - A_; L2 = d_ @ d_; u_ = (P - A_) @ d_ / L2; q_ = P - A_ - u_[:, None] * d_; e_ = np.linalg.norm(q_, axis=1); k_ = np.clip((u_ - .05) / .35, 0, 1) * (np.sign(P[:, 0]) == np.sign(A_[0])) * np.clip((.19 - e_) / .03, 0, 1) * np.clip((abs(P[:, 0]) - abs(A_[0]) - .0) / .05, 0, 1); m_ = .070 + .008 * np.tanh((e_ - .085) / .05); P = P + q_ / np.maximum(e_, 1e-6)[:, None] * ((np.minimum(e_, m_) - e_) * k_)[:, None]
        me.vertices.foreach_set('co', P.astype('f4').ravel()); me.update(); N = lay(me, 'normal'); me.materials.clear(); g = tn.split('.')[0]; r = dict(da=.05, baotay=.045, xacap=.075, d=.10, ao=.06, quan=.08, vay=.24, yem=.22, giapda=.20, nep=.21, dai=.21, long_nen=.2, khoa=.004).get(g, .05); r = .015 if g == 'd' and '.' in tn and int(tn.split('.')[1]) > 3 else r
        o = bpy.data.objects.new(tn, me); mot_mat = g == 'baotay'; bpy.context.collection.objects.link(o)
        if nh and me.vertices and not o.vertex_groups: [o.vertex_groups.new(name=k) for k in nh]
        if not nh: o.vertex_groups.new(name=x).add(list(range(len(P))), 1., 'REPLACE')
        if g == 'da' or g == 'Sphere':
            # đầu lấy hình mặt cận cảnh, phần còn lại lấy hình toàn thân
            px = Z0 - P[:, 2] / S; dau_ = (px < 246) & (abs(P[:, 0]) < .13)
            gan_uv(me, P, N, r); me2 = {k: np.empty(len(P) * 3, 'f4') for k in ('uv_t', 'uv_s')}; [me.attributes[k].data.foreach_get('vector', q) for k, q in me2.items()]; ws = np.empty(len(P), 'f4'); me.attributes['sau'].data.foreach_get('value', ws); gan_uv(me, P, N, .085, 'mat', 62)
            wd = np.empty(len(P), 'f4'); me.attributes['sau'].data.foreach_get('value', wd); m2 = {k: np.empty(len(P) * 3, 'f4') for k in me2}; [me.attributes[k].data.foreach_get('vector', q) for k, q in m2.items()]; [me.attributes[k].data.foreach_set('vector', np.where(np.repeat(dau_, 3), m2[k], me2[k])) for k in me2]; me.attributes['sau'].data.foreach_set('value', np.where(dau_, wd, ws).astype('f4'))
            me.materials.append(vl['than']); me.materials.append(vl['mat']); F = np.zeros(len(me.polygons), 'i4'); lt = np.empty(len(me.polygons), 'i4'); me.polygons.foreach_get('loop_start', lt); lv = np.empty(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', lv); F[:] = dau_[lv[lt]]; me.polygons.foreach_set('material_index', F); 
            
            if g == 'da': n.da_moi = (P, o, N)
        else:
            kh_ = tn in TAI and 'tai' or g == 'd' and 'mu' or g == 'giay' and 'giay' or 'than'; gan_uv(me, P, N, r, kh_, chan_=150 if kh_ == 'mu' and tn in ('d', 'd.001', 'd.002', 'd.003') else 9999); me.materials.append(mot_mat and me.attributes['sau'].data.foreach_set('value', np.zeros(len(P), 'f4')) or vl['vai' if g in ('ao', 'vay') else 'yem' if g == 'yem' else 'tay' if g == 'baotay' else {'tai': 'mu'}.get(kh_, kh_)])
        P = do_hon(n, P); me.vertices.foreach_set('co', P.astype('f4').ravel()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        if g == 'dai': n.dai = P
        if tn == 'ao':  # ống tay theo bắp tay, không theo cẳng tay
            for b_ in 'lr':
                G = {q.index: q for q in o.vertex_groups if q.name.startswith('lowerarm') and q.name.endswith('_' + b_)}; U = o.vertex_groups.get('upperarm_' + b_) or o.vertex_groups.new(name='upperarm_' + b_)
                for q in me.vertices:
                    w_ = sum(e.weight for e in q.groups if e.group in G)
                    if w_ > 0: U.add([q.index], w_, 'ADD'); [G[e].remove([q.index]) for e in [e.group for e in q.groups if e.group in G]]
        if g == 'baotay': b_ = 'l' if P[:, 0].mean() > 0 else 'r'; o.vertex_groups.clear(); o.vertex_groups.new(name='lowerarm_tw1_' + b_).add(list(range(len(P))), 1., 'REPLACE')
        m = o.modifiers.new('xuong', 'ARMATURE'); m.object = n.arm; m.use_deform_preserve_volume = True; o.parent = n.arm; n.phu.append(o)
        if g in ('ao', 'vay'): z = o.modifiers.new('mem', 'CORRECTIVE_SMOOTH'); z.factor = .7; z.iterations = 14; z.use_only_smooth = False
    # lông: nhớ xương theo đỉnh da gần nhất, màu theo hình
    P, o, Nd = n.da_moi; cay = cKDTree(P); nh = [g.name for g in o.vertex_groups]; n.soi = []; v3 = vl_soi3()
    for loai, Q in T:
        k, m = Q.shape[:2]; Q = nan3(Q).reshape(k, m, 3); _, i = cay.query(Q[:, 0]); W = np.zeros((k, len(nh)))
        for a_, j in enumerate(i):
            for g in o.data.vertices[j].groups: W[a_, g.group] = g.weight
        W /= np.maximum(W.sum(1, keepdims=True), 1e-6); G = (Q[:, 0] + Q[:, -1]) / 2; px = np.c_[G[:, 0] / S + CX, Z0 - G[:, 2] / S]
        if loai == 'rau': c = mau_anh('mat', np.c_[437 + (px[:, 0] - 437) * 5.35, 450 + (px[:, 1] - 168) * 5.84]); c = np.where((c.max(1) > .16)[:, None], v([.035, .017, .009]), c)
        else:
            b = sau_(px); b[:, 0] = 2 * CX - b[:, 0]; cn = P[i, 1]; w = np.clip(.5 + (G[:, 1] - .0) * 9, 0, 1)[:, None]; c = mau_anh('truoc', px) * (1 - w) + mau_anh('sau', b) * w; xanh = (c[:, 2] > c[:, 0] * .62) | (c[:, 0] > c[:, 1] * 2.6); c[xanh] = v([.13, .062, .030])
        
        if loai == 'long': L_ = np.clip(c @ v([.3, .55, .15]), .025, .30); c = (L_ ** 1.25 * 1.35)[:, None] * v([1.9, .72, .30]) * (.75 + .5 * np.sin(Q[:, 0] @ v([70., 40., 55.])) ** 2)[:, None]
        c = c * RS(3).uniform(.75, 1.25, (k, 1)); 
        if loai == 'long': t_ = np.linspace(0, 1, m)[None, :, None]; Q = Q + Nd[i][:, None] * .030 * t_ ** 1.5 + RS(5).normal(size=(k, 1, 3)) * .006 * t_
        Q = do_hon(n, Q.reshape(-1, 3)).reshape(k, m, 3); o_ = soi_toc(loai, Q, .00042 if loai == 'long' else .00030, vl=v3); at = o_.data.attributes.new('mau', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.c_[np.repeat(c, m, 0) * np.tile((np.linspace(.45, 1.9, m) if loai == 'long' else np.linspace(.72, 1.12, m)), k)[:, None], np.ones(k * m)].astype('f4').ravel()); n.soi.append((o_, Q, W, nh)); print('LONG', loai, k, m)
    # khoá đai xương, phồng tròn cạnh
    a, b = np.meshgrid(np.linspace(-1, 1, 25), np.linspace(-1, 1, 21), indexing='ij'); f_ = lambda c, d: c * np.sqrt(1 - d * d * .32); cx, cz = (432 - CX) * S, (Z0 - 519) * S; X = cx + f_(a, b) * .034; Z = cz + f_(b, a) * .032; D = n.dai; m_ = (abs(D[:, 0] - cx) < .04) & (D[:, 1] < 0); y0 = D[m_, 1].min(); Y = y0 + .004 - .017 * np.clip((1 - np.maximum(abs(a), abs(b)) ** 6), 0, 1) ** .5
    P = np.stack([X, Y, Z], -1).reshape(-1, 3); I = np.arange(25 * 21).reshape(25, 21); o = vat('khoa_moi', P, np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4), np.c_[432 + f_(a, b).ravel() * 14.5, 519 + f_(-b, a).ravel() * 13.5], vl['than'], n.arm); o.vertex_groups.new(name='pelvis').add(list(range(len(P))), .5, 'REPLACE'); o.vertex_groups.new(name='spine_01').add(list(range(len(P))), .5, 'REPLACE'); z = o.modifiers.new('xuong', 'ARMATURE'); z.object = n.arm
    nam0 = n.nam; nho = {}
    def nam(b, k=1.):
        q = (b, round(k, 2), n.ban_kinh[b])
        if q not in nho: nho[q] = nam0(b, k)
        return nho[q]
    n.nam = nam; return s, w, bg, n
def theo_soi(n):
    B = {k: np.array(n.arm.pose.bones[k].matrix @ n.arm.data.bones[k].matrix_local.inverted()) for k in n.B}
    for o, Q, W, nh in n.soi: X = np.einsum('ij,jab->iab', W, np.stack([B[k] for k in nh])); R = np.einsum('iab,imb->ima', X[:, :3, :3], Q) + X[:, None, :3, 3]; o.data.attributes['position'].data.foreach_set('vector', R.astype('f4').ravel()); o.data.update_tag()
def may_(s, vt, nhin, rong, co=(660, 888)):
    c = bpy.data.cameras.new('c'); O = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(O); s.camera = O; c.lens = 85; O.location = vt; O.rotation_euler = (Vector(nhin) - Vector(vt)).to_track_quat('-Z', 'Y').to_euler(); s.render.resolution_x, s.render.resolution_y = co; return O
def anh_sang(s, bg):
    s.view_settings.view_transform = 'Standard'; bg.inputs[0].default_value = (1, .97, .95, 1); bg.inputs[1].default_value = .85; DEN.clear(); den((-1.2, -1.3, 1.6), 1.9, (1, .94, .86), .25); den((1.3, 1.4, 1.), .8, (.85, .92, 1), .3); [setattr(q, 'rotation_euler', (-h_).to_track_quat('-Z', 'Y').to_euler()) for q, h_ in DEN]
    bpy.ops.mesh.primitive_plane_add(size=60); g = bpy.context.object; N = Nut('nen', Roughness=1.); N.dat('Base Color', (.50, .46, .44)); g.data.materials.append(N.m); g.is_shadow_catcher = True; s.render.film_transparent = True; s.render.image_settings.color_mode = 'RGBA'
def vat(ten, P, F, me_uv, vl, cha):
    me = bpy.data.meshes.new(ten); me.from_pydata(v(P).tolist(), [], [list(map(int, q)) for q in F]); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.update()
    for a in ('uv_t', 'uv_s'): me.attributes.new(a, 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', uv(me_uv).ravel())
    me.attributes.new('sau', 'FLOAT', 'POINT'); me.materials.append(vl); o = bpy.data.objects.new(ten, me); bpy.context.collection.objects.link(o); o.parent = cha; return o
def khien3():
    """Khiên: mặt trước, viền, dây đều lấy màu từ hình khiên."""
    e = vd_.khien2(vl_da2('#6b4a2e', 1.2)); vk = vl_phu('khien', ('khien', 'khien'), .0025); vs = vl_da2('#7a5636', 1.3); mo_vl(vs, .3, .85, .4); tay = None
    for o in list(e.children):
        me = o.data; P = lay(me, 'co'); N = lay(me, 'normal')
        if len(P) < 400 and P[:, 1].min() > .03 and np.ptp(P[:, 2]) > .1: bpy.data.objects.remove(o); continue
        px = np.c_[(327 + P[:, 0] / .332 * 210) * 1.3333, (1330 - 888 - P[:, 2] / .632 * 393) * 1.3333 - 3]; [me.attributes.new(a, 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', uv(px).ravel()) for a in ('uv_t', 'uv_s')]; me.attributes.new('sau', 'FLOAT', 'POINT'); me.materials.clear(); me.materials.append(vk)
        if o.name.startswith('mat'): me.materials.append(vs); k = len(me.polygons); me.polygons.foreach_set('material_index', [0] * (k // 2) + [1] * (k - k // 2))
    return e
SC = .00080
def chuy3():
    """Chùy tiện tròn theo hình: gốc toạ độ ở chỗ nắm, đầu hướng +z. Toạ độ hình cỡ 660x888."""
    e = bpy.data.objects.new('chuy', None); bpy.context.collection.objects.link(e); vk = vl_phu('chuy', ('chuy', 'chuy'), .0015); X0, ZN = 329., 660.
    def tien(ten, HS, na=40, nhieu=0):
        HS = v(HS, float); z = np.concatenate([np.linspace(a, b, 9)[:-1] for a, b in zip(HS[:-1, 0], HS[1:, 0])] + [HS[-1:, 0]]); r = np.interp(z, HS[:, 0], HS[:, 1]); a = np.linspace(0, 2 * np.pi, na, endpoint=False); k = len(z); f = np.arctan2(np.sin(a), -np.cos(a)); R_ = np.tile(r[:, None], (1, na))
        if nhieu: g = RS(2); D = np.stack([np.sin(a)[None] * r[:, None], np.cos(a)[None] * r[:, None], np.tile((z - z.mean())[:, None], (1, na))], -1); D /= np.linalg.norm(D, axis=-1, keepdims=True); R_ = R_ * (1 + sum(nhieu * np.sin(D @ g.normal(size=3) * 7 + g.uniform(0, 6)) for _ in range(6)))
        P = np.stack([np.sin(a) * R_, -np.cos(a) * R_, np.tile((ZN - z)[:, None], (1, na))], -1).reshape(-1, 3) * SC; t = abs((a + np.pi) % (2 * np.pi) - np.pi); th = np.where(t > np.pi / 2, np.pi - t, t); u = np.sign(np.sin(a)) * (np.sin(np.minimum(th, 1.)) - np.maximum(th - 1., 0) * .7); px = np.c_[(X0 + (u[None] * r[:, None] * .96)).ravel(), np.repeat(z, na)] * 1.3333; I = np.arange(k * na).reshape(k, na); J = np.roll(I, -1, 1); return vat(ten, P, np.r_[np.stack([I[:-1], J[:-1], J[1:], I[1:]], -1).reshape(-1, 4)[:, ::-1]], px, vk, e)
    tien('can', [(268, 33), (276, 33), (284, 28), (330, 27), (480, 26), (486, 28), (560, 23), (720, 23), (770, 27), (782, 26), (790, 34), (806, 37), (826, 34), (840, 22), (846, 0)]); zc = 155; rr = 90; t = np.linspace(0, np.pi, 24); tien('dau', np.c_[zc - rr * np.cos(t) * .92, np.maximum(rr * np.sin(t), .1)], 56, .012); tien('dai', [(232, 40), (236, 48), (262, 48), (270, 38)])
    for h in [(0, 0, 1)] + [(math.cos(a) * math.cos(b), math.sin(a) * math.cos(b), math.sin(b)) for b, m, d in ((.72, 5, .3), (.0, 7, 0), (-.72, 5, .5)) for a in (np.arange(m) + d) / m * 2 * np.pi]:
        h = hd.chuan(h); q = Vector((0, 0, 1)).rotation_difference(Vector(h)); s_ = np.linspace(0, 1, 7); a = np.linspace(0, 2 * np.pi, 14, endpoint=False); r = 17 * (1 - s_) ** .85 + .3; P = np.stack([np.cos(a)[None] * r[:, None], np.sin(a)[None] * r[:, None], np.tile((74 + 58 * s_)[:, None], (1, 14))], -1).reshape(-1, 3); P = P @ v(q.to_matrix()).T; P = (P + [0, 0, ZN - zc]) * SC; u = np.c_[(X0 + np.cos(a)[None] * r[:, None] * .8).ravel(), np.repeat(78 - 50 * s_, 14)] * 1.3333; I = np.arange(98).reshape(7, 14); J = np.roll(I, -1, 1); vat('gai', P, np.stack([I[:-1], J[:-1], J[1:], I[1:]], -1).reshape(-1, 4), u, vk, e)
    return e
def tao_do(n):
    kh = khien3(); s_ = .72; ong_(kh, np.stack([0 * np.linspace(0, 1, 30), .015 + .09 * np.sin(np.linspace(0, np.pi, 30)) ** .5, np.linspace(-.13, .13, 30)], 1), .0165 / s_, vl_go('#5a3c26'), 12); kh.scale = (s_,) * 3; ch = chuy3(); ch.rotation_mode = 'QUATERNION'; n.do = (kh, ch); n.ban_kinh = dict(l=.0165, r=23.5 * SC)
C_ = lambda *a: v(a, float)
def bo_the(ng):
    """Các thế chính. g: góc thân; cl, cr: bàn chân (x, y, nhấc); bl, br: hướng bàn chân; kp, f: khiên (tay, mặt); cp, d: chùy (tay, trục)."""
    thu = dict(g=C_([4, 0, -10], [4, 0, -3], [3, 0, -3], [3, 0, -2], [-2, 0, 6], [-3, 0, 8]), cl=C_(.35, -.28, 0), cr=C_(-.36, .14, 0), bl=C_(.35, -1, -.42), br=C_(-.6, -1, -.42), dat=C_(0, 0, -.075), kp=C_(.38, -.42, ng - .36), f=C_(.22, -1, .03), cp=C_(-.54, -.20, ng - .60), d=C_(-.78, -.42, .42), ban=C_(-.3, -.3, -.8), cam=C_(.6, -.2, -.2), kh=C_(-.7, .9, -.3), nhin=C_(.03, -1))
    gio = dict(g=C_([5, 0, -20], [3, 0, -7], [2, 0, -10], [0, 0, -6], [-4, 0, 18], [-6, 0, 22]), cl=C_(.24, -.42, 0), cr=C_(-.29, .34, .02), bl=C_(.25, -1, -.42), br=C_(-.55, -1, -.75), dat=C_(0, -.02, -.12), kp=C_(.46, -.42, ng - .30), f=C_(.42, -1, .02), cp=C_(-.45, -.10, ng + .23), d=C_(-.34, .62, .72), ban=C_(.2, -.5, .8), cam=C_(.4, -.9, 0), kh=C_(-1, .1, -.35), nhin=C_(.1, -1))
    giua = dict(gio, g=C_([9, 0, -6], [6, 0, -2], [6, 0, -2], [4, 0, 0], [-8, 0, 4], [-10, 0, 6]), cp=C_(-.34, -.48, ng + .16), d=C_(-.15, -.35, .95), cam=C_(.6, -.6, -.2), ban=C_(.1, -.8, .3), dat=C_(0, -.08, -.13))
    bo = dict(gio, g=C_([14, 0, 8], [9, 0, 5], [9, 0, 7], [7, 0, 5], [-14, 0, -10], [-16, 0, -12]), cp=C_(-.20, -.60, ng - .50), d=C_(.14, -.92, .12), cam=C_(1, .0, -.1), ban=C_(.05, -.25, -1), kh=C_(-1, .6, .1), kp=C_(.48, -.36, ng - .36), f=C_(.40, -1, .02), dat=C_(0, -.13, -.165))
    for q in (thu, gio, giua, bo): q['zk'] = C_(.03, .02, 1)
    trung = dict(thu, g=C_([-8, 4, -16], [-7, 3, -5], [-7, 0, -4], [-5, 0, -2], [14, 0, 4], [16, 6, 4]), dat=C_(-.02, .10, -.10), kp=C_(.46, -.26, ng - .22), f=C_(.5, -1, .25), cp=C_(-.62, -.05, ng - .44), d=C_(-.7, -.2, .75), zk=C_(-.12, .25, 1)); trung.pop('nhin')
    quy = dict(trung, g=C_([-6, 0, -12], [8, 0, 0], [10, 0, 0], [8, 0, 0], [16, 0, 4], [18, 0, 4]), cl=C_(.26, -.34, 0), cr=C_(-.30, .30, .08), br=C_(-.5, -1, -1.4), dat=C_(-.02, .10, -.42), kp=C_(.48, -.22, .72), cp=C_(-.58, -.10, .55), d=C_(-.75, -.5, .1), f=C_(.7, -1, .1))
    do_ = dict(quy, g=C_([-50, 0, -22], [-4, 0, 0], [-2, 0, 0], [0, 0, 0], [16, 0, 0], [14, 0, 0]), cl=C_(.26, -.62, .02), cr=C_(-.36, -.42, .02), br=C_(-.5, -1, .1), bl=C_(.4, -1, .3), dat=C_(0, .20, -.66), kp=C_(.66, .02, .62), cp=C_(-.72, .30, .52), d=C_(-.8, .1, .5), f=C_(.5, -.8, .7), zk=C_(-.2, .8, .7), cam=C_(.3, -.3, .9), kh=C_(-1, .2, -.4))
    nam = dict(do_, g=C_([-86, 0, -26], [-2, 0, 0], [0, 0, 0], [2, 0, 0], [5, 0, 0], [4, 0, 22]), cl=C_(.06, -.78, .06), cr=C_(-.56, -.60, .05), bl=C_(.5, -.45, .8), br=C_(-.8, -.4, .6), dat=C_(0, .14, -.845), kp=C_(.62, .52, .16), f=C_(.10, -.05, 1), zk=C_(-.1, 1, .04), cp=C_(-.62, .62, .10), d=C_(-.80, .30, .05), ban=C_(-.3, .7, 0), cam=C_(0, 0, 1), kh=C_(-.8, -.3, -.3))
    return dict(thu=thu, gio=gio, giua=giua, bo=bo, trung=trung, quy=quy, do=do_, nam=nam)
def tron_the(a, b, t): return {k: a[k] * (1 - t) + b[k] * t for k in a if k in b}
def dat_the(n, T):
    f = hd.chuan(T['f']); zk = hd.chuan(T.get('zk', C_(.03, .02, 1))); f = hd.chuan(f - zk * (f @ zk)); ngang = np.cross(f, zk); dr = hd.chuan(T['d']); K_ = ('pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'); T = dict(T, g=T['g'] + (C_([0] * 3, [0] * 3, [0] * 3, [0] * 3, [-5, 0, 0], [-8, 0, 0]) if 'nhin' in T else 0))
    hd.the(n, {k: tuple(g) for k, g in zip(K_, T['g'])}, dict(l=(tuple(T['cl']), (.3, -1, 0)), r=(tuple(T['cr']), (-.55, -1, 0))), dict(l=dict(p=tuple(T['kp']), d=zk, ban=-ngang, cam=f, khuyu=(.9, .3, -.8)), r=dict(p=tuple(T['cp']), d=dr, ban=T['ban'], cam=T['cam'], khuyu=tuple(T['kh']))), tuple(T['dat']), dict(l=tuple(T['bl']), r=tuple(T['br'])), nhin=tuple(T['nhin']) if 'nhin' in T else None, bu=0)
    theo_soi(n); kh, ch = n.do; hd_M(kh, zk, -f); kh.location = Vector(hd.long(n, 'l')) - hd_R(zk, -f) @ Vector((0, .105, 0)) * kh.scale[0]; ch.location = Vector(hd.long(n, 'r')); ch.rotation_quaternion = Vector(dr).to_track_quat('Z', 'Y'); bpy.context.view_layer.update()
def ghi_moc(n, s, dt, i):
    """Vị trí đầu chùy, tay, hai bàn chân trên ảnh, để vẽ vệt chém và bụi."""
    import json; from bpy_extras.object_utils import world_to_camera_view as w2; bpy.context.view_layer.update(); ch = n.do[1]; X = dict(dau=ch.matrix_world @ Vector((0, 0, (660 - 155) * SC)), tay=ch.matrix_world @ Vector((0, 0, 0)), l=n.Hd['ball_l'], r=n.Hd['ball_r'], than=n.Hd['spine_03']); json.dump({k: list(w2(s, s.camera, Vector(p))) + [p[2]] for k, p in X.items()}, open(f'/tmp/phim/{dt}_{i}.json', 'w'))
def khung(n, dt, i, N):
    """Thế ở khung i trên N của động tác dt: dung, di, danh."""
    B = bo_the(n.H['upperarm_l'].z); u = i / N; s_ = lambda a: math.sin(2 * math.pi * (u + a)); c_ = lambda a: math.cos(2 * math.pi * (u + a)); T = dict(B['thu'])
    if dt == 'dung': h = .5 - .5 * c_(0); T['g'] = T['g'] + C_([0, 0, 0], [-1, 0, 0], [-1.5, 0, 0], [-1, 0, 0], [1.5, 0, 1], [1.5, 0, 1]) * h; T['kp'] = T['kp'] + C_(0, 0, .012) * h; T['cp'] = T['cp'] + C_(-.004, 0, .014) * h; T['dat'] = T['dat'] + C_(0, 0, -.006) * h
    if dt == 'di':
        def chan(p, x, g):  # nửa đầu chân đứng trôi ra sau, nửa sau nhấc bước tới
            p = p % 1
            if p < .56: q = p / .56; y = -.27 + .56 * q; z = 0; d = -.42 + (.30 * (1 - q / .15) if q < .15 else 0) - (.75 * (q - .75) / .25 if q > .75 else 0); z = .035 * max(0, (q - .75) / .25)
            else: q = (p - .56) / .44; e = q * q * (3 - 2 * q); y = .29 - .56 * e; z = .035 * (1 - q) + .13 * math.sin(math.pi * q) ** 1.2; d = -1.17 + 1.05 * e
            return C_(x, y, z), C_(g, -1, d)
        T['cl'], T['bl'] = chan(u, .19, .18); T['cr'], T['br'] = chan(u + .5, -.19, -.20); q = c_(-.03); T['g'] = C_([5, 2.0 * s_(0), -7 * q], [4, -1.5 * s_(0), 3 * q], [3, 0, 5 * q], [2, 0, 3 * q], [-4, 0, -2 * q], [-5, 0, -2 * q]); T['dat'] = C_(.018 * s_(0), -.02, -.050 - .018 * math.cos(4 * math.pi * (u + .02)))
        T['kp'] = C_(.40, -.40 + .03 * q, B['thu']['kp'][2] + .012 * math.cos(4 * math.pi * u)); T['f'] = C_(.35, -1, .03); T['cp'] = C_(-.44, -.12 - .17 * q, B['thu']['cp'][2] + .03 * abs(q)); T['d'] = C_(-.45, -.62 - .1 * q, .60); T['nhin'] = C_(0, -1)
    if dt == 'di': T['zk'] = C_(.03, .02, 1)
    if dt == 'danh': L = [('thu', 'gio', .0), ('thu', 'gio', .5), ('thu', 'gio', .95), ('gio', 'gio', 0), ('giua', 'giua', 0), ('bo', 'bo', 0), ('bo', 'thu', .12), ('bo', 'thu', .6)]; a, b, k = L[i]; T = tron_the(B[a], B[b], k)
    if dt == 'trung': T = tron_the(B['thu'], B['trung'], (.35, 1., .8, .3)[i])
    if dt == 'guc': a, b, k = [('trung', 'quy', 0), ('trung', 'quy', .55), ('quy', 'do', .15), ('do', 'nam', 0), ('do', 'nam', .8), ('nam', 'nam', 0)][i]; T = tron_the(B[a], B[b], k)
    return T
if __name__ == '__main__':
    s, w, bg, n = phu(); s.render.threads_mode = 'FIXED'; s.render.threads = 2; anh_sang(s, bg); s.cycles.samples = int(os.environ.get('MAU', 16)); print('dung', time.time() - t0); THE = os.environ.get('THE', '1') > '0'
    tao_do(n)
    if os.environ.get('PHIM'):  # PHIM='di:0,1,2 danh:3' RONG=440
        R_ = int(os.environ.get('RONG', '440')); g = math.radians(float(os.environ.get('XOAY', '-35'))); e = math.radians(float(os.environ.get('CAO', '38'))); T_ = Vector((0, 0, .95)); may_(s, T_ + Vector((math.sin(g) * math.cos(e), -math.cos(g) * math.cos(e), math.sin(e))) * 9, T_, 0); s.camera.data.type = 'ORTHO'; s.camera.data.ortho_scale = 3.3; s.render.resolution_x, s.render.resolution_y = R_, int(R_ * 1.2); os.makedirs('/tmp/phim', exist_ok=True)
        for q in os.environ['PHIM'].split():
            dt, ds = q.split(':')
            for i in map(int, ds.split(',')): dat_the(n, khung(n, dt, i, 8)); s.render.filepath = f'/tmp/phim/{dt}_{i}.png'; bpy.ops.render.render(write_still=True); ghi_moc(n, s, dt, i); print('KHUNG', dt, i, round(time.time() - t0, 1), flush=True)
        sys.exit()
    if THE: dat_the(n, bo_the(n.H['upperarm_l'].z)[{'1': 'thu', '2': 'gio', '3': 'bo'}[os.environ.get('THE', '1')]])
    if os.environ.get('LUU'): bpy.ops.wm.save_as_mainfile(filepath=os.environ['LUU'])
    A = dict(a=((-2.6, -7.1, 1.35), (.02, 0, 1.09), 95), t=((0, -7.5, 1.35), (.02, 0, 1.03), 100), c=((4.8, -5.7, 1.35), (.02, 0, 1.03), 100), b=((-7.4, -1., 1.35), (0, 0, 1.03), 100), s=((.6, 7.5, 1.35), (0, 0, 1.03), 100), m=((-.6, -7.5, 1.6), (0, -.05, 1.68), 330), p=((-2.4, -7., 1.2), (-.42, -.2, 1.0), 420), k=((6.5, 3.5, 1.6), (.3, -.3, 1.2), 300))
    for k in os.environ.get('GOC', 'tcbs'): p, t, l = A[k]; may_(s, p, t, 0); s.camera.data.lens = l; s.render.filepath = f"/tmp/pa_{k}{os.environ.get('THE', '1')}.png"; s.render.resolution_x, s.render.resolution_y = 880, 1184; bpy.ops.render.render(write_still=True); print(k, time.time() - t0)
