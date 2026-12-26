"""Tướng 3D từ Tripo: nhập mô hình, đặt thế bằng vị trí tay nắm đồ, đồ bám theo tay. Mặt nhìn +x, tay trái +y."""
import bpy, math, os, sys, json, numpy as np
from mathutils import Vector as V, Matrix, Quaternion as Q
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
def khung(a, b): a = a.normalized(); b = (b - a * b.dot(a)).normalized(); return Matrix((a, b, a.cross(b))).transposed()
def quay(a0, b0, a1, b1): return (khung(a1, b1) @ khung(a0, b0).transposed()).to_quaternion()
def tr_(x, y, z): return Q((0, 0, 1), math.radians(z)) @ Q((0, 1, 0), math.radians(y)) @ Q((1, 0, 0), math.radians(x))
lerp = lambda a, b, t: a + (b - a) * t
def tron(a, b, t):
    if isinstance(a, dict): return {k: tron(a[k], b[k], t) if k in b else a[k] for k in a}
    if isinstance(a, (tuple, list)): return tuple(tron(x, y, t) for x, y in zip(a, b))
    return lerp(a, b, t) if not isinstance(a, (str, bool, type(None))) else a
def nhap(tep):
    co = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=tep); return [o for o in bpy.data.objects if o not in co]
def mem(o, spec=.25):
    for m in o.data.materials:
        for n in m.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED': n.inputs['Specular IOR Level'].default_value = spec
class Do:
    """Đồ cầm tay: gốc tại đầu dưới trục cán, trục cán theo +z, dài 'dai'."""
    def __init__(z, tep, dai, phan=None, can=(0, 1), xoay=None):
        moi = nhap(tep); o = z.o = [x for x in moi if x.type == 'MESH'][0]; mem(o); o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix(); [bpy.data.objects.remove(x) for x in moi if x != o]
        if phan:
            import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not phan[0] < v.co.y < phan[1]], context='VERTS'); bm.to_mesh(o.data); bm.free()
        P = np.array([v.co for v in o.data.vertices]); lo, hi = P.min(0), P.max(0); h = hi[2] - lo[2]; c = P[(P[:, 2] > lo[2] + can[0] * h) & (P[:, 2] < lo[2] + can[1] * h)]; cx, cy = (c.min(0) + c.max(0))[:2] / 2; z.k = k = dai / h; z.dai = dai; z.rc = float(np.ptp(c[:, 0]) / 2 * k)
        o.data.transform((xoay or Matrix()) @ Matrix.Scale(k, 4) @ Matrix.Translation((-cx, -cy, -lo[2]))); o.rotation_mode = 'QUATERNION'
    def dat(z, G, d, huong, u):
        """điểm cách gốc u*dai nằm ở G, trục +z của đồ theo d, trục +x của đồ hướng về 'huong'"""
        d = V(d).normalized(); h = V(huong); h = (h - d * h.dot(d)).normalized(); z.o.rotation_quaternion = Matrix((h, d.cross(h), d)).transposed().to_quaternion(); z.o.location = V(G) - d * z.dai * u
class Tuong:
    def __init__(z, tep, rc=.014):
        moi = nhap(tep); z.arm = [o for o in moi if o.type == 'ARMATURE'][0]; z.than = [o for o in moi if o.type == 'MESH' and o.vertex_groups][0]; [bpy.data.objects.remove(o) for o in moi if o not in (z.arm, z.than)]
        z.arm.animation_data_clear(); mem(z.than); z.LE, z.LV, z.XO = [], [], {}
        for p in z.arm.pose.bones: p.rotation_mode = 'QUATERNION'
        z.B = B = z.arm.data.bones; z.H = H = {b.name: b.head_local.copy() for b in B}; z.K = {b.name: b.tail_local.copy() for b in B}; z.TT = []
        def di(b): z.TT.append(b.name); [di(c) for c in b.children]
        [di(b) for b in B if not b.parent]; z.TAY = {}
        for b in 'lr':
            a = (H['pinky_01_' + b] - H['index_01_' + b]).normalized(); u = (H['middle_01_' + b] - H['hand_' + b]).normalized(); n = a.cross(u).normalized(); g = V((0, -1 if b == 'l' else 1, -.6)); n = n if n.dot(g) > 0 else -n
            z.TAY[b] = dict(a=a, n=n, u=u, r=rc, nam=None, d=1 if (Q(a, .3) @ u).dot(n) > 0 else -1); z.ban(b, rc)
        z.chan = {b: (tuple(H['foot_' + b]), 0.) for b in 'lr'}
    def ban(z, b, r): H = z.H; Y = z.TAY[b]; Y['nam'] = (H['index_01_' + b] + H['pinky_01_' + b]) / 2 * .72 + H['hand_' + b] * .28 + Y['n'] * (r + .011)
    def duoi(z, p, b, x, tc, kh, gap=0.):
        """hướng bàn tay sao cho cổ tay duỗi thẳng theo cẳng tay (gap: độ gập thêm), chỉ xoay quanh trục cán nên vũ khí không đổi hướng"""
        Y = z.TAY[b]; n_ = '_' + b; up, lo, ha = z.H['upperarm' + n_], z.H['lowerarm' + n_], z.H['hand' + n_]; l1, l2 = (lo - up).length, (ha - lo).length; G = V(p['tay'][b][0]); f = (G - x).normalized(); f0 = (ha - lo).normalized(); u0 = Q(Y['a'], math.radians(gap)) @ f0
        for _ in range(14):
            q = quay(Y['a'], u0, tc, f); D = G - q @ (Y['nam'] - ha) - x; d = min(D.length, (l1 + l2) * .995); D.normalize(); c = (l1 ** 2 + d ** 2 - l2 ** 2) / (2 * l1 * d); po = (kh - D * kh.dot(D)).normalized(); E = x + D * l1 * c + po * l1 * math.sqrt(max(0, 1 - c * c)); f = f.lerp((x + D * d - E).normalized(), .6).normalized()
        return quay(Y['a'], u0, tc, f)
    THANG = {}
    def dat(z, p):
        """p: pelvis (vị trí lệch, góc), spine góc mỗi đốt, dau, tay {b: (nắm, trục cán, hướng lòng bàn tay, khuỷu, co ngón)}, chan {b: (cổ chân, xoay)}"""
        R, X = {}, {}; ps = p['spine']; ch = {}
        for n in z.TT:
            c = z.B[n].parent.name if z.B[n].parent else None; q = R[c].copy() if c else Q(); x = X[c] + R[c] @ (z.H[n] - z.H[c]) if c else z.H[n].copy()
            if n == 'pelvis': x = z.H[n] + V(p['vt']); q = tr_(*p['xoay'])
            elif n.startswith('spine'): q = q @ tr_(*[a / 5 for a in ps])
            elif n in ('neck_01', 'neck_02', 'head'): q = q @ tr_(*[a / 3 for a in p['dau']])
            if n in p.get('them', {}): q = q @ tr_(*p['them'][n][:3]) @ Q((z.K[n] - z.H[n]).normalized(), math.radians(p['them'][n][3] if len(p['them'][n]) > 3 else 0))
            t, b = n[:-2], n[-1]
            if t in ('thigh', 'calf', 'foot', 'ball') and n[-2] == '_':
                if t == 'thigh':
                    W, yaw = p['chan'][b]; l1, l2 = (z.H['calf_' + b] - z.H[n]).length, (z.H['foot_' + b] - z.H['calf_' + b]).length; D = V(W) - x; d = min(D.length, (l1 + l2) * .9985); D.normalize(); c_ = (l1 ** 2 + d ** 2 - l2 ** 2) / (2 * l1 * d); po = V((1, .35 if b == 'l' else -.35, 0)); po = (po - D * po.dot(D)).normalized(); E = x + D * l1 * c_ + po * l1 * math.sqrt(max(0, 1 - c_ * c_)); F = x + D * d; r1, r2 = z.H['calf_' + b] - z.H[n], z.H['foot_' + b] - z.H['calf_' + b]; q = quay(r1, V((1, 0, 0)), E - x, po); ch[b] = (quay(r2, V((1, 0, 0)), F - E, po), Q((0, 0, 1), math.radians(yaw)))
                elif t == 'calf': q = ch[b][0]
                elif t == 'foot': q = ch[b][1]
            if t == 'clavicle': q = q @ tr_(*p.get('vai', {}).get(b, (0, 0, 0)))
            if t in ('upperarm', 'lowerarm', 'hand'):
                Y = z.TAY[b]
                if t == 'upperarm':
                    G, tc, lg, kh, co = p['tay'][b]; tc, lg = V(tc).normalized(), V(lg); qh = z.duoi(p, b, x, tc, V(kh), z.THANG[b]) if b in z.THANG and kh is not None else quay(Y['a'], Y['n'], tc, lg); W = V(G) - qh @ (Y['nam'] - z.H['hand_' + b]); l1, l2 = (z.H['lowerarm_' + b] - z.H[n]).length, (z.H['hand_' + b] - z.H['lowerarm_' + b]).length; D = W - x; z.LE.append(max(0, D.length - (l1 + l2) * .995)); z.LV.append(D.normalized() * z.LE[-1]); d = min(D.length, (l1 + l2) * .995); D.normalize(); c_ = (l1 ** 2 + d ** 2 - l2 ** 2) / (2 * l1 * d); po = V(kh) if kh is not None else D.cross(R[c] @ ((R[c].inverted() @ D).normalized() and (z.H['lowerarm_' + b] - z.H[n]).normalized().rotation_difference(R[c].inverted() @ D) @ (z.H['lowerarm_' + b] - z.H[n]).cross(z.H['hand_' + b] - z.H['lowerarm_' + b]).normalized())); po = (po - D * po.dot(D)).normalized(); E = x + D * l1 * c_ + po * l1 * math.sqrt(max(0, 1 - c_ * c_)); F = x + D * d
                    r1, r2 = z.H['lowerarm_' + b] - z.H[n], z.H['hand_' + b] - z.H['lowerarm_' + b]; n0 = r1.cross(r2); n0 = n0.normalized() if n0.length > 1e-5 else V((0, 0, 1)); n1 = (E - x).cross(F - E).normalized(); n0_ = n0 if (n0.cross(r1)).dot(V((-1, 0, 0))) or 1 else n0; q = quay(r1, n0_, E - x, n1); q2 = quay(r2, n0_, F - E, n1)
                    # cẳng tay xoay theo bàn tay một phần
                    ax = (F - E).normalized(); qr = qh @ q2.inverted(); tw = 2 * math.atan2(V((qr.x, qr.y, qr.z)).dot(ax), qr.w); tw = (tw + math.pi) % (2 * math.pi) - math.pi; ch['t' + b] = (q2, qh, ax, tw, co); z.XO[b] = math.degrees(tw)
                elif t == 'lowerarm': q2, qh, ax, tw, co = ch['t' + b]; q = Q(ax, tw * .25) @ q2
                else: q = ch['t' + b][1]
            if n.startswith('lowerarm_twist'): q2, qh, ax, tw, co = ch['t' + b]; q = Q(ax, tw * (.85 if '_01_' in n else .55)) @ q2
            f = n.split('_')
            if f[0] in ('index', 'middle', 'ring', 'pinky', 'thumb') and f[1] in ('01', '02', '03'):
                Y = z.TAY[b]; co = ch['t' + b][4]
                if f[0] == 'thumb': a = (z.K[n] - z.H[n]).normalized().cross(Y['nam'] - z.H[n]).normalized(); a = Y['n'].cross(z.H['index_01_' + b] - z.H['thumb_01_' + b]).normalized() if f[1] == '01' else a; q = q @ Q(a, math.radians(dict(zip(('01', '02', '03'), (18, 34, 38)))[f[1]] * co))
                else: q = q @ Q(Y['a'], Y['d'] * math.radians(dict(zip(('01', '02', '03'), (58, 72, 48)))[f[1]] * co))
            R[n], X[n] = q, x
        M_ = {}
        for n in z.TT:
            b = z.B[n]; M_[n] = Matrix.Translation(X[n]) @ (R[n].to_matrix() @ b.matrix_local.to_3x3()).to_4x4(); g = M_[b.parent.name] @ b.parent.matrix_local.inverted() @ b.matrix_local if b.parent else b.matrix_local; m = g.inverted() @ M_[n]; pb = z.arm.pose.bones[n]; pb.location = m.to_translation(); pb.rotation_quaternion = m.to_quaternion()
        return X, R

    def du_lieu(z):
        """toạ độ, màu từng đỉnh (0..1), bảng trọng số"""
        me = z.than.data; n = len(me.vertices); P = np.empty(n * 3, 'f4'); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3); MW = np.array(z.than.matrix_world); P = P @ MW[:3, :3].T + MW[:3, 3]
        if not hasattr(z, 'mau'):
            im = [q.image for m in me.materials for q in m.node_tree.nodes if q.type == 'TEX_IMAGE' and q.image.name.startswith('Color')][0]; W, H_ = im.size; px = np.empty(W * H_ * 4, 'f4'); im.pixels.foreach_get(px); px = px.reshape(H_, W, 4)[::4, ::4, :3]; u = np.empty(len(me.loops) * 2, 'f4'); me.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 2) % 1; vi = np.empty(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', vi); c = px[(u[:, 1] * (px.shape[0] - 1)).astype(int), (u[:, 0] * (px.shape[1] - 1)).astype(int)]; z.mau = np.zeros((n, 3)); d = np.zeros(n); np.add.at(z.mau, vi, c); np.add.at(d, vi, 1.); z.mau /= np.maximum(d, 1)[:, None]
            e = np.empty(len(me.edges) * 2, 'i4'); me.edges.foreach_get('vertices', e); z.canh = e.reshape(-1, 2)
            K_ = np.round(P, 5); _, z.trung = np.unique(K_, axis=0, return_inverse=True); z.trung = z.trung.ravel()
        return P, z.mau
    def lan(z, w, lan_=10):
        """làm mượt mặt nạ theo hàng xóm, nối cả các đỉnh trùng chỗ ở mép ảnh màu"""
        a, b = z.trung[z.canh[:, 0]], z.trung[z.canh[:, 1]]; n = z.trung.max() + 1; v = np.zeros(n); d = np.zeros(n); np.add.at(v, z.trung, w.astype(float)); np.add.at(d, z.trung, 1.); v /= d
        for _ in range(lan_): t = v.copy(); c = np.ones(n); np.add.at(t, a, v[b]); np.add.at(c, a, 1.); np.add.at(t, b, v[a]); np.add.at(c, b, 1.); v = t / c
        return v[z.trung]
    def gan(z, i, W):
        """gán lại hẳn trọng số các đỉnh i theo bảng {xương: mảng}"""
        i = [int(k) for k in i]; G = z.than.vertex_groups; [g.remove(i) for g in G]
        for ten, w in W.items():
            g = G.get(ten) or G.new(name=ten)
            for k, x in zip(i, w):
                if x > .002: g.add([k], float(x), 'REPLACE')
    def vay(z, hem, eo, rong=.24, mem_=.09):
        """váy: bỏ dính tay, càng gần gấu càng theo đùi, giữa váy theo cả hai đùi"""
        P, _ = z.du_lieu(); i = np.where((P[:, 2] > hem) & (P[:, 2] < eo) & (np.abs(P[:, 1]) < rong))[0]; Q_ = P[i]; m_ = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)); t = m_((eo - Q_[:, 2]) / max(.05, (eo - hem) * .9)) * .85; x = m_(Q_[:, 1] / mem_ * .5 + .5); z.gan(i, dict(pelvis=1 - t, thigh_l=t * x, thigh_r=t * (1 - x))); c = np.zeros(len(P), bool); c[i] = True; z.muot(c)
    def bo_tay(z, rong=.22, duoi=.62):
        """đỉnh gần thân, thấp hơn 'duoi' mà bị gắn nhầm vào tay: chuyển sang hông"""
        P, _ = z.du_lieu(); G = z.than.vertex_groups; tay = {g.index for g in G if g.name.split('_')[0] in ('upperarm', 'lowerarm', 'hand', 'index', 'middle', 'ring', 'pinky', 'thumb') or 'metacarpal' in g.name}; p = G['pelvis'].index
        for k in np.where((np.abs(P[:, 1]) < rong) & (P[:, 2] < duoi))[0]:
            v = z.than.data.vertices[int(k)]; w = [(g.group, g.weight) for g in v.groups if g.group in tay]
            if w: [G[a].remove([int(k)]) for a, _ in w]; G['pelvis'].add([int(k)], sum(b for _, b in w), 'ADD')
    def chuoi(z, ten, diem, cha, chon, lien=None):
        """thêm chuỗi xương dọc các điểm, gắn các đỉnh 'chon' theo vị trí dọc chuỗi; lien: phần gốc còn dính xương cha"""
        bpy.context.view_layer.objects.active = z.arm; bpy.ops.object.mode_set(mode='EDIT'); E = z.arm.data.edit_bones; c = E[cha]; Mi = z.arm.matrix_world.inverted(); D_ = [V(d) for d in diem]
        for k, (a, b) in enumerate(zip(D_, D_[1:])): e = E.new(f'{ten}{k + 1}'); e.head, e.tail = Mi @ a, Mi @ b; e.parent = c; c = e
        bpy.ops.object.mode_set(mode='OBJECT'); B = z.B = z.arm.data.bones; z.H = {b.name: b.head_local.copy() for b in B}; z.K = {b.name: b.tail_local.copy() for b in B}; z.TT = []
        def di(b): z.TT.append(b.name); [di(q) for q in b.children]
        [di(b) for b in B if not b.parent]; [setattr(q, 'rotation_mode', 'QUATERNION') for q in z.arm.pose.bones]
        P, _ = z.du_lieu(); i = np.where(chon)[0]; Q_ = P[i]; A = np.array(D_); L = np.linalg.norm(np.diff(A, axis=0), axis=1); best = np.full(len(i), 9.); sv = np.zeros(len(i))
        for k in range(len(L)): u = (A[k + 1] - A[k]) / L[k]; t = np.clip((Q_ - A[k]) @ u, 0 if k else -1, L[k] if k < len(L) - 1 else 9); d = np.linalg.norm(Q_ - A[k] - t[:, None] * u, axis=1); m = d < best; best[m] = d[m]; sv[m] = (k + t[m] / L[k])
        sv = np.clip(sv - .5, -1, len(L) - 1); W = {}
        for k in range(-1, len(L)): W[f'{ten}{k + 1}' if k >= 0 else cha] = np.clip(1 - np.abs(sv - k), 0, 1) if k > -1 else np.clip(-sv, 0, 1)
        z.gan(i, W); z.muot(chon)
    def nach(z, lap=14, z0=.62, z1=.86, y0=.05, y1=.21):
        """làm mượt trọng số vùng nách, vai để giơ tay không rách"""
        me = z.than.data; G = z.than.vertex_groups; P, _ = z.du_lieu(); nt = z.trung.max() + 1; W = np.zeros((nt, len(G)), 'f4'); d = np.zeros(nt); np.add.at(d, z.trung, 1.)
        for v in me.vertices:
            for g in v.groups: W[z.trung[v.index], g.group] += g.weight
        W /= np.maximum(W.sum(1, keepdims=True), 1e-6); Y = np.abs(P[:, 1]); m = np.clip(np.minimum(np.minimum((P[:, 2] - z0) / .05, (z1 - P[:, 2]) / .05), np.minimum((Y - y0) / .04, (y1 - Y) / .04)), 0, 1); M = np.zeros(nt); M[z.trung] = m; a, b = z.trung[z.canh[:, 0]], z.trung[z.canh[:, 1]]; e = (M[a] > 0) | (M[b] > 0); a, b = a[e], b[e]
        for _ in range(lap): t = W.copy(); c = np.ones(nt, 'f4'); np.add.at(t, a, W[b]); np.add.at(c, a, 1.); np.add.at(t, b, W[a]); np.add.at(c, b, 1.); W = W * (1 - M[:, None]) + t / c[:, None] * M[:, None]
        i = np.where(M[z.trung] > 0)[0]; w = W[z.trung[i]]; co = np.where(w.max(0) > .003)[0]; z.gan(i, {G[int(k)].name: w[:, k] for k in co})
    def cat(z, chon, duoi):
        """cắt các mặt dính giữa vùng 'chon' và phần còn lại, ở chỗ thấp hơn 'duoi' (Tripo đúc liền tóc với cổ áo)"""
        import bmesh; me = z.than.data; P, _ = z.du_lieu(); bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); x = [f for f in bm.faces if len({bool(chon[v.index]) for v in f.verts}) == 2 and min(P[v.index][2] for v in f.verts) < duoi]; n = len(x); bmesh.ops.delete(bm, geom=x, context='FACES_ONLY'); bm.to_mesh(me); bm.free()
        F = np.array([list(p.vertices) for p in me.polygons]); z.canh = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); return n
    def bo_vun(z, chon, it=260):
        """xoá các mảnh rời nhỏ trong vùng 'chon' sau khi cắt"""
        import bmesh; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
        a, b = z.trung[z.canh[:, 0]], z.trung[z.canh[:, 1]]; n = z.trung.max() + 1; _, lb = connected_components(coo_matrix((np.ones(len(a)), (a, b)), shape=(n, n)), directed=False); lb = lb[z.trung]; sl = np.bincount(lb); x = chon & (sl[lb] < it); me = z.than.data; bm = bmesh.new(); bm.from_mesh(me); fs = [f for f in bm.faces if all(x[v.index] for v in f.verts)]; k = len(fs); bmesh.ops.delete(bm, geom=fs, context='FACES_ONLY'); bm.to_mesh(me); bm.free(); return k
    def muot(z, chon, vong=3, lap=8):
        """làm mượt trọng số quanh ranh giới của vùng 'chon' để da không rách"""
        me = z.than.data; n = len(me.vertices); G = z.than.vertex_groups; nt = z.trung.max() + 1; W = np.zeros((nt, len(G)), 'f4'); d = np.zeros(nt); np.add.at(d, z.trung, 1.)
        for v in me.vertices:
            for g in v.groups: W[z.trung[v.index], g.group] += g.weight
        W /= np.maximum(W.sum(1, keepdims=True), 1e-6); a, b = z.trung[z.canh[:, 0]], z.trung[z.canh[:, 1]]; m = np.zeros(nt); np.add.at(m, z.trung, chon.astype(float)); m = m / d > .5; q = np.zeros(nt, bool); x = m[a] != m[b]; q[a[x]] = q[b[x]] = True
        for _ in range(vong): t = q.copy(); t[a[q[b]]] = True; t[b[q[a]]] = True; q = t
        e = q[a] | q[b]; a, b = a[e], b[e]
        for _ in range(lap): t = W.copy(); c = np.ones(nt, 'f4'); np.add.at(t, a, W[b]); np.add.at(c, a, 1.); np.add.at(t, b, W[a]); np.add.at(c, b, 1.); W[q] = (t / c[:, None])[q]
        i = np.where(q[z.trung])[0]; w = W[z.trung[i]]; co = np.where(w.max(0) > .003)[0]; z.gan(i, {G[int(k)].name: w[:, k] for k in co})
    def the(z, p, sua=5):
        """p['tay'][b] = (điểm nắm, hướng trỏ->út, hướng lòng bàn tay, hướng khuỷu, co ngón). Tay với không tới thì kéo điểm nắm lại gần, trả về điểm nắm thật."""
        p = dict(p); p['tay'] = {b: list(v) for b, v in p['tay'].items()}; p.setdefault('chan', z.chan); doi = p.get('doi')
        for i in range(sua + 1):
            z.LE.clear(); z.LV.clear(); X, R = z.dat(p); e = dict(zip([n[-1] for n in z.TT if n.startswith('upperarm') and 'twist' not in n], z.LV))
            if i == sua or max(x.length for x in e.values()) < 1e-4: break
            if doi: m = (e['l'] + e['r']) / max(1, sum(x.length > 1e-6 for x in e.values())); e = dict(l=m, r=m)
            for b in 'lr': p['tay'][b][0] = tuple(V(p['tay'][b][0]) - e[b])
        z.X, z.R = X, R; return {b: V(p['tay'][b][0]) for b in 'lr'}
    def tim(z, p, b, n=36, muon=None, ke=.6):
        """tìm hướng lòng bàn tay quanh trục cán cho cẳng tay ít xoắn nhất, in ra để chép vào mốc"""
        G, a, lg, kh, co = p['tay'][b]; a = V(a).normalized(); l0 = V(lg); l0 = (l0 - a * l0.dot(a)).normalized(); ra = []
        for i in range(n):
            g = Q(a, 2 * math.pi * i / n) @ l0; q = dict(p, tay=dict(p['tay'], **{b: (G, tuple(a), tuple(g), kh, co)})); z.the(q, 0); ra.append((round(abs(z.XO[b]) + 900 * z.LE['lr'.index(b)]), round(z.XO[b]), round(z.LE['lr'.index(b)], 3), tuple(round(c, 2) for c in g), round(360 * i / n)))
        if muon: ra = [x for x in ra if V(x[3]).normalized().dot(V(muon).normalized()) > ke] or ra
        return sorted(ra)[:4]
def nhip(K_, t, T):
    """nội suy giữa các mốc (thời điểm, thế, kiểu)"""
    t %= T
    for (a, p, _), (b, q, e) in zip(K_, K_[1:]):
        if t <= b: x = (t - a) / (b - a); return tron(p, q, x * x * (3 - 2 * x) if e == 's' else x ** 1.7 if e == 'n' else 1 - (1 - x) ** 2.4 if e == 'r' else x)
def canh_(co=(720, 900), mau=10):
    s.render.engine = 'CYCLES'; s.cycles.samples = mau; s.cycles.use_denoising = True; s.cycles.max_bounces = 4; s.render.use_persistent_data = True; s.view_settings.view_transform = 'Standard'; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.70, .68, .66, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .62
    for vt, e, c, sz in (((1.6, -1.5, 2.2), 62, (1, .93, .84), 1.0), ((-1.4, 1.5, 1.6), 38, (.86, .92, 1), .8)): l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.color = c; l.size = sz; o = bpy.data.objects.new('a', l); s.collection.objects.link(o); o.location = vt; o.rotation_euler = (V((0, 0, .5)) - V(vt)).to_track_quat('-Z', 'Y').to_euler()
    bpy.ops.mesh.primitive_plane_add(size=40); m = bpy.data.materials.new('nen'); m.use_nodes = True; n = m.node_tree.nodes['Principled BSDF']; n.inputs['Base Color'].default_value = (.42, .39, .37, 1); n.inputs['Roughness'].default_value = 1; bpy.context.object.data.materials.append(m)
    c = bpy.data.cameras.new('c'); O = bpy.data.objects.new('c', c); s.collection.objects.link(O); s.camera = O; s.render.resolution_x, s.render.resolution_y = co; return O
def nhin(O, vt, t, l): O.location = vt; O.rotation_euler = (V(t) - V(vt)).to_track_quat('-Z', 'Y').to_euler(); O.data.lens = l
