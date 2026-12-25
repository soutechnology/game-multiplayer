"""Cùng một góc trại dựng theo ba phong cách, có chuyển động, để chọn hướng hình cho cả game.
python mau_trai.py <kieu> <thư mục ra> [rộng cao mẫu] [khung đầu:khung cuối]    kieu: map | net | dem"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy, canh, do_vat, nhan_vat
from mathutils import Vector
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter, maximum_filter, median_filter
from scipy.sparse import coo_matrix
N = 24  # số khung của một vòng lặp
KIEU = os.environ.get('KIEU') or (sys.argv[1] if len(sys.argv) > 1 else 'map')
PHE = '#2f8fdc'
# ---------- Tô kiểu vẽ tay: sáng ở gờ, tối ở khe, chân vật sậm hơn đỉnh ----------
SON = {'map': (.85, .22), 'net': (.55, .10), 'dem': (1.0, .18)}[KIEU]
_goc = canh.luoi
NHUOM = [False]  # True: chỗ mang màu PHE thành vùng nhuộm, để game tô màu từng phe
def la_phe(m): q = np.asarray(m, float) / hx(PHE); tb = q.mean(1, keepdims=True); return (np.abs(q - tb).max(1) < .03 * tb[:, 0] + 1e-6) & (tb[:, 0] > .2)
def luoi(v, t, mau, loai, cha=None, p=(0, 0, 0), anh=None):
    if NHUOM[0]:
        if isinstance(mau, str): mau = 'phe' if mau == PHE else mau
        else: mau = np.array(mau, float); mau[la_phe(mau)] = do_vat.mau_phe()
    if not isinstance(mau, str) and len(v) > 60 and loai not in ('lua', 'mat', 'nuoc'):
        v = np.asarray(v, float); t = np.asarray(t); n = len(v); e = np.r_[t[:, :2], t[:, 1:], t[:, ::2]]; A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; bac = np.maximum(np.asarray(A.sum(1)), 1)
        f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); nm = np.zeros((n, 3)); [np.add.at(nm, t[:, i], f) for i in range(3)]; nm /= np.linalg.norm(nm, axis=1, keepdims=True) + 1e-12
        h = np.linalg.norm(v[t[:, 1]] - v[t[:, 0]], axis=1).mean() + 1e-9; k = -((A @ v / bac - v) * nm).sum(1) / h
        for _ in range(3): k = .4 * k + .6 * np.asarray(A @ k) / bac[:, 0]
        k = np.clip(k * 7, -1, 1)[:, None]; z = v[:, 2:3]; g = (z - z.min()) / max(1e-6, z.max() - z.min()); mau = np.asarray(mau, float); w = (mau < 1.5)
        q = mau * (1 + SON[0] * (np.where(k > 0, k * .85, k * .9))) * (1 - SON[1] + SON[1] * 1.6 * g) + np.clip(k, 0, 1) * .05 * SON[0]; mau = np.where(w, np.clip(q, 0, 1), mau)
    return _goc(v, t, mau, loai, cha, p, anh)
canh.luoi = do_vat.luoi = nhan_vat.luoi = luoi
from do_vat import *
if KIEU != 'dem':
    for k, q in list(canh.LOAI.items()): canh.LOAI[k] = (max(q[0], .62) if k not in ('mat', 'vo') else q[0], q[1] * (.10 if KIEU == 'map' else 0), q[2] * .4, q[3], 0)
M = {'map': dict(ra=('#f2b93b', '#c97f22', '#8a4a17'), go=('#b0683a', '#8f4d2c', '#6d3722'), da=('#a9b0c6', '#7f86a5'), co=('#7db53f', '#54933c', '#9fc94e'), dat=('#e2b277', '#c78f57'), vach=('#b98563', '#8c5a48'), nga='#fff0cf', vai='#e9d3a4', la=('#5cb83e', '#3a9148', '#9ad84a'), nuoc=('#4fd6dc', '#1c93c9')),
     'net': dict(ra=('#f0bf5a', '#d39a3e', '#a86a30'), go=('#a9683f', '#8b5033', '#6e3d2b'), da=('#b9b5c0', '#8f8a9e'), co=('#a9c75a', '#7fa84f', '#c9dc74'), dat=('#ead0a0', '#d2ae7a'), vach=('#c9a27c', '#9c7460'), nga='#fbf0d8', vai='#f0e0bb', la=('#6fa85a', '#4c8558', '#9cc765'), nuoc=('#8fd8d2', '#4ea5b8')),
     'dem': dict(ra=('#b98a45', '#8a5f30', '#5a3a22'), go=('#7c5138', '#603c2b', '#4a2d22'), da=('#7f8398', '#5c6079'), co=('#5f8a45', '#41693d', '#7ba04e'), dat=('#a98660', '#80624a'), vach=('#7d6558', '#574644'), nga='#ecdcb8', vai='#c9b087', la=('#3f7a48', '#2c5a42', '#5f9350'), nuoc=('#2f7f98', '#153f63'))}[KIEU]
DONG = []  # các hàm f(t) đặt lại tư thế ở thời điểm t trong 0..1
S = lambda t, k=1, l=0.: math.sin(2 * math.pi * (k * t + l))
# ---------- Mái rạ cong vút hai đầu ----------
def mai_cong(cha, p, L, W, H, cong=.22, z=0., seed=0, tang_=4, mui=.55, k=1.):
    """L nửa dài, W nửa rộng, H cao. Hai đầu nóc vểnh lên và chìa ra."""
    o = khop_x('mai', cha, p, z=z, k=k); c1, c2, c3 = (hx(q) for q in M['ra'])
    def f(P):
        x, y, z = P.T; u = x / L; duoi = .30 * cong * L * u * u; dinh = H + cong * L * u * u * (1.15 + .5 * u * u); t = np.clip((z - duoi) / (dinh - duoi), -.2, 1.15); ph = nhieu(P * [1, .2, .2], 5, seed); s = t * tang_ + .05 * ph; b = s - np.floor(s)
        be = W * np.clip(1 - np.clip(t, 0, 1), 0, 1) ** 1.22 + .055; loi = .13 * (1 - b) ** 1.5; song = .022 * np.abs(np.sin(x * 13 / k + 2.2 * ph + np.floor(s) * 1.7)) * (1 - .5 * b)
        d = (np.abs(y) - be - loi - song) * .62; d = np.maximum(d, (np.abs(x) - L * (1 + mui * .5 * np.clip(t, 0, 1.1)) - .6 * song - .5 * loi) * .8); d = np.maximum(d, z - dinh - .02); trong = np.maximum((np.abs(y) - be + .20) * .62, z - dinh + .32); day = duoi - .05 * np.abs(np.sin(x * 13 / k + 2.2 * ph)) - z; d = np.maximum(d, np.maximum(day, -trong) if False else day)
        soc = np.clip(.5 + .5 * np.sin(x * 13 / k + 2.2 * ph + np.floor(s) * 1.7), 0, 1)[:, None]; c = c1 * b[:, None] + c2 * (1 - b[:, None]); c = c * (.80 + .28 * soc) ; c = np.where((b < .13)[:, None], c3 * (1 + .5 * soc), c)
        rang = np.abs(((x * 1.7 / k) % 1) * 2 - 1) - (b - .30) / .5; dai_ = (np.floor(s) == 1) & (b > .24) & (b < .86); c = np.where((dai_ & (rang > .10))[:, None], hx(PHE) * (.82 + .25 * soc), np.where((dai_ & (np.abs(rang) <= .10))[:, None], hx('#fff2d2') * (.85 + .2 * soc), c)); return d, c.clip(0, 1)
    e = L * (1 + mui * .5) + .3; dung(o, f, [-e, -W - .32, -.25], [e, W + .32, H + cong * L * 2.6 + .1], .030 / k ** .5, 'long')
    # Nẹp nóc quấn vải màu phe và ngà bắt chéo ở hai đầu
    xs = np.linspace(-L * (1 + mui * .5), L * (1 + mui * .5), 21); q = np.c_[xs, 0 * xs, H + cong * L * (xs / L) ** 2 * (1.15 + .5 * (xs / L) ** 2) + .02]; soi([(q, [.10] * 21)], M['go'][1], 'go', o)
    for i in range(2, 19, 2): soi([(np.array([[q[i, 0] + .018 * (a - 6), math.sin(a) * .125, q[i, 2] + math.cos(a) * .125] for a in np.linspace(0, 12.6, 24)]), [.030] * 24)], PHE if i % 4 == 0 else M['vai'], 'vai', o)
    for s in (-1, 1): [nga(khop_x('n', o, (s * (L * (1 + mui * .5) - .02), g * .05, q[0, 2] - .12), z=90 if g > 0 else -90, y=0), (0, 0, 0), .95 * k ** -.3, .42, .085, 0, 1) for g in (-1, 1)]
    return o
def khoi_go(cha, a, b, r, seed=0, i=0): return coc(cha, a, b, r, M['go'][i], 0, seed, phang=True)
def vach_go(cha, R0, y, z0, z1, n, r=.10):
    for i in range(n): x = -R0 + 2 * R0 * i / (n - 1); coc(cha, (x, y, z0), (x, y, z1), r, M['go'][i % 3 % 2 + (i % 5 == 0)], 0, i, phang=True)
def da(cha, p, r, seed=0, k=1.): # đá mập, cạnh vát lớn
    g = RS(seed); A = g.normal(size=(9, 3)); A /= np.linalg.norm(A, axis=1, keepdims=True); K = g.uniform(.72, .95, 9); c = [hx(M['da'][i % 2]) * g.uniform(.92, 1.1) for i in range(9)]
    def f(P): q = (P / [1.15, 1, .82]) @ A.T - K * r; m = r * .10; d = m * np.log(np.exp(np.clip(q / m, -40, 40)).sum(1)); return d * .85, np.array(c)[q.argmax(1)]
    dung(khop_x('da', cha, p, z=seed * 47), f, [-r * 1.4] * 3, [r * 1.4] * 3, r / 13, 'da_tang')
def cua(cha, p, w, h):
    dung(cha, hop([p[0], p[1], p[2] + h / 2], [w, .05, h / 2], .04, '#ff9a34'), [p[0] - w - .1, p[1] - .15, p[2] - .05], [p[0] + w + .1, p[1] + .15, p[2] + h + .1], .025, 'lua'); sang(cha, (p[0], p[1] - .5, p[2] + h * .5), 90 if KIEU == 'dem' else 12)
def dai_san(g):
    # Bệ đá, vách gỗ, mái lớn và cửa có mái phụ
    r = RS(3)
    for i, a in enumerate(np.linspace(0, 6.283, 27)[:-1]): da(g, (math.cos(a) * 2.15, math.sin(a) * 1.45, .12), r.uniform(.24, .33), i)
    dung(g, lambda P: (np.maximum((np.hypot(P[:, 0] / 2.2, P[:, 1] / 1.5) - 1) * 1.4, np.abs(P[:, 2] - .10) - .16), np.broadcast_to(hx(M['dat'][1]), P.shape)), [-2.4, -1.7, -.1], [2.4, 1.7, .32], .05, 'da_tang')
    vach_go(g, 1.62, -.92, .2, 1.45, 15); [khoi_go(g, (s * 1.72, y, .2), (s * 1.82, y * 1.05, 1.62), .15, 3, 1) for s in (-1, 1) for y in (-.95, .9)]
    mai_cong(g, (0, 0, 1.28), 2.0, 1.62, 1.38, .17, seed=2)
    khoi_go(g, (-.62, -1.95, .1), (-.66, -1.95, 1.45), .13, 5); khoi_go(g, (.62, -1.95, .1), (.66, -1.95, 1.45), .13, 6); mai_cong(g, (0, -1.62, 1.28), .62, .92, .84, .18, z=90, seed=6, tang_=3, k=.9)
    cua(g, (0, -1.36, .22), .42, 1.02); [nga(g, (s * .80, -2.22, .05), 1.75, -.42, .15, .1, s) for s in (-1, 1)]
    o = khop('so', g, (0, -2.52, 1.93)); o.scale = [1.65] * 3; from_so(o); [da(g, (x, -2.32, .02), .22, i + 60) for i, x in enumerate((-.30, .02, .34))]
    ngon_lua(g, (-1.28, -1.92, 1.02), .60, 0); ngon_lua(g, (1.28, -1.92, 1.02), .60, .4); [chan_duoc(g, (s * 1.28, -1.92, .0)) for s in (-1, 1)]
    [la_co(g, (s * 2.35, -.75, .0), 2.5, .72, 1.05, s, i * .3) for i, s in enumerate((-1, 1))]; KHOI.append(((.9, 1.6, 3.1), .30, 0.))
def from_so(o):
    from cong_trinh import so
    so(o, (0, 0, 0))
def chan_duoc(g, p):
    for a in (0, 120, 240): x, y = math.cos(rad(a)), math.sin(rad(a)); coc(g, (p[0] + x * .24, p[1] + y * .24, 0), (p[0] - x * .10, p[1] - y * .10, 1.0), .05, M['go'][1], 0, a)
    dung(g, khoet(.03, cau([p[0], p[1], .98], [.27, .27, .19], M['da'][1]), cau([p[0], p[1], 1.10], [.22, .22, .17], '#2a1a18'), '#ff8a2a'), [p[0] - .34, p[1] - .34, .74], [p[0] + .34, p[1] + .34, 1.10], .024, 'da_tang')
KHOI = []
def ngon_lua(cha, p, k, lech):
    """Lửa nhiều lưỡi uốn theo thời gian, nặn lại từng khung."""
    o = khop('lua', cha, p); o.scale = [k] * 3; giu = [None]; l = sang(cha, (p[0], p[1], p[2] + .45 * k), 1, (1, .48, .16), .2)
    def f(t):
        if giu[0]: m = giu[0].data; bpy.data.objects.remove(giu[0]); bpy.data.meshes.remove(m)
        q = []
        for i, (x, h, r, pha) in enumerate(((0, 1.15, .24, 0), (-.17, .72, .17, .37), (.18, .80, .17, .71), (.05, .55, .16, .18))):
            H = h * (1 + .16 * S(t, 2, pha + lech)); w = .13 * S(t, 2, pha + .25 + lech); q += [ong([x, 0, .06], [x * .9 + w * .4, 0, H * .45], r, r * .72, '#ff7a1c'), ong([x * .9 + w * .4, 0, H * .45], [x * .6 - w, 0, H], r * .72, .008, '#ff4f16')]
        for i in range(2): u = (t * 2 + i * .5 + lech) % 1; q.append(cau([.10 * S(u, 1, i * .3), 0, .9 + u * .8], .055 * (1 - u) + .004, '#ff7a1c'))
        g = gop(.05, *q); g = to(g, lambda P: (np.clip(1.45 - np.hypot(P[:, 0] / .19, (P[:, 2] - .18) / .42), 0, 1) * (P[:, 1] < .5), '#fff08a')); giu[0] = _goc(*duc(g, [-.5, -.32, -.2], [.5, .32, 1.85], .036), 'lua', o); l.data.energy = k * k * (620 if KIEU == 'dem' else 45) * (1 + .14 * S(t, 3, lech) + .08 * S(t, 5, lech + .2))
    DONG.append(f)
def la_co(g, p, cao, rong, dai, s, lech, mau=PHE):
    khoi_go(g, p, (p[0], p[1], p[2] + cao), .075, 4); coc(g, (p[0] - s * .12, p[1], p[2] + cao - .1), (p[0] + s * (rong + .12), p[1], p[2] + cao - .06), .05, M['go'][1]); dung(g, cau([p[0], p[1], p[2] + cao + .1], [.12, .12, .15], M['nga']), [p[0] - .2, p[1] - .2, p[2] + cao - .1], [p[0] + .2, p[1] + .2, p[2] + cao + .3], .022, 'xuong')
    nx, nz = 14, 22; u, w = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, nz)); u, w = u.ravel(), w.ravel(); i = np.arange(nx * nz).reshape(nz, nx); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); T = np.r_[np.c_[a, b, c], np.c_[a, c, d]]
    C = np.tile(hx(mau), (nx * nz, 1)) * (1.1 - .25 * w[:, None]); vien_ = (np.minimum(np.minimum(u, 1 - u) * rong, (1 - w) * dai) < .05) | (np.abs(np.hypot((u - .5) * rong, (w - .42) * dai) - .19) < .045) | (np.hypot((u - .5) * rong, (w - .42) * dai) < .07); C[vien_] = hx('#fff2d2'); x0 = p[0] + s * (.06 + u * rong); z0 = p[2] + cao - .12 - w * dai * (1 - .22 * np.abs(np.sin(u * 9.42)))
    m = _goc(np.c_[x0, 0 * u + p[1], z0], T, C.clip(0, 1), 'vai', g)
    def f(t): y = p[1] - w * (.10 + .20 * np.sin(2 * np.pi * (t + lech) - w * 4.2 - u * 1.2)); m.data.vertices.foreach_set('co', np.c_[x0 + s * w * .07 * np.sin(2 * np.pi * (t + lech) - w * 3), y, z0 + w * .05].astype('f4').ravel()); m.data.update()
    DONG.append(f)
def kho_san(g):
    """Kho đứng trên bốn chân, thân đan, mái nón ba tầng."""
    for x in (-.62, .62):
        for y in (-.55, .55): coc(g, (x * 1.12, y * 1.12, -.05), (x, y, .95), .13, M['go'][0], 0, int(20 + x * 9 + y * 5), (.8,)); dung(g, cau([x * 1.02, y * 1.02, .86], [.25, .25, .08], M['da'][0]), [x * 1.02 - .3, y * 1.02 - .3, .7], [x * 1.02 + .3, y * 1.02 + .3, 1.0], .03, 'da_tang')
    dung(g, lambda P: (np.maximum(np.hypot(P[:, 0], P[:, 1]) - 1.05, np.abs(P[:, 2] - 1.0) - .07) - .02, hx(M['go'][0]) * (.85 + .3 * (np.abs(np.sin(P[:, 0] * 11)) > .25))[:, None]), [-1.2, -1.2, .85], [1.2, 1.2, 1.15], .035, 'go')
    def than(P): a = np.arctan2(P[:, 1], P[:, 0]); z = P[:, 2]; r = np.hypot(P[:, 0], P[:, 1]); v = np.sign(np.sin(a * 13)) * np.sin(z * 21); return (np.maximum(r - .84 - .10 * np.sin((z - 1.05) * 3.4) - .030 * v, np.abs(z - 1.5) - .48)) * .8, hx('#d9a45c' if KIEU != 'dem' else '#8f6a42') * (1 + .16 * v)[:, None]
    dung(g, than, [-1.1, -1.1, 1.0], [1.1, 1.1, 2.02], .032, 'dathu'); cua(g, (0, -.93, 1.12), .24, .55)
    c1, c2, c3 = (hx(q) for q in M['ra'])
    def non(P):
        a = np.arctan2(P[:, 1], P[:, 0]); r = np.hypot(P[:, 0], P[:, 1]); z = P[:, 2]; t = np.clip((z - 1.62) / 1.75, -.2, 1.05); s = t * 3; b = s - np.floor(s); n = 26 - np.clip(np.floor(s), 0, 3) * 6; soc = np.abs(np.sin(a * n / 2 + np.floor(s))); be = 1.42 * np.clip(1 - t, 0, 1) ** 1.1 + .05 + .15 * (1 - b) ** 1.4 + .035 * soc; c = c1 * b[:, None] + c2 * (1 - b[:, None]); c = c * (.78 + .30 * soc[:, None]); return np.maximum((r - be) * .6, np.maximum(1.62 - .07 * soc - z, z - 3.36)), np.where((b < .13)[:, None], c3 * (1 + .5 * soc[:, None]), c).clip(0, 1)
    dung(g, non, [-1.75, -1.75, 1.5], [1.75, 1.75, 3.4], .034, 'long'); soi([(np.array([[math.cos(a) * .13, math.sin(a) * .13, 3.18 + a * .009] for a in np.linspace(0, 25, 70)]), [.05] * 70)], PHE, 'vai', g); dung(g, gop(.05, cau([0, 0, 3.5], [.17, .17, .2], M['ra'][0]), ong([0, 0, 3.5], [.05, 0, 3.86], .1, .02, M['ra'][0])), [-.25, -.25, 3.2], [.25, .25, 3.95], .025, 'long')
    [coc(g, (s * .19, -1.72, 0), (s * .17, -1.05, 1.08), .05, M['go'][1]) for s in (-1, 1)]; [coc(g, (-.24, -1.72 + .67 * t, 1.08 * t), (.24, -1.72 + .67 * t, 1.08 * t), .04, M['go'][0]) for t in (.18, .38, .58, .78)]
    gio(g, (1.25, -.95, .02), 1.9, trong='#ee3b48'); gio(g, (.80, -1.42, .02), 1.5, trong='#ffb52e', seed=3)
def lan_ren(g):
    """Lán che da căng, giá giáo và khiên, bia tập."""
    P4 = [(-1.15, -.75, 1.45), (1.15, -.75, 1.35), (1.1, .8, 2.0), (-1.1, .8, 2.1)]; [khoi_go(g, (x * 1.06, y * 1.06, 0), (x, y, z + .12), .10, i) for i, (x, y, z) in enumerate(P4)]
    n = 26; u, w = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n)); u, w = u.ravel(), w.ravel(); A = np.array(P4); Q = ((A[0] * (1 - u[:, None]) + A[1] * u[:, None]) * (1 - w[:, None]) + (A[3] * (1 - u[:, None]) + A[2] * u[:, None]) * w[:, None]); Q[:, :2] *= 1.16; Q[:, 1] += (.12 * np.sin(u * np.pi)) * (w < .5) * (1 - 2 * w); vong_ = .30 * np.sin(np.pi * u) * np.sin(np.pi * w); i = np.arange(n * n).reshape(n, n); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()
    C = np.where((np.floor(u * 7) % 2 == 0)[:, None], hx(PHE), hx(M['vai'])) * (.86 + .18 * w[:, None]); C[(w < .05)] = hx('#fff2d2'); m = _goc(np.c_[Q[:, :2], Q[:, 2] - vong_], np.r_[np.c_[a, b, c], np.c_[a, c, d]], C.clip(0, 1), 'vai', g)
    def f(t): z = Q[:, 2] - vong_ * (1 + .25 * S(t, 1)) + .035 * np.sin(2 * np.pi * (t * 2) - u * 7) * (1 - w); m.data.vertices.foreach_set('co', np.c_[Q[:, :2], z].astype('f4').ravel()); m.data.update()
    DONG.append(f)
    coc(g, (-.9, .55, .75), (.9, .55, .75), .06, M['go'][1])
    for i, x in enumerate((-.7, -.35, 0, .35, .7)): coc(g, (x, .35, .03), (x * 1.04, .60, 1.55), .035, M['go'][0]); dung(g, ong([x * 1.04, .60, 1.52], [x * 1.05, .63, 1.86], .10, .006, M['da'][0]), [x - .16, .4, 1.4], [x + .22, .8, 1.95], .022, 'da_tang')
    for x, m_ in ((-.62, PHE), (.45, '#e8a02c')): o = khop_x('khien', g, (x, .22, .52), x=-14); dung(o, to(cau([0, 0, 0], [.36, .09, .42], M['nga']), lambda P, m_=m_: ((np.hypot(P[:, 0], P[:, 2]) > .30) * 1. + ((np.hypot(P[:, 0], P[:, 2]) < .12) * 1.), m_)), [-.42, -.16, -.5], [.42, .16, .5], .022, 'xuong')
def cay(g, seed, k=1., la=None):
    """Cây tán tròn từng chùm, đung đưa theo gió."""
    r = RS(seed); than_cay(g, (0, 0, 0), 1.25 * k, .20 * k, (.10 * k, 0), M['go'][1], True, seed); o = khop('tan', g, (0, 0, 1.05 * k)); c1, c2, c3 = (hx(q) for q in la or M['la']); C = [((0, 0, .55), .72)] + [((math.cos(a) * .58, math.sin(a) * .55, .28 + .22 * (i % 2)), r.uniform(.44, .56)) for i, a in enumerate(np.linspace(0, 6.283, 7)[:-1] + seed)] + [((.12, .05, 1.10), .50)]
    if KIEU == 'dem': tan(o, [(*(np.array(p) * k), R * k * .95) for p, R in C], int(620), M['la'], .20 * k, .13 * k, seed)
    else:
        def f(P):
            q = np.stack([np.linalg.norm((P / k - p), axis=1) - R for p, R in C]); d = q.min(0); W_ = P / k + .06 * np.sin(P[:, [1, 2, 0]] * 9 / k + seed); b = np.abs(np.sin(W_[:, 0] * 9 + seed) * np.sin(W_[:, 1] * 9 + 1) * np.sin(W_[:, 2] * 9 + 1)) ** .5 * 1.5 - .8; j = q.argmin(0); T_ = np.array([p[2] for p, _ in C])[j]; R_ = np.array([R for _, R in C])[j]; h = np.clip(((P[:, 2] / k - T_) / R_ * .5 + .5) + .22 * b, 0, 1)[:, None]; c = np.where(h > .74, c3, np.where(h > .36, c1, c2)); return (d - .07 * b) * k * .7, c
        dung(o, f, [-1.25 * k, -1.25 * k, -.4 * k], [1.25 * k, 1.25 * k, 1.75 * k], .052 * k, 'vai')
    pha_ = r.uniform(); DONG.append(lambda t: setattr(o, 'rotation_euler', (.028 * S(t, 1, pha_ + .3), .050 * S(t, 1, pha_), 0)))
def bui_cay(g, seed, k=1., hoa_=None):
    c1, c2, c3 = (hx(q) for q in M['la']); r = RS(seed); C = [((math.cos(a) * .26, math.sin(a) * .22, .20), .27) for a in np.linspace(0, 6.28, 5)[:-1] + seed] + [((0, 0, .34), .28)]; hq = r.normal(size=(8, 3)); hq[:, 2] = abs(hq[:, 2]) + .3; hq[:, 1] -= .5; hq /= np.linalg.norm(hq, axis=1, keepdims=True)
    def f(P): q = np.stack([np.linalg.norm(P / k - p, axis=1) - R for p, R in C]); b = np.sin(P[:, 0] * 20 / k + seed) * np.sin(P[:, 1] * 20 / k) * np.sin(P[:, 2] * 20 / k); h = np.clip(P[:, 2] / k / .6 + .25 * b, 0, 1)[:, None]; return (q.min(0) - .035 * b) * k * .7, np.where(h > .72, c3, np.where(h > .36, c1, c2))
    dung(g, f, [-.65 * k, -.6 * k, -.05], [.65 * k, .6 * k, .72 * k], .032 * k, 'vai')
    if hoa_: qua(g, hq * [.50 * k, .46 * k, .46 * k] + [0, 0, .20 * k], .062 * k, hoa_)
# ---------- Đất, vách và nước ----------
def bo(x, y):  # dương: trong đất. Mép uốn, mặt trước và bên phải là vách
    q = np.c_[x, y, 0 * x]; n = .30 * nhieu(q, .9, 5) + .12 * nhieu(q, 2.6, 6); return np.minimum(5.35 - x * .92 - .10 * (y + 1), y + 4.15 + .05 * (x + 2) ** 2 * (x > 0)) + n
def duong(x, y):
    d = np.minimum.reduce([np.hypot((x - .1) / 1.75, (y + 1.45) / 1.05) - 1, np.where(y < 0, np.abs(x + .25 + .35 * np.sin(y * 1.4)) - .62, 9), np.maximum(np.abs(y + 1.5 - .22 * (x + 2)) - .46, np.abs(x) - 4.6), np.hypot((x + 4.1) / 1.4, (y + .2) / 1.0) - 1, np.hypot((x - 3.45) / 1.35, (y + .1) / 1.1) - 1, np.hypot(x / 2.6, (y - 1.4) / 1.8) - 1]); return d
def dat_nen():
    def f(P):
        x, y, z = P.T; b = bo(x, y); n = nhieu(P, 2.3, 9); n2 = nhieu(P * [1, 1, .35], 3.4, 11); go = .10 * np.floor(n2 * 2.2) * .5; mat = z - .05 * nhieu(np.c_[x, y, 0 * x], .8, 3); d = np.maximum(mat, (-b + np.clip(-z, 0, 2) * .22 + go * (z < -.12) + .07 * (z > -.16)) * .75); k = np.clip(.5 - duong(x, y) * 3.2 + .35 * nhieu(np.c_[x, y, 0 * x], 3.2, 2), 0, 1)[:, None]; k = np.clip((k - .35) * 5, 0, 1)
        g1, g2, g3 = (hx(q) for q in M['co']); u = nhieu(np.c_[x, y, 0 * x], 1.25, 21) + .35 * nhieu(np.c_[x, y, 0 * x], 4, 22); C = np.where((u > .34)[:, None], g3, np.where((u < -.30)[:, None], g2, g1)); d1, d2 = hx(M['dat'][0]), hx(M['dat'][1]); v = nhieu(np.c_[x, y, 0 * x], 2.4, 25); D = np.where((v > .1)[:, None], d1, d1 * .55 + d2 * .45); vien_ = np.clip(1 - np.abs(k - .5) * 2.2, 0, 1); C = C * (1 - k) + D * k; C = C * (1 - vien_ * .30)
        rem = -.17 - .09 * np.abs(np.sin(x * 5.2 + n * 2)) * 1.; vc = np.where((nhieu(P, 1.7, 31) > 0)[:, None], hx(M['vach'][0]), hx(M['vach'][1])) * (1 + .20 * np.sin(z * 9 + n * 2)[:, None]); C = np.where((z < rem)[:, None], vc, np.where((z < -.06)[:, None], g2, C)); return d * .8, C.clip(0, 1)
    dung(None, f, [-8.6, -6.2, -1.45], [8.2, 10.5, .14], .062, 'da_tang')
def nuoc():
    n, m_ = 440, 420; X, Y = np.meshgrid(np.linspace(-10, 13, n), np.linspace(-9, 15, m_), indexing='ij'); x, y = X.ravel(), Y.ravel(); s = -bo(x, y); i = np.arange(n * m_).reshape(n, m_); a, b, c, d = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel(); T = np.r_[np.c_[a, b, c], np.c_[a, c, d]]; T = T[(s[T] > -.4).any(1)]; o = _goc(np.c_[x, y, 0 * x - 1.12], T, np.full((n * m_, 3), .5), 'nuoc'); q = np.c_[x, y, 0 * x]; n1, n2 = nhieu(q, 1.5, 41), nhieu(q, 3.4, 42); C1, C2 = hx(M['nuoc'][0]), hx(M['nuoc'][1]); nn = nhieu(q, .9, 43)
    def f(t):
        k = np.clip(s / 2.6 + .18 * n1, 0, 1)[:, None]; k = np.floor(k * 4) / 4 * .6 + k * .4; C = C1 * (1 - k) + C2 * k; w = (s + .14 * n2 + .05 * S(t)); vb = np.clip((.52 - np.abs(w - .22)) * 9 - 3.2, 0, 1); song = (((s * 1.05 + .30 * n1 - t) % 1) < .13) * (n2 + nn * .5 > .0) * np.clip(1.5 - s * .34, 0, 1); v = np.maximum(vb, song * .9)[:, None]; C = C * (1 - v) + hx('#f4fffb' if KIEU != 'dem' else '#7fb6c9') * v
        C4 = np.c_[C, np.zeros(len(C))]; o.data.color_attributes['Col'].data.foreach_set('color', C4.astype('f4').ravel()); o.data.update()
    DONG.append(f)
canh.LOAI['nuoc'] = (.35 if KIEU != 'dem' else .12, 0, 1, 1, 0)
# ---------- Người ----------
def nguoi_(p, z, k=.98, seed=0, viec='chat'):
    canh.MAU_THU[0] = PHE; g = khop_x('ng', None, p, z=z, k=k); J = nhan_vat.nguoi(g, 'phe', .014, seed=seed, mu=viec != 'nau'); X = lambda n, x=0, y=0, z=0: setattr(J[n], 'rotation_euler', (rad(x), rad(y), rad(z)))
    if viec == 'chat':  # bổ củi
        r = khop_x('riu', J['ban_p'], (0, 0, 0), x=-90); coc(r, (0, 0, -.25), (0, 0, .75), .035, M['go'][0]); dung(r, hop([0, -.13, .66], [.045, .20, .13], .04, M['da'][0]), [-.1, -.4, .45], [.1, .14, .85], .02, 'da_tang')
        def f(t):
            u = (t * 2) % 1; a = -150 * (u / .55) ** .7 if u < .55 else -150 + 118 * min(1, (u - .55) / .14) if u < .8 else -32 * (1 - (u - .8) / .2); k_ = -a / 150; X('vai_p', a - 18, 8); X('khuyu_p', -28 - 40 * k_); X('vai_t', a * .92 - 18, -14); X('khuyu_t', -34 - 36 * k_); X('than', 24 - 30 * k_); X('dau', -6 + 10 * k_); X('dui_p', -16, -6); X('goi_p', 16); X('dui_t', 14, 6); X('goi_t', 6)
    elif viec == 'canh':  # đứng gác, thở
        r = khop_x('giao', J['ban_p'], (0, 0, 0), x=-8); coc(r, (0, 0, -.8), (0, 0, 1.15), .035, M['go'][0]); dung(r, ong([0, 0, 1.1], [0, 0, 1.55], .11, .006, M['da'][0]), [-.16, -.16, 1.0], [.16, .16, 1.6], .022, 'da_tang')
        def f(t): X('vai_p', -30 + 2 * S(t), 14); X('khuyu_p', -58); X('vai_t', 6 + 3 * S(t), -14); X('khuyu_t', -18); X('than', 1.5 * S(t)); X('dau', 2 * S(t, 1, .1), 0, 14 * S(t)); J['hong'].location.z = .62 + .010 * S(t)
    elif viec == 'nau':  # quay thịt
        def f(t): X('vai_p', -62 + 16 * S(t), 12); X('khuyu_p', -34 + 22 * S(t, 1, .25)); X('vai_t', -24, -18); X('khuyu_t', -70); X('than', 10 + 2 * S(t)); X('dau', -6, 0, 5 * S(t))
    else:  # đội giỏ đi vòng nhỏ
        gio(J['dau'], (0, .02, .30), 1.35, trong='#ee3b48'); T = viec
        def f(t):
            u = (t + seed * .5) % 1; tien = u; x, y = [a + (b - a) * tien for a, b in zip(T[0], T[1])]; g.location = (x, y, .02); b = S(t, 3); X('dui_p', -34 * b); X('dui_t', 34 * b); X('goi_p', 26 + 24 * max(0, S(t, 3, .27))); X('goi_t', 26 + 24 * max(0, S(t, 3, .77))); X('vai_p', -148, 16); X('khuyu_p', -34); X('vai_t', -34 * b, -8); X('khuyu_t', -30); X('than', 5, 0, -5 * b); J['hong'].location.z = .60 + .025 * math.cos(4 * math.pi * 3 * t); g.scale = [k * min(1, 12 * u, 12 * (1 - u)) + 1e-4] * 3
    DONG.append(f); return g
def bep_nuong(g):
    [da(g, (math.cos(a) * .52, math.sin(a) * .47, .06), .155, i + 20) for i, a in enumerate(np.linspace(0, 6.283, 11)[:-1])]; [coc(g, (math.cos(rad(a)) * .36, math.sin(rad(a)) * .36, .05), (-math.cos(rad(a)) * .38, -math.sin(rad(a)) * .36, .10), .075, M['go'][2], seed=a) for a in (15, 75, 140)]; ngon_lua(g, (0, 0, .20), .95, .15)
    for s in (-1, 1): coc(g, (s * .82, 0, 0), (s * .80, 0, 1.05), .065, M['go'][0]); coc(g, (s * .80, 0, .98), (s * .92, 0, 1.24), .045, M['go'][0]); coc(g, (s * .80, 0, .98), (s * .68, 0, 1.24), .045, M['go'][0])
    x = khop('xien', g, (0, 0, 1.12)); coc(x, (-1.15, 0, 0), (1.15, 0, 0), .035, M['go'][1]); dung(x, gop(.09, cau([-.10, 0, 0], [.34, .31, .29], '#b4532a'), cau([.24, .02, .02], [.26, .20, .18], '#c9653a'), cau([-.18, -.1, .10], [.16, .16, .14], '#d67a45')), [-.6, -.35, -.35], [.6, .35, .35], .026, 'vo'); [coc(x, (s * .42, 0, 0), (s * .66, .05, .12), .055, M['nga'], loai='xuong') for s in (-1, 1)]; DONG.append(lambda t: setattr(x, 'rotation_euler', (2 * math.pi * t, 0, 0))); KHOI.append(((1.25, -1.6, 1.5), .17, .5))
def tru_vat(g):
    """Cột vật tổ: chim, rùa, cá chồng lên nhau."""
    F = [ong([0, 0, 0], [0, 0, 2.5], .30, .25, M['go'][0]), hop([0, 0, .55], [.36, .33, .32], .12, M['go'][0]), hop([0, 0, 1.35], [.38, .34, .34], .14, PHE), hop([0, 0, 2.12], [.35, .33, .32], .13, '#e8583c'), ong([0, -.30, 2.10], [0, -.74, 1.98], .13, .02, '#ffc23c'), ong([0, -.28, 1.26], [0, -.5, 1.2], .15, .11, '#5db3f0')] + [ong([s * .3, 0, 2.1], [s * 1.0, .05, 2.42], .13, .05, '#ffc23c') for s in (-1, 1)] + [cau([s * .17, -.33, z], [.10, .05, .115], '#fff6e0') for s in (-1, 1) for z in (2.26, 1.50, .64)]
    if KIEU == 'dem': F += [ong([s * .04, -.37, z + .035], [s * .30, -.34, z + .15], .055, .045, m) for s in (-1, 1) for z, m in ((2.26, '#7a2418'), (1.50, '#1d4d86'), (.64, '#3a2218'))]  # mày dữ sụp xuống mắt
    f = gop([.04] * (len(F) - 1), *F); f = to(f, lambda P: ((np.min([np.hypot(np.abs(P[:, 0]) - .16, P[:, 2] - z + .01) for z in (2.26, 1.50, .64)], 0) < .050) * (P[:, 1] < -.3) * 1., '#24140f')); f = to(f, lambda P: ((np.abs(np.abs(P[:, 2] - .95) - .03) < .02) * 1. + (np.abs(P[:, 2] - 1.76) < .035), '#fff2d2')); dung(g, f, [-1.15, -.85, -.05], [1.15, .5, 2.66], .032, 'go'); [da(g, (math.cos(a) * .48, math.sin(a) * .45, .05), .19, i + 40) for i, a in enumerate(np.linspace(0, 6.28, 8)[:-1])]
KHOI_VAT = []
def khoi_(t):
    """Khói từng cụm tròn, lớn dần rồi tan."""
    while KHOI_VAT: o = KHOI_VAT.pop(); m = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(m)
    if KIEU == 'dem': return
    for (x, y, z), r, l in KHOI:
        q = []
        for i in range(6): u = (t + i / 6 + l) % 1; R = r * (.45 + 1.25 * u) * min(1, (1 - u) * 3.2); q.append(cau([x + .55 * u * u + .10 * S(u, 1, i * .37), y, z + 2.1 * u], [R, R, R * .92], '#ffffff' if KIEU == 'map' else '#fff8ea'))
        v = np.array([[x - .4, y - .7, z - .3], [x + 1.4, y + .7, z + 2.7]]); KHOI_VAT.append(_goc(*duc(gop(.10, *q), v[0], v[1], .062), 'long'))
def canh_trai():
    canh.MAU_THU[0] = PHE; dat_nen(); nuoc(); K = lambda x, y, z=0, k=1.: khop_x('k', None, (x, y, .02), z=z, k=k)
    dai_san(K(-.1, 1.75, 0, 1.10)); kho_san(K(-4.15, .55, 12, .98)); lan_ren(K(3.55, .65, -8, 1.02)); bep_nuong(K(1.15, -1.95, 8, .9)); tru_vat(K(-2.45, -1.75, 14, .92))
    for i, (x, y, k) in enumerate(((3.4, 6.0, 1.5), (5.2, 5.2, 1.3), (-6.5, 2.6, 1.35), (-5.3, 3.9, 1.45), (-3.3, 4.2, 1.30), (3.2, 3.9, 1.35), (4.6, 2.9, 1.15), (-6.9, .2, 1.15), (-1.0, 5.0, 1.45), (1.4, 5.0, 1.45), (-7.4, 4.8, 1.5))): cay(K(x, y, i * 50), i + 2, k)
    for i, (x, y, k, h) in enumerate(((-5.9, -1.3, 1.1, '#ff5f7a'), (-2.5, 2.4, 1., None), (2.75, 2.35, .9, '#ffd23c'), (-4.6, -2.7, .9, None), (4.35, -1.3, .85, '#ff5f7a'), (-6.7, -2.4, 1.0, None))): bui_cay(K(x, y, i * 70), i, k, h)
    [da(None, (x, y, r * .3), r, i + 80) for i, (x, y, r) in enumerate(((-5.4, -2.1, .34), (-5.0, -1.95, .2), (4.7, -2.0, .30), (4.75, 1.5, .32), (2.1, -3.0, .24)))]; [da(None, (x, y, -1.0), r, i + 95) for i, (x, y, r) in enumerate(((6.5, -2.9, .62), (7.2, -2.2, .38), (6.9, 1.6, .55), (-2.8, -5.7, .55), (1.0, -5.6, .42)))]
    # Rào cọc mép trước, để cổng ở giữa
    for ds in ([(-7.4, -3.55), (-5.4, -3.62), (-3.4, -3.60), (-1.15, -3.62)], [(.85, -3.55), (2.0, -3.25), (3.1, -2.95)]):
        ds = np.array(ds); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ds, axis=0), axis=1))]; r = RS(int(abs(ds[0, 0]) * 10))
        for i, s in enumerate(np.arange(0, L[-1], .31)): x, y = (np.interp(s, L, ds[:, j]) for j in (0, 1)); h = r.uniform(.72, .98); coc(None, (x, y, -.05), (x + r.normal() * .03, y, h), .125, M['go'][i % 2], .26, i)
        for z in (.30, .58): soi([(np.array([[np.interp(s, L, ds[:, 0]), np.interp(s, L, ds[:, 1]) - .14, z + .02 * math.sin(s * 9)] for s in np.linspace(0, L[-1] - .1, 40)]), [.038] * 40)], M['vai'], 'long')
    for s, x in ((-1, -.95), (1, .65)): coc(None, (x, -3.6, -.05), (x, -3.6, 1.65), .19, M['go'][1], 0, 7, (.55, .9), phang=True); nga(None, (x, -3.72, 1.45), 1.0, -.38, .13, 0, s)
    co_dam(); g = K(5.15, -3.2, -12, .95); [coc(g, (s * .95, 0, 0), (s * .90, 0, 1.55), .075, M['go'][0]) for s in (-1, 1)]; la_co(khop('ph', g, (-.98, 0, .02)), (0, 0, 0), 1.5, 1.72, 1.02, 1, .2, '#d8643c'); gio(g, (-.55, -.62, 0), 1.7, trong='#ffb52e', seed=5); gio(g, (.05, -.78, 0), 1.3, trong='#ee3b48', seed=6)
    nguoi_((3.35, -1.55, .02), -62, .80, 1, 'chat'); [khoi_go(None, a, b, .15, 3) for a, b in (((2.62, -1.85, .02), (2.62, -1.85, .34)), ((3.5, -2.65, .15), (4.3, -2.5, .15)), ((3.55, -2.35, .15), (4.35, -2.2, .15)), ((3.55, -2.5, .40), (4.3, -2.35, .40)))]
    nguoi_((.02, -1.62, .02), 72, .80, 2, 'nau'); nguoi_((-1.35, -3.0, .02), -4, .80, 3, 'canh'); nguoi_((-3.4, -1.0, .02), 78, .80, 0, ((-4.0, -1.05), (-1.6, -.72)))
    khoi_(0)
def co_dam():  # túm cỏ và hoa rải ngoài lối đi, đung đưa cả dải
    r = RS(8); q = r.uniform([-7.6, -3.5], [5.0, 4.6], (900, 2)); ok = (duong(*q.T) > .16) & (bo(*q.T) > .35) & (np.hypot(q[:, 0] + 4.15, q[:, 1] - .55) > 1.7) & (np.hypot(q[:, 0] / 2.7, (q[:, 1] - 1.55) / 1.9) > 1); q = q[ok][:120]
    for i in range(3): o = khop('co', None); [do_vat.co(o, 1, .05, (M['co'][2], M['co'][0], M['co'][1]), .30, int(i * 100 + j), (x, y), 0, .055, .45) for j, (x, y) in enumerate(q[i::3])]
    hoa(khop('h'), [tuple(p) for p in q[::6]], ('#ff7f9d', '#fff3dc', '#ffd23c'), .24, .115, 3)
# ---------- Dựng và hoàn thiện ----------
def doc(f):
    import OpenEXR; L = {}
    for p in OpenEXR.File(f, separate_channels=True).parts:
        for k, v in p.channels.items(): L['.'.join(k.split('.')[-2:])] = v.pixels.astype('f4')
    os.remove(f); return L
srgb = lambda m: np.where(m <= .0031308, m * 12.92, 1.055 * np.maximum(m, 1e-6) ** (1 / 2.4) - .055)
bam = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
def hoan(L, t):
    B = lambda n, ks='RGB': np.stack([L[f'{n}.{k}'] for k in ks], -1); A = L['Combined.A'][..., None].clip(0, 1); m = B('Combined'); h, w = A.shape[:2]; y, x = np.mgrid[:h, :w]
    if KIEU == 'net':
        c = B('Diffuse Color') if 'Diffuse Color.R' in L else B('DiffCol'); s = (B('Diffuse Direct') + B('Diffuse Indirect')) if 'Diffuse Direct.R' in L else (B('DiffDir') + B('DiffInd')); s = median_filter(s.mean(-1), 7); s = gaussian_filter(s, .7); e = B('Emission') if 'Emission.R' in L else B('Emit'); lx = bam(.62, .70, s)[..., None]; ly = bam(1.75, 1.95, s)[..., None]; g = srgb(c.clip(0, 1)); toi = g * [.56, .50, .70] + np.array([.03, .02, .07]); v = toi * (1 - lx) + g * lx; v = v * (1 - ly) + (g * [1.07, 1.05, .98] + .05) * ly; em = e.max(-1, keepdims=True); ee = srgb(e.clip(0, 1)); q = bam(.05, .2, em); v = v * (1 - q) + ee * q
        n = B('Normal', 'XYZ'); z = L.get('Depth.Z', L.get('Depth.V')).clip(0, 60); vien = 0
        for d in ((0, 1), (1, 0), (1, 1), (1, -1)): dn = 1 - (n * np.roll(n, d, (0, 1))).sum(-1); dz = np.abs(z - np.roll(z, d, (0, 1))); vien = np.maximum(vien, np.maximum(bam(.40, .75, dn) * .75, bam(.14, .30, dz))); 
        cg = np.abs(g - np.roll(g, (0, 1), (0, 1))).sum(-1) + np.abs(g - np.roll(g, (1, 0), (0, 1))).sum(-1); vien = np.maximum(vien, bam(.75, 1.3, cg) * .5); vien[:2] = vien[-2:] = 0; vien[:, :2] = vien[:, -2:] = 0; vien = gaussian_filter(np.maximum(vien, maximum_filter(vien * (vien > .6), 2)), .65).clip(0, 1)[..., None] * (1 - q * .7); v = v * (1 - vien) + np.array([.17, .09, .10]) * vien
        r = np.random.RandomState(3); giay = gaussian_filter(r.normal(size=(h, w)), 1.2); giay2 = gaussian_filter(r.normal(size=(h, w)), (3, 16)); v = v * (1 + giay[..., None] * .006 / giay.std() + giay2[..., None] / giay2.std() * .012); return (v.clip(0, 1) * 255 + .5).astype('u1')
    v = m / np.maximum(A, 1e-4)
    if KIEU == 'map':
        v = srgb(v.clip(0, 4)); v = v / (1 + .16 * np.clip(v - .75, 0, 9) * 2); l = v.mean(-1, keepdims=True); v = l + (v - l) * 1.20; v = v.clip(0, 1); v = v * .55 + v * v * (3 - 2 * v) * .45; s = np.clip(v.mean(-1) - .80, 0, 1); v = v + np.stack([gaussian_filter(s * v[..., i], 14) for i in range(3)], -1) * .8
        k = 1 - gaussian_filter(v.mean(-1), 2); v = v + (v - np.stack([gaussian_filter(v[..., i], 1.6) for i in range(3)], -1)) * .7
    else:
        v = srgb((v * 1.15).clip(0, 6)); v = v / (1 + .30 * np.clip(v - .7, 0, 9)); s = np.clip(v - .62, 0, 1.5); v = v + sum(np.stack([gaussian_filter(s[..., i], r) for i in range(3)], -1) * k for r, k in ((6, .5), (26, .8), (70, .9))); mu = np.clip((y / h - .15) * -2.2 + .55, 0, 1)[..., None] * .34 + .03; r = np.random.RandomState(5); so_ = gaussian_filter(np.tile(r.normal(size=(h // 8, w // 8)), (1, 1)), (7, 22), mode='wrap'); so_ = np.roll(so_, int(t * (w // 8)), 1); so_ = np.asarray(Image.fromarray((so_ / so_.std()).astype('f4')).resize((w, h), 3))[..., None]; k = np.clip(mu + .16 * so_ * np.clip(1.4 - y[..., None] / h, 0, 1), 0, .7); v = v * (1 - k) + np.array([.16, .30, .46]) * k
        for i in range(46):  # đom đóm và tàn lửa
            x0, y0, p, q = r.uniform(size=4); lua_ = i % 2; u = (t + p) % 1; px, py = ((.515 + (x0 - .5) * .12 + .03 * math.sin(6.28 * (u + q)) + .05 * u) * w, (.60 - .50 * u) * h) if lua_ else ((x0 + .012 * S(t, 1, p)) * w, (.15 + y0 * .8 + .02 * S(t, 1, q)) * h); a = (1 - u) if lua_ else .5 + .5 * S(t, 2, q); R = 2.0 if lua_ else 2.4; X0, Y0 = int(px), int(py)
            if 14 < X0 < w - 14 and 14 < Y0 < h - 14: yy, xx = np.mgrid[-14:15, -14:15]; dd = np.hypot(xx, yy); gg = (np.exp(-(dd / R) ** 2) * 1.1 + np.exp(-(dd / 7) ** 2) * .35) * max(0, a); v[Y0 - 14:Y0 + 15, X0 - 14:X0 + 15] += gg[..., None] * (np.array([1, .55, .18]) if lua_ else np.array([.75, 1, .35]))
    d = np.hypot((x / w - .5), (y / h - .5) * .9)[..., None]; v = v * (1 - (.5 if KIEU == 'map' else 1.0) * np.clip(d - .33, 0, 1)); return (v.clip(0, 1) * 255 + .5).astype('u1')
def main(ra, w=960, h=600, mau=12, khung=None):
    os.makedirs(ra, exist_ok=True); canh.moi(w, h, mau); s = bpy.context.scene; b = s.world.node_tree.nodes['Background']; canh_trai(); L_ = bpy.context.view_layer
    if KIEU == 'dem': b.inputs[0].default_value = (.13, .26, .62, 1); b.inputs[1].default_value = .34; canh.den((1.2, .45, 1.0), 4.2, (.40, .62, 1), 2); canh.den((-1, -.6, 1.4), .45, (.6, .7, 1), 25)
    elif KIEU == 'map': b.inputs[0].default_value = (.42, .62, 1, 1); b.inputs[1].default_value = .62; canh.den((-1.15, -.30, .98), 4.3, (1, .84, .58), 2); canh.den((1.2, 1.0, .7), 1.3, (.55, .8, 1), 20).data.use_shadow = False
    else: b.inputs[0].default_value = (1, 1, 1, 1); b.inputs[1].default_value = .45; canh.den((-1.15, -.28, 1.0), 6.6, (1, 1, 1), .5)
    canh.may(40, (-.15, .45, .55), 13.8); L_.use_pass_z = L_.use_pass_normal = L_.use_pass_diffuse_color = L_.use_pass_diffuse_direct = L_.use_pass_diffuse_indirect = L_.use_pass_emit = True; canh.bat_mat_na(); a, z = khung or (0, N)
    for i in range(a, z):
        if os.path.exists(f'{ra}/{i:02d}.jpg'): continue
        t = i / N; [f(t) for f in DONG]; khoi_(t); f = f'{ra}/{i:02d}.exr'; canh.xuat(f); Image.fromarray(hoan(doc(f), t)).save(f'{ra}/{i:02d}.jpg', quality=95)
if __name__ == '__main__': q = sys.argv; main(q[2], *map(int, q[3:6]), khung=tuple(map(int, q[6].split(':'))) if len(q) > 6 else None)
