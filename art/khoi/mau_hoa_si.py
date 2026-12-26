"""Khung nhân vật do hoạ sĩ Blender Studio làm sẵn (Rain, Snow; CC-BY 4.0, phải ghi công) để dựng tướng.
Ghi công: "Rain Rig" và "Snow Rig" (CC) Blender Foundation | studio.blender.org. Tệp gốc tải ở studio.blender.org, không nằm trong kho.
Chạy bằng bpy 5.2 trở lên. Biến RAIN: đường dẫn rain.blend. Mở tệp không cho chạy mã kèm theo."""
import os, math
import numpy as np, bpy, bmesh
from mathutils import Vector, Matrix
from mathutils.kdtree import KDTree
from mathutils.bvhtree import BVHTree
V = lambda *a: Vector(a)
class Mau:
    def __init__(s, tep, ten):
        bpy.ops.wm.open_mainfile(filepath=tep, use_scripts=False, load_ui=False); s.s = bpy.context.scene; s.ten = ten; s.r = bpy.data.objects['RIG-' + ten]
        for o in list(s.s.objects):
            if o.type in ('LIGHT', 'CAMERA'): bpy.data.objects.remove(o)
        s.s.render.use_simplify = False; s.p = s.r.pose.bones; s.fk()
    def o(s, x): return bpy.data.objects[f'GEO-{s.ten}-{x}']
    def hien(s, o):
        """Bỏ mặt nạ che thân, để da hiện đủ dưới áo."""
        for m in list(o.modifiers):
            if m.type in ('MASK', 'VERTEX_WEIGHT_MIX'): o.modifiers.remove(m)
    def cap(s): s.r.update_tag(); bpy.context.view_layer.update()
    def fk(s):
        q = s.p['Properties_IKFK']
        for k in q.keys():
            if k.startswith(('ik_arm', 'ik_leg', 'ik_spine', 'ik_fingers', 'ik_stretch')): q[k] = 0.
        s.cap()
    def huong(s, x, d, lan=0.):
        """Quay xương để trục dọc chỉ về d (toạ độ thế giới), rồi lăn quanh trục."""
        p = s.p[x]; m = p.matrix.copy(); y = m.to_3x3().col[1].normalized(); d = Vector(d).normalized(); q = Matrix.Rotation(math.radians(lan), 3, d) @ y.rotation_difference(d).to_matrix(); s._dat(p, q, m)
    def quay(s, x, truc, do):
        p = s.p[x]; s._dat(p, Matrix.Rotation(math.radians(do), 3, Vector(truc)), p.matrix.copy())
    def _dat(s, p, q, m): p.matrix = Matrix.Translation(m.translation) @ (q @ m.to_3x3()).to_4x4(); s.cap()
    def dinh(s, x, R):
        """Đặt hướng tuyệt đối: R là phép quay thế giới áp lên dáng đứng nghỉ."""
        p = s.p[x]; m = p.matrix.copy(); p.matrix = Matrix.Translation(m.translation) @ (R.to_3x3() @ p.bone.matrix_local.to_3x3()).to_4x4(); s.cap()
    def chi(s, x, y, dich, cuc, z=None):
        """Đưa đầu chi (xương y nối tiếp x) tới dich, khớp giữa hướng về phía cuc."""
        a = s.p[x].matrix.translation.copy(); l1 = (s.p[y].bone.head_local - s.p[x].bone.head_local).length; c = s.p[z].bone.head_local if z else None; l2 = (c - s.p[y].bone.head_local).length; d = Vector(dich) - a; L = min(d.length, (l1 + l2) * .999); d.normalize(); n = Vector(cuc) - d * Vector(cuc).dot(d); n.normalize(); k = (l1 * l1 - l2 * l2 + L * L) / (2 * L); g = a + d * k + n * math.sqrt(max(l1 * l1 - k * k, 0)); s.huong(x, g - a); s.huong(y, a + d * L - g)
    def bien(s, x, loc=None, xoay=None, co=None):
        """Chỉnh nút mặt trong hệ riêng của nút; tự làm cả hai bên nếu tên kết thúc bằng dấu chấm. Mỗi giá trị có thể là cặp (trái, phải)."""
        for i, t in enumerate(('L', 'R') if x.endswith('.') else ('',)):
            p = s.p[x + t]; ch = lambda v: v[i] if v and isinstance(v[0], (tuple, list)) else v
            if loc: p.location = ch(loc)
            if xoay: p.rotation_mode = p.rotation_mode if p.rotation_mode != 'QUATERNION' else 'XYZ'; p.rotation_euler = [math.radians(a) for a in ch(xoay)]
            if co: p.scale = ch(co)
        s.cap()
    def nhin(s, dich, loe=(.060, .115)):
        """Hai mắt nhìn song song về một điểm xa; loe: xoè nhẹ ra ngoài vì tròng của mẫu to, để song song tuyệt đối trông như lé."""
        p = s.p['TGT-Eyes']; m = p.matrix.copy(); m.translation = Vector(dich); p.matrix = m; s.cap()
        for b, d in (('L', loe[0]), ('R', -loe[1])): q = s.p['TGT-Eye.' + b]; m = q.matrix.copy(); m.translation.x += d * abs(m.translation.y); q.matrix = m
        s.cap()
    def nam(s, ben, do, cai=(0, 0, 0), xoe=0.):
        """Nắm tay: do = độ gập (trỏ, giữa, nhẫn, út); cai = ba khớp ngón cái."""
        for i, n in enumerate(('Index', 'Middle', 'Ring', 'Pinky')):
            for j, k in enumerate((1., 1.15, .8)): s.bien(f'FK-{n}{j + 1}.{ben}', xoay=(do[i] * k, 0, (xoe * (1.5 - i) * (1 if ben == 'L' else -1) if j == 0 else 0)))
        for j in range(3): s.bien(f'FK-Thumb{j + 1}.{ben}', xoay=cai[j] if isinstance(cai[j], (tuple, list)) else (cai[j], 0, 0))
    def cho(s, x): return s.p[x].matrix.translation.copy()
    def luoi(s, o):
        """Lưới sau khi tạo dáng: điểm, mặt tam giác, pháp tuyến."""
        e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = e.to_mesh(); m.calc_loop_triangles(); n = len(m.vertices); P = np.empty(n * 3, 'f4'); m.vertices.foreach_get('co', P); N = np.empty(n * 3, 'f4'); m.vertices.foreach_get('normal', N); T = np.empty(len(m.loop_triangles) * 3, 'i4'); m.loop_triangles.foreach_get('vertices', T); e.to_mesh_clear(); M = np.array(o.matrix_world); P = P.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; return P, T.reshape(-1, 3), N.reshape(-1, 3)
    def vo(s, ten, chon, cat, day=.006, ho=.006, min_=4, nguon='body', phang=0):
        """Áo ôm: lấy vùng da ở dáng đứng nghỉ (chon(co) -> bool), cắt mép thẳng bằng các mặt phẳng cat=[(điểm, pháp tuyến bỏ đi)], đẩy ra ho mét, dày day mét. Vẫn theo xương."""
        g = s.o(nguon); o = g.copy(); o.data = g.data.copy(); o.name = ten; s.s.collection.objects.link(o); o.hide_render = False; o.hide_viewport = False
        if o.data.shape_keys: o.shape_key_clear()  # để nét gập cũ trên bản sao thì lớp áo bị kéo thụt dưới da
        for m in list(o.modifiers):
            if m.type in ('MASK', 'SUBSURF', 'VERTEX_WEIGHT_MIX'): o.modifiers.remove(m)
        b = bmesh.new(); b.from_mesh(o.data); da = BVHTree.FromBMesh(b); bmesh.ops.delete(b, geom=[v for v in b.verts if not chon(v.co)], context='VERTS')
        for p, n in cat: bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=p, plane_no=n, clear_outer=True, dist=1e-5)
        b.normal_update(); N = {v: v.normal.copy() for v in b.verts}
        for _ in range(3): N = {v: (N[v] + sum((N[e.other_vert(v)] for e in v.link_edges), V(0, 0, 0))).normalized() for v in b.verts}
        for v in b.verts: v.co += N[v] * (ho(v.co) if callable(ho) else ho)
        for _ in range(min_): bmesh.ops.smooth_vert(b, verts=[v for v in b.verts if not v.is_boundary], factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        for v in b.verts:  # vuốt trơn làm ống co lại: nâng chỗ nào thụt gần hoặc dưới da
            q, n, _, _ = da.find_nearest(v.co); h = (ho(v.co) if callable(ho) else ho) * .7
            if q and (v.co - q).length < .06 and (v.co - q).dot(n) < h: v.co += n * (h - (v.co - q).dot(n))
        b.to_mesh(o.data); mep = [v.co.copy() for v in b.verts if v.is_boundary]; b.free(); k = KDTree(max(len(mep), 1)); [k.insert(c, i) for i, c in enumerate(mep)]; k.balance(); D = o.data; D.materials.clear()
        a = D.attributes.new('mep', 'FLOAT', 'POINT'); a.data.foreach_set('value', [1 + k.find(v.co)[2] if mep else 9. for v in D.vertices]); a = D.attributes.new('nghi', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', np.array([v.co for v in D.vertices], 'f4').ravel())
        if day: q = o.modifiers.new('day', 'SOLIDIFY'); q.thickness = day; q.offset = 1.; q.use_rim = True
        q = o.modifiers.new('min', 'SUBSURF'); q.levels = q.render_levels = 2; return o
def he(y0, z0, y1, z1):
    """Phép quay đưa cặp trục (y0, z0) thành (y1, z1)."""
    def k(y, z): y = Vector(y).normalized(); z = Vector(z); z = (z - y * z.dot(y)).normalized(); return Matrix((y.cross(z), y, z)).transposed()
    return k(y1, z1) @ k(y0, z0).transposed()
def son(o, mau, vl):
    """Tô màu cho cả lưới (mau: hàm điểm -> màu, hoặc một màu) và gắn chất liệu."""
    D = o.data; n = len(D.vertices); P = np.empty(n * 3, 'f4'); D.vertices.foreach_get('co', P); P = P.reshape(-1, 3); C = np.ones((n, 4), 'f4'); C[:, :3] = mau(P) if callable(mau) else mau
    if 'Col' in D.attributes: D.attributes.remove(D.attributes['Col'])
    a = D.attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', C.ravel()); D.materials.clear(); D.materials.append(vl)
    for f in D.polygons: f.use_smooth = True; f.material_index = 0
    return o
TEN_SNOW = {'MSTR-Hips': 'Hips', 'FK-Upperarm_Parent.': 'FK-UpperArm.', 'FK-Hand.': 'FK-Wrist.', 'FK-Shin.': 'FK-Knee.', 'FK-Thigh_Parent.': 'FK-Thigh.', 'MSTR-Eye.': 'ROOT-Eye.', **{f'FK-{n}{i}.': f'FK-Finger_{n}{i}.' for n in ('Index', 'Middle', 'Ring', 'Pinky', 'Thumb') for i in (1, 2, 3)}}
class _Xuong:
    """Gọi xương Snow bằng tên của Rain, để hai mẫu dùng chung một cách tạo dáng."""
    def __init__(s, p): s.p = p
    def _t(s, k):
        d = k[:-1] if k.endswith(('.L', '.R')) else k; return TEN_SNOW[d] + k[-1] if d in TEN_SNOW and d != k else TEN_SNOW.get(k, k)
    def __getitem__(s, k): return s.p[s._t(k)]
    def __contains__(s, k): return s._t(k) in s.p
    def __iter__(s): return iter(s.p)
class Snow(Mau):
    """Mẫu nam (Snow, CC-BY). Nét mặt chỉnh bằng tên hành động có sẵn của hoạ sĩ: hanh('Smile.L', .6)."""
    def __init__(s, tep):
        bpy.ops.wm.open_mainfile(filepath=tep, use_scripts=False, load_ui=False); s.s = bpy.context.scene; s.ten = 'snow'; s.r = bpy.data.objects['RIG-Snow']
        for o in list(s.s.objects):
            if o.type in ('LIGHT', 'CAMERA'): bpy.data.objects.remove(o)
        s.s.render.use_simplify = False; s.p = _Xuong(s.r.pose.bones); q = s.r.pose.bones['Properties']
        for k in q.keys():
            if k.startswith('ik_') and 'parents' not in k and 'pole' not in k: q[k] = 0.
        s.cap()
    def o(s, x): return bpy.data.objects.get(f'GEO-snow-{x}') or bpy.data.objects[f'GEO-snow_{x}']
    def doi(s, d):
        """Dời cả thân (hông, bụng, ngực, đầu) theo toạ độ thế giới; chân tạo dáng sau."""
        p = s.r.pose.bones['TORSO-Spine']; m = p.matrix.copy(); m.translation += Vector(d); p.matrix = m; s.cap()
    def hien(s, o): pass  # giữ mặt nạ của hoạ sĩ: da dưới áo quần được giấu sẵn
    def hanh(s, ten, v):
        n = 0
        for x in ((ten + '.L', ten + '.R') if ten.endswith('*') is False and not ten.endswith(('.L', '.R')) and ten not in GIUA else (ten,)):
            for p in s.r.pose.bones:
                for c in p.constraints:
                    if c.type == 'ACTION' and c.name.endswith('➔ ' + x): c.driver_remove('eval_time'); c.eval_time = v; c.mute = False; c.driver_remove('influence'); c.influence = 1; n += 1
            for o in bpy.data.objects:
                if o.type == 'MESH' and o.name.startswith('GEO-snow') and o.data.shape_keys:
                    for k in o.data.shape_keys.key_blocks:
                        if k.name in (x, 'RIG-snow-' + x): k.driver_remove('value'); k.value = v; n += 1
        assert n, ten; s.cap()
    def nhin(s, dich, loe=.035):
        p = s.r.pose.bones['TGT-Eyes']; m = p.matrix.copy(); m.translation = Vector(dich); p.matrix = m; s.cap()
        for b, d in (('L', loe), ('R', -loe)): q = s.r.pose.bones['TGT-Eye.' + b]; m = q.matrix.copy(); m.translation.x += d * abs(m.translation.y); q.matrix = m
        s.cap()
GIUA = ('JawOpen', 'Lip_Upper_RollIn', 'Lip_Lower_RollIn', 'Lip_Upper_RollOut', 'Lip_Lower_RollOut', 'Bothbrows_Down', 'Bothbrows_Up')
