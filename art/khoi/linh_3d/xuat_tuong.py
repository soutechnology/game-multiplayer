"""Xuất tướng ra GLB nhẹ cho bản đồ: thân Tripo đã gắn xương, vũ khí bám tay, năm động tác 60 dáng mỗi giây.
python xuat_tuong.py [mã ...]   (bỏ trống là xuất mọi tướng có mô hình). Cần co-xuong.glb, do-cam-tay.glb và bộ cử động mẫu ở $MAUDONG."""
import sys, os
from dong_bo import *
import bmesh, linh, xuat_chung as xc
# Cao (mét, lính thường cỡ 1,7). Đồ: (tay, dài so với người, chỗ nắm tính từ đuôi, lọc theo y, khoảng tìm trục cán, cách cầm).
# cách cầm: 'dung' chống đứng, 'nam' theo nắm tay.
TUONG = dict(
    ma_phi_van=(2.0, [('r', 1.2, .40, None, (.3, .5), 'dung')]),
    le_hai_trieu=(2.0, [('r', .40, .12, (-.06, 1), (0, .2), 'nam'), ('l', .225, .97, (-1, -.06), (.9, 1), 'treo')]),
    kieu_thanh_moc=(1.95, [('l', .55, .48, (-1, .0), (.42, .52), 'dung')]),
    sa_nhuoc_lan=(1.95, [('r', .90, .36, (.0, 1), (.5, .7), 'dung')]),
    do_thach_kien=(2.1, [('r', .67, .15, None, (.6, 1), 'nam')]),
    bui_cu_moc=(2.1, [('r', .74, .15, (-1, .07), (0, .2), 'nam')]),
    lam_truc_vi=(1.9, [('r', 1.2, .40, None, (.3, .5), 'dung')]),
    ho_ne_sinh=(2.0, [('r', 1.15, .45, None, (.2, .5), 'dung')]),
    trinh_bach_lang=(1.95, [('r', 1.2, .40, None, (.2, .5), 'dung'), ('l', .30, .96, None, (.85, 1), 'treo', 'do-cam-tay-2')]),
    quach_mai=(2.0, [('r', .62, .15, None, (0, .4), 'nam'), ('l', .34, .5, None, (0, 1), 'khien', 'do-cam-tay-2')]),
    cat_tham=(1.95, [('r', .85, .55, None, (.4, .8), 'dung')]),
    vong_trieu=(1.9, [('r', 1.1, .45, None, (.2, .5), 'dung')]),
    dang_yen_ba=(2.0, [('r', 1.15, .50, None, (.3, .7), 'dung')]),
    mac_ung_phong=(2.05, [('r', .75, .45, None, (.35, .6), 'dung')]),
    dinh_lac_nham=(1.85, [('r', .22, .65, None, (0, 1), 'treo')]),
    ta_nhiet_van=(1.95, [('r', .85, .60, None, (.2, .8), 'dung'), ('l', .34, .12, None, (0, .25), 'khien', 'do-cam-tay-2')]),
)
CANH = 1024
GIU = .75  # giữ 75% số mặt Tripo, bản gốc còn nguyên ở assets/goc
MODE = dict(dung=(1, 'Idle_Loop'), di=(1, 'Walk_Loop'), danh=(1, 'Sword_Attack'), trung=(1, 'Hit_Chest'), guc=(1, 'Death01'))

def mon(tep, dai, u, phan, can):
    """Một món đồ, gốc đặt ở chỗ nắm, trục cán theo +z."""
    co = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=tep); moi = [o for o in bpy.data.objects if o not in co]; o = next(x for x in moi if x.type == 'MESH')
    o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix(); [bpy.data.objects.remove(x) for x in moi if x != o]
    if phan:
        h = bmesh.new(); h.from_mesh(o.data); bmesh.ops.delete(h, geom=[q for q in h.verts if not phan[0] < q.co.y < phan[1]], context='VERTS'); h.to_mesh(o.data); h.free()
    P = np.array([q.co for q in o.data.vertices])
    # Đồ dài mà Tripo dựng nằm xéo (mái chèo) thì xoay cho trục dài đứng thẳng.
    truc = np.linalg.svd(P - P.mean(0), full_matrices=False)[2][0]; truc *= 1 if truc[2] > 0 else -1
    if np.ptp(P[:, 2]) > np.ptp(P[:, :2], axis=0).max() and truc[2] < .95:
        o.data.transform(Vector(truc).rotation_difference(Vector((0, 0, 1))).to_matrix().to_4x4()); P = np.array([q.co for q in o.data.vertices])
    lo, hi = P.min(0), P.max(0); cao = hi[2] - lo[2]; c = P[(P[:, 2] >= lo[2] + can[0] * cao) & (P[:, 2] <= lo[2] + can[1] * cao)]; cx, cy = (c.min(0) + c.max(0))[:2] / 2
    o.data.transform(Matrix.Scale(dai / cao, 4) @ Matrix.Translation((-cx, -cy, -(lo[2] + u * cao))))
    bpy.context.view_layer.objects.active = o; m = o.modifiers.new('g', 'DECIMATE'); m.ratio = GIU; bpy.ops.object.modifier_apply(modifier='g')
    return o

def xuat(ma, RA):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.fps = 60
    cao, ds = TUONG[ma]; n = linh.Linh(f'{NHA}/{ma}/co-xuong.glb', cao); D = Dich(n)
    vk = [mon(f"{NHA}/{ma}/{(tep or ['do-cam-tay'])[0]}.glb", dai * cao, u, phan, can) for _, dai, u, phan, can, _, *tep in ds]
    a = n.arm; bpy.context.view_layer.objects.active = a; bpy.ops.object.mode_set(mode='EDIT')
    for i in range(len(ds)): e = a.data.edit_bones.new(f'do_{i}'); e.head = (0, 0, 0); e.tail = (0, .1, 0); e.roll = 0
    bpy.ops.object.mode_set(mode='OBJECT')
    # Game chỉ đọc một ảnh cho mọi đồ cầm tay, nên ghép ảnh các món thành một dải và dồn UV vào đúng ô.
    anh = [next(q.image for q in o.data.materials[0].node_tree.nodes if q.type == 'TEX_IMAGE' and any(l.to_socket.name == 'Base Color' for l in q.outputs[0].links)) for o in vk]
    for q in anh: q.scale(CANH, CANH)
    dai_anh = bpy.data.images.new('do', CANH * len(vk), CANH); diem = []
    for q in anh:
        px = np.empty(CANH * CANH * 4, 'f4'); q.pixels.foreach_get(px); diem.append(px.reshape(CANH, CANH, 4))
    dai_anh.pixels.foreach_set(np.concatenate(diem, axis=1).ravel()); dai_anh.pack()
    m = bpy.data.materials.new('do'); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = dai_anh; m.node_tree.links.new(t.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .85
    for i, o in enumerate(vk):
        lop = o.data.uv_layers.active.data; uv = np.empty(len(lop) * 2, 'f4'); lop.foreach_get('uv', uv); uv = uv.reshape(-1, 2); uv[:, 0] = (np.clip(uv[:, 0], 0, 1) + i) / len(vk); lop.foreach_set('uv', uv.ravel()); o.data.uv_layers.active.name = 'UVMap'
        o.data.materials.clear(); o.data.materials.append(m); o.vertex_groups.clear(); o.vertex_groups.new(name=f'do_{i}').add(list(range(len(o.data.vertices))), 1, 'REPLACE'); o.parent = a; o.modifiers.new('a', 'ARMATURE').object = a
    for o in vk: o.select_set(False)
    xc.nhe(n, GIU, 2048)
    a.animation_data_create(); [setattr(q, 'rotation_mode', 'QUATERNION') for q in a.pose.bones]
    for dt, (bo, ten) in MODE.items():
        d = D.K[bo].dai(ten)
        if dt == 'guc': d = min(d, 1.62)
        if dt == 'trung': d = .62  # mẫu trúng đòn ngắn, kéo chậm cho bằng lính
        T = np.arange(int(round(d * FPS)) + 1) / FPS; G = D.lay(bo, ten, np.minimum(T * (D.K[bo].dai(ten) / d if dt == 'trung' else 1), D.K[bo].dai(ten)))
        ac = bpy.data.actions.new(dt); a.animation_data.action = ac; truoc = {}
        for i, q in enumerate(G):
            for b in a.pose.bones: b.matrix_basis = Matrix()
            dat_Q(n, q, nhanh=True, mo=dict(l=.85, r=.95)); bpy.context.view_layer.update()
            for k, (b, _, _, _, _, cach, *_) in enumerate(ds):
                tay = a.pose.bones['hand_' + b].matrix; Q = tay.to_quaternion() @ a.data.bones['hand_' + b].matrix_local.to_quaternion().inverted()
                nam = tay.to_translation() + Q @ (n.diem_nam(b) - n.H['hand_' + b]); truc = (Q @ -n.truc_nam[b]).normalized()
                if cach == 'dung' and dt in ('dung', 'di'): truc = (truc * .15 + Vector((0, -.12, 1))).normalized()
                elif cach == 'nam': truc = (truc + Vector((0, 0, .25 if dt != 'danh' else 0))).normalized()
                elif cach == 'treo': truc = Vector((0, 0, 1))
                M = Matrix.Translation(nam) @ truc.to_track_quat('Z', 'Y').to_matrix().to_4x4()
                # Khiên, quạt: dựng đứng, mặt hướng ra trước và hơi ra ngoài, theo người khi ngã.
                if cach == 'khien': M = Matrix.Translation(nam) @ (a.pose.bones['pelvis'].matrix.to_quaternion() @ a.data.bones['pelvis'].matrix_local.to_quaternion().inverted()).to_matrix().to_4x4() @ Matrix.Rotation(math.radians(-55), 4, 'Z')
                a.pose.bones[f'do_{k}'].matrix_basis = a.data.bones[f'do_{k}'].matrix_local.inverted() @ M
            for b in a.pose.bones:
                if b.name.startswith('ik_'): continue
                l, r, _ = b.matrix_basis.decompose(); r = -r if b.name in truoc and truoc[b.name].dot(r) < 0 else r; truoc[b.name] = r.copy(); b.rotation_quaternion = r; b.location = l; b.keyframe_insert('rotation_quaternion', frame=i)
                if b.name in ('pelvis', 'root') or b.name.startswith('do_'): b.keyframe_insert('location', frame=i)
        t_ = a.animation_data.nla_tracks.new(); t_.name = dt; t_.strips.new(dt, 0, ac); a.animation_data.action = None; print('DONG', ma, dt, len(G), flush=True)
    for b in a.pose.bones: b.matrix_basis = Matrix()
    [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o not in (n.arm, n.luoi, *vk)]
    bpy.ops.export_scene.gltf(filepath=RA, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True, export_image_format='WEBP', export_image_quality=86, export_yup=True, export_skins=True, export_attributes=False, export_materials='EXPORT'); print('XUAT', ma, os.path.getsize(RA))

if __name__ == '__main__':
    for ma in sys.argv[1:] or TUONG: xuat(ma, os.environ.get('RA', f'assets/quan_3d/tuong_{ma}.glb'))
