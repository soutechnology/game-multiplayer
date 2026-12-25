"""Nền đất ban đêm, dựng khối thật rồi chụp bằng Blender dưới đúng ánh trăng và góc máy của cảnh vật. Lặp liền mạch.
python nen_dem.py <thư mục ra> [mã…]   (biến MAU: số mẫu, CO: cạnh hình, mặc định 1024). Mã: co rung da cat ben bien_vien ron_nuoc day_can nuoc song
Mọi vật nằm trong một chu kỳ rồi chép ra tám ô chung quanh, nên bóng và ngọn cỏ vắt qua mép vẫn khớp."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import xuat_dem as xd
from do_vat import *
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
E = math.radians(xd.CAO_DO)
U = 512 / 36            # 512 điểm trên bản đồ, một đơn vị nặn rộng 36 điểm
V = U / math.sin(E)     # mặt đất nằm nghiêng nên chiều sâu dài hơn
NX, NY = 720, 1170
def on(co, seed):
    """Nhiễu mượt lặp được, co tính theo đơn vị nặn."""
    v = gaussian_filter(RS(seed).normal(size=(NX, NY)).astype('f4'), (co * NX / U, co * NY / V), mode='wrap'); return (v - v.mean()) / v.std()
def o_nut(co, seed, meo=.10):
    """Mảng Voronoi lặp được: (khoảng cách tới khe, số của mảng)."""
    n = int(U * V / co ** 2); p = RS(seed).uniform(0, 1, (n, 2)) * [U, V]; q = np.concatenate([p + [a * U, b * V] for a in (-1, 0, 1) for b in (-1, 0, 1)])
    x, y = np.meshgrid(np.arange(NX) / NX * U, np.arange(NY) / NY * V, indexing='ij'); d, i = cKDTree(q).query(np.c_[(x + on(.5, seed + 1) * meo * co).ravel(), (y + on(.5, seed + 2) * meo * co).ravel()], k=2); return (d[:, 1] - d[:, 0]).reshape(NX, NY), (i[:, 0] % n).reshape(NX, NY)
def loang(mau, seed, co=1.6):
    v = on(co, seed) * .6 + on(co / 4, seed + 1) * .5 + on(co / 14, seed + 2) * .3; v = np.clip((v + 1.5) / 3, 0, .999) * (len(mau) - 1); i = v.astype(int); f = (v - i)[..., None]; m = np.stack([hx(c) for c in mau]); return m[i] * (1 - f) + m[np.minimum(i + 1, len(mau) - 1)] * f
class Nen:
    """Mặt đất cùng các vật rải trên nó, ghi nhớ độ cao để đặt vật cho đúng chỗ."""
    def __init__(s, h, C, loai='da_tang'):
        s.h = h; s.g = khop('nen'); x, y = np.meshgrid(np.arange(NX + 1) / NX * U, np.arange(NY + 1) / NY * V, indexing='ij'); w = lambda a: np.pad(a, [(0, 1), (0, 1)] + [(0, 0)] * (a.ndim - 2), mode='wrap'); i = np.arange((NX + 1) * (NY + 1)).reshape(NX + 1, NY + 1); a, b, c, d = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel()
        canh.luoi(np.c_[x.ravel(), y.ravel(), w(h).ravel()], np.r_[np.c_[a, b, c], np.c_[a, c, d]], w(C).reshape(-1, 3).clip(0, 1), loai, s.g)
    def cao(s, p): return map_coordinates(s.h, [p[:, 0] / U * NX, p[:, 1] / V * NY], order=1, mode='grid-wrap')
    def rai(s, n, seed, mat=None, nguong=0.):
        r = RS(seed); p = r.uniform(0, 1, (n, 2)) * [U, V]
        if mat is not None: p = p[map_coordinates(mat, [p[:, 0] / U * NX, p[:, 1] / V * NY], order=1, mode='grid-wrap') > nguong + r.normal(size=n) * .35]
        return np.c_[p, s.cao(p)]
    def co(s, tum, moi, cao, mau, seed, rong=.05, xoe=.6, mat=None, nguong=0.):
        r = RS(seed); q = np.repeat(s.rai(tum, seed, mat, nguong), moi, 0); n = len(q); b = r.uniform(0, 6.283, n); d = np.c_[np.cos(b), np.sin(b)]; q[:, :2] += d * r.uniform(0, .09, (n, 1)); tam = np.repeat(r.uniform(.75, 1.15, (tum, 1)), moi, 0)[:n]
        phien(q - [0, 0, .02], np.c_[d * xoe, np.ones(n)], np.c_[-d, .3 + 0 * b], cao * r.uniform(.5, 1.15, n), rong, pha(mau, n, r) * tam, 'vai', -.35, 0, s.g, 3, .6)
    def la(s, n, dai, mau, seed, mat=None, nguong=0.):
        r = RS(seed); q = s.rai(n, seed, mat, nguong); n = len(q); b = r.uniform(0, 6.283, n); phien(q + [0, 0, .03], np.c_[np.cos(b), np.sin(b), r.normal(size=n) * .18], np.c_[r.normal(size=(n, 2)) * .3, np.ones(n)], dai * r.uniform(.7, 1.2, n), dai * .5, pha(mau, n, r), 'vai', .2, .1, s.g, 3)
    def soi(s, n, co_, mau, seed, bep=.55, mat=None, nguong=0.):
        """Sỏi nhiều mặt, nửa vùi trong đất."""
        r = RS(seed); q = s.rai(n, seed, mat, nguong); n = len(q); u = RS(1).normal(size=(26, 3)); u /= np.linalg.norm(u, axis=1, keepdims=True); from scipy.spatial import ConvexHull; t = ConvexHull(u).simplices; f = np.cross(u[t[:, 1]] - u[t[:, 0]], u[t[:, 2]] - u[t[:, 0]]); t = np.where(((f * u[t[:, 0]]).sum(1) < 0)[:, None], t[:, ::-1], t)
        k = co_ * r.uniform(.3, 1, n) ** 1.7; b = r.uniform(0, 6.283, n); W = u[None] * r.uniform(.78, 1.12, (n, 26, 1)) * np.stack([k, k * r.uniform(.6, .95, n), k * bep], -1)[:, None]; W = np.stack([W[..., 0] * np.cos(b)[:, None] - W[..., 1] * np.sin(b)[:, None], W[..., 0] * np.sin(b)[:, None] + W[..., 1] * np.cos(b)[:, None], W[..., 2]], -1) + q[:, None] + np.c_[0 * k, 0 * k, k * bep * .35][:, None]
        o = canh.luoi(W.reshape(-1, 3), (t[None] + (np.arange(n) * 26)[:, None, None]).reshape(-1, 3), np.repeat(pha(mau, n, r), 26, 0), 'da_tang', s.g); o.data.polygons.foreach_set('use_smooth', np.zeros(len(o.data.polygons), bool))
    def chep(s):
        for o in list(s.g.children):
            for a in (-1, 0, 1):
                for b in (-1, 0, 1):
                    if a or b: q = o.copy(); bpy.context.collection.objects.link(q); q.location = (a * U, b * V, 0)
def co(): m = on(1.1, 3); n = Nen(on(1.3, 1) * .05, loang(['#4d6b3c', '#587a42', '#658a4a'], 1)); n.co(9000, 9, .17, ('#a6cf74', '#bada80', '#93bd68'), 2, .06, 1.5, mat=m, nguong=-1.2); n.co(1000, 10, .27, ('#d2ec92', '#b6dc7c'), 5, .055, 1.1, mat=m, nguong=.5); n.soi(130, .13, ('#8d8fa0', '#77798c'), 6); n.la(120, .13, ('#e6d9b8', '#d99ab4', '#e2c26a'), 7, m, .4); return n
def rung(): n = Nen(on(1.0, 11) * .09, loang(['#3a4a30', '#46563a', '#54603c'], 11)); m = on(.9, 12); n.la(9000, .20, ('#6d5a38', '#5a4a30', '#7d6a3e', '#4d5a36'), 13); n.co(4200, 9, .24, ('#7fb066', '#8fc070', '#6c9c5c'), 14, .08, 1.5, m, .1); n.soi(160, .20, ('#6f7488', '#5f6a62'), 15); return n
def da():
    d, i = o_nut(.85, 21); r = RS(22); b = r.uniform(-.10, .14, 9999)[i]; g = r.normal(size=(9999, 2))[i] * .05; x, y = np.meshgrid(np.arange(NX) / NX * U, np.arange(NY) / NY * V, indexing='ij'); khe = np.clip(d / .10, 0, 1); h = (b * .6 + .07) * khe + on(.25, 23) * .012 + on(.08, 24) * .006 - .06 * (1 - khe); C = loang(['#7c7a80', '#8d8a8e', '#9d999a'], 25) * r.uniform(.82, 1.14, 9999)[i][..., None] * (.62 + .38 * khe)[..., None]
    n = Nen(h, C); n.soi(1500, .15, ('#8a8ca2', '#73758a', '#9a9bb0'), 26, mat=-khe * 2 + 1.2); n.co(520, 8, .24, ('#93b574', '#a5c582'), 27, .05, 1.2, mat=-khe * 2 + 1.); return n
def cat():
    x, y = np.meshgrid(np.arange(NX) / NX, np.arange(NY) / NY, indexing='ij'); w = on(1.6, 31) * .55 + on(.5, 32) * .12; s = np.sin(2 * np.pi * (34 * y + 3 * x) + w * 2.4); h = (np.abs(s + .25) ** .8 * np.sign(s + .25)) * .045 * (1 + .4 * on(1.4, 33)).clip(.3, 1.6) + on(2., 34) * .05
    n = Nen(h, loang(['#a98f62', '#b89c6c', '#c6aa79'], 35)); n.soi(260, .12, ('#9a8468', '#c9b48e', '#7f7468'), 36); n.co(90, 9, .28, ('#dcc684', '#c4b678'), 37, .045, 1.2); return n
def ben(): m = on(.9, 41); n = Nen(on(1., 42) * .05 + on(.2, 43) * .008, loang(['#8b8a62', '#9a9870', '#aba67c'], 44)); n.co(2600, 9, .28, ('#b4cc84', '#9dba74', '#c6d892'), 45, .05, 1.3, mat=m, nguong=.45); n.soi(1100, .12, ('#c9bfa6', '#9a9890', '#b9a08c'), 46, mat=-m, nguong=.1); n.la(160, .13, ('#efe2c8', '#e2b49a'), 47); return n
def nut_(co_, seed, sau, mau, rong=.12, cong=.05):
    d, i = o_nut(co_, seed); r = RS(seed + 3); k = np.clip(d / rong, 0, 1); vanh = np.clip(1 - d / (co_ * .5), 0, 1) ** 2; h = -sau * (1 - k) + vanh * k * cong + r.uniform(-.03, .03, 9999)[i] * k + on(.12, seed + 4) * .006; return h, loang(mau, seed + 5) * r.uniform(.88, 1.1, 9999)[i][..., None] * (.60 + .40 * k)[..., None]
def bien_vien(): h, C = nut_(.62, 61, .06, ['#7d6b72', '#8c7a7c', '#9a8984']); n = Nen(h, C); n.soi(620, .16, ('#8f8494', '#6f6678', '#a89c98'), 62); n.co(420, 8, .30, ('#c2b88c', '#aeac80'), 64, .045, 1.2); return n
def ron_nuoc(): h, C = nut_(.95, 71, .045, ['#4c7a6c', '#578a78', '#669a86'], .12, .04); v = on(1.1, 77); C = C * (1 - .35 * np.clip(v - .4, 0, 1))[..., None]; n = Nen(h, C); n.soi(520, .14, ('#7fa3a6', '#5a7f88', '#a9c4bf'), 72); n.co(520, 7, .30, ('#6cc0a4', '#84d2b0'), 73, .06, 1.3, v, .3); return n
def day_can(): h, C = nut_(.46, 81, .045, ['#978c8c', '#a79b97', '#b8aba2'], .09, .06); n = Nen(h, C); n.soi(760, .13, ('#d9d0c6', '#a9a4a8', '#c99f98'), 82); n.la(260, .16, ('#efe6da', '#e0a9a0'), 83); return n
def nuoc(): x = on(1.2, 51); h = on(.9, 52) * .10; return Nen(h, loang(['#164a66', '#1a5470', '#20607a'], 53) * (1 + .10 * np.exp(-(x * 4) ** 2))[..., None], 'da_tang')
NEN = dict(co=co, rung=rung, da=da, cat=cat, ben=ben, bien_vien=bien_vien, ron_nuoc=ron_nuoc, day_can=day_can, nuoc=nuoc)
SANG = dict(co=.92, rung=.92, da=.74, cat=.70, ben=.76, bien_vien=.78, ron_nuoc=.72, day_can=.72, nuoc=.80)
DIU = dict(co=.75, rung=.8, da=.7)  # giảm tương phản để nền không tranh với vật
def chup(k, ra, w, mau):
    canh.moi(w, w, mau); bpy.context.scene.render.film_transparent = False; bpy.context.scene.cycles.max_bounces = 2; n = NEN[k](); n.chep(); xd.trang(); canh.may(xd.CAO_DO, (U / 2, V / 2, 0), U, 60); canh.xuat(f'{ra}/{k}.png')
    v = np.asarray(Image.open(f'{ra}/{k}.png').convert('RGB')).astype('f4'); mo = np.stack([gaussian_filter(v[..., i], w / 9, mode='wrap') for i in range(3)], -1); v = v * (1 - .6 * (1 - v.mean((0, 1)) / mo)); v = v.mean((0, 1)) + (v - v.mean((0, 1))) * DIU.get(k, .8)  # san bằng mảng sáng tối lớn cho đỡ lộ chỗ lặp
    Image.fromarray((v * SANG[k]).clip(0, 255).astype('u1')).save(f'{ra}/nen_dem_{k}.webp', quality=82, method=6); os.remove(f'{ra}/{k}.png'); print(k, (v * SANG[k]).mean((0, 1)).round())
def song(ra, w=512):
    """Mặt biển của Blender: hai kênh đầu là độ nghiêng của sóng, kênh ba là độ cao. Máy đồ hoạ cho hai lớp trôi ngược nhau và bắt trăng."""
    canh.moi(8, 8, 1); bpy.ops.mesh.primitive_plane_add(size=1); o = bpy.context.object; m = o.modifiers.new('bien', 'OCEAN'); m.geometry_mode = 'GENERATE'; m.resolution = m.viewport_resolution = 16; m.spatial_size = 26; m.size = 1; m.wave_scale = 1.; m.wind_velocity = 7; m.choppiness = 0; m.wave_alignment = .3; m.wave_direction = .6; m.random_seed = 4; m.wave_scale_min = .05; m.time = 3
    q = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); p = np.empty(len(q.vertices) * 3, 'f4'); q.vertices.foreach_get('co', p); p = p.reshape(-1, 3); n = int(round(math.sqrt(len(p)))); i = np.lexsort((np.round(p[:, 0], 3), np.round(p[:, 1], 3))); h = p[i, 2].reshape(n, n); h = h[:-1, :-1] if n % 2 else h
    from scipy.ndimage import zoom; h = zoom(h, w / h.shape[0], order=3, mode='grid-wrap', grid_mode=True); h = (h - h.mean()) / h.std(); gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)); gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)); s = np.hypot(gx, gy).std() * 5
    Image.fromarray((np.stack([gx / s + .5, gy / s + .5, h / 6 + .5], -1).clip(0, 1) * 255).astype('u1')).save(f'{ra}/song_dem.webp', quality=90, method=6); print('song', n, h.shape)
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for k in sys.argv[2:] or [*NEN, 'song']: song(sys.argv[1]) if k == 'song' else chup(k, sys.argv[1], int(os.environ.get('CO', 1024)), int(os.environ.get('MAU', 24)))
