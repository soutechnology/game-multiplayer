"""Xuất thuyền ra GLB nhẹ cho bản đồ: cả chiếc (người liền thuyền) bám một xương, năm động tác lắc, lướt, húc, rung, chìm.
python xuat_thuyen.py [mã ...]   (bỏ trống là xuất mọi thuyền có goc-tripo.glb). Cần bpy, numpy."""
import sys, os, math, json, struct, subprocess
import bpy, numpy as np
from mathutils import Matrix, Vector

MA = os.path.dirname(os.path.abspath(__file__)); GOC = os.path.join(MA, '../../../assets')
THUYEN = 'thuyen_da be_cung be_doi thuyen_say be_lua be_moc tho_lan be_da thuyen_mai thuyen_khoet be_lao be_huc thuyen_cho'.split()
DAI = 2.7    # mét, từ lái tới mũi
GIU = .75    # giữ 75% số mặt Tripo, bản gốc còn nguyên ở assets/goc
CHAM = .55   # giây đòn húc chạm đích
S = lambda t: math.sin(2 * math.pi * t)

def muot(moc, t):
    """Nội suy mượt giữa các mốc (t, giá trị)."""
    for (a, x), (b, y) in zip(moc, moc[1:]):
        if t <= b:
            k = (t - a) / (b - a); return x + (y - x) * k * k * (3 - 2 * k)
    return moc[-1][1]

# mỗi dáng trả về (tiến tới, nổi lên, chúi mũi, nghiêng mạn); góc tính bằng độ.
DONG = dict(
    dung=(2.4, lambda t: (0, .025 * S(t), 1.2 * S(t + .25), 2.0 * S(t))),
    di=(1.2, lambda t: (.04 * S(t), .045 * S(2 * t), 3.5 * S(2 * t + .2), 1.6 * S(t))),
    danh=(1.2, lambda t: (muot([(0, 0), (.28, -.14), (CHAM / 1.2, .5), (.68, .3), (1, 0)], t), .02 * S(t), muot([(0, 0), (.28, -5), (CHAM / 1.2, 7), (.7, -2), (1, 0)], t), 1.5 * S(2 * t))),
    trung=(.6, lambda t: (-.22 * S(t / 2), 0, -4 * S(t) * (1 - t), 10 * S(1.5 * t) * (1 - t))),
    guc=(1.6, lambda t: (0, -.45 * t * t, muot([(0, 0), (1, 14)], t), muot([(0, 0), (.25, -8), (1, 38)], t))),
)

def giau(o):
    """Game đòi có một ảnh đồ nghề: một tam giác tí hon giấu sâu dưới đất."""
    me = bpy.data.meshes.new('do'); me.from_pydata([(0, 0, -3), (.01, 0, -3), (0, .01, -3)], [], [(0, 1, 2)]); me.uv_layers.new(name=o.data.uv_layers.active.name)
    d = bpy.data.objects.new('do', me); bpy.context.scene.collection.objects.link(d); md = bpy.data.materials.new('do'); md.use_nodes = True; t = md.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.new('do', 4, 4); t.image.pack()
    md.node_tree.links.new(t.outputs[0], md.node_tree.nodes['Principled BSDF'].inputs['Base Color']); me.materials.append(md)
    return d

def ghi(ma, RA, cham):
    """Xuất GLB, ghi nhịp đi và lúc đòn chạm đích (không có bàn chân để đo), rồi ghi gọn."""
    bpy.ops.export_scene.gltf(filepath=RA, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True, export_image_format='WEBP', export_image_quality=86, export_yup=True, export_skins=True, export_attributes=False, export_materials='EXPORT')
    f = open(RA, 'rb').read(); n = struct.unpack('<I', f[12:16])[0]; j = json.loads(f[20:20 + n]); j['asset']['extras'] = dict(pace=1.0, hit=cham)
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); rest = f[20 + n:]
    open(RA, 'wb').write(struct.pack('<III', 0x46546c67, 2, 20 + len(js) + len(rest)) + struct.pack('<II', len(js), 0x4e4f534a) + js + rest)
    subprocess.run([sys.executable, f'{MA}/../goi_gon.py', RA], check=True); print('XUAT', ma, os.path.getsize(RA), flush=True)

def xuat(ma, RA):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.fps = 60
    bpy.ops.import_scene.gltf(filepath=f'{GOC}/goc/mo-hinh/{ma}/goc-tripo.glb')
    o = next(x for x in bpy.data.objects if x.type == 'MESH'); o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix()
    [bpy.data.objects.remove(x) for x in list(bpy.data.objects) if x != o]
    # Tripo dựng mũi thuyền về +x; game coi mặt trước là -y.
    o.data.transform(Matrix.Rotation(math.radians(-90), 4, 'Z'))
    P = np.array([v.co for v in o.data.vertices]); lo, hi = P.min(0), P.max(0)
    o.data.transform(Matrix.Scale(DAI / (hi[1] - lo[1]), 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))
    bpy.context.view_layer.objects.active = o; m = o.modifiers.new('g', 'DECIMATE'); m.ratio = GIU; bpy.ops.object.modifier_apply(modifier='g')
    mat = o.data.materials[0]; mat.name = 'than'
    if ma == 'thuyen_cho':
        # Bản Studio có thêm bản đồ PBR. Game chỉ lấy màu như các thuyền khác.
        bsdf = mat.node_tree.nodes.get('Principled BSDF')
        for socket in ('Normal', 'Metallic', 'Roughness'):
            for link in list(bsdf.inputs[socket].links): mat.node_tree.links.remove(link)
    for q in bpy.data.images:
        if q.size[0] > 2048: q.scale(2048, 2048)
    d = giau(o)
    arm = bpy.data.armatures.new('x'); a = bpy.data.objects.new('x', arm); s.collection.objects.link(a); bpy.context.view_layer.objects.active = a; bpy.ops.object.mode_set(mode='EDIT')
    e = arm.edit_bones.new('thuyen'); e.head = (0, 0, 0); e.tail = (0, 0, .3); bpy.ops.object.mode_set(mode='OBJECT')
    for x in (o, d):
        x.vertex_groups.clear(); x.vertex_groups.new(name='thuyen').add(list(range(len(x.data.vertices))), 1, 'REPLACE'); x.parent = a; x.modifiers.new('a', 'ARMATURE').object = a
    a.animation_data_create(); b = a.pose.bones['thuyen']; b.rotation_mode = 'QUATERNION'; nghi = arm.bones['thuyen'].matrix_local
    for dt, (giay, dang) in DONG.items():
        ac = bpy.data.actions.new(dt); a.animation_data.action = ac; n = int(round(giay * 60))
        for i in range(n + 1):
            toi, cao, chui, nghieng = dang(i / n)
            D = Matrix.Translation((0, -toi, cao)) @ Matrix.Rotation(math.radians(chui), 4, 'X') @ Matrix.Rotation(math.radians(nghieng), 4, 'Y')
            b.matrix_basis = nghi.inverted() @ D @ nghi; b.keyframe_insert('rotation_quaternion', frame=i); b.keyframe_insert('location', frame=i)
        tr = a.animation_data.nla_tracks.new(); tr.name = dt; tr.strips.new(dt, 0, ac); a.animation_data.action = None
    b.matrix_basis = Matrix()
    ghi(ma, RA, CHAM)

if __name__ == '__main__':
    for ma in sys.argv[1:] or THUYEN: xuat(ma, f'{GOC}/quan_3d/{ma}.glb')
