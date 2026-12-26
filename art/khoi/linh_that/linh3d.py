"""Lính dựng từ mô hình Tripo (GLB có xương kiểu Unreal). TEP=đường dẫn glb, CAOM=chiều cao mét."""
from dong_bo import *
import nguoi_that as nt_
class Linh:
    _ban_tay, diem_nam, nam = nt_.NguoiThat._ban_tay if hasattr(nt_, 'NguoiThat') else None, None, None
    nguc = 'spine_05'; bu_nguc = -.06; nam_k = .85; khong_vay = True; soi = None; do = None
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
    def can_vay(s, z0=.30, z1=.525, xanh=True):
        """Gắn lại xương cho váy vải xanh: càng gần gấu càng theo đùi, giữa váy theo cả hai đùi."""
        me = s.luoi.data; im = next(n.image for n in me.materials[0].node_tree.nodes if n.type == 'TEX_IMAGE' and n.image.name.startswith('Color')); W, H_ = im.size; px = np.empty(W * H_ * 4, 'f4'); im.pixels.foreach_get(px); px = px.reshape(H_, W, 4)[::4, ::4, :3]
        n = len(me.polygons); u = np.empty(len(me.loops) * 2, 'f4'); me.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 3, 2).mean(1) % 1; c = px[(u[:, 1] * px.shape[0]).astype(int) % px.shape[0], (u[:, 0] * px.shape[1]).astype(int) % px.shape[1]]; ct = np.empty(n * 3, 'f4'); me.polygons.foreach_get('center', ct); ct = ct.reshape(-1, 3); nm = np.empty(n * 3, 'f4'); me.polygons.foreach_get('normal', nm)
        F = np.array([list(q.vertices) for q in me.polygons]); diem = (c[:, 2] > c[:, 0] * 1.08) & (ct[:, 2] > z0 * s.cao) & (ct[:, 2] < z1 * s.cao) & (np.hypot(ct[:, 0], ct[:, 1]) < .45)
        # lan theo hàng xóm cho hết vết bẩn trên vải, giữ mảnh lớn
        V_ = np.zeros(len(me.vertices)); D_ = V_.copy(); w_ = diem.astype(float)
        for _ in range(14):
            V_[:] = 0; D_[:] = 0; [np.add.at(V_, F[:, k], w_) for k in range(3)]; [np.add.at(D_, F[:, k], 1.) for k in range(3)]; w_ = (V_ / np.maximum(D_, 1))[F].mean(1)
        chon = (w_ > .45) & (ct[:, 2] > z0 * s.cao) & (ct[:, 2] < z1 * s.cao); print('VAY', diem.sum(), chon.sum())
        i = np.unique(F[chon]); P = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', P); P = P.reshape(-1, 3)[i]; hz = s.H['thigh_l'].z; m_ = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)); t = m_((hz + .02 - P[:, 2]) / (.11 * s.cao)); x = m_(P[:, 0] / .22 + .5); G = {k: s.luoi.vertex_groups[k] for k in ('pelvis', 'thigh_l', 'thigh_r')}
        for g in s.luoi.vertex_groups: g.remove(i.tolist())
        for j, a_, b_ in zip(i.tolist(), t, x): G['pelvis'].add([j], float(1 - a_), 'REPLACE'); G['thigh_l'].add([j], float(a_ * b_), 'REPLACE'); G['thigh_r'].add([j], float(a_ * (1 - b_)), 'REPLACE')
    def chia(s, R):
        """Dàn 3 đốt lưng mẫu ra 5 đốt của Tripo."""
        g = lambda a, b, w: v(qt(R[a]).slerp(qt(R[b]), w).to_matrix()); return dict(R, spine_01=g('pelvis', 'spine_01', .7), spine_02=g('spine_01', 'spine_02', .4), spine_03=R['spine_02'], spine_04=g('spine_02', 'spine_03', .5), spine_05=R['spine_03'], neck_02=g('neck_01', 'head', .5))
    def anh(s, sc, bg):
        anh_sang(sc, bg); bg.inputs[1].default_value = .62; den((1.0, 1.6, .9), 2.4, (1, .97, .92), .12); den((-1.5, 1.2, .7), 1.4, (.88, .94, 1), .12); [setattr(q.data, 'use_shadow', False) for q, _ in DEN[-2:]]; [setattr(q, 'rotation_euler', (-h_).to_track_quat('-Z', 'Y').to_euler()) for q, h_ in DEN]
N_ = next(c for c in vars(nt_).values() if isinstance(c, type) and hasattr(c, '_ban_tay')); Linh._ban_tay = N_._ban_tay; Linh.diem_nam = N_.diem_nam; Linh.nam = N_.nam
def dung():
    s, w, bg = canh(); s.render.use_persistent_data = True; n = Linh(os.environ.get('TEP', '/tmp/tp/vach_da_x.glb'), float(os.environ.get('CAOM', '2.02'))); n.can_vay(); return s, w, bg, n
