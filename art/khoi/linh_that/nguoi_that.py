"""Thân người thật: lưới MakeHuman (CC0), trộn vóc dáng, tuổi, nét mặt, biểu cảm; khung xương và da, mắt, tóc."""
import os, gzip, json, math, glob
import numpy as np, bpy
from mathutils import Vector, Matrix, Quaternion
RA = os.environ.get('RA', '/tmp')  # thư mục ảnh xem thử
G = os.environ.get('NGUOI', os.path.dirname(os.path.abspath(__file__))); D = G + '/mpfb2/'
RS = np.random.RandomState; v = np.array
_goc = {}
def goc():
    """Đọc lưới gốc một lần: đỉnh, mặt theo nhóm, toạ độ vải."""
    if _goc: return _goc
    P, T, F, g = [], [], {}, None
    for l in open(D + '3dobjs/base.obj'):
        a = l.split()
        if not a: continue
        if a[0] == 'v': P.append([float(x) for x in a[1:4]])
        elif a[0] == 'vt': T.append([float(x) for x in a[1:3]])
        elif a[0] == 'g': g = a[1]
        elif a[0] == 'f': F.setdefault(g, []).append([[int(y) - 1 for y in x.split('/')[:2]] for x in a[1:]])
    _goc.update(P=v(P), T=v(T), F=F); return _goc
_tg = {}
def muc(ten):
    """Đọc một mục tiêu biến hình: (chỉ số, độ dời)."""
    if ten not in _tg:
        c = [p for p in (f'{D}targets/{ten}.target.gz', f'{G}/faceunits01/targets/{ten}.target', f'{G}/faceunits01/targets/{ten}.target.gz') if os.path.exists(p)]; f = c[0]
        with (gzip.open if f.endswith('gz') else open)(f, 'rt') as h: a = [l.split() for l in h if l.strip() and l[0] not in '#"']
        _tg[ten] = (v([int(x[0]) for x in a], int), v([[float(y) for y in x[1:4]] for x in a]).reshape(-1, 3))
    return _tg[ten]
def nan(nu=0., gia=0., co=.5, beo=.5, cao=.5, chung=dict(asian=1.), can=1., net=None, mat=None):
    """Trộn người. nu: 0 nam, 1 nữ. gia: 0 trẻ (25 tuổi) tới 1 già. co, beo, cao: 0 tới 1, .5 là trung bình. chung: pha nét vùng miền. net: nét riêng {'nose/nose-hump-incr': .6}, tên bắt đầu bằng * thì áp cả hai bên. mat: biểu cảm {'browDownLeft': .5} hoặc 'browDown' cho cả hai bên."""
    P = goc()['P'].copy(); 
    def cong(t, w):
        if abs(w) > 1e-4: i, d = muc(t); P[i] += d * w
    ba = lambda x, a: {('min' + a): max(0, 1 - 2 * x), ('average' + a): 1 - abs(2 * x - 1), ('max' + a): max(0, 2 * x - 1)}
    for gt, wg in (('male', 1 - nu), ('female', nu)):
        for t, wt in (('young', 1 - gia), ('old', gia)):
            for c, wc in chung.items(): cong(f'macrodetails/{c}-{gt}-{t}', wg * wt * wc)
            for m, wm in ba(co, 'muscle').items():
                for b, wb in ba(beo, 'weight').items():
                    w = wg * wt * wm * wb; cong(f'macrodetails/universal-{gt}-{t}-{m}-{b}', w)
                    if cao != .5 and w: cong(f'macrodetails/height/{gt}-{t}-{m}-{b}-{"max" if cao > .5 else "min"}height', w * abs(2 * cao - 1))
                    if w and can: cong(f'macrodetails/proportions/{gt}-{t}-{m}-{b}-{"ideal" if can > 0 else "uncommon"}proportions', w * abs(can))
    for t, w in (net or {}).items():
        a, b = t.split('/')
        for q in (('l-', 'r-') if b[0] == '*' else ('',)): cong(f'{a}/{q}{b.lstrip("*")}', w)
    for t, w in (mat or {}).items():
        for q in ([''] if os.path.exists(f'{G}/faceunits01/targets/faceunits/{t}.target') else ['Left', 'Right']): cong(f'faceunits/{t}{q}', w)
    return P
def doi(P): return np.c_[P[:, 0], -P[:, 2], P[:, 1]] * .1
def nhom_dinh(ten): return np.unique([x[0] for q in goc()['F'][ten] for x in q])
_r = {}
def xuong(loai='game_engine'):
    if loai not in _r: _r[loai] = (json.load(open(f'{D}rigs/standard/rig.{loai}.json')), json.load(open(f'{D}rigs/standard/weights.{loai}.json'))['weights'])
    return _r[loai]
class Nguoi:
    """Một người: lưới, khung xương. P: đỉnh toàn bộ lưới gốc, toạ độ Blender, chân chạm đất, mặt nhìn -y."""
    def __init__(s, ten='nguoi', dau=1., tay=1., **k):
        s.P = doi(nan(**k)); s._cach_dieu(dau, tay); s.P[:, 2] -= s.P[nhom_dinh('body')][:, 2].min(); s.cao = s.P[nhom_dinh('body')][:, 2].max(); s.ten = ten; s._xuong(); s.W = s._trong(); s.cung = []; s._moc_mat(); s._ban_tay()
    def _cach_dieu(s, dau, tay):
        """Phóng đầu và bàn tay lên chút cho hợp dáng nhân vật game, chuyển mềm ở cổ và cổ tay."""
        c = lambda n: s.P[nhom_dinh('joint-' + n)].mean(0); m = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1)); a, b = c('neck'), c('head'); w = m((s.P[:, 2] - a[2]) / (b[2] - a[2])) * (abs(s.P[:, 0]) < .16); hai = [(c(f'{q}-hand'), c(f'{q}-elbow')) for q in 'lr']; o = v([a[0], a[1], a[2]]); P = o + (s.P - o) * (1 + (dau - 1) * w[:, None])
        for h, e in hai: d = (h - e) / np.linalg.norm(h - e); t = (s.P - h) @ d; w = m(t / .05 + .8) * (np.linalg.norm(s.P - h, axis=1) < .3); P += (s.P - h) * ((tay - 1) * w[:, None])
        s.P = P
    def _moc(s, h):
        if h['strategy'] == 'CUBE': return s.P[nhom_dinh(h['cube_name'])].mean(0)
        if h['strategy'] == 'MEAN': return s.P[h['vertex_indices']].mean(0)
        return s.P[h['vertex_index']]
    def _xuong(s):
        B, _ = xuong(); s.B = B; a = bpy.data.armatures.new(s.ten); o = s.arm = bpy.data.objects.new(s.ten + '_xuong', a); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT')
        for n, b in B.items(): e = a.edit_bones.new(n); e.head = s._moc(b['head']); e.tail = s._moc(b['tail']); e.roll = b['roll']
        for n, b in B.items():
            if b['parent']: a.edit_bones[n].parent = a.edit_bones[b['parent']]
        bpy.ops.object.mode_set(mode='OBJECT'); s.H = {n: a.bones[n].head_local.copy() for n in B}; s.K = {n: a.bones[n].tail_local.copy() for n in B}; s.nghi = {n: a.bones[n].matrix_local.to_3x3() for n in B}
        s.thu_tu = []; con = {}; [con.setdefault(b['parent'], []).append(n) for n, b in B.items()]
        def di(n): s.thu_tu.append(n); [di(c) for c in con.get(n, [])]
        [di(n) for n, b in B.items() if not b['parent']]
    def _moc_mat(s):
        """Mốc trên mặt: tâm mắt, chóp mũi, miệng, cằm, đỉnh đầu, đường chân tóc."""
        s.than = nhom_dinh('body'); m = s.moc = {k: s.P[nhom_dinh(f'helper-{k}-eye')].mean(0) for k in 'lr'}; i = s.than[s.P[s.than][:, 2] > s.H['head'].z - .05]; q = s.P[i]; m['mat'] = (m['l'] + m['r']) / 2; m['bk'] = np.ptp(s.P[nhom_dinh('helper-l-eye')], 0).max() / 2
        z = q[(abs(q[:, 0]) < .012) & (q[:, 2] < m['mat'][2] - .015) & (q[:, 2] > m['mat'][2] - .07)]; m['mui'] = z[z[:, 1].argmin()]; m['mieng'] = s.P[nhom_dinh('helper-upper-teeth')].mean(0); m['mieng'] = v([0, m['mieng'][1] - .03, m['mieng'][2] - .008]); m['dinh'] = v([0, .0, s.cao]); g = q[(abs(q[:, 0]) < .012) & (q[:, 1] < m['mat'][1] + .02) & (q[:, 2] < m['mieng'][2] - .02)]; m['cam'] = g[g[:, 1].argmin()] if len(g) else m['mieng'] - [0, 0, .05]
        s.tam_dau = v([0, m['mat'][1] + .085, m['mat'][2] + .035])
    def _ban_tay(s):
        s.truc_nam = {b: (s.H['pinky_01_' + b] - s.H['index_01_' + b]).normalized() for b in 'lr'}; s.long_tay = {}
        for b in 'lr': d = (s.H['middle_01_' + b] - s.H['hand_' + b]).normalized(); n = d.cross(s.truc_nam[b]).normalized(); n = n if b == 'r' else -n; s.long_tay[b] = n if n.dot(s.H['thumb_03_' + b] - s.H['hand_' + b]) > 0 else -n
    def diem_nam(s, b, sau=.030):
        """Giữa lòng bàn tay khi nắm, ở tư thế nghỉ."""
        return (s.H['index_01_' + b] + s.H['pinky_01_' + b]) / 2 * .72 + s.H['hand_' + b] * .28 + s.long_tay[b] * sau
    def nam(s, b, k=1.):
        """Góc co ngón tay để nắm chuôi. k: 0 mở, 1 nắm chặt."""
        a = s.truc_nam[b]; d = 1 if (Quaternion(a, .3) @ (s.K['middle_01_' + b] - s.H['middle_01_' + b])).dot(s.long_tay[b]) > (s.K['middle_01_' + b] - s.H['middle_01_' + b]).dot(s.long_tay[b]) else -1; R = {}
        for f in ('index', 'middle', 'ring', 'pinky'): R.update({f'{f}_01_{b}': (a, d * 62 * k), f'{f}_02_{b}': (a, d * 82 * k), f'{f}_03_{b}': (a, d * 55 * k)})
        t = (s.K['thumb_02_' + b] - s.H['thumb_01_' + b]).normalized(); c = t.cross((s.H['middle_02_' + b] + s.long_tay[b] * .05 - s.H['thumb_01_' + b]).normalized()).normalized(); R.update({f'thumb_01_{b}': (c, 26 * k), f'thumb_02_{b}': (c, 30 * k), f'thumb_03_{b}': (c, 34 * k)}); return R
    def gan_cung(s, o, x):
        """Vật cứng nặn ở toạ độ tư thế nghỉ, đi theo xương x."""
        o.parent = s.arm; s.cung.append((o, x, o.matrix_basis.copy())); return o
    def _trong(s):
        W = np.zeros((len(s.P), len(s.B)), 'f4'); s.ten_x = list(s.B)
        for j, n in enumerate(s.ten_x):
            for i, w in xuong()[1].get(n, []): W[i, j] = w
        return W / np.maximum(W.sum(1, keepdims=True), 1e-6)
    def luoi(s, ten, nhom=None, mat=None, P=None, day=0):
        """Tạo lưới từ một nhóm mặt (hoặc danh sách mặt của lưới gốc), có gắn xương."""
        F = mat if mat is not None else [q for n in ([nhom] if isinstance(nhom, str) else nhom) for q in goc()['F'][n]]; P = s.P if P is None else P
        i = np.unique([x[0] for q in F for x in q]); m_ = {a: b for b, a in enumerate(i)}; me = bpy.data.meshes.new(ten); me.from_pydata(P[i].tolist(), [], [[m_[x[0]] for x in q] for q in F]); u = me.uv_layers.new(name='UV'); T = goc()['T']; u.data.foreach_set('uv', v([T[x[1]] for q in F for x in q]).ravel()); me.polygons.foreach_set('use_smooth', [True] * len(F)); a = me.attributes.new('nghi', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', P[i].astype('f4').ravel()); me.update()
        o = bpy.data.objects.new(ten, me); bpy.context.collection.objects.link(o); s.gan(o, s.W[i]); o['goc'] = i.tolist(); return o
    def gan(s, o, W, truoc=True):
        for j, n in enumerate(s.ten_x):
            k = np.nonzero(W[:, j] > .001)[0]
            if len(k):
                g = o.vertex_groups.new(name=n)
                for a in k: g.add([int(a)], float(W[a, j]), 'REPLACE')
        m = o.modifiers.new('xuong', 'ARMATURE'); m.object = s.arm; m.use_deform_preserve_volume = True; o.parent = s.arm; return o
    def gan_gan(s, o, k=4):
        """Gắn xương cho vật rời (quần áo) theo đỉnh da gần nhất."""
        from mathutils.kdtree import KDTree
        i = nhom_dinh('body'); t = KDTree(len(i)); [t.insert(s.P[a], b) for b, a in enumerate(i)]; t.balance(); W = np.zeros((len(o.data.vertices), len(s.ten_x)), 'f4')
        for a, q in enumerate(o.data.vertices):
            for _, b, d in t.find_n(q.co, k): W[a] += s.W[i[b]] / (d + 1e-3)
        return s.gan(o, W / W.sum(1, keepdims=True))
    def dang(s, x=None, huong=None, dat=(0, 0, 0), truc=None, cam=None):
        """Tạo dáng. x: {xương: (góc x, y, z) độ, quay quanh trục thế giới, cộng dồn theo xương cha}. huong: {xương: hướng thế giới, hoặc (hướng, xoắn độ)} cho tay chân."""
        x, huong, truc, cam = x or {}, huong or {}, truc or {}, cam or {}; Q = {}; H = {}; pb = s.arm.pose.bones
        for n in s.thu_tu:
            c = s.B[n]['parent']; q = Q[c].copy() if c else Quaternion()
            if n in x: r = [math.radians(a) for a in x[n]]; q = q @ Quaternion((0, 0, 1), r[2]) @ Quaternion((1, 0, 0), r[0]) @ Quaternion((0, 1, 0), r[1])
            if n in truc: q = q @ Quaternion(truc[n][0], math.radians(truc[n][1]))
            if n in huong:
                h = huong[n]; h, xo = h if isinstance(h[0], (tuple, list, Vector)) else (h, 0); h = Vector(h).normalized(); g = (q @ (s.K[n] - s.H[n])).normalized(); q = g.rotation_difference(h) @ q
                if xo: q = Quaternion(h, math.radians(xo)) @ q
            if n[:-1] == 'hand_' and n[-1] in cam:  # xoay cổ tay cho chuôi vũ khí nằm theo hướng cam
                h = (q @ (s.K[n] - s.H[n])).normalized(); g = q @ s.truc_nam[n[-1]]; d = Vector(cam[n[-1]]); g, d = (g - h * g.dot(h)).normalized(), (d - h * d.dot(h)).normalized(); a = math.atan2(g.cross(d).dot(h), g.dot(d)); q = Quaternion(h, a) @ q
            Q[n] = q; H[n] = H[c] + Q[c] @ (s.H[n] - s.H[c]) if c else s.H[n] + Vector(dat)
        s.Q, s.Hd = Q, H
        for n in s.thu_tu:  # tính thẳng ma trận riêng, khỏi phải cập nhật từng xương
            c = s.B[n]['parent']; M = Matrix.Translation(H[n]) @ (Q[n].to_matrix() @ s.nghi[n]).to_4x4(); R = s.arm.data.bones[n].matrix_local
            if c: Mc = Matrix.Translation(H[c]) @ (Q[c].to_matrix() @ s.nghi[c]).to_4x4(); Rc = s.arm.data.bones[c].matrix_local; pb[n].matrix_basis = (Rc.inverted() @ R).inverted() @ (Mc.inverted() @ M)
            else: pb[n].matrix_basis = R.inverted() @ M
        for o, n, M in s.cung: o.matrix_basis = Matrix.Translation(H[n]) @ Q[n].to_matrix().to_4x4() @ Matrix.Translation(-s.H[n]) @ M
        bpy.context.view_layer.update()
    def tay_toi(s, ben, dich, khuyu=(0, 1, -.3)):
        """Trả về hướng bắp tay và cẳng tay để cổ tay tới điểm dich, dựa trên vai của lần tạo dáng gần nhất."""
        A = s.Hd['upperarm_' + ben]; a = (s.H['lowerarm_' + ben] - s.H['upperarm_' + ben]).length; b = (s.H['hand_' + ben] - s.H['lowerarm_' + ben]).length; return hai_khuc(A, Vector(dich), a, b, Vector(khuyu))
    def chan_toi(s, ben, dich, goi=(0, -1, 0)):
        A = s.Hd['thigh_' + ben]; a = (s.H['calf_' + ben] - s.H['thigh_' + ben]).length; b = (s.H['foot_' + ben] - s.H['calf_' + ben]).length; return hai_khuc(A, Vector(dich), a, b, Vector(goi))
def hai_khuc(A, B, a, b, h):
    r = B - A; d = min(max(r.length, .05), (a + b) * .999); u = r.normalized(); h = (h - u * h.dot(u)).normalized(); c = (a * a + d * d - b * b) / (2 * a * d); e = u * (a * c) + h * (a * math.sqrt(max(0, 1 - c * c))); return tuple(e), tuple(u * d - e)
