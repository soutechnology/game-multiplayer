"""Lấy người từ mẫu của hoạ sĩ Blender Studio (CC-BY 4.0) đã chỉnh nét mặt, tay hạ xuống dáng chữ A, cất thành tệp nhỏ để may đồ.
python trich.py <rain|snow> <tệp mẫu> <tên ra> <tệp nét mặt .json>. Tệp mẫu và tệp ra không nằm trong kho."""
import sys, os, json, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.insert(1, os.environ.get('HOA_SI', '.'))
from mau_hoa_si import *
kieu, tep, ra, net = sys.argv[1:5]; net = json.load(open(net)) if os.path.exists(net) else json.loads(net)
if kieu == 'rain':
    m = Mau(tep, 'rain'); TAY = ('FK-Upperarm_Parent', 'FK-Forearm', 'FK-Hand')
    X = {'pelvis': 'Pelvis', 'spine_01': 'Spine1', 'spine_02': 'Spine2', 'spine_03': 'Spine3', 'neck_01': 'Neck', 'head': 'Head'}
    for b in 'lr': X.update({f'{a}_{b}': c + '.' + b.upper() for a, c in dict(clavicle='Clavicle', upperarm='Upperarm1', lowerarm='Forearm1', hand='Hand', thigh='Thigh1', calf='Shin1', foot='Foot', ball='Toe').items()}); X.update({f'{f}_0{i}_{b}': f'{f.title()}{i + (f != "thumb")}.{b.upper()}' for f in ('index', 'middle', 'ring', 'pinky', 'thumb') for i in (1, 2, 3)})
    DAU = dict(dau='head', mat='eyes', giac='eye_cornea', dom='eye_dots', may='eyebrows', mi='eyelashes', rang1='gums_upper', rang2='gums_lower', luoi='tongue')
else:
    m = Mau.__new__(Mau); bpy.ops.wm.open_mainfile(filepath=tep, use_scripts=False, load_ui=False); m.s = bpy.context.scene; m.ten = 'snow'; m.r = bpy.data.objects['RIG-Snow']; m.p = m.r.pose.bones; m.s.render.use_simplify = False; TAY = ('FK-UpperArm', 'FK-Forearm', 'FK-Wrist')
    for p in m.p:
        for k in p.keys():
            if k.lower().startswith('ik') and isinstance(p[k], (int, float)): p[k] = type(p[k])(0)
    for q in m.r.data.keys(): pass
    m.cap(); X = {'pelvis': 'Hip_Center', 'spine_01': 'Spine', 'spine_02': 'RibCage', 'spine_03': 'Chest', 'neck_01': 'Neck', 'head': 'Head'}
    for b in 'lr': X.update({f'{a}_{b}': c + '.' + b.upper() for a, c in dict(clavicle='Shoulder', upperarm='UpperArm_1', lowerarm='Forearm_1', hand='Wrist', thigh='Thigh_1', calf='Knee_1', foot='Foot', ball='Toes').items()}); X.update({f'{f}_0{i}_{b}': f'Finger_{f.title()}{i}.{b.upper()}' for f in ('index', 'middle', 'ring', 'pinky', 'thumb') for i in (1, 2, 3)})
    DAU = dict(dau='head', mat='eyes', giac='', dom='eye_dots', may='eyebrows', rang1='teeth_upper', rang2='teeth_lower', loi1='gums_upper', loi2='gums_lower', luoi='tongue', toc='hair_base')
for p in m.p:
    if p.name.startswith(('FK-', 'IK-', 'MSTR-Foot', 'MSTR-Hips', 'MSTR-Chest', 'MSTR-Pelvis', 'MSTR-P-Foot')) and not any(k in p.name for k in ('Tongue', 'Hair', 'Ponytail')): p.matrix_basis = Matrix()
m.cap()
ob = lambda k: bpy.data.objects.get('GEO-snow_eye_corneas') if kieu == 'snow' and k == 'giac' else m.o(DAU[k])
for b, s in (('L', 1), ('R', -1)):
    t0 = m.p[TAY[0] + '.' + b].matrix.to_3x3().col[1].copy()
    for x in TAY[:2]: m.huong(f'{x}.{b}', (s * .74, .02, -.67))
    m.huong(f'{TAY[2]}.{b}', (s * .76, -.02, -.65))
for x, (a, d) in net.get('quay', {}).items(): m.quay(x, a, d)
for x, k in net.get('bien', {}).items(): m.bien(x, **k)
if net.get('nhin'): m.nhin(net['nhin'], net.get('loe', .065))
m.hien(m.o('body')); O = {'than': m.o('body'), **{k: ob(k) for k in DAU}}
for o in O.values():
    o.hide_viewport = False; o.hide_set(False)
    for q in list(o.modifiers):
        if q.type == 'SUBSURF' or (q.type == 'MASK'): o.modifiers.remove(q)
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); V_ = {}; ds = []
A = {k: X[k] for k in X}; H = {}
P0 = lambda n: m.r.matrix_world @ m.p['DEF-' + n].matrix.translation
for k, n in X.items(): e = m.p['DEF-' + n]; H[k] = [list(m.r.matrix_world @ e.head), list(m.r.matrix_world @ e.tail)]
for k, o in O.items():
    e = o.evaluated_get(dg); D = bpy.data.meshes.new_from_object(e, preserve_all_data_layers=True, depsgraph=dg); D.transform(o.matrix_world); D.name = 'HS_' + k; q = bpy.data.objects.new('HS_' + k, D); ds.append(q); mat = [s.material for s in o.material_slots]
    D.materials.clear(); [D.materials.append(a) for a in mat]
    if k in ('than', 'dau'):
        nh = [g.name for g in o.vertex_groups]; assert len(D.vertices) == len(o.data.vertices), (k, len(D.vertices)); q.vertex_groups.clear(); W = {}
        for i, a in enumerate(o.data.vertices):
            for g in a.groups:
                if nh[g.group].startswith('DEF') and g.weight > 1e-4: W.setdefault(nh[g.group][4:], []).append((i, g.weight))
        V_[k] = W
    print(k, len(D.vertices), [a.name if a else None for a in D.materials], [u.name for u in D.uv_layers], np.array([v.co for v in D.vertices]).min(0).round(3), np.array([v.co for v in D.vertices]).max(0).round(3))
for q in ds:
    for M in q.data.materials:
        for T in ([M.node_tree] if M and M.node_tree else []):
            if T.animation_data: T.animation_data_clear()
for im in bpy.data.images:
    if im.source == 'FILE' and im.filepath and not im.packed_file:
        im.filepath = bpy.path.abspath(im.filepath)
json.dump(dict(H=H, W=V_, X=X), open(ra + '.json', 'w')); bpy.data.libraries.write(ra + '.blend', set(ds), path_remap='ABSOLUTE', fake_user=True); print('xong', os.path.getsize(ra + '.blend'))
