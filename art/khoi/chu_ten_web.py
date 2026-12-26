"""Chữ tên game khối 3D cho trang giới thiệu: mặt vàng đúc, viền gỗ sậm, đổ bóng dày.
python chu_ten_web.py <thư mục có hai tệp ttf la.ttf, vn.ttf> <tên ra> <rộng>    # ra <tên>.webp nền trong
Phông Paytone One tách chữ có dấu tiếng Việt sang tệp riêng, nên mỗi chữ lấy ở tệp nào có nó."""
import sys, os, math, bpy, numpy as np
from fontTools.ttLib import TTFont
from PIL import Image
from scipy.ndimage import gaussian_filter
kho, ra, W = sys.argv[1], os.path.abspath(sys.argv[2]), int(sys.argv[3])
F = {k: TTFont(f'{kho}/{k}.ttf') for k in ('la', 'vn')}
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.samples = 40; c.use_denoising = True; s.render.film_transparent = True; s.view_settings.view_transform = 'Standard'
B = {k: bpy.data.fonts.load(os.path.abspath(f'{kho}/{k}.ttf')) for k in F}
def vat(ten, mau, nham, kim, go=0):
    m = bpy.data.materials.new(ten); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = nham; b.inputs['Metallic'].default_value = kim; N, K = t.nodes.new, t.links.new
    g = N('ShaderNodeTexCoord'); r = N('ShaderNodeValToRGB'); p = N('ShaderNodeSeparateXYZ'); K(g.outputs['Object'], p.inputs[0]); q = N('ShaderNodeMapRange'); q.inputs[1].default_value, q.inputs[2].default_value = -.05, .80; K(p.outputs[1], q.inputs[0]); K(q.outputs[0], r.inputs[0]); e = r.color_ramp.elements; e[0].color, e[1].color = (*mau[0], 1), (*mau[1], 1); K(r.outputs[0], b.inputs['Base Color'])
    if go: n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 7; n.inputs['Detail'].default_value = 6; K(g.outputs['Object'], n.inputs[0]); u = N('ShaderNodeBump'); u.inputs['Strength'].default_value = go; u.inputs['Distance'].default_value = .03; K(n.outputs[0], u.inputs['Height']); K(u.outputs[0], b.inputs['Normal'])
    return m
VANG = vat('vang', ((1.0, .33, .02), (1.0, .90, .42)), .22, .45, .12); GO = vat('go', ((.055, .016, .006), (.13, .045, .016)), .5, 0, .5)
def chu(noi, x, y, cong):
    for i, k in enumerate(noi):
        co = cong[i]
        f = 'la' if ord(k) in F['la'].getBestCmap() else 'vn'; g = F[f].getBestCmap()[ord(k)]; w = F[f]['hmtx'][g][0] / F[f]['head'].unitsPerEm
        for lop, day, no, z in ((GO, .20, .030, -.14), (VANG, .055, .004, .13)):
            d = bpy.data.curves.new(k, 'FONT'); d.body = k; d.font = B[f]; d.size = co; d.extrude = day; d.bevel_depth = .030 if lop is VANG else .03; d.bevel_resolution = 6; d.offset = no if lop is GO else -.022; d.resolution_u = 24; d.materials.append(lop); o = bpy.data.objects.new(k, d); bpy.context.collection.objects.link(o); o.location = (x, y - (co - 1) * .30, z); o.rotation_euler = (0, 0, math.radians((-3, 2, -1.5, 2.5, -2)[i % 5]))
        x += (w * .94 - .012) * co
    return x
a = chu('TRIỀU', 0, 0, (1.34, 1.14, 1.04, 1.0, 1.0)); a = chu('RÚT', a + .13, 0, (1.0, 1.08, 1.34))
def den(p, n, m, r, d):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = n; l.color = m; l.size = r; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = p; from mathutils import Vector as V; o.rotation_euler = (V(d) - V(p)).to_track_quat('-Z', 'Y').to_euler()
T = (a / 2, .4, 0); den((a * .3, 3.2, 3.0), 260, (1, .93, .80), 2.2, T); den((a * .9, -2, 3.4), 60, (1, .62, .35), 3, T); den((a * .5, 4, -1.5), 180, (.6, .82, 1), 2, T)
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; t = w.node_tree; b = t.nodes['Background']; g = t.nodes.new('ShaderNodeTexCoord'); p = t.nodes.new('ShaderNodeSeparateXYZ'); r = t.nodes.new('ShaderNodeValToRGB'); q = t.nodes.new('ShaderNodeMapRange'); q.inputs[1].default_value = -1; t.links.new(g.outputs['Generated'], p.inputs[0]); t.links.new(p.outputs[1], q.inputs[0]); t.links.new(q.outputs[0], r.inputs[0]); e = r.color_ramp.elements; e[0].color = (.20, .07, .02, 1); e[1].color = (1, .95, .82, 1); e.new(.52).color = (.55, .30, .12, 1); e.new(.62).color = (.95, .85, .65, 1); t.links.new(r.outputs[0], b.inputs[0]); b.inputs[1].default_value = .9
RONG, CAO = a + .3, 1.66; m = bpy.data.cameras.new('m'); m.type = 'ORTHO'; m.sensor_fit = 'HORIZONTAL'; m.ortho_scale = RONG; o = bpy.data.objects.new('m', m); bpy.context.collection.objects.link(o); s.camera = o; o.location = (a / 2, .42 - 1.0, 8); o.rotation_euler = (math.radians(7.2), 0, 0); s.render.resolution_x, s.render.resolution_y = W, round(W * CAO / RONG)
s.render.filepath = ra + '.png'; bpy.ops.render.render(write_still=True)
h = Image.open(ra + '.png').convert('RGBA'); A = np.asarray(h).astype('f4') / 255; k = W / 1600; bong = np.roll(gaussian_filter(A[..., 3], 9 * k), int(10 * k), 0) * .55; al = A[..., 3] + bong * (1 - A[..., 3]); c = (A[..., :3] * A[..., 3:] + np.array([.05, .03, .08]) * (bong * (1 - A[..., 3]))[..., None]) / np.maximum(al, 1e-4)[..., None]
h = Image.fromarray((np.dstack([c.clip(0, 1), al]) * 255 + .5).astype('u1')); h.crop(Image.fromarray(((al > .02) * 255).astype('u1')).getbbox()).save(ra + '.webp', quality=90, method=6); os.remove(ra + '.png')
