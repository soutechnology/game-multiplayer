"""Người thật: vóc dáng người thường, da ảnh chụp, tóc râu mày mọc từng sợi, mắt ướt. Dữ liệu MakeHuman."""
import os
from nguoi_that import *
from da_toc import moc_toc, soi_toc, vung_dau, vung_rau, rai, Nut, hx
from soi import con
KHO = os.environ.get('KHO', os.path.dirname(os.path.abspath(__file__)) + '/kho'); lin = lambda c: tuple(hx(c))
def anh(N, f, vec=None, mau=True, noi=None):
    im = bpy.data.images.load(f, check_existing=True); im.colorspace_settings.name = 'sRGB' if mau else 'Non-Color'; t = N.t.nodes.new('ShaderNodeTexImage'); t.image = im; t.interpolation = 'Cubic'
    if vec is not None: N.t.links.new(vec, t.inputs[0])
    return t
def da2(n, tep, sang=1., am=(1, 1, 1), bao=1., bui_=.5, rau=0., bong=0.):
    """Da ảnh chụp: màu từ ảnh, lỗ chân lông và nếp nhăn nổi theo chính ảnh, dầu bóng ở mũi trán, bụi đất."""
    o = n.luoi('da', 'body'); m = o.modifiers.new('min', 'SUBSURF'); m.levels = m.render_levels = 2; o.modifiers.move(1, 0); N = Nut('da2'); p = N.tt('nghi'); uv = N.nut('UVMap', 0); T = anh(N, f'{KHO}/{tep}', uv); c = T.outputs[0]
    den = N.nut('RGBToBW', 0, {'Color': c}); mo = anh(N, f'{KHO}/{tep[:-4]}_mo.png', uv); denmo = N.nut('RGBToBW', 0, {'Color': mo.outputs[0]}); ct = N.tinh('SUBTRACT', den, denmo)  # chi tiết nhỏ của ảnh
    h = N.go(N.tinh('MULTIPLY', ct, 6.), .55, .0022); lo = N.nut('TexVoronoi', 0, {'Vector': p, 'Scale': 1100.}); h = N.go(lo, .22, .0006, h); h = N.go(N.on(p, 420, 4), .22, .0007, h)
    c = N.nut('HueSaturation', 0, {'Color': c, 'Saturation': bao, 'Value': sang}); c = N.tron(1., c, tuple(am), 'MULTIPLY')
    c = N.tron(N.ti(N.on(p, 30, 5), .40, .72, 0, .35), c, N.tron(1., c, (.82, .55, .46), 'MULTIPLY'))  # mảng ửng máu
    c = N.tron(N.ti(N.on(p, 210, 3), .64, .74, 0, .35), c, N.tron(1., c, (.50, .36, .28), 'MULTIPLY'))  # tàn nhang, đốm nắng
    if rau:
        a = o.data.attributes.new('rau', 'FLOAT', 'POINT'); P = n.P[v(o['goc'])]; f = vung_rau(n, 1.15, 0., 0.); a.data.foreach_set('value', (f(P, np.tile([0, -1., 0], (len(P), 1))) * rau).astype('f4')); c = N.tron(N.tt('rau', 'Fac'), c, N.tron(1., c, (.45, .40, .42), 'MULTIPLY'))
    kh = N.nut('AmbientOcclusion', 'AO', {'Distance': .012}); c = N.tron(N.ti(kh, .35, .95, .55, 0), c, N.tron(1., c, (.45, .24, .18), 'MULTIPLY'))
    b = N.ti(N.on(p, 11, 8), .50, .72, 0, bui_); c = N.tron(b, c, lin('#5a4530'))
    r = N.tinh('ADD', N.ti(N.on(p, 60, 5), .3, .7, .46 - bong, .66 - bong), N.tinh('MULTIPLY', b, .3))
    N.dat('Base Color', c).dat('Normal', h).dat('Roughness', r).dat('Specular IOR Level', .42).dat('Subsurface Weight', .16).dat('Subsurface Radius', (1., .32, .16)).dat('Subsurface Scale', .010); o.data.materials.append(N.m); n.da = o; return o
def vl_soi2(mau, bac=0., nham=.34):
    """Sợi tóc thật: ánh sáng xuyên qua sợi, mỗi sợi một sắc."""
    m = bpy.data.materials.new('soi2'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); h = t.nodes.new('ShaderNodeBsdfHairPrincipled'); h.parametrization = 'COLOR'; i = t.nodes.new('ShaderNodeHairInfo'); r = t.nodes.new('ShaderNodeValToRGB'); t.links.new(i.outputs['Random'], r.inputs[0]); e = r.color_ramp.elements; e[0].color = (*v(lin(mau)) * .55, 1); e[1].position = 1 - bac if bac else 1.; e[1].color = (*np.clip(v(lin(mau)) * 1.6, 0, 1), 1)
    if bac: q = e.new(min(.999, 1 - bac + .01)); q.color = (.42, .39, .35, 1)
    t.links.new(r.outputs[0], h.inputs['Color']); h.inputs['Roughness'].default_value = nham; h.inputs['Radial Roughness'].default_value = .45; h.inputs['IOR'].default_value = 1.33; t.links.new(h.outputs[0], o.inputs[0]); return m
def soi_dau(n, Q, bk, vl, xuong='head'): o = soi_toc('soi', np.asarray(Q), bk, vl=vl); n.gan_cung(o, xuong); return o
def may2(n, mau='#1a120d', so=420, gian=0., day=1.):
    M = n.moc; Q = moc_toc(n, _may(n, gian, day), so, .0105, lambda P, N: np.c_[np.sign(P[:, 0]), 0 * P[:, 0], .55 - 14 * (abs(P[:, 0]) - .024)], k=6, xoan=.04, cung=.86, day=.0010, seed=3, nang=0, tan=.22, tra=True); return soi_dau(n, Q, .00011, vl_soi2(mau))
def _may(n, gian, day):
    M = n.moc
    def f(P, N):
        w = 0
        for k, e in ((1, M['l']), (-1, M['r'])):
            x = (P[:, 0] - e[0]) * k; z = P[:, 2] - e[2] - np.interp(x, [-.020, .014, .030], [.0150 - .0045 * gian, .0215, .0155]); w = w + (x > -.021) * (x < .031) * np.exp(-(z / (.0036 * day * np.interp(x, [-.02, .0, .030], [1.1, 1, .45]))) ** 2) * (P[:, 1] < e[1] + .02)
        return w * (w > .12)
    return f
def mat2(n, mong='brown', doc=0., ngang=0., k=1.):
    """Mắt: ảnh mống mắt thật, giác mạc trong bọc ngoài, tròng trắng hơi vàng đỏ. ngang, doc: liếc (độ)."""
    im = f'{KHO}/{mong}_mong.png'
    for b in 'lr':
        c, r = n.moc[b], n.moc['bk'] * k
        for lop in (0, 1):
            R = r * (1. if not lop else 1.012); bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=48, radius=R); o = bpy.context.object; bpy.ops.object.shade_smooth(); P = np.empty(len(o.data.vertices) * 3, 'f4'); o.data.vertices.foreach_get('co', P); P = P.reshape(-1, 3); g = np.arccos(np.clip(P[:, 2] / R, -1, 1)) / math.radians(28)
            if not lop: P[:, 2] -= r * .10 * np.clip(1 - g, 0, 1) ** .5 * (g < 1)
            else: P[:, 2] += r * .11 * np.clip(1 - g ** 2, 0, 1)
            o.data.vertices.foreach_set('co', P.ravel()); d = Vector((math.sin(math.radians(ngang)), -math.cos(math.radians(ngang)), math.sin(math.radians(doc)))).normalized(); o.matrix_basis = Matrix.Translation(c) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
            if lop:
                m = bpy.data.materials.new('giacmac'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); O = t.nodes.new('ShaderNodeOutputMaterial'); G = t.nodes.new('ShaderNodeBsdfGlossy'); G.inputs['Roughness'].default_value = .03; T = t.nodes.new('ShaderNodeBsdfTransparent'); F = t.nodes.new('ShaderNodeFresnel'); F.inputs[0].default_value = 1.38; X = t.nodes.new('ShaderNodeMixShader'); t.links.new(F.outputs[0], X.inputs[0]); t.links.new(T.outputs[0], X.inputs[1]); t.links.new(G.outputs[0], X.inputs[2]); t.links.new(X.outputs[0], O.inputs[0]); o.data.materials.append(m); o.visible_shadow = False
            else:
                N = Nut('mat2', Roughness=.35); p = N.nut('TexCoord', 3); q = N.nut('VectorMath', 0, {0: p, 1: (1 / r,) * 3}, operation='MULTIPLY'); s = N.t.nodes.new('ShaderNodeSeparateXYZ'); N.dat(0, q, s); L = N.nut('VectorMath', 1, {0: N.nut('CombineXYZ', 0, {0: s.outputs[0], 1: s.outputs[1]})}, operation='LENGTH'); rm = .47; uv = N.nut('CombineXYZ', 0, {0: N.tinh('ADD', N.tinh('MULTIPLY', s.outputs[0], .5 / rm), .5), 1: N.tinh('ADD', N.tinh('MULTIPLY', s.outputs[1], .5 / rm), .5)}); A = anh(N, im, uv); mo = N.tron(1., A.outputs[0], (.85, .85, .85), 'MULTIPLY'); truoc = N.tinh('GREATER_THAN', s.outputs[2], 0.)
                tr = N.tron(N.ti(L, .5, 1.), lin('#d8cec2'), lin('#a86a58')); tr = N.tron(N.ti(N.on(q, 7, 6, (1, 1, 1)), .52, .60, 0, .35), tr, lin('#a5463a')); N.dat('Base Color', N.tron(N.tinh('MULTIPLY', N.ti(L, .43, .485, 1, 0), truoc), tr, mo)).dat('Subsurface Weight', .1).dat('Subsurface Scale', .002).dat('Specular IOR Level', .3); o.data.materials.append(N.m)
            n.gan_cung(o, 'head')
    # mi mắt từng sợi, răng, lưỡi
    N = Nut('rang', Roughness=.28, Base_Color=lin('#b7a27c')); o = n.luoi('rang', ['helper-upper-teeth', 'helper-lower-teeth']); m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = 1; o.data.materials.append(N.m); N = Nut('luoi', Roughness=.35, Base_Color=lin('#7a3a35')); o = n.luoi('luoi', 'helper-tongue'); o.data.materials.append(N.m)
    P = n.P; W = []; g = RS(4)
    for b in 'lr':
        for i, (dai, nga) in ((1, (.0045, -.4)), (2, (.0085, .55))):
            ix = nhom_dinh(f'helper-{b}-eyelashes-{i}'); Q = P[ix]; c = n.moc[b]; d = np.linalg.norm(Q - c, axis=1); goc_ = Q[d < np.median(d)]; goc_ = goc_[np.argsort(goc_[:, 0])]
            if len(goc_) < 4: continue
            t = np.linspace(0, 1, len(goc_)); u = np.sort(g.uniform(.03, .97, 90)); A = np.stack([np.interp(u, t, goc_[:, j]) for j in range(3)], 1); H = A - c; H[:, 2] *= .4; H /= np.linalg.norm(H, axis=1, keepdims=True); H[:, 0] += g.normal(0, .14, len(H)); s = np.linspace(0, 1, 6)[None, :, None]; L = dai * g.uniform(.7, 1.1, len(H))[:, None, None]; W.append(A[:, None] + H[:, None] * s * L + v([0, 0, 1.]) * nga * L * s ** 2)
    soi_dau(n, np.concatenate(W), .00009, vl_soi2('#0c0806'))
# ---------- Khung xương có khúc xoay, tay chân gập đúng khớp ----------
import nguoi_that as nt_
def khung(a, b):
    """Ma trận trục từ hướng xương a và trục bản lề b."""
    a = Vector(a).normalized(); b = Vector(b); b = (b - a * b.dot(a)).normalized(); c = a.cross(b); return Matrix((a, b, c)).transposed()
def quay_khung(a0, b0, a1, b1): return (khung(a1, b1) @ khung(a0, b0).transposed()).to_quaternion()
def goc_xoan(q, h):
    """Góc xoắn của q quanh trục h."""
    h = Vector(h).normalized(); return 2 * math.atan2(Vector((q.x, q.y, q.z)).dot(h), q.w)
def gon_(a): return (a + math.pi) % (2 * math.pi) - math.pi
TW = {'upperarm': ('upperarm_tw_', [.0], ), 'lowerarm': ('lowerarm_tw', [.34, .72])}
class Nguoi2(Nguoi):
    """Thêm khúc xoay ở bắp tay và cẳng tay; vai nâng theo tay; ngón khép tới khi chạm cán."""
    def __init__(s, *a, **k): s.ban_kinh = {}; super().__init__(*a, **k)
    def _moc(s, h):
        if h.get('strategy') == 'PHA': a, b, t = h['pha']; return s._moc(a) * (1 - t) + s._moc(b) * t
        return super()._moc(h)
    def _xuong(s):
        B, W = nt_.xuong(); B = dict(B)
        for b in 'lr':
            for goc_, ds in (('upperarm_', (('upperarm_tw_', .02),)), ('lowerarm_', (('lowerarm_tw1_', .36), ('lowerarm_tw2_', .74)))):
                g = B[goc_ + b]
                for ten, t in ds: B[ten + b] = dict(g, head=dict(strategy='PHA', pha=(g['head'], g['tail'], t)), tail=dict(strategy='PHA', pha=(g['head'], g['tail'], min(1., t + .2))), parent=goc_ + b)
        cu = nt_._r['game_engine']; nt_._r['game_engine'] = (B, W)
        try: super()._xuong()
        finally: nt_._r['game_engine'] = cu
    def _trong(s):
        W = super()._trong(); I = {n: i for i, n in enumerate(s.ten_x)}
        for b in 'lr':
            A, C = v(s.H['lowerarm_' + b]), v(s.H['hand_' + b]); t = (s.P - A) @ (C - A) / ((C - A) @ (C - A)); w = W[:, I['lowerarm_' + b]].copy(); x = np.clip(t, 0, 1); a = np.interp(x, [.05, .40, .75, 1], [1, 0, 0, 0]); c = np.interp(x, [.40, .82], [0, 1]); W[:, I['lowerarm_' + b]] = w * a; W[:, I['lowerarm_tw1_' + b]] = w * (1 - a) * (1 - c); W[:, I['lowerarm_tw2_' + b]] = w * (1 - a) * c
            A, C = v(s.H['upperarm_' + b]), v(s.H['lowerarm_' + b]); t = (s.P - A) @ (C - A) / ((C - A) @ (C - A)); w = W[:, I['upperarm_' + b]].copy(); a = np.interp(t, [.10, .65], [1, 0]); W[:, I['upperarm_tw_' + b]] = w * a; W[:, I['upperarm_' + b]] = w * (1 - a)
        return W
    def diem_nam(s, b, sau=None):
        r = s.ban_kinh.get(b, .018); sau = r + .0135 if sau is None else sau; I, P = v(s.H['index_01_' + b]), v(s.H['pinky_01_' + b]); return Vector((I + P) / 2 * .80 + v(s.H['hand_' + b]) * .20 + v(s.long_tay[b]) * sau)
    def nam(s, b, k=1.):
        """k=1: khép từng đốt tới khi chạm cán bán kính ban_kinh[b]; k nhỏ hơn: tay mở dần."""
        r = s.ban_kinh.get(b, .018); C = v(s.diem_nam(b)); a = v(s.truc_nam[b]); lg = v(s.long_tay[b]); R = {}; kc = lambda X: np.linalg.norm(np.cross(X - C, a), axis=-1)
        giua = v(s.K['middle_01_' + b] - s.H['middle_01_' + b]); giua = giua - lg * (giua @ lg); giua /= np.linalg.norm(giua)
        d = 1 if (Quaternion(a, .3) @ Vector(giua)).dot(Vector(lg)) > 0 else -1
        for f, day in (('index', .0085), ('middle', .0088), ('ring', .0083), ('pinky', .0086)):
            q = Quaternion(); J = v(s.H[f'{f}_01_{b}'])
            for i, (tran, nh) in enumerate(((86, 1.), (100, .92), (66, .82))):
                x = f'{f}_0{i + 1}_{b}'; e = Quaternion()
                if i == 0:  # khép các ngón song song nhau
                    h = v(s.K[x] - s.H[x]); h = h - lg * (h @ lg); h /= np.linalg.norm(h); e = Quaternion(Vector(lg), math.atan2(np.cross(h, giua) @ lg, h @ giua) * .95)
                T = s.K[x] - s.H[x]; g = 0
                for g in np.arange(0, tran + .1, 2.):
                    qq = q @ Quaternion(a, d * math.radians(g)) @ e; X = J + v(qq @ T)  # đầu đốt vừa về tới vòng tròn quanh cán thì dừng
                    if kc(X) <= (r + day * nh) * (1.10 if i == 0 else 1.0): break
                g = g * k; e2 = Quaternion(a, d * math.radians(g)) @ e; ax, an = e2.to_axis_angle(); R[x] = (tuple(ax), math.degrees(an)); q = q @ e2; J = J + v(q @ T)
        # ngón cái: vòng qua cán, úp lên lưng ngón trỏ và ngón giữa, không được xuyên ngón nào
        from scipy.optimize import minimize
        dot = []
        for f, day in (('index', .0082), ('middle', .0085), ('ring', .0080)):
            q = Quaternion(); J = v(s.H[f'{f}_01_{b}'])
            for i in range(3): x = f'{f}_0{i + 1}_{b}'; ax, g = R[x]; q = q @ Quaternion(ax, math.radians(g)); X = J + v(q @ (s.K[x] - s.H[x])); dot.append((J, X, day, f, i)); J = X
        dau = {(f, i): (A, B) for A, B, _, f, i in dot}; O = (dau['index', 2][0] * .75 + dau['middle', 2][0] * .25); ra = O - C; ra = ra - a * (ra @ a); ra /= np.linalg.norm(ra); dich = O + ra * .0165
        J0 = v(s.H['thumb_01_' + b]); T = [s.K[f'thumb_0{i}_{b}'] - s.H[f'thumb_0{i}_{b}'] for i in (1, 2, 3)]; c = T[1].normalized().cross((Vector(C) - s.H['thumb_01_' + b]).normalized()).normalized()
        def xuoi(u):
            w = Vector(u[:3]); q = Quaternion(w.normalized(), w.length) if w.length > 1e-6 else Quaternion(); J = J0; Z = [J]
            for i in range(3): q = q if not i else q @ Quaternion(c, u[2 + i]); J = J + v(q @ T[i]); Z.append(J)
            return Z
        def doan(A, B, P, Q, m=7):  # khoảng cách gần đúng giữa hai đoạn
            t = np.linspace(0, 1, m)[:, None]; X = A + (B - A) * t; e = Q - P; w = np.clip((X - P) @ e / (e @ e), 0, 1)[:, None]; return np.linalg.norm(X - P - w * e, axis=1)
        def gia(u):
            Z = xuoi(u); y = 30 * np.linalg.norm(Z[3] - dich) ** 2 * 1e2 + .035 * (u[:3] @ u[:3]) + .02 * (u[3:] @ u[3:])
            for i, rr in ((1, .0092), (2, .0088)):
                X = Z[i] + (Z[i + 1] - Z[i]) * np.linspace(0, 1, 7)[:, None]; y += 4e4 * (np.maximum(r + rr - kc(X), 0) ** 2).sum()
                for A, B, day, f, _ in dot: y += 4e4 * (np.maximum(rr + day - doan(Z[i], Z[i + 1], A, B), 0) ** 2).sum()
            return y
        gh = [(-.9, .9)] * 3 + [(0, 1.0), (0, 1.25)]; tot = min((minimize(gia, u0, method='L-BFGS-B', bounds=gh, options=dict(maxiter=120)) for u0 in ([0, 0, 0, .4, .4], [*(v(c) * .5), .5, .5], [*(v(c) * -.4), .7, .7], [*(a * .4), .5, .6], [*(a * -.4), .5, .6])), key=lambda e: e.fun)
        u = tot.x * k; w = Vector(u[:3]); R[f'thumb_01_{b}'] = (tuple(w.normalized()) if w.length > 1e-6 else (1, 0, 0), math.degrees(w.length)); R[f'thumb_02_{b}'] = (tuple(c), math.degrees(u[3])); R[f'thumb_03_{b}'] = (tuple(c), math.degrees(u[4])); Z = xuoi(tot.x); print('CAI', b, round(tot.fun, 3), 'xa dich mm', round(np.linalg.norm(Z[3] - dich) * 1e3, 1), 'hut', round(min(doan(Z[i], Z[i + 1], A, B).min() - day - .009 for i in (1, 2) for A, B, day, _, _ in dot) * 1e3, 1), 'can', round(min(kc(Z[i]) - r - .009 for i in (2, 3)) * 1e3, 1))
        return R
    def dang(s, x=None, huong=None, dat=(0, 0, 0), truc=None, cam=None):
        x, huong, truc, cam = x or {}, dict(huong or {}), truc or {}, cam or {}; Q, H = {}, {}; pb = s.arm.pose.bones
        for n in s.thu_tu:
            c = s.B[n]['parent']; q = Q[c].copy() if c else Quaternion(); b = n[-1]; g = n[:-1]
            if n in x: r = [math.radians(a) for a in x[n]]; q = q @ Quaternion((0, 0, 1), r[2]) @ Quaternion((1, 0, 0), r[0]) @ Quaternion((0, 1, 0), r[1])
            if g == 'clavicle_' and 'upperarm_' + b in huong:  # xương đòn nâng và đưa theo cánh tay
                U = Vector(huong['upperarm_' + b]).normalized(); U = q.inverted() @ U; k = 1 if b == 'l' else -1; nang = math.degrees(math.asin(np.clip(U.z, -1, 1))); toi = math.degrees(math.atan2(-U.y, max(.25, U.x * k)))
                q = q @ Quaternion((0, 1, 0), -k * math.radians(np.interp(nang, [-40, 0, 80], [0, 7, 30]))) @ Quaternion((0, 0, 1), -k * math.radians(np.interp(toi, [-60, 0, 80], [-14, 0, 20])))
            if n in truc: q = q @ Quaternion(truc[n][0], math.radians(truc[n][1]))
            if n in huong:
                h = huong[n]; h, xo = h if isinstance(h[0], (tuple, list, Vector)) else (h, 0); h = Vector(h).normalized()
                doi = dict(upperarm_=('upperarm_', 'lowerarm_', 'hand_'), lowerarm_=('upperarm_', 'lowerarm_', 'hand_'), thigh_=('thigh_', 'calf_', 'foot_'), calf_=('thigh_', 'calf_', 'foot_')).get(g)
                if doi and doi[0] + b in huong and doi[1] + b in huong:  # bản lề khuỷu, gối vuông góc mặt gập
                    a0, a1, a2 = (s.H[z + b] for z in doi); u0, l0 = (a1 - a0).normalized(), (a2 - a1).normalized(); h0 = Vector((1, 0, 0)) if g in ('thigh_', 'calf_') else s.ban_le(b); U, L = (Vector(huong[z + b]).normalized() for z in doi[:2]); h1 = U.cross(L)
                    if h1.length > .06:
                        h1.normalize(); dau_ = 1 if (Quaternion(h0, .5) @ u0).dot(l0) > (Quaternion(h0, -.5) @ u0).dot(l0) else -1
                        if g in ('thigh_', 'calf_'): dau_ = 1; h1 = h1 if h1.dot(Q[s.B['thigh_' + b]['parent']] @ h0) > 0 else -h1
                        q = quay_khung(u0 if g == doi[0] else l0, h0, h, h1 * dau_)
                    else: q = (q @ (s.K[n] - s.H[n])).normalized().rotation_difference(h) @ q
                else: q = (q @ (s.K[n] - s.H[n])).normalized().rotation_difference(h) @ q
                if xo: q = Quaternion(h, math.radians(xo)) @ q
            if g == 'hand_' and b in cam:
                h = (q @ (s.K[n] - s.H[n])).normalized(); w = q @ s.truc_nam[b]; d = Vector(cam[b]); w, d = (w - h * w.dot(h)).normalized(), (d - h * d.dot(h)).normalized(); q = Quaternion(h, math.atan2(w.cross(d).dot(h), w.dot(d))) @ q
            Q[n] = q; H[n] = H[c] + Q[c] @ (s.H[n] - s.H[c]) if c else s.H[n] + Vector(dat)
        for b in 'lr':  # chia dần độ xoắn dọc cẳng tay và bắp tay
            a = (H['hand_' + b] - H['lowerarm_' + b]).normalized(); t = gon_(goc_xoan(Q['hand_' + b] @ Q['lowerarm_' + b].inverted(), a)); s.xoan = {**getattr(s, 'xoan', {}), b: math.degrees(t)}
            for ten, f in (('lowerarm_tw1_', .42), ('lowerarm_tw2_', .85)): Q[ten + b] = Quaternion(a, t * f) @ Q['lowerarm_' + b]
            a = (H['lowerarm_' + b] - H['upperarm_' + b]).normalized(); c = Q['clavicle_' + b]; g0 = (c @ (s.H['lowerarm_' + b] - s.H['upperarm_' + b])).normalized(); q0 = g0.rotation_difference(a) @ c; t = gon_(goc_xoan(Q['upperarm_' + b] @ q0.inverted(), a)); s.xoan_vai = {**getattr(s, 'xoan_vai', {}), b: math.degrees(t)}; Q['upperarm_tw_' + b] = Quaternion(a, t * .35) @ q0
            for ten, cha in (('upperarm_tw_', 'upperarm_'), ('lowerarm_tw1_', 'lowerarm_'), ('lowerarm_tw2_', 'lowerarm_')): H[ten + b] = H[cha + b] + Q[cha + b] @ (s.H[ten + b] - s.H[cha + b])
        s.Q, s.Hd = Q, H
        for n in s.thu_tu:
            c = s.B[n]['parent']; M = Matrix.Translation(H[n]) @ (Q[n].to_matrix() @ s.nghi[n]).to_4x4(); R = s.arm.data.bones[n].matrix_local
            if c: Mc = Matrix.Translation(H[c]) @ (Q[c].to_matrix() @ s.nghi[c]).to_4x4(); Rc = s.arm.data.bones[c].matrix_local; pb[n].matrix_basis = (Rc.inverted() @ R).inverted() @ (Mc.inverted() @ M)
            else: pb[n].matrix_basis = R.inverted() @ M
        for o, n, M in s.cung: o.matrix_basis = Matrix.Translation(H[n]) @ Q[n].to_matrix().to_4x4() @ Matrix.Translation(-s.H[n]) @ M
        bpy.context.view_layer.update()
    def ban_le(s, b):
        """Trục khuỷu lúc nghỉ: vuông góc cánh tay và hướng mỏm khuỷu, suy từ hàng khớp ngón và lòng bàn tay."""
        a0, a1, a2 = (s.H[z + b] for z in ('upperarm_', 'lowerarm_', 'hand_')); h = (a1 - a0).cross(a2 - a1)
        return h.normalized() if h.length > .004 else Vector((0, 0, 1.))
