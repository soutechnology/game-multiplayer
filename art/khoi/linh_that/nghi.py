"""Đưa lính cũ về thế nghỉ, cất đồ cầm tay, chụp mặt trước, bên, sau làm khuôn cho FLUX. LINH=mã."""
from that import *
def ve_nghi(n):
    n.dang({}); bpy.context.view_layer.update(); cung = {o.name for o, _, _ in n.cung}; cam = {c[0].name for c in CAM}; bo = []
    for o in bpy.data.objects:
        if o.type not in ('MESH', 'CURVES', 'CURVE'): continue
        q, tot = o, any(m.type == 'ARMATURE' for m in o.modifiers) if o.type != 'CURVES' or o.modifiers else False
        while q: 
            if q.name in cam: tot = False; break
            if q.name in cung: tot = True
            q = q.parent
        if not tot: o.hide_render = True; bo.append(o.name)
    return bo
if __name__ == '__main__':
    s, w, bg = canh(); n, K = lam_vach() if MA == 'vach_da' else lam(); bo = ve_nghi(n); print('BO', len(bo), bo[:40]); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); print('CAO', n.cao, 'VAT', sorted({(o.name.split('.')[0], o.type) for o in bpy.data.objects if not o.hide_render}))
    s.cycles.samples = 8; bg.inputs[0].default_value = (.8, .8, .8, 1); bg.inputs[1].default_value = 1.; [setattr(q.data, 'energy', 0) for q, _ in DEN]; den((-1, -2, 2), 2, (1, 1, 1), .5); c = bpy.data.cameras.new('c'); O = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(O); s.camera = O; c.type = 'ORTHO'; c.ortho_scale = 2.368; s.render.resolution_percentage = 100; s.render.resolution_x, s.render.resolution_y = 880, 1184
    for q, h_ in DEN: q.rotation_euler = (-h_).to_track_quat('-Z', 'Y').to_euler()
    for k, L_, r in (('t', (0, -6, 1.07), 0), ('b', (6, 0, 1.07), 90), ('s', (0, 6, 1.07), 180)): O.location = L_; O.rotation_euler = (math.pi / 2, 0, math.radians(r)); s.render.filepath = f'/tmp/ng_{MA}_{k}.png'; bpy.ops.render.render(write_still=True)
