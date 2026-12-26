"""Lính dựng từ mô hình Tripo (GLB có xương kiểu Unreal). TEP=đường dẫn glb, CAOM=chiều cao mét."""
from dong_bo import *
class Linh:
    nguc = 'spine_05'; bu_nguc = -.06; nam_k = .85; khong_vay = True; do = None
    thu_mau = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'] + [a + b for b in 'lr' for a in ('clavicle_', 'upperarm_', 'lowerarm_', 'hand_', 'thigh_', 'calf_', 'foot_', 'ball_')]
    def __init__(s, tep, cao):
        cu = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=tep); moi = [o for o in bpy.data.objects if o not in cu]; s.arm = next(o for o in moi if o.type == 'ARMATURE'); s.luoi = next(o for o in moi if o.type == 'MESH' and len(o.data.vertices) > 1000); [bpy.data.objects.remove(o) for o in moi if o.type == 'MESH' and o != s.luoi]
        P = np.array([s.luoi.matrix_world @ q.co for q in s.luoi.data.vertices]); z0, k = P[:, 2].min(), cao / np.ptp(P[:, 2]); M = Matrix.Scale(k, 4) @ Matrix.Rotation(-math.pi / 2, 4, 'Z') @ Matrix.Translation((0, 0, -z0)); MW = s.arm.matrix_world.copy()
        s.arm.data.transform(M @ MW); L_ = s.luoi.matrix_world.copy(); s.luoi.parent = None; s.luoi.data.transform(M @ L_); s.arm.matrix_world = Matrix(); s.luoi.matrix_world = Matrix(); s.luoi.parent = s.arm; s.luoi.matrix_parent_inverse = Matrix()
        for b in s.arm.pose.bones: b.rotation_mode = 'QUATERNION'; b.matrix_basis = Matrix()
        a = s.arm.data.bones; s.cao = cao; s.thu_tu = []; f = lambda b: (s.thu_tu.append(b.name), [f(c) for c in b.children]); [f(b) for b in a if not b.parent]; s.B = {b.name: dict(parent=b.parent.name if b.parent else None) for b in a}; s.H = {b.name: b.head_local.copy() for b in a}; s.nghi = {b.name: b.matrix_local.to_3x3() for b in a}; s.K = {b.name: b.tail_local.copy() for b in a}
        for x in s.K:
            for y in (x.replace('_01_', '_02_'), x.replace('_02_', '_03_')):
                if y != x and y in s.H and x[:5] in ('index', 'middl', 'ring_', 'pinky', 'thumb'): s.K[x] = s.H[y].copy()
        for b in 'lr':
            for f_ in ('index', 'middle', 'ring', 'pinky', 'thumb'): s.K[f'{f_}_03_{b}'] = s.H[f'{f_}_03_{b}'] * 2 - s.H[f'{f_}_02_{b}']
            s.K['hand_' + b] = s.H['middle_01_' + b].copy()
        s._ban_tay(); s.cung = []; m = s.luoi.data.materials[0]; p = next(q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'); s.bsdf = p
        for c in ('Roughness', 'Metallic'):
            for l in list(p.inputs[c].links): m.node_tree.links.remove(l)
        p.inputs['Roughness'].default_value = .8; p.inputs['Metallic'].default_value = 0;  p.inputs['Specular IOR Level'].default_value = .2
    def can_vay(s, z0=.30, z1=.525, xanh=True, chan=1.15):
        """Gắn lại xương cho váy vải xanh: càng gần gấu càng theo đùi, giữa váy theo cả hai đùi."""
        me = s.luoi.data; im = next(n.image for n in me.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE' and n.image.name.startswith('Color')); W, H_ = im.size; px = np.empty(W * H_ * 4, 'f4'); im.pixels.foreach_get(px); px = px.reshape(H_, W, 4)[::4, ::4, :3]
        n = len(me.polygons); u = np.empty(len(me.loops) * 2, 'f4'); me.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 3, 2).mean(1) % 1; c = px[(u[:, 1] * px.shape[0]).astype(int) % px.shape[0], (u[:, 0] * px.shape[1]).astype(int) % px.shape[1]]; ct = np.empty(n * 3, 'f4'); me.polygons.foreach_get('center', ct); ct = ct.reshape(-1, 3); nm = np.empty(n * 3, 'f4'); me.polygons.foreach_get('normal', nm)
        F = np.array([list(q.vertices) for q in me.polygons]); diem = (c[:, 2] > c[:, 0] * 1.08) & (ct[:, 2] > z0 * s.cao) & (ct[:, 2] < z1 * s.cao) & (np.hypot(ct[:, 0], ct[:, 1]) < .45)
        # lan theo hàng xóm cho hết vết bẩn trên vải, giữ mảnh lớn
        V_ = np.zeros(len(me.vertices)); D_ = V_.copy(); w_ = diem.astype(float)
        for _ in range(14):
            V_[:] = 0; D_[:] = 0; [np.add.at(V_, F[:, k], w_) for k in range(3)]; [np.add.at(D_, F[:, k], 1.) for k in range(3)]; w_ = (V_ / np.maximum(D_, 1))[F].mean(1)
        chon = (w_ > .45) & (ct[:, 2] > z0 * s.cao) & (ct[:, 2] < z1 * s.cao); print('VAY', diem.sum(), chon.sum())
        if not xanh:  # váy da, rơm, yếm: chọn theo hình, là phần nằm ngoài ống chân
            A_ = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', A_); A_ = A_.reshape(-1, 3); h = s.cao; b_ = np.where(A_[:, 0] > 0, 1, -1); cx = np.where(b_ > 0, s.H['thigh_l'].x, s.H['thigh_r'].x); kx = np.where(b_ > 0, s.H['calf_l'].x, s.H['calf_r'].x); zt, zk = s.H['thigh_l'].z, s.H['calf_l'].z; f = np.clip((zt - A_[:, 2]) / (zt - zk), 0, 1); tx, ty = cx + (kx - cx) * f, s.H['thigh_l'].y + (s.H['calf_l'].y - s.H['thigh_l'].y) * f; r_ = np.hypot(A_[:, 0] - tx, A_[:, 1] - ty); lat = (A_[:, 2] > (z0 - .05) * h) & (A_[:, 2] < (z0 - .015) * h) & (r_ < .2); rc = np.quantile(r_[lat], .80) * chan; tay_ = {g.index for g in s.luoi.vertex_groups if g.name.startswith(('hand', 'lowerarm', 'upperarm', 'index', 'middle', 'ring', 'pinky', 'thumb'))}; tt = np.array([any(w.group in tay_ and w.weight > .15 for w in q.groups) for q in me.vertices]); dv = (r_ > rc * (1 + .25 * np.clip(1 - f * 2, 0, 1))) & ~tt & (A_[:, 2] > z0 * h) & (A_[:, 2] < z1 * h); chon = dv[F].sum(1) >= 2; w_ = chon.astype(float)
            for _ in range(8): V_[:] = 0; D_[:] = 0; [np.add.at(V_, F[:, k], w_) for k in range(3)]; [np.add.at(D_, F[:, k], 1.) for k in range(3)]; w_ = (V_ / np.maximum(D_, 1))[F].mean(1)
            chon = (w_ > .4) & ~tt[F].any(1) & (ct[:, 2] > z0 * h) & (ct[:, 2] < z1 * h); print('VAY HINH', chon.sum(), 'rc', rc)
        i = np.unique(F[chon]); P = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3)[i]; hz = s.H['thigh_l'].z; m_ = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)); t = m_((hz + .02 - P[:, 2]) / (.11 * s.cao)); x = m_(P[:, 0] / .22 + .5); G = {k: s.luoi.vertex_groups[k] for k in ('pelvis', 'thigh_l', 'thigh_r')}
        for g in s.luoi.vertex_groups: g.remove(i.tolist())
        fr = m_((s.H['thigh_l'].y + .05 - P[:, 1]) / .12); G.update({k: s.luoi.vertex_groups.new(name=k) for k in ('do_vayl', 'do_vayr')})  # vạt trước đi theo xương váy riêng để trượt dọc đùi
        for j, a_, b_, c_ in zip(i.tolist(), t, x, fr):
            G['pelvis'].add([j], float(1 - a_), 'REPLACE')
            for k_, w_ in (('thigh_l', a_ * b_ * (1 - c_)), ('thigh_r', a_ * (1 - b_) * (1 - c_)), ('do_vayl', a_ * b_ * c_), ('do_vayr', a_ * (1 - b_) * c_)):
                if w_ > .01: G[k_].add([j], float(w_), 'REPLACE')
        # váy nở ra, quần bên trong thu lại để không lòi vải quần
        T = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', T); T = T.reshape(-1, 3); la = np.zeros(len(T), bool); la[i] = True; z_ = T[la][:, 2]; gau, eo = np.quantile(z_, .06), z_.max(); r = T[i, :2] / np.maximum(np.linalg.norm(T[i, :2], axis=1, keepdims=True), 1e-6); T[i, :2] += r * (.013 * t)[:, None]
        q = np.where(~la & (T[:, 2] > gau + .01) & (T[:, 2] < hz - .02) & (np.hypot(T[:, 0], T[:, 1]) < .34))[0]; tam = np.stack([np.where(T[q, 0] > 0, s.H['thigh_l'].x, s.H['thigh_r'].x), np.full(len(q), s.H['thigh_l'].y)], 1); d_ = T[q, :2] - tam; tay_ = {g.index for g in s.luoi.vertex_groups if g.name.startswith(('hand', 'lowerarm', 'index', 'middle', 'ring', 'pinky', 'thumb'))}; giu = np.array([not any(w.group in tay_ and w.weight > .3 for w in me.vertices[int(j)].groups) for j in q]); k_ = np.clip(np.minimum((T[q, 2] - gau) / .06, (hz - .02 - T[q, 2]) / .08), 0, 1) * .20 * giu; T[q, :2] -= d_ * k_[:, None]; me.vertices.foreach_set('co', T.ravel()); me.update()
    def chia(s, R):
        """Dàn 3 đốt lưng mẫu ra 5 đốt của Tripo."""
        g = lambda a, b, w: v(qt(R[a]).slerp(qt(R[b]), w).to_matrix()); return dict(R, spine_01=g('pelvis', 'spine_01', .7), spine_02=g('spine_01', 'spine_02', .4), spine_03=R['spine_02'], spine_04=g('spine_02', 'spine_03', .5), spine_05=R['spine_03'], neck_02=g('neck_01', 'head', .5))
    def _ban_tay(s):
        s.truc_nam = {b: (s.H['pinky_01_' + b] - s.H['index_01_' + b]).normalized() for b in 'lr'}; s.long_tay = {}
        for b in 'lr': d = (s.H['middle_01_' + b] - s.H['hand_' + b]).normalized(); n = d.cross(s.truc_nam[b]).normalized(); n = n if b == 'r' else -n; s.long_tay[b] = n if n.dot(s.H['thumb_03_' + b] - s.H['hand_' + b]) > 0 else -n
    def diem_nam(s, b, sau=.030):
        """Giữa lòng bàn tay khi nắm, ở tư thế nghỉ."""
        return (s.H['index_01_' + b] + s.H['pinky_01_' + b]) / 2 * .72 + s.H['hand_' + b] * .28 + s.long_tay[b] * sau
    def nam(s, b, k=1.):
        """Góc co ngón tay để nắm chuôi. k: 0 mở, 1 nắm chặt."""
        a = s.truc_nam[b]; d = 1 if (Quaternion(a, .3) @ (s.K['middle_01_' + b] - s.H['middle_01_' + b])).dot(s.long_tay[b]) > (s.K['middle_01_' + b] - s.H['middle_01_' + b]).dot(s.long_tay[b]) else -1; R = {}
        for f in ('index', 'middle', 'ring', 'pinky'): R.update({f'{f}_01_{b}': (a, d * 62 * k), f'{f}_02_{b}': (a, d * 82 * k), f'{f}_03_{b}': (a, d * 55 * k)})
        t = (s.K['thumb_02_' + b] - s.H['thumb_01_' + b]).normalized(); c = t.cross((s.H['middle_02_' + b] + s.long_tay[b] * .05 - s.H['thumb_01_' + b]).normalized()).normalized(); R.update({f'thumb_01_{b}': (c, 26 * k), f'thumb_02_{b}': (c, 30 * k), f'thumb_03_{b}': (c, 34 * k)}); return R
