"""Tướng dựng trên khung nhân vật của hoạ sĩ (mau_hoa_si.py), mặc đồ đá.
python tuong_hoa_si.py <mã> <thư mục ra> <kiểu,kiểu…> [ngang] [mẫu] — kiểu: ca, trong, than, mat, tay, chan. Chạy bằng bpy 5.2."""
import manh, nam_can
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
_a, sys.argv = sys.argv, [sys.argv[0], 'that']
import tuong_dem as td, vat_lieu_that as vl, chi_tiet_mat as ct
from hinh_khoi import hx, cau, ong, hop, vong, gop, nhieu
from mau_hoa_si import *
sys.argv = _a
RS = np.random.RandomState; A = lambda *a: np.array(a, float)
VL = {}; DUONG = []  # đường giữa các lọn tóc, để rải sợi thật
def nhua_soc(ten='toc_khoi', nham=.36):
    """Tóc tạo khối như tượng: thớ chạy dọc lọn, bóng dài theo thớ. Thuộc tính 'tho' = (quanh lọn, dọc lọn, số lọn)."""
    s = vl._Cay(ten); t = s.tt('tho', 1); g = s.nut('Mapping', {'Vector': t, 'Scale': (16., .9, 7.)}).outputs[0]; a = s.nut('TexNoise', {'Vector': g, 'Scale': 1., 'Detail': 3.}).outputs[0]; g2 = s.nut('Mapping', {'Vector': t, 'Scale': (60., 1.6, 7.)}).outputs[0]; b = s.nut('TexNoise', {'Vector': g2, 'Scale': 1., 'Detail': 2.}).outputs[0]
    mau = s.nhan(s.nhan(s.tt('Col'), s.doi(a, .3, .7, .55, 1.45)), s.doi(b, .3, .7, .75, 1.22)); return s.dat(Base_Color=mau, Roughness=s.doi(b, .3, .7, nham - .06, nham + .10), Normal=s.go(s.toan('ADD', s.toan('MULTIPLY', a, 1.5), b), .55, .003), Specular_IOR_Level=.5, Anisotropic=.6, Sheen_Weight=.12)
def lon(Q, r, k=8, mau=('#3a1c12', '#a5522a'), so=0, bep=.55, xoan=.6, n=40, m=22, len=V(0, 0, 1)):
    """Lọn tóc: ống dẹt có rãnh, thuôn hai đầu. Q: các điểm gối, r: bề rộng."""
    q = td.cong(np.array(Q, float), n); T = np.gradient(q, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; u = np.array(len, float); B = np.cross(T, u); B /= np.linalg.norm(B, axis=1)[:, None] + 1e-9; N = np.cross(B, T); t = np.linspace(0, 1, q.shape[0]); w = r * np.clip(np.minimum((t + .12) / .3, 1), 0, 1) ** .6 * np.clip((1 - t) / .55, 0, 1) ** .75; th = np.linspace(0, 2 * np.pi, m, endpoint=False)
    ra = 1 + .13 * np.cos(k * th[None] + 2.5 * t[:, None] * xoan) + .05 * np.cos(3 * th[None] + so); goc = xoan * np.sin(t * 3 + so)[:, None]; c, s_ = np.cos(th[None]) * ra, np.sin(th[None]) * ra * bep; x = c * np.cos(goc) - s_ * np.sin(goc); y = c * np.sin(goc) + s_ * np.cos(goc); P = q[:, None] + w[:, None, None] * (x[..., None] * B[:, None] + y[..., None] * N[:, None]); K = q.shape[0]; i = np.arange(K * m).reshape(K, m); j = np.roll(i, -1, 1); F = np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4)
    C = hx(mau[0]) * (1 - t[:, None]) + hx(mau[1]) * t[:, None] ** 1.2; C = C * RS(so).uniform(.85, 1.15); DUONG.append((q, B, N, w, bep, *mau)); return P.reshape(-1, 3), F, np.repeat(C, m, 0), np.c_[np.tile(th / 6.283, K), np.repeat(t, m), np.full(K * m, so * 1.37)]
def dan(ten, L, vat):
    """Gộp nhiều mảnh (điểm, mặt, màu, thớ) thành một lưới."""
    P, F, C, H = [], [], [], []; n = 0
    for p, f, c, h in L: P.append(p); F.append(f + n); C.append(c); H.append(h); n += len(p)
    P, F, C, H = np.concatenate(P), np.concatenate(F), np.concatenate(C), np.concatenate(H); me = bpy.data.meshes.new(ten); me.from_pydata(P.tolist(), [], F.tolist()); a = me.attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[C, np.ones(len(C))].astype('f4').ravel()); a = me.attributes.new('tho', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', H.astype('f4').ravel()); a = me.attributes.new('nghi', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', P.astype('f4').ravel()); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); me.materials.append(vat); o = bpy.data.objects.new(ten, me); bpy.context.scene.collection.objects.link(o); return o
def tam(f, nu, nv, mau, vat, day=.004, mep_=True, ten='tam', nghi=None):
    """Tấm vải/da theo hàm f(u, v) -> điểm, u, v trong 0..1. Có viền, có dày."""
    u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv)); P = f(u.ravel(), v.ravel()); i = np.arange(nu * nv).reshape(nv, nu); F = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); G = P.reshape(nv, nu, 3); du = np.cumsum(np.r_[0, np.linalg.norm(np.diff(G[nv // 2], axis=0), axis=1)]); dv = np.cumsum(np.r_[0, np.linalg.norm(np.diff(G[:, nu // 2], axis=0), axis=1)]); X, Y = np.meshgrid(du, dv); wu = np.linalg.norm(np.diff(G, axis=1), axis=2).sum(1)[:, None]; e = np.minimum(np.minimum(u, 1 - u) * wu, np.minimum(9 if mep_ == 'duoi' else 9, dv[-1] - Y))
    o = dan(ten, [(P, F, np.broadcast_to(mau(u.ravel(), v.ravel()) if callable(mau) else hx(mau), P.shape), np.c_[u.ravel(), v.ravel(), 0 * v.ravel()])], vat); vl.gan(o, mep=(1 + e).ravel() if mep_ else np.zeros(P.shape[0])); o.data.attributes['nghi'].data.foreach_set('vector', np.c_[X.ravel(), 0 * X.ravel(), Y.ravel()].astype('f4').ravel()); q = o.modifiers.new('d', 'SOLIDIFY'); q.thickness = day; q.offset = 0; q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 1; return o
def khoi(f, tam_, r, buoc, loai, R=np.eye(3)):
    """Nặn một khối nhỏ quanh gốc rồi đặt vào chỗ."""
    return td.dung_o(f, A(*[-r] * 3) if np.isscalar(r) else -A(*r), A(*[r] * 3) if np.isscalar(r) else A(*r), buoc, loai, np.array(tam_, float), np.array(R, float))
def truc(z, x=(1, 0, 0)):
    """Ma trận có cột z theo hướng cho trước."""
    z = Vector(z).normalized(); x = Vector(x); y = z.cross(x).normalized(); return np.array(Matrix((y.cross(z), y, z)).transposed())
def xoan_oc(r0, r1, vong_, n=60):
    t = np.linspace(0, 1, n); a = t * vong_ * 2 * np.pi; r = r0 + (r1 - r0) * t; return np.c_[r * np.cos(a), r * np.sin(a), 0 * t]
def _tb(img):
    q = img.copy(); q.scale(64, 64); a = np.array(q.pixels[:]).reshape(-1, 4)[:, :3]; bpy.data.images.remove(q); a = a[a.sum(1) > .15]; return np.median(np.where(a > .04045, ((a + .055) / 1.055) ** 2.4, a / 12.92), 0)
def da_mat(m, mau_da=(1.35, 1.12, 1.0), sang=1.35, vach=None, ma=None, nen=None, nen_moi='#c07a68', ma_o=((.060, 1.425), (.036, .024), .06)):
    """Chỉnh da của mẫu ngay trong chất liệu gốc, vẽ vạch má theo toạ độ đứng nghỉ. vach: [(tâm, nửa dài, nửa dày, nghiêng)]."""
    for o in (m.o('head'), m.o('body')):
        D = o.data; n = len(D.vertices); P = np.empty(n * 3, 'f4'); D.vertices.foreach_get('co', P); vl.gan(o, nghi=P)
    for M in {s.material for o in (m.o('head'), m.o('body')) for s in o.material_slots}:
        t = M.node_tree
        for b in [q for q in t.nodes if q.type == 'BSDF_PRINCIPLED']:
            i = b.inputs['Base Color']; cu = i.links[0].from_socket if i.links else None; g = t.nodes.new('ShaderNodeGamma'); g.inputs[1].default_value = .72; x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[7].default_value = (*[c * sang for c in mau_da], 1); x.clamp_result = False
            if cu: t.links.new(cu, g.inputs[0])
            else: g.inputs[0].default_value = i.default_value
            if nen is not None:  # đưa da về màu mong muốn, giữ nốt đậm nhạt của hoạ sĩ
                an_ = [q.image for q in t.nodes if q.type == 'TEX_IMAGE' and q.image and 'diffuse' in q.image.name]; tb = _tb(an_[0]) if an_ else np.array(i.default_value[:3]); g.inputs[1].default_value = .6; x.inputs[7].default_value = (*(hx(nen_moi if 'lip' in M.name else nen) / np.maximum(tb, .01) ** .6), 1)
            t.links.new(g.outputs[0], x.inputs[6]); ra = x.outputs[2]
            if nen is not None and 'lip' in M.name: x.blend_type = 'MIX'; x.inputs[7].default_value = (*hx(nen_moi), 1)
            a = t.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'nghi'; se = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(a.outputs[1], se.inputs[0]); T = lambda op, p, q=None, r=None: _toan(t, op, p, q, r)
            ax = T('ABSOLUTE', se.outputs[0]); z = se.outputs[2]
            def dom(cx, cz, rx, rz, manh): return T('MULTIPLY', T('MULTIPLY', T('LESS_THAN', se.outputs[1], -.03), T('SMOOTH_MAX', T('SUBTRACT', 1., T('ADD', T('POWER', T('DIVIDE', T('SUBTRACT', ax, cx), rx), 2.), T('POWER', T('DIVIDE', T('SUBTRACT', z, cz), rz), 2.))), 0., .15)), manh)
            for d, mau in ([(dom(*ma_o[0], *ma_o[1], ma_o[2]), (.80, .20, .13, 1))] if ma is None else ma): x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; t.links.new(d, x.inputs[0]); t.links.new(ra, x.inputs[6]); x.inputs[7].default_value = mau; ra = x.outputs[2]
            for (cx, cz), nd, dy, ng, mau in vach or []:
                dx = T('SUBTRACT', ax, cx); dz = T('SUBTRACT', z, cz); u = T('ADD', T('MULTIPLY', dx, math.cos(ng)), T('MULTIPLY', dz, math.sin(ng))); v = T('SUBTRACT', T('MULTIPLY', dz, math.cos(ng)), T('MULTIPLY', dx, math.sin(ng))); be = T('MULTIPLY', dy, T('SQRT', T('MAXIMUM', T('SUBTRACT', 1., T('POWER', T('ABSOLUTE', T('DIVIDE', u, nd)), 2.)), 0.))); k = T('MULTIPLY', T('LESS_THAN', T('ABSOLUTE', v), be), T('LESS_THAN', se.outputs[1], -.03)); x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; t.links.new(T('MULTIPLY', k, .92), x.inputs[0]); t.links.new(ra, x.inputs[6]); x.inputs[7].default_value = (*hx(mau), 1); ra = x.outputs[2]
            t.links.new(ra, i)
def _toan(t, op, *v):
    n = t.nodes.new('ShaderNodeMath'); n.operation = op
    for i, x in enumerate(v):
        if x is None: continue
        if hasattr(x, 'links'): t.links.new(x, n.inputs[i])
        else: n.inputs[i].default_value = x
    return n.outputs[0]
def nhuom(M, h=.5, s=1., v=1., nhan=(1, 1, 1)):
    """Đổi màu một chất liệu có sẵn: xoay sắc, độ đậm, độ sáng, nhân màu."""
    t = M.node_tree
    for b in [q for q in t.nodes if q.type == 'BSDF_PRINCIPLED']:
        i = b.inputs['Base Color']; n = t.nodes.new('ShaderNodeHueSaturation'); n.inputs['Hue'].default_value = h; n.inputs['Saturation'].default_value = s; n.inputs['Value'].default_value = v; x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[7].default_value = (*nhan, 1)
        if i.links: t.links.new(i.links[0].from_socket, n.inputs['Color'])
        else: n.inputs['Color'].default_value = i.default_value
        t.links.new(n.outputs[0], x.inputs[6]); t.links.new(x.outputs[2], i)
def vat(m):
    for o in bpy.data.objects:  # mẫu gốc chốt dáng nghỉ theo thân cũ; lấy lại từ lưới hiện tại để da và lớp áo sao từ da biến dạng như nhau
        for q in o.modifiers if o.type == 'MESH' else (): q.type == 'CORRECTIVE_SMOOTH' and setattr(q, 'rest_source', 'ORCO')
    td.VL.clear(); td.MIN[0] = 1.; VL.clear(); DUONG.clear(); VL.update(vai=vl.vai(), lua=vl.vai('lua', .0026, .62, .5), da=vl.da_thuoc(), toc=nhua_soc(), ung=vl.da_thuoc('da_ung', .0)); td.VL.update(da_tron=VL['da'], vai_min=VL['vai']); td.VL['soi'] = vl.toc('soi', .42, .02)
def an(m, *x):
    for q in x: bpy.data.objects.remove(m.o(q))
def nhan_mat(o, giu):
    """Chỉ giữ các mặt thuộc chất liệu có tên trong giu."""
    b = bmesh.new(); b.from_mesh(o.data); k = [i for i, q in enumerate(o.material_slots) if any(g in q.material.name for g in giu)]; bmesh.ops.delete(b, geom=[f for f in b.faces if f.material_index not in k], context='FACES'); b.to_mesh(o.data); b.free()
def nghi_(o):
    n = len(o.data.vertices); P = np.empty(n * 3, 'f4'); o.data.vertices.foreach_get('co', P); vl.gan(o, nghi=P)
def ma_phi_van():
    m = Mau(os.environ.get('RAIN', '/tmp/oga/rain.blend'), 'rain'); vat(m); g0 = manh.goc(m); import tuong_nam as tn, tuong_nu as tu; tn.voc(m, tu.voc_nu(1.34, 1.20, (1.16, 1.06), (1.05, 1.04), (1.02, 1.04), 1.26, .012), 'body', 'top', 'head'); manh.mat_du(m, 1.30, 1.25, 1.2); thu = manh.mat_nho(m); manh.khop(m, g0, 'top'); manh.dau_nho(m); Z = V(0, 0, 1); rad = math.radians
    # ----- dáng: chống giáo, tay kia chống hông, dồn chân phải -----
    m.p['MSTR-Hips'].location = (-.03, 0, -.012); m.cap(); m.quay('MSTR-Hips', (0, 1, 0), -4); m.quay('MSTR-Hips', (0, 0, 1), 6)
    m.chi('FK-Thigh_Parent.R', 'FK-Shin.R', V(-.105, .045, .092), V(-.25, -1, 0), 'FK-Foot.R'); m.dinh('FK-Foot.R', Matrix.Rotation(rad(-28), 3, 'Z')); m.chi('FK-Thigh_Parent.L', 'FK-Shin.L', V(.165, -.085, .092), V(.45, -1, 0), 'FK-Foot.L'); m.dinh('FK-Foot.L', Matrix.Rotation(rad(32), 3, 'Z'))
    m.quay('FK-Spine', (0, 1, 0), 4); m.quay('FK-RibCage', (0, 1, 0), 3); m.quay('FK-RibCage', (1, 0, 0), -4); m.quay('FK-Chest', (0, 0, 1), -9)
    m.chi('FK-Upperarm_Parent.R', 'FK-Forearm.R', V(-.36, -.20, 1.12), V(-.55, .35, -1), 'FK-Hand.R'); m.dinh('FK-Hand.R', he((-1, 0, 0), (0, -1, 0), (-.42, -.9, .05), (.05, 0, 1))); m.chi('FK-Upperarm_Parent.L', 'FK-Forearm.L', V(.205, -.05, .985), V(1, .35, -.1), 'FK-Hand.L'); m.dinh('FK-Hand.L', he((1, 0, 0), (0, -1, 0), (-.45, -.62, -.62), (-.35, .55, -.3)))
    nam_can.cam(m, 'L', .007, (0, 0, 0), (0, 0, 1), (1, 0, 0), None, giu=True); m.can = (A(-.375, -.285, 1.12), ct.dv(A(.03, 0, 1))); nam_can.cam(m, 'R', .0172, *m.can, (.9, -.42, 0), (-.55, .35, -1), thu=True); m.quay('FK-Neck', (0, 1, 0), -3); m.quay('FK-Head', (0, 0, 1), -4); m.quay('FK-Head', (0, 1, 0), -5); m.quay('FK-Head', (1, 0, 0), -4)
    # ----- nét mặt: cười nhếch, mắt mở sáng, mày trái nhướng -----
    m.bien('ACT-Lips_Corner.', loc=((0, .005, -.0035), (0, .005, -.003))); m.bien('ACT-Eyelid_Lower.', loc=(0, .005, 0)); m.bien('ACT-Eyelid_Upper.', loc=(0, -.0048, 0)); m.bien('MSTR-Eyebrow.', loc=((0, -.008, 0), (0, -.010, 0)), xoay=((0, 0, 18), (0, 0, -20)), co=(1, .85, 1)); m.nhin(V(-.28, -6, 1.50))
    # ----- da, mắt, mày, tóc gốc -----
    da_mat(m, (1.30, 1.06, .96), 1.22, [((.070, 1.437), .024, .0030, -.42, '#c22a1c'), ((.068, 1.426), .019, .0028, -.42, '#c22a1c')]); an(m, 'hair_ponytail', 'hairband', 'jeans', 'scarf', 'shoes'); m.hien(m.o('body'))
    ct.mat_sau(m, R=.0150 * thu); ct.da_ky(m); manh.da(m, gian=.30); nhuom(bpy.data.materials['MAT-rain.hair'], .49, 1.5, 1.35, (1.25, .82, .62)); ct.long_mi(m); ct.long_may(m)
    dau = m.p['FK-Head'].matrix @ m.p['FK-Head'].bone.matrix_local.inverted(); D = lambda *a: np.array(dau @ V(*a)); nguc = m.p['FK-Chest'].matrix @ m.p['FK-Chest'].bone.matrix_local.inverted(); C = lambda *a: np.array(nguc @ V(*a)); hong = m.p['MSTR-Hips'].matrix @ m.p['MSTR-Hips'].bone.matrix_local.inverted(); H = lambda *a: np.array(hong @ V(*a))
    toc_bay(m, D); ao(m, C, H); cat_chan(m); do_nghe(m, D, C, H); return dict(m=m, D=D, C=C, H=H)
NAU, NAU2, KEM, DO, DO2 = '#6d4024', '#43271a', '#ecdcbc', '#b3261c', '#7d1512'
def toc_bay(m, D):
    g = RS(5); L = []; goc = D(0, .105, 1.60)
    # đuôi ngựa dài bay theo gió về bên trái nhân vật
    for i in range(17):
        a = i / 17 * 6.283; k = g.uniform(.75, 1.1); o = A(math.cos(a), .5 * math.sin(a), math.sin(a)) * .026; e = A(.62, .20, -.10) * k + A(0, .10 * math.cos(a * 2), .20 * math.sin(a)) + g.normal(size=3) * .03; P = [goc + o * .5, goc + A(.05, .07, .045) + o * 1.5, goc + e * .38 + A(0, .03, .07) + o * 2.2, goc + e * .68 + A(0, 0, -.015) + o * 2.4, goc + e * .9 + A(0, 0, .035), goc + e * 1.08 + A(.02, 0, .10 + .04 * math.sin(i * 2.1))]; L.append(lon(P, g.uniform(.032, .046), 7, ('#2c120b', '#b5602f'), i, .6, .7))
    for i in range(8):
        a = i / 8 * 6.283 + .2; k = g.uniform(.6, 1.15); o = A(math.cos(a), .5 * math.sin(a), math.sin(a)) * .034; e = A(.64, .18, -.08) * k + A(0, .12 * math.cos(a), .27 * math.sin(a)); P = [goc + o * .4, goc + A(.05, .07, .05) + o * 1.6, goc + e * .45 + A(0, .02, .07) + o * 2.6, goc + e * .8 + o * 2, goc + e * 1.12 + A(0, 0, .06 * math.sin(i * 1.7))]; L.append(lon(P, g.uniform(.007, .012), 4, ('#3a1a0f', '#c67438'), 40 + i, .8, .5, 36, 12))
    # lọn mai hai bên, che bớt tai, bay nhẹ
    for s, r, P in ((1, .015, [(.093, -.055, 1.535), (.108, -.058, 1.49), (.112, -.045, 1.43), (.135, -.03, 1.375), (.185, -.015, 1.345)]), (1, .011, [(.098, -.035, 1.53), (.116, -.032, 1.48), (.124, -.022, 1.42), (.16, -.01, 1.385), (.215, .01, 1.375)]), (-1, .014, [(-.098, -.045, 1.53), (-.113, -.050, 1.48), (-.112, -.040, 1.42), (-.100, -.030, 1.365), (-.075, -.030, 1.325)]), (-1, .010, [(-.100, -.030, 1.52), (-.120, -.028, 1.47), (-.121, -.018, 1.41), (-.112, -.01, 1.355), (-.085, .0, 1.32)])):
        L.append(lon([D(*p) for p in P], r, 6, ('#4a2214', '#a9552b'), 70 + int(r * 1e4) + s, .6, .5, 36, 16, V(0, -1, .2)))
    dan('toc_bay', L, VL['toc']); so = vl.toc('toc_soi', .30, .04); ct.soi_lon(DUONG, so); ct.soi_toc(m, 'hair_main', ('#2a120a', '#4a2214', '#6b3419'), so); ct.soi_toc(m, 'hair_strand', ('#2a120a', '#4a2214', '#6b3419'), so, 1800)
def ao(m, C, H):
    # áo trong: vải kem; thân áo da đỏ ôm; giáp ngực da nâu
    t = m.o('top'); nghi_(t); son(t, hx(DO), VL['vai'])
    b = m.vo('giap', lambda c: abs(c.x) < .22 and .90 < c.z < 1.26, [(V(0, 0, .962), V(0, 0, -1)), (V(.0, 0, 1.175), V(.30, 0, 1)), (V(.0, 0, 1.175), V(-.30, 0, 1)), (V(.135, 0, 1.1), V(1, 0, 0)), (V(-.135, 0, 1.1), V(-1, 0, 0))], .007, .020, 14); son(b, hx(NAU), VL['da'])
    # quần da lộn, ủng, bọc tay
    for s in (1, -1):
        q = m.vo('quan', lambda c: c.x * s > (-.02 if c.z > .78 else 0) and .05 < c.z < .98 and abs(c.x) < .25, [(V(0, 0, .95), V(0, 0, 1)), (V(0, 0, .16), V(0, 0, -1)), (V(-.019 * s, 0, 0), V(-s, 0, 0))], .002, .006, 6); son(q, hx('#7b5a3d'), VL['da']); q.data.attributes['mep'].data.foreach_set('value', np.zeros(len(q.data.vertices)))
        q = m.vo('ung', lambda c: c.x * s > 0 and c.z < .45 and abs(c.x) < .25, [(V(0, 0, .335), V(0, .12, 1))], .006, lambda c: 0.013 + .001 * max(0, min(1, (.09 - c.z) / .04)), 5); son(q, hx(NAU2), VL['ung'])
        q = m.vo('de', lambda c: c.x * s > 0 and c.z < .1 and abs(c.x) < .25, [(V(0, 0, .024), V(0, 0, 1))], .008, .0145, 8); son(q, hx('#3b2415'), VL['da'])
        q = m.vo('bao_tay', lambda c: .30 < c.x * s < .56, [(V(.375 * s, 0, 0), V(-s, 0, 0)), (V(.508 * s, 0, 0), V(s, 0, 0))], .005, .009, 6); son(q, hx(NAU), VL['da'])
        q = m.vo('bang_tay', lambda c: .10 < c.x * s < .34, [(V(.232 * s, 0, 0), V(-s, 0, 0)), (V(.262 * s, 0, 0), V(s, 0, 0))], .005, .006, 6); son(q, hx(DO), VL['da'])
def cat_chan(m):
    """Bỏ bàn chân trần nằm trong ủng để không lòi ngón."""
    o = m.o('body'); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.z < .25 and abs(v.co.x) < .25], context='VERTS'); b.to_mesh(o.data); b.free()
def vong_eo(m, z, n=48, them=.0):
    """Đường vòng quanh thân đã tạo dáng, trong hệ hông, ở độ cao z."""
    P = m.luoi(m.o('top'))[0]; I = np.array((m.p['MSTR-Hips'].matrix @ m.p['MSTR-Hips'].bone.matrix_local.inverted()).inverted()); P = P @ I[:3, :3].T + I[:3, 3]; P = P[abs(P[:, 2] - z) < .02]; c = A(P[:, 0].mean(), P[:, 1].mean()); a = np.arctan2(P[:, 1] - c[1], P[:, 0] - c[0]); r = np.hypot(P[:, 0] - c[0], P[:, 1] - c[1]); th = np.linspace(-np.pi, np.pi, n, endpoint=False); R = np.array([np.max(np.where(np.abs(np.angle(np.exp(1j * (a - q)))) < .2, r, 0)) for q in th]); R = np.convolve(np.r_[R[-3:], R, R[:3]], np.ones(7) / 7, 'valid') + them; return c, th, R
def do_nghe(m, D, C, H):
    g = RS(9); c, th, R = vong_eo(m, .965, them=.016); ban = lambda a: np.interp(np.angle(np.exp(1j * a)), np.r_[th, np.pi], np.r_[R, R[0]]); I = lambda p: np.array([H(*q) for q in p]); GIO = A(.35, .25, 0)
    # thắt lưng da bản to
    tam(lambda u, v: I(np.c_[c[0] + (ban(u * 6.2832) + .004 + .006 * np.sin(v * np.pi)) * np.cos(u * 6.2832), c[1] + (ban(u * 6.2832) + .004 + .006 * np.sin(v * np.pi)) * np.sin(u * 6.2832), 1.000 - .062 * v]), 72, 9, NAU2, VL['da'], .008)
    chan = np.concatenate([m.luoi(o)[0] for o in bpy.data.objects if o.name.startswith('quan')])
    def ra(P, le):  # đẩy khỏi đùi
        from scipy.spatial import cKDTree
        k = cKDTree(chan); tam_ = H(0, 0, .8)
        for _ in range(3):
            d, i = k.query(P); h = P - tam_; h[:, 2] = 0; h /= np.linalg.norm(h, axis=1)[:, None]; P = P + h * np.clip(le - ((P - chan[i]) * h).sum(1), 0, .05)[:, None] * (d < .08)[:, None]
        return P
    def ta(a0, rong, dai, xoe, mau, vat_, le, z0=.950, day=.005, son_=0., nhon=0., gio=.10):  # một tà váy
        def f(u, v):
            a = a0 + (u - .5) * rong * (1 + .15 * v); r = ban(a) + le + xoe * v; k = dai * (1 - nhon * (2 * np.abs(u - .5)) ** 1.6); P = np.c_[c[0] + r * np.cos(a), c[1] + r * np.sin(a), z0 - k * v]; P = I(P); P += (v ** 1.6)[:, None] * GIO * gio + np.outer(son_ * v * np.sin(u * 9 + a0 * 3 + v * 2), [math.cos(a0), math.sin(a0), 0]); return ra(P, le * .8)
        return tam(f, 15, 26, mau, vat_, day)
    for a in np.arange(12) / 12 * 6.2832 + .26: ta(a, .60, .20, .045, NAU if int(round(a * 2)) % 2 else '#7d4c2b', VL['da'], .010, day=.006, nhon=.22, gio=.05)
    ta(-1.5708 - .05, .62, .36, .075, DO, VL['vai'], .040, son_=.006, nhon=.18, gio=.16); ta(1.5708, 1.1, .40, .085, DO, VL['vai'], .026, son_=.016, nhon=.1, gio=.3)
    # lông viền thắt lưng dưới: chỉ ở hai hông
    # khoá thắt lưng: đĩa xương khắc xoáy
    def dia(p, z, r, mau='#efe3c6', ranh='#8a5a34'):
        so = xoan_oc(r * .08, r * .74, 2.4); f0 = gop(.004, cau([0, 0, 0], [r, r, r * .30], mau), vong([0, 0, r * .10], r * .88, r * .10, mau))
        def f(P): d, k = f0(P); q = np.sqrt(((P[:, None, :2] - so[None, :, :2]) ** 2).sum(-1)).min(1); s = np.clip(1 - q / (r * .085), 0, 1) * (P[:, 2] > 0); return d + s * r * .10, k * (1 - s[:, None]) + hx(ranh) * s[:, None]
        khoi(f, p, (r * 1.15, r * 1.15, r * .5), r / 26, 'xuong', truc(z))
    a = -1.5708 - .05; dia(H(c[0] + (ban(a) + .018) * math.cos(a), c[1] + (ban(a) + .018) * math.sin(a), .957), (H(math.cos(a), math.sin(a), 0) - H(0, 0, 0)), .036)
    # ----- choàng lông vai, vòng xương, khăn choàng bay -----
    P, T, N = m.luoi(m.o('body')); Ic = np.array((m.p['FK-Chest'].matrix @ m.p['FK-Chest'].bone.matrix_local.inverted()).inverted()); q = P @ Ic[:3, :3].T + Ic[:3, 3]; r = np.hypot(q[:, 0], q[:, 1] + .02); tt = T[(lambda k: (k[:, 2] > 1.212) & (k[:, 2] < 1.33) & (np.abs(k[:, 0]) < .175) & (np.hypot(k[:, 0], k[:, 1] + .01) > .058))(q[T].mean(1))]
    p, h = td.rai(P, tt, 15000, 2); h = np.sign((h * N[tt[0, 0]]).sum(-1))[:, None] * 0 + h; huong = p - C(0, -.01, 1.27); huong[:, 2] *= .4; huong /= np.linalg.norm(huong, axis=1)[:, None] + 1e-9; td.long(p + h * .015, h * .75 + huong * .8 + A(.12, .05, 0), .052, .00055, ['#ffd9a8', '#e89a5c', '#9c4f24', '#ffeccc'], 3, .5, 420, .45)
    co = C(.075, -.075, 1.235); khoi(vong([0, 0, 0], .034, .009, '#efe3c6'), co, (.05, .05, .014), .0022, 'xuong', truc(C(.25, -1, .25) - C(0, 0, 0)))
    v0 = [C(.10, .035, 1.265), C(-.075, .055, 1.265)]
    def khan(u, v):
        goc = v0[0] * (1 - u[:, None]) + v0[1] * u[:, None] + np.outer(np.sin(u * np.pi), [0, .035, -.01]); d = A(.46, .34, -.50); s = v[:, None]; W = 1 + .9 * v; Q = goc + d * s + np.outer((.5 - u) * .22 * (W - 1), [1., -.25, .2]); song = .035 * v * np.sin(v * 8 - u * 5) + .028 * v ** .7 * np.sin(u * 15 + v * 3); return Q + song[:, None] * A(.25, .9, .35) + np.outer(v ** 2 * .16, [.8, .1, .9])
    tam(khan, 44, 60, DO, VL['lua'], .004)
    # ----- băng trán, đĩa xoáy, dải lụa bay -----
    HP = m.luoi(m.o('head'))[0]; Id = np.array((m.p['FK-Head'].matrix @ m.p['FK-Head'].bone.matrix_local.inverted()).inverted()); hq = HP @ Id[:3, :3].T + Id[:3, 3]; zb = lambda a: 1.556 + .006 * np.sin(a)
    n = 72; ag = np.linspace(-np.pi, np.pi, n, endpoint=False); cy = -.03; aa = np.arctan2(hq[:, 1] - cy, hq[:, 0]); rr = np.hypot(hq[:, 0], hq[:, 1] - cy); ban2 = np.array([np.max(np.where((np.abs(np.angle(np.exp(1j * (aa - x)))) < .12) & (np.abs(hq[:, 2] - zb(x)) < .014), rr, 0)) for x in ag]); ban2 = np.convolve(np.r_[ban2[-2:], ban2, ban2[:2]], np.ones(5) / 5, 'valid'); bd = lambda a: np.interp(np.angle(np.exp(1j * a)), np.r_[ag, np.pi], np.r_[ban2, ban2[0]])
    def bang(u, v): a = u * 6.2832; r_ = bd(a) + .0045 + .003 * np.sin(v * np.pi); return np.array([D(*x) for x in np.c_[r_ * np.cos(a), cy + r_ * np.sin(a), zb(a) + .012 - .024 * v]])
    tam(bang, 90, 7, DO, VL['da'], .004); x = bd(-1.5708); dia(D(0, cy - x - .010, zb(-1.5708)), D(0, -1, .12) - D(0, 0, 0), .019)
    nut = D(.045, cy + bd(1.2) + .005, zb(1.2) + .0)
    for i, (e, w, ph) in enumerate(((A(.60, .26, -.16), .030, 0.), (A(.52, .30, -.33), .026, 1.4), (A(.66, .18, .04), .022, 2.6))): 
        def dai(u, v, e=e, w=w, ph=ph): s = v[:, None]; Q = nut + e * s + np.outer(np.sin(v * 8 + ph) * .038 * v ** .7, [.1, .5, 1]); xo = v * 2.2 + ph; return Q + ((u - .5) * w * (1 - .35 * v))[:, None] * np.c_[.2 * np.sin(xo), np.sin(xo) * .8, np.cos(xo)]
        tam(dai, 7, 70, '#c62b1f', VL['lua'], .0022, False)
    # hai lông chim cài sau băng trán
    for i, (dx, dy, dz, k) in enumerate(((.030, .06, .185, 1.), (.075, .075, .155, .85))):
        g0 = D(.078, .012, 1.555); e = D(.078 + dx, .012 + dy, 1.555 + dz) - g0
        def lc(u, v, g0=g0, e=e, k=k): w = .017 * k * np.sin(np.clip(v * 1.02 + .02, 0, 1) * np.pi) ** .55 * (1 - .10 * np.clip(np.sin(v * 23 + (u > .5) * 2 + np.abs(u - .5) * 5) - .80, 0, 1) * 5 * (np.abs(u - .5) > .3)); n_ = A(.75, -.6, .1); q = g0 + e * v[:, None] + np.outer(v ** 2 * .03, [1, .4, -.4]); return q + ((u - .5) * 2 * w)[:, None] * n_ + np.outer(-np.abs(u - .5) * .008, [.6, .7, 0])
        tam(lc, 17, 150, lambda u, v: np.where((v > .74)[:, None], hx('#3a2418'), np.where(((v > .60) & (v < .67))[:, None], hx(DO), hx('#f1e7d3'))) * (1 - .35 * (np.abs(u - .5) < .07) - .10 * (np.sin(v * 420 - np.abs(u - .5) * 90) > .2))[:, None], VL['lua'], .0012, False)
    # ----- vòng cổ răng thú -----
    a = np.linspace(-2.75, -.40, 11); r1 = np.array([C(.078 * math.cos(x), -.020 + .098 * math.sin(x), 1.205 - .045 * max(0, -math.sin(x)) ** 2) for x in a]); BP, BT, BN = m.luoi(m.o('top')); from scipy.spatial import cKDTree; GP = np.concatenate([m.luoi(o)[0] for o in bpy.data.objects if o.name.startswith('giap')] + [P, BP]); kk = cKDTree(GP)
    r1 = td.cong(r1, 60); y = C(0, -1, 0) - C(0, 0, 0)
    for j in range(len(r1)): w = GP[np.linalg.norm((GP - r1[j]) - ((GP - r1[j]) @ y)[:, None] * y, axis=1) < .012]; r1[j] += y * max(0, ((w - r1[j]) @ y).max() + .006 if len(w) else 0)
    for d_ in range(3): r1[1:-1] = (r1[:-2] + r1[1:-1] * 2 + r1[2:]) / 4
    td.ong_cong(r1, np.full(len(r1), .0026), NAU2, 'da_tron')
    for j in np.linspace(6, len(r1) - 7, 9).astype(int): e = abs(j / (len(r1) - 1) - .5) * 2; L = .040 * (1 - .45 * e); ht = C(0, 0, -1) - C(0, 0, 0); khoi(gop(.003, ong([0, 0, 0], [0, .002, L * .6], .0062, .0048, '#f2e8cf'), ong([0, .002, L * .6], [0, .008, L], .0048, .0010, '#e6d3ab')), r1[j] + y * .005, (.012, .016, L * 1.25), .0014, 'xuong', truc(ht, (1, 0, 0)))
    GI = m.luoi(next(o for o in bpy.data.objects if o.name.startswith('giap')))[0]; cg = m.p['FK-RibCage'].matrix @ m.p['FK-RibCage'].bone.matrix_local.inverted(); y = np.array(cg.to_3x3() @ V(0, -1, 0)); x_ = np.array(cg.to_3x3() @ V(1, 0, 0))
    for z in (1.125, 1.085, 1.045):
        o = np.array(cg @ V(0, 0, z)); w = GI - o; o = o + y * (w @ y)[np.linalg.norm(w - np.outer(w @ y, y), axis=1) < .014].max(); td.ong_cong(np.array([o + x_ * k + y * (.002 + .004 * (1 - (k / .036) ** 2)) for k in np.linspace(-.036, .036, 9)]), np.full(9, .0024), '#d9a868', 'da_tron'); khoi(gop(.003, ong([0, 0, -.017], [0, 0, .017], .0052, .0052, '#f1e6cc'), cau([0, 0, -.018], .0062, '#f1e6cc'), cau([0, 0, .018], .0062, '#f1e6cc')), o + y * .007, (.012, .012, .030), .0013, 'xuong', truc(x_ + A(0, 0, .25)))
    giao(m, g)
    # dây quấn ủng, dây quấn bao tay, viền lông cổ ủng
    for s, t in ((1, 'L'), (-1, 'R')):
        Mx = m.p['FK-Shin.' + t].matrix @ m.p['FK-Shin.' + t].bone.matrix_local.inverted(); u = [o for o in bpy.data.objects if o.name.startswith('ung')][0 if s == 1 else 1]; P_, T_, N_ = m.luoi(u); mi = np.array(Mx.inverted()); q_ = P_ @ mi[:3, :3].T + mi[:3, 3]
        sel = T_[(lambda k: (k[:, 2] > .300) & (k[:, 2] < .345))(q_[T_].mean(1))]; p, h = td.rai(P_, sel, 5200, 3 + s); c_ = np.array(Mx @ V(.077 * s, .01, .32)); h = p - c_; h[:, 2] = 0; h /= np.linalg.norm(h, axis=1)[:, None]; td.long(p, h + A(.05, 0, -.35), .040, .0005, ['#ffd9a8', '#e89a5c', '#9c4f24', '#ffeccc'], 4 + s, .5, 160, .7)
        quan_(q_, Mx, [(.10, .285, 2.5, 1), (.10, .285, 2.5, -1)], '#c79a62', A(.077 * s, .012))
def quan_(q, Mx, V_, mau, tam_, r=.0036):
    """Quấn dây quanh ống chân trong hệ của xương."""
    a = np.arctan2(q[:, 1] - tam_[1], q[:, 0] - tam_[0]); R = np.hypot(q[:, 0] - tam_[0], q[:, 1] - tam_[1])
    for z0, z1, vg, ch in V_:
        t = np.linspace(0, 1, 110); g = ch * (t * vg * 2 * np.pi) - 1.57; z = z0 + (z1 - z0) * t; Q = []
        for x, y in zip(g, z): k = (np.abs(np.angle(np.exp(1j * (a - x)))) < .22) & (np.abs(q[:, 2] - y) < .012); rr = R[k].max() + .001 if k.any() else .05; Q.append(Mx @ V(tam_[0] + rr * math.cos(x), tam_[1] + rr * math.sin(x), y))
        Q = np.array(Q); [Q.__setitem__(slice(1, -1), (Q[:-2] + 2 * Q[1:-1] + Q[2:]) / 4) for _ in range(3)]; td.ong_cong(Q, np.full(len(Q), r), mau, 'da_tron')
def giao(m, g):
    """Giáo: cán gỗ, mũi đá ghè, tua đỏ, quấn da chỗ tay cầm. Đi qua lòng bàn tay phải."""
    c, d = m.can; a = c - d * (c[2] / d[2]); b = c + d * .74; t = np.linspace(0, 1, 60)[:, None]; Q = a + (b - a) * t; td.ong_cong(Q, .0125 - .002 * t[:, 0] + .0006 * np.sin(t[:, 0] * 60), '#8a5a34', 'go')
    for z0, z1, mau in ((-.09, .10, NAU2), (.48, .60, DO), (.605, .672, NAU2)):  # quấn
        s = np.linspace(0, 1, 260); w = s * 6.2832 * abs(z1 - z0) / .0085; x = truc(d); td.ong_cong(c + d * (z0 + (z1 - z0) * s)[:, None] + (x[:, 0][None] * np.cos(w)[:, None] + x[:, 1][None] * np.sin(w)[:, None]) * (.0135 + .0035 * (z0 > .6)), np.full(260, .0042), mau, 'da_tron')
    e = c + d * .68; F = lambda P: (lambda z, w: (np.maximum(np.abs(P[:, 0]) - w, 0) * .75 + (np.abs(P[:, 0]) - w).clip(None, 0) * .5 + np.abs(P[:, 1]) * 1.0 - .017 * np.clip(1 - np.abs(P[:, 0]) / (w + 1e-3), 0, 1) - .001 + .0030 * np.abs(nhieu(P * A(1, 1, .7), .024, 3)) * 2.6, np.broadcast_to(hx('#8d8378'), P.shape) * (1 + .35 * np.clip(nhieu(P, .03, 5), -1, 1))[:, None] + (np.clip(np.abs(P[:, 0]) / (w + 1e-3) - .72, 0, .3) * 1.2)[:, None]))(P[:, 2], np.interp(P[:, 2], [-.04, 0, .05, .10, .20, .26], [.012, .018, .046, .042, .014, .0]))
    khoi(lambda P: (lambda a_: (np.maximum(a_[0], np.maximum(P[:, 2] - .255, -.04 - P[:, 2])) * .6, a_[1].clip(0, 1)))(F(P)), e, (.055, .03, .27), .0022, 'da_tang', truc(d, (1, -.25, 0))); n = 1500; an_ = g.uniform(0, 6.283, n); x = truc(d); h = x[:, 0][None] * np.cos(an_)[:, None] + x[:, 1][None] * np.sin(an_)[:, None]; td.long(c + d * g.uniform(.455, .485, n)[:, None] + h * .012, h * .5 + A(.7, .3, -.35), .15, .0008, ['#c62b1f', '#e2513a', '#8f1a14'], 8, .6, 22, .6)
def canh(m, w, h):
    s = m.s; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.use_denoising = True; c.use_adaptive_sampling = True; c.adaptive_threshold = .015; c.filter_width = 1.05; c.max_bounces = 5; s.render.film_transparent = True; s.render.resolution_percentage = 100; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; wd = bpy.data.worlds.new('w'); s.world = wd; b = wd.node_tree.nodes['Background']; b.inputs[0].default_value = (.66, .78, 1, 1); b.inputs[1].default_value = .42
    if os.environ.get('LUONG'): s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ['LUONG'])
    manh.sang(s)
def main(ma, ra, kieu='ca', w=720, mau=16):
    d = TUONG[ma][0](); m = d['m']; s = m.s; os.makedirs(ra, exist_ok=True); canh(m, w, w); k = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', k); s.collection.objects.link(co); s.camera = co; k.sensor_fit = 'VERTICAL'; k.sensor_height = 36; s.cycles.samples = mau; mat = Vector((m.cho('MSTR-Eye.L') + m.cho('MSTR-Eye.R')) / 2)
    from PIL import Image
    if 'ca' in kieu.split(','):
        import xuat_nguoi; cu = set(bpy.data.objects); xuat_nguoi.canh_ngay(); m.cap(); day_ = min(m.luoi(o)[0][:, 2].min() for o in cu if o.name.startswith(('ung', 'de')) and o.type == 'MESH')
        for o in set(bpy.data.objects) - cu: o.location.z = day_ + .012
    for q in kieu.split(','):
        t, h, ty, hg = {'mat': (mat + V(.02, 0, .02), .50, 1, (-.12, -1, .02)), 'soi': (mat, .24, 1, (-.12, -1, .02)), 'than': (V(.05, 0, 1.24), 1.0, 1, (-.1, -1, .04)), 'ca': (V(.05, 0, 1.0), 2.24, 1.33, (-.05, -1, .03)), 'trong': (V(.05, 0, 1.0), 2.24, 1.33, (-.05, -1, .03)), 'chan': (V(.03, 0, .35), .8, 1, (-.1, -1, .15)), 'hong': (V(.03, 0, .90), .62, 1, (-.05, -1, .05)), 'tay': (m.cho('FK-Hand.R'), .42, 1, (-.4, -1, .1)), **{x: c for x, c in d.get('may_anh', {}).items() if x == 'ca'}}[q]
        g = Vector((hg[0], hg[1], hg[2] - .10 * (q != 'trong'))).normalized() * 6; co.location = t + g; k.lens = 36 * 6 / h; co.rotation_euler = (-g).to_track_quat('-Z', 'Y').to_euler(); s.render.resolution_x = w; s.render.resolution_y = int(w * ty); i = s.render.image_settings; i.media_type = 'IMAGE'; i.file_format = 'PNG'; i.color_mode = 'RGBA'; f = f'{ra}/{ma}-{q}.png'; s.render.filepath = f; bpy.ops.render.render(write_still=True)
        if q != 'trong': trang(f, q, TUONG[ma][1])
def trang(f, q, phe):
    """Ghép nền ngày mờ và chỉnh sắc cho đậm đà."""
    from PIL import Image; from scipy.ndimage import gaussian_filter as gf; import xuat_nguoi as xn; a = np.asarray(Image.open(f)).astype('f4') / 255; h, w = a.shape[:2]; n = xn.nen_ngay(w, h, phe); al = a[..., 3:]; c = a[..., :3]; x = c + (c * c * (3 - 2 * c) - c) * .16; g = x.mean(-1, keepdims=True); x = g + (x - g) * 1.10; x = x + (x - np.stack([gf(x[..., i], 1.3 * w / 900) for i in range(3)], -1)) * .3; v = n * (1 - .15 * gf(al[..., 0], .02 * w)[..., None]) * (1 - al) + x * al; s = np.clip(v - .82, 0, 1); v = v + np.stack([gf(s[..., i], .02 * w) for i in range(3)], -1) * .5; Image.fromarray((v.clip(0, 1) * 255 + .5).astype('u1')).save(f)
TUONG = {'phi_van': (ma_phi_van, 'ky_nguyen')}
if __name__ == '__main__': import tuong_nam, tuong_nu; TUONG.update(tuong_nam.TUONG); TUONG.update(tuong_nu.TUONG)
if __name__ == '__main__': main(*sys.argv[1:4], *map(int, sys.argv[4:6]))
