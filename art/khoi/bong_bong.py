"""Nút, khung và thanh phồng như bong bóng, dựng khối bằng Blender rồi cắt 9 mảnh:
python bong_bong.py <thư mục ra> [bong|mem] [tên …]
Một đơn vị cảnh là 100 điểm ảnh. Máy quay chúi xuống nên thấy được thành dày bên dưới. Đèn đều là đèn xa để phần giữa đồng đều, kéo giãn không lộ vết."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy, bmesh
from PIL import Image
from scipy.ndimage import gaussian_filter
import canh

CHUI = math.radians(24)
KIEU = {'bong': dict(nham=.16, phu=1, sang=1.0), 'mem': dict(nham=.42, phu=.25, sang=.8)}
kieu = KIEU['bong']

def mau_tt(h): c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return tuple(np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)) + (1,)
def chat(mau, nham=None, phu=None):
    m = bpy.data.materials.new('c'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF'].inputs
    b['Base Color'].default_value = mau_tt(mau); b['Roughness'].default_value = nham or max(.3, kieu['nham']); b['Coat Weight'].default_value = kieu['phu'] if phu is None else phu; b['Coat Roughness'].default_value = kieu['nham'] * .6
    return m
def vong(w, h, bo, vao, n=20):
    """Đường viền chữ nhật bo góc, thụt vào một khoảng."""
    r = bo - vao; p = []
    for k, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        a = np.linspace(k * math.pi / 2, (k + 1) * math.pi / 2, n); p.append(np.c_[sx * (w - bo) + r * np.cos(a), sy * (h - bo) + r * np.sin(a)])
    return np.vstack(p)
def luoi(vongs, mau, kin=True, lap=False, **k):
    n = len(vongs[0]); v = np.vstack(vongs); f = []; m = len(vongs)
    for i in range(m if lap else m - 1):
        a, b = i * n, (i + 1) % m * n
        f += [(a + j, a + (j + 1) % n, b + (j + 1) % n, b + j) for j in range(n)]
    if kin: f.append(tuple(range((m - 1) * n, m * n)))
    me = bpy.data.meshes.new('l'); me.from_pydata(v.tolist(), [], f); b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-4); b.to_mesh(me); b.free(); me.shade_smooth(); me.materials.append(chat(mau, **k)); o = bpy.data.objects.new('l', me); bpy.context.collection.objects.link(o)
def phong(w, h, bo, cao, mau, z=0., vat=None, y=0., day=.6, **k):
    """Gối phồng: thành tròn đều từ đáy lên mặt. vat là bề rộng phần cong."""
    vat = vat or bo * .999; r = []
    for t in np.linspace(-70, 90, 34):
        t = math.radians(t); p = vong(w, h, bo, vat * (1 - math.cos(t))); s = math.sin(t); r.append(np.c_[p[:, 0], p[:, 1] + y, np.full(len(p), z + s * (cao if s > 0 else cao * day))])
    luoi(r, mau, **k)
def ong(w, h, bo, r, mau, z=0., det=1., **k):
    """Vành ống tròn chạy quanh, tâm ống cách mép r."""
    v = []
    for t in np.linspace(0, 2 * math.pi, 40, endpoint=False): p = vong(w, h, bo, r + r * math.cos(t)); v.append(np.c_[p, np.full(len(p), z + r * det * math.sin(t))])
    luoi(v[::-1], mau, kin=False, lap=True, **k)
def den():
    s = kieu['sang']
    def den(huong, manh, mau, goc, chi):
        """chi: đèn chỉ tô màu khối hay chỉ tạo vệt bóng. Vệt bóng nằm sát mép trên để không đè lên chữ."""
        canh.den(huong, manh, mau, goc); o = bpy.context.collection.objects[-1]; o.visible_diffuse = chi == 'mau'; o.visible_glossy = chi == 'bong'
    den((-.25, .95, 1.5), 2.2, (1, .95, .86), 20, 'mau')
    if kieu is KIEU['bong']: den((-.1, 1, .5), 2.0, (.92, .96, 1), 34, 'bong')   # mảng bóng mờ phủ nửa trên
    den((-.05, 1, .10), 2.6 * s, (1, 1, 1), 13, 'bong'); den((-.8, .75, .35), 2.6 * s, (1, 1, 1), 8, 'bong')
    den((.2, -1, .28), 1.1, (1, .55, .24), 24, 'mau')   # ánh lửa hắt từ dưới lên
    b = bpy.context.scene.world.node_tree.nodes['Background']; b.inputs[0].default_value = (.62, .70, .95, 1); b.inputs[1].default_value = .42
def chup(ten, w, h, f, ra):
    canh.moi(w * 2, h * 2, 96); bpy.context.scene.cycles.max_bounces = 3; f(w / 200, h / 200); den()
    c = bpy.data.cameras.new('m'); c.type = 'ORTHO'; c.ortho_scale = max(w, h) / 100; o = bpy.data.objects.new('m', c); o.rotation_euler = (CHUI, 0, 0); o.location = (0, -8 * math.sin(CHUI), 8 * math.cos(CHUI)); bpy.context.collection.objects.link(o); bpy.context.scene.camera = o
    p = f'{ra}/_{ten}.png'; canh.xuat(p); a = np.asarray(Image.open(p).convert('RGBA')).astype(float); os.remove(p)
    a[..., :3] *= a[..., 3:] / 255; a = a.reshape(h, 2, w, 2, 4).mean((1, 3)); a[..., :3] /= np.maximum(a[..., 3:], 1) / 255
    s = np.pad(a[..., 3], 12); s = np.maximum(gaussian_filter(s, 2.4)[8:-16, 12:-12] * .55, 0); A = a[..., 3] + s * (1 - a[..., 3] / 255)
    rgb = (a[..., :3] * a[..., 3:]) / np.maximum(A, 1)[..., None] + np.array([5, 6, 16]) * (1 - a[..., 3] / np.maximum(A, 1))[..., None]
    Image.fromarray(np.dstack([rgb, A]).clip(0, 255).astype('u1')).save(f'{ra}/ui_{ten}@2x.webp', quality=94, method=6, alpha_quality=100, exact=True)

def vien_nut(mau, de, le=.05):
    """Nút: đế sẫm dày bên dưới, gối phồng bên trên."""
    def f(w, h):
        W, H = w - le, h - le - .03; phong(W, H, min(W, H), .10, de, z=-.03, vat=.10, phu=.3); b = min(W, H) - .045
        phong(W - .045, b, b, .30, mau, z=.05, y=.012, vat=b * .8)
    return f
def tam(mau, vien, r, giua=.05, le=.04, bo=.34):
    """Khung: vành ống phồng ôm một mặt gối thấp."""
    def f(w, h):
        W, H = w - le, h - le - .02; phong(W - r * 1.1, H - r * 1.1, bo - r * .8, giua, mau, z=-.03, vat=.16, phu=0, nham=.8); ong(W, H, bo, r, vien, z=.03)
    return f
def the(mau, vien):
    def f(w, h): W, H = w - .04, h - .06; phong(W, H, .24, .10, vien, z=-.04, vat=.09, phu=.3); phong(W - .035, H - .035, .21, .15, mau, z=.03, y=.012, vat=.17, phu=.5)
    return f
def vach(mau): return lambda w, h: phong(w - .03, h - .03, h - .03, .26, mau)
def ranh(w, h): phong(w - .03, h - .04, h - .04, .05, '#1c0f0a', vat=.1, phu=0, nham=.8); ong(w - .02, h - .03, h - .03, .055, '#8a5530', z=.02)
BO = {
    'nut': (160, 112, vien_nut('#ff9500', '#8a3a06')), 'nut_phu': (160, 112, vien_nut('#2b8fe0', '#0f3a78')), 'nut_khoa': (160, 112, vien_nut('#8b93a6', '#3f4658')),
    'nut_dong': (112, 112, vien_nut('#f0452e', '#7d1410')),
    'vien': (160, 88, vien_nut('#5a3522', '#24120a', .04)), 'dau': (160, 112, vien_nut('#9a5426', '#43200d')),
    'bong': (144, 144, vien_nut('#6e3d22', '#2c150a')), 'bong_chon': (144, 144, vien_nut('#ff9500', '#8a3a06')),
    'the': (128, 128, the('#fff3da', '#b06c26')), 'the_chon': (128, 128, the('#ffc04a', '#b8540a')),
    'khung': (192, 192, tam('#fbe8c0', '#94501f', .115, bo=.42)), 'khung_toi': (160, 160, tam('#33201a', '#94552a', .085, bo=.40)),
    'thanh': (64, 48, vach('#ffae1a')), 'thanh_nen': (80, 64, ranh),
}
if __name__ == '__main__':
    ra, kieu = sys.argv[1], KIEU[sys.argv[2]]
    for k in sys.argv[3:] or BO: w, h, f = BO[k]; chup(k, w, h, f, ra)
