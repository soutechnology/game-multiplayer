"""Xuất quân bay ra GLB nhẹ cho bản đồ: thân và hai cánh ba xương, năm động tác vỗ cánh, lướt, bổ nhào, trúng đòn, rơi.
python xuat_bay.py [mã ...]   (bỏ trống là xuất mọi quân bay có goc-tripo.glb). Cần bpy, numpy."""
import sys, math
from xuat_thuyen import *

BAY = 'cuoi_en quap_da cuoi_ken cuoi_cat rai_cat bo_nong cuoi_doi tha_chong canh_da cuoi_cu rai_ong dieu_lon'.split()
SAI = 3.0    # mét, sải cánh
CAO = 1.5    # mét, độ cao bay so với mặt đất
GOC_CANH = .13 * SAI  # khớp vai, tính từ sống lưng
MEM = .12    # bề rộng vùng da chuyển dần giữa thân và cánh
VO = {'dieu_lon': .15}  # diều chỉ rung nhẹ, không vỗ như cánh chim

# mỗi dáng trả về (tiến tới, độ cao thêm, chúi mũi, nghiêng mình, cánh giương); góc tính bằng độ.
DONG_BAY = dict(
    dung=(1.0, lambda t: (0, -.09 * S(t + .2), 2 * S(t), 2 * S(t / 1), 30 * S(t))),
    di=(.8, lambda t: (0, -.1 * S(t + .2), 6 + 2 * S(t), 0, 36 * S(t))),
    danh=(1.2, lambda t: (muot([(0, 0), (.25, -.25), (CHAM / 1.2, .7), (.65, .45), (1, 0)], t), muot([(0, 0), (.25, .3), (CHAM / 1.2, -.85), (.65, -.6), (1, 0)], t), muot([(0, 0), (.25, -10), (CHAM / 1.2, 26), (.65, 4), (.8, -10), (1, 0)], t), 0, muot([(0, 0), (.25, 42), (CHAM / 1.2, -18), (.65, 30), (.82, -28), (1, 0)], t))),
    trung=(.6, lambda t: (-.25 * S(t / 2), -.15 * S(t / 2), -8 * S(t) * (1 - t), 16 * S(1.5 * t) * (1 - t), 20 * S(1.5 * t))),
    guc=(1.6, lambda t: (0, -(CAO - .1) * t * t, muot([(0, 0), (1, 30)], t), muot([(0, 0), (.3, -15), (1, 65)], t), muot([(0, 0), (.25, 55), (.6, 30), (1, 5)], t))),
)

def xuat(ma, RA):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.fps = 60
    bpy.ops.import_scene.gltf(filepath=f'{GOC}/goc/mo-hinh/{ma}/goc-tripo.glb')
    o = next(x for x in bpy.data.objects if x.type == 'MESH'); o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix()
    [bpy.data.objects.remove(x) for x in list(bpy.data.objects) if x != o]
    o.data.transform(Matrix.Rotation(math.radians(-90), 4, 'Z'))  # đầu về -y, cánh dọc trục x
    P = np.array([v.co for v in o.data.vertices]); lo, hi = P.min(0), P.max(0); k = SAI / (hi[0] - lo[0])
    o.data.transform(Matrix.Translation((0, 0, CAO)) @ Matrix.Scale(k, 4) @ Matrix.Translation(-Vector((lo + hi) / 2)))
    bpy.context.view_layer.objects.active = o; m = o.modifiers.new('g', 'DECIMATE'); m.ratio = GIU; bpy.ops.object.modifier_apply(modifier='g')
    o.data.materials[0].name = 'than'
    for q in bpy.data.images:
        if q.size[0] > 2048: q.scale(2048, 2048)
    d = giau(o)
    arm = bpy.data.armatures.new('x'); a = bpy.data.objects.new('x', arm); s.collection.objects.link(a); bpy.context.view_layer.objects.active = a; bpy.ops.object.mode_set(mode='EDIT')
    than = arm.edit_bones.new('than'); than.head = (0, 0, CAO); than.tail = (0, 0, CAO + .3)
    for ten, g in (('canh_t', 1), ('canh_p', -1)):
        e = arm.edit_bones.new(ten); e.head = (g * GOC_CANH, 0, CAO); e.tail = (g * (GOC_CANH + .5), 0, CAO); e.parent = than
    bpy.ops.object.mode_set(mode='OBJECT')
    o.vertex_groups.clear(); nhom = {t: o.vertex_groups.new(name=t) for t in ('than', 'canh_t', 'canh_p')}
    for v in o.data.vertices:
        w = min(1, max(0, (abs(v.co.x) - GOC_CANH + MEM) / (2 * MEM)))
        if w < 1: nhom['than'].add([v.index], 1 - w, 'REPLACE')
        if w > 0: nhom['canh_t' if v.co.x > 0 else 'canh_p'].add([v.index], w, 'REPLACE')
    d.vertex_groups.new(name='than').add([0, 1, 2], 1, 'REPLACE')
    for x in (o, d): x.parent = a; x.modifiers.new('a', 'ARMATURE').object = a
    a.animation_data_create()
    for b in a.pose.bones: b.rotation_mode = 'QUATERNION'
    nghi = {b.name: b.matrix_local.copy() for b in arm.bones}
    for dt, (giay, dang) in DONG_BAY.items():
        ac = bpy.data.actions.new(dt); a.animation_data.action = ac; n = int(round(giay * 60))
        for i in range(n + 1):
            toi, cao, chui, nghieng, canh = dang(i / n); tam = Matrix.Translation((0, 0, CAO))
            M = Matrix.Translation((0, -toi, cao)) @ tam @ Matrix.Rotation(math.radians(chui), 4, 'X') @ Matrix.Rotation(math.radians(nghieng), 4, 'Y') @ tam.inverted()
            b = a.pose.bones['than']; b.matrix_basis = nghi['than'].inverted() @ M @ nghi['than']
            for ten, g in (('canh_t', 1), ('canh_p', -1)):
                khop = Matrix.Translation((g * GOC_CANH, 0, CAO)); R = khop @ Matrix.Rotation(math.radians(-g * canh * VO.get(ma, 1)), 4, 'Y') @ khop.inverted()
                a.pose.bones[ten].matrix_basis = nghi[ten].inverted() @ R @ nghi[ten]
            for b in a.pose.bones: b.keyframe_insert('rotation_quaternion', frame=i); b.keyframe_insert('location', frame=i)
        tr = a.animation_data.nla_tracks.new(); tr.name = dt; tr.strips.new(dt, 0, ac); a.animation_data.action = None
    for b in a.pose.bones: b.matrix_basis = Matrix()
    ghi(ma, RA, CHAM)

if __name__ == '__main__':
    for ma in sys.argv[1:] or BAY: xuat(ma, f'{GOC}/quan_3d/{ma}.glb')
