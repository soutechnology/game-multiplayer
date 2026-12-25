"""Tranh bìa cho màn đăng nhập và lúc tải game: trại bên bờ biển đang rút, tháp cũ trồi lên giữa nước.
python anh_bia.py <tệp ra .webp> [rộng cao mẫu]"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from do_vat import *
import do_vat, canh, bpy, canh_ban_do as bd, canh_vat as cv
from cong_trinh import NHA
from mathutils import Vector
from PIL import Image
from scipy.ndimage import gaussian_filter
from xuat_vat import len_mau
HAT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/hieu_ung/hat@2x')
def dat_lien(x, y):  # cao độ: đất cao bên trái, thoải dần xuống biển bên phải và phía sau
    q = np.c_[x, y, 0 * x]; b = -.62 * (x - 2.2) - .16 * (y - 2) + .55 * nhieu(q, .35, 4) + .18 * nhieu(q, 1.1, 5); return np.where(b > 0, .16 * np.maximum(b, 0) ** .8, .10 * b).clip(-.6, 1.4) - .04
def nen_canh():
    n = 420; X, Y = np.meshgrid(np.linspace(-16, 14, n), np.linspace(-9, 26, n), indexing='ij'); x, y = X.ravel(), Y.ravel(); h = dat_lien(x, y); q = np.c_[x, y, 0 * x]; v = nhieu(q, 2.2, 7)[:, None]; v2 = nhieu(q, 9, 8)[:, None]
    co_, cat, uot = hx('#8fb052') * (1 + .16 * v + .10 * v2), hx('#e6c88f') * (1 + .07 * v + .06 * v2), hx('#b08d62') * (1 + .08 * v); t = (h[:, None] + .05 * v); k1 = np.clip((t - .30) * 7, 0, 1); k2 = np.clip((t - .05) * 14, 0, 1); C = (uot * (1 - k2) + cat * k2) * (1 - k1) + co_ * k1; r = np.hypot(x + 1.2, (y - 1.2))[:, None]; m = np.clip(1.25 - r / 3.4 + .10 * v, 0, 1); C = C * (1 - m) + hx('#c39f6c') * (1 + .12 * v2) * m
    i = np.arange(n * n).reshape(n, n); a, b, c, d = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel(); luoi(np.c_[x, y, h + .012 * v2[:, 0]], np.r_[np.c_[a, b, c], np.c_[a, c, d]], C.clip(0, 1), 'da_tang')
    n = 520; X, Y = np.meshgrid(np.linspace(-9, 60, n), np.linspace(-9, 90, n), indexing='ij'); x, y = X.ravel(), Y.ravel(); q = np.c_[x, y, 0 * x]; s = dat_lien(x, y); z = .03 * nhieu(q * [1, 2.2, 1], .9, 1) + .014 * nhieu(q * [1, 2, 1], 2.6, 2); sau = np.clip(-s * 2.6, 0, 1)[:, None]; bot = np.clip(1 - np.abs(s + .055 + .02 * nhieu(q, 1.6, 9)) / .030, 0, 1)[:, None]; bot2 = np.clip(1 - np.abs(s + .125 + .03 * nhieu(q, 1.2, 10)) / .014, 0, 1)[:, None] * .7
    C = hx('#7fd8c8') * (1 - sau) + hx('#1d86a0') * sau; C = np.maximum(C * (1 - bot) + bot * .95, C * (1 - bot2) + bot2 * .95); i = np.arange(n * n).reshape(n, n); a, b, c, d = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel(); T = np.r_[np.c_[a, b, c], np.c_[a, c, d]]; luoi(np.c_[x, y, z - .02], T[(s[T] < .03).any(1)], C.clip(0, 1), 'mat')
def ban(goc, p, k, z=0):  # đặt thêm một bản của vật đã dựng, dùng chung lưới
    def sao(o, cha):
        m = o.copy(); bpy.context.collection.objects.link(m); m.parent = cha
        for c in o.children: sao(c, m)
        return m
    m = sao(goc, None); m.location = p; m.scale = [k] * 3; m.rotation_euler[2] = rad(z); return m
def cao(x, y): return float(dat_lien(np.array([x * 1.]), np.array([y * 1.]))[0])
def thap(p, k, tang_, seed, nghieng):  # tháp đá của người xưa, vệt muối và san hô bám
    o = khop_x('thap', None, p, y=nghieng, z=seed * 23, k=k); z = -1.2
    for i in range(tang_):
        w = 1.0 - i * .085; h = .92; r = RS(seed * 10 + i); c = '#9a9aa8' if i % 2 else '#8a8c9c'; f = khoet(.03, hop([0, 0, h / 2], [w * .5, w * .5, h / 2], .05, c), hop([0, -w * .5, h * .5], [w * .16, .16, h * .26], .04, '#3a4454'), '#3a4454')
        if i == tang_ - 1: f = khoet(.03, f, cau([.35, .1, h * 1.05], [.55, .8, .5], c), '#b9b6bd')
        dung(khop('t', o, (0, 0, z)), gon(to(f, lambda P, i=i: (np.exp(-((P[:, 2] - .55 - .05 * np.sin(P[:, 0] * 9)) / .06) ** 2) * (i == 2), '#f6f1e6')), .03, 3, i), [-w * .6, -w * .6, -.02], [w * .6, w * .6, h + .02], .034, 'da_tang'); dung(khop('g', o, (0, 0, z + h - .06)), hop([0, 0, .05], [w * .58, w * .58, .06], .03, '#b9b3b8'), [-w * .65, -w * .65, -.05], [w * .65, w * .65, .15], .034, 'da_tang'); z += h
    cv.bui(khop('b', o, (.1, -.1, z - .55)), seed, .8)
def dung_canh():
    do_vat.CO_LUA[0] = False; canh.MAU_THU[0] = '#d9533b'; nen_canh(); g = khop('lt', None, (-1.35, 1.4, cao(-1.35, 1.4) + .02)); g.scale = [1.12] * 3; g.rotation_euler[2] = rad(8); NHA['nha_chinh'](g, 3)
    for x, y, R, z, s in ((-5.0, 3.6, .95, 25, 3), (2.0, 4.9, .85, -10, 4), (-7.6, 1.2, .9, 50, 6)): leu(None, (x, y, cao(x, y)), R, R * 1.45, s, cua=z, vien='#d9533b')
    bep(None, (1.35, -1.4, cao(1.35, -1.4)), 1.35, manh=90); [coc(None, (1.35 + a, -1.4 + b, cao(1.35 + a, -1.4 + b) + .10), (1.35 + c, -1.4 + d, cao(1.35 + c, -1.4 + d) + .10), .11, '#97684a', phang=True) for a, b, c, d in ((-1.0, -.2, -.75, .6), (.6, .75, 1.1, .1))]; gio(None, (-.1, -2.1, cao(-.1, -2.1)), 1.5, trong='#d8344a'); gio(None, (-.65, -2.3, cao(-.65, -2.3)), 1.2, trong='#e0a01f', seed=4)
    bd.thuyen_up(None, (4.2, -.4, cao(4.2, -.4) + .02), 1.05, 24) if False else None
    from bieu_tuong import ben; b = khop_x('ben', None, (4.5, .2, .02), z=28, y=4, k=1.35); ben(b)
    goc = [khop('c%d' % i, None, (0, -60, 0)) for i in range(5)]; cv.cay_tron(goc[0], 11, 2.4); cv.cay_tron(goc[1], 13, 2.0, ('#a9c767', LA2, '#74a94f')); cv.cay_thap(goc[2], 31, 2.9); cv.cay_la(goc[3], (0, 0), 2.7, .64, 22, ('#4c8f56', LA3, '#357050')); cv.bui(goc[4], 2, 1.0, hoa_='#f29ab0'); r = RS(6)
    for x, y, i, k in ((-6.2, -1.8, 0, 1.25), (-8.0, -.4, 2, 1.3), (-9.0, 2.6, 3, 1.5), (-3.6, 5.8, 0, 1.3), (-2.0, 6.8, 2, 1.35), (-5.6, 6.6, 3, 1.5), (-7.4, 5.2, 0, 1.4), (-9.6, 7.0, 2, 1.7), (-.2, 7.4, 1, 1.2), (-3.0, 9.4, 3, 1.6), (-6.6, 10.2, 2, 1.8), (-10.6, 11, 0, 1.9), (-1.0, 11.2, 0, 1.5), (-4.6, 13, 2, 1.8), (-8.5, 14.5, 3, 2.0), (-5.0, -3.7, 4, 1.1), (-3.9, -4.6, 4, .8), (-6.4, -4.4, 4, 1.2), (-3.4, 4.0, 4, 1.), (.4, 5.3, 4, .9), (-12, 4.5, 0, 1.8), (-13, 9, 2, 2.0)): ban(goc[i], (x, y, cao(x, y) - .03), k * r.uniform(.94, 1.06), r.uniform(0, 360))
    [co(None, 5, .4, tam=(0, 0), seed=i) if False else co(khop('co', None, (x, y, cao(x, y))), 6, .55, seed=i, cao=.30) for i, (x, y) in enumerate(((-3.2, -2.2), (-4.4, -.6), (-2.2, -3.6), (-5.2, 1.5), (.2, 3.6), (-3.6, 2.9)))]; [hoa(khop('h', None, (x, y, cao(x, y))), [(a, b) for a, b in RS(i).uniform(-.5, .5, (7, 2))], ('#f29ab0', '#fff3dc', '#ffd45a'), .3, .10, i) for i, (x, y) in enumerate(((-3.0, -3.4), (-4.6, -2.6), (-2.6, 3.4)))]
    for x, y, f in ((3.1, -3.4, lambda o: bd.so_diep(o, (0, 0, .12), 1.2, '#f29a86', 20)), (4.6, -3.0, lambda o: bd.oc(o, (0, 0, .22), .95, z=150)), (5.8, -1.9, lambda o: bd.san_ho(o, 3, '#ef7f6e', .9)), (2.0, -4.2, lambda o: tang(o, (0, 0, .12), .28, 5, '#a7a3ad')), (6.7, -2.6, lambda o: bd.san_ho(o, 8, '#f2b45c', .7)), (3.9, -4.2, lambda o: tang(o, (0, 0, .15), .36, 9, '#9a97a6'))): f(khop('v', None, (x, y, cao(x, y))))
    thap((6.4, 9.5, 0), 1.5, 6, 1, 4); thap((9.6, 15, 0), 1.7, 5, 2, -7); thap((4.6, 17, 0), 1.6, 4, 3, 3); thap((13.5, 11, 0), 1.6, 4, 4, 8); [tang(None, (x, y, .05), r_, i, '#8a8c9c') for i, (x, y, r_) in enumerate(((5.2, 7.4, .5), (8.1, 8.2, .6), (11, 9, .5), (7, 6.4, .3)))]
    for x, y, k, s in ((-11, 36, 3.0, 0), (-2.5, 46, 3.2, 1), (-24, 42, 4.0, 0)): m = khop('nui', None, (x, y, -.3)); m.scale = [k] * 3; bd.nui(m, 3 + s, ((0, .25, 1.75, 3.1), (-1.15, -.1, 1.15, 1.75), (1.1, -.15, 1.25, 2.0)), '#8d86a3', '#f6f7fb', '#7fa355', tuyet_tu=.8)
def troi(w, h, chan):  # trời chiều: mặt trời thấp bên phải, mây dải
    y, x = np.mgrid[:h, :w]; t = np.clip(y / chan, 0, 1); C = np.stack([np.interp(t, (0, .45, .8, 1), v) for v in ((.20, .47, .97, 1.), (.47, .68, .80, .87), (.70, .78, .60, .66))], -1); sx, sy = w * .74, chan * .70; d = np.hypot((x - sx) / h, (y - sy) / h); C = C + np.exp(-(d / .22) ** 2)[..., None] * [.45, .30, .10] + np.exp(-(d / .55) ** 2)[..., None] * [.12, .05, 0]; C = np.where((d < .048)[..., None], [1, .97, .82], C)
    r = RS(4); m = gaussian_filter(r.normal(size=(h // 4, w // 4)), (5, 26), mode='wrap'); m2 = gaussian_filter(r.normal(size=(h // 4, w // 4)), (2.2, 8), mode='wrap'); m = m / m.std() + .5 * m2 / m2.std(); k = np.asarray(Image.fromarray(m.astype('f4')).resize((w, h), 3)); a = np.clip((k - .55) * 1.1, 0, 1) * np.clip(t * 2.2, .15, 1) * np.clip((1 - t) * 9, 0, 1); sang_ = np.clip(1.15 - d * .7, .2, 1)[..., None]; return (C * (1 - a[..., None] * .8) + (np.array([1, .86, .74]) * sang_ + np.array([.75, .62, .78]) * (1 - sang_)) * a[..., None] * .8).clip(0, 1)
def main(ra, w=1920, h=1080, mau=48):
    canh.moi(w, h, mau); [v.clear() for v in do_vat.DIEM.values()]; dung_canh(); canh.den((1.0, .75, .62), 4.6, (1, .74, .46), 4); canh.den((-.6, -1, 1.0), 1.5, (1, .86, .74), 30).data.use_shadow = False; b = bpy.context.scene.world.node_tree.nodes['Background']; b.inputs[0].default_value = (.50, .58, .86, 1); b.inputs[1].default_value = .62
    c = bpy.data.cameras.new('m'); c.lens = 33; c.clip_end = 300; o = bpy.data.objects.new('m', c); bpy.context.collection.objects.link(o); o.location = (.9, -11.5, 3.9); o.rotation_euler = (Vector((.7, 4, 1.75)) - o.location).to_track_quat('-Z', 'Y').to_euler(); s = bpy.context.scene; s.camera = o; s.render.film_transparent = True; s.world.mist_settings.start = 16; s.world.mist_settings.depth = 75; bpy.context.view_layer.use_pass_mist = True; canh.bat_mat_na()
    import OpenEXR; f = ra + '.exr'; canh.xuat(f); q = {'.'.join(k.split('.')[-2:]): v.pixels.astype('f4') for p in OpenEXR.File(f, separate_channels=True).parts for k, v in p.channels.items()}; os.remove(f); a = q['Combined.A'].clip(0, 1)[..., None]; m = np.stack([q['Combined.' + k] for k in 'RGB'], -1) / np.maximum(a, 1e-4); m = np.where(m <= .0031308, m * 12.92, 1.055 * np.maximum(m, 1e-6) ** (1 / 2.4) - .055).clip(0, 1); mi = next(v for k, v in q.items() if 'Mist' in k)[..., None].clip(0, 1)
    m = np.asarray(len_mau(Image.fromarray((np.dstack([m, a]) * 255).astype('u1'))))[..., :3] / 255.; e = o.rotation_euler; chan = h * (.5 - math.tan(e[0] - math.pi / 2) * c.lens / 36 * w / h); T = troi(w, h, chan); mo = 1 - np.exp(-mi * 2.3); m = m * (1 - mo * .82) + np.array([.98, .82, .70]) * mo * .82; A = m * a + T * (1 - a)
    from bpy_extras.object_utils import world_to_camera_view as chieu; import json; H = json.load(open(HAT + '.json'))['frames']; S = Image.open(HAT + '.webp').convert('RGBA'); bpy.context.view_layer.update()
    for i, (cha, p, k) in enumerate(do_vat.DIEM['lua']):  # ngọn lửa vẽ tay dán lên đúng chỗ đuốc và bếp
        W = (cha.matrix_world if cha else __import__('mathutils').Matrix()) @ Vector(p); u = chieu(s, o, W); cao_ = .62 * k * (cha.matrix_world.to_scale().x if cha else 1) * c.lens / 36 * w / u.z; F = H[f'lua_{(i * 5 + 1) % 16:02d}']['frame']; im = S.crop((F['x'], F['y'], F['x'] + F['w'], F['y'] + F['h'])); im = im.resize((max(2, int(cao_ * 1.35 * F['w'] / F['h'])), max(2, int(cao_ * 1.35))), 3); L = np.zeros((h, w, 4), 'f4'); t = Image.new('RGBA', (w, h)); t.paste(im, (int(u.x * w - im.width / 2), int((1 - u.y) * h - im.height * .93))); L = np.asarray(t) / 255.; A = A * (1 - L[..., 3:]) + L[..., :3] * L[..., 3:]; yy, xx = np.mgrid[:h, :w]; A = A + (np.exp(-((xx - u.x * w) ** 2 + (yy - (1 - u.y) * h + cao_ * .4) ** 2) / (cao_ * 1.1) ** 2)[..., None] * [.42, .20, .05])
    y, x = np.mgrid[:h, :w]; l = np.clip(A.mean(-1, keepdims=True) - .72, 0, 1) * A; bl = np.stack([gaussian_filter(l[::4, ::4, i], 12) for i in range(3)], -1); bl = np.stack([np.asarray(Image.fromarray(bl[..., i].astype('f4')).resize((w, h), 2)) for i in range(3)], -1); A = A + bl * .8; v = np.hypot((x / w - .5) * 1.0, (y / h - .5) * .9); A = A * (1 - .55 * np.clip(v - .32, 0, 1) ** 1.2)[..., None]; Image.fromarray((A.clip(0, 1) * 255 + .5).astype('u1')).save(ra, quality=86, method=6)
if __name__ == '__main__': main(sys.argv[1], *map(int, sys.argv[2:]))
