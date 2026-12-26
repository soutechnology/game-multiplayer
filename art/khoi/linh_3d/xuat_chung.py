"""Phần chung khi xuất lính: gắn đồ, giảm lưới, chỉnh màu, ghi động tác."""
from bo_linh import *
import bmesh
def do(n, ma, B):
    z = np.load(f'{NHA}/{ma}/do.npz'); im = bpy.data.images.load(f'{NHA}/{ma}/do.png'); m = bpy.data.materials.new('do'); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.links.new(t.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .85; n.moc = {}
    V = {k[:-2]: [z[k], z[k[:-1] + 'f'], z[k[:-1] + 'u']] for k in z.files if k.endswith('_v')}
    if ma == 'cung_bup':
        c = V['cung'][0]; o = c[abs(c[:, 2] - .76) < .06].mean(0); c -= o * [1, 0, 1]; t_, d_ = c[c[:, 2].argmax()].copy(), c[c[:, 2].argmin()].copy(); x = (t_[0] + d_[0]) / 2; n.moc['cung'] = dict(tren=(t_[0], 0, t_[2] - .03), duoi=(d_[0], 0, d_[2] + .03), day=x); n.moc['ten'] = {}; V['day1'] = V['day']; V['day2'] = V.pop('day'); q = V['ten'][0]; q[:, 0] -= np.median(q[:, 0]); q[:, 2] -= .02
        P = n.H['pelvis']; n.moc['ong'] = v(P) + C_(-.13, .15, -.24); G = [V['ong'][0] - [V['ong'][0][:, 0].mean(), 0, 0]], [V['ong'][1]], [V['ong'][2]]; k = len(G[0][0])
        for a, b in ((-.03, .012), (.005, -.018), (.035, .014), (.0, .022), (-.02, -.012)): W = q * [1, 1, -1] + [0, 0, .60 + a * .4]; W[:, 2] = np.maximum(W[:, 2], .12); W = W @ np.array(xoay((b * 300, a * 200, a * 900))).T + [a, b, 0]; G[0].append(W); G[1].append(V['ten'][1][:, ::-1] + k); G[2].append(V['ten'][2]); k += len(W)
        V['ong'] = [np.concatenate(g) for g in G]
    A_ = np.empty(len(n.luoi.data.vertices) * 3, 'f4'); n.luoi.data.vertices.foreach_get('co', A_); A_ = A_.reshape(-1, 3); c = n.H['spine_05']; q = A_[(abs(A_[:, 0]) < .12) & (abs(A_[:, 2] - c.z + .05) < .16)]; n.moc['lung'] = float(np.quantile(q[:, 1], .98)) + .03; q = A_[(abs(A_[:, 0] + .17) < .04) & (abs(A_[:, 1] - c.y) < .06)]; n.moc['vai'] = Vector((-.17, c.y, float(q[:, 2].max()) + .015))
    a = n.arm; bpy.context.view_layer.objects.active = a; bpy.ops.object.mode_set(mode='EDIT')
    for x in (*B.do, 'vayl', 'vayr'): e = a.data.edit_bones.new('do_' + x); e.head = (0, 0, 0); e.tail = (0, .1, 0); e.roll = 0
    bpy.ops.object.mode_set(mode='OBJECT'); P, F, U, W, k = [], [], [], [], 0
    for x in B.do: q = V[x]; P.append(q[0]); F.append(q[1] + k); U.append(q[2]); W.append((x, k, len(q[0]))); k += len(q[0])
    F, U = np.concatenate(F), np.concatenate(U); me = bpy.data.meshes.new('do'); me.from_pydata(np.concatenate(P).tolist(), [], F.tolist()); me.uv_layers.new(name='UVMap').data.foreach_set('uv', U[F.ravel()].astype('f4').ravel()); me.polygons.foreach_set('use_smooth', [True] * len(F)); me.materials.append(m)
    if any(x.startswith('lua') for x in B.do):
        l = bpy.data.materials.new('lua'); l.use_nodes = True; p = l.node_tree.nodes['Principled BSDF']; e = l.node_tree.nodes.new('ShaderNodeTexImage'); e.image = im; l.node_tree.links.new(e.outputs[0], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = 1.; p.inputs['Base Color'].default_value = (0, 0, 0, 1); me.materials.append(l); k = 0
        for x in B.do: f = len(V[x][1]); [setattr(me.polygons[j], 'material_index', 1) for j in range(k, k + f) if x.startswith('lua')]; k += f
    o = bpy.data.objects.new('do', me); bpy.context.scene.collection.objects.link(o); o.parent = a
    for x, i, l in W: o.vertex_groups.new(name='do_' + x).add(list(range(i, i + l)), 1, 'REPLACE')
    o.modifiers.new('a', 'ARMATURE').object = a; n.vat = o; [setattr(a.pose.bones['do_' + x], 'rotation_mode', 'QUATERNION') for x in (*B.do, 'vayl', 'vayr')]; print('NGHI', [tuple(round(q, 3) for q in r) for r in a.data.bones['do_' + B.do[0]].matrix_local])
def vat_vay(n, day=0., ru=0.):
    """Vạt váy trước theo đùi, đùi càng gập thì vải càng trượt ra phía gối. ru: độ vải rũ xuống đùi khi nằm ngửa."""
    ra = {}; nam = ms((n.Q['pelvis'] @ Vector((0, -1, 0))).z, -.05, .35)
    for b in 'lr':
        x = 'thigh_' + b; H = n.H; d = (n.Hd['calf_' + b] - n.Hd[x]).normalized(); g = max(0., (n.Q['pelvis'] @ Vector((0, -1, 0))).dot(d)); f = n.Q['pelvis'] @ Vector((0, -1, 0)); f = (f - d * f.dot(d)); f = f.normalized() if f.length > .05 else Vector((0, 0, 1)); ra['vay' + b] = Matrix.Translation(d * min(.20, .24 * g) + f * day * min(1, 2 * g)) @ Matrix.Translation(n.Hd[x]) @ Matrix.Rotation(-math.radians(ru) * nam, 4, d.cross(f)) @ Matrix.Translation(-n.Hd[x]) @ xuong_do(n, x) @ Matrix.Translation(-H[x])
    return ra
def nhe(n, MAT, TEXC):
    # Mảnh da áo trong tệp gốc rời nhau ở đường may. Phải hàn lại trước, không thì lúc giảm lưới các mảnh co về hai phía, hở thành vết nứt.
    h = bmesh.new(); h.from_mesh(n.luoi.data); bmesh.ops.remove_doubles(h, verts=h.verts, dist=1e-5); h.to_mesh(n.luoi.data); h.free()
    bpy.context.view_layer.objects.active = n.luoi; m = n.luoi.modifiers.new('g', 'DECIMATE'); m.ratio = min(1, MAT / len(n.luoi.data.polygons)); bpy.ops.object.modifier_move_to_index(modifier='g', index=0); bpy.ops.object.modifier_apply(modifier='g'); nt = n.luoi.data.materials[0].node_tree
    for q in nt.nodes:
        if q.type == 'TEX_IMAGE':
            c = q.image.name.startswith('Color'); q.image.scale(*[TEXC if c else TEXC // 2] * 2); tuoi(q.image) if c else None
def tuoi(im, bh=1.14, tp=.16):
    """Màu đậm và tương phản hơn cho giống hình FLUX."""
    a = np.empty(im.size[0] * im.size[1] * 4, 'f4'); im.pixels.foreach_get(a); a = a.reshape(-1, 4); c = a[:, :3]; l = (c @ np.array([.3, .59, .11], 'f4'))[:, None]; c = np.clip(l + (c - l) * bh, 0, 1); c = c + tp * (c - .42) * 4 * c * (1 - c); a[:, :3] = np.clip(c * np.array([.97, 1.03, 1.08], 'f4'), 0, 1); im.pixels.foreach_set(a.ravel()); im.update(); im.pack()
def chay(n, B, dt, L):
    """Lần lượt từng khung: đặt thân, tay, rồi trả thế của đồ nghề."""
    vong = dt in ('dung', 'di', *getattr(B, 'lap', ()))
    if not hasattr(B, 've'):  # Vách Da: cách cầm khiên đã duyệt
        for i, (th, op) in enumerate(L + (L[:1] if vong else [])): dat_Q(n, th, nhanh=True, **{k: op[k] for k in ('khien', 'chuy', 'ngua', 'nghieng', 'mo') if k in op}); yield i, B.dat(n, op)
        return
    n.chi_tinh = True; n.dien = getattr(n, 'dien', None) or Dien(n)
    for i, M in n.dien.chay(B, dt, L, vong): yield i, M
    if vong: n.dien.i = 0; n.dien.than(*L[0]); M = B.ve(n.dien, n, L[0][1]); ghi_the(n); yield len(L), M
def ghi(n, B, C, RA):
    a = n.arm; a.animation_data_create(); cho = set(q.name for q in a.pose.bones if q.name.startswith('ik_'))
    for dt, L in C.items():
        ac = bpy.data.actions.new(dt); a.animation_data.action = ac; truoc = {}
        for i, Md in chay(n, B, dt, L):
            for x, M in {**Md, **vat_vay(n, getattr(B, 'day_vay', .035), getattr(B, 'ru', 30.) * (dt == 'guc' and hasattr(B, 've')))}.items(): a.pose.bones['do_' + x].matrix_basis = a.data.bones['do_' + x].matrix_local.inverted() @ M
            for b in a.pose.bones:
                if b.name in cho: continue
                l, r, sc = b.matrix_basis.decompose(); r = -r if b.name in truoc and truoc[b.name].dot(r) < 0 else r; truoc[b.name] = r.copy(); b.rotation_quaternion = r; b.location = l; b.keyframe_insert('rotation_quaternion', frame=i); d = b.name.startswith('do_')
                if d or b.name in ('pelvis', 'root'): b.keyframe_insert('location', frame=i)
                if d: b.scale = sc; b.keyframe_insert('scale', frame=i)
        t = a.animation_data.nla_tracks.new(); t.name = dt; t.strips.new(dt, 0, ac); a.animation_data.action = None; print('DONG', dt, len(L), round(time.time() - t0), flush=True)
    n.dien.bao() if hasattr(n, 'dien') else None
    [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o not in (n.arm, n.luoi, n.vat)]
    bpy.ops.wm.save_as_mainfile(filepath=RA[:-4] + '.blend', compress=True) if os.environ.get('BLEND') else None
    bpy.ops.export_scene.gltf(filepath=RA, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_optimize_animation_size=True, export_image_format='WEBP', export_image_quality=82, export_yup=True, export_skins=True, export_attributes=False, export_materials='EXPORT'); print('XUAT', os.path.getsize(RA))
