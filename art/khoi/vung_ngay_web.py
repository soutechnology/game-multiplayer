"""Vùng nhà của năm phe giữa ban ngày, khung đứng, cho màn chọn phe. Đồ vật lấy từ vung_phe_web.py, chỉ đổi nắng và trời.
python vung_ngay_web.py <phe> <tên ra> <cao> <mẫu>    # ra <tên>.webp"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import vung_phe_web as v
from vung_phe_web import *
import OpenEXR
TROI = {'lam_uoc': ('#2f86c8', '#cdeebf'), 'thach_tran': ('#4a55c0', '#f3cfe6'), 'hai_dang': ('#1773cf', '#c9f1fb'), 'ky_nguyen': ('#3b78c4', '#ffd9b0'), 'sa_lu': ('#2a86cf', '#ffe7ad')}
NEN = {'lam_uoc': 1.9, 'thach_tran': 1.5, 'hai_dang': 1.6, 'ky_nguyen': 1.7, 'sa_lu': 1.15}  # đất trong bản đêm pha tối, ban ngày phải nâng lên
MAY_ = {'lam_uoc': -4.2, 'thach_tran': -4.0, 'hai_dang': -4.6, 'ky_nguyen': -3.5, 'sa_lu': -4.3}
def chup(phe, ra, h, mau):
    w = round(h * .62); canh.moi(w, h, mau); s = bpy.context.scene; canh.MAU_THU[0] = MAU[phe]; s.cycles.adaptive_threshold = .05; b = s.world.node_tree.nodes['Background']; b.inputs[0].default_value = (.45, .66, 1, 1); b.inputs[1].default_value = .95
    getattr(v, phe)(); mt.KHOI.clear(); [f(.15) for f in mt.DONG]; canh.den((.8, -1.0, 1.0), 5.0, (1, .86, .62), 1.5); canh.den((-.8, 1, .7), 2.0, (1, .86, .7), 6).data.use_shadow = False
    for o in list(s.objects):
        if o.type == 'LIGHT' and o.data.type != 'SUN': o.data.energy *= .15
    m = bpy.data.cameras.new('m'); o = bpy.data.objects.new('m', m); bpy.context.collection.objects.link(o); s.camera = o; o.location = (MAY_[phe], -3.4, 2.9); o.rotation_euler = (math.pi / 2, 0, 0); m.sensor_fit = 'VERTICAL'; m.sensor_height = 36; m.lens = 36 / .98; m.shift_y = -.06; m.clip_end = 400
    bpy.context.view_layer.use_pass_z = True; canh.bat_mat_na(); s.render.image_settings.color_depth = '32'; canh.xuat(ra + '.exr'); L = {}
    for p in OpenEXR.File(ra + '.exr', separate_channels=True).parts:
        for k, q in p.channels.items(): L['.'.join(k.split('.')[-2:])] = q.pixels.astype('f4')
    os.remove(ra + '.exr'); A = L['Combined.A'][..., None].clip(0, 1); c = np.stack([L['Combined.' + k] for k in 'RGB'], -1) / np.maximum(A, 1e-4); z = L.get('Depth.Z', L.get('Depth.V'))[..., None]; H, W = A.shape[:2]; y = np.linspace(0, 1, H)[:, None, None]; k = H / 1080; r = RS(5)
    c = mt.srgb((c * NEN[phe]).clip(0, 8)); c = c / (1 + .3 * np.clip(c - .7, 0, 9)); l = c.mean(-1, keepdims=True); c = l + (c - l) * 1.28; e = c.clip(0, 1); c = c * .65 + e * e * (3 - 2 * e) * .35
    a, d = (srgb8(q) for q in TROI[phe]); t = np.clip(y / .46, 0, 1); N = a * (1 - t ** 1.2) + d * t ** 1.2; g = sum(gaussian_filter(r.normal(size=(H, W)), (q * k, q * 2.4 * k)) * q * p for q, p in ((60, 1), (24, .5), (9, .25))); g /= g.std(); m_ = np.clip((g - .2) * 1.1, 0, 1)[..., None]; bong = np.clip((g - np.roll(g, int(16 * k), 0)) * 1.2 + .6, 0, 1)[..., None]; N = N * (1 - m_ * .9) + (np.array([.72, .82, .94]) * (1 - bong) + np.array([1, .99, .95]) * bong) * m_ * .9
    su = (1 - np.exp(-np.clip(z - 14, 0, 200) / 34)) * .85; c = c * (1 - su) + d * su; o_ = N * (1 - A) + c * A; Image.fromarray((o_.clip(0, 1) * 255 + .5).astype('u1')).save(ra + '.webp', quality=84, method=6)
if __name__ == '__main__': chup(sys.argv[1], os.path.abspath(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]))
