"""Thân người đúng giải phẫu, dựng từ mẫu MakeHuman (giấy phép CC0) đặt ở thư mục KHUON.
Người(...) trộn vóc dáng; .mat(...) đặt nét mặt bằng cử động cơ mặt; .tao_dang(...) xoay khớp; .luoi(...) trả về lưới mịn kèm mặt nạ màu."""
import os, json, gzip, math, functools
import numpy as np, bpy
KHUON = os.environ.get('KHUON', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'khuon_nguoi'))
V = lambda *a: np.array(a, float)
DOI = lambda P: np.c_[P[:, 0], -P[:, 2], P[:, 1]] * .1  # từ hệ của mẫu (đề xi mét, y hướng lên) sang mét, mặt nhìn về -y
def quay_truc(k, goc): k = np.asarray(k, float) / np.linalg.norm(k); g = math.radians(goc); K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]]); return np.eye(3) + math.sin(g) * K + (1 - math.cos(g)) * K @ K
def quay_toi(a, b):
    """Ma trận xoay ngắn nhất đưa hướng a về hướng b."""
    a, b = np.asarray(a, float) / np.linalg.norm(a), np.asarray(b, float) / np.linalg.norm(b); c = np.cross(a, b); s = np.linalg.norm(c); return np.eye(3) if s < 1e-8 else quay_truc(c, math.degrees(math.atan2(s, a @ b)))
@functools.lru_cache(None)
def _mau():
    v, vt, f, ft, nhom = [], [], [], [], {}; g = ''
    for l in open(f'{KHUON}/3dobjs/base.obj'):
        q = l.split()
        if not q: continue
        if q[0] == 'v': v.append([float(x) for x in q[1:4]])
        elif q[0] == 'vt': vt.append([float(x) for x in q[1:3]])
        elif q[0] in 'og': g = q[1]
        elif q[0] == 'f': s = [x.split('/') for x in q[1:]]; nhom.setdefault(g, []).append(len(f)); f.append([int(x[0]) - 1 for x in s]); ft.append([int(x[1]) - 1 for x in s])
    return np.array(v), np.array(vt), f, ft, nhom
@functools.lru_cache(None)
def _dich(ten):
    """Một phép biến dạng của mẫu: (chỉ số đỉnh, độ dời)."""
    for d in (f'{KHUON}/targets/{ten}.target.gz', f'{KHUON}/targets/{ten}.target', f'{KHUON}/faceunits/{ten}.target'):
        if os.path.exists(d):
            D = [l.split() for l in (gzip.open(d, 'rt') if d.endswith('gz') else open(d)) if l.strip() and l[0] not in '#"']; return np.array([int(q[0]) for q in D], int), np.array([[float(x) for x in q[1:4]] for q in D]).reshape(-1, 3)
    raise FileNotFoundError(ten)
@functools.lru_cache(None)
def _xuong(): d = json.load(open(f'{KHUON}/rigs/standard/rig.default.json')); return d
@functools.lru_cache(None)
def _nang():
    w = json.load(open(f'{KHUON}/rigs/standard/weights.default.json'))['weights']; ten = list(_xuong()); M = np.zeros((len(_mau()[0]), len(ten)), 'f4')
    for i, b in enumerate(ten):
        for j, x in w.get(b, []): M[j, i] = x
    s = M.sum(1, keepdims=True); M[s[:, 0] == 0, ten.index('head')] = 1; return M / np.maximum(M.sum(1, keepdims=True), 1e-6)
def _ba(x, a, b, c): return {a: max(0, 1 - 2 * x), b: 1 - abs(2 * x - 1), c: max(0, 2 * x - 1)}
class Nguoi:
    def __init__(s, nam=1., gia=.0, co=.5, beo=.5, cao=.5, can_doi=.6, nguc=.5, chac=.6, sac=(.6, .25, .15), **chinh):
        """nam 0..1; gia 0 (trẻ) .. 1 (lão); co: cơ bắp; beo; cao: 0..1; can_doi: tỉ lệ thân; sac: phần nét châu Á, châu Phi, châu Âu; chinh: tên biến dạng (dùng __ thay / và _ thay -) và độ mạnh."""
        s.P = _mau()[0].copy(); s.xoay = {}; s.phong = {}; s.nhin = (0, 0)
        for gt, wg in (('male', nam), ('female', 1 - nam)):
            for tu, wt in (('young', 1 - gia), ('old', gia)):
                if wg * wt < 1e-3: continue
                for r, wr in zip(('asian', 'african', 'caucasian'), sac): s._them(f'macrodetails/{r}-{gt}-{tu}', wg * wt * wr)
                for m, wm in _ba(co, 'minmuscle', 'averagemuscle', 'maxmuscle').items():
                    for b, wb in _ba(beo, 'minweight', 'averageweight', 'maxweight').items():
                        w = wg * wt * wm * wb; q = f'{gt}-{tu}-{m}-{b}'
                        if w < 1e-3: continue
                        s._them(f'macrodetails/universal-{q}', w); s._them(f'macrodetails/height/{q}-{"max" if cao > .5 else "min"}height', w * abs(2 * cao - 1)); s._them(f'macrodetails/proportions/{q}-{"ideal" if can_doi > .5 else "uncommon"}proportions', w * abs(2 * can_doi - 1))
                        if gt == 'female': [s._them(f'breast/{q}-{c}-{h}', w * wc * wh, True) for c, wc in _ba(nguc, 'mincup', 'averagecup', 'maxcup').items() for h, wh in _ba(chac, 'minfirmness', 'averagefirmness', 'maxfirmness').items()]
        for t, w in chinh.items(): s.chinh(t, w)
    def _them(s, ten, w, bo=False):
        if abs(w) < 1e-4: return
        try: i, d = _dich(ten)
        except FileNotFoundError:
            if bo or 'height' in ten or 'proportions' in ten: return
            raise
        s.P[i] += d * w
    def chinh(s, ten, w):
        """Chỉnh chi tiết, ví dụ 'nose__nose_point_up' hay 'cheek__@_cheek_bones_incr' (@ là cả hai bên)."""
        t = ten.replace('__', '/').replace('_', '-'); [s._them(q, w) for q in ((t.replace('@', 'l'), t.replace('@', 'r')) if '@' in t else (t,))]; return s
    def mat(s, **k):
        """Nét mặt: tên cử động cơ mặt và độ mạnh, ví dụ mouthSmile=.6 (cả hai bên), browInnerUp=.4."""
        for t, w in k.items(): [s._them(q, w) for q in ([t] if os.path.exists(f'{KHUON}/faceunits/{t}.target') else [t + 'Left', t + 'Right'])]
        return s
    def cach_dieu(s, mat=1.2, cam=.15, mui=.85, mieng=1., ma=.2, ngan=.12, xa=.004, rong=.05):
        """Nét cách điệu: mắt to, cằm thon, mũi nhỏ, má đầy. Gọi trước _khop."""
        P = DOI(s.P); T = lambda g: P[tach([g])[0]]; eL, eR = T('helper-l-eye'), T('helper-r-eye'); cs = [(x.max(0) + x.min(0)) / 2 for x in (eL, eR)]; e = cs[0]; tren = np.clip((P[:, 2] - (e[2] - .135)) / .03, 0, 1) * (P[:, 2] > e[2] - .135)
        dau = np.clip((P[:, 2] - (e[2] - .10)) / .07, 0, 1); dau = dau * dau * (3 - 2 * dau) * (np.abs(P[:, 0]) < .12); P[:, 0] *= 1 + rong * dau; Pz = P[:, 2] - e[2]; muc = e[2] - .105; g_ = np.interp(P[:, 2], [muc - .07, muc - .004, e[2] - .070, e[2] - .036, e[2] - .012], [0, 1, .34, .20, 0]); mat_ = np.clip((e[1] + .10 - P[:, 1]) / .06, 0, 1) * tren; P[:, 2] += g_ * ngan * .105 * mat_
        for x in (-1, 1): c = V(x * abs(cs[0][0]) * (1 + rong), cs[0][1], cs[0][2]); P[:, 0] += x * xa * np.exp(-(np.sum(((P - c) / [.024, .036, .024]) ** 2, 1)) ** 2)
        cs = [np.array([np.sign(c[0]) * (abs(c[0]) * (1 + rong) + xa), c[1], c[2]]) for c in cs]
        k = np.clip((e[2] - .018 - P[:, 2]) / .075, 0, 1); k = k * k * (3 - 2 * k) * tren * np.clip((e[1] + .13 - P[:, 1]) / .06, 0, 1); P[:, 0] *= 1 - cam * k; P[:, 2] += cam * .055 * k * k
        g = lambda c, r, m=2: np.exp(-np.sum(((P - c) / r) ** 2, 1) ** (m / 2)); mu = V(0, e[1] - .022, e[2] - .034 + ngan * .02); w = g(mu, V(.020, .026, .020)); D = (P - mu) * (mui - 1); D[:, 1] *= .8; P += D * w[:, None]; mi = V(0, e[1] - .014, e[2] - .066 + ngan * .035); P += (P - mi) * [1, .2, 1] * ((mieng - 1) * g(mi, V(.034, .04, .017)))[:, None]
        for x in (-1, 1): c = V(x * .040, e[1] + .002, e[2] - .040); P += V(x * .35, -1, .1) * (.0042 * ma * g(c, V(.020, .03, .020)))[:, None]
        N = P.copy()
        for c in cs: w = g(c, V(.0235, .034, .0205), 4); N += (P - c) * [1, .85, 1.06] * ((mat - 1) * w)[:, None]
        P = N; s.P = np.c_[P[:, 0], P[:, 2], -P[:, 1]] * 10; return s
    def _khop(s):
        s.nghi = DOI(s.P)  # hình lúc đứng nghỉ, mặt chưa có nét
        P = DOI(s.P); _, _, f, _, nh = _mau(); C = {k: P[np.unique(np.concatenate([f[i] for i in q]))].mean(0) for k, q in nh.items() if k.startswith('joint')}; g = lambda e: C[e['cube_name']] if e['strategy'] == 'CUBE' else P[e['vertex_index']] if e['strategy'] == 'VERTEX' else P[e['vertex_indices']].mean(0); s.X = {b: (g(d['head']), g(d['tail']), d['parent']) for b, d in _xuong().items()}
        s.thu_tu = []; con = dict(s.X)
        while con: [(s.thu_tu.append(b), con.pop(b)) for b in list(con) if con[b][2] == '' or con[b][2] not in con]
        return s
    def khung(s):
        """Tính vị trí mọi xương từ s.xoay: {xương: ma trận xoay thế giới áp thêm lên cha} hoặc ('toi', hướng, vặn)."""
        G = {}
        for b in s.thu_tu:
            h, t, c = s.X[b]; Rc, Tc = G[c] if c else (np.eye(3), np.zeros(3)); x = s.xoay.get(b); R = Rc
            if x is not None:
                if isinstance(x, tuple): k = np.cbrt(abs(np.linalg.det(Rc))); d = x[1] / np.linalg.norm(x[1]); R = quay_truc(d, x[2]) @ quay_toi(Rc @ (t - h), d) @ Rc
                else: R = Rc @ x if b in s.phong_rieng else x @ Rc
            R = R * s.phong.get(b, 1.); p = Rc @ h + Tc; G[b] = (R, p - R @ h)
        s.G = G; return G
    phong_rieng = ()
    def cho(s, b, cuoi=False): h, t, _ = s.X[b]; R, T = s.G[b]; return R @ (t if cuoi else h) + T
    def dat(s):
        """Đỉnh sau khi tạo dáng."""
        P = DOI(s.P); W = _nang(); ten = list(_xuong()); s.khung(); R = np.stack([s.G[b][0] for b in ten]); T = np.stack([s.G[b][1] for b in ten]); return np.einsum('vb,bij,vj->vi', W, R, P, optimize=True) + W @ T
    # ---- Tạo dáng ----
    def huong(s, b, d, van=0.): s.xoay[b] = ('toi', V(*d), van); return s
    def them(s, b, x=0, y=0, z=0): s.xoay[b] = quay_truc((0, 0, 1), z) @ quay_truc((0, 1, 0), y) @ quay_truc((1, 0, 0), x); return s
    def tay(s, ben, dich, cui, van=0., ban=None):
        """Đưa cổ tay tới dich, khuỷu chĩa về hướng cui. ben: 'L' hoặc 'R'."""
        s.khung(); A = s.cho(f'upperarm01.{ben}'); l1 = np.linalg.norm(s.X[f'lowerarm01.{ben}'][0] - s.X[f'upperarm01.{ben}'][0]); l2 = np.linalg.norm(s.X[f'wrist.{ben}'][0] - s.X[f'lowerarm01.{ben}'][0]); K, D = _hai_doan(A, V(*dich), l1, l2, V(*cui))
        for b in ('upperarm01', 'upperarm02'): s.huong(f'{b}.{ben}', K - A)
        for i, b in enumerate(('lowerarm01', 'lowerarm02')): s.huong(f'{b}.{ben}', D - K, van * (i + .3) / 2)
        return s
    def chan(s, ben, dich, goi, ban=None):
        s.khung(); A = s.cho(f'upperleg01.{ben}'); l1 = np.linalg.norm(s.X[f'lowerleg01.{ben}'][0] - s.X[f'upperleg01.{ben}'][0]); l2 = np.linalg.norm(s.X[f'foot.{ben}'][0] - s.X[f'lowerleg01.{ben}'][0]); K, D = _hai_doan(A, V(*dich), l1, l2, V(*goi))
        for b in ('upperleg01', 'upperleg02'): s.huong(f'{b}.{ben}', K - A)
        for b in ('lowerleg01', 'lowerleg02'): s.huong(f'{b}.{ben}', D - K)
        if ban is not None: s.huong(f'foot.{ben}', ban)
        return s
    def nam_tay(s, ben, do=70, cai=35, xoe=0):
        """Gập ngón: do là góc mỗi đốt. Trục gập lấy theo bàn tay lúc nghỉ."""
        k = lambda b: s.X[f'{b}.{ben}'][0]; ngang = k('finger2-1') - k('finger5-1'); doc = s.X[f'finger3-1.{ben}'][0] - s.X[f'wrist.{ben}'][0]; ngang = ngang / np.linalg.norm(ngang); s.phong_rieng = tuple(set(s.phong_rieng) | {f'finger{i}-{j}.{ben}' for i in range(1, 6) for j in (1, 2, 3)}); sg = 1 if ben == 'R' else -1
        for i in range(2, 6):
            for j in (1, 2, 3): s.xoay[f'finger{i}-{j}.{ben}'] = quay_truc(ngang, sg * -(do * (1, 1.15, .8)[j - 1] * (1 + .06 * (i - 3)))) @ (quay_truc(np.cross(ngang, doc), (3.5 - i) * xoe) if j == 1 else np.eye(3))
        for j in (1, 2, 3): s.xoay[f'finger1-{j}.{ben}'] = quay_truc(doc, sg * cai * (.9, .5, .3)[j - 1]) @ quay_truc(ngang, -sg * cai * (.2, .5, .9)[j - 1])
        return s
def _hai_doan(A, D, l1, l2, cui):
    d = D - A; L = np.linalg.norm(d); d = d / L; L = min(L, (l1 + l2) * .999); D = A + d * L; a = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = math.sqrt(max(l1 * l1 - a * a, 0)); n = cui - d * (cui @ d); return A + d * a + n / np.linalg.norm(n) * h, D
# ---------- Lưới mịn ----------
def tach(nhom):
    """Mặt lưới và uv của các nhóm tên bắt đầu bằng nhom."""
    _, vt, f, ft, nh = _mau(); i = [q for k, l in nh.items() if any(k.startswith(n) for n in nhom) for q in l]; F, T = [f[q] for q in i], [ft[q] for q in i]; ds = np.unique(np.concatenate(F)); m = {a: b for b, a in enumerate(ds)}; uv = np.zeros((len(ds), 2)); [uv.__setitem__(m[a], vt[b]) for x, y in zip(F, T) for a, b in zip(x, y)]; return ds, [[m[a] for a in x] for x in F], uv
def min_luoi(P, F, cap=2, thuoc=None, day=0., le=0.):
    """Chia nhỏ Catmull-Clark. thuoc: ma trận đỉnh × số thuộc tính, được nội suy theo. day: độ dày nếu là vải."""
    m = bpy.data.meshes.new('t'); m.from_pydata(P.tolist(), [], F); o = bpy.data.objects.new('t', m); bpy.context.collection.objects.link(o); n = 0 if thuoc is None else thuoc.shape[1]
    for i in range(n): a = m.attributes.new(f'a{i}', 'FLOAT', 'POINT'); a.data.foreach_set('value', thuoc[:, i].astype('f4'))
    if day: x = o.modifiers.new('d', 'SOLIDIFY'); x.thickness = day; x.offset = 1
    x = o.modifiers.new('s', 'SUBSURF'); x.levels = x.render_levels = cap; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = e.to_mesh(); q.calc_loop_triangles(); v = np.empty(len(q.vertices) * 3, 'f4'); q.vertices.foreach_get('co', v); t = np.empty(len(q.loop_triangles) * 3, 'i4'); q.loop_triangles.foreach_get('vertices', t); A = np.zeros((len(q.vertices), n), 'f4')
    for i in range(n): b = np.empty(len(q.vertices), 'f4'); q.attributes[f'a{i}'].data.foreach_get('value', b); A[:, i] = b
    e.to_mesh_clear(); bpy.data.objects.remove(o); bpy.data.meshes.remove(m); return v.reshape(-1, 3), t.reshape(-1, 3), A
@functools.lru_cache(None)
def mat_na(ten):
    from PIL import Image; return np.asarray(Image.open(f'{KHUON}/textures/mpfb_{ten}.jpg').convert('L')).astype('f4') / 255
def lay_mau(ten, uv): a = mat_na(ten); h, w = a.shape; return a[np.clip(((1 - uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1)]
def cat_luoi(v, t, A, f):
    """Cắt lưới theo đường f = 0, giữ phần f > 0. Trả về lưới mới và các cạnh ở mép."""
    d = f(A[:, :3]); d = np.where(np.abs(d) < 1e-7, 1e-7, d); X = np.c_[v, A]; them = []; nho = {}; T = []; mep = []
    def g(a, b):
        k = (min(a, b), max(a, b))
        if k not in nho: w = d[a] / (d[a] - d[b]); nho[k] = len(X) + len(them); them.append(X[a] * (1 - w) + X[b] * w)
        return nho[k]
    o = d > 0; n = o[t].sum(1); T += t[n == 3].tolist()
    for x in t[(n > 0) & (n < 3)]:
        i = next(i for i in range(3) if (o[x[i]] and not o[x[(i + 1) % 3]] and not o[x[(i + 2) % 3]]) or (not o[x[i]] and o[x[(i + 1) % 3]] and o[x[(i + 2) % 3]])); a, b, c = int(x[i]), int(x[(i + 1) % 3]), int(x[(i + 2) % 3]); p, q = g(a, b), g(a, c); mep.append((p, q))
        T += [[a, p, q]] if o[a] else [[p, b, c], [p, c, q]]
    X = np.r_[X, np.array(them).reshape(-1, X.shape[1])]; T = np.array(T); u = np.unique(T); m = -np.ones(len(X), int); m[u] = np.arange(len(u)); return X[u, :3], m[T], X[u, 3:], [(m[a], m[b]) for a, b in mep]
def canh_mep(t):
    """Các cạnh chỉ thuộc một tam giác, tức là mép vải."""
    e = np.sort(np.r_[t[:, :2], t[:, 1:], t[:, [2, 0]]], 1); u, n = np.unique(e, axis=0, return_counts=True); return [tuple(x) for x in u[n == 1].tolist()]
def noi_canh(mep):
    """Nối các cạnh mép thành từng đường liền."""
    from collections import defaultdict; k = defaultdict(list); [(k[a].append(b), k[b].append(a)) for a, b in mep if a != b]; xong, D = set(), []
    for dau in sorted(k, key=lambda x: len(k[x]) != 1):
        if dau in xong: continue
        q = [dau]; xong.add(dau)
        while True:
            c = [x for x in k[q[-1]] if x not in xong]
            if not c: break
            q.append(c[0]); xong.add(c[0])
        if len(q) > 5: D.append(q + ([q[0]] if q[0] in k[q[-1]] else []))
    return D
