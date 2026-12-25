"""Chụp công trình ban đêm thành hai lớp: python xuat_dem.py <thư mục ra> <mã:cỡ> …   (biến MAU: số mẫu, NHO=1: bản nháp nhỏ)
<mã>_<cỡ>.png: ánh trăng, bóng đổ và cửa sáng. _mau.png: chỗ nhuộm màu phe. _den.png: riêng ánh lửa trên nhà và mặt đất, game cộng thêm và cho bập bùng."""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cong_trinh_dem as ct, canh, do_vat, bpy
import mau_trai as mt
import numpy as np
from mathutils import Vector
from PIL import Image
from scipy.ndimage import gaussian_filter
from hinh_khoi import hx
CAO_DO, XOAY, BOI = 38, -12, 1.25
KHUNG = {'nha_chinh': (6.4, 1.05, 752), 'tuong': (5.6, .70, 656)}; CHUAN = (5.2, .70, 608)
def trang(): 
    b = bpy.context.scene.world.node_tree.nodes['Background']; b.inputs[0].default_value = (.15, .28, .62, 1); b.inputs[1].default_value = .62
    return [canh.den((1.15, .30, 1.25), 6.2, (.46, .66, 1), 2), canh.den((-1, -.9, 1.2), 1.0, (.62, .68, 1), 25)], b
def nen_dat(o=16):
    bpy.ops.mesh.primitive_plane_add(size=o); p = bpy.context.object; m = bpy.data.materials.new('dat'); m.use_nodes = True; q = m.node_tree.nodes['Principled BSDF']; q.inputs['Base Color'].default_value = (*hx('#7d7a50'), 1); q.inputs['Roughness'].default_value = 1; q.inputs['Specular IOR Level'].default_value = 0; p.data.materials.append(m); return p
def ghi_bong(v): return v / (1 + .30 * np.clip(v - .7, 0, 9))
def chup(ma, c, ra, mau, nho=False):
    khung, tam, o = KHUNG.get(ma, CHUAN); ten = f'{ma}_{c}'; w = int(o * (BOI if not nho else .6)); canh.moi(w, w, mau); [v.clear() for v in do_vat.DIEM.values()]; g = canh.khop('goc'); ct.NHA[ma](g, c); g.rotation_euler = (0, 0, math.radians(XOAY)); mt.DONG.clear(); mt.KHOI.clear()
    lua = [x for x in bpy.data.objects if x.type == 'LIGHT']; trg, b = trang(); s = canh.san(16); canh.may(CAO_DO, (0, 0, tam), khung, 30); canh.bat_mat_na()
    for x in lua: x.hide_render = True
    canh.xuat_hai_lop(f'{ra}/{ten}')
    im = np.asarray(Image.open(f'{ra}/{ten}.png').convert('RGBA')).astype('f4') / 255; v, a = im[..., :3], im[..., 3:]; vat = np.clip(v.max(-1, keepdims=True) * 30, 0, 1); l = v.mean(-1, keepdims=True); v = np.clip(l + (v - l) * 1.12, 0, 1); v = v * vat + np.array([.02, .03, .09]) * (1 - vat); a = np.where(vat < .5, a * .80, a)
    Image.fromarray((np.dstack([v, a]).clip(0, 1) * 255 + .5).astype('u1')).save(f'{ra}/{ten}.png', compress_level=2)
    # Lớp ánh lửa: tắt trăng, thay mặt hứng bóng bằng mặt đất thật để thấy quầng sáng và bóng do lửa hắt
    for x in lua: x.hide_render = False
    for x in trg: x.hide_render = True
    b.inputs[1].default_value = 0; s.hide_render = True; nen_dat(); canh.xuat(f'{ra}/{ten}.exr'); L = mt.doc(f'{ra}/{ten}.exr'); m = np.stack([L['Combined.' + k] for k in 'RGB'], -1); v = ghi_bong(mt.srgb((m * 1.05).clip(0, 6))); sg = np.clip(v - .55, 0, 1.2); v = v + sum(np.stack([gaussian_filter(sg[..., i], r * w / 750) for i in range(3)], -1) * k for r, k in ((6, .35), (22, .45))); n = np.arange(w); e = np.clip(np.minimum(n, w - 1 - n) / (w * .16), 0, 1); e = e * e * (3 - 2 * e); v = np.clip(v - .012, 0, 1) * (e[:, None] * e[None])[..., None]
    Image.fromarray((v.clip(0, 1) * 255 + .5).astype('u1')).save(f'{ra}/{ten}_den.png', compress_level=2)
    bpy.context.view_layer.update(); e = math.radians(CAO_DO); ds = {}
    for k, q in do_vat.DIEM.items():
        if q: ds[k] = [[round(p.x / khung, 4), round(-(p.z * math.cos(e) + p.y * math.sin(e)) / khung, 4), round(s_ / khung, 4)] for p, s_ in ((cha.matrix_world @ Vector(p), s_ * cha.matrix_world.to_scale().x) for cha, p, s_ in q)]
    json.dump({'o': o, 'khung': khung, 'neo': round(.5 + tam * math.cos(e) / khung, 4), **ds}, open(f'{ra}/{ten}.json', 'w'))
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for m in sys.argv[2:]:
        p = m.split(':')
        try: chup(p[0], int(p[1]) if len(p) > 1 else 1, sys.argv[1], int(os.environ.get('MAU', 24)), bool(os.environ.get('NHO')))
        except Exception: import traceback; print('LOI', m); traceback.print_exc()
