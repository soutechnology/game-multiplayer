"""Công trình trong trại theo phong cách đêm lửa trại. Mỗi nhà ba cỡ, cỡ sau thêm đồ chứ không chỉ phóng to.
Mặt trước quay về -y. Lửa và cờ không nặn ở đây, chỉ ghi chỗ vào DIEM để game vẽ phần cử động."""
import os
os.environ['KIEU'] = 'dem'
import mau_trai as mt
from mau_trai import *
from cong_trinh import bia, binh, thu, tui, kho_xuong, giuong, la_lon, riu, gia_giao, nguoi_rom, bui_qua as _bui, tinh_the
from do_vat import DIEM
mt.NHUOM[0] = True
DIEM.setdefault('co', [])
soi_goc = canh.soi
def soi(ds, mau, loai, cha=None, p=(0, 0, 0), tron=2): return soi_goc(ds, 'phe' if mau == PHE else mau, loai, cha, p, tron)
mt.soi = do_vat.soi = soi
def ngon_lua(cha, p, k, lech=0): DIEM['lua'].append((cha, p, k * .9)); DIEM['khoi'].append((cha, (p[0], p[1], p[2] + .8 * k), k * .6)); sang(cha, (p[0], p[1], p[2] + .50 * k), k * k * 420, (1, .48, .16), .12)
def la_co(g, p, cao, rong, dai, s, lech=0, mau=PHE):
    khoi_go(g, p, (p[0], p[1], p[2] + cao), .065, 4); coc(g, (p[0] - s * .12, p[1], p[2] + cao - .1), (p[0] + s * (rong + .12), p[1], p[2] + cao - .06), .045, M['go'][1]); dung(g, cau([p[0], p[1], p[2] + cao + .1], [.10, .10, .13], M['nga']), [p[0] - .2, p[1] - .2, p[2] + cao - .1], [p[0] + .2, p[1] + .2, p[2] + cao + .3], .025, 'xuong')
    DIEM['co'].append((g, (p[0] + s * rong / 2, p[1] - .05, p[2] + cao - .08), rong))
mt.ngon_lua, mt.la_co = ngon_lua, la_co
def K(g, x, y, z=0, k=1.): return khop_x('k', g, (x, y, 0), z=z, k=k)
def duoc(g, x, y, k=.42, cao=.8): o = K(g, x, y, 0, cao); chan_duoc(o, (0, 0, 0)); ngon_lua(o, (0, 0, 1.02), k / cao)
def den_long(g, p, r=.11):
    """Đèn da treo, ánh sáng ấm và dịu."""
    dung(g, cau(list(p), [r, r, r * 1.2], '#ffa648'), [p[0] - r * 1.4, p[1] - r * 1.4, p[2] - r * 1.6], [p[0] + r * 1.4, p[1] + r * 1.4, p[2] + r * 1.6], r / 6, 'lua'); soi([(np.array([[p[0], p[1], p[2] + r], [p[0], p[1], p[2] + r + .22]]), [.012] * 2)], DAY, 'long', g); sang(g, (p[0], p[1] - r * 2.2, p[2] - r * .5), 24, (1, .56, .22), .08); DIEM['sang'].append((g, p, .55))
def san_dat(g, r, seed): dat(g, r, M['dat'][1], seed, .06, vien=M['co'][1])
def chan(g, ds, h, r=.10): [khoi_go(g, (x, y, 0), (x * .98, y, h), r, i, i % 2) for i, (x, y) in enumerate(ds)]
def go_dong(g, x, y, n, L=1.1, z0=.13, r=.12):
    k = 0
    for h in range(n):
        for i in range(n - h): coc(g, (x - L / 2, y + (i + h / 2) * r * 2.05, z0 + h * r * 1.78), (x + L / 2, y + (i + h / 2) * r * 2.05, z0 + h * r * 1.78), r, M['go'][(i + h) % 3], seed=k, thon=.95, phang=True); k += 1

def nha_chinh(g, c):
    k = (.60, .67, .74)[c - 1]; o = K(g, 0, .28, 0, k); r = RS(3)
    for i, a in enumerate(np.linspace(0, 6.283, 27)[:-1]): da(o, (math.cos(a) * 2.15, math.sin(a) * 1.45, .12), r.uniform(.24, .33), i)
    dung(o, lambda P: (np.maximum((np.hypot(P[:, 0] / 2.2, P[:, 1] / 1.5) - 1) * 1.4, np.abs(P[:, 2] - .10) - .16), np.broadcast_to(hx(M['dat'][1]), P.shape)), [-2.4, -1.7, -.1], [2.4, 1.7, .32], .05, 'da_tang')
    vach_go(o, 1.62, -.92, .2, 1.45, 15); [khoi_go(o, (s * 1.72, y, .2), (s * 1.82, y * 1.05, 1.62), .15, 3, 1) for s in (-1, 1) for y in (-.95, .9)]
    mai_cong(o, (0, 0, 1.28), 2.0, 1.62, 1.38, .17, seed=2)
    for s in (-1, 1): khoi_go(o, (s * .62, -1.95, .1), (s * .66, -1.95, 1.45), .13, 5)
    mai_cong(o, (0, -1.62, 1.28), .62, .92, .84, .18, z=90, seed=6, tang_=3, k=.9); cua(o, (0, -1.36, .22), .42, 1.02); [da(o, (x, -2.32, .02), .22, i + 60) for i, x in enumerate((-.30, .02, .34))]
    for s in (-1, 1): chan_duoc(o, (s * 1.28, -1.92, 0)); ngon_lua(o, (s * 1.28, -1.92, 1.02), .62)
    DIEM['khoi'].append((o, (.9, 1.0, 3.0), .8))
    if c > 1: q = khop('so', o, (0, -2.52, 1.93)); q.scale = [1.65] * 3; from_so(q); [nga(o, (s * .80, -2.22, .05), 1.75, -.42, .15, .1, s) for s in (-1, 1)]; [la_co(o, (s * 2.45, -.75, 0), 2.5, .72, 1.05, s) for s in (-1, 1)]
    if c > 2: tru_vat(K(g, -1.62, -1.35, 14, .50)); gio(g, (1.45, -1.35, .02), 1.2, trong='#ee3b48'); gio(g, (1.15, -1.60, .02), 1.0, trong='#ffb52e', seed=3); [den_long(o, (s * 1.25, -1.12, 1.30), .13) for s in (-1, 1)]
def rao(g, ds, cao=.85, r=.10, seed=1):
    ds = np.array(ds, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ds, axis=0), axis=1))]; q = RS(seed)
    for i, s in enumerate(np.arange(0, L[-1] + .01, r * 2.35)): x, y = (np.interp(s, L, ds[:, j]) for j in (0, 1)); coc(g, (x, y, -.05), (x + q.normal() * .02, y, cao * q.uniform(.88, 1.12)), r, M['go'][i % 2], .24, i)
    for z in (.36, .70): soi([(np.array([[np.interp(s, L, ds[:, 0]), np.interp(s, L, ds[:, 1]) - r * 1.15, z * cao + .015 * math.sin(s * 9)] for s in np.linspace(0, L[-1], 40)]), [.030] * 40)], M['vai'], 'long', g)
def tuong(g, c):
    san_dat(g, 1.5, 11); H = .80 + .12 * c
    for s in (-1, 1):
        rao(g, [(s * .66, -.10), (s * 1.3, -.02), (s * 1.95, .24)], H, .095, 4 + s); coc(g, (s * .50, -.14, -.05), (s * .50, -.14, H * 1.65), .14, M['go'][1], 0, 5, (.5, .88), phang=True); nga(g, (s * .50, -.20, H * 1.5), .75, -.30, .10, 0, s); duoc(g, s * .92, -.62, .40, .62)
        if c > 1: khoi_go(g, (s * 1.02, .55, 0), (s * .98, .52, 1.35), .07); khoi_go(g, (s * 1.62, .60, 0), (s * 1.58, .57, 1.35), .07); khoi_go(g, (s * 1.0, .20, 0), (s * 1.0, .20, 1.3), .07); khoi_go(g, (s * 1.62, .28, 0), (s * 1.6, .28, 1.3), .07); dung(g, hop([s * 1.3, .40, 1.30], [.44, .32, .05], .03, M['go'][0]), [s * 1.3 - .5, .02, 1.2], [s * 1.3 + .5, .78, 1.4], .03, 'go'); mai_cong(g, (s * 1.3, .40, 1.85), .42, .42, .42, .17, seed=3 + s, tang_=3, k=.55); [khoi_go(g, (s * 1.3 + x, .4 + y, 1.3), (s * 1.3 + x, .4 + y, 1.95), .04) for x in (-.33, .33) for y in (-.22, .22)]
        if c > 2: la_co(g, (s * 1.95, -.05, 0), 1.75, .46, .7, s); den_long(g, (s * 1.3, .0, 1.62), .09)
    coc(g, (-.78, -.16, H * 1.42), (.78, -.16, H * 1.42), .085, M['go'][0], day=(.17, .83)); q = khop('so', g, (0, -.30, H * 1.42 + .06)); q.scale = [.85 + .12 * c] * 3; from_so(q)
def ruong(g, c):
    san_dat(g, 1.45, 21)
    for i, (x, y, k, m) in enumerate(((-.95, .55, 1.0, '#ff5f7a'), (0, .95, 1.1, '#ffb52e'), (.95, .5, 1.0, '#ff5f7a'), (-1.12, -.42, .8, '#b27cf0'), (1.2, -.35, .75, '#ffb52e'))[:3 + (c > 1) + (c > 2)]): bui_cay(K(g, x, y, i * 70), i, k, m)
    gio(g, (.05, -.50, .04), 1.8, trong=('#ff4a5c', '#ffb52e')); gio(g, (.55, -.78, .04), 1.3, trong='#ff4a5c', seed=2); [nam(g, (x, y, .04), k, m, i) for i, (x, y, k, m) in enumerate(((-.50, -.72, 1.9, '#ff6a48'), (-.28, -.90, 1.3, '#ffa04a'), (-.70, -.92, 1.2, '#ff6a48')))]; duoc(g, -.62, -.12, .36, .62)
    if c > 1: gio(g, (-.05, -1.05, .04), 1.2, trong='#b27cf0', seed=4)
    if c > 2: chan(g, ((.30, -.05), (1.25, .05), (.30, .45), (1.25, .45)), 1.25, .06); mai_cong(g, (.78, .22, 1.12), .62, .48, .50, .17, seed=5, tang_=3, k=.6); [qua(g, [(.42 + .17 * i, -.02, 1.02 - .10 * j) for j in range(4)], .055, ('#ff4a5c', '#ffb52e', '#b27cf0')[i % 3]) for i in range(5)]; den_long(g, (.78, -.12, .86), .08)
def xuong_go(g, c):
    san_dat(g, 1.45, 31); cay(K(g, -.95, .85, 40), 3, .78); go_dong(g, .55, -.40, 1 + c, 1.25); coc(g, (-.55, -.55, -.02), (-.55, -.55, .36), .25, M['go'][0], phang=True); riu(g, (-.50, -.58, .34), 1.5, -28); [coc(g, (-1.05 + .17 * i, -.95 + .05 * i, .08), (-.85 + .17 * i, -1.2 + .05 * i, .08), .065, '#c99a68', seed=i) for i in range(3)]; duoc(g, -1.10, -.35, .38, .62)
    if c > 1: chan(g, ((-.10, .15), (1.25, .15), (-.10, 1.05), (1.25, 1.05)), 1.35, .08); mai_cong(g, (.58, .62, 1.25), .82, .72, .62, .17, seed=7, tang_=3, k=.7); go_dong(g, .58, .55, 2, 1.0)
    if c > 2: la_co(g, (1.52, -.05, 0), 1.75, .42, .62, 1); den_long(g, (.58, .02, .98), .10); coc(g, (1.30, -.85, -.02), (1.30, -.85, .30), .20, M['go'][0], phang=True)
def mo_da(g, c):
    san_dat(g, 1.45, 41); [da(g, p, r, i + 5) for i, (p, r) in enumerate((((-.60, .60, .42), .72), ((.40, .90, .45), .70), ((1.02, .35, .25), .45), ((-1.15, .05, .18), .34)))]; q = RS(3); [da(g, (q.uniform(-.2, 1.1), q.uniform(-.85, -.1), .08), q.uniform(.10, .19), i + 30) for i in range(7 + 3 * c)]
    o = khop_x('r', g, (-.60, -.62, .10), x=62, z=-40, k=1.6); riu(o, (0, 0, 0), 1); duoc(g, -1.05, -.62, .40, .62)
    if c > 1: gio(g, (.05, -1.0, .04), 1.5, trong=M['da'][0]); tr = (.30, -.02, 1.75); [khoi_go(g, p, tr, .07, i) for i, p in enumerate(((-.40, -.42, 0), (1.0, -.42, 0), (.30, .62, 0)))]; soi([(np.array([tr, (.30, -.02, 1.2), (.30, -.02, .85)]), [.020] * 3)], M['vai'], 'long', g); da(g, (.30, -.02, .66), .25, 12); soi([(np.array([[.30 + .24 * math.cos(a), -.02 + .03 * math.sin(a), .66 + .24 * math.sin(a)] for a in np.linspace(0, 6.4, 20)]), [.018] * 20)], M['vai'], 'long', g)
    if c > 2: la_co(g, (-1.45, .45, 0), 1.8, .42, .62, -1); da(g, (-.05, 1.15, .7), .75, 19); duoc(g, 1.32, -.40, .36, .62)
def quang(g, p, h, r, seed, nghieng=0):  # tinh thể đá lửa phát sáng cam ở ruột
    o = khop_x('tt', g, p, y=nghieng, z=seed * 47); a = np.linspace(0, 6.283, 7)[:-1] + .3; N_ = np.c_[np.cos(a), np.sin(a), 0 * a]
    def f(P): q = P @ N_.T - r * np.clip(1 - np.clip(P[:, 2:3] / h - .5, 0, 1) * 2., .02, 1) * (.8 + .2 * np.cos(a * 2)); i = q.argmax(1); v = np.clip((P[:, 2] / h - .30) * 2.0 + .5 * np.sin(i * 2.), 0, 1)[:, None]; return np.maximum(q.max(1) * .7, -P[:, 2] - .05), hx('#6b4fa0') * (.8 + .2 * (i % 3))[:, None] * (1 - v) + hx('#ff8b3d') * v
    dung(o, f, [-r * 1.4, -r * 1.4, -.06], [r * 1.4, r * 1.4, h * 1.05], max(.016, r * .1), 'tinh'); sang(o, (0, -r * 1.6, h * .7), 22 * h, (1, .45, .2), .1); DIEM['sang'].append((o, (0, 0, h * .75), h * .55))
canh.LOAI['tinh'] = (.25, 0, 1, 1, 0)
def mo_quang(g, c):
    san_dat(g, 1.45, 51); [da(g, (math.cos(a) * 1.02, math.sin(a) * .86 + .05, .08), .24 + .05 * math.sin(i * 5), i + 3) for i, a in enumerate(np.linspace(0, 6.283, 15)[:-1])]; dung(g, cau([0, .05, .06], [.90, .72, .04], '#241a30'), [-1, -.8, .0], [1, .9, .14], .03, 'da_tang')
    for i, (x, y, h, r, q) in enumerate(((-.50, .30, 1.05, .20, -8), (.28, .42, 1.45, .25, 5), (-.10, .02, .62, .15, 3), (.70, .08, .75, .16, 14), (-.95, .72, 1.3, .22, -10), (1.05, .70, 1.15, .20, 12))[:2 + c + (c > 2)]): quang(g, (x, y, .02), h, r, i + 1, q)
    o = khop_x('c', g, (.45, -.72, .12), x=66, z=48, k=1.6); riu(o, (0, 0, 0), 1); gio(g, (-.52, -1.02, .04), 1.4, trong='#ff8b3d'); duoc(g, 1.15, -.72, .36, .62)
    if c > 2: la_co(g, (-1.5, .1, 0), 1.75, .42, .62, -1)
def lan(g, k=1., n=5):
    """Lán che da căng sọc màu phe, giá giáo và khiên bên dưới."""
    o = K(g, 0, 0, 0, k); P4 = [(-1.15, -.75, 1.45), (1.15, -.75, 1.35), (1.1, .8, 2.0), (-1.1, .8, 2.1)]; [khoi_go(o, (x * 1.06, y * 1.06, 0), (x, y, z + .12), .10, i) for i, (x, y, z) in enumerate(P4)]; m = 30; u, w = np.meshgrid(np.linspace(0, 1, m), np.linspace(0, 1, m)); u, w = u.ravel(), w.ravel(); A = np.array(P4)
    Q = ((A[0] * (1 - u[:, None]) + A[1] * u[:, None]) * (1 - w[:, None]) + (A[3] * (1 - u[:, None]) + A[2] * u[:, None]) * w[:, None]); Q[:, :2] *= 1.16; Q[:, 1] += (.12 * np.sin(u * np.pi)) * (w < .5) * (1 - 2 * w); Q[:, 2] -= .30 * np.sin(np.pi * u) * np.sin(np.pi * w); i = np.arange(m * m).reshape(m, m); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()
    C = np.where((np.floor(u * 7) % 2 == 0)[:, None], hx(PHE), hx(M['vai'])); C[w < .05] = hx('#fff2d2'); luoi(Q, np.r_[np.c_[a, b, c], np.c_[a, c, d]], C.clip(0, 1), 'vai', o); den_long(o, (.55, -.72, 1.02), .11); return o
def trai_bo(g, c):
    san_dat(g, 1.45, 61); o = lan(K(g, -.10, .50), .92); gia_giao(o, (0, .30), 5, 0, 1.5); khien_(o, (-.66, -.40, .42), PHE); khien_(o, (.30, -.10, .42), '#e8a02c'); nguoi_rom(g, (.95, -.62), 1); duoc(g, -1.0, -.72, .40, .62)
    if c > 1: nguoi_rom(g, (.25, -.98), 2); la_co(g, (1.48, .10, 0), 1.8, .44, .65, 1)
    if c > 2: khien_(g, (-.45, -.90, .40), PHE); la_co(g, (-1.48, .10, 0), 1.8, .44, .65, -1); duoc(g, 1.42, -.92, .36, .55)
def khien_(g, p, m): o = khop_x('khien', g, p, x=-14); dung(o, to(cau([0, 0, 0], [.36, .09, .42], M['nga']), lambda P: ((np.hypot(P[:, 0], P[:, 2]) > .30) * 1. + ((np.hypot(P[:, 0], P[:, 2]) < .12) * 1.), m)), [-.42, -.16, -.5], [.42, .16, .5], .022, 'xuong')
def trai_cung(g, c):
    san_dat(g, 1.45, 71); bia(g, (.55, .30, 0), .62, -10); gia_giao(g, (-.80, .15), 4, 10, 1.4); [coc(g, (-1.0 + .12 * i, -.80, .06), (-.45 + .12 * i, -1.05, .06), .022, '#d9b27c', .06, i) for i in range(3)]; duoc(g, .02, -.40, .40, .62)
    if c > 1: bia(g, (-.30, 1.0, 0), .46, 8); gio(g, (.45, -.92, .04), 1.3, trong=M['da'][0]); la_co(g, (1.50, -.05, 0), 1.8, .44, .65, 1)
    if c > 2: chan(g, ((.72, .75), (1.42, .75), (.72, 1.35), (1.42, 1.35)), 1.45, .06); dung(g, hop([1.07, 1.05, 1.02], [.48, .42, .05], .03, M['go'][0]), [.5, .55, .9], [1.65, 1.55, 1.15], .03, 'go'); mai_cong(g, (1.07, 1.05, 1.50), .46, .48, .46, .17, seed=9, tang_=3, k=.55); den_long(g, (1.07, .56, 1.30), .08); bia(g, (1.05, -.75, 0), .34, -22)
def trai_ky(g, c):
    san_dat(g, 1.45, 81); a = np.linspace(rad(-60), rad(240), 17); q = [(math.cos(t) * 1.32, .08 + math.sin(t) * 1.20) for t in a]; [coc(g, (x, y, -.04), (x, y, .66), .075, M['go'][i % 2], .12, i) for i, (x, y) in enumerate(q)]; [soi([(np.array([[math.cos(t) * 1.32, .08 + math.sin(t) * 1.20 - .05, z + .02 * math.sin(t * 9)] for t in np.linspace(a[0], a[-1], 60)]), [.040] * 60)], M['go'][0], 'go', g) for z in (.26, .50)]
    thu(g, (-.15, .10, 0), 1.0, 60); gio(g, (.62, -.42, .04), 1.5, trong='#9fd06a'); duoc(g, -.98, -1.05, .38, .62)
    if c > 1: thu(g, (.55, .55, 0), .74, -40); la_co(g, (1.52, -.35, 0), 1.7, .42, .62, 1)
    if c > 2: chan(g, ((-1.05, .55), (.05, .55), (-1.05, 1.15), (.05, 1.15)), 1.25, .07); mai_cong(g, (-.50, .88, 1.15), .70, .56, .55, .17, seed=11, tang_=3, k=.62); den_long(g, (-.50, .42, .92), .09)
def benh_xa(g, c):
    san_dat(g, 1.45, 91); o = K(g, -.15, .35, 0, .74); r = 1.0; c1, c2, c3 = (hx(q) for q in ('#5f9a63', '#3f7350', '#8cc07a'))
    dung(o, lambda P: (np.maximum(np.hypot(P[:, 0], P[:, 1]) - 1.12 - .03 * np.sin(np.arctan2(P[:, 1], P[:, 0]) * 22), np.abs(P[:, 2] - .55) - .60) * .8, hx(M['go'][0]) * (.85 + .25 * np.sin(np.arctan2(P[:, 1], P[:, 0]) * 22))[:, None]), [-1.25, -1.25, -.1], [1.25, 1.25, 1.2], .04, 'go')
    def non(P):  # mái lá xanh xếp lớp, viền răng lá
        a = np.arctan2(P[:, 1], P[:, 0]); R = np.hypot(P[:, 0], P[:, 1]); z = P[:, 2]; t = np.clip((z - .95) / 1.75, -.25, 1.05); s = t * 4 + .22 * np.abs(np.sin(a * 8)) ; b = s - np.floor(s); la = np.abs(np.sin(a * 8 + np.floor(s) * 1.57)); be = 1.62 * np.clip(1 - t, 0, 1) ** .85 + .05 + .17 * (1 - b) ** 1.6 + .03 * la; q = np.clip(b + .35 * la, 0, 1)[:, None]; C = c2 * (1 - q) + c1 * q; C = np.where((b < .10)[:, None], c3, C); return np.maximum((R - be) * .55, np.maximum(.82 - z, z - 2.68)), C
    dung(o, non, [-2.0, -2.0, .7], [2.0, 2.0, 2.75], .040, 'vai'); nga(o, (-.02, 0, 2.55), .5, .25, .07); cua(o, (0, -1.10, .08), .34, .82); soi([(np.array([[math.cos(a) * .16, math.sin(a) * .16, 2.55 + a * .008] for a in np.linspace(0, 25, 70)]), [.05] * 70)], PHE, 'vai', o)
    q = K(g, .95, -.62, 0, .85); [da(q, (math.cos(a) * .34, math.sin(a) * .32, .05), .11, i + 9) for i, a in enumerate(np.linspace(0, 6.283, 8)[:-1])]; ngon_lua(q, (0, -.08, .08), .42); dung(q, khoet(.03, cau([0, 0, .52], [.30, .30, .24], M['da'][1]), cau([0, 0, .70], [.24, .24, .16], '#7fe08a')), [-.36, -.36, .25], [.36, .36, .74], .026, 'da_tang'); hoa(g, [(-1.1, -.75), (-.9, -.95), (-.65, -.85)], ('#ff9fc4', '#fff3dc'), .30, .10)
    if c > 1: giuong(g, (-1.0, -.55), 24); [soi([(np.array([[x, -.02, 1.02], [x + .01, -.03, .78]]), [.012] * 2)], DAY, 'long', g) or phien(np.tile([x, -.03, .82], (3, 1)), [[-.4, 0, -1], [0, -.2, -1], [.4, 0, -1]], np.tile([0, -1., 0], (3, 1)), .32, .10, np.tile(hx(('#8cc07a', '#ff9fc4')[i % 2]), (3, 1)), 'vai', .1, .1, g) for i, x in enumerate((.90, 1.10, 1.30))]; [khoi_go(g, (x, 0, 0), (x, 0, 1.12), .05) for x in (.76, 1.46)]; coc(g, (.66, 0, 1.03), (1.56, 0, 1.03), .04, M['go'][0])
    if c > 2: giuong(g, (.10, -1.08), -70); la_co(g, (-1.52, .35, 0), 1.75, .42, .62, -1); den_long(g, (-.75, -.72, 1.02), .10); khoi_go(g, (-.75, -.70, 0), (-.75, -.70, 1.36), .05)
def kho(g, c):
    san_dat(g, 1.45, 101); kho_san(K(g, -.12, .28, 12, (.72, .78, .84)[c - 1])); duoc(g, -1.10, -.72, .38, .62)
    if c > 1: binh(g, (1.15, -.42), 1.5, '#b9704a'); binh(g, (1.38, -.05), 1.2, '#a8603e'); tui(g, (-1.25, -.05), 1.3)
    if c > 2: tui(g, (-.62, -1.08), 1.3); la_co(g, (1.52, .45, 0), 1.9, .44, .65, 1); den_long(g, (1.0, -.88, .95), .09); khoi_go(g, (1.0, -.86, 0), (1.0, -.86, 1.28), .05)
def hoc_vien(g, c):
    san_dat(g, 1.45, 111); tru_vat(K(g, 0, .62, 0, .74)); [(da(g, (math.cos(a) * 1.12, .1 + math.sin(a) * 1.0, .30), .24, i + 3), da(g, (math.cos(a) * 1.12, .1 + math.sin(a) * 1.0, .62), .17, i + 13)) for i, a in enumerate((rad(150), rad(30), rad(195), rad(345)))]
    q = K(g, 0, -.55, 0, .62); [da(q, (math.cos(a) * .52, math.sin(a) * .47, .06), .155, i + 20) for i, a in enumerate(np.linspace(0, 6.283, 11)[:-1])]; [coc(q, (math.cos(rad(a)) * .36, math.sin(rad(a)) * .36, .05), (-math.cos(rad(a)) * .38, -math.sin(rad(a)) * .36, .10), .075, M['go'][2], seed=a) for a in (15, 75, 140)]; ngon_lua(q, (0, 0, .16), .92)
    if c > 1: [(chan(g, ((s * .78, .85), (s * 1.42, .85), (s * .78, 1.35), (s * 1.42, 1.35)), 1.3, .06), mai_cong(g, (s * 1.1, 1.1, 1.22), .46, .46, .46, .17, seed=8 + s, tang_=3, k=.55), den_long(g, (s * 1.1, .72, .95), .08)) for s in (-1, 1)]
    for a in (212, 328): t = rad(a + 90); u = np.array([math.cos(t), math.sin(t), 0]) * .40; p = np.array([math.cos(rad(a)) * 1.08, -.05 + math.sin(rad(a)) * 1.02, .13]); coc(g, p - u, p + u, .13, M['go'][0], seed=a, phang=True)
    if c > 2: [la_co(g, (s * 1.55, -.15, 0), 1.75, .42, .62, s) for s in (-1, 1)]
def nha_lien_minh(g, c):
    san_dat(g, 1.5, 121); chan(g, ((-1.05, -.05), (1.05, -.05), (-1.05, .95), (1.05, .95)), 1.32, .11); vach_go(g, .95, .92, .0, 1.25, 11, .085); mai_cong(g, (0, .45, 1.22), 1.22, .92, .95, .17, seed=13, k=.8); [den_long(g, (s * .55, -.12, 1.02), .10) for s in (-1, 1)]
    q = K(g, 0, -.72, 0, .85); [da(q, (math.cos(a) * .52, math.sin(a) * .47, .06), .155, i + 20) for i, a in enumerate(np.linspace(0, 6.283, 11)[:-1])]; [coc(q, (math.cos(rad(a)) * .36, math.sin(rad(a)) * .36, .05), (-math.cos(rad(a)) * .38, -math.sin(rad(a)) * .36, .10), .075, M['go'][2], seed=a) for a in (15, 75, 140)]; ngon_lua(q, (0, 0, .18), .92)
    for i, (x, m) in enumerate(zip((-.78, -.39, 0, .39, .78), ('#3fa065', '#7d5fc7', '#2b8fd0', '#dd4668', '#e0a01f'))): dung(khop('p', g, (x, -.42, 1.16)), lambda P, m=m: (np.maximum.reduce([np.abs(P[:, 0]) - .15, np.abs(P[:, 1]) - .02, P[:, 2], -P[:, 2] - .42 + .25 * np.abs(P[:, 0])]) * .7, np.where((np.hypot(P[:, 0], P[:, 2] + .2) < .06)[:, None], hx('#fff2d2'), hx(m) * .999 + [.0005, 0, .001])), [-.2, -.06, -.48], [.2, .06, .05], .018, 'vai')
    coc(g, (-1.02, -.42, 1.16), (1.02, -.42, 1.16), .04, M['go'][1]); [coc(g, (s * 1.25 - .0, -.95, .13), (s * .85, -1.30, .13), .13, M['go'][0], phang=True) for s in (-1, 1)]
def dai_tuong(g, c):
    san_dat(g, 1.45, 131); [da(g, (math.cos(a) * 1.0, .15 + math.sin(a) * .78, .10), .26, i + 50) for i, a in enumerate(np.linspace(0, 6.283, 14)[:-1])]; dung(g, lambda P: (np.maximum((np.hypot(P[:, 0], (P[:, 1] - .15) / .8) - 1.0), np.abs(P[:, 2] - .12) - .12) * .8, np.broadcast_to(hx(M['da'][1]), P.shape)), [-1.15, -.8, -.05], [1.15, 1.1, .32], .04, 'da_tang')
    def f(P): x, y, z = P.T; w = .56 - .025 * z; dinh = 2.12 - .75 * (x / .56) ** 2; d = np.maximum.reduce([np.abs(x) - w, np.abs(y) - .18, (z - dinh) * .7, -z]) - .03; r = np.hypot(x, z - 1.58); a = np.arctan2(z - 1.58, x); xo = (np.abs(((r / .085 - a / 6.283) % 1) - .5) < .17) & (r < .27); va = (np.abs(((z - .32) / .26) % 1 - .5) < .11) & (z > .34) & (z < 1.25) & (np.abs(x) < .36 - .08 * np.sin(np.floor((z - .32) / .26) * 5)); k = ((xo | va) & (y < 0)) * 1.; return d + .022 * k, hx(M['da'][0]) * (1 + .10 * nhieu(P, 4, 3))[:, None] * (1 - k[:, None]) + hx('#5cf0dc') * k[:, None]
    dung(khop('bia', g, (0, .30, .22)), f, [-.70, -.28, -.05], [.70, .28, 2.2], .018, 'khac'); DIEM['sang'].append((g, (0, .1, 1.8), .8)); sang(g, (0, -.55, 1.4), 90, (.25, 1, .88), .2); [nga(g, (s * .92, -.05, .2), 1.5, -.35, .13, .05, s) for s in (-1, 1)]; [duoc(g, s * 1.18, -.72, .40, .62) for s in (-1, 1)]; hoa(g, [(-.35, -.78), (-.12, -.86), (.12, -.82), (.35, -.76), (.0, -1.0)], ('#ff9fc4', '#ffd45a', '#fff3dc'), .22, .10)
canh.LOAI['khac'] = (.7, .4, 14, 1, 0)
NHA = {k: globals()[k] for k in ('nha_chinh', 'tuong', 'ruong', 'xuong_go', 'mo_da', 'mo_quang', 'trai_bo', 'trai_cung', 'trai_ky', 'benh_xa', 'kho', 'hoc_vien', 'nha_lien_minh', 'dai_tuong')}
MOT_CO = {'nha_lien_minh', 'dai_tuong'}
