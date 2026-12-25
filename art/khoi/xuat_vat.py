"""Chụp công trình hay cảnh vật ra hình: python xuat_vat.py <thư mục ra> <mã[:cỡ[:lua]]> …
Ra <mã>_<cỡ>.png, lớp màu phe _mau.png và .json ghi điểm neo cùng chỗ có lửa, khói, đốm sáng (theo ô hình)."""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, canh, do_vat
import numpy as np
from PIL import Image
from mathutils import Matrix
from cong_trinh import NHA
from dong_goi import lam_bong
try: from canh_vat import VAT
except ImportError: VAT = {}
else: import canh_ban_do
CAO_DO, XOAY, BOI = 38, -12, 1.5
KHUNG = {'nha_chinh': (5.4, 1.05, 640), 'tuong': (5.0, .75, 576)}
def nang_vat():
    """Nắng chiều ấm từ trên bên trái, bóng ngả lạnh. Dịu hơn đèn của nhân vật để giữ màu đậm."""
    canh.den((-1, -.75, 1.9), 3.7, (1, .86, .66), 5); canh.den((1.25, 1, .7), 1.5, (.5, .72, 1), 12).data.use_shadow = False
    b = bpy.context.scene.world.node_tree.nodes['Background']; b.inputs[0].default_value = (.42, .56, .9, 1); b.inputs[1].default_value = .46
def len_mau(a):
    """Chỉnh màu sau khi chụp: tương phản chữ S, màu đậm hơn, vùng tối ngả lạnh."""
    v = np.asarray(a.convert('RGBA')).astype('f4') / 255; c = v[..., :3]; c = c + .16 * np.sin((c - .5) * 2 * np.pi * .5) * (4 * c * (1 - c)); l = (c @ [.3, .59, .11])[..., None]; c = l + (c - l) * 1.16; c = c * (1 - .10 * (1 - l) ** 3) + np.array([.02, .03, .10]) * .5 * (1 - l) ** 3 * (l > .02)
    return Image.fromarray((np.dstack([c.clip(0, 1), v[..., 3]]) * 255 + .5).astype('u1'))
def chup(ma, c, lua, ra, mau=40):
    if ma in NHA: khung, tam, o = KHUNG.get(ma, (4.1, .72, 480)); f = lambda g: NHA[ma](g, c); xoay = XOAY; ten = f'{ma}_{c}' + ('_lua' if lua else '')
    else: v = VAT[ma]; khung, tam, o, f, xoay = v['khung'], v['tam'], v['o'], v['f'], v.get('xoay', XOAY); ten = ma
    canh.moi(int(o * BOI), int(o * BOI), mau); [v.clear() for v in do_vat.DIEM.values()]; do_vat.CO_LUA[0] = lua; g = canh.khop('goc'); f(g); g.rotation_euler = (0, 0, math.radians(xoay)); nang_vat(); canh.san(14); canh.may(CAO_DO, (0, 0, tam), khung); canh.bat_mat_na(); canh.xuat_hai_lop(f'{ra}/{ten}')
    len_mau(lam_bong(Image.open(f'{ra}/{ten}.png').convert('RGBA'))).save(f'{ra}/{ten}.png', compress_level=2)
    bpy.context.view_layer.update(); e = math.radians(CAO_DO); neo = .5 + tam * math.cos(e) / khung; ds = {}
    for k, v in do_vat.DIEM.items():
        if v: ds[k] = [[round(q.x / khung, 4), round(-(q.z * math.cos(e) + q.y * math.sin(e)) / khung, 4), round(s / khung, 4)] for q, s in ((cha.matrix_world @ __import__('mathutils').Vector(p), s * cha.matrix_world.to_scale().x) for cha, p, s in v)]
    json.dump({'o': o, 'khung': khung, 'neo': round(neo, 4), **ds}, open(f'{ra}/{ten}.json', 'w'))
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for m in sys.argv[2:]:
        p = m.split(':')
        try: chup(p[0], int(p[1]) if len(p) > 1 and p[1] else 1, len(p) > 2, sys.argv[1], int(os.environ.get('MAU', 40)))
        except Exception as e: import traceback; print('LOI', m); traceback.print_exc()
