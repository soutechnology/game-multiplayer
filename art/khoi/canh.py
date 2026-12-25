"""Dựng cảnh Blender: vật liệu, ánh sáng, máy quay, xuất hình."""
import bpy, math, numpy as np
from mathutils import Vector
from hinh_khoi import hx, PHE_SO
MAU_THU = [None]  # None: tô trắng xám để mã game nhuộm; hoặc mã màu để xem thử
VL = {}
def moi(rong, cao, mau=32):
    bpy.ops.wm.read_factory_settings(use_empty=True); VL.clear()
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles
    c.device = 'CPU'; c.samples = mau; c.use_denoising = True; c.use_adaptive_sampling = True; c.adaptive_threshold = .04
    c.max_bounces = 4; c.diffuse_bounces = 2; c.glossy_bounces = 2; c.transmission_bounces = 0
    s.render.use_persistent_data = True
    s.render.film_transparent = True; s.render.resolution_x, s.render.resolution_y = rong, cao
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'
    w = bpy.data.worlds.new('troi'); s.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.50, .60, .85, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .62
    return s
def den(huong, manh, mau, goc=8):
    l = bpy.data.lights.new('den', 'SUN'); l.energy = manh; l.color = mau; l.angle = math.radians(goc)
    o = bpy.data.objects.new('den', l); bpy.context.collection.objects.link(o)
    o.rotation_euler = (-Vector(huong)).to_track_quat('-Z', 'Y').to_euler(); return o
def may(cao_do, tam, khung, xa=20):
    c = bpy.data.cameras.new('may'); c.type = 'ORTHO'; c.ortho_scale = khung; o = bpy.data.objects.new('may', c); bpy.context.collection.objects.link(o)
    e = math.radians(cao_do); v = Vector((0, -math.cos(e), math.sin(e))); o.location = Vector(tam) + v * xa; o.rotation_euler = (-v).to_track_quat('-Z', 'Y').to_euler(); c.clip_end = 100
    bpy.context.scene.camera = o; return o
def nang(k=1.):
    """Bộ đèn chung cho mọi nhân vật: nắng ấm từ trên bên trái, viền sáng lạnh từ sau bên phải. Bóng ngắn và mềm."""
    den((-1, -.8, 2.35), 4.3 * k, (1, .88, .70), 14); den((1.25, 1, .7), 2.6 * k, (.55, .78, 1), 10).data.use_shadow = False
def dem(k=1.):
    """Đèn đêm cho quân, thú và tướng: trăng lạnh từ sau bên phải viền sáng dáng người, lửa ấm hắt từ trước bên trái. Bóng đổ cùng phía với bóng nhà."""
    b = bpy.context.scene.world.node_tree.nodes['Background']; b.inputs[0].default_value = (.20, .32, .66, 1); b.inputs[1].default_value = .75
    den((1.15, .30, 1.25), 4.8 * k, (.50, .70, 1), 3); den((-1, -1.25, .95), 3.3 * k, (1, .70, .42), 18).data.use_shadow = False
def mat_nuoc(o=12):
    """Mặt nước vô hình: che phần chìm bên dưới, không nhận bóng."""
    bpy.ops.mesh.primitive_plane_add(size=o); p = bpy.context.object; m = bpy.data.materials.new('nuoc'); m.use_nodes = True; h = m.node_tree.nodes.new('ShaderNodeHoldout'); m.node_tree.links.new(h.outputs[0], m.node_tree.nodes['Material Output'].inputs[0]); p.data.materials.append(m); return p
def san(o=6):
    bpy.ops.mesh.primitive_plane_add(size=o); p = bpy.context.object; p.is_shadow_catcher = True; return p
LOAI = {  # nhám, độ gồ, cỡ vân, kéo dài theo trục z, tán xạ dưới da
    'da': (.55, .06, 55, 1, .12), 'vai': (.9, .35, 70, 1, 0), 'dathu': (.78, .45, 26, 1, 0), 'go': (.7, .5, 30, .12, 0),
    'xuong': (.42, .16, 18, .5, .06), 'vo': (.33, .14, 16, 1, .05), 'da_tang': (.82, .7, 14, 1, 0), 'mai': (.38, .3, 20, 1, 0), 'long': (.8, .1, 30, 1, 0), 'mat': (.12, 0, 1, 1, 0), 'lua': (.6, 0, 1, 1, 0), 'mat_lua': (.5, 0, 1, 1, 0)}
def vat_lieu(loai, mau=None, anh=None):
    k = (loai, mau, anh and anh[0])
    if k in VL: return VL[k]
    nham, go, co, keo, sss = LOAI[loai]; m = bpy.data.materials.new(str(k)); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; N = t.nodes.new; Lk = t.links.new
    b.inputs['Roughness'].default_value = nham; b.inputs['Specular IOR Level'].default_value = .4
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.06, .025, .015)
    PM = (*hx(MAU_THU[0] or '#dcdce0'), 1); ph = N('ShaderNodeRGB'); ph.outputs[0].default_value = PM
    if mau == 'phe': goc = ph.outputs[0]; v = N('ShaderNodeValue'); v.outputs[0].default_value = 1; mn = v.outputs[0]
    elif mau: r = N('ShaderNodeRGB'); r.outputs[0].default_value = (*hx(mau), 1); goc = r.outputs[0]; v = N('ShaderNodeValue'); v.outputs[0].default_value = 0; mn = v.outputs[0]
    else:
        r = N('ShaderNodeAttribute'); r.attribute_name = 'Col'; mn = r.outputs[3]; mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; Lk(mn, mx.inputs[0]); Lk(r.outputs[0], mx.inputs[6]); Lk(ph.outputs[0], mx.inputs[7]); goc = mx.outputs[2]
    tc = N('ShaderNodeTexCoord')
    if anh:  # (tệp, rộng, tâm x, tâm z) chiếu theo trục y của vật
        im = N('ShaderNodeTexImage'); im.image = bpy.data.images.load(anh[0]); im.extension = 'CLIP'; mp = N('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (math.pi / 2, 0, 0)
        cb = N('ShaderNodeCombineXYZ'); sp = N('ShaderNodeSeparateXYZ'); Lk(tc.outputs['Object'], sp.inputs[0])
        for i, (o, c0) in enumerate(((0, anh[2]), (2, anh[3]))):
            q = N('ShaderNodeMath'); q.operation = 'MULTIPLY_ADD'; q.inputs[1].default_value = 1 / anh[1]; q.inputs[2].default_value = .5 - c0 / anh[1]; Lk(sp.outputs[o], q.inputs[0]); Lk(q.outputs[0], cb.inputs[i])
        Lk(cb.outputs[0], im.inputs[0]); mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; Lk(im.outputs[1], mx.inputs[0]); Lk(goc, mx.inputs[6]); Lk(ph.outputs[0], mx.inputs[7]); goc = mx.outputs[2]; mm = N('ShaderNodeMath'); mm.operation = 'MAXIMUM'; Lk(mn, mm.inputs[0]); Lk(im.outputs[1], mm.inputs[1]); mn = mm.outputs[0]
    if go:
        mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, keo); Lk(tc.outputs['Object'], mp.inputs[0])
        nz = N('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = co; nz.inputs['Detail'].default_value = 5; Lk(mp.outputs[0], nz.inputs[0])
        bp = N('ShaderNodeBump'); bp.inputs['Strength'].default_value = go; bp.inputs['Distance'].default_value = .02; Lk(nz.outputs[0], bp.inputs['Height']); Lk(bp.outputs[0], b.inputs['Normal'])
        rp = N('ShaderNodeMapRange'); rp.inputs[1].default_value = .3; rp.inputs[2].default_value = .7; rp.inputs[3].default_value = 1 - .32 * min(1, go * 1.6); rp.inputs[4].default_value = 1.08; Lk(nz.outputs[0], rp.inputs[0])
        ml = N('ShaderNodeMix'); ml.data_type = 'RGBA'; ml.blend_type = 'MULTIPLY'; ml.inputs[0].default_value = 1; Lk(goc, ml.inputs[6]); Lk(rp.outputs[0], ml.inputs[7]); goc = ml.outputs[2]
    Lk(goc, b.inputs['Base Color'])
    if loai in ('lua', 'mat_lua'): Lk(goc, b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.1 if loai == 'lua' else 3.
    aov = N('ShaderNodeOutputAOV'); aov.aov_name = 'phe'; Lk(mn, aov.inputs['Value'])  # mặt nạ màu phe, xuất cùng lượt với hình
    VL[k] = m; return m
def khop(ten, cha=None, p=(0, 0, 0)):
    o = bpy.data.objects.new(ten, None); bpy.context.collection.objects.link(o); o.parent = cha; o.location = p; return o
def luoi(v, t, mau, loai, cha=None, p=(0, 0, 0), anh=None):
    m = bpy.data.meshes.new('m'); m.vertices.add(len(v)); m.vertices.foreach_set('co', np.asarray(v, 'f4').ravel())
    m.loops.add(len(t) * 3); m.loops.foreach_set('vertex_index', np.asarray(t, 'i4').ravel()); m.polygons.add(len(t)); m.polygons.foreach_set('loop_start', np.arange(len(t), dtype='i4') * 3)
    m.update(calc_edges=True); m.polygons.foreach_set('use_smooth', np.ones(len(t), bool))
    if not isinstance(mau, str): a = m.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); w = np.clip((mau.max(1) - 1.02) / (PHE_SO - 1.02), 0, 1)[:, None]; c = np.clip((mau - w * PHE_SO) / np.maximum(1 - w, .05), 0, 1); a.data.foreach_set('color', np.c_[np.where(w > .9, .7, c), w].astype('f4').ravel())
    m.materials.append(vat_lieu(loai, mau if isinstance(mau, str) else None, anh)); o = bpy.data.objects.new('v', m); bpy.context.collection.objects.link(o); o.parent = cha; o.location = p; return o
def soi(ds, mau, loai, cha=None, p=(0, 0, 0), tron=2):
    """Nhiều sợi thuôn (lông, râu, tóc, dây). ds: [(điểm (n,3), bán kính (n))]"""
    c = bpy.data.curves.new('s', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 1; c.bevel_resolution = tron; c.use_fill_caps = True
    for q, r in ds:
        s = c.splines.new('NURBS'); s.points.add(len(q) - 1); s.use_endpoint_u = True; s.order_u = min(4, len(q)); s.resolution_u = 4
        s.points.foreach_set('co', np.c_[q, np.ones(len(q))].ravel()); s.points.foreach_set('radius', np.asarray(r, float))
    c.materials.append(vat_lieu(loai, mau)); o = bpy.data.objects.new('s', c); bpy.context.collection.objects.link(o); o.parent = cha; o.location = p; return o
def xuat(f): bpy.context.scene.render.filepath = f; bpy.ops.render.render(write_still=True)
def bat_mat_na():
    s = bpy.context.scene; v = bpy.context.view_layer.aovs.add(); v.name = 'phe'; v.type = 'VALUE'; i = s.render.image_settings
    if hasattr(i, 'media_type'): i.media_type = 'MULTI_LAYER_IMAGE'
    i.file_format = 'OPEN_EXR_MULTILAYER'; i.color_depth = '16'
def xuat_hai_lop(f, co_mau=True):
    """Một lượt dựng ra hai tệp: f.png và f_mau.png (xám, chỗ sáng là chỗ nhuộm màu phe)."""
    import OpenEXR, os
    from PIL import Image
    xuat(f + '.exr'); c = {k: v for q in OpenEXR.File(f + '.exr', separate_channels=True).parts for k, v in q.channels.items()}; os.remove(f + '.exr'); g = {'.'.join(k.split('.')[-2:]): v.pixels.astype('f4') for k, v in c.items()}
    a = np.clip(g['Combined.A'], 0, 1); q = np.maximum(a, 1e-4); m = np.stack([g['Combined.' + k] / q for k in 'RGB'], -1).clip(0, 1); m = np.where(m <= .0031308, m * 12.92, 1.055 * m ** (1 / 2.4) - .055)
    Image.fromarray((np.dstack([m * (a > 0)[..., None], a]) * 255 + .5).astype('u1')).save(f + '.png', compress_level=2)
    if co_mau: p = next((v for k, v in g.items() if 'phe' in k), None); assert p is not None, list(c); Image.fromarray((np.clip(p / q, 0, 1) * 255 + .5).astype('u1')).save(f + '_mau.png', compress_level=2)
def nhanh(mau=24):
    """Cấu hình chụp quân cỡ nhỏ: bỏ tán xạ dưới da và ánh sáng dội nhiều lần, ở cỡ này mắt không thấy khác."""
    s = bpy.context.scene; c = s.cycles; c.samples = mau; c.max_bounces = c.diffuse_bounces = c.glossy_bounces = 1; c.adaptive_threshold = .06; c.adaptive_min_samples = 8; s.render.threads_mode = 'FIXED'; s.render.threads = 1
    for m in bpy.data.materials:
        for n in (m.node_tree.nodes if m.node_tree else ()):
            if n.type == 'BSDF_PRINCIPLED': n.inputs['Subsurface Weight'].default_value = 0
def che_do_bong(san_, bat):
    """bat: chỉ chụp bóng đổ lên mặt đất trắng, dưới một mình ánh trăng, nửa cỡ. Tắt: chụp hình không có mặt đất."""
    s = bpy.context.scene; r = s.render; nen = s.world.node_tree.nodes['Background'].inputs[1]
    if bat: s['giu'] = [nen.default_value, s.cycles.samples]; nen.default_value = 0; s.cycles.samples = 12; r.resolution_percentage = 50; s.cycles.use_denoising = False
    else:
        if 'giu' in s: nen.default_value, s.cycles.samples = s['giu'][0], int(s['giu'][1])
        r.resolution_percentage = 100; s.cycles.use_denoising = True
    san_.hide_render = not bat
    for o in s.objects:
        if o.type == 'LIGHT': o.hide_render = bat and not o.data.use_shadow
        elif o.type in ('MESH', 'CURVE', 'CURVES') and o is not san_: o.visible_camera = not bat; o.hide_render = bat and o.name.startswith('nuoc')
def san_bong(o=14):
    bpy.ops.mesh.primitive_plane_add(size=o); p = bpy.context.object; m = bpy.data.materials.new('san_bong'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0; b.inputs['Base Color'].default_value = (.2, .2, .2, 1); p.data.materials.append(m); return p
def lot_bong(f, dam=.85):
    """Đọc lượt bóng f_b.exr rồi lót dưới hình f.png."""
    import OpenEXR, os
    from PIL import Image, ImageFilter
    c = {k: v for q in OpenEXR.File(f + '_b.exr', separate_channels=True).parts for k, v in q.channels.items()}; os.remove(f + '_b.exr'); g = next(v.pixels.astype('f4') for k, v in c.items() if k.endswith('Combined.G')); b = 1 - np.clip(g / max(np.percentile(g, 98), 1e-4), 0, 1); b = np.clip((b - .18) / .76, 0, 1)
    h = Image.open(f + '.png').convert('RGBA'); l = Image.new('RGBA', h.size, (0, 0, 0, 0)); l.putalpha(Image.fromarray((b * 255 * dam).astype('u1')).resize(h.size, Image.BICUBIC).filter(ImageFilter.GaussianBlur(h.width / 260))); l.alpha_composite(h); l.save(f + '.png', compress_level=2)
def gop_vat():
    """Gộp mọi lưới và sợi cùng một khớp thành một vật để chụp nhiều khung nhanh hơn. Vật có tên trong GIU (dây đổi hình theo khung) để nguyên."""
    s = bpy.context.scene; dg = bpy.context.evaluated_depsgraph_get(); nhom = {}
    for o in list(s.objects):
        if o.parent is None or o.name in GIU or o.type not in ('MESH', 'CURVE'): continue
        nhom.setdefault(o.parent, []).append(o)
    for cha, ds in nhom.items():
        moi_ = []
        for o in ds:
            if o.type == 'CURVE': m = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); n = bpy.data.objects.new('v', m); bpy.context.collection.objects.link(n); n.parent = cha; n.matrix_basis = o.matrix_basis.copy(); bpy.data.objects.remove(o); o = n
            moi_.append(o)
        if len(moi_) > 1:
            with bpy.context.temp_override(active_object=moi_[0], object=moi_[0], selected_objects=moi_, selected_editable_objects=moi_): bpy.ops.object.join()
GIU = set()
