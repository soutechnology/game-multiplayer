"""Lửa, khói và cú nổ bụi dựng bằng khối khí của Blender: python lua_that.py <thư mục ra> <lua|khoi|no> [từ đến]
lua: 20 khung lặp liền mạch. khoi: 4 cụm khói. no: 12 khung cú va chạm. hat.py gộp các hình này vào hat@2x."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, canh
from PIL import Image
LOAI_ = {'lua': (96, 144, 20), 'khoi': (112, 112, 4), 'no': (160, 160, 12)}
def cay(t):  # vài hàm nối nút cho gọn
    N, L = t.nodes.new, t.links.new
    def mt(op, a, b=0., c=0., kep=False):
        n = N('ShaderNodeMath'); n.operation = op; n.use_clamp = kep
        for i, v in enumerate((a, b, c)):
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: L(v, n.inputs[i])
        return n.outputs[0]
    return N, L, mt
def khi(loai):
    """Một hộp khí. Trả về hàm dat(t) đặt thời điểm."""
    bpy.ops.mesh.primitive_cube_add(size=2); o = bpy.context.object; o.scale = (1, 1, 1.5) if loai == 'lua' else (1, 1, 1); bpy.ops.object.transform_apply(scale=True); m = bpy.data.materials.new('khi'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N, L, mt = cay(t); ra = N('ShaderNodeOutputMaterial'); tc = N('ShaderNodeTexCoord'); s = N('ShaderNodeSeparateXYZ'); L(tc.outputs['Object'], s.inputs[0]); x, y, z = s.outputs
    T = N('ShaderNodeValue').outputs[0]; W = N('ShaderNodeValue').outputs[0]
    def on(co, chi_tiet, zz): c = N('ShaderNodeCombineXYZ'); L(x, c.inputs[0]); L(y, c.inputs[1]); L(zz, c.inputs[2]); n = N('ShaderNodeTexNoise'); n.noise_dimensions = '4D'; n.inputs['Scale'].default_value = co; n.inputs['Detail'].default_value = chi_tiet; L(c.outputs[0], n.inputs['Vector']); L(W, n.inputs['W']); return n.outputs[0]
    if loai == 'lua':
        h = mt('MULTIPLY_ADD', z, 1 / 3, .5); z2 = mt('MULTIPLY_ADD', z, .62, mt('MULTIPLY', T, -2.6)); n1 = mt('SUBTRACT', on(1.5, 1, z2), .5); n2 = mt('SUBTRACT', on(3.6, 3, z2), .5); lech = mt('MULTIPLY', mt('MULTIPLY', n1, 1.7), h); X = mt('ADD', x, lech); r = mt('SQRT', mt('ADD', mt('MULTIPLY', X, X), mt('MULTIPLY', y, y)))
        rong = mt('MULTIPLY', mt('POWER', mt('MULTIPLY', h, 5.5, kep=True), .5), mt('MULTIPLY', mt('POWER', mt('SUBTRACT', 1, h, kep=True), .75), .80)); d = mt('SUBTRACT', 1, mt('DIVIDE', r, mt('ADD', rong, .001))); d = mt('ADD', d, mt('MULTIPLY', n2, mt('MULTIPLY_ADD', h, 3.4, .5))); d = mt('MULTIPLY', mt('SUBTRACT', d, mt('MULTIPLY', h, .30)), 1.35, kep=True)
        rp = N('ShaderNodeValToRGB'); e = rp.color_ramp.elements; e[0].position, e[0].color = 0, (.55, .02, .0, 1); e[1].position, e[1].color = 1, (1, .80, .34, 1); [setattr(e.new(p), 'color', c) for p, c in ((.25, (1, .10, .006, 1)), (.6, (1, .34, .035, 1)))]; L(d, rp.inputs[0]); em = N('ShaderNodeEmission'); L(rp.outputs[0], em.inputs[0]); L(mt('MULTIPLY', mt('POWER', d, 1.5), 15), em.inputs[1]); ab = N('ShaderNodeVolumeAbsorption'); ab.inputs[0].default_value = (0, 0, 0, 1); L(mt('MULTIPLY', d, 9), ab.inputs[1]); ad = N('ShaderNodeAddShader'); L(em.outputs[0], ad.inputs[0]); L(ab.outputs[0], ad.inputs[1]); L(ad.outputs[0], ra.inputs['Volume'])
    else:
        r = mt('SQRT', mt('ADD', mt('ADD', mt('MULTIPLY', x, x), mt('MULTIPLY', y, y)), mt('MULTIPLY', z, z))); n = mt('SUBTRACT', on(1.7, 5, z), .5); bk = T if loai == 'no' else .62; d = mt('MULTIPLY', mt('ADD', mt('SUBTRACT', bk, r), mt('MULTIPLY', n, 1.5)), 5, kep=True); D = N('ShaderNodeValue').outputs[0]; pv = N('ShaderNodeVolumePrincipled'); pv.inputs['Color'].default_value = (.92, .92, .94, 1); L(mt('MULTIPLY', d, D), pv.inputs['Density']); L(pv.outputs[0], ra.inputs['Volume']); D.node.outputs[0].default_value = 5
    o.data.materials.append(m); return T.node.outputs[0], W.node.outputs[0], (D.node.outputs[0] if loai != 'lua' else None)
def main(ra, loai, a=0, b=None):
    w, h, n = LOAI_[loai]; os.makedirs(ra, exist_ok=True); canh.moi(w, h, 14); c = bpy.context.scene.cycles; c.volume_step_rate = 2.5; c.volume_bounces = 2; T, W, D = khi(loai); canh.may(2 if loai == 'lua' else 20, (0, 0, 0), 3 if loai == 'lua' else 2)
    if loai != 'lua': canh.den((-.7, -.5, 1.3), 4.5, (1, 1, 1), 10)
    for i in range(a, b or n):
        t = i / n; f = f'{ra}/{loai}_{i:02d}.png'
        if loai == 'lua':  # hai lượt lệch pha rồi hoà vào nhau để khung cuối nối về khung đầu
            q = []
            for tt in (t, t - 1): T.default_value, W.default_value = tt, tt * 1.5 + 4; canh.xuat(f); q.append(np.asarray(Image.open(f).convert('RGBA')).astype(float) / 255)
            k = t * t * (3 - 2 * t); p = [np.dstack([v[..., :3] * v[..., 3:], v[..., 3]]) for v in q]; m = p[0] * (1 - k) + p[1] * k; m[..., :3] /= np.maximum(m[..., 3:], 1e-3); Image.fromarray((m.clip(0, 1) * 255 + .5).astype('u1')).save(f)
        elif loai == 'khoi': W.default_value = i * 7 + 2; canh.xuat(f)
        else: T.default_value = .15 + .62 * t ** .5; W.default_value = 3 + t * .5; D.default_value = 11 * (1 - t) ** 1.4; canh.xuat(f)
if __name__ == '__main__': v = sys.argv; main(v[1], v[2], *map(int, v[3:5]))
