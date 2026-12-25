"""Tranh bìa màn đăng nhập: toán chiến binh năm phe trước đống lửa trại giữa đêm trăng.
python anh_bia_dem.py <tệp ra .webp> [rộng cao mẫu]"""
import sys, os, math
os.environ['KIEU'] = 'dem'; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy, canh, mau_trai as mt
from mathutils import Vector
from PIL import Image
from hinh_khoi import *
import binh_chung as bc
PHE = {'hai_dang': '#2b8fd0', 'ky_nguyen': '#dd4668', 'lam_uoc': '#3fa065', 'thach_tran': '#7d5fc7', 'sa_lu': '#e0a01f'}
def dat_quan(L, phe, p, z, k, dt, t):
    canh.VL.clear(); canh.MAU_THU[0] = PHE[phe]; q = L(phe) if L is bc.VachDa else L(); q.goc.location = p; q.goc.rotation_euler = (0, 0, math.radians(z)); q.goc.scale = [k] * 3; q.dat(dt, t); return q
def dat_dem():
    def f(P): x, y, z = P.T; return z - .05 * nhieu(P * [1, 1, 0], .9, 3) - .018 * nhieu(P * [1, 1, 0], 5, 4) - .03 * np.clip(-y - 6, 0, 9) ** 1.6 * 0, hx('#57503f') * (1 + .4 * nhieu(P * [1, 1, 0], 2.4, 5))[:, None]
    v = np.stack(np.meshgrid(np.linspace(-26, 26, 420), np.linspace(-9, 30, 320), indexing='ij'), -1); x, y = v[..., 0].ravel(), v[..., 1].ravel(); q = np.c_[x, y, 0 * x]; z = .06 * nhieu(q, .8, 3) + .02 * nhieu(q, 4, 4); c = hx('#5d5340')[None] * (1 + .35 * nhieu(q, 2.2, 5))[:, None]; co = np.clip(nhieu(q, .5, 9) * 2 + (np.hypot(x, y - 2) - 5) * .5, 0, 1)[:, None]; c = c * (1 - co) + hx('#3c5236') * co; i = np.arange(420 * 320).reshape(420, 320); a, b, d, e = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel(); canh.luoi(np.c_[x, y, z], np.r_[np.c_[a, b, d], np.c_[a, d, e]], c.clip(0, 1), 'da_tang')
def main(ra, w=1600, h=1000, mau=40):
    canh.moi(w, h, mau); s = bpy.context.scene; b = s.world.node_tree.nodes['Background']; canh.MAU_THU[0] = PHE['hai_dang']; dat_dem(); K = lambda x, y, z=0, k=1.: mt.khop_x('k', None, (x, y, 0), z=z, k=k)
    mt.dai_san(K(0, 6.4, 0, 1.75)); mt.tru_vat(K(-4.6, 3.6, 16, 1.25)); mt.tru_vat(K(4.7, 3.9, -14, 1.25)); mt.kho_san(K(-8.6, 7.4, 14, 1.4))
    for i, (x, y, k) in enumerate(((-7.5, 11, 2.5), (-11, 9, 2.6), (-4, 14, 2.4), (4.5, 13, 2.5), (8.2, 10, 2.5), (11.5, 8, 2.7), (0, 16, 2.5), (-14, 12, 2.8), (14.5, 12, 2.8), (9.0, 5.5, 1.7), (-10.5, 4.5, 1.9), (12.5, 4, 2.0))): mt.cay(K(x, y, i * 50), i + 2, k)
    for i, (x, y, k) in enumerate(((-6.4, .6, 1.2), (6.7, .2, 1.25), (-8.0, -1.5, 1.3), (8.2, -1.6, 1.4), (6.2, 5.0, 1.2))): mt.bui_cay(K(x, y, i * 70), i, k, None)
    [mt.da(None, (x, y, r * .3), r, i + 80) for i, (x, y, r) in enumerate(((-5.6, -1.7, .45), (-5.0, -2.3, .25), (5.6, -1.9, .5), (6.4, -2.5, .3), (-2.7, -3.0, .2), (2.9, -3.1, .24)))]
    g = K(0, 2.55, 0, 1.6); [mt.da(g, (math.cos(a) * .62, math.sin(a) * .55, .06), .17, i + 20) for i, a in enumerate(np.linspace(0, 6.283, 12)[:-1])]; [mt.coc(g, (math.cos(a) * .5, math.sin(a) * .5, .04), (-math.cos(a) * .08, -math.sin(a) * .08, .8), .085, mt.M['go'][2], seed=i) for i, a in enumerate(np.linspace(0, 6.28, 8)[:-1])]; [mt.ngon_lua(g, (x, y, .2), k, i * .2) for i, (x, y, k) in enumerate(((0, 0, 1.5), (.22, .05, 1.1), (-.22, -.05, 1.15)))]
    Q = [(bc.VachDa, 'hai_dang', (0, -1.35, 0), 0, 1.22, 'dung', 0), (bc.SaoVot, 'ky_nguyen', (-1.62, -.55, 0), 14, 1.15, 'dung', .3), (bc.LaoDay, 'sa_lu', (1.62, -.62, 0), -12, 1.15, 'dung', .5), (bc.CungBup, 'lam_uoc', (3.05, .35, 0), -22, 1.12, 'dung', .2), (bc.QuangLua, 'thach_tran', (-3.05, .30, 0), 20, 1.12, 'dung', .1), (bc.CuoiMai, 'thach_tran', (-5.2, 1.7, 0), 30, 1.15, 'danh', .4), (bc.CuoiGio, 'sa_lu', (5.1, 1.7, 0), -34, 1.2, 'dung', .3)]
    for q in Q: dat_quan(*q)
    b.inputs[0].default_value = (.10, .20, .52, 1); b.inputs[1].default_value = .42; canh.den((1.0, 1.0, .85), 4.6, (.42, .62, 1), 2)
    for p, n, m, r in (((0, 2.3, 1.7), 620, (1, .46, .14), .5), ((-3.4, -5.2, 2.6), 520, (1, .56, .24), .8), ((3.8, -5.2, 2.2), 300, (1, .50, .20), .8), ((0, 4.6, 2.2), 260, (1, .5, .18), .5)): l = bpy.data.lights.new('l', 'POINT'); l.energy = n; l.color = m; l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); o.location = p; bpy.context.collection.objects.link(o)
    c = bpy.data.cameras.new('m'); c.lens = 40; c.dof.use_dof = True; c.dof.focus_distance = 9.2; c.dof.aperture_fstop = 1.1; o = bpy.data.objects.new('m', c); o.location = (0, -9.7, 1.10); o.rotation_euler = (Vector((0, 0, 1.62)) - o.location).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); s.camera = o
    L_ = bpy.context.view_layer; L_.use_pass_z = True; canh.bat_mat_na(); f = ra.rsplit('.', 1)[0] + '.exr'; canh.xuat(f); L = mt.doc(f); m = np.stack([L['Combined.' + k] for k in 'RGB'], -1); A = L['Combined.A'].clip(0, 1)[..., None]; z = (L['Depth.Z'] if 'Depth.Z' in L else L['Depth.V']).clip(0, 80)[..., None]; H, W = A.shape[:2]; y, x = np.mgrid[:H, :W]; from scipy.ndimage import gaussian_filter as gf
    # Trời đêm: sao, trăng lớn sau mái nhà, sương phủ dần theo độ xa, quầng lửa và tàn lửa bay
    k = (y / H)[..., None]; troi = np.array([.004, .010, .040]) * (1 - k) + np.array([.030, .075, .19]) * k; r = np.random.RandomState(4); sao = np.zeros((H, W)); n = 420; sao[(r.uniform(0, .5, n) * H).astype(int), r.randint(0, W, n)] = r.uniform(.2, 1, n) ** 3 * 5; troi = troi + gf(sao, .8 * W / 1600)[..., None]; R = np.hypot(x - W * .69, y - H * .20) / W; rr = np.random.RandomState(2); van = gf(rr.normal(size=(H, W)), W * .008); van = van / van.std(); trang = np.clip((.052 - R) * W / 2, 0, 1); troi = troi + (trang * (.75 + .10 * van))[..., None] * np.array([.75, .85, 1]) + (np.exp(-R / .10) * .20)[..., None] * np.array([.35, .55, 1])
    v = m + troi * (1 - A); v = v * 1.15; su = (np.clip((z - 9.5) / 34, 0, 1) ** .8 * .62 * A) * np.clip(1.25 - k * .3, 0, 1); v = v * (1 - su) + np.array([.035, .085, .20]) * su; v = mt.srgb(v.clip(0, 8)); v = v / (1 + .30 * np.clip(v - .7, 0, 9)); sg = np.clip(v - .62, 0, 1.5); v = v + sum(np.stack([gf(sg[..., i], q * W / 1600) for i in range(3)], -1) * e for q, e in ((6, .4), (30, .6), (95, .8)))
    for i in range(150):
        u = r.uniform(); px = W * (.5 + r.normal() * .05 + (r.uniform() - .5) * .75 * u); py = H * (.66 - .72 * u); q = r.uniform(.8, 2.6) * W / 1600; e = 16; X0, Y0 = int(px), int(py)
        if e < X0 < W - e and e < Y0 < H - e: yy, xx = np.mgrid[-e:e + 1, -e:e + 1]; dd = np.hypot(xx * 1.3, yy); v[Y0 - e:Y0 + e + 1, X0 - e:X0 + e + 1] += ((np.exp(-(dd / q) ** 2) * 1.2 + np.exp(-(dd / (q * 3.2)) ** 2) * .25) * (1 - u * .6))[..., None] * np.array([1, .55, .18])
    d = np.hypot(x / W - .5, (y / H - .5) * .9)[..., None]; v = v * (1 - 1.05 * np.clip(d - .36, 0, 1)); Image.fromarray((v.clip(0, 1) * 255 + .5).astype('u1')).save(ra, quality=88, method=6)
if __name__ == '__main__': q = sys.argv; main(q[1], *map(int, q[2:5]))
