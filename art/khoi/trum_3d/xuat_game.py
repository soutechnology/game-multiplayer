"""Xuất người, thú, trùm thành tệp nhẹ cho game: python xuat_game.py mã ra.glb
Lấy nguyên cử động trong tệp <mã>.py (60 dáng mỗi giây), giảm số mặt, gộp ảnh phủ. LAM là thư mục chứa mô hình đã mở nén."""
import sys, os, io, json, struct, time, importlib
import numpy as np, bpy, bmesh
from PIL import Image
from mathutils import Matrix as M
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from co_game import CO
t0 = time.time(); ma, RA = sys.argv[1:3]; K = CO[ma]; sys.argv = ['x']
m = importlib.import_module(K.get('tep', ma)); n, HAM, CHAM = m.n, m.HAM, getattr(m, 'CHAM', {})
FPS, CAO = 60, K['cao']
# Mô hình nhìn về +X, trái là +Y, trên là +Z. Game: nhìn về +Z, trên là +Y, trái là +X.
C_ = np.array([[0, 1, 0, 0], [0, 0, 1, 0], [1, 0, 0, 0], [0, 0, 0, 1.]]); C1 = C_.T; T0 = np.eye(4); T0[:3, :3] *= CAO; T0[:3, 3] = [K.get('ngang', 0), 0, 0]; T0[2, 3] = K.get('len', 0)
A4 = lambda q: np.array(q, float)

vat = [o for o in bpy.context.scene.objects if o.type == 'MESH' and any(q.type == 'ARMATURE' for q in o.modifiers) and not o.hide_render and o.name not in K.get('bo', ())]
than = [o for o in vat if len(o.data.polygons) and (o is n.me or o is getattr(getattr(n, 'n', None), 'me', None))]
if not than: than = [max(vat, key=lambda o: len(o.data.polygons))]
do = [o for o in vat if o not in than]; print('THAN', [(o.name, len(o.data.polygons)) for o in than], 'DO', [(o.name, len(o.data.polygons)) for o in do], flush=True)
khung = lambda o: next(q.object for q in o.modifiers if q.type == 'ARMATURE')

# ---- xương: chỉ giữ xương có da bám và cha của nó
dung_ = {}
for o in vat:
    a = khung(o); s = dung_.setdefault(a.name, set()); w = np.zeros(len(o.vertex_groups))
    for v in o.data.vertices:
        for g in v.groups: w[g.group] = max(w[g.group], g.weight)
    for g in o.vertex_groups:
        if w[g.index] > .01 and g.name in a.data.bones:
            b = a.data.bones[g.name]
            while b: s.add(b.name); b = b.parent
X, cha, vt = [], [], {}
for an, s in dung_.items():
    a = bpy.data.objects[an]
    def di(b, c):
        if b.name not in s: return
        i = len(X); X.append((a, b.name)); cha.append(c); vt[an, b.name] = i; [di(q, i) for q in b.children]
    [di(b, -1) for b in a.data.bones if not b.parent]
N = len(X); assert N <= 255, N
REST = [A4(a.data.bones[b].matrix_local) for a, b in X]; L0 = [np.linalg.inv(REST[cha[i]]) @ REST[i] if cha[i] >= 0 else REST[i] for i in range(N)]
nghi_o = {o.name: A4(o.matrix_world) if o.parent is None else np.eye(4) for o in vat}
def the():
    """Thế từng xương trong hệ của game."""
    W = [None] * N; g = {}
    for i, (a, b) in enumerate(X):
        l = L0[i] @ A4(a.pose.bones[b].matrix_basis)
        if cha[i] < 0:
            if a.name not in g: g[a.name] = C_ @ T0 @ A4(a.matrix_world)
            W[i] = g[a.name] @ l
        else: W[i] = W[cha[i]] @ l
    return W

# ---- động tác
def trung(t, D=.62):
    f = HAM['nga'][0]; k = t / D; q = np.sin(np.pi * min(1, k / .30) / 2) if k < .30 else .5 + .5 * np.cos(np.pi * (k - .30) / .70); return f(K.get('trung', .24) * float(q))
DT = dict(dung=(*HAM['dung'], CHAM.get('dung')), di=(*HAM['di'], CHAM.get('di')), danh=(*HAM['danh'], CHAM.get('danh')), trung=(trung, .62, CHAM.get('nga') if K.get('cham_trung') else None), guc=(*HAM['nga'], CHAM.get('nga')))
def tach(Mx):
    s = np.linalg.norm(Mx[:, :3, :3], axis=1).clip(1e-9); R = Mx[:, :3, :3] / s[:, None, :]; q = np.array([(lambda q_: (q_.x, q_.y, q_.z, q_.w))(M(r).to_quaternion()) for r in R])
    for i in range(1, len(q)):
        if q[i] @ q[i - 1] < 0: q[i] = -q[i]
    return Mx[:, :3, 3], q, s
def rut(v, sai):
    """Bỏ khóa nào nội suy thẳng ra được trong sai số cho phép."""
    if (np.abs(v - v[0]).max(1) < sai).all(): return [0]
    giu = [0, len(v) - 1]; st = [(0, len(v) - 1)]
    while st:
        a, b = st.pop()
        if b - a < 2: continue
        k = np.arange(a + 1, b); w = ((k - a) / (b - a))[:, None]; e = np.abs(v[k] - v[a] * (1 - w) - v[b] * w).max(1); j = int(e.argmax())
        if e[j] > sai: giu.append(k[j]); st += [(a, k[j]), (k[j], b)]
    return sorted(giu)
LOC = {}; buoc = K['sai'] / HAM['di'][1] * CAO if 'sai' in K else getattr(m, 'SAI', 0) / HAM['di'][1] * CAO
for ten, (f, T, ch) in DT.items():
    F = round(T * FPS); T_ = []
    for i in range(F + 1):
        t = T * i / F; t = 0. if i == F and ten in ('dung', 'di') else t; n.dat(f(t), ch) if ch is not None else n.dat(f(t)); W = the(); T_.append(W)
    W = np.array(T_); l = W.copy()
    for i in range(N):
        if cha[i] >= 0: l[:, i] = np.linalg.inv(W[:, cha[i]]) @ W[:, i]
    LOC[ten] = [tach(l[:, i]) for i in range(N)]; print('DONG', ten, F + 1, round(time.time() - t0), flush=True)

# ---- lưới
def anh_cua(mt):
    p = next((q for q in mt.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'), None); e = next((q for q in mt.node_tree.nodes if q.type == 'EMISSION'), None)
    k = p.inputs['Base Color'] if p else e.inputs['Color']; lua = bool(e and not p) or bool(p and p.inputs['Emission Strength'].default_value > .5 and max(p.inputs['Emission Color'].default_value[:3]) > .1 and not k.links)
    st = [l.from_node for l in k.links]
    while st:
        q = st.pop()
        if q.type == 'TEX_IMAGE' and q.image: return q.image, lua
        st += [l.from_node for i in q.inputs for l in i.links]
    c = np.array((p.inputs['Emission Color'] if lua and p else k).default_value[:3], float); c = np.where(c < .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055); return tuple(np.clip(c * 255, 0, 255).astype(int)), lua
def doc(o, dich):
    d = o.data; h = bmesh.new(); h.from_mesh(d); bmesh.ops.triangulate(h, faces=h.faces); bmesh.ops.remove_doubles(h, verts=h.verts, dist=1e-5) if o in than else None; h.to_mesh(d); h.free(); d.shape_keys and o.shape_key_clear()
    if len(d.polygons) > dich * 1.05:
        bpy.context.view_layer.objects.active = o; q = o.modifiers.new('g', 'DECIMATE'); q.ratio = dich / len(d.polygons); q.use_collapse_triangulate = True; bpy.ops.object.modifier_move_to_index(modifier='g', index=0); bpy.ops.object.modifier_apply(modifier='g'); d = o.data
    nv = len(d.vertices); P = np.empty(nv * 3, 'f4'); d.vertices.foreach_get('co', P); P = P.reshape(-1, 3) @ nghi_o[o.name][:3, :3].T + nghi_o[o.name][:3, 3]; d.calc_loop_triangles(); F = np.empty(len(d.loop_triangles) * 3, 'i4'); d.loop_triangles.foreach_get('vertices', F); Lp = np.empty_like(F); d.loop_triangles.foreach_get('loops', Lp); mt = np.empty(len(F) // 3, 'i4'); d.loop_triangles.foreach_get('material_index', mt)
    uv = np.zeros((len(d.loops), 2), 'f4'); d.uv_layers and d.uv_layers.active.data.foreach_get('uv', uv.reshape(-1)) ; a = khung(o); W = np.zeros((nv, N), 'f4')
    for v in d.vertices:
        for g in v.groups:
            i = vt.get((a.name, o.vertex_groups[g.group].name)); W[v.index, i] += g.weight if i is not None else 0
    t = P[F.reshape(-1, 3)]; f = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); nm = np.zeros((nv, 3)); [np.add.at(nm, F.reshape(-1, 3)[:, k], f) for k in range(3)]; nm /= np.linalg.norm(nm, axis=1, keepdims=True).clip(1e-12)
    if np.ptp(P, 0).min() < 1e-6: nm = P - P.mean(0); nm /= np.linalg.norm(nm, axis=1, keepdims=True).clip(1e-12)   # dây nằm bẹp ở thế nghỉ, mỗi vòng một xương
    return dict(P=P, F=F.reshape(-1, 3), uv=uv[Lp].reshape(-1, 3, 2), mt=mt, W=W, N=nm, ms=[q.material for q in o.material_slots])
MT, MD = K.get('mat', 3600), K.get('mat_do', 1100); tong = sum(len(o.data.polygons) for o in do) or 1
con = MD; nho = sorted(do, key=lambda o: len(o.data.polygons)); phan = {}
for i, o in enumerate(nho): q = min(len(o.data.polygons) * 2, max(24, con / (len(nho) - i))); phan[o.name] = q; con -= q
G0 = [doc(o, MT) for o in than]; G1 = [doc(o, phan[o.name]) for o in do]
def tuoi(a, bh=1.14, tp=.16):
    c = a.astype('f4') / 255; l = (c @ np.array([.3, .59, .11], 'f4'))[..., None]; c = np.clip(l + (c - l) * bh, 0, 1); c = np.clip((c + tp * (c - .42) * 4 * c * (1 - c)) * np.array([.97, 1.03, 1.08], 'f4'), 0, 1)
    lo = (c[..., 2] - c[..., 0] > .15) & (c[..., 2] > c[..., 1] * .95) & (not K.get('hoang')); c[..., 1] = np.where(lo, np.minimum(c[..., 1], c[..., 2] * .85), c[..., 1])   # vải xanh ngọc cũng là vải theo phe
    if K.get('hoang'): c[..., 2] = np.minimum(c[..., 2], np.maximum(c[..., 0], c[..., 1] * 1.02))   # không theo phe thì không để màu xanh lam, kẻo game nhuộm
    return (c * 255).astype('u1')
def lay(im, co):
    w, h = im.size; a = np.empty(w * h * 4, 'f4'); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[::-1, :, :3]; return Image.fromarray((a.clip(0, 1) * 255).astype('u1')).resize((co, co), Image.LANCZOS)
def gop(G, co, mau_boost):
    """Ghép mọi ảnh phủ của nhóm vào một tấm, dời uv theo."""
    ds = {}
    for g in G:
        for i in np.unique(g['mt']): q, lua = anh_cua(g['ms'][i]); ds.setdefault(q.name if hasattr(q, 'name') else q, (q, co if hasattr(q, 'name') else 32))
    anh = [k for k, (q, c) in ds.items() if c == co]; mau = [k for k, (q, c) in ds.items() if c == 32]; print('ANH', anh, 'MAU', mau); W = co * max(1, len(anh)) if anh else 256; H = (co if anh else 0) + (32 if mau else 0); T_ = Image.new('RGB', (W, H), (90, 70, 50)); o_ = {}
    for i, k in enumerate(anh): T_.paste(lay(ds[k][0], co), (i * co, 0)); o_[k] = (i * co, 0, co, co)
    for i, k in enumerate(mau): T_.paste(ds[k][0], (i * 32, H - 32, i * 32 + 32, H)); o_[k] = (i * 32 + 16, H - 16, 0, 0)
    for g in G:
        g['lua'] = np.zeros(len(g['F']), bool); u = g['uv']; u = np.c_[u[..., 0].ravel() % 1.0000001, 1 - u[..., 1].ravel() % 1.0000001].reshape(-1, 3, 2)
        for i in np.unique(g['mt']): q, lua = anh_cua(g['ms'][i]); x, y, w, h = o_[q.name if hasattr(q, 'name') else q]; k = g['mt'] == i; u[k] = (u[k] * [w, h] + [x, y]) / [W, H]; g['lua'][k] = lua
        g['uv'] = u
    b = io.BytesIO(); Image.fromarray(tuoi(np.array(T_))).save(b, 'WEBP', quality=82, method=6); return b.getvalue()
CO_T = K.get('anh', 1024 if len(than) == 1 else 768); A0, A1 = gop(G0, CO_T, 1), gop(G1, 512, 1) if G1 else None
if A1 is None: b = io.BytesIO(); Image.new('RGB', (8, 8), (120, 90, 60)).save(b, 'WEBP'); A1 = b.getvalue()

# ---- ghi tệp
buf, views, acc = bytearray(), [], []
def khoi(b):
    while len(buf) % 4: buf.append(0)
    views.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(b))); buf.extend(b); return len(views) - 1
LOAI = {'f4': 5126, 'u1': 5121, 'u2': 5123, 'u4': 5125}; KIEU = {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4', 16: 'MAT4'}
def ghi(a, dt, mm=False):
    a = np.ascontiguousarray(a, dt); w = 1 if a.ndim == 1 else a.shape[1]; q = dict(bufferView=khoi(a.tobytes()), componentType=LOAI[dt], count=len(a), type=KIEU[w])
    if mm: q.update(min=np.atleast_1d(a.min(0)).tolist(), max=np.atleast_1d(a.max(0)).tolist())
    acc.append(q); return len(acc) - 1
prims = []; dem = 0
def them(G, mats):
    global dem
    for loai, mat in mats:
        Ps, Ns, Us, Js, Ws, Is, k = [], [], [], [], [], [], 0
        for g in G:
            f = g['lua'] == loai
            if not f.any(): continue
            v = g['F'][f].ravel(); u = g['uv'][f].reshape(-1, 2); key = np.c_[v, np.round(u * 8192)].astype('i8'); _, i, r = np.unique(key, axis=0, return_index=True, return_inverse=True); v = v[i]; W = g['W'][v]; t = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, t, 1); w[w < .02] = 0; w /= w.sum(1, keepdims=True).clip(1e-6); t[w == 0] = 0
            Ps.append(g['P'][v] @ C_[:3, :3].T * CAO); Ns.append(g['N'][v] @ C_[:3, :3].T); Us.append(u[i]); Js.append(t); Ws.append(w); Is.append(r.ravel() + k); k += len(v); dem += int(f.sum())
        if k: prims.append(dict(attributes=dict(POSITION=ghi(np.concatenate(Ps), 'f4', True), NORMAL=ghi(np.concatenate(Ns), 'f4'), TEXCOORD_0=ghi(np.concatenate(Us), 'f4'), JOINTS_0=ghi(np.concatenate(Js), 'u1'), WEIGHTS_0=ghi(np.concatenate(Ws), 'f4')), indices=ghi(np.concatenate(Is), 'u2' if k < 65536 else 'u4'), material=mat))
them(G0, [(False, 0)]); them(G1, [(False, 1), (True, 2)])
ibm = np.array([(np.linalg.inv(REST[i]) @ C1 @ np.diag([1 / CAO] * 3 + [1])).T.ravel() for i in range(N)])   # đỉnh trong tệp đã đổi sang trục và cỡ mét của game
nodes = []; anims = []
for i in range(N):
    t, q, s = LOC['dung'][i]; nodes.append(dict(name=X[i][1] + ('' if X[i][0] is X[0][0] else '_2'), translation=t[0].tolist(), rotation=q[0].tolist(), scale=s[0].tolist(), children=[j for j in range(N) if cha[j] == i])); nodes[-1]['children'] or nodes[-1].pop('children')
kt = {}
for ten, Ls in LOC.items():
    ch, sm = [], []; F = len(Ls[0][0])
    for i in range(N):
        for duong, v, sai in zip(('translation', 'rotation', 'scale'), Ls[i], (.0012, .0022, .004)):
            if (np.abs(v - np.array(nodes[i][duong])).max(1) < sai * .5).all() and not (i == 0 and duong == 'translation'): continue
            k = rut(v, sai); k = [0, F - 1] if i == 0 and len(k) == 1 else k; kt_ = tuple(k)
            if kt_ not in kt: kt[kt_] = ghi(np.array(k) / FPS, 'f4', True)
            ch.append(dict(sampler=len(sm), target=dict(node=i, path=duong))); sm.append(dict(input=kt[kt_], output=ghi(v[k], 'f4'), interpolation='LINEAR'))
    anims.append(dict(name=ten, channels=ch, samplers=sm))
kb = ghi(ibm, 'f4'); im = [dict(bufferView=khoi(b), mimeType='image/webp') for b in (A0, A1)]; nodes += [dict(name='than', mesh=0, skin=0)]
tx = lambda i: dict(baseColorTexture=dict(index=i), metallicFactor=0, roughnessFactor=.85)
js = dict(asset=dict(version='2.0', generator='xuat_game.py', extras=dict(pace=round(buoc, 3), **({'hit': K['dich']} if 'dich' in K else {}))), extensionsUsed=['EXT_texture_webp'], scene=0, scenes=[dict(nodes=[i for i in range(N) if cha[i] < 0] + [N])], nodes=nodes, skins=[dict(joints=list(range(N)), inverseBindMatrices=kb)], meshes=[dict(primitives=prims)], materials=[dict(name='than', pbrMetallicRoughness=tx(0)), dict(name='do', pbrMetallicRoughness=tx(1)), dict(name='lua', pbrMetallicRoughness=tx(1), emissiveFactor=[1, 1, 1])], textures=[dict(extensions=dict(EXT_texture_webp=dict(source=i))) for i in (0, 1)], images=im, accessors=acc, bufferViews=views, buffers=[dict(byteLength=0)], animations=anims)
while len(buf) % 4: buf.append(0)
js['buffers'][0]['byteLength'] = len(buf); j = json.dumps(js, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(RA, 'wb').write(struct.pack('<III', 0x46546c67, 2, 28 + len(j) + len(buf)) + struct.pack('<II', len(j), 0x4e4f534a) + j + struct.pack('<II', len(buf), 0x4e4942) + bytes(buf))
print('XUAT', ma, os.path.getsize(RA), 'mat', dem, 'xuong', N, 'anh', len(A0), len(A1), round(time.time() - t0))
