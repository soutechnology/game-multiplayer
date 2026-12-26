"""Tướng dựng trên thân người thật (nguoi_that.py): vóc, nét mặt, tư thế, tóc, quần áo riêng của từng người."""
import math, os, json
import numpy as np, bpy
from scipy.spatial import cKDTree
import tuong_dem as td, nguoi_that as nt, vat_lieu_that as vl
from nguoi_that import Nguoi, quay_truc, V
from tuong_dem import ong_cong, cong, long, RS
from hinh_khoi import hx, nhieu
VL = {}
td.CHAT.update(da_nguoi=(.54, .12, [(90, .05, 1), (420, .10, 1)], .04, .45, 0), mat_uot=(.06, 0, [], 0, 0, 0), rang=(.20, .15, [], 0, 0, .10), da_tron=(.50, 0, [(60, .10, 1), (260, .10, 1)], .25, .6, 0), lua=(.68, 0, [(300, .08, 1)], .0, .2, 0), vai_min=(.82, 0, [(260, .22, 1), (40, .10, 1)], .10, .55, 0))
RIENG = np.random.RandomState
def tron(a, b, w): return a * (1 - w[:, None]) + b * w[:, None]
class Tuong:
    """Đặt người vào cảnh. co: phóng to từ mét thật sang cỡ trong cảnh; goc: xoay cả người quanh trục đứng (độ)."""
    def __init__(s, n, co=1.2, goc=0.): s.n = n._khop(); s.co = co; s.R0 = quay_truc((0, 0, 1), goc); s.dich = V(0, 0, 0)
    def xong(s, nang=None):
        """Chốt dáng. Đặt bàn chân thấp nhất ở z = nang, hông ở x = y = 0."""
        P = s.n.dat() @ s.R0.T * s.co; b = nt.tach(['body'])[0]; s.dich = V(-s.cho0('root')[0], -s.cho0('root')[1], (0 if nang is None else nang) - P[b, 2].min()); s.P = P + s.dich; s._mi_mat(); s.goc = s.n.nghi; x_, s.n.xoay = s.n.xoay, {}; s.P0 = s.n.dat() @ s.R0.T * s.co + s.dich; s.n.xoay = x_; s.n.khung(); b = nt.tach(['body']); s.bv, s.bt, s.bq = nt.min_luoi(s.P[b[0]], b[1], 1, s.goc[b[0]]); s.bn = s._phap(s.bv, s.bt); s.cay = cKDTree(s.bv); return s
    def _cau_mat(s, g):
        ds = nt.tach([g])[0]; P = s.P[ds]; c = np.linalg.lstsq(np.c_[2 * P, np.ones(len(P))], (P ** 2).sum(1), rcond=None)[0][:3]; return c, np.linalg.norm(P - c, axis=1).mean() * .972
    def _mi_mat(s):
        """Ép mí mắt ôm ngoài nhãn cầu để tròng trắng không lòi qua mí."""
        b = nt.tach(['body'])[0]; s.cm = {}
        for m, g in (('L', 'helper-l-eye'), ('R', 'helper-r-eye')): c, r = s._cau_mat(g); s.cm[m] = (c, r); d = s.P[b] - c; l = np.linalg.norm(d, axis=1); k = (l < 1.05 * r) & (l > .5 * r); s.P[b[k]] = c + d[k] / l[k][:, None] * 1.05 * r
    def cho0(s, b, cuoi=False): return s.R0 @ s.n.cho(b, cuoi) * s.co
    def cho(s, b, cuoi=False): return s.cho0(b, cuoi) + s.dich
    def huong(s, b, v): R = s.n.G[b][0]; R = R / np.cbrt(np.linalg.det(R)); return s.R0 @ R @ V(*v)
    def diem(s, b, p): R, T = s.n.G[b]; return ((np.asarray(p, float) @ R.T + T) @ s.R0.T) * s.co + s.dich
    # ---- Da ----
    def da(s, mau, son=None, moi='#a8483e', mong='#d8a890'):
        """Da có hồng ở má, mũi, khớp; môi, móng riêng. son(q, uv): (màu, độ phủ) vẽ thêm theo toạ độ lúc đứng nghỉ."""
        ds, F, uv = nt.tach(['body']); q = s.goc[ds]; A = np.c_[nt.lay_mau('lips', uv), nt.lay_mau('fingernails', uv) + nt.lay_mau('toenails', uv), nt.lay_mau('inside-mouth', uv), nt.lay_mau('eyelids', uv), q]; v, t, A = nt.min_luoi(s.P[ds], F, 2, A); q = A[:, 4:]; e = s.n.X['eye.L'][0]; m = np.tile(hx(mau), (len(v), 1)); hong_ = hx(mau) * V(1.12, .72, .66)
        g = lambda p, r: np.exp(-(np.linalg.norm((q * [1, 1, 1] - p) / r, axis=1) ** 2)); ax = np.c_[np.abs(q[:, 0]), q[:, 1], q[:, 2]]; ga = lambda p, r: np.exp(-(np.linalg.norm((ax - p) / r, axis=1) ** 2)); mui = q[np.argmin(q[:, 1] + 9 * (np.abs(q[:, 2] - e[2] + .035) > .03) + 9 * (np.abs(q[:, 0]) > .01))]
        w = np.clip(.45 * ga(V(.040, e[1] - .005, e[2] - .038), .022) + .35 * g(mui, .014) + .25 * ga(V(.068, e[1] + .075, e[2] - .01), .020), 0, .6); m = tron(m, hong_, w); m = tron(m, hx(mau) * V(.72, .55, .52), np.clip(A[:, 3], 0, 1) * .35); m = m * (1 + .05 * nhieu(q, 55, 3) + .05 * nhieu(q, 14, 5))[:, None]
        mi = np.min([cKDTree(s.P[nt.tach([f'helper-{x}-eyelashes'])[0]]).query(v)[0] for x in 'lr'], 0); m = tron(m, hx('#2a1410'), np.clip((.0042 * s.co - mi) / (.002 * s.co), 0, .85))
        if son is not None: c, w = son(q, e); m = tron(m, c, w)
        m = tron(m, hx(moi), np.clip(A[:, 0], 0, 1) * .9); m = tron(m, hx(mong), np.clip(A[:, 1], 0, 1) * .8); m = tron(m, hx('#5a1c1a'), np.clip(A[:, 2], 0, 1)); vl.gan(td.luoi(v, t, m.clip(0, 1), 'da_nguoi'), q); return s
    def mat(s, mau='#6b4220', nhin=(0, 0, 0), mi='#120a08'):
        """Mắt có tròng, răng, lưỡi, lông mi. nhin: điểm đang nhìn tới (toạ độ cảnh)."""
        for b, g in (('L', 'helper-l-eye'), ('R', 'helper-r-eye')):
            c, r = s.cm[b]; h = V(*nhin) - c; h /= np.linalg.norm(h); n = 90; a, b_ = np.meshgrid(np.linspace(0, np.pi, n), np.linspace(0, 2 * np.pi, 2 * n)); a = a.ravel() ** 1.35 / np.pi ** .35; b_ = b_.ravel(); H = td._huong(h); q = np.c_[np.sin(a) * np.cos(b_), np.sin(a) * np.sin(b_), np.cos(a)]; g_ = np.degrees(a); lom = r * (1 + .045 * np.exp(-(g_ / 24) ** 4)); v = c + (q * lom[:, None]) @ H.T
            tia = .75 + .35 * np.abs(np.sin(b_ * 17 + 2 * np.sin(b_ * 5))) * (g_ > 12); C = np.tile(hx('#e6ddd2'), (len(v), 1)) * (1 - .18 * np.clip((g_ - 40) / 40, 0, 1))[:, None]; C = np.where((g_ < 35)[:, None], hx(mau) * tia[:, None] * (1.5 - .7 * (g_ / 35))[:, None], C); C = np.where(((g_ > 31.5) & (g_ < 36.5))[:, None], hx(mau) * .25, C); C = np.where((g_ < 15)[:, None], hx('#050303'), C); i = np.arange(2 * n * n).reshape(2 * n, n); t = np.r_[np.c_[i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel()], np.c_[i[:-1, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel()]]; td.luoi(v, t, C.clip(0, 1), 'mat_uot')
        for g, c, l in ((['helper-upper-teeth', 'helper-lower-teeth'], '#fffaf0', 'rang'), (['helper-tongue'], '#b0504a', 'da_nguoi')):
            ds, F, _ = nt.tach(g); v, t, A = nt.min_luoi(s.P[ds] + (s.huong('head', (0, -.0018, -.0022 if l == 'rang' else 0)) * s.co), F, 4 if l == 'rang' else 1, s.goc[ds]); C = np.tile(hx(c), (len(v), 1))
            if l == 'rang':  # tách từng chiếc theo độ dài cung hàm
                xs = np.linspace(0, .033, 80); ax = np.abs(A[:, 0]); cung = np.array([A[np.abs(ax - x) < .0012, 1].min() if (np.abs(ax - x) < .0012).any() else np.nan for x in xs]); ok = ~np.isnan(cung); cung = np.interp(xs, xs[ok], cung[ok]); sc_ = np.interp(ax, xs, np.r_[0, np.cumsum(np.hypot(np.diff(xs), np.diff(cung)))]); moc = np.cumsum([0, .0068, .0056, .0060, .0056, .0056, .0075, .0075]); khe = np.exp(-(np.min(np.abs(sc_[:, None] - moc), 1) / .00045) ** 2); v = v - s._phap(v, t) * (khe * .0009 * s.co)[:, None]; C = C * (1 - khe[:, None] * V(.28, .36, .40)) * (1 - .10 * np.clip((sc_ - .012) / .015, 0, 1))[:, None]
            td.luoi(v, t, C.clip(0, 1), l)
        # Lông mi: mỗi mặt của dải mi thành một chùm sợi cong từ bờ mi ra
        g_ = RIENG(5); Q = []; len_ = s.huong('head', (0, 0, 1))
        for b, x in (('L', 'l'), ('R', 'r')):
            c = s.cm[b][0]
            for i in (1, 2):
                ds, F, _ = nt.tach([f'helper-{x}-eyelashes-{i}']); P = s.P[ds]; tren = 1 if ((P.mean(0) - c) @ len_) > 0 else -1; l = np.linalg.norm(P - c, axis=1)
                for f in F:
                    j = min(range(4), key=lambda j: l[f[j]] + l[f[(j + 1) % 4]]); A, B, C_, D_ = (P[f[(j + k) % 4]] for k in range(4))
                    for u in g_.uniform(0, 1, 34 if tren > 0 else 12): q0, q1 = A + (B - A) * u, D_ + (C_ - D_) * u; q0 = c + (q0 - c) * max(1, 1.05 * s.cm[b][1] / np.linalg.norm(q0 - c)); d = (q1 - q0) * g_.uniform(.7, 1.05) * (1.35 if tren > 0 else .5); t = np.linspace(0, 1, 6)[:, None]; Q.append(q0 + d * t + len_ * tren * np.linalg.norm(d) * .55 * t * t)
        s.soi(np.array(Q), .00021 * s.co, np.tile(hx(mi), (len(Q), 1)), 'may', .5); return s
    # ---- Vải ôm thân ----
    def ao(s, f, mau, phong=.006, nhan=None, ve=None, loai='vai_min', vien=None, nhom=('helper-tights',), cap=3, vai=None, bang=None):
        """Đồ mặc cắt từ lớp ôm thân theo đường f(q) = 0, giữ phần f > 0; q là toạ độ lúc đứng nghỉ (mét). phong: hở khỏi da. nhan(q): nếp gợn. vien: (bán kính, màu, chất) của đường viền."""
        ds, F, _ = nt.tach(nhom); q = s.goc[ds]; ok = f(q) > -.06; F = [x for x in F if any(ok[i] for i in x)]; u = np.unique(np.concatenate(F)); m = -np.ones(len(ds), int); m[u] = np.arange(len(u)); cap = 2 if vai else cap; v, t, A = nt.min_luoi(s.P[ds][u], [[m[i] for i in x] for x in F], cap, q[u]); N = s._phap(v, t); h = phong(A) if callable(phong) else phong; v = v + N * ((h + (nhan(A) if nhan else 0)) * np.ones(len(v)) * s.co)[:, None]; 
        if vai is None: v, t, A, mep = nt.cat_luoi(v, t, A, f)
        else: w = nt.min_luoi(s.P0[ds][u], [[m[i] for i in x] for x in F], cap)[0]; w = w + s._phap(w, t) * (h * np.ones(len(v)) * s.co)[:, None]; v, t, A, mep = nt.cat_luoi(v, t, np.c_[A, w], f); w, A = A[:, 3:], A[:, :3]; v = s.may_vai(w, v, t, **{**vai, 'ghim': vai['ghim'](A)}); v, t, A = nt.min_luoi(v, t.tolist(), 2, A); mep = nt.canh_mep(t)
        c = np.tile(hx(mau), (len(v), 1)) * (1 + .10 * nhieu(A, 24, 2))[:, None]; c = ve(A, c) if ve else c; vl.gan(td.luoi(v, t, c.clip(0, 1), loai), A, 1 + np.maximum(f(A), 0) if vien else None, bang(A) if bang else None)
        if vien: [s._day(v[d], vien[0] * .55 * s.co, *vien[1:]) for d in nt.noi_canh(mep)]
        return v, t, A
    def may_vai(s, v0, v1, t, ghim, no=.08, keo=(0, 0, -9.8), khung=(20, 34), ho=.008, cung=1.):
        """Thả vải lên thân thật: thân chuyển từ thế đứng v0 sang dáng cuối v1, vải co giãn, đọng nếp. ghim 0..1: chỗ dính theo thân. no: vải rộng hơn thân bao nhiêu."""
        import hashlib, tempfile; ma = hashlib.md5(b''.join(np.asarray(x, 'f4').round(5).tobytes() for x in (v0, v1, t, ghim, s.P[::7], s.P0[::7])) + repr((no, keo, khung, ho, cung)).encode()).hexdigest(); tep = os.path.join(tempfile.gettempdir(), f'vai-{ma}.npy')
        if os.path.exists(tep): return np.load(tep)
        sc = bpy.context.scene; ds, F, _ = nt.tach(['body']); O = []
        def vat(a, b, f):
            m = bpy.data.meshes.new('vai'); m.from_pydata(np.asarray(a).tolist(), [], np.asarray(f).tolist() if isinstance(f, np.ndarray) else f); o = bpy.data.objects.new('vai', m); bpy.context.collection.objects.link(o); o.shape_key_add(name='a'); k = o.shape_key_add(name='b'); k.data.foreach_set('co', np.asarray(b, 'f4').ravel()); k.value = 0; k.keyframe_insert('value', frame=1); k.value = 1; k.keyframe_insert('value', frame=khung[0]); O.append(o); return o
        than = vat(s.P0[ds], s.P[ds], F); than.modifiers.new('c', 'COLLISION'); than.collision.thickness_outer = ho; than.collision.cloth_friction = 3
        o = vat(v0, v1, t); g = o.vertex_groups.new(name='g'); [g.add([int(i)], float(ghim[i]), 'REPLACE') for i in np.nonzero(ghim > .01)[0]]; c = o.modifiers.new('v', 'CLOTH'); q = c.settings; q.quality = 7; q.mass = .25; q.tension_stiffness = q.compression_stiffness = 18 * cung; q.shear_stiffness = 6 * cung; q.bending_stiffness = .25 * cung; q.air_damping = 1.5; q.vertex_group_mass = 'g'; q.pin_stiffness = 1; q.shrink_min = q.shrink_max = -no; c.collision_settings.distance_min = ho; c.collision_settings.collision_quality = 4; g0 = tuple(sc.gravity); sc.gravity = keo; c.point_cache.frame_start, c.point_cache.frame_end = 1, khung[1]
        for f in range(1, khung[1] + 1): sc.frame_set(f)
        e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); w = np.empty(len(v0) * 3, 'f4'); e.data.vertices.foreach_get('co', w); w = w.reshape(-1, 3).astype(float); sc.gravity = g0; sc.frame_set(1); [bpy.data.objects.remove(x) for x in O]; np.save(tep, w); return w
    def vay(s, z0, dai, loe, mau, xe=(), ho=.012, ve=None, no=.04, keo=(5, 1, -8), vien=None, loai='vai_min', m=150, k=34, ro=.022, bo=None):
        """Chân váy: ống vải loe từ eo ở độ cao z0 (lúc đứng nghỉ), dài dai, xẻ ở các góc xe (độ). ve(góc, u, màu)."""
        ds, F, _ = nt.tach(['helper-tights']); q = s.goc[ds]; c = q[np.abs(q[:, 2] - z0) < .03]; c = c[np.abs(c[:, 0]) < .2]; tam = V(0, (c[:, 1].min() + c[:, 1].max()) / 2, z0); cay = cKDTree(q); a = np.linspace(0, 2 * np.pi, m, endpoint=False); go = np.arctan2(c[:, 1] - tam[1], c[:, 0]); R_ = np.array([np.percentile(np.hypot(c[:, 0], c[:, 1] - tam[1])[np.abs((go - x + np.pi) % (2 * np.pi) - np.pi) < .4], 85) for x in a]); R_ = np.real(np.fft.ifft(np.fft.fft(R_) * (np.minimum(np.arange(m), m - np.arange(m)) < 7))) + ro; u = np.linspace(0, 1, k); L = []
        for x in u: rr = R_ + loe * x * (1 + .10 * np.sin(a * 11)); L.append(np.c_[np.cos(a) * rr, tam[1] + np.sin(a) * rr, np.full(m, z0 - dai * x)])
        L = np.concatenate(L); T0 = lambda p: (p @ s.R0.T) * s.co + s.dich; dl = (s.P0 - T0(s.goc))[ds][cay.query(np.c_[L[:, :2], np.full(len(L), z0)])[1]]; v0 = T0(L) + dl; R, T_ = s.n.G['spine05']; k_ = T0(L @ R.T + T_); i = np.arange(m * k).reshape(k, m); j = np.roll(i, -1, 1); f = np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1); cat = [int(round((x % 360) / 360 * m)) % m for x in xe]
        # Đường xẻ: tách đôi cột đỉnh nên vải hai bên rời nhau
        V0, V1, gu, uu = [v0], [k_], [np.tile(a, k)], [np.repeat(u, m)]; n = m * k
        for x in cat: b = i[2:, x]; V0.append(v0[b]); V1.append(k_[b]); gu.append(gu[0][b]); uu.append(uu[0][b]); f[1:, x, 0] = np.r_[i[1, x], np.arange(n, n + len(b) - 1)]; f[1:, x, 3] = np.arange(n, n + len(b)); n += len(b)
        V0, V1, gu, uu = map(np.concatenate, (V0, V1, gu, uu)); f = f if bo is None else f[:, [x for x in range(m) if not bo[0] < (x + .5) * 360 / m < bo[1]]]; f = f.reshape(-1, 4); con = np.unique(f); doi = -np.ones(len(V0), int); doi[con] = np.arange(len(con)); f = doi[f]; V0, V1, gu, uu = V0[con], V1[con], gu[con], uu[con]; w = s.may_vai(V0, V1, f, np.clip(1.6 - uu * 24, 0, 1), no, keo, ho=ho); w, t, A = nt.min_luoi(w, f.tolist(), 1, np.c_[np.cos(gu), np.sin(gu), uu]); w = s.day_ra(w, ho * .9); C = np.tile(hx(mau), (len(w), 1)) * (1 + .08 * nhieu(w, 20, 3))[:, None]; C = ve(A, C) if ve else C; o = td.luoi(w, t, C.clip(0, 1), loai); vl.gan(o, np.c_[np.arctan2(A[:, 1], A[:, 0]) * .19, np.zeros(len(A)), A[:, 2] * dai], 1 + np.clip((1 - A[:, 2]) * dai, 0, 1)); z = o.modifiers.new('d', 'SOLIDIFY'); z.thickness = .004
        if vien: [s._day(w[d], vien[0] * .55 * s.co, *vien[1:]) for d in nt.noi_canh([x for x in nt.canh_mep(t) if A[list(x), 2].min() > .03])]
    def _day(s, q, r, mau, loai='da_thu'):
        kin = np.allclose(q[0], q[-1]); n = len(q); k = np.array([1, 2, 3, 2, 1]) / 9; e = np.r_[q[-5:-1], q, q[1:5]] if kin else np.r_[np.repeat(q[:1], 4, 0), q, np.repeat(q[-1:], 4, 0)]
        for _ in range(2): e = np.stack([np.convolve(np.pad(e[:, i], 2, 'edge'), k, 'valid') for i in range(3)], 1)
        ong_cong(e[4:4 + n], r, mau, loai, 8)
    def day_ra(s, p, ho, dau=False):
        """Đẩy các điểm ra khỏi da, cách ít nhất ho."""
        p = p.copy()
        for _ in range(4 if ho > .01 else 1):
            d, i = s.cay.query(p); x = ((p - s.bv[i]) * s.bn[i]).sum(1); k = (x < ho * .98) & (d < .16)
            if not k.any(): break
            p[k] += s.bn[i][k] * (ho - x[k])[:, None]
        return p
    # ---- Tóc, lông mày ----
    def soi(s, Q, r, mau, vat='toc', nham=.36):
        """Vẽ các sợi Q (sợi × điểm × 3)."""
        n, k = Q.shape[:2]; g = RIENG(4); h = bpy.data.hair_curves.new('toc'); h.add_curves([k] * n); h.attributes['position'].data.foreach_set('vector', Q.astype('f4').ravel()); a = h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', (np.tile(1 - .92 * np.linspace(0, 1, k) ** 2, n) * r * np.repeat(g.uniform(.7, 1.2, n), k)).astype('f4')); C = np.asarray(mau)
        if C.ndim == 2: C = np.repeat(C[:, None], k, 1)
        a = h.attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([C, np.ones((n, k, 1))], -1).astype('f4').ravel())
        if vat not in VL: m = bpy.data.materials.new(vat); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; c = m.node_tree.nodes.new('ShaderNodeAttribute'); c.attribute_name = 'Col'; m.node_tree.links.new(c.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = nham; b.inputs['Specular IOR Level'].default_value = .6; VL[vat] = m
        h.materials.append(VL[vat]); o = bpy.data.objects.new('toc', h); bpy.context.collection.objects.link(o)
    def may(s, mau='#1a0f0c', day=1., cao=.0175, xech=.10):
        """Lông mày mọc trên gờ mày thật nên đi theo nét mặt."""
        e = s.n.X['eye.L'][0]; g = RIENG(9); q = s.bq; x = np.abs(q[:, 0]); u = (x - .012) / .040; tam = e[2] + cao + .0045 * np.sin(np.clip(u, 0, 1) * 2.3) + xech * .04 * (u - .3); be = .0042 * day * np.clip(1.15 - .75 * u, .2, 1); T_ = s.bt; c = q[T_].mean(1); uc = (np.abs(c[:, 0]) - .012) / .040; ok = (np.abs(c[:, 2] - tam[T_].mean(1)) < .009) & (uc > -.1) & (uc < 1.1) & (c[:, 1] < e[1] + .02); P = []; T0 = T_[ok]; i = g.randint(0, len(T0), 26000); w = g.dirichlet((1, 1, 1), 26000)[..., None]; qq = (q[T0[i]] * w).sum(1); p = (s.bv[T0[i]] * w).sum(1); nn = (s.bn[T0[i]] * w).sum(1); uu = (np.abs(qq[:, 0]) - .012) / .040; tm = e[2] + cao + .0045 * np.sin(np.clip(uu, 0, 1) * 2.3) + xech * .04 * (uu - .3); b = .0040 * day * np.clip(1.15 - .80 * uu, .12, 1) * np.clip(uu * 5 + .35, 0, 1); k = (np.abs(qq[:, 2] - tm) < b) & (uu > 0) & (uu < 1); p, nn, uu, sg, le_ = p[k][:1500], nn[k][:1500], uu[k][:1500], np.sign(qq[k][:1500, 0]), ((qq[:, 2] - tm) / b)[k][:1500]
        R = s.n.G['head'][0]; R = s.R0 @ R / np.cbrt(np.linalg.det(R)); d = np.c_[sg * (.35 + .65 * uu), np.zeros(len(uu)), .75 * (1 - uu) - .55 * le_ * uu] @ R.T; d -= nn * (d * nn).sum(1, keepdims=True); d /= np.linalg.norm(d, axis=1, keepdims=True); t = np.linspace(0, 1, 5)[None, :, None]; L = (.0085 * s.co * g.uniform(.7, 1.1, len(p)))[:, None, None]; Q = p[:, None] + nn[:, None] * (.0004 + .0016 * t * (1 - .5 * t)) + d[:, None] * L * t; s.soi(Q, .00042 * s.co, hx(mau) * g.uniform(.6, 1.6, (len(p), 1)), 'may', .5); return s
    def toc(s, chan_toc, dai, huong, mau, n=26000, chum=130, buoc=26, r=.00055, vuot=(0, .8, -.25), len_=.35, song=.35, seed=1, gio=1., ho=.004, xoe=.25, gom=None, lac_=.03, sach=False):
        """Tóc mọc từ da đầu. chan_toc(q) > 0: vùng có tóc. dai: dài (mét cảnh), số hoặc hàm của q. huong(p, u): hướng gió ở điểm p, u là phần đường đã đi. vuot: hướng chải theo hệ của đầu."""
        g = RIENG(seed); T_ = s.bt; c = s.bq[T_].mean(1); f = chan_toc(c); T_ = T_[f > -.004]; a, b, d_ = (s.bv[T_[:, i]] for i in range(3)); w = np.linalg.norm(np.cross(b - a, d_ - a), axis=1); i = g.choice(len(T_), int(n * 1.3), p=w / w.sum()); k = g.dirichlet((1, 1, 1), len(i))[..., None]; q = (s.bq[T_[i]] * k).sum(1); p = (s.bv[T_[i]] * k).sum(1); nn = (s.bn[T_[i]] * k).sum(1); ok = chan_toc(q) > g.uniform(0, .004, len(q)); q, p, nn = q[ok][:n], p[ok][:n], nn[ok][:n]; n = len(p); L = (dai(q) if callable(dai) else dai) * g.uniform(.86, 1.06, n)
        R = s.n.G['head'][0]; R = s.R0 @ R / np.cbrt(np.linalg.det(R)); v0 = np.asarray(vuot(q) if callable(vuot) else np.tile(vuot, (n, 1)), float) @ R.T; ch = g.choice(n, chum, replace=False); nh = cKDTree(p[ch]).query(p)[1]; pha, bien, rieng = g.uniform(0, 6.28, (chum, 3)), g.uniform(.5, 1.3, (chum, 3)), g.normal(size=(chum, 3)); x = p + nn * .001; Q = [x]; L = L * g.uniform(.72, 1.12, chum)[nh]; L = L + (np.linalg.norm(p - gom, axis=1) * 1.25 if gom is not None else 0); st = L / (buoc - 1); toi = np.zeros(n, bool); s_toi = toi.copy()
        for j in range(1, buoc):
            u = j / (buoc - 1); s_ = (L * u)[:, None]; bam = np.exp(-(s_ / .19) ** 2); d = v0 - nn * (v0 * nn).sum(1, keepdims=True); d = d / (np.linalg.norm(d, axis=1, keepdims=True) + 1e-9); h = huong(x, u); w_ = np.sin(s_ * 11 * bien[nh] + pha[nh] + 2 * x[:, :1]) * song * min(1, u * 2.5); dd = bam * (d + nn * len_ * (1 - u)) + (1 - bam) * (h * gio + w_ + rieng[nh] * xoe * .45); dd /= np.linalg.norm(dd, axis=1, keepdims=True)
            if gom is not None:  # chải ôm đầu về chỗ buộc rồi mới xoã
                k_ = gom - x; l_ = np.linalg.norm(k_, axis=1); toi |= l_ < st * .75; ke = k_ / (l_[:, None] + 1e-9) + nn * .12 * (1 - u); dd = np.where(toi[:, None], dd if j < 3 else (h * gio + w_ * .7 + rieng[nh] * xoe * .3), ke); dd /= np.linalg.norm(dd, axis=1, keepdims=True); x = np.where((toi & ~s_toi)[:, None], gom + rieng[nh] * .005, x) if j > 1 else x; s_toi = toi.copy()
            x = s.day_ra(x + dd * st[:, None], ho); Q.append(x)
        Q = np.stack(Q, 1); t = np.linspace(0, 1, buoc)[None, :, None]; G_ = Q[ch][nh]; Q = Q if gom is not None else Q + (G_ - Q) * (.80 * np.clip(t * 1.6, 0, 1) ** 1.1 + .05 * t ** 4); lac = (g.uniform(size=n) < lac_)[:, None, None]; Q += g.normal(size=(n, 1, 3)) * (.005 + .014 * lac) * t; C = np.array([hx(m) for m in mau]); kc = g.uniform(size=chum)[nh] * .7 + g.uniform(size=n) * .3; C = C[np.clip((kc * len(C)).astype(int), 0, len(C) - 1)] * g.uniform(.75, 1.25, (n, 1)); giu = np.ones(n, bool)
        if sach: lo = (Q - (s.cho('eye.L') + s.cho('eye.R')) / 2) @ np.stack([s.huong('head', a) for a in np.eye(3)], 1); giu = ~((np.abs(lo[..., 0]) < .078) & (lo[..., 1] < .03) & (lo[..., 2] < .035) & (lo[..., 2] > -.15)).any(1)  # không để sợi lạc vắt ngang mặt
        Q, C = Q[giu], C[giu]; s.soi(Q, r, C[:, None] * (.55 + .75 * t)); return Q
    # ---- Dải lụa bay ----
    def lua(s, dau, ngang, dai, rong, mau, huong, song=.10, buoc=3.2, pha=0., mep=None, nep=.012, duoi=.0, loai='lua', m=110, k=22, ho=.006, xoan=1.2, toe=0.):
        """Dải vải bay: dau là chỗ buộc, ngang là hướng bề rộng, huong(p, u) là hướng gió. toe: xoè rộng dần, duoi: thuôn đuôi."""
        x = V(*dau); ngang = V(*ngang) / np.linalg.norm(ngang); D = []; W = []; st = dai / (m - 1)
        for j in range(m): u = j / (m - 1); h = huong(x, u); h = h / np.linalg.norm(h); w = ngang - h * (ngang @ h); w /= np.linalg.norm(w); b = np.cross(h, w); go = song * min(1, u * 3) * math.cos(buoc * 6.283 * u ** .85 + pha); d = h + b * go * 6; d /= np.linalg.norm(d); g_ = xoan * math.sin(2.1 * u + pha) * u; W.append(w * math.cos(g_) + np.cross(d, w) * math.sin(g_)); D.append(x); x = x + d * st; x = s.day_ra(x[None], ho)[0] if ho > .01 else x
        D, W = np.array(D), np.array(W); T_ = np.gradient(D, axis=0); T_ /= np.linalg.norm(T_, axis=1, keepdims=True); W -= T_ * (W * T_).sum(1, keepdims=True); W /= np.linalg.norm(W, axis=1, keepdims=True); B = np.cross(T_, W); u = np.linspace(0, 1, m); y = np.linspace(-1, 1, k); be = rong / 2 * (1 + toe * u) * (1 - duoi * u ** 3) * (.55 + .45 * np.clip(u * 6, 0, 1)); gon = nep * (np.sin(y[None] * 7 + 5 * u[:, None] + pha) + .5 * np.sin(y[None] * 13 - 9 * u[:, None] + 2 * pha)) * np.clip(1.2 - .4 * u[:, None], .3, 1); P = (D[:, None] + W[:, None] * (be[:, None] * y[None])[..., None] + B[:, None] * gon[..., None]).reshape(-1, 3); P = s.day_ra(P, ho); i = np.arange(m * k).reshape(m, k); t = np.r_[np.c_[i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel()], np.c_[i[:-1, :-1].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()]]
        yy, uu = np.tile(np.abs(y), m), np.repeat(u, k); C = np.tile(hx(mau), (m * k, 1)) * (.9 + .15 * np.sin(yy * 9 + uu * 30) * .3)[:, None]
        o = td.luoi(P, t, C.clip(0, 1), loai); vl.gan(o, np.c_[np.tile(y, m) * rong / 2, np.zeros(m * k), uu * dai], 1 + np.minimum((1 - yy) * rong / 2, (1 - uu) * dai) if mep else None); z = o.modifiers.new('d', 'SOLIDIFY'); z.thickness = .003; return D
    def _phap(s, v, t): n = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); N = np.zeros_like(v); [np.add.at(N, t[:, i], n) for i in range(3)]; return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9)
# ---------- Mã Phi Vân ----------
def ma_phi_van():
    n = Nguoi(nam=.0, gia=.0, co=.70, beo=.32, cao=.80, can_doi=1., nguc=.34, chac=1., sac=(.60, .08, .32))
    n.chinh('eyes__@_eye_scale_incr', .75).chinh('chin__chin_width_decr', .45).chinh('nose__nose_scale_horiz_decr', .40).chinh('mouth__mouth_upperlip_volume_incr', .25).chinh('mouth__mouth_lowerlip_volume_incr', .20).chinh('eyes__@_eye_corner2_up', .5).chinh('cheek__@_cheek_bones_incr', .45).chinh('nose__nose_point_up', .25).chinh('chin__chin_prominent_incr', .2)
    n._khop(); n.mat(**json.loads(os.environ.get('NET') or 'null') or NET['ma_phi_van']); e = n.X['eye.L'][0]
    n.phong = {'head': 1.12, 'wrist.L': 1.10, 'wrist.R': 1.10}; T = Tuong(n, 1.16, -40); I = np.linalg.inv(T.R0)
    # Nửa trên chồm tới, vai xoay lấy đà phóng giáo; đầu ngẩng nhìn đích
    n.them('root', x=12); n.them('spine04', x=4, z=4); n.them('spine03', x=3, z=6); n.them('spine02', z=7); n.them('spine01', x=-3, z=6); n.them('neck01', x=-4, z=-3); n.them('neck02', x=-4, z=-3); n.them('head', x=-4, y=-5, z=0)
    n.khung(); H = lambda b: n.cho(b)
    n.chan('L', H('upperleg01.L') + V(.02, -.62, -.32), (0, -1, .5), V(.05, -.70, -.60)); n.chan('R', H('upperleg01.R') + V(-.02, .54, -.60), (0, -.3, -.6), V(0, -.35, -.95))
    n.them('clavicle.R', y=16, z=6); n.them('clavicle.L', y=2, z=-6); n.tay('R', H('upperarm01.R') + V(-.24, .16, .36), (-.8, .5, -.4), 0); n.tay('L', H('upperarm01.L') + V(.36, .16, -.14), (.2, .6, -.8), -45); n.nam_tay('R', 62, 40); n.nam_tay('L', 20, 12, 11)
    # Bàn tay phải nắm cán giáo: trục nắm trùng hướng giáo
    GIAO = V(-.80, -.52, -.20); GIAO /= np.linalg.norm(GIAO); n.khung(); R = n.G['lowerarm02.R'][0]; ng = R @ (n.X['finger5-1.R'][0] - n.X['finger2-1.R'][0]); n.xoay['wrist.R'] = nt.quay_toi(ng, I @ GIAO)
    T.xong(.10); dich = T.cho('eye.L') + 4 * T.huong('head', (.10, -1, -.02)); DO, KEM, THAM, NAU, VANG = '#c01a2c', '#efe0c2', '#3a2230', '#7a4727', '#d99a3a'; gio = V(1, .22, .10)
    def son(q, e): x, y, z = np.abs(q[:, 0]), q[:, 1], q[:, 2] - e[2]; k = (z + .25 * x + .0215) / .0105; return hx('#c8142c'), np.clip((.30 - np.abs(k % 1 - .5)) / .10, 0, 1) * np.clip((1.02 - np.abs(k)) / .05, 0, 1) * np.clip((x - .034) / .002, 0, 1) * np.clip((.064 - x) / .002, 0, 1) * (y < e[1] + .045) * .9
    T.da('#c0825a', son, '#a8453f'); T.mat('#7a4a1c', dich); T.may('#2a1710', .85)
    if os.environ.get('NET'): m = T.cho('head') + T.huong('head', (0, -.05, .05)); return dict(mat=(m, tuple(T.huong('head', (.25, -1, .02))), .36))
    chan_toc = lambda q: q[:, 2] - e[2] - np.interp(q[:, 1] - e[1], [-.03, .0, .045, .072, .085, .115, .14, .2], [.060, .056, .024, -.016, -.022, .010, -.050, -.066])
    sau = T.huong('head', (0, 1, .1)); bay = lambda p, u: 1.6 * sau * max(0, 1 - 2.2 * u) + np.tile(gio + V(0, 0, .30 * (1 - u) - .16), (len(p), 1)) + .28 * np.c_[np.zeros(len(p)), np.sin(p[:, 0] * 7 + p[:, 2] * 5), np.cos(p[:, 0] * 8 + p[:, 1] * 6)]
    T.toc(chan_toc, lambda q: .62 + .14 * np.sin(q[:, 0] * 60), bay, ['#1c0f0d', '#26140f', '#331a12', '#3f2016'], n=90000, chum=420, r=.00042)
    # ---- Quần áo nhiều lớp ----
    X = {b: n.X[b][0] for b in n.X}; zn, zv, zh = X['spine02'][2], X['upperarm01.L'][2], X['spine05'][2]; nho = lambda *a: np.min(np.stack(a), 0); co_ = X['neck01']
    def xa(q, b): d = X[f'lowerarm01.{b}'] - X[f'upperarm01.{b}']; return (q - X[f'upperarm01.{b}']) @ (d / np.linalg.norm(d))
    def tay_(q, d):
        o = []
        for b_ in 'LR': g = X[f'lowerarm01.{b_}'] - X[f'upperarm01.{b_}']; g = g / np.linalg.norm(g); p = q - X[f'upperarm01.{b_}']; k = p @ g; o.append(np.maximum(d - k, np.minimum(np.linalg.norm(p - k[:, None] * g, axis=1) - .072, .15 - k)))
        return np.maximum(np.minimum(*o), np.minimum(.22 - np.abs(q[:, 0]), zv - .16 - q[:, 2]))
    co_ao = lambda q, r: np.linalg.norm((q - co_ - V(0, -.03, .02)) * [1, .8, 1 / 1.25], axis=1) - r
    eo = lambda q: np.clip(1 - np.abs(q[:, 2] - (zh + .095)) / .03, 0, 1)
    T.ao(lambda q: nho(q[:, 2] - (zh + .080), tay_(q, .205), co_ao(q, .078), np.maximum(np.abs(q[:, 0]) - .128, .105 - co_ao(q, 0))), KEM, lambda q: np.interp(np.abs(q[:, 0]), [.11, .15], [.004, .010]), vien=(.0045, VANG, 'vai_min'), vai=dict(ghim=lambda q: np.maximum(eo(q), np.clip((.055 - np.maximum(xa(q, 'L') * (q[:, 0] > 0), xa(q, 'R') * (q[:, 0] < 0))) / .015, 0, 1)), no=.14, ho=.005, keo=(3, .5, -9)))
    bang_ = lambda q: np.where(q[:, 1] < X['spine02'][1] - .01, 1 + np.abs(q[:, 0] + .60 * (q[:, 2] - zv) + .01) * .86, 0)
    T.ao(lambda q: nho(q[:, 2] - (zh + .076), tay_(q, .018), co_ao(q, .098)), DO, .020, bang=bang_, vien=(.0055, VANG, 'vai_min'), vai=dict(ghim=lambda q: np.maximum(eo(q), np.clip((.112 - co_ao(q, 0)) / .01, 0, 1)), no=.11, ho=.015))
    T.ao(lambda q: nho(q[:, 2] - (zh + .055), (zh + .135 + .012 * np.cos(q[:, 0] * 18)) - q[:, 2], .2 - np.abs(q[:, 0])), NAU, .036, loai='da_tron', vien=(.0055, '#4a2814', 'da_tron'))
    gx = X['lowerleg01.L'][2]; T.ao(lambda q: nho((zh + .095) - q[:, 2], q[:, 2] - (gx - .07), .25 - np.abs(q[:, 0])), THAM, .016, vai=dict(ghim=lambda q: np.maximum(np.clip((q[:, 2] - zh - .06) / .02, 0, 1), np.clip((gx - .05 - q[:, 2]) / .01, 0, 1)), no=.10, ho=.007))
    fz = X['foot.L'][2]; day_ = T.goc[nt.tach(['body'])[0], 2].min()
    for ben, x0 in (('L', 1), ('R', -1)):
        cao = gx - .085; v, t, A = T.ao(lambda q: nho(cao + .02 * np.cos(np.arctan2(q[:, 1] + .02, q[:, 0] - x0 * .13)) - q[:, 2], q[:, 0] * x0), NAU, lambda q: .010 + .006 * np.clip((day_ + .03 - q[:, 2]) / .015, 0, 1), lambda q: .0018 * np.sin(q[:, 2] * 85 + 2 * q[:, 1] * 20) * np.exp(-((q[:, 2] - fz - .05) / .05) ** 2), ve=lambda q, c: tron(c, hx('#38200f'), np.clip((day_ + .024 - q[:, 2]) / .004, 0, 1)), loai='da_tron')
        k = A[t].mean(1)[:, 2] > cao - .055; p, h = td.rai(v, t[k], 9000, 3); td.long(p, h * .8 + T.huong(f'lowerleg01.{ben}', (0, 0, -.9)), .055, .0011, ['#e9d9b8', '#cdb48a', '#f3e8d0'], 2, n_chum=500, cong_=.25)
        for z0 in (.30, .42): T.ao(lambda q: nho(q[:, 2] - (fz + z0 * .55), (fz + z0 * .55 + .014) - q[:, 2], q[:, 0] * x0), '#4a2814', .0145, loai='da_tron', vien=(.0025, '#38200f', 'da_tron'))
        d = X[f'lowerarm01.{ben}']; h_ = X[f'wrist.{ben}'] - d; l = np.linalg.norm(h_); h_ /= l; T.ao(lambda q: nho(.07 - np.linalg.norm(np.cross(q - d, h_), axis=1), (q - d) @ h_ - l * .38, l * .93 - (q - d) @ h_), NAU, .007, loai='da_tron', vien=(.0045, VANG, 'vai_min'), nhom=('body',))
        for z0 in (.52, .66, .80): T.ao(lambda q: nho(.07 - np.linalg.norm(np.cross(q - d, h_), axis=1), (q - d) @ h_ - l * z0, l * (z0 + .035) - (q - d) @ h_), DO, .0095, vien=(.0022, DO, 'vai_min'), nhom=('body',))
    # Lông thú vai trái, cài vòng xương
    v, t, A = T.ao(lambda q: nho(q[:, 0] - .055, .070 - xa(q, 'L') + .02 * np.sin(q[:, 1] * 40), co_ao(q, .092), q[:, 2] - (zv - .055)), '#8a5a34', .020, loai='da_thu'); p, h = td.rai(v, t, 26000, 5); h *= np.sign((h * s_phap(T, p)).sum(1, keepdims=True)); td.long(p, h * .55 + V(.55, .1, -.45), .070, .0011, ['#a8692f', '#c98d4a', '#7d4a22', '#e0b878'], 2, n_chum=900, cong_=.3)
    r = np.linspace(0, 6.283, 60); c = T.diem('spine01', V(.075, X['spine01'][1] - .112, zv + .004)); c = T.day_ra(c[None], .056)[0]; f = T.huong('spine01', (.25, -1, .25)); f /= np.linalg.norm(f); a_ = np.cross(f, (0, 0, 1)); a_ /= np.linalg.norm(a_); b_ = np.cross(f, a_); ong_cong(c + .046 * (np.cos(r)[:, None] * a_ + np.sin(r)[:, None] * b_), .011 + .0015 * np.sin(r * 5), '#d8c494', 'xuong', 14)
    # Khoá thắt lưng bằng vỏ xoắn
    c = T.diem('spine05', V(0, X['spine05'][1] - .2, zh + .095)); i = T.cay.query(c)[1]; f = T.bn[i]; c = T.bv[i] + f * .056; a_ = np.cross(f, (0, 0, 1)); a_ /= np.linalg.norm(a_); b_ = np.cross(f, a_); r = np.linspace(0, 6.283 * 2.6, 90); k = .046 * (1 - .92 * r / r[-1]); ong_cong(c + (k * np.cos(r))[:, None] * a_ + (k * np.sin(r))[:, None] * b_ + f * (np.linspace(0, .012, 90))[:, None], np.linspace(.0105, .005, 90), '#d8c494', 'xuong', 12)
    # ---- Vạt áo và dải lụa ----
    T.vay(zh + .085, .30, .10, KEM, (20, 160), ho=.010, bo=(236, 338), vien=(.004, VANG, 'vai_min'), ro=.020)
    T.vay(zh + .095, .235, .11, DO, (35, 180), ho=.022, bo=(228, 346), vien=(.0045, VANG, 'vai_min'), ro=.034)
    bay1 = lambda p, u: gio + V(0, .25 * math.sin(5 * u + 1), .30 - .55 * u + .2 * math.sin(4 * u)); lung = T.diem('spine05', X['spine05'] + V(0, .13, .09)); hd = T.diem('head', X['head'] + V(0, .095, .06))
    for d, w, l, r, p in ((hd, (0, .3, 1), 1.0, .06, 0), (hd + V(0, .02, -.03), (0, -.2, 1), .82, .05, 2.2), (lung, (0, .4, 1), .95, .15, 1), (lung + V(0, -.05, 0), (.1, -.3, 1), .75, .13, 3.4)): T.lua(d, w, l, r, DO, bay1, .08, 1.4, p, VANG, duoi=.35, nep=.007)
    # Băng trán
    bt = lambda q: e[2] + .047 - .10 * (q[:, 1] - e[1]); T.ao(lambda q: nho(q[:, 2] - bt(q) + .008, bt(q) + .008 - q[:, 2]), DO, .004, vien=(.0022, VANG, 'vai_min'), nhom=('body',))
    c = T.diem('head', V(0, e[1] - .06, e[2] + .049)); i = T.cay.query(c)[1]; f = T.bn[i]; c = T.bv[i] + f * .008; a_ = np.cross(f, (0, 0, 1)); a_ /= np.linalg.norm(a_); b_ = np.cross(f, a_); r = np.linspace(0, 6.283 * 2.2, 60); k = .014 * (1 - .92 * r / r[-1]); ong_cong(c + (k * np.cos(r))[:, None] * a_ + (k * np.sin(r))[:, None] * b_, np.linspace(.0034, .002, 60), '#d8c494', 'xuong', 10)
    # Giáo mũi xương, cán quấn dây, tua đỏ
    k = T.cho; tam = (k('finger3-1.R') + k('finger3-2.R') + k('finger3-3.R', True) + k('finger4-2.R')) / 4; TR = .56; u = np.linspace(-1.15, TR, 60); ong_cong(tam + GIAO * u[:, None], .0165 + .001 * np.sin(u * 30), '#8a5a34', 'go', 14); mui = tam + GIAO * TR; ong_cong(mui + GIAO * np.linspace(-.06, .32, 24)[:, None], np.interp(np.linspace(0, 1, 24), [0, .12, .3, 1], [.018, .036, .042, .002]), '#d9caa0', 'xuong', 6)
    for i, p in enumerate((0, 1.5, 3)): T.lua(mui - GIAO * .05, (0, .3, 1), .36 - .04 * i, .045, DO, bay1, .10, 1.4, p, None, duoi=.6, ho=-1, nep=.004)
    ong_cong(mui + GIAO * np.linspace(-.13, -.01, 90)[:, None] + .020 * np.c_[np.zeros(90), np.cos(np.arange(90) * .7), np.sin(np.arange(90) * .7)], .0045, VANG, 'da_thu', 6)
    m = T.cho('head') + T.huong('head', (0, -.05, .07)); T.d = dict(mat=(m, (-.35, -1, .02), .50), than=((T.cho('spine02') + T.cho('spine05')) / 2, (-.1, -1, .1), .95), tay_L=(T.cho('finger3-1.L'), (-.3, -1, .2), .36), tay_R=(T.cho('finger3-1.R'), (-.2, -1, .1), .36), chan=((T.cho('foot.L') + T.cho('foot.R')) / 2, (-.2, -1, .2), 1.1), x=-.04, m2=(T.cho('eye.L') + T.huong('head', (0, 0, .008)), tuple(T.huong('head', (0, -1, 0))), .13)); return T.d
def s_phap(T, p): return T.bn[T.cay.query(p)[1]]
NET = {'ma_phi_van': dict(mouthSmile=1.05, mouthUpperUp=1.0, mouthLowerDown=.6, jawOpen=.08, browDown=.8, browOuterUp=.3, cheekSquint=1.4, eyeSquint=.42, noseSneer=.35)}
# ---------- Bốn khuôn mặt để chọn cho Mã Phi Vân ----------
KIEU_MAT = {
    'van_a': dict(da='#e0a57e', moi='#c2605c', mat='#6a3d1c', cd=dict(mat=1.50, cam=.05, ngan=.15, xa=.006, rong=.10, mui=.70, mieng=.92, ma=.5), sac=(.75, 0, .25), goc=-20, dau=(2, 6), toc='duoi_ngua', mau=['#2a1510', '#3a1d14', '#4d2817'], net=dict(mouthSmile=.95, mouthUpperUp=.8, mouthLowerDown=.3, jawOpen=.10, cheekSquint=.9, browOuterUp=.35, browInnerUp=.25, eyeWide=.3), may=(.85, .3), chinh={'eyes__@_eye_corner2_up': .3}),
    'van_b': dict(da='#e6b18d', moi='#a83a40', mat='#4a2a18', cd=dict(mat=1.36, cam=.11, ngan=.08, xa=.005, rong=.07, mui=.70, mieng=.88, ma=.1), sac=(.85, 0, .15), goc=16, dau=(4, -5), toc='xoa', mau=['#100b0e', '#1a1115', '#261820'], net=dict(mouthSmileLeft=.60, mouthSmileRight=.25, browDown=.30, browOuterUp=.45, eyeWide=.2, cheekSquint=.2), may=(.80, .6), chinh={'eyes__@_eye_corner2_up': 1., 'eyes__@_eye_height2_decr': .5}),
    'van_c': dict(da='#c98a60', moi='#b5574c', mat='#8a5a22', cd=dict(mat=1.42, cam=.0, ngan=.12, xa=.006, rong=.09, mui=.80, mieng=1.04, ma=.35), sac=(.55, .15, .30), goc=-14, dau=(0, 9), toc='ngan', mau=['#3a1a0e', '#522611', '#6b3416'], net=dict(mouthSmileLeft=1.15, mouthSmileRight=.55, mouthUpperUpLeft=.9, mouthUpperUpRight=.3, mouthDimpleLeft=.5, browOuterUpLeft=.9, browDownRight=.6, cheekSquintLeft=.8, jawOpen=.04, eyeWide=.45), may=(1.05, .2), chinh=dict(nose__nose_point_up=.5)),
    'van_d': dict(da='#d99a72', moi='#b84a48', mat='#5a3418', cd=dict(mat=1.42, cam=.04, ngan=.11, xa=.005, rong=.08, mui=.74, mieng=.95, ma=.25), sac=(.70, .08, .22), goc=18, dau=(-2, -4), toc='bim', mau=['#1c100d', '#2c1812', '#3f2217'], net=dict(mouthSmile=.55, browInnerUp=.35, eyeWide=.4, cheekSquint=.45, mouthDimple=.3), may=(.85, .1), chinh={'eyes__@_eye_corner2_up': .15})}
def khuon_mat(ten):
    k = KIEU_MAT[ten]; n = Nguoi(nam=.0, gia=.0, co=.58, beo=.34, cao=.8, can_doi=1., nguc=.34, chac=1., sac=k['sac']); [n.chinh(a, b) for a, b in ({'cheek__@_cheek_bones_incr': .25, 'mouth__mouth_upperlip_volume_incr': .35, 'mouth__mouth_lowerlip_volume_incr': .35, 'neck__neck_scale_vert_decr': .7, 'eyes__@_eye_height1_incr': .5, 'eyes__@_eye_height2_incr': .7, 'eyes__@_eye_height3_incr': .5, 'head__head_oval': .3} | k['chinh']).items()]; n.cach_dieu(**k['cd'])._khop(); n.mat(**k['net']); e = n.X['eye.L'][0]; n.phong = {'head': 1.12}; T = Tuong(n, 1.16, k['goc'])
    zc = n.X['neck02'][0][2]
    tran = lambda q: q[:, 2] - e[2] - np.interp(q[:, 1] - e[1], [-.03, .0, .045, .072, .085, .115, .14, .2], [.066, .062, .028, -.014, -.020, .010, -.050, -.066])
    for b in 'LR': x0 = 1 if b == 'L' else -1; n.khung(); n.tay(b, n.cho(f'upperarm01.{b}') + V(.13 * x0, -.04, -.44), (.4 * x0, 1, 0))
    n.them('head', y=k['dau'][0], z=-k['goc'] * .45 + k['dau'][1] * .4, x=-2); T.xong(0); may = T.cho('eye.L') * .5 + T.cho('eye.R') * .5 + V(.2, -3.2, .05); T.da(k['da'], lambda q, e_: (hx(k['mau'][0]) * .8, np.clip(tran(q) / .006, 0, 1) * (q[:, 2] > zc)), k['moi']); T.mat(k['mat'], may); T.may('#24140e', *k['may'][:1], cao=.0190 * k['cd']['mat'] ** .5, xech=k['may'][1] * .4); goc_ = T.diem
    DO, KEM, VANG = '#b8182a', '#efe0c2', '#d99a3a'; X = {b: n.X[b][0] for b in n.X}; zv, zn, co_ = X['upperarm01.L'][2], X['spine02'][2], X['neck01']; nho = lambda *a: np.min(np.stack(a), 0); co_ao = lambda q, r: np.linalg.norm((q - co_ - V(0, -.03, .02)) * [1, .8, .8], axis=1) - r
    def xa(q, b): d = X[f'lowerarm01.{b}'] - X[f'upperarm01.{b}']; return (q - X[f'upperarm01.{b}']) @ (d / np.linalg.norm(d))
    ta = lambda q, d: np.maximum(d - np.where(q[:, 0] > 0, xa(q, 'L'), xa(q, 'R')), .16 - np.abs(q[:, 0])); gon = lambda q: .0022 * np.sin(q[:, 2] * 60 + 3 * np.sin(q[:, 0] * 16 + q[:, 1] * 9))
    T.ao(lambda q: nho(q[:, 2] - zn + .25, ta(q, .16), co_ao(q, .080)), KEM, .005, gon, vien=(.004, VANG, 'vai_min')); T.ao(lambda q: nho(q[:, 2] - zn + .25, ta(q, .02), co_ao(q, .100)), DO, .012, gon, vien=(.005, VANG, 'vai_min'), bang=lambda q: np.where(q[:, 1] < X['spine02'][1] - .01, 1 + np.abs(q[:, 0] + .60 * (q[:, 2] - zv) + .01) * .86, 0))
    v, t, A = T.ao(lambda q: nho(q[:, 0] - .055, .070 - xa(q, 'L') + .02 * np.sin(q[:, 1] * 40), co_ao(q, .092), q[:, 2] - (zv - .055)), '#8a5a34', .018, loai='da_thu'); p, h = td.rai(v, t, 26000, 5); h *= np.sign((h * s_phap(T, p)).sum(1, keepdims=True)); td.long(p, h * .55 + V(.3, 0, -.6), .070, .0009, ['#a8692f', '#c98d4a', '#7d4a22', '#e0b878'], 2, n_chum=900, cong_=.3)
    if os.environ.get('TROC'): return dict(mat=(T.cho('head') + V(0, 0, .045), (.02, -1, .03), .45), x=0)
    H = lambda *a: T.huong('head', a); trai = lambda q: tran(q)
    gio = V(.42, .55, -.70); long_ = lambda p, u: np.tile(gio, (len(p), 1)) + .25 * np.c_[np.sin(p[:, 2] * 9), np.zeros(len(p)), np.cos(p[:, 0] * 8 + p[:, 2] * 5) * .5]; re = .012 if ten != 'van_b' else -.0
    che = lambda q: np.where(q[:, 1] < e[1] + .028, tran(q), -1)  # vùng mọc tóc mái
    def mai(dai, lech, n_=9000): T.toc(che, lambda q: dai * (1 + .25 * np.abs(q[:, 0] - lech) / .05), lambda p, u: np.tile(H(0, -.1, -1), (len(p), 1)), k['mau'], n=n_, chum=60, buoc=16, r=.00042, vuot=lambda q: np.c_[(q[:, 0] - lech) * 22, np.full(len(q), -.75), np.full(len(q), -.35)], len_=.40, song=.05, xoe=.10, seed=3, ho=.005)
    if k['toc'] == 'duoi_ngua':
        g_ = T.cho('head') + H(0, .135, .175) * 1.16; T.toc(tran, .46, lambda p, u: np.tile(V(.75, .25, .35 - 1.3 * u), (len(p), 1)), k['mau'], n=70000, chum=260, buoc=34, r=.00042, gom=g_, xoe=.35, song=.25); ong_cong(g_ + .024 * np.array([np.cos(a) * H(1, 0, 0) + np.sin(a) * H(0, -.55, .83) for a in np.linspace(0, 6.3, 40)]), .012, DO, 'lua'); mai(.075, .025); bd = lambda q: q[:, 1] - e[1] - .062 - .25 * (q[:, 2] - e[2]); T.ao(lambda q: nho(bd(q) + .013, .013 - bd(q), q[:, 2] - e[2] - .012), DO, .013, vien=(.0025, VANG, 'vai_min'), nhom=('body',))
        for p_, w_ in ((0, .055), (2, .045)): T.lua(g_, (0, .3, 1), .55, w_, DO, lambda p, u: V(1, .2, .3 - 1.1 * u), .08, 1.4, p_, VANG, duoi=.35, nep=.006)
    elif k['toc'] == 'xoa': T.toc(tran, .62, long_, k['mau'], n=90000, chum=420, r=.00042, vuot=lambda q: np.c_[(q[:, 0] + .018) * 20, np.full(len(q), .75), np.full(len(q), -.35)], len_=.22, song=.18, xoe=.12, lac_=0, sach=True)
    elif k['toc'] == 'ngan': T.toc(tran, .21, lambda p, u: np.tile(V(.10, .05, -1), (len(p), 1)) + .7 * H(0, 1, 0) * (1 - u), k['mau'], n=70000, chum=300, r=.00042, vuot=lambda q: np.c_[(q[:, 0] - .02) * 12, np.full(len(q), 1.), np.full(len(q), -.25)], len_=.38, song=.28, xoe=.22, sach=True)
    else:
        g_ = T.cho('head') + H(.055, .055, -.01) * 1.16; q = cong([g_, g_ + V(.05, -.06, -.13), g_ + V(.04, -.15, -.30), g_ + V(0, -.17, -.48)], 90); q = T.day_ra(q, .035); T.toc(tran, .03, lambda p, u: np.tile(V(0, -.2, -1), (len(p), 1)), k['mau'], n=60000, chum=260, buoc=26, r=.00042, gom=g_, xoe=.1, song=.05); g = RIENG(8); S = []; m_ = 90; t_ = np.linspace(0, 1, m_)
        for j in range(3): ph = 6.283 * (t_ * 5.2 + j / 3); to = (.021 * (1 - .45 * t_))[:, None]; tim = q + to * (np.cos(ph)[:, None] * V(1, .1, 0) + .62 * np.sin(2 * ph)[:, None] * V(0, 1, .1)); o = g.normal(size=(6000, 1, 2)); o *= np.minimum(1, 1.6 / np.linalg.norm(o, axis=2, keepdims=True)) * .0095; S.append(tim[None] + (o[..., :1] * V(1, 0, .2) + o[..., 1:] * V(0, 1, .2)) * (1 - .4 * t_)[None, :, None])
        S = np.concatenate(S); T.soi(S, .00042, np.array([hx(c) for c in k['mau']])[g.randint(0, 3, len(S))] * g.uniform(.8, 1.3, (len(S), 1))); mai(.085, .035)
        for i_ in (2, 82): a = q[i_]; ong_cong(a + .024 * (1 - .4 * i_ / 90) * np.array([np.cos(x) * V(1, 0, 0) + np.sin(x) * V(0, 1, .2) for x in np.linspace(0, 6.3, 30)]), .008, DO, 'lua')
    if k['toc'] in ('xoa', 'ngan'): bt = lambda q: e[2] + .056 - .10 * (q[:, 1] - e[1]); T.ao(lambda q: nho(q[:, 2] - bt(q) + .006, bt(q) + .006 - q[:, 2]), DO, .007, vien=(.002, VANG, 'vai_min'), nhom=('body',))
    m = T.cho('head') + V(0, 0, .045); return dict(mat=(m, (.02, -1, .03), .62), x=0)
TUONG = {'ma_phi_van': (ma_phi_van, 'ky_nguyen')} | {k: (lambda k=k: khuon_mat(k), 'ky_nguyen') for k in KIEU_MAT}
