"""Xuất lính ra GLB nhẹ có năm động tác 60 dáng mỗi giây. MAT=số mặt TEXC=cỡ ảnh RA=tệp"""
import os; os.environ['MAU3D'] = 'linh3d'
from dong_bo import *
import linh3d
MAT, TEXC, RA = int(os.environ.get('MAT', 16000)), int(os.environ.get('TEXC', 1024)), os.environ.get('RA', '/tmp/tp/game.glb')
s, w, bg, n = linh3d.dung(); tao_do(n); D = Dich(n); C = canh_vach(D); s.render.fps = 60
def don_vl(o, ten_anh, xoay_=False):
    """Đổi vật liệu phủ hình sang vật liệu thường có UV cho GLB."""
    me = o.data; a = np.empty(len(me.vertices) * 3, 'f4'); me.attributes['uv_t'].data.foreach_get('vector', a); a = a.reshape(-1, 3)[:, :2]; i = np.empty(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', i); u = me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', a[i].ravel()); [me.uv_layers.remove(q) for q in list(me.uv_layers) if q.name != 'UVMap']
    k = 'g_' + ten_anh; m = bpy.data.materials.get(k)
    if not m: m = bpy.data.materials.new(k); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = anh_(ten_anh).copy(); t.image.scale(*[512 if ten_anh == 'khien' else 256] * 2); t.image.pack(); m.node_tree.links.new(t.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .85
    me.materials.clear(); me.materials.append(m)
def toi_lung(o):
    """Mặt sau khiên lấy màu da sẫm ở mép, không in lại hoa văn."""
    me = o.data; M = o.matrix_world.to_3x3(); u = me.uv_layers['UVMap'].data; f = kh.matrix_world.to_3x3() @ Vector((0, 1, 0)); hn = np.array([list(q.normal) for q in me.polygons]) @ np.array(M).T @ np.array(f)
    if hn.max() > .5 and len(me.polygons) > 300:
        for q in me.polygons:
            if hn[q.index] > .3: 
                for l in q.loop_indices: u[l].uv = (.30 + .03 * (l % 3), .80)
def gop(goc_, ten, anh_ten, ti):
    L = [o for o in goc_.children_recursive if o.type == 'MESH']; bpy.context.view_layer.update(); inv = goc_.matrix_world.inverted(); ds = []
    for o in L:
        if 'uv_t' not in o.data.attributes:  # tay cầm sau khiên: lấy màu gỗ ở mép hình
            o.data.attributes.new('uv_t', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.tile(np.array([.5, .97, 0], 'f4'), len(o.data.vertices)))
        don_vl(o, anh_ten); o.data = o.data.copy(); toi_lung(o) if anh_ten == 'khien' else None; o.data.transform(inv @ o.matrix_world); o.parent = None; o.matrix_world = Matrix(); ds.append(o); [o.modifiers.remove(m) for m in list(o.modifiers)]
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in ds]; bpy.context.view_layer.objects.active = ds[0]; bpy.ops.object.join(); o = ds[0]; o.name = ten; g = o.modifiers.new('g', 'DECIMATE'); g.ratio = min(1, ti / len(o.data.polygons)); bpy.ops.object.modifier_apply(modifier='g'); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); print('DO', ten, len(o.data.polygons)); return o
kh, ch = n.do; k2, c2 = gop(kh, 'khien', 'khien', 3000), gop(ch, 'chuy', 'chuy', 900)
bpy.context.view_layer.objects.active = n.luoi; m = n.luoi.modifiers.new('g', 'DECIMATE'); m.ratio = min(1, MAT / len(n.luoi.data.polygons)); bpy.ops.object.modifier_move_to_index(modifier='g', index=0); bpy.ops.object.modifier_apply(modifier='g'); print('LUOI', len(n.luoi.data.polygons), len(n.luoi.data.vertices))
nt = n.luoi.data.materials[0].node_tree
for q in nt.nodes:
    if q.type == 'TEX_IMAGE': q.image.scale(TEXC, TEXC) if q.image.name.startswith('Color') else q.image.scale(TEXC // 2, TEXC // 2)
def tuoi(im, bh=1.14, tp=.16):
    """Màu đậm và tương phản hơn cho giống hình FLUX."""
    a = np.empty(im.size[0] * im.size[1] * 4, 'f4'); im.pixels.foreach_get(a); a = a.reshape(-1, 4); c = a[:, :3]; l = (c @ np.array([.3, .59, .11], 'f4'))[:, None]; c = np.clip(l + (c - l) * bh, 0, 1); c = c + tp * (c - .42) * 4 * c * (1 - c); a[:, :3] = np.clip(c * np.array([.97, 1.03, 1.08], 'f4'), 0, 1); im.pixels.foreach_set(a.ravel()); im.update(); im.pack()
[tuoi(q.image) for q in nt.nodes if q.type == 'TEX_IMAGE' and q.image.name.startswith('Color')]
for o in (kh, ch, k2, c2): o.rotation_mode = 'QUATERNION'
VAT_ = [n.arm, k2, c2]; TR = {}
for dt, L in C.items():
    A = {}
    for o in VAT_: o.animation_data_create(); a = bpy.data.actions.new(f'{dt}_{o.name}'); o.animation_data.action = a; A[o.name] = a
    truoc = {}
    for i, (th, op) in enumerate(L + (L[:1] if dt in ('dung', 'di') else [])):
        dat_Q(n, th, nhanh=True, **op)
        for b in n.arm.pose.bones:
            l, r, _ = b.matrix_basis.decompose(); r = r if b.name not in truoc or truoc[b.name].dot(r) >= 0 else -r; truoc[b.name] = r.copy(); b.rotation_quaternion = r; b.location = l
            if b.name.startswith('ik_') : continue
            b.keyframe_insert('rotation_quaternion', frame=i); 
            if b.name in ('pelvis', 'root'): b.keyframe_insert('location', frame=i)
        for g, o in ((kh, k2), (ch, c2)):
            o.location = g.location; o.scale = g.scale; q = g.rotation_quaternion.copy() if g.rotation_mode == 'QUATERNION' else g.rotation_euler.to_quaternion(); q = q if o.name not in truoc or truoc[o.name].dot(q) >= 0 else -q; truoc[o.name] = q.copy(); o.rotation_quaternion = q; o.keyframe_insert('location', frame=i); o.keyframe_insert('rotation_quaternion', frame=i)
    for o in VAT_: t = o.animation_data.nla_tracks.new(); t.name = dt; st = t.strips.new(dt, 0, A[o.name]); o.animation_data.action = None
    print('DONG', dt, len(L), round(time.time() - t0), flush=True)
[bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o not in (n.arm, n.luoi, k2, c2)]
bpy.ops.export_scene.gltf(filepath=RA, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True, export_image_format='WEBP', export_image_quality=82, export_yup=True, export_skins=True, export_attributes=False, export_materials='EXPORT'); print('XUAT', os.path.getsize(RA))
