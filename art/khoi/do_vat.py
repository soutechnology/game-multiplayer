"""Đồ nghề chung để dựng công trình và cảnh vật: lá, cỏ, cọc, đá, lều da, mái rạ, lửa."""
import math
import numpy as np
import bpy
import canh
from canh import khop, luoi, soi
from hinh_khoi import hx, ong, hop, cau, vong, gop, khoet, gon, to, duc, nhieu, quay
from nhan_vat import GO, XUONG, DAY, LONG, DATHU, DATHU2, mau_phe
rad = math.radians
RS = np.random.RandomState
RA, RA2, LA, LA2, LA3, DATHEP = '#d9b45e', '#b98a3e', '#5b9a58', '#8dbb5a', '#3f7f55', '#8f8799'
DIEM = {'lua': [], 'khoi': [], 'sang': []}  # chỗ có lửa, khói, đốm sáng: (x, y, z, cỡ), để game vẽ phần cử động
CO_LUA = [True]  # False: không nặn ngọn lửa, vì trong game lửa được vẽ sống

def dung(cha, f, lo, hi, step, loai, p=(0, 0, 0)): return luoi(*duc(f, lo, hi, step), loai, cha, p)
def khop_x(ten, cha, p=(0, 0, 0), x=0, y=0, z=0, k=1.):
    o = khop(ten, cha, p); o.rotation_euler = (rad(x), rad(y), rad(z)); o.scale = [k] * 3; return o
def sang(cha, p, manh=40, mau=(1, .55, .2), co=.12):
    l = bpy.data.lights.new('d', 'POINT'); l.energy = manh; l.color = mau; l.shadow_soft_size = co
    o = bpy.data.objects.new('d', l); bpy.context.collection.objects.link(o); o.parent = cha; o.location = p; return o

def phien(goc, huong, phap, dai, rong, mau, loai='vai', cong=.25, gap=.0, cha=None, doan=4, nhon=1.):
    """Nhiều phiến dài thuôn (lá, ngọn cỏ, rơm, lông chim) gộp thành một lưới.
    goc, huong, phap: (n,3). dai, rong: số hoặc (n). mau: (n,3) tuyến tính. cong: độ võng theo pháp tuyến âm."""
    goc = np.asarray(goc, float); n = len(goc); huong = np.asarray(huong, float); huong = huong / np.linalg.norm(huong, axis=1, keepdims=True)
    phap = np.asarray(phap, float); phap = phap - huong * (phap * huong).sum(1, keepdims=True); phap /= np.linalg.norm(phap, axis=1, keepdims=True) + 1e-9
    ngang = np.cross(huong, phap); dai = np.broadcast_to(dai, n)[:, None]; rong = np.broadcast_to(rong, n)[:, None]; V, C = [], []
    for i in range(doan + 1):
        t = i / doan; w = (math.sin(math.pi * min(1, .12 + t * .88) ** (.62 * nhon)) if i < doan else 0) * .5 + (.02 if i < doan else 0); giua = goc + huong * dai * t - phap * dai * cong * t * t
        for s in (-1, 0, 1): V.append(giua + ngang * rong * w * s + phap * rong * gap * (s == 0)); C.append(mau * (.72 + .36 * t) * (.86 if s == 0 else 1))
    V = np.stack(V, 1).reshape(-1, 3); C = np.stack(C, 1).reshape(-1, 3).clip(0, 1); k = 3 * (doan + 1); T = []
    for i in range(doan):
        for j in (0, 1): a = i * 3 + j; T += [[a, a + 1, a + 4], [a, a + 4, a + 3]]
    T = (np.array(T)[None] + (np.arange(n) * k)[:, None, None]).reshape(-1, 3)
    return luoi(V, T, C, loai, cha)
def pha(ds, n, g, lech=.12):
    """n màu chọn ngẫu nhiên trong bảng ds, đậm nhạt xê dịch."""
    m = np.array([hx(c) for c in ds]); return m[g.randint(0, len(ds), n)] * g.uniform(1 - lech * 2, 1 + lech, (n, 1))
def tan(cha, cum, n, mau, dai=.17, rong=.10, seed=0, xoe=.75, loai='vai', ru=.35):
    """Tán lá: cum là các khối cầu [(x,y,z,r) hoặc (x,y,z,rx,ry,rz)], lá mọc quanh mặt khối. Nền khối tô tối để không lộ khe."""
    g = RS(seed); K = [(np.array(c[:3], float), np.array(c[3:] if len(c) > 4 else [c[3]] * 3, float)) for c in cum]; dt = np.array([r.prod() ** (2 / 3) for _, r in K]); toi = hx(mau[-1]) * .45
    f = gop(.04, *[cau(p, r * .82, toi) for p, r in K]); lo = np.min([p - r for p, r in K], 0) - .05; hi = np.max([p + r for p, r in K], 0) + .05
    dung(cha, f, lo, hi, max(.03, (hi - lo).max() / 40), 'vai')
    G, H, P = [], [], []
    for (p, r), k in zip(K, np.round(n * dt / dt.sum()).astype(int)):
        u = g.normal(size=(k, 3)); u[:, 2] += .25; u /= np.linalg.norm(u, axis=1, keepdims=True); G.append(p + u * r * g.uniform(.78, .98, (k, 1)))
        t = np.cross(u, g.normal(size=(k, 3))); t /= np.linalg.norm(t, axis=1, keepdims=True); H.append(u * (1 - xoe) + t * xoe * .8 + [0, 0, -ru]); P.append(u)
    G, H, P = map(np.concatenate, (G, H, P)); k = len(G); cao = ((G[:, 2] - lo[2]) / (hi[2] - lo[2]))[:, None]
    phien(G, H, P, dai * g.uniform(.75, 1.2, k), rong * g.uniform(.8, 1.15, k), pha(mau, k, g) * (.62 + .55 * cao), loai, .3, .0, cha)
def co(cha, n, R0, mau=(LA2, LA, '#a9c767'), cao=.22, seed=0, tam=(0, 0), trong=0., rong=.030, xoe=.55):
    """Cỏ mọc từng túm trong vành R0*trong..R0."""
    g = RS(seed); a = g.uniform(0, 6.283, n); r = R0 * np.sqrt(g.uniform(trong ** 2, 1, n)); m = 9; goc = np.repeat(np.c_[tam[0] + np.cos(a) * r, tam[1] + np.sin(a) * r, 0 * a], m, 0); k = len(goc)
    b = g.uniform(0, 6.283, k); h = np.c_[np.cos(b) * xoe, np.sin(b) * xoe, np.ones(k)]; phien(goc + np.c_[np.cos(b), np.sin(b), 0 * b] * .02, h, np.c_[-np.cos(b), -np.sin(b), .3 + 0 * b], cao * g.uniform(.5, 1.15, k), rong, pha(mau, k, g), 'vai', -.35, 0, cha, 4, .6)
def hoa(cha, ds, mau, cao=.2, k=.05, seed=0):
    g = RS(seed)
    for i, (x, y) in enumerate(ds):
        h = cao * g.uniform(.7, 1.2); soi([(np.array([[x, y, 0], [x + .02, y, h * .6], [x + .03 * g.normal(), y - .02, h]]), [.008, .007, .006])], LA, 'vai', cha); a = np.linspace(0, 6.283, 6)[:-1] + g.uniform(0, 1); d = np.c_[np.cos(a), np.sin(a), .35 + 0 * a]
        phien(np.tile([x + .01, y - .02, h], (5, 1)), d, np.tile([0, 0, 1.], (5, 1)), k, k * .9, np.tile(hx(mau[i % len(mau)]), (5, 1)), 'vai', .1, 0, cha, 3); dung(cha, cau([x + .01, y - .02, h + .008], k * .25, '#ffd45a'), [x - .05, y - .08, h - .04], [x + .07, y + .04, h + .05], .008, 'vai')

def dat(cha, r, mau='#b39a6c', seed=1, day=.09, bop=1., vien=None):
    """Nền đất nện: gò thấp, mép lởm chởm, kèm sỏi quanh mép."""
    def f(P):
        n = nhieu(P * [1, 1, 0], 2.2, seed); R = np.hypot(P[:, 0], P[:, 1] / bop) / (r * (1 + .12 * n)); d = np.maximum(P[:, 2] - day * np.sqrt(np.clip(1 - R ** 4, 0, 1)) - .012 * nhieu(P, 9, seed + 1), (R - 1) * r * .6)
        c = hx(mau) * (1 + .22 * nhieu(P, 7, seed + 2) + .10 * nhieu(P, 24, seed + 3))[:, None]; k = np.clip((R - .72) * 3 + .6 * n, 0, 1)[:, None] * .75; return d, (c * (1 - k) + hx(vien or '#8fa35a') * k).clip(0, 1)
    dung(cha, f, [-r * 1.25, -r * 1.25 * bop, -.05], [r * 1.25, r * 1.25 * bop, day + .06], r / 48, 'da_tang')
    g = RS(seed + 7); [tang(cha, (math.cos(a) * r * k, math.sin(a) * r * k * bop, .03), g.uniform(.035, .075), seed + i, '#aaa19a') for i, (a, k) in enumerate(zip(g.uniform(0, 6.28, 11), g.uniform(.8, 1.05, 11)))]
def tang(cha, p, r, seed=0, mau=DATHEP, bet=.7, goc=None):
    """Tảng đá đẽo mặt phẳng, có mặt sáng mặt tối."""
    g = RS(seed); N = g.normal(size=(13, 3)); N /= np.linalg.norm(N, axis=1, keepdims=True); K = g.uniform(.72, 1, 13)
    def f(P):
        Q = P / [1, .92, bet]; q = Q @ N.T - K * r; d = q.max(1); i = q.argmax(1); return d * .8, hx(mau) * (g0[i] * (1 + .10 * nhieu(P, 9 / r * .3, seed)))[:, None]
    g0 = g.uniform(.82, 1.14, 13); o = khop_x('tang', cha, p, z=goc if goc is not None else g.uniform(0, 360)); dung(o, gon(f, r * .025, 5 / r * .4, seed), [-r * 1.25] * 2 + [-r], [r * 1.25] * 2 + [r], r / 15, 'da_tang'); return o
def coc(cha, a, b, r, mau=GO, nhon=0., seed=0, day=(), loai='go', thon=.85, phang=False):
    """Khúc gỗ tròn từ a tới b, có đầu nhọn và các vòng dây buộc ở phần day (0..1)."""
    a, b = np.array(a, float), np.array(b, float); d = b - a; L = np.linalg.norm(d); from_z = khop('coc', cha, a)
    from mathutils import Vector
    from_z.rotation_euler = Vector(d).to_track_quat('Z', 'Y').to_euler(); s = max(.008, r * .22); f = ong([0, 0, 0], [0, 0, L - nhon], r, r * thon, mau)
    if phang: f0 = f; f = lambda P: (np.maximum(f0(P)[0], np.abs(P[:, 2] - L / 2) - L / 2 - .02 * r), f0(P)[1])
    if nhon: f = gop(.01, f, ong([0, 0, L - nhon], [0, 0, L], r * thon, .004, '#e3c39a'))
    f = to(f, lambda P: (np.clip((np.abs(P[:, 2] - L / 2) - L / 2) * 60 + 1, 0, 1) * (nhon == 0) * (.8 if not phang else .8 + .2 * np.sin(np.hypot(P[:, 0], P[:, 1]) / r * 17)), '#e0b98a')); dung(from_z, gon(f, r * .09, 1.3 / r * .5, seed, .16), [-r * 1.5, -r * 1.5, -r * 1.2], [r * 1.5, r * 1.5, L + r * 1.2], s, loai)
    for t in day: soi([(np.array([[math.cos(u) * r * 1.06, math.sin(u) * r * 1.06, L * t + (u - 9) * r * .055] for u in np.linspace(0, 19, 60)]), [r * .15] * 60)], DAY, 'long', from_z)
    return from_z
def lua(cha, p, k=1., khoi=True, manh=None):
    DIEM['lua'].append((cha, p, k)); khoi and DIEM['khoi'].append((cha, (p[0], p[1], p[2] + .5 * k), k)); sang(cha, (p[0], p[1], p[2] + .28 * k), manh or 26 * k * k)
    if not CO_LUA[0]: return
    o = khop('l', cha, p); o.scale = [k] * 3; f = gop([.05, .04, .04], ong([0, 0, .02], [.02, 0, .22], .11, .07, '#ff7a24'), ong([.02, 0, .22], [-.02, .01, .46], .07, .004, '#ff5a1c'), ong([-.06, 0, .06], [-.13, -.01, .30], .055, .004, '#ff7a24'), ong([.07, .02, .06], [.14, .02, .27], .05, .004, '#ff7a24'))
    dung(o, to(f, lambda P: (np.clip(1.25 - np.hypot(np.hypot(P[:, 0], P[:, 1] + .06) / .09, (P[:, 2] - .10) / .16), 0, 1), '#ffe27a')), [-.22, -.16, -.1], [.22, .16, .5], .011, 'lua')
def bep(cha, p, k=1., da=9, manh=None):
    """Bếp lửa: vòng đá, củi bắt chéo, lửa."""
    o = khop('bep', cha, p); o.scale = [k] * 3
    for i, a in enumerate(np.linspace(0, 6.28, da + 1)[:-1]): tang(o, (math.cos(a) * .27, math.sin(a) * .25, .05), .085, i + 30, '#8a8290')
    for a in (10, 70, 130): coc(o, (math.cos(rad(a)) * .2, math.sin(rad(a)) * .2, .05), (-math.cos(rad(a)) * .16, -math.sin(rad(a)) * .16, .15), .042, '#5b3a30', seed=a)
    lua(cha, (p[0], p[1], p[2] + .09 * k), 1.15 * k, manh=manh)
def duoc(cha, p, cao=.7, k=.5):
    """Đuốc cắm đất."""
    coc(cha, p, (p[0], p[1], p[2] + cao), .042, GO, day=(.86,)); dung(cha, ong([p[0], p[1], p[2] + cao - .05], [p[0], p[1], p[2] + cao + .05], .055, .075, '#4a2f28'), [p[0] - .1, p[1] - .1, p[2] + cao - .15], [p[0] + .1, p[1] + .1, p[2] + cao + .15], .014, 'go'); lua(cha, (p[0], p[1], p[2] + cao + .06), k, False, 7)

def leu(cha, p, R, H, seed=0, mau=('#c98a5a', '#b87848', '#d79c6a', '#a96a40'), cua=0., cua_cao=.62, dai=None, mu=1.7, cot=5, vien='phe', ngoai=.24):
    """Lều da thú khâu từng tấm: khung cong, đường chỉ sáng, cửa có ánh lửa bên trong, cọc chìa trên đỉnh."""
    o = khop_x('leu', cha, p, z=cua); g = RS(seed); m = [hx(c) for c in mau]; NT, NB = 9, 3; bang = np.array([[m[g.randint(len(m))] * g.uniform(.88, 1.1) for _ in range(NB + 1)] for _ in range(NT)])
    def rz(z): return R * np.clip(1 - np.clip(z / H, 0, 1) ** mu, 0, 1) ** .62 + .05 * R
    def f(P):
        a = np.arctan2(P[:, 1], P[:, 0]); r = np.hypot(P[:, 0], P[:, 1]); z = P[:, 2]; u = (a / 6.2832 + .5) * NT + .25 * np.sin(z / H * 5 + seed); i = np.floor(u).astype(int) % NT; fu = u - np.floor(u); w = z / H * NB + .22 * np.sin(a * 3 + seed); j = np.clip(np.floor(w).astype(int), 0, NB); fw = w - np.floor(w)
        go = np.sin(fu * math.pi); d = (r - rz(z) - .035 * R * (1 - go) + .025 * R * go * np.clip(1 - z / H, 0, 1)) * .62; d = np.maximum(d, np.maximum(-z, z - H)); c = bang[i, j]
        chi = np.minimum(fu, 1 - fu) * 6.28 * np.maximum(r, .05) / NT; chi2 = np.minimum(fw, 1 - fw) * H / NB; k = np.clip(1 - np.minimum(chi, chi2) / (.022 * R + .008), 0, 1)[:, None]; mui = (np.sin((z * 1.0 + a * r) / (.018 * R + .006)) > -.2)[:, None]; c = c * (1 - .42 * k) + hx('#f3deb4') * (.42 * k * 1.6 * mui)
        c = c * (.62 + .45 * np.clip(z / H * 1.6, 0, 1))[:, None]
        if vien: b = (np.abs(z - H * .30) < H * .055)[:, None] * 1.; hv = (np.abs(np.abs(z - H * .30) - H * .055) < .012 * H)[:, None]; c = np.where(b > 0, mau_phe() if vien == 'phe' else hx(vien), c); c = np.where(hv, hx('#fbf0d8'), c)
        return d - .010 * nhieu(P, 7 / R, seed), c
    cx = R * .34; ch = H * cua_cao; khung = gop(.02, hop([0, -R, ch * .3], [cx, R * .75, ch * .34], .03, '#33201c'), cau([0, -R, ch * .62], [cx, R * .75, ch * .36], '#33201c'))
    dung(o, khoet(.02, f, khung, '#3a231d'), [-R * 1.2, -R * 1.2, -.02], [R * 1.2, R * 1.2, H * 1.02], max(.016, R / 44), 'dathu')
    dung(o, cau([0, -R * .30, ch * .40], [cx * 1.15, .03, ch * .62], '#e8792c'), [-cx * 1.3, -R * .30 - .06, -.05], [cx * 1.3, -R * .30 + .06, ch * 1.1], .02, 'lua'); sang(o, (0, -R * .7, ch * .35), 5 * R * R + 1.5)
    t = np.linspace(-1, 1, 25); vm = np.c_[t * cx * 1.04 * np.clip(1.6 - np.abs(t) * .6, 0, 1), 0 * t, ch * (1 - np.abs(t) ** 3.2) * .99]; vm[:, 1] = -np.array([math.sqrt(max(.01, float(rz(z)) ** 2 - x * x)) for x, _, z in vm]) - .015; soi([(vm, [.030 * R + .012] * 25)], XUONG, 'xuong', o)
    for i in range(cot): a = i / cot * 6.283 + .4; q = np.array([math.cos(a), math.sin(a), 0]); coc(o, q * R * .16 + [0, 0, H * .90], q * R * .30 + [0, 0, H * 1.22 + .05 * g.normal()], .028 * R + .010, GO, .05, seed + i)
    soi([(np.array([[math.cos(u) * R * .20, math.sin(u) * R * .20, H * .95 + u * .004] for u in np.linspace(0, 25, 70)]), [.018 * R + .005] * 70)], DAY, 'long', o)
    if ngoai: DIEM['khoi'].append((o, (0, 0, H * 1.12), .8 * R))
    return o
def nga(cha, p, cao, cong=.4, r=.07, y=0., g=1):
    """Ngà cong vểnh vào trong."""
    t = np.linspace(0, 1, 13); q = np.c_[g * cong * np.sin(t * 2.5) * (1 - .25 * t), y * t, cao * t]; dung(khop('nga', cha, p), gop([.02] * 11, *[ong(q[i], q[i + 1], r * (1 - t[i] ** 1.6) + .008, r * (1 - t[i + 1] ** 1.6) + .008, '#f4e8cc' if i > 3 else '#dcc49a') for i in range(12)]), q.min(0) - r * 1.3, q.max(0) + r * 1.3, r * .2, 'xuong')
def mai_ra(cha, p, R, H, seed=0, vuong=None, lop=5, mau=(RA, RA2, '#e6c878')):
    """Mái rạ nhiều lớp. vuong=(dài, sâu) là mái hai chái chữ nhật, bỏ trống là mái nón."""
    o = khop('mai', cha, p); g = RS(seed); G, D, N = [], [], []
    for l in range(lop + 1):
        t = l / lop
        if vuong is None:
            n = int(150 * (1.05 - t * .8)); a = np.linspace(0, 6.283, n) + g.uniform(0, .05, n); r = R * (1 - t) * .80 + .02; q = np.c_[np.cos(a), np.sin(a), 0 * a]; G.append(q * r + [0, 0, H * (.24 + .76 * t)]); D.append(q * R + [0, 0, -H]); N.append(q * H + [0, 0, R])
        else:
            L, S = vuong; n = int(46 * L)
            for s in (-1, 1): x = np.linspace(-L / 2, L / 2, n) + g.uniform(-.02, .02, n); y = s * S / 2 * (1 - t) * .8; G.append(np.c_[x, 0 * x + y, 0 * x + H * (.24 + .76 * t)]); D.append(np.tile([0, s * S / 2, -H], (n, 1))); N.append(np.tile([0, s * H, S / 2], (n, 1)))
    G, D, N = map(np.concatenate, (G, D, N)); k = len(G); dai = (math.hypot(R, H) if vuong is None else math.hypot(vuong[1] / 2, H)) * .36
    phien(G + g.normal(size=(k, 3)) * .008, D + g.normal(size=(k, 3)) * .07, N, dai * g.uniform(.85, 1.2, k), .062, pha(mau, k, g, .14), 'long', .06, 0, o, 3)
    if vuong is None: dung(o, ong([0, 0, H * .04], [0, 0, H * .97], R * .80, .01, '#8a642e'), [-R, -R, -.4], [R, R, H + .05], R / 22, 'long') if False else None; dung(o, lambda P: (np.maximum((np.hypot(P[:, 0], P[:, 1]) - R * .93 * (1 - P[:, 2] / H)) * .6, np.maximum(-P[:, 2] + .02, P[:, 2] - H)), np.broadcast_to(hx('#7d5a2a'), P.shape)), [-R, -R, -.02], [R, R, H], R / 24, 'long'); soi([(np.array([[math.cos(u) * .07, math.sin(u) * .07, H * .97 + u * .004] for u in np.linspace(0, 19, 50)]), [.018] * 50)], DAY, 'long', o)
    else:
        L, S = vuong; dung(o, lambda P: (np.maximum.reduce([(np.abs(P[:, 1]) - S / 2 * .94 * (1 - P[:, 2] / H)) * .6, np.abs(P[:, 0]) - L / 2 * .97, -P[:, 2] + .02]), np.broadcast_to(hx('#7d5a2a'), P.shape)), [-L / 2 - .05, -S / 2, -.02], [L / 2 + .05, S / 2, H + .02], .03, 'long'); coc(o, (-L / 2 - .1, 0, H + .01), (L / 2 + .1, 0, H + .01), .045, GO, day=(.12, .5, .88))
    return o
def co_phe(cha, p, cao=1.3, rong=.42, dai=.5, seed=0, mau=None, phat=1):
    """Cờ dải bằng da nhuộm màu phe, đuôi xẻ."""
    coc(cha, p, (p[0], p[1], p[2] + cao), .035, GO, .06, seed, (.9,)); o = khop('co', cha, (p[0], p[1], p[2] + cao - .08)); M = hx(mau) if mau else mau_phe()
    def f(P):
        x, y, z = P.T; x = x * phat; u = np.clip(x / rong, 0, 1); y0 = .07 * np.sin(u * 6 + seed) * u; duoi = -dai * (1 - .3 * np.abs(np.sin(u * 6.28))) ; d = np.maximum.reduce([np.abs(y - y0) - .014, -x, x - rong, z, duoi - z]) * .7; k = (np.abs(np.minimum.reduce([rong - x, -z, z - duoi]) - .04) < .012)[:, None] * 1.; return d, M * (1 - k) + hx('#fbf3e0') * k
    dung(o, gon(f, .003, 14, seed), [min(-.02, phat * rong - .03), -.12, -dai - .05], [max(.02, phat * rong + .03), .12, .04], .012, 'vai')
def gio(cha, p, k=1., mau='#c9975c', trong=None, seed=0):
    """Giỏ đan, trong=màu quả đựng bên trong."""
    o = khop('gio', cha, p)
    def f(P):
        r = np.hypot(P[:, 0], P[:, 1]); R0 = (.15 + .22 * P[:, 2] / k) * k; d = np.maximum(np.abs(r - R0) - .015 * k, np.abs(P[:, 2] - .12 * k) - .12 * k); d = np.minimum(d, np.maximum(r - R0, np.abs(P[:, 2] - .02 * k) - .015 * k)); a = np.arctan2(P[:, 1], P[:, 0]); v = np.sin(a * 14) * np.sin(P[:, 2] / k * 80); return d - .006 * v, (hx(mau) * (1 + .3 * v[:, None])).clip(0, 1)
    dung(o, f, [-.25 * k, -.25 * k, -.02], [.25 * k, .25 * k, .28 * k], .012 * k, 'dathu')
    if trong: g = RS(seed); qua(o, [(g.normal() * .07 * k, g.normal() * .07 * k, (.17 + .05 * g.rand()) * k) for _ in range(12)], .055 * k, trong)
def qua(cha, ds, r, mau):
    f = [cau(p, r, mau if isinstance(mau, str) else mau[i % len(mau)]) for i, p in enumerate(ds)]; d = np.array(ds); dung(cha, gop(.006, *f), d.min(0) - r * 1.4, d.max(0) + r * 1.4, max(.009, r * .26), 'vo')
def hang_rao(cha, ds, cao=.7, r=.055, seed=0, nhon=.16, xa=.145, day=True):
    """Hàng cọc nhọn theo đường gấp khúc ds."""
    g = RS(seed); ds = [np.array(p, float) for p in ds]
    for a, b in zip(ds, ds[1:]):
        n = max(1, round(np.linalg.norm(b - a) / xa))
        for i in range(n + (b is ds[-1])): p = a + (b - a) * i / n; h = cao * g.uniform(.88, 1.1); coc(cha, (p[0], p[1], -.04), (p[0] + g.normal() * .02, p[1] + g.normal() * .02, h), r * g.uniform(.9, 1.1), ('#8a5a3e', '#7a4b35', '#97684a')[g.randint(3)], nhon, g.randint(99))
        if day: [soi([(np.array([[*(a[:2] + (b - a)[:2] * t), cao * z + .012 * math.sin(t * 40)] for t in np.linspace(-.01, 1.01, 14)]) + [0, -r, 0], [.020] * 14)], DAY, 'long', cha) for z in (.34, .62)]
def nam(cha, p, k=1., mau='#d9573a', seed=0):
    o = khop('nam', cha, p); f = gop(.01, ong([0, 0, 0], [.01, 0, .10], .028, .022, '#f2e4cb'), khoet(.01, cau([.01, 0, .11], [.085, .085, .07], mau), cau([.01, 0, .06], [.09, .09, .045], '#f2e4cb'), '#e9d3b4')); g = RS(seed); d = g.normal(size=(9, 3)); d[:, 2] = np.abs(d[:, 2]) + .4; d /= np.linalg.norm(d, axis=1, keepdims=True); d = d * [.085, .085, .07] + [.01, 0, .11]
    o.scale = [k] * 3; dung(o, to(f, lambda P: ((np.min([np.linalg.norm(P - q, axis=1) for q in d], 0) < .014) * 1., '#fff3dc')), [-.11, -.11, -.02], [.12, .11, .2], .009, 'da')
def than_cay(cha, p, cao, r, nghieng=(0, 0), mau='#7a5238', re=True, seed=0):
    g = RS(seed); q = np.array([[0, 0, 0], [nghieng[0] * .35, nghieng[1] * .35, cao * .5], [nghieng[0], nghieng[1], cao]]); f = [ong(q[0], q[1], r, r * .78, mau), ong(q[1], q[2], r * .78, r * .5, mau)]
    if re: f += [ong([0, 0, r * .9], [math.cos(a) * r * 2.3, math.sin(a) * r * 2.3, -.03], r * .55, r * .14, mau) for a in g.uniform(0, .6) + np.linspace(0, 6.28, 6)[:-1]]
    e = r * 2.7; dung(khop('than', cha, p), gon(gop(r * .4, *f), r * .10, 1.6 / r * .5, seed, .2), [min(0, nghieng[0]) - e, min(0, nghieng[1]) - e, -.05], [max(0, nghieng[0]) + e, max(0, nghieng[1]) + e, cao + r], r * .2, 'go')
def kho_xuong(cha, p, dai=.5, r=.03, z=0, mau=XUONG):
    o = khop_x('xuong', cha, p, z=z); dung(o, gop(.012, ong([-dai / 2, 0, r], [dai / 2, 0, r], r * .7, r * .7, mau), *[cau([s * dai / 2, q * r * .7, r * 1.1], r * .95, mau) for s in (-1, 1) for q in (-1, 1)]), [-dai / 2 - r * 2, -r * 2.4, -r], [dai / 2 + r * 2, r * 2.4, r * 3], r * .3, 'xuong')
