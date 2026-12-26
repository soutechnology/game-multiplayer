"""Các tướng nam dựng trên mẫu Snow (CC-BY, Blender Foundation). Mỗi tướng một vóc, một tuổi, một nét mặt."""
import tuong_hoa_si as th, nam_can
from tuong_hoa_si import *
from scipy.spatial import cKDTree
SNOW = os.environ.get('SNOW', '/tmp/oga/snow/Snow v4.3/snow_v4.3.blend')
def mo(m, x):
    M = m.p[x].matrix @ m.p[x].bone.matrix_local.inverted(); return (lambda *a: np.array(M @ V(*a))), np.array(M)
class Do:
    """Đồ mặc và đồ nghề gắn vào một nhân vật đã tạo dáng."""
    def __init__(s, m): s.m = m; s.D, s.Md = mo(m, 'FK-Head'); s.C, s.Mc = mo(m, 'FK-Chest'); s.H, s.Mh = mo(m, 'MSTR-Hips'); s.g = RS(3)
    def nguoc(s, P, M): I = np.linalg.inv(M); return P @ I[:3, :3].T + I[:3, 3]
    def be_mat(s, *ten):  # điểm của các lớp đồ đã mặc
        return np.concatenate([s.m.luoi(o)[0] for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith(ten)])
    def that_lung(s, z=.965, cao=.055, mau=NAU2, them=.012, nguon=('GEO-snow-shirt',), le=0.):
        P = s.nguoc(s.be_mat(*nguon), s.Mh); P = P[abs(P[:, 2] - z) < .025]; P = P[np.abs(P[:, 0]) < .30]; c = A(P[:, 0].mean(), P[:, 1].mean()); a = np.arctan2(P[:, 1] - c[1], P[:, 0] - c[0]); r = np.hypot(*(P[:, :2] - c).T); th_ = np.linspace(-np.pi, np.pi, 48, endpoint=False); R = np.array([np.max(np.where(np.abs(np.angle(np.exp(1j * (a - q)))) < .2, r, 0)) for q in th_]); R = np.convolve(np.r_[R[-3:], R, R[:3]], np.ones(7) / 7, 'valid') + them; s.c, s.z, s.ban = c, z, lambda a: np.interp(np.angle(np.exp(1j * a)), np.r_[th_, np.pi], np.r_[R, R[0]])
        def f(u, v): a = u * 6.2832; r = s.ban(a) + .003 + .006 * np.sin(v * np.pi); return np.array([s.H(*q) for q in np.c_[c[0] + r * np.cos(a), c[1] + r * np.sin(a), z + cao * (.5 - v) + le * np.sin(a)]])
        tam(f, 72, 9, mau, VL['da'], .008); s.day = z - cao * .35
    def ta(s, a0, rong, dai, xoe, mau, vat_, le, day=.005, son_=0., nhon=0., gio=(0, 0, 0), nu=15, nv=26, chan=None, rach=0.):
        if chan is None: chan = s.be_mat('quan')
        k = cKDTree(chan); tam_ = s.H(0, 0, s.z - .16); g = RS(int(abs(a0) * 100)); rr = g.uniform(0, 1, nu)
        def f(u, v):
            a = a0 + (u - .5) * rong * (1 + .15 * v); r = s.ban(a) + le + xoe * v; kk = dai * (1 - nhon * (2 * np.abs(u - .5)) ** 1.6 - rach * np.interp(u, np.linspace(0, 1, nu), rr)); P = np.c_[s.c[0] + r * np.cos(a), s.c[1] + r * np.sin(a), s.day - kk * v]; P = np.array([s.H(*q) for q in P]) + (v ** 1.6)[:, None] * A(*gio) + np.outer(son_ * v * np.sin(u * 9 + a0 * 3 + v * 2), [math.cos(a0), math.sin(a0), 0])
            for _ in range(3): d, i = k.query(P); h = P - tam_; h[:, 2] = 0; h = ct.dv(h); P = P + h * np.clip(le * .8 + .004 - ((P - chan[i]) * h).sum(1), 0, .05)[:, None] * (d < .09)[:, None]
            return P
        return tam(f, nu, nv, mau, vat_, day)
    def dia(s, p, z, r, mau='#efe3c6', ranh='#8a5a34', vong_=2.4):
        so = xoan_oc(r * .08, r * .74, vong_); f0 = gop(.004, cau([0, 0, 0], [r, r, r * .30], mau), vong([0, 0, r * .10], r * .88, r * .10, mau))
        def f(P): d, k = f0(P); q = np.sqrt(((P[:, None, :2] - so[None, :, :2]) ** 2).sum(-1)).min(1); w = np.clip(1 - q / (r * .085), 0, 1) * (P[:, 2] > 0); return d + w * r * .10, k * (1 - w[:, None]) + hx(ranh) * w[:, None]
        khoi(f, p, (r * 1.15, r * 1.15, r * .5), r / 26, 'xuong', truc(z))
    def khoa(s, r=.036, a=-1.5708): z = s.H(math.cos(a), math.sin(a), 0) - s.H(0, 0, 0); s.dia(s.H(s.c[0] + (s.ban(a) + .016) * math.cos(a), s.c[1] + (s.ban(a) + .016) * math.sin(a), s.z), z, r)
    def long_(s, o, chon, n, dai, mau, M, tam_, xoe=.8, re=A(0, 0, 0), r=.00055, chum=.5, seed=2, ru=.45):
        """Lông thú mọc từ vùng chon (toạ độ nghỉ theo M) của lưới o."""
        P, T, N = s.m.luoi(o); q = s.nguoc(P, M); tt = T[chon(q[T].mean(1))]; p, h = td.rai(P, tt, n, seed); w = p - tam_; w[:, 2] *= .4; w = ct.dv(w); td.long(p + h * .004, h * .75 + w * xoe + re, dai, r, mau, seed, chum, max(20, n // 36), ru)
    def day_deo(s, diem, rong, mau, vat_, *nguon, day=.006, ho=.004, M=None, kin=False):
        """Dây đeo bản dẹt nằm sát mặt áo: diem là các điểm gối quanh thân trong hệ M, được ép sát mặt lớp đồ."""
        M = s.Mc if M is None else M; Q = s.nguoc(s.be_mat(*nguon), M); q = td.cong(np.array(list(diem) + ([diem[0]] if kin else []), float), 90); tr = np.array([Q[np.abs(Q[:, 2] - z) < .03][:, :2].mean(0) for z in q[:, 2]]); aq = np.arctan2(q[:, 1] - tr[:, 1], q[:, 0] - tr[:, 0]); R = []
        for z, a, c in zip(q[:, 2], aq, tr): e = np.arctan2(Q[:, 1] - c[1], Q[:, 0] - c[0]); k = (np.abs(np.angle(np.exp(1j * (e - a)))) < .16) & (np.abs(Q[:, 2] - z) < .022); R.append(np.hypot(*(Q[k, :2] - c).T).max() if k.any() else np.nan)
        R = np.array(R); i = np.arange(len(R)); ok = ~np.isnan(R); R = np.interp(i, i[ok], R[ok]); R = np.convolve(np.pad(R, 4, 'edge'), np.ones(9) / 9, 'valid') + ho; W = np.c_[tr[:, 0] + R * np.cos(aq), tr[:, 1] + R * np.sin(aq), q[:, 2]]; W = W @ M[:3, :3].T + M[:3, 3]; nn = np.c_[np.cos(aq), np.sin(aq), 0 * aq] @ M[:3, :3].T; tt = ct.dv(np.gradient(W, axis=0)); b = ct.dv(np.cross(tt, nn)); t0 = np.linspace(0, 1, len(W)); I = lambda X, v: np.stack([np.interp(v, t0, X[:, j]) for j in range(3)], -1)
        return tam(lambda u, v: I(W, v) + I(b, v) * ((u - .5) * rong)[:, None], 7, 90, mau, vat_, day), W, nn
def la(L, p, d, n, dai, rong, mau, g, cong_=.25, uon=.0):
    """Một chiếc lá: p cuống, d hướng, n mặt trên. Có gân, gập nhẹ theo sống."""
    d, n = ct.dv(np.array(d, float)), np.array(n, float); n = ct.dv(n - d * (n @ d)); b = np.cross(d, n); nu, nv = 9, 15; u, v = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); w = rong * np.sin(np.pi * np.clip(v * .96 + .03, 0, 1) ** .72) ** .85 * (1 + .05 * np.sin(v * 40) * np.abs(u)); P = p + d * (dai * v)[..., None] + b * (u * w)[..., None] + n * (np.abs(u) * w * .30 - cong_ * dai * v ** 2 + uon * np.sin(v * 5 + u))[..., None]; i = np.arange(nu * nv).reshape(nv, nu); F = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    gan_ = np.clip(1 - np.abs(np.sin((v * 7 - np.abs(u) * 1.6) * np.pi)) * 3.2, 0, 1) * .35 + np.clip(1 - np.abs(u) * 6, 0, 1) * .6; c = hx(mau) * g.uniform(.72, 1.25); C = c * (1 - .30 * v[..., None] * g.uniform(0, 1)) * (1 - gan_[..., None]) + hx('#c9d68a') * gan_[..., None] * .8; C = C * (1 - .35 * np.clip(np.abs(u) * 1.0 - .8, 0, 1))[..., None]; L.append((P.reshape(-1, 3), F, C.reshape(-1, 3), np.c_[u.ravel(), v.ravel(), 0 * v.ravel()]))
def vat_la():
    s = vl._Cay('la'); a = s.noise(90., 4); return s.dat(Base_Color=s.nhan(s.tt('Col'), s.doi(a, .3, .7, .78, 1.18)), Roughness=s.doi(a, .3, .7, .42, .62), Normal=s.go(a, .35, .0012), Subsurface_Weight=.12, Subsurface_Scale=.01, Specular_IOR_Level=.45)
def voc(m, f, *ten):
    """Nắn vóc ở dáng nghỉ: f(điểm) -> điểm mới, áp lên mọi lớp lưới và mọi nét mặt có sẵn, khung xương giữ nguyên."""
    for x in ten:
        o = m.o(x); D = o.data; n = len(D.vertices); P = np.empty(n * 3); D.vertices.foreach_get('co', P); P = P.reshape(-1, 3); d = f(P.copy()) - P
        if D.shape_keys:
            for k in D.shape_keys.key_blocks: q = np.empty(n * 3); k.data.foreach_get('co', q); k.data.foreach_set('co', (q.reshape(-1, 3) + d).ravel())
        D.vertices.foreach_set('co', (P + d).ravel()); D.update()
bam = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def voc_nguoi(tay=1., chan=1., nguc=(1., 1.), bung=(1., 1.), hong=(1., 1.), co=1., vai=0.):
    """Hàm nắn: độ to tay, chân; bề ngang và bề dày của ngực, bụng, hông; cổ; vai nhô."""
    def f(P):
        x, y, z = P.T; sx = np.sign(x) + (x == 0); ax = np.abs(x); wt = bam(.17, .24, ax) * (z > 1.1); cy = .008; cz = 1.361 - .065 * (ax - .188); thu = 1 + (tay - 1) * (1 - .75 * bam(.60, .70, ax)); y1 = cy + (y - cy) * thu; z1 = cz + (z - cz) * thu + vai * np.exp(-((ax - .21) / .06) ** 2) * (z > cz)
        kx = np.interp(z, [.80, .90, 1.02, 1.12, 1.25, 1.36, 1.42], [hong[0], hong[0], bung[0], (bung[0] + nguc[0]) / 2, nguc[0], nguc[0] ** .5, co]); ky = np.interp(z, [.80, .90, 1.02, 1.12, 1.25, 1.36, 1.42], [hong[1], hong[1], bung[1], (bung[1] + nguc[1]) / 2, nguc[1], nguc[1] ** .5, co]); tr = y < 0; x2 = x * kx; y2 = np.where(tr, y * ky, y * (1 + (ky - 1) * .4)); wl = 1 - bam(.80, .90, z); lx = sx * .082; ly = np.interp(z, [.08, .49, .85], [.015, -.005, -.006]); k = 1 + (chan - 1) * bam(.05, .16, z); x3 = lx + (x - lx) * k; x3 = np.where(z < .76, sx * np.maximum(x3 * sx, .004), x3); y3 = ly + (y - ly) * k
        X = x2 * (1 - wl) + x3 * wl; Y = y2 * (1 - wl) + y3 * wl; return np.c_[X * (1 - wt) + x * wt, Y * (1 - wt) + y1 * wt, z * (1 - wt) + z1 * wt]
    return f
def khuon(ham=1., mui=1., go_may=0., cam=0., ma=0., dai=0.):
    """Hàm nắn mặt nhẹ tay: ham = bề ngang hàm, mui = cỡ mũi, go_may = gờ mày nhô, cam = cằm dài và nhô, ma = má đầy, dai = kéo dài nửa dưới mặt."""
    def f(P):
        x, y, z = P.T; w = np.exp(-((z - 1.515) / .050) ** 2) * bam(.05, -.05, y); X = x * (1 + (ham - 1) * w); n = np.exp(-(x / .026) ** 2 - ((z - 1.578) / .022) ** 2) * bam(-.125, -.150, y); X = X + x * (mui - 1) * n; Y = y - .020 * (mui - 1) * n; Z = z - .012 * (mui - 1) * n; g = np.exp(-((z - 1.660) / .013) ** 2) * bam(.085, .055, np.abs(x)) * bam(-.08, -.12, y); Y = Y - go_may * g; c = np.exp(-(x / .045) ** 2 - ((z - 1.478) / .022) ** 2) * bam(-.05, -.10, y); Y = Y - cam * c; Z = Z - cam * .8 * c - dai * bam(1.56, 1.47, z) * bam(1.40, 1.47, z); q = np.exp(-((np.abs(x) - .075) / .035) ** 2 - ((z - 1.555) / .035) ** 2) * bam(0, -.06, y); X = X + np.sign(x) * ma * q; Y = Y - ma * .5 * q; return np.c_[X, Y, Z]
    return f
def vo_dau(P, c=(0, -.03)):
    """Hàm (góc quanh đầu, độ cao) -> điểm trên mặt da đầu. Góc 0 là chính diện."""
    R0, E = np.hypot(P[:, 0] - c[0], P[:, 1] - c[1]), np.arctan2(P[:, 0], -(P[:, 1] - c[1]))
    def be(a, z, them=.0): w = (np.angle(np.exp(1j * (E - a))) * .11) ** 2 + (P[:, 2] - z) ** 2; i = np.argsort(w)[:14]; R = np.sort(R0[i])[-5:].mean() + them; return A(R * math.sin(a), c[1] - R * math.cos(a), z)
    return be
def bang_tran(d, y0, y1, x, z0, z1, cao, mau, vat_='da'):
    """Băng quấn quanh đầu: y0 trước, y1 sau, x nửa bề ngang, z0/z1 độ cao trước/sau."""
    c, r = (y0 + y1) / 2, (y1 - y0) / 2; e = lambda t, k: np.sign(t) * np.abs(t) ** k
    return tam(lambda u, v: np.array([d.D(x * e(math.sin(t), .85), c - r * e(math.cos(t), .85), z0 + (z1 - z0) * (1 - math.cos(t)) / 2 + cao * (.5 - w)) for t, w in zip((u + .5) * 6.2832, v)]), 80, 7, mau, VL[vat_], .005)
def chum_long(d, goc_, ngon, r, mau, vat_=None, so=0, bep=.55, uon=.012, k=6):
    """Chùm râu/tóc: các lọn từ gốc tới ngọn (toạ độ đầu), võng nhẹ."""
    L = []; g = RS(so + 5)
    for i, (a, b) in enumerate(zip(goc_, ngon)): a, b = np.array(a, float), np.array(b, float); L.append(lon([d.D(*(a + (b - a) * t + A(uon * math.sin(t * 5 + i), -.016 * math.sin(t * 3.14) - uon * .4 * math.sin(t * 6 + i * 2), 0))) for t in np.linspace(0, 1, 6)], r[i] if np.ndim(r) else r * g.uniform(.8, 1.2), k, mau, so + i, bep, .6, 36, 16, V(0, 1, 0)))
    return L
def theo_quan(m):
    """Nhóm xương ở chân của da mang tên cũ (DEF-Knee1) nên không theo khung: đổi sang tên đang dùng (DEF-Knee_1)."""
    b = m.o('body'); co = {q.name for q in m.r.data.bones}
    for g in b.vertex_groups:
        if g.name.startswith('DEF-') and g.name not in co and g.name[-3:-2].isdigit():
            t = g.name[:-3] + '_' + g.name[-3:]
            if t in co and t not in b.vertex_groups: g.name = t
def vai_em(o, lan=55):
    """Vuốt đầu vai áo sau khi co duỗi tay, để vai không bị kéo nhọn lên."""
    P = manh._diem(o); w = bam(.115, .165, np.abs(P[:, 0])) * bam(1.18, 1.27, P[:, 2]); w *= bam(0, .035, cKDTree(P[manh._mep(o)]).query(P)[0]); nh = o.vertex_groups.new(name='vai_em')
    for i in np.flatnonzero(w > 0): nh.add([int(i)], float(w[i]), 'REPLACE')
    e = o.modifiers.new('vai_em', 'SMOOTH'); e.factor = .5; e.iterations = lan; e.vertex_group = 'vai_em'; ten = [x.type for x in o.modifiers]
    if 'SUBSURF' in ten: o.modifiers.move(len(ten) - 1, ten.index('SUBSURF'))
def nam(da='#c98f68', mat_=('#1f3d16', '#5f9a35', '#c4e07a'), may=('#1c120c', '#2c1b10', '#150d08'), vach=None, R=.0142, mi=.0036, may_n=1300, may_dai=.011, gia=0., vocf=None, khuonf=None, moi='#b8604e', do=.75, ma=.05, da_=None, co=1.24, cam_=1., xeo=1., troc=False):
    """Mở mẫu nam, chưa tạo dáng: đổi da, tròng mắt."""
    m = Snow(SNOW); vat(m); theo_quan(m); g0 = manh.goc(m); vocf and voc(m, vocf, 'body', 'shirt', 'pants'); khuonf and voc(m, khuonf, 'head', 'eyebrows'); voc(m, voc_nguoi(1.10, 1.04, (1.09, 1.08), (1., 1.), (1., 1.), 1.16, .012), 'body', 'shirt', 'pants'); manh.mat_du(m, co, cam=cam_, xeo=xeo); troc and manh.tron_so(m); thu = manh.mat_nho(m); manh.khop(m, g0); manh.dau_nho(m); o = m.o('head'); w = np.zeros(len(o.data.vertices), 'f4')
    for f in o.data.polygons:
        if f.material_index in (2, 3): w[list(f.vertices)] = 1
    o.data.attributes.new('moi', 'FLOAT', 'POINT').data.foreach_set('value', w)
    for q in o.material_slots: q.material = bpy.data.materials['snow.skin']
    th.VL['la'] = vat_la(); da_mat(m, nen=da, vach=vach, ma_o=((.062, 1.572), (.034, .024), ma * .2)); ct.mat_sau(m, mat_, R * thu, (.0410, 1.6225)); ct.da_ky(m, ((0, 1.531), (.036, .014)), do, moi, gia); manh.da(m, **(da_ or {}))
    for x in ('shirt', 'pants'): nghi_(m.o(x))
    m.hien(m.o('body')); an(m, 'shoes_base', 'shoes_bottom', 'shoes_parts'); m.xong = lambda: (ct.long_mi(m, '#120a06', mi, 70, .45, .00036), ct.long_may(m, may, may_n, may_dai, .00040)); return m
def d_c(m, x, y, z): return Do(m).C(x, y, z)
def chan_tay(m, quan='#6a4a30', ung=NAU2, cao=.36, bao=NAU, le=.0):
    for s in (1, -1):
        q = m.vo('quan', lambda c: c.x * s > (-.02 if c.z > .78 else 0) and .05 < c.z < 1.0 and abs(c.x) < .25, [(V(0, 0, .95), V(0, 0, 1)), (V(0, 0, .16), V(0, 0, -1)), (V(-.019 * s, 0, 0), V(-s, 0, 0))], .002, .008 + le, 6); son(q, hx(quan), VL['da']); q.data.attributes['mep'].data.foreach_set('value', np.zeros(len(q.data.vertices)))
        q = m.vo('ung', lambda c: c.x * s > 0 and c.z < cao + .1 and abs(c.x) < .25, [(V(0, 0, cao), V(0, .12, 1))], .006, .014 + le, 8); son(q, hx(ung), VL['ung']); q = m.vo('de', lambda c: c.x * s > 0 and c.z < .1 and abs(c.x) < .25, [(V(0, 0, .022), V(0, 0, 1))], .008, .0145 + le, 8); son(q, hx('#3b2415'), VL['da'])
        if bao: q = m.vo('bao_tay', lambda c: .40 < c.x * s < .70, [(V(.535 * s, 0, 0), V(-s, 0, 0)), (V(.648 * s, 0, 0), V(s, 0, 0))], .005, .007, 6); son(q, hx(bao), VL['da'])
def ao_giap(d, mau, z0=.955, z1=1.24, x=.165, ho=.010, doc=.30, khuy=(1.17, 1.12, 1.07), co=.034):
    """Áo giáp da ôm thân, cài khuy xương."""
    m = d.m; b = m.vo('giap', lambda c: abs(c.x) < .26 and z0 - .06 < c.z < z1 + .10, [(V(0, 0, z0), V(0, 0, -1)), (V(0, 0, z1), V(doc, 0, 1)), (V(0, 0, z1), V(-doc, 0, 1)), (V(x, 0, 1.1), V(1, 0, 0)), (V(-x, 0, 1.1), V(-1, 0, 0))], .007, ho, 8, nguon='shirt'); son(b, hx(mau), VL['da']); P = d.nguoc(m.luoi(b)[0], d.Mc)
    for z in khuy:
        w = P[(np.abs(P[:, 0]) < .02) & (np.abs(P[:, 2] - z) < .012)]
        if not len(w): continue
        y = w[:, 1].min(); td.ong_cong(np.array([d.C(k, y - .003 + .010 * (abs(k) / co) ** 2, z) for k in np.linspace(-co, co, 9)]), np.full(9, .0026), '#d9a868', 'da_tron'); khoi(gop(.003, ong([0, 0, -.018], [0, 0, .018], .0056, .0056, '#f1e6cc'), cau([0, 0, -.019], .0066, '#f1e6cc'), cau([0, 0, .019], .0066, '#f1e6cc')), d.C(0, y - .008, z), (.013, .013, .031), .0013, 'xuong', truc(d.C(1, 0, .22) - d.C(0, 0, 0)))
def giau_chan(m):
    o = m.o('body'); b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.z < .25 and abs(v.co.x) < .25], context='VERTS'); b.to_mesh(o.data); b.free()
def quan_ung(m, z=(.10, .31), vong_=2.5, mau='#c79a62'):
    for s, t in ((1, 'L'), (-1, 'R')):
        Mx = m.p['FK-Shin.' + t].matrix @ m.p['FK-Shin.' + t].bone.matrix_local.inverted(); u = [o for o in bpy.data.objects if o.name.startswith('ung')][0 if s == 1 else 1]; P = m.luoi(u)[0]; mi = np.array(Mx.inverted()); th.quan_(P @ mi[:3, :3].T + mi[:3, 3], Mx, [(*z, vong_, 1), (*z, vong_, -1)], mau, (lambda w: w[:, :2].min(0) / 2 + w[:, :2].max(0) / 2)((lambda q: q[(q[:, 2] > .12) & (q[:, 2] < .30)])(P @ mi[:3, :3].T + mi[:3, 3])))
def kieu_thanh_moc():
    """Cung thủ trẻ của rừng: áo choàng và mũ trùm bằng lá, mắt xanh, ngậm cọng cỏ, tay với tên sau lưng."""
    m = nam('#d9a27a', ('#143312', '#3f9a3a', '#c8f07a'), ('#2a1a0e', '#3b2513', '#1c1109'), ma=.26, moi='#bd7a60', do=.5); g = RS(11); rad = math.radians
    m.doi((0, 0, -.012)); m.quay('MSTR-Hips', (0, 0, 1), -14); m.quay('MSTR-Hips', (0, 1, 0), 3)
    m.chi('FK-Thigh_Parent.R', 'FK-Shin.R', V(-.15, .10, .092), V(-.45, -1, 0), 'FK-Foot.R'); m.dinh('FK-Foot.R', Matrix.Rotation(rad(-38), 3, 'Z')); m.chi('FK-Thigh_Parent.L', 'FK-Shin.L', V(.17, -.12, .092), V(.15, -1, 0), 'FK-Foot.L'); m.dinh('FK-Foot.L', Matrix.Rotation(rad(14), 3, 'Z'))
    m.quay('FK-RibCage', (1, 0, 0), 4); m.quay('FK-Chest', (0, 0, 1), -10); m.quay('FK-Chest', (0, 1, 0), -4)
    m.chi('FK-Upperarm_Parent.L', 'FK-Forearm.L', V(.47, -.28, 1.17), V(.5, .5, -1), 'FK-Hand.L'); m.dinh('FK-Hand.L', he((1, 0, 0), (0, -1, 0), (.55, -.85, .02), (.05, .10, 1)))
    m.chi('FK-Upperarm_Parent.R', 'FK-Forearm.R', V(-.275, .075, 1.625), V(-1, -.35, .55), 'FK-Hand.R'); m.dinh('FK-Hand.R', he((-1, 0, 0), (0, -1, 0), (.62, .62, -.20), (.45, -.60, -.55)))
    CUNG = ct.dv(A(.10, -.06, 1)); nam_can.khep(m, 'L', .0205, CUNG); TEN = ct.dv(d_c(m, -.165, .165, 1.46) - d_c(m, .10, .175, .98) + A(-.01, -.05, .01)); nam_can.khep(m, 'R', .0052, TEN); m.quay('FK-Neck', (0, 0, 1), 14); m.quay('FK-Head', (0, 0, 1), 12); m.quay('FK-Head', (1, 0, 0), 5); m.quay('FK-Head', (0, 1, 0), 4)
    for k, v in {'EyebrowsDown': .95, 'EyebrowsIn': .35, 'LipsNarrow': .25, 'LipsDown': .20, 'Eyelid_Upper_CloseOpen.L': .50, 'Eyelid_Upper_CloseOpen.R': .62, 'Eyelid_Lower_CloseOpen.L': .40, 'Eyelid_Lower_CloseOpen.R': .56, 'CheekRaise.R': .45}.items(): m.hanh(k, v)
    m.nhin(V(-.35, -6, 1.62)); m.xong(); an(m, 'hair_base'); d = Do(m); son(m.o('shirt'), hx('#58713a'), VL['vai']); son(m.o('pants'), hx('#5a4630'), VL['da']); an(m, 'pants'); chan_tay(m, '#6b5138', '#4a3120', bao='#5b4a34'); giau_chan(m)
    ao_giap(d, '#6a4527', z1=1.27, khuy=(1.11, 1.07, 1.03)); d.that_lung(.955, .050, '#3a2415', .022); XANH = ('#4e7a2c', '#6a9438', '#3a6426', '#88a845', '#b59a3c')
    for i, a in enumerate(np.linspace(-np.pi, np.pi, 9)[:-1] + .2): d.ta(a, .86, .20 + .03 * (i % 2), .035, ('#4d6a30', '#5d7a38')[i % 2], VL['vai'], .012 + .010 * (i % 2), nhon=.30, son_=.004)
    d.khoa(.030); quan_ung(m)
    # mái tóc rối dưới mũ
    L = []
    for i, (x, dx, dz, r) in enumerate(((-.074, -.020, -.105, .013), (-.052, .012, -.046, .017), (-.028, .040, -.058, .018), (.000, .048, -.040, .019), (.026, .050, -.060, .017), (.050, .042, -.078, .015), (.012, -.040, -.030, .012), (-.086, -.008, -.14, .011), (.088, .010, -.13, .012), (.040, .058, -.036, .010), (-.040, -.020, -.030, .010))): L.append(lon([d.D(x * .75, -.055, 1.765), d.D(x * .95, -.118, 1.752), d.D(x + dx * .55, -.146 + .012 * (abs(x) > .06), 1.735 + dz * .45), d.D(x + dx, -.138 + .05 * (abs(x) > .06) - .006 * g.uniform(), 1.735 + dz)], r, 6, ('#2a180c', '#6b4423'), i, .6, .6, 36, 16, V(0, 1, 0)))
    dan('toc', L, VL['toc']); ct.soi_lon(DUONG, vl.toc('toc_soi', .32, .04), 2600)
    # mũ trùm và áo choàng lá: xếp lớp như vảy
    L = []; hq = d.nguoc(m.luoi(m.o('head'))[0], d.Md); hq = hq[hq[:, 2] > 1.50]; tam_ = A(0, -.015, 1.635); hd = ct.dv(hq - tam_); hr = np.linalg.norm(hq - tam_, axis=1); kd = cKDTree(hd); h_ = lambda b, p: np.stack([np.sin(b) * np.cos(p), -np.cos(b), np.sin(b) * np.sin(p)], -1); R_ = lambda h: np.minimum(hr[kd.query(h, 12)[1]].mean(-1), .165) + .020
    tam(lambda u, v: (lambda h: np.array([d.D(*q) for q in tam_ + h * R_(h)[:, None]]))(h_(np.radians(66 + 108 * v), np.pi * (-.30 + 1.60 * u))), 60, 40, '#2f4a1e', VL['vai'], .004)
    for j, be in enumerate((172, 156, 140, 124, 109, 95, 82)):
        n = int(6 + 13 * math.sin(rad(be)))
        for i in range(n): h = h_(rad(be), np.pi * (-.26 + 1.52 * (i + .5 * (j % 2)) / n)); t_ = h_(rad(be - 12), np.pi * (-.26 + 1.52 * (i + .5 * (j % 2)) / n)) - h; la(L, d.D(*(tam_ + h * (R_(h) + .004 + .002 * j))), d.D(*(t_ + g.normal(size=3) * .03)) - d.D(0, 0, 0), d.D(*h) - d.D(0, 0, 0), g.uniform(.085, .115), g.uniform(.026, .034), XANH[g.randint(0, 5) if g.uniform() < .8 else 0], g, .22)
    for j, (z, R1, R2, n, dai) in enumerate(((1.285, .235, .150, 26, .150), (1.325, .200, .130, 24, .145), (1.365, .160, .108, 20, .135), (1.400, .118, .090, 16, .120))):
        for i in range(n):
            a = (i + .5 * (j % 2)) / n * 6.2832; o = A(math.cos(a), math.sin(a), 0); p = A(o[0] * R1, .005 + o[1] * R2, z + .012 * abs(o[0])); la(L, d.C(*p), d.C(*(o * A(.75, .75, 0) + A(0, 0, -.70 - .3 * (j == 0)))) - d.C(0, 0, 0), d.C(*(o * .8 + A(0, 0, .6))) - d.C(0, 0, 0), dai * g.uniform(.85, 1.15), g.uniform(.030, .040), XANH[g.randint(0, 4 + (g.uniform() < .3))], g, .12)
    q = dan('la_choang', L, th.VL['la']); e = q.modifiers.new('d', 'SOLIDIFY'); e.thickness = .0014
    d.day_deo([(.045, -.13, 1.235), (-.07, -.13, 1.09), (-.145, -.04, 1.00), (-.12, .07, 1.0), (-.02, .11, 1.11)], .030, '#4a2f1c', VL['da'], 'GEO-snow-shirt', 'giap')
    # ống tên sau lưng, tên lông trắng
    b0, b1 = d.C(.10, .175, .98), d.C(-.165, .165, 1.46); ax = ct.dv(b1 - b0); X = truc(ax); t = np.linspace(0, 1, 30); td.ong_cong(b0 + (b1 - b0) * t[:, None], .046 + .010 * t + .004 * (t > .90) + .003 * (np.abs(t - .5) < .06), '#5a3820', 'da_tron', 24); td.long(b1 + X[:, 0] * .054 * np.cos(np.linspace(0, 6.28, 900))[:, None] + X[:, 1] * .054 * np.sin(np.linspace(0, 6.28, 900))[:, None], np.tile(ax * .3, (900, 1)) + X[:, 0] * np.cos(np.linspace(0, 6.28, 900))[:, None] + X[:, 1] * np.sin(np.linspace(0, 6.28, 900))[:, None], .030, .0005, ['#c9b08a', '#a98a5c'], 2, .4, 60, .5)
    def ten(p, h, dai=.70, dau=False):
        h = ct.dv(np.array(h, float)); Y = truc(h); td.ong_cong(np.array([p - h * dai, p]), .0042, '#b98a55', 'go')
        for k in range(3): w = Y[:, 0] * math.cos(k * 2.094) + Y[:, 1] * math.sin(k * 2.094); tam(lambda u, v, w=w: p - h * (.012 + .10 * (1 - v))[:, None] - h * (u * .02)[:, None] + w * (u * .021 * np.sin(np.pi * np.clip(v * .9 + .08, 0, 1)) ** .6)[:, None], 7, 40, lambda u, v: np.where(((v > .3) & (v < .5))[:, None], hx('#6a9438'), hx('#f0ead8')) * (1 - .15 * (np.sin(v * 160 + u * 14) > .3))[:, None], VL['lua'], .0010, False)
        if dau: khoi(lambda P: (np.maximum(np.abs(P[:, 0]) * .8 + np.abs(P[:, 1]) * 1.4 - np.interp(P[:, 2], [-.01, 0, .012, .05], [.003, .006, .013, 0]), -.01 - P[:, 2]) * .6, np.broadcast_to(hx('#8d8378'), P.shape)), p - h * dai, (.018, .012, .055), .0012, 'da_tang', truc(-h))
    for i in range(6): a = i * 1.05; ten(b1 + X[:, 0] * .026 * math.cos(a) + X[:, 1] * .026 * math.sin(a) + ax * g.uniform(.13, .19), ax + g.normal(size=3) * .03)
    k = lambda x: np.array(m.p[x].matrix.translation); ten(m.tam['R'] + TEN * .10, TEN, .62)
    # cung
    gl, tr = m.tam['L'], CUNG; ra = ct.dv(A(.62, -.75, 0)); ra = ct.dv(ra - tr * (ra @ tr)); z = np.linspace(-1, 1, 90); Q = gl + tr * (z * .68)[:, None] + ra * (.0 - .19 * np.abs(z) ** 1.7 + .13 * np.clip(np.abs(z) - .74, 0, 1) ** 1.3 * 4)[:, None]; td.ong_cong(Q, .0165 - .0095 * np.abs(z) ** 1.5, '#7a4a26', 'go'); a, b = Q[2], Q[-3]; td.ong_cong(np.array([a, (a + b) / 2, b]), .0022, '#efe6d0', 'da_tron')
    for w0, w1, mau in ((-.08, .08, NAU2), (.42, .50, '#6a9438'), (-.50, -.42, '#6a9438')):
        n = 220; s_ = np.linspace(w0, w1, n); C_ = np.stack([np.interp(s_, z, Q[:, j]) for j in range(3)], -1); w = np.linspace(0, 1, n) * 6.2832 * abs(w1 - w0) * .68 / .0085; Y = truc(tr); td.ong_cong(C_ + (Y[:, 0][None] * np.cos(w)[:, None] + Y[:, 1][None] * np.sin(w)[:, None]) * .0165, np.full(n, .0040), mau, 'da_tron')
    for e_ in (Q[:8], Q[-8:][::-1]): td.ong_cong(e_, np.linspace(.0085, .0095, 8), '#efe3c6', 'xuong')
    return dict(m=m, D=d.D, C=d.C, H=d.H, may_anh={'ca': (V(.03, 0, .98), 2.12, 1.33, (-.05, -1, .03)), 'than': (V(.05, 0, 1.35), 1.05, 1, (-.05, -1, .03))})
def da_tang(P0, h, xoay, mau='#8b8983', so=1, reu=True):
    """Phiến đá đẽo: hộp bo có mặt ghè và rêu."""
    h = A(*h); f0 = hop([0, 0, 0], h, min(h) * .55, mau)
    def f(P): d, c = f0(P); n1, n2 = nhieu(P, .045, so), nhieu(P, .014, so + 7); e = np.abs(n1); d = d + .009 * e + .0022 * n2; r_ = np.clip((P[:, 2] / h[2] - .2) * 1.2 + n1 * 1.8, 0, 1)[:, None] * .75 * reu; c = c * (1 + .28 * np.clip(n1, -1, 1) + .12 * np.clip(n2, -1, 1))[:, None]; return d * .8, (c * (1 - r_) + hx('#5f7a35') * r_).clip(0, 1)
    return khoi(f, P0, tuple(h * 1.12 + .004), max(h) / 34, 'da_tang', xoay)
def siet(khoi_, tam_, truc_, xa, day, mau):
    """Dây buộc siết sát mặt một khối: dò mặt khối theo từng góc quanh truc_ rồi đặt dây lún nhẹ vào đó; xa: các vị trí dọc trục."""
    from mathutils.bvhtree import BVHTree
    cay = BVHTree.FromPolygons(khoi_[0].tolist(), khoi_[1].tolist()); X = truc(ct.dv(truc_)); w = np.linspace(0, 6.2832, 121) + math.atan2(X[1, 1], X[1, 0]); huong = np.outer(np.cos(w), X[:, 0]) + np.outer(np.sin(w), X[:, 1])
    for j, x in enumerate(xa):
        o = tam_ + X[:, 2] * x; do = [cay.ray_cast(V(*(o + h * .4)), V(*-h))[3] for h in huong[:-1]]; ban = np.array([.4 - q if q else 0 for q in do]); ban = np.maximum.reduce([np.roll(ban, i) for i in (-1, 0, 1)]); ban = np.append(ban, ban[0]) + day * .37
        td.ong_cong(o + huong * ban[:, None], np.full(121, day), mau[j % len(mau)], 'da_tron')
def quai(c, tr, dinh_, r=.0118, dai=.084, mau='#efe3c6'):
    """Quai xương nằm gọn trong nắm tay, hai dây từ hai đầu quai chụm xuống dinh_."""
    q = np.linspace(-dai, dai, 25); td.ong_cong(c + tr * q[:, None], r + .0035 * bam(.69 * dai, .95 * dai, np.abs(q)), mau, 'xuong'); X = truc(tr); w = np.linspace(0, 18.85, 90)
    for e in (-.86, .86): p = c + tr * dai * e; thung([p + A(0, 0, -.006), p * .5 + (dinh_ + A(0, 0, .05)) * .5, dinh_], .0042, 200, .026); td.ong_cong(p + tr * np.linspace(-.007, .007, 90)[:, None] + (np.outer(np.cos(w), X[:, 0]) + np.outer(np.sin(w), X[:, 1])) * (r + .0027), .0042, '#cdb98e', 'da_tron')
def do_thach_kien():
    """Thợ đá già như tảng núi: người vuông bè, râu bạc tới ngực, phiến đá trên vai, chống búa đá trước mặt."""
    m = nam('#cf9a78', ('#2c3a44', '#6f8c9c', '#c8dde6'), ('#a9a8a4', '#d5d3cc', '#8b8a86'), mi=.0026, may_n=1900, may_dai=.019, gia=1., ma=.34, vocf=voc_nguoi(1.55, 1.42, (1.34, 1.38), (1.52, 1.62), (1.34, 1.35), 1.35, .020), khuonf=khuon(1.16, 1.25, .008, -.004, .010), cam_=-.6); g = RS(21); rad = math.radians
    m.doi((0, 0, -.03))
    for s, t, y in ((1, 'L', 22), (-1, 'R', -22)): m.chi('FK-Thigh_Parent.' + t, 'FK-Shin.' + t, V(.185 * s, .0, .092), V(.30 * s, -1, 0), 'FK-Foot.' + t); m.dinh('FK-Foot.' + t, Matrix.Rotation(rad(y), 3, 'Z'))
    m.quay('FK-RibCage', (1, 0, 0), 4); m.quay('FK-Chest', (1, 0, 0), 3)
    CAN = A(0, -.375, 0)  # trục cán búa
    for t, s, z in (('R', 1, 1.005), ('L', -1, 1.125)): nam_can.cam(m, t, .0265, CAN + A(0, 0, z), (0, 0, 1), (.85 * s, .5, 0), (-s, .25, -.55), thu=True)
    m.quay('FK-Neck', (1, 0, 0), 4); m.quay('FK-Head', (0, 0, 1), -10); m.quay('FK-Head', (0, 1, 0), -3); m.quay('FK-Head', (1, 0, 0), 5)
    for k, v in {'EyebrowsDown': 1., 'EyebrowsIn': .55, 'LipsDown': .55, 'CheekRaise': .30, 'Eyelid_Upper_CloseOpen': .50, 'Eyelid_Lower_CloseOpen': .42}.items(): m.hanh(k, v)
    m.nhin(V(-.70, -6, 1.66)); m.xong(); an(m, 'hair_base', 'pants'); d = Do(m); TIM = '#6b4fb8'; son(m.o('shirt'), hx('#8a7a68'), VL['vai']); chan_tay(m, '#5b4a3c', '#3b2d24', .33, '#4a382b', .004); giau_chan(m)
    ao_giap(d, '#5a3d2a', .94, 1.27, .20, .022, .22, ()); d.that_lung(.945, .085, '#3a2618', .034)
    for i, a in enumerate(np.linspace(-np.pi, np.pi, 13)[:-1] + .2): d.ta(a, .58, .24 + .03 * (i % 2), .045, ('#6d4a33', '#54382a')[i % 2], VL['da'], .012 + .009 * (i % 2), day=.007, nhon=.25)
    d.ta(-1.5708, .62, .40, .085, TIM, VL['vai'], .036, nhon=.12); d.ta(1.5708, 1.0, .40, .085, TIM, VL['vai'], .036)
    y0 = d.c[1] - d.ban(-1.5708) - .030; da_tang(d.H(d.c[0], y0, .945), (.060, .050, .018), truc(d.H(0, -1, 0) - d.H(0, 0, 0)), '#9a9790', 3, False)
    # lông gấu quanh vai, phiến đá xếp chồng hai vai
    so = m.o('shirt'); LONG = ['#4a3526', '#6b4d36', '#2f2119', '#8a684a']; d.long_(so, lambda k: (k[:, 2] > 1.245) & (np.abs(k[:, 0]) < .34) & (np.hypot(k[:, 0], k[:, 1] + .02) > .085), 20000, .075, LONG, d.Mc, d.C(0, -.01, 1.24), .8, A(0, 0, -.15), .0006, .55, 2, .6)
    for s in (1, -1):
        K, _ = mo(m, 'FK-Upperarm_Parent.' + ('L' if s > 0 else 'R'))
        for j, (x, z, h) in enumerate(((.335, 1.415, (.066, .088, .020)), (.270, 1.452, (.078, .100, .023)), (.200, 1.482, (.070, .090, .020)))): n = d.C(s * (.62 - .22 * j), -.05, 1) - d.C(0, 0, 0); da_tang(d.C(s * x, -.005, z), h, truc(n, d.C(0, 1, 0) - d.C(0, 0, 0)) @ np.array(Matrix.Rotation(1.5708 + g.uniform(-.1, .1), 3, 'Z')), ('#8b8983', '#97948c', '#7f7e7a')[j], 11 + j * 3 + s)
    # tóc bạc chải ngược, búi thấp; râu dài, ria, hai bím buộc vòng đá
    P = d.nguoc(m.luoi(m.o('head'))[0], d.Md); BAC = ('#8e8c88', '#f0eee6')
    be = vo_dau(P)
    L = []; go, ng, rr = [], [], []
    for z, A_, dz, r in ((1.592, (-70, 70, 4), .12, .010), (1.570, (-78, 78, 8), .17, .013), (1.545, (-88, 88, 9), .22, .017), (1.520, (-80, 80, 12), .28, .019), (1.500, (-72, 72, 14), .33, .020), (1.480, (-58, 58, 11), .37, .021), (1.464, (-38, 38, 7), .39, .019)):
        for a in np.radians(np.linspace(*A_)):
            if z > 1.505 and abs(a) < (.62 if z < 1.56 else 1.1): continue
            p = be(a, z, -.012); go.append(p); f = abs(a) / 1.5; ng.append(A(p[0] * (.62 - .1 * f), p[1] - .050 + .045 * f, 1.470 - dz * (1 - .55 * f ** 1.5) * g.uniform(.88, 1.08))); rr.append(r * g.uniform(.85, 1.15) * (1 - .35 * bam(1.05, 1.5, abs(a))))
    L += chum_long(d, go, ng, rr, BAC, so=100)
    for s in (1, -1):
        for i, (dx, dz, r) in enumerate(((.075, -.060, .013), (.095, -.035, .012), (.060, -.085, .011))): p = be(.10 * s + .06 * s * i, 1.553, .002); L.append(lon([d.D(*p), d.D(p[0] + s * dx * .35, p[1] - .020, p[2] - .004), d.D(p[0] + s * dx * .75, p[1] - .006, p[2] + dz * .45), d.D(p[0] + s * dx * 1.05, p[1] + .012, p[2] + dz * 1.1)], r, 6, BAC, 160 + i + s * 5, .6, .5, 36, 16, V(0, 0, 1)))
    for i, a in enumerate(np.linspace(-1.95, 1.95, 21)):  # tóc chải ngược ra sau
        z0 = 1.735 - .115 * bam(.35, 1.8, abs(a)); p = be(a, min(z0, 1.735), .002); s = np.sign(a); L.append(lon([d.D(p[0] * .97, p[1] + .004, p[2] - .008), d.D(p[0] * .99, p[1] + .030, p[2] + .024 * (1 - abs(a) / 2.4)), d.D(p[0] * .98, .055, p[2] + .014 - .02 * abs(a)), d.D(p[0] * .85 + .0, .128, 1.655 - .02 * abs(a)), d.D(p[0] * .55, .150, 1.56), d.D(p[0] * .60, .135, 1.44 + .02 * g.uniform())], .021, 6, BAC, 200 + i, .6, .5, 40, 18, V(0, .2, 1) if abs(a) < 1 else V(1, 0, .3)))
    for i, x in enumerate(np.linspace(-.096, .096, 9)): L.append(lon([d.D(x, -.085, 1.735 - 2.6 * x * x), d.D(x * 1.02, -.035, 1.768 - 4.2 * x * x), d.D(x, .05, 1.764 - 4.2 * x * x), d.D(x * .9, .118, 1.69), d.D(x * .7, .138, 1.58)], .024, 6, BAC, 230 + i, .6, .4, 40, 18, V(0, .3, 1)))
    for x in (0, .015, -.015, .030, -.030): p = be(x * 9, 1.511, .001); L.append(lon([d.D(*p), d.D(x * 1.1, p[1] - .020, 1.494), d.D(x * 1.2, p[1] - .024, 1.462), d.D(x * 1.1, p[1] - .018, 1.38)], .016, 5, BAC, 170 + int(x * 100), .6, .5, 36, 14, V(0, 1, 0)))
    dan('toc_rau', L, VL['toc']); ct.soi_lon(DUONG, vl.toc('toc_soi', .36, .03), 15000, .00032)
    # băng trán da và viên đá
    bang_tran(d, be(0, 1.712)[1] - .010, .172, .121, 1.712, 1.690, .024, '#4a3222'); p = be(0, 1.712, .022); da_tang(d.D(*p), (.021, .018, .009), truc(d.D(0, -1, .1) - d.D(0, 0, 0)), '#8f7fd0', 5, False)
    # búa đá
    k = lambda x: np.array(m.p[x].matrix.translation); tay_ = [np.mean([k(f'FK-{n}{j}.{t}') for n in ('Index', 'Middle', 'Ring', 'Pinky') for j in (1, 2, 3)] + [k('FK-Thumb3.' + t)], 0) for t in 'LR']; c = CAN; t = np.linspace(0, 1, 40)[:, None]; a, b = A(c[0], c[1], .10), A(c[0], c[1], 1.26); td.ong_cong(a + (b - a) * t, .0185 + .001 * np.sin(t[:, 0] * 40), '#7a4f2e', 'go'); tam = A(c[0], c[1], .165); bua = da_tang(tam, (.215, .105, .125), np.array(Matrix.Rotation(.14, 3, 'Z')), '#8d8a83', 31)
    for z0, z1, R_, mau in ((.285, .36, .0225, NAU2), (.94, 1.16, .0215, '#5a3a24'), (1.205, 1.245, .0225, TIM)): n = 300; s_ = np.linspace(z0, z1, n); w = np.linspace(0, 1, n) * 6.2832 * (z1 - z0) / .0095; td.ong_cong(np.c_[c[0] + R_ * np.cos(w), c[1] + R_ * np.sin(w), s_], np.full(n, .0048), mau, 'da_tron')
    Rz = np.array(Matrix.Rotation(.14, 3, 'Z'))
    for sx in (-1, 1): siet(bua, tam, Rz @ A(1, 0, 0), [sx * .058 + (j - 1) * .0125 for j in range(3)], .0068, ('#4a3222', '#5a3d28', '#432c1d'))
    for s, t in ((1, 'L'), (-1, 'R')):
        u = [o for o in bpy.data.objects if o.name.startswith('ung')][0 if s == 1 else 1]; Mx = np.array(m.p['FK-Shin.' + t].matrix @ m.p['FK-Shin.' + t].bone.matrix_local.inverted()); d.long_(u, lambda k: (k[:, 2] > .285) & (k[:, 2] < .35), 6000, .045, LONG, Mx, (Mx @ np.array([.082 * s, .01, .31, 1]))[:3], 1., A(0, 0, -.35), .0006, .5, 5, .7)
    return dict(m=m, D=d.D, C=d.C, H=d.H, may_anh={'ca': (V(0, 0, .97), 2.10, 1.33, (-.12, -1, .03)), 'than': (V(0, 0, 1.38), 1.05, 1, (-.12, -1, .03)), 'mat': (V(0, -.03, 1.60), .56, 1, (-.14, -1, .0))})
def trinh_bach_lang():
    """Thuỷ thủ già: cao gầy, da sạm nắng, tóc bạc gợn sóng bay ngược gió, cười nửa miệng; cuộn thừng vắt vai, lao ngạnh xương, neo đá."""
    m = nam('#b57a50', ('#123a55', '#3f8fb8', '#bfe8f5'), ('#8f8d88', '#c9c7c0', '#6f6d69'), mi=.0026, may_n=1500, may_dai=.015, gia=.9, ma=.30, moi='#9c5f48', do=.35, cam_=-.8, vocf=voc_nguoi(.86, .84, (.90, .86), (.82, .78), (.86, .84), .86), khuonf=khuon(.93, 1.16, .006, .010, -.007, .012)); g = RS(41); rad = math.radians
    m.doi((-.035, 0, -.014)); m.quay('MSTR-Hips', (0, 1, 0), -5); m.quay('MSTR-Hips', (0, 0, 1), 12)
    m.chi('FK-Thigh_Parent.R', 'FK-Shin.R', V(-.115, .03, .092), V(-.15, -1, 0), 'FK-Foot.R'); m.dinh('FK-Foot.R', Matrix.Rotation(rad(-14), 3, 'Z')); m.chi('FK-Thigh_Parent.L', 'FK-Shin.L', V(.175, -.13, .092), V(.40, -1, 0), 'FK-Foot.L'); m.dinh('FK-Foot.L', Matrix.Rotation(rad(30), 3, 'Z'))
    m.quay('FK-Spine', (0, 1, 0), 5); m.quay('FK-RibCage', (0, 1, 0), 4); m.quay('FK-Chest', (0, 0, 1), -8)
    m.chi('FK-Upperarm_Parent.R', 'FK-Forearm.R', V(-.43, -.20, 1.36), V(-.7, .5, -1), 'FK-Hand.R'); m.dinh('FK-Hand.R', he((-1, 0, 0), (0, -1, 0), (-.55, -.85, .05), (-.02, .06, 1)))
    TAY_NEO = ct.dv(A(-1, -.22, -.10)); m.chi('FK-Upperarm_Parent.L', 'FK-Forearm.L', V(.33, -.10, .93), V(.8, .8, -.1), 'FK-Hand.L'); m.dinh('FK-Hand.L', he((1, 0, 0), (0, -1, 0), (.12, -.10, -.98), TAY_NEO))
    LAO = ct.dv(A(-.05, .02, 1)); nam_can.khep(m, 'L', .0125, TAY_NEO); nam_can.khep(m, 'R', .0178, LAO); m.quay('FK-Neck', (0, 0, 1), -3); m.quay('FK-Head', (0, 0, 1), 2); m.quay('FK-Head', (0, 1, 0), -6); m.quay('FK-Head', (1, 0, 0), -3)
    for k, v in {'LipsDown.L': .70, 'LipsDown.R': .35, 'LipsNarrow': .15, 'EyebrowsDown.L': .95, 'EyebrowsDown.R': .35, 'EyebrowsIn': .3, 'Eyelid_Upper_CloseOpen': .60, 'Eyelid_Lower_CloseOpen': .40}.items(): m.hanh(k, v)
    m.nhin(V(.02, -6, 1.66)); m.xong(); an(m, 'hair_base', 'pants'); d = Do(m); XANH, SAM, KEM = '#2f7fae', '#1d4e70', '#e6d9bd'
    son(m.o('shirt'), hx(KEM), VL['vai']); chan_tay(m, '#6f6350', '#4a3a2c', .30, None, .0); giau_chan(m); quan_ung(m, (.10, .26), 2.2, '#cdb98e')
    # áo dài da hải cẩu mở ngực, thắt lưng thừng
    ao_giap(d, XANH, .93, 1.29, .175, .012, .55, ()); d.that_lung(.955, .060, SAM, .018)
    for i, (a, r_) in enumerate(((-1.5708 + .95, .95), (-1.5708 + 1.95, 1.1), (1.5708, 1.1), (-1.5708 - 1.95, 1.1), (-1.5708 - .95, .95))): d.ta(a, r_, .47 - .03 * (i % 2), .10, XANH, VL['da'], .028, son_=.012, gio=(.07, .05, 0))
    d.ta(-1.5708, .60, .24, .05, KEM, VL['vai'], .012, nhon=.3)
    w = np.linspace(0, 1, 420)
    for k in range(3): a = w * 6.2832; f_ = a * 22 + k * 2.094; r = np.array([d.ban(x) for x in a]) + .016 + .0055 * np.cos(f_); td.ong_cong(np.array([d.H(*q) for q in np.c_[d.c[0] + r * np.cos(a), d.c[1] + r * np.sin(a), d.z + .004 + .0055 * np.sin(f_)]]), np.full(420, .0052), ('#cdb98e', '#bda678', '#d8c79f')[k], 'da_tron')
    d.khoa(.034, -1.5708 + .15)
    for s in (1, -1):
        q = m.vo('bao_tay', lambda c: .40 < c.x * s < .70, [(V(.55 * s, 0, 0), V(-s, 0, 0)), (V(.635 * s, 0, 0), V(s, 0, 0))], .005, .009, 6); son(q, hx(SAM), VL['da'])
    # cuộn thừng to vắt chéo người
    W = [d.day_deo([(-.02, .10, 1.12), (.06, .09, 1.25), (.115, .04, 1.34), (.118, -.05, 1.345), (.085, -.11, 1.28), (.02, -.13, 1.20), (-.08, -.12, 1.08), (-.14, -.02, .99), (-.10, .08, 1.03)], .010, '#bda678', VL['da'], 'GEO-snow-shirt', 'giap', kin=True, ho=.006)]
    q, nn = W[0][1], W[0][2]; T = ct.dv(np.gradient(q, axis=0)); B = ct.dv(np.cross(T, nn)); I = lambda X: np.stack([np.interp(np.linspace(0, 1, 700), np.linspace(0, 1, len(X)), X[:, j]) for j in range(3)], -1); q, nn, B = I(q), I(nn), I(B); t = np.linspace(0, 1, 700)
    for j, (o1, o2) in enumerate(((-.026, .012), (0, .015), (.026, .012), (-.013, .034), (.013, .034))):
        for k in range(3): f_ = t * 6.2832 * 30 + k * 2.094 + j; td.ong_cong(q + B * (o1 + .006 * np.cos(f_))[:, None] + nn * (o2 + .006 * np.sin(f_))[:, None], np.full(700, .0060), ('#cdb98e', '#b89f70', '#dccba4')[k], 'da_tron')
    # tóc bạc gợn sóng bay ngược gió, râu dê
    P = d.nguoc(m.luoi(m.o('head'))[0], d.Md); be = vo_dau(P); BAC = ('#a3a29f', '#f4f2ec'); L = []; bay = A(.62, .55, -.28)
    for i, a in enumerate(np.linspace(-1.9, 1.9, 23)):
        z0 = 1.728 - .115 * bam(.35, 1.8, abs(a)); p = be(a, z0, .001 - .022 * bam(1.0, 1.5, abs(a))); gx = p[0]; q0 = d.D(*p); q1 = d.D(gx * 1.02, p[1] + .035, z0 + (.044 + .008 * math.sin(i * .9)) * (1 - abs(a) / 2.6)); q2 = d.D(gx * 1.02, .050, z0 + .022 - .012 * abs(a)); q3 = d.D(gx * .95, .125, 1.655 - .02 * abs(a)); l_ = .20 + .07 * g.uniform(); hu = ct.dv(bay + g.normal(size=3) * .13); q = [q0, q1, q2, q3] + [q3 + hu * l_ * s + A(0, 0, 1) * .028 * math.sin(s * 7 + i * .5) * s + A(-.4, .6, 0) * .02 * math.cos(s * 6 + i) * s for s in (.3, .55, .8, 1.)]; L.append(lon(q, .021, 6, BAC, 400 + i, .6, .7, 60, 18, V(0, .2, 1) if abs(a) < 1 else V(1, 0, .3)))
    for i, x in enumerate(np.linspace(-.096, .096, 9)): L.append(lon([d.D(x, -.095, 1.728 - 2.6 * x * x), d.D(x * 1.02, -.035, 1.796 - 4.2 * x * x), d.D(x, .05, 1.786 - 4.2 * x * x), d.D(x * .9, .118, 1.70), d.D(x * .7 + .03, .150, 1.60), d.D(x * .7 + .10, .21, 1.56)], .024, 6, BAC, 430 + i, .6, .5, 50, 18, V(0, .3, 1)))
    for i, (x, z, l_, r) in enumerate(((-.034, 1.492, .050, .012), (.034, 1.492, .050, .012), (-.020, 1.500, .082, .013), (.020, 1.500, .082, .013), (0, 1.506, .100, .015), (-.012, 1.484, .100, .013), (.012, 1.484, .100, .013), (0, 1.518, .040, .008))): p = be(x * 9, z, .002); L.append(lon([d.D(*p), d.D(x * 1.05, min(p[1], -.150) - .028, z - l_ * .22), d.D(x * .75 + .004, min(p[1], -.150) - .030, z - l_ * .75), d.D(.012 + x * .3, min(p[1], -.150) - .012, z - l_ * 1.25)], r * 1.25, 5, BAC, 450 + i, .6, .5, 30, 14, V(0, 1, 0)))
    for i, (x, r) in enumerate(((.052, .013), (.070, .011), (-.060, .012))): p = be(x * 9, 1.735, .010); L.append(lon([d.D(x * .8, -.09, 1.768), d.D(*(p + A(0, -.012, .012))), d.D(x + .012, p[1] - .022, 1.705), d.D(x + .030, p[1] - .004, 1.665), d.D(x + .046, p[1] + .004, 1.650)], r, 6, BAC, 470 + i, .6, .6, 36, 16, V(0, 1, 0)))
    for s in (1, -1):
        for i, (dx, dz, r) in enumerate(((.052, -.020, .0085), (.040, -.028, .0075))): p = be(.08 * s + .05 * s * i, 1.553, .001); L.append(lon([d.D(*p), d.D(p[0] + s * dx * .4, p[1] - .012, p[2] - .005), d.D(p[0] + s * dx * .85, p[1] + .000, p[2] + dz * .7), d.D(p[0] + s * dx * 1.15, p[1] + .012, p[2] + dz * .4)], r, 5, BAC, 460 + i + s * 5, .6, .5, 30, 14, V(0, 0, 1)))
    dan('toc_rau', L, VL['toc']); ct.soi_lon(DUONG, vl.toc('toc_soi', .36, .03), 11000, .00030)
    # khăn quàng cổ thắt nút
    for j, (z, R1, R2, dz) in enumerate(((1.375, .178, .158, .066), (1.408, .140, .135, .055))):
        def quang(u, v, z=z, R1=R1, R2=R2, dz=dz, j=j): a = u * 6.2832; n1 = np.sin(a * 4 + j) * .006 + np.sin(a * 9 + j * 2) * .003; w = np.sin(v * np.pi); r = 1 + .15 * w + n1 * 3; return np.array([d.C(*x) for x in np.c_[np.cos(a) * R1 * r, .010 + np.sin(a) * R2 * r, z + dz * (.5 - v) + n1 - .055 * np.clip(-np.sin(a), 0, 1) ** 2]])
        tam(quang, 110, 14, SAM, VL['vai'], .004)
    for s in (-1, 1): tam(lambda u, v, s=s: np.array([d.C(*x) for x in np.c_[.012 + s * (.012 + .030 * v) + (u - .5) * (.022 + .050 * v), -.158 - .016 * np.sin(v * 2.2), 1.318 - .125 * v - .02 * u * s * v]]), 12, 24, SAM, VL['vai'], .004)
    khoi(cau([0, 0, 0], [.022, .016, .018], SAM), d.C(.012, -.166, 1.322), .028, .0022, 'vai_min')
    # khăn buộc trán xanh, đuôi khăn bay, hoa tai răng
    y0 = be(0, 1.706)[1]; bang_tran(d, y0 - .008, .150, .112, 1.706, 1.690, .030, SAM, 'vai')
    for j, (e, ph) in enumerate(((A(.26, .16, -.06), 0.), (A(.22, .20, -.13), 1.6))):
        o = d.D(.075, .125, 1.690); tam(lambda u, v, e=e, ph=ph: o + np.outer(v, e) + np.outer(np.sin(v * 8 + ph) * .018 * v, [0, .4, 1]) + np.outer((u - .5) * .030 * (1 + .3 * v), [.1, .1, 1]), 7, 40, SAM, VL['vai'], .003)
    k = lambda x: np.array(m.p[x].matrix.translation); tay_ = lambda t: m.tam[t]
    # lao: cán gỗ dài, mũi xương nhiều ngạnh, dây buộc
    c = tay_('R'); ax = LAO; a = c - ax * (c[2] / ax[2]); b = c + ax * .42; t = np.linspace(0, 1, 60)[:, None]; td.ong_cong(a + (b - a) * t, .0135 - .0015 * t[:, 0] + .0006 * np.sin(t[:, 0] * 60), '#8a6238', 'go')
    def mui(P):
        x, y, z = P.T; w = np.interp(z, [-.05, 0, .10, .24, .31], [.010, .015, .014, .010, .0]); e = np.maximum(np.abs(x) * .9 + np.abs(y) * .9 - w, np.maximum(z - .31, -.05 - z)); C_ = np.broadcast_to(hx('#efe3c6'), P.shape) * (1 - .18 * np.clip(nhieu(P, .02, 4), 0, 1))[:, None]
        for s, z0 in ((1, .05), (-1, .10), (1, .15), (-1, .20)): h = np.clip((z0 + .015 - z) / .05, 0, 1); e = np.minimum(e, np.maximum(np.maximum(np.abs(x * s - (.010 + .024 * h)) - .0075 * (1 - h * .85), np.abs(y) - .006), np.maximum(z - z0 - .015, z0 - .035 - z)) * .7)
        return e * .7, C_
    khoi(mui, b, (.048, .022, .33), .0021, 'xuong', truc(ax, (1, -.2, 0))); X = truc(ax)
    for z0, z1, mau in ((-.09, .09, SAM), (.35, .44, '#cdb98e')): s_ = np.linspace(0, 1, 260); w = s_ * 6.2832 * (z1 - z0) / .0085; td.ong_cong(c + ax * (z0 + (z1 - z0) * s_)[:, None] + (X[:, 0][None] * np.cos(w)[:, None] + X[:, 1][None] * np.sin(w)[:, None]) * .0145, np.full(260, .0042), mau, 'da_tron')
    # neo đá treo bằng thừng ở tay trái: tảng đá khoan lỗ, hai ngạnh gỗ
    c = m.tam['L']; n0 = A(c[0] + .02, c[1] - .02, .40); neo = da_tang(n0, (.088, .060, .118), np.array(Matrix.Rotation(.25, 3, 'Z')), '#7f8a90', 51, False)
    for r_ in (.5, -.9): u_ = A(math.cos(r_), math.sin(r_), 0); td.ong_cong(np.array([n0 + u_ * x + A(0, 0, -.085 + 3.2 * x * x) for x in np.linspace(-.165, .165, 24)]), .0135 * (1 - .55 * np.linspace(-1, 1, 24) ** 4), '#7a5530', 'go')
    for z_ in (-.05, .035): siet(neo, n0, A(0, 0, 1), (z_ - .006, z_ + .006), .0070, ('#cdb98e', '#b89f70'))
    siet(neo, n0, A(1, 0, 0), (-.006, .006), .0070, ('#cdb98e', '#dccba4')); quai(c, TAY_NEO, n0 + A(0, 0, .125))
    return dict(m=m, D=d.D, C=d.C, H=d.H, may_anh={'ca': (V(.0, 0, 1.11), 2.46, 1.33, (.06, -1, .03)), 'mat': (V(.03, -.03, 1.61), .56, 1, (.08, -1, .0))})
def phat_sang(mau, luc=1.6, ten='sang'):
    s = vl._Cay(ten); e = s.nut('Emission', {'Color': vl.rgba(mau), 'Strength': luc}); s.t.links.new(e.outputs[0], next(x for x in s.t.nodes if x.type == 'OUTPUT_MATERIAL').inputs[0]); return s.m
def den_diem(p, mau, luc, r=.04):
    l = bpy.data.lights.new('den', 'POINT'); l.energy = luc; l.color = mau; l.shadow_soft_size = r; o = bpy.data.objects.new('den', l); o.location = Vector(p); bpy.context.scene.collection.objects.link(o)
def thung(Q, r=.0055, n=500, buoc=.03, mau=('#cdb98e', '#b89f70', '#dccba4')):
    """Dây thừng ba tao xoắn theo đường Q."""
    q = td.cong(np.array(Q, float), n); T = np.gradient(q, axis=0); L_ = np.cumsum(np.linalg.norm(T, axis=1)); T = ct.dv(T); u = np.cross(T, A(.31, .52, .79)); u = ct.dv(u); w = np.cross(T, u)
    for k in range(3): f = L_ / buoc * 6.2832 + k * 2.094; td.ong_cong(q + (u * np.cos(f)[:, None] + w * np.sin(f)[:, None]) * r, np.full(n, r * 1.06), mau[k], 'da_tron')
def le_hai_trieu():
    """Chàng trai kéo thuyền: to khoẻ bụng tròn, cười hiền, tóc xanh đen ngang cằm, mũ thuyền úp hai mũi xương, giơ cao đèn vỏ sò."""
    m = nam('#d69c72', ('#1c100a', '#6a4422', '#d0a058'), ('#10131c', '#1c2230', '#0a0c12'), mi=.0040, may_n=1700, may_dai=.012, ma=.34, moi='#c07860', do=.45, vocf=voc_nguoi(1.46, 1.30, (1.24, 1.08), (1.42, 1.72), (1.30, 1.34), 1.22, .012), khuonf=khuon(1.10, 1.10, .0, .002, .012)); g = RS(51); rad = math.radians
    vai_em(m.o('shirt'))
    m.doi((.02, 0, -.024)); m.quay('MSTR-Hips', (0, 1, 0), 3); m.quay('MSTR-Hips', (0, 0, 1), -6)
    for s, t, y, p in ((1, 'L', 24, (.19, .02, .092)), (-1, 'R', -20, (-.16, -.07, .092))): m.chi('FK-Thigh_Parent.' + t, 'FK-Shin.' + t, V(*p), V(.30 * s, -1, 0), 'FK-Foot.' + t); m.dinh('FK-Foot.' + t, Matrix.Rotation(rad(y), 3, 'Z'))
    m.quay('FK-Spine', (1, 0, 0), -4); m.quay('FK-Chest', (0, 1, 0), -5)
    m.chi('FK-Upperarm_Parent.R', 'FK-Forearm.R', V(-.44, -.20, 1.66), V(-1, .3, -.6), 'FK-Hand.R'); m.dinh('FK-Hand.R', he((-1, 0, 0), (0, -1, 0), (-.05, -.30, .95), (.80, -.55, -.10)))
    TAY_DEN = ct.dv(A(.80, -.55, -.10)); nam_can.khep(m, 'R', .0125, TAY_DEN); nam_can.chong_hong(m, 'L', .950, day=.026); m.quay('FK-Head', (0, 1, 0), 5); m.quay('FK-Head', (0, 0, 1), -5); m.quay('FK-Head', (1, 0, 0), -2)
    for k, v in {'JawOpen': .55, 'LipsWide': .35, 'LipsDown': .45, 'Lip_Upper_RollIn': .3, 'Lip_Lower_RollIn': .3, 'EyebrowsDown': 1., 'EyebrowsIn': .5, 'CheekRaise': .60, 'Eyelid_Upper_CloseOpen': .55, 'Eyelid_Lower_CloseOpen': .46}.items(): m.hanh(k, v)
    m.nhin(V(-.10, -6, 1.66)); m.xong(); an(m, 'hair_base', 'pants'); d = Do(m); BIEN, SAM, KEM = '#2b8fb8', '#1c3f5c', '#e6d9bd'
    son(m.o('shirt'), hx('#d9c9a4'), VL['vai']); chan_tay(m, '#5d5648', '#3d2f26', .33, '#54402f'); giau_chan(m); quan_ung(m, (.11, .28), 2.4, '#cdb98e')
    ao_giap(d, SAM, .93, 1.36, .205, .022, .42, (1.19, 1.12, 1.05)); d.that_lung(.935, .070, '#3a2a1e', .016)
    for i, a in enumerate(np.linspace(-np.pi, np.pi, 8)[:-1] + .45): d.ta(a, 1.0, .27, .05, lambda u, v: np.where((np.abs(((v * 4 + .16 * np.sin(u * 12.566)) % 1) - .5) < .10)[:, None], hx(KEM), hx(BIEN)), VL['vai'], .014 + (.005 if i == 6 else .010 * (i % 2)), son_=.004)
    t = np.linspace(-1.5708 + .24, 4.7124 - .24, 90); thung([d.H(d.c[0] + (d.ban(x) + .020) * math.cos(x), d.c[1] + (d.ban(x) + .020) * math.sin(x), d.z + .012) for x in t], .0065, 700, .034); d.khoa(.040)
    # vòng cổ vỏ sò
    Pq = d.nguoc(d.be_mat('GEO-snow-shirt', 'giap'), d.Mc)
    def nguc(x, z): w = Pq[(np.abs(Pq[:, 0] - x) < .02) & (np.abs(Pq[:, 2] - z) < .016)]; return A(x, w[:, 1].min() if len(w) else -.10, z)
    xs = np.linspace(-.135, .135, 9); vc = [nguc(x, 1.335 - .115 * (1 - (x / .16) ** 2)) + A(0, -.010, 0) for x in xs]; td.ong_cong(td.cong(np.array([d.C(*p) for p in vc]), 60), .0035, NAU2, 'da_tron')
    def so_(r, mau):
        def f(P): x, y, z = P.T; a = np.arctan2(x, -(z - r * .8)); q = np.hypot(x, z - r * .8); k = np.abs(np.cos(a * 11)); R_ = r * 1.75 * (1 - .10 * (1 - k)) * np.clip(1.15 - np.abs(a) * .42, .1, 1); e = np.maximum(q - R_, np.abs(y + .25 * r * (1 - (q / (r * 1.75)) ** 2)) - .0035 - .0012 * k) * .6; return e, hx(mau) * (.80 + .25 * k)[:, None] * (1 - .25 * (np.sin(q / r * 14) > .6))[:, None]
        return f
    for i, p in enumerate(vc[1:-1]): r = .017 + .009 * (1 - abs(i - 3) / 3); khoi(so_(r, ('#f3d9c0', '#e8b493', '#f6ead6')[i % 3]), d.C(*(p + A(0, -.007, -r * .9))), (r * 2, r * 1.0, r * 2.1), r / 14, 'xuong', truc(d.C(0, 0, 1) - d.C(0, 0, 0)))
    # tóc đẫm nước vuốt ngược, buộc gáy; râu quai nón cụt; băng trán dây thừng cài nanh cá
    P = d.nguoc(m.luoi(m.o('head'))[0], d.Md); be = vo_dau(P); TOC = ('#0a0d14', '#26313f'); L = []
    for i, a in enumerate(np.linspace(-2.0, 2.0, 23)):
        p = be(a, min(1.728 - .110 * bam(.40, 1.8, abs(a)), 1.728), .001); L.append(lon([d.D(p[0] * .97, p[1] + .006, p[2] - .006), d.D(p[0] * .985, p[1] + .030, p[2] + .018 * (1 - abs(a) / 2.4)), d.D(p[0] * .97, .055, p[2] + .010 - .02 * abs(a)), d.D(p[0] * .88, .130, 1.650 - .02 * abs(a)), d.D(p[0] * .75, .145, 1.53), d.D(p[0] * .80, .125, 1.43 + .03 * g.uniform())], .019, 6, TOC, 500 + i, .6, .5, 40, 18, V(0, .2, 1) if abs(a) < 1 else V(1, 0, .3)))
    for i, x in enumerate(np.linspace(-.094, .094, 11)): L.append(lon([d.D(x * .97, -.112, 1.704 - 2.2 * x * x), d.D(x, -.098, 1.738 - 3 * x * x), d.D(x * 1.02, -.060, 1.786 - 4.2 * x * x), d.D(x, .05, 1.788 - 4.2 * x * x), d.D(x * .9, .118, 1.69), d.D(x * .7, .145, 1.56)], .027, 6, TOC, 530 + i, .35, .4, 40, 18, V(0, .3, 1)))
    go, ng, rr = [], [], []
    for z, A_, dz, r in ((1.575, (-88, 88, 6), .035, .012), (1.548, (-90, 90, 10), .040, .013), (1.520, (-84, 84, 14), .045, .014), (1.498, (-76, 76, 15), .050, .015), (1.478, (-62, 62, 13), .055, .015), (1.462, (-44, 44, 9), .055, .014)):
        for a in np.radians(np.linspace(*A_)):
            if z > 1.505 and abs(a) < (.62 if z < 1.54 else 1.15): continue
            p = be(a, z, -.008); go.append(p); f = abs(a) / 1.5; ng.append(A(p[0] * (.92 - .06 * f), p[1] - .022 + .020 * f, z - dz * g.uniform(.85, 1.15))); rr.append(r)
    L += chum_long(d, go, ng, rr, TOC, so=560)
    for s in (1, -1):
        for i, (dx, dz, r) in enumerate(((.050, -.040, .010), (.040, -.055, .009))): p = be(.12 * s + .09 * s * i, 1.560, .001); L.append(lon([d.D(*p), d.D(p[0] + s * dx * .5, p[1] - .010, p[2] - .008), d.D(p[0] + s * dx, p[1] + .012, p[2] + dz)], r, 5, TOC, 590 + i + s * 3, .6, .5, 32, 14, V(0, 0, 1)))
    dan('toc_rau', L, VL['toc']); ct.soi_lon(DUONG, vl.toc('toc_soi', .24, .05), 13000, .00031)
    bang_tran(d, be(0, 1.712)[1] - .010, .168, .119, 1.712, 1.690, .020, '#1c3f5c')
    for i, a in enumerate(np.linspace(-.62, .62, 7)): p = be(a, 1.712, .016); h = .040 - .010 * abs(i - 3) / 3; td.ong_cong(td.cong(np.array([d.D(p[0], p[1], p[2] - .006), d.D(p[0] * 1.03, p[1] - .010, p[2] + h * .5), d.D(p[0] * 1.02, p[1] - .004, p[2] + h)]), 16), np.linspace(.0062, .0008, 16), '#f0e4c8', 'xuong')
    # đèn vỏ sò
    k = lambda x: np.array(m.p[x].matrix.translation); c = m.tam['R']; o = c + A(-.01, -.03, -.235); td.VL['sang'] = phat_sang('#ffc261', 1.35)
    khoi(cau([0, 0, 0], [.046, .046, .058], '#ffc261'), o, (.05, .05, .062), .003, 'sang'); den_diem(o + A(0, -.09, 0), (1, .66, .28), 3.2)
    for i in range(8): a = i / 8 * 6.2832 + .2; b = np.linspace(-1.35, 1.35, 24); td.ong_cong(o + np.c_[np.cos(b) * .066 * math.cos(a), np.cos(b) * .066 * math.sin(a), np.sin(b) * .082], .0050, '#efe3c6', 'xuong')
    for s in (1, -1): khoi(lambda P, s=s: (lambda q, a: (np.maximum(np.maximum(q - .070 * (1 + .06 * np.cos(a * 12)), np.abs(P[:, 2] - .030 * (1 - (q / .07) ** 2)) - .0045), -.02 - P[:, 2]) * .6, hx('#e9b89a') * (.85 + .22 * np.cos(a * 12))[:, None]))(np.hypot(P[:, 0], P[:, 1]), np.arctan2(P[:, 1], P[:, 0])), o + A(0, 0, .062 * s), (.080, .080, .042), .0026, 'xuong', truc(A(0, 0, s)))
    quai(c, TAY_DEN, o + A(0, 0, .080))
    return dict(m=m, D=d.D, C=d.C, H=d.H, may_anh={'ca': (V(-.03, 0, 1.0), 2.16, 1.33, (-.05, -1, .03)), 'mat': (V(.0, -.03, 1.62), .70, 1, (-.05, -1, .0))})
def tret_bun(mat_, f, mau='#978873'):
    """Trét bùn lên chất liệu da: f(s, x, y, z, nhiễu) -> mặt nạ 0..1; bùn khô nứt, mép ướt sẫm."""
    t = mat_.node_tree
    for b in [q for q in t.nodes if q.type == 'BSDF_PRINCIPLED']:
        s = vl._Cay.__new__(vl._Cay); s.m, s.t, s.b = mat_, t, b; s.nghi = s.tt('nghi', 1); x, y, z = s.nut('SeparateXYZ', [s.nghi]).outputs; n1, n2 = s.noise(34., 4), s.noise(150., 4); k = f(s, x, y, z, s.toan('SUBTRACT', n1, .5)); k = s.toan('MULTIPLY', k, s.doi(n2, .26, .36, .55, 1.)); nut_ = s.nut('TexVoronoi', {'Vector': s.nghi, 'Scale': 60.}).outputs[0]; c = s.nhan(vl.rgba(mau), s.doi(nut_, .25, .75, 1.08, .80)); i = b.inputs['Base Color']; s.noi(s.tron(k, i.links[0].from_socket, c), i); j = b.inputs['Roughness']; ro = j.links[0].from_socket if j.links else j.default_value; s.noi(s.toan('ADD', s.toan('MULTIPLY', ro, s.toan('SUBTRACT', 1., k)), s.toan('MULTIPLY', k, .62)), j)
def ho_ne_sinh():
    """Gã đầm lầy: gầy nhom, gù, ngồi thấp, mặt trét bùn, cười ranh; tóc bện lọn, băng trán tím, áo tơi lá cói, gậy móc xương."""
    m = nam('#b98256', ('#241e06', '#c2b030', '#f0e68a'), ('#1a110b', '#2c1d12', '#100a06'), mi=.0030, may_n=1500, may_dai=.013, gia=.55, ma=.22, moi='#8a5a48', do=.4, vocf=voc_nguoi(.80, .84, (.84, .84), (.80, .86), (.86, .86), .84), khuonf=khuon(.90, 1.26, .007, .010, -.009, .008)); g = RS(71); rad = math.radians
    tret_bun(bpy.data.materials['snow.skin'], lambda s, x, y, z, n: s.toan('MAXIMUM', s.toan('MULTIPLY', s.doi(s.toan('ADD', z, s.toan('MULTIPLY', n, .10)), 1.572, 1.580, 1., 0.), s.doi(z, 1.43, 1.46, 0., 1.)), s.doi(s.toan('ADD', s.toan('ABSOLUTE', x), s.toan('MULTIPLY', n, .16)), .47, .49, 0., 1.)))
    m.doi((0, .05, -.175)); m.quay('MSTR-Hips', (1, 0, 0), 14); m.quay('MSTR-Hips', (0, 0, 1), 10)
    for s, t, y, p in ((1, 'L', 42, (.270, -.13, .092)), (-1, 'R', -40, (-.255, .03, .092))): m.chi('FK-Thigh_Parent.' + t, 'FK-Shin.' + t, V(*p), V(1.5 * s, -1, 0), 'FK-Foot.' + t); m.dinh('FK-Foot.' + t, Matrix.Rotation(rad(y), 3, 'Z'))
    m.quay('FK-Spine', (1, 0, 0), 16); m.quay('FK-RibCage', (1, 0, 0), 16); m.quay('FK-Chest', (1, 0, 0), 10); m.quay('FK-Chest', (0, 0, 1), -10); m.quay('FK-Neck', (1, 0, 0), 4); m.quay('FK-Head', (1, 0, 0), -15); m.quay('FK-Head', (0, 1, 0), -9); m.quay('FK-Head', (0, 0, 1), -4)
    m.chi('FK-Upperarm_Parent.R', 'FK-Forearm.R', V(-.42, -.30, 1.04), V(-1, .5, -.6), 'FK-Hand.R'); m.dinh('FK-Hand.R', he((-1, 0, 0), (0, -1, 0), (-.40, -.90, .10), (-.14, .06, 1)))
    m.chi('FK-Upperarm_Parent.L', 'FK-Forearm.L', V(.36, -.44, .86), V(1, .5, -.5), 'FK-Hand.L'); m.dinh('FK-Hand.L', he((1, 0, 0), (0, 0, -1), (.35, -.90, .20), (-.15, .15, 1)))
    GAY = ct.dv(A(-.12, .05, 1)); nam_can.khep(m, 'R', .0195, GAY); m.nam('L', (34, 30, 34, 40), (0, 12, 18), 6)
    for k, v in {'LipsUp.L': .80, 'LipsWide.L': .55, 'LipsDown.R': .30, 'EyebrowsDown': 1., 'EyebrowsIn': .3, 'CheekRaise.L': .7, 'Eyelid_Upper_CloseOpen': .60, 'Eyelid_Lower_CloseOpen.L': .54, 'Eyelid_Lower_CloseOpen.R': .40}.items(): m.hanh(k, v)
    hd = np.array(m.p['MSTR-Eye.L'].matrix.translation); m.nhin(V(-.10, -6, hd[2] + .02), .075); m.xong(); an(m, 'pants'); o = m.o('hair_base'); b_ = bmesh.new(); b_.from_mesh(o.data); bmesh.ops.delete(b_, geom=[v for v in b_.verts if v.co.z > 1.80 or v.co.y > .16], context='VERTS'); b_.to_mesh(o.data); b_.free(); d = Do(m); TIM, COI = '#6d4fb5', ('#a89458', '#8d7a42', '#c0ab6a', '#75693a', '#7d8246')
    son(m.o('shirt'), hx('#6a5c4c'), VL['vai']); chan_tay(m, '#574b3e', '#463a30', .30, None, .003); giau_chan(m); quan_ung(m, (.11, .27), 3.5, '#a89458'); ao_giap(d, '#7a6848', .95, 1.25, .165, .010, .30, ()); d.that_lung(.945, .060, '#3a2c20', .012, ('GEO-snow-shirt', 'giap', 'quan'))
    for s in (1, -1):
        for i, x in enumerate(np.linspace(.42, .56, 7)): q = m.vo('bang_tay', lambda c: .38 < c.x * s < .62, [(V((x - .013) * s, 0, 0), V(-s, 0, .3)), (V((x + .013) * s, 0, 0), V(s, 0, -.3))], .0035, .005 + .002 * (i % 2), 3); son(q, hx(('#8f8168', '#7d7059')[i % 2]), VL['vai']); q.data.attributes['mep'].data.foreach_set('value', np.zeros(len(q.data.vertices)))
    d.ta(-1.5708, .75, .36, .05, TIM, VL['vai'], .014, nhon=.1, rach=.25, son_=.010); d.ta(1.5708, 1.3, .30, .05, '#4d3b7e', VL['vai'], .014, rach=.25, son_=.010); d.khoa(.030)
    # áo tơi lá cói ba tầng, hở trước ngực
    L = []; xu = ct.dv(d.C(0, 0, 1) - d.C(0, 0, 0))
    for j, (z, R1, R2, n, dai, mo_) in enumerate(((1.20, .205, .150, 84, .46, 1.05), (1.29, .200, .140, 80, .36, .80), (1.365, .150, .110, 66, .27, .60), (1.405, .105, .085, 48, .17, .0))):
        for i in range(n):
            a = -1.5708 + mo_ + (i + g.uniform(0, 1)) / n * (6.2832 - 2 * mo_); o = A(math.cos(a), math.sin(a), 0); p = d.C(o[0] * R1, .012 + o[1] * R2, z + g.uniform(-.008, .008)); h = d.C(*o) - d.C(0, 0, 0); hu = ct.dv(h * (.75 if j == 3 else .52) + A(0, 0, -1) + g.normal(size=3) * .07); la(L, p, hu, h * .9 - hu * .1 + xu * .25, dai * g.uniform(.8, 1.12), g.uniform(.0075, .0125), COI[g.randint(0, 5)], g, -.10 if j < 3 else .10, .008)
    q = dan('ao_toi', L, th.VL['la']); e = q.modifiers.new('d', 'SOLIDIFY'); e.thickness = .0012
    w = np.linspace(-1.25, 4.39, 90); thung([d.C(math.cos(x) * .112, .012 + math.sin(x) * .092, 1.418) for x in w], .0065, 600, .032)
    # tóc bện lọn bết bùn, vòng xương
    P = d.nguoc(m.luoi(m.o('head'))[0], d.Md); be = vo_dau(P); xuong_ = A(0, 0, -1)
    for lop, (n, z0, them, l0) in enumerate(((24, 1.690, .012, .24), (22, 1.722, .024, .22), (15, 1.748, .034, .19))):
        for i in range(n):
            a = (1.16 - .08 * lop) + (i + .5 * (lop % 2)) / n * (6.2832 - 2 * (1.16 - .08 * lop)); aa = (a + np.pi) % (2 * np.pi) - np.pi; p = be(aa, z0, them); q0 = d.D(p[0] * .25, .01 + (p[1] - .01) * .25, 1.790 + .010 * lop); q1 = d.D(p[0] * .72, .01 + (p[1] - .01) * .72, 1.778 + .010 * lop); q2 = d.D(*p); ra = ct.dv(d.D(p[0], p[1] + .03, 0) - d.D(0, 0, 0)); l_ = l0 * g.uniform(.75, 1.15); q3 = q2 + ra * .030 + A(0, 0, -l_ * .4); q4 = q2 + ra * (.030 + .02 * g.uniform()) + A(.012 * g.normal(), .012 * g.normal(), -l_ * .75); q5 = q2 + ra * (.020 + .03 * g.uniform()) + A(.02 * g.normal(), .02 * g.normal(), -l_)
            Q = td.cong(np.array([q0, q1, q2, q3, q4, q5]), 90); t = np.linspace(0, 1, 90); r = .0125 * g.uniform(.8, 1.15) * (1 + .13 * np.sin(t * 55 + i) + .10 * np.sin(t * 23 + i * 2)) * (1 - .35 * t); r[-3:] *= [.8, .5, .15]; c = hx('#2a1c14') * (1 - t[:, None]) + hx(('#5c4634', '#857a6e', '#4a3728')[i % 3]) * t[:, None] ** 2; c = c * (.85 + .35 * np.sin(t * 160 + i))[:, None]; td.ong_cong(Q, r, c, 'da_thu', 10); td.long(Q[g.randint(5, 88, 90)], g.normal(size=(90, 3)), .012, .00035, ['#3a281c', '#6a5442'], i, .2, 0, .4)
            if g.uniform() < .30: j = 66 + g.randint(0, 12); td.ong_cong(Q[j - 3:j + 3], .0150, ('#efe3c6', TIM)[g.randint(0, 2)], 'xuong', 14)
    for k_ in (0, 1): d.day_deo([((-1) ** k_ * .13, -.03, 1.27), (0, -.10, 1.12), ((-1) ** k_ * -.13, -.02, .98), ((-1) ** k_ * -.05, .09, 1.05), ((-1) ** k_ * .08, .08, 1.24)], .022, '#4d3b7e', VL['da'], 'GEO-snow-shirt', 'giap', kin=True)
    y0 = be(0, 1.700)[1]; bang_tran(d, y0 - .009, .160, .121, 1.700, 1.690, .034, TIM, 'vai'); p = be(0, 1.700, .020); d.dia(d.D(*p), d.D(0, -1, .1) - d.D(0, 0, 0), .022)
    # gậy móc xương
    c, ax = m.tam['R'], GAY; a = c - ax * (c[2] / ax[2] - .01); b = c + ax * .50; t = np.linspace(0, 1, 90)[:, None]; td.ong_cong(a + (b - a) * t + np.c_[.012 * np.sin(t * 9), .008 * np.cos(t * 7), 0 * t] * np.clip(np.abs(t * np.linalg.norm(b - a) - np.linalg.norm(c - a)) / .12, 0, 1) ** 2, .0165 + .0022 * np.sin(t[:, 0] * 37) + .0012 * np.sin(t[:, 0] * 90), '#5e4630', 'go'); X = truc(ax); ph = A(1, -.10, 0)
    Q = td.cong(np.array([b - ax * .10, b + ax * .02, b + ax * .16 + ph * .03, b + ax * .235 + ph * .13, b + ax * .18 + ph * .235, b + ax * .07 + ph * .255, b + ax * .015 + ph * .205]), 90); td.ong_cong(Q, np.interp(np.linspace(0, 1, 90), [0, .1, .4, .8, 1], [.016, .021, .024, .015, .001]), '#e9dcbc', 'xuong', 18)
    for z0, z1, mau in ((-.08, .08, '#3a2c20'), (.40, .53, '#8d7a42')): s_ = np.linspace(0, 1, 300); w = s_ * 6.2832 * (z1 - z0) / .0088; td.ong_cong(c + ax * (z0 + (z1 - z0) * s_)[:, None] + (X[:, 0][None] * np.cos(w)[:, None] + X[:, 1][None] * np.sin(w)[:, None]) * .0205, np.full(300, .0046), mau, 'da_tron')
    for i in range(3): p = b - ax * .03 + A(.020 - .02 * i, -.02, 0); td.ong_cong(np.array([p, p + A(.01, -.005, -.07), p + A(.004 + .01 * i, -.004, -.12 - .02 * i)]), .0026, NAU2, 'da_tron'); khoi(gop(.004, ong([0, 0, 0], [0, 0, -.035], .008, .003, '#efe3c6'), cau([0, 0, 0], .010, '#efe3c6')), p + A(.004 + .01 * i, -.004, -.125 - .02 * i), (.014, .014, .042), .0016, 'xuong')
    ye = hd[2]; return dict(m=m, D=d.D, C=d.C, H=d.H, may_anh={'ca': (V(-.01, -.05, .89), 2.08, 1.33, (-.06, -1, .03)), 'than': (V(0, -.1, 1.1), 1.05, 1, (-.06, -1, .03)), 'mat': (V(hd[0] - .03, -.1, ye - .01), .60, 1, (-.06, -1, .0))})
def chup_dau(d, be, chan_toc, dinh_, mau, them=.006, c=(0, -.02)):
    """Lớp tóc sát da đầu: chan_toc(góc) là độ cao chân tóc, dinh_ là đỉnh đầu."""
    def f(u, v): a = u * 6.2832 - np.pi; z0 = np.array([chan_toc(x) for x in a]); z = z0 + (dinh_ - z0) * np.sin(v * np.pi / 2); Q = np.array([be(x, y, them) for x, y in zip(a, z)]); k = np.clip((1 - v) / .25, 0, 1) ** .5; Q[:, 0] *= k; Q[:, 1] = c[1] + (Q[:, 1] - c[1]) * k; Q[:, 2] = z + .006 * (1 - k); return np.array([d.D(*q) for q in Q])
    return tam(f, 70, 24, mau, VL['toc_nen'] if 'toc_nen' in VL else VL['da'], .004, False)
def bui_cu_moc():
    """Người khổng lồ thả bè: đầu trọc, râu rậm nâu rêu tết hai chùm, mắt hiền, áo giáp vỏ cây, một tay ôm khúc gỗ vác vai, tay kia chống móc bè."""
    m = nam('#c58a62', ('#22200c', '#6f7a2c', '#c8cf7a'), ('#1e130b', '#33210f', '#140c07'), mi=.0028, may_n=2600, may_dai=.019, gia=.22, ma=.34, moi='#8e5140', do=.4, cam_=-.7, troc=True, vach=[((.052, 1.588), .034, .0060, -.25, '#26341c'), ((.056, 1.572), .028, .0050, -.25, '#26341c')], da_=dict(seo=[(-.046, 1.655, .060, 1.15)]), vocf=voc_nguoi(1.78, 1.58, (1.62, 1.42), (1.66, 1.70), (1.50, 1.42), 1.62, .010), khuonf=khuon(1.20, 1.30, .010, .006, .010)); g = RS(111); rad = math.radians; VL['toc_nen'] = VL['da']
    m.doi((.0, 0, -.045)); m.quay('MSTR-Hips', (0, 1, 0), -3)
    for s, t, y, p in ((1, 'L', 26, (.225, -.05, .092)), (-1, 'R', -28, (-.235, .02, .092))): m.chi('FK-Thigh_Parent.' + t, 'FK-Shin.' + t, V(*p), V(.42 * s, -1, 0), 'FK-Foot.' + t); m.dinh('FK-Foot.' + t, Matrix.Rotation(rad(y), 3, 'Z'))
    m.quay('FK-RibCage', (0, 1, 0), -4); m.quay('FK-Chest', (0, 1, 0), -4); m.quay('FK-Chest', (0, 0, 1), 5)
    GO, TGO = d_c(m, .255, .035, 1.385) + A(.045, 0, .157), ct.dv(A(.20, .955, .13)); nam_can.cam(m, 'L', .132, GO - TGO * .26, TGO, (-.78, 0, -.62), (1, -.35, -.75), thu=True)
    SAO, TSAO = A(-.485, -.276, 1.12), ct.dv(A(-.04, .04, 1)); nam_can.cam(m, 'R', .0262, SAO, TSAO, (.92, -.40, 0), (-1, .4, -.6), thu=True)
    m.quay('FK-Head', (0, 1, 0), -2); m.quay('FK-Head', (0, 0, 1), -8); m.quay('FK-Head', (1, 0, 0), 7)
    for k, v in {'JawOpen': .20, 'LipsWide': .75, 'Lip_Upper_RollIn': .5, 'Lip_Lower_RollIn': .4, 'EyebrowsDown': 1., 'EyebrowsIn': .45, 'CheekRaise': .45, 'Eyelid_Upper_CloseOpen': .58, 'Eyelid_Lower_CloseOpen': .46}.items(): m.hanh(k, v)
    m.nhin(V(-.10, -6, 1.62)); m.xong(); an(m, 'pants', 'hair_base'); d = Do(m); REU, VO = '#4f7a3a', '#6e4e34'
    son(m.o('shirt'), hx('#5d6f3e'), VL['vai']); chan_tay(m, '#5e4a34', '#46331f', .32, '#4a3422', .004); giau_chan(m); quan_ung(m, (.11, .28), 2.5, '#9cae5a'); ao_giap(d, '#57402b', .93, 1.30, .235, .014, .25, ()); d.that_lung(.945, .095, '#3a2818', .040, ('GEO-snow-shirt', 'giap', 'quan'))
    # giáp mảnh vỏ cây xếp vảy quanh ngực và váy
    def vo_cay(P0, h, xoay, so):
        f0 = hop([0, 0, 0], [h[0], h[1], h[2]], VO, .008) if False else None
        def f(P): x, y, z = P.T; n1, n2 = nhieu(P * A(1, 1, .35), .016, so), nhieu(P, .05, so + 5); r_ = np.abs(np.sin(x * 190 + n2 * 4)); w = h[0] * (1 - .22 * np.clip(-z / h[2], 0, 1) + .06 * np.sin(z * 60 + so)); cong_ = z * 0 - .9 * x ** 2 / max(h[0], .01); e = np.maximum(np.maximum(np.abs(x) - w, np.abs(z + .010 * np.sin(x * 70 + so)) - h[2]), np.abs(y - cong_ * -1) - h[1] - .0045 * r_ - .003 * n1); k = np.clip(n2 * 2.2 + z / h[2] * .5 - .1, 0, 1)[:, None]; return e * .55, (hx(VO) * (.62 + .55 * r_)[:, None] * (1 - k * .75) + hx(REU) * k * .75 * (.8 + .3 * n1)[:, None]).clip(0, 1)
        khoi(f, P0, (h[0] * 1.25, h[1] + .035 + h[0] * .35, h[2] * 1.2), .0034, 'da_tang', xoay)
    Pg = d.nguoc(d.be_mat('giap', 'GEO-snow-shirt'), d.Mc)
    for j, (z, n_, h) in enumerate(((1.08, 9, (.052, .010, .075)), (1.185, 9, (.052, .010, .075)))):
        for i in range(n_):
            a = -1.5708 + (i - (n_ - 1) / 2 + .5 * (j % 2)) * .42; q = Pg[(np.abs(np.angle(np.exp(1j * (np.arctan2(Pg[:, 1], Pg[:, 0]) - a)))) < .14) & (np.abs(Pg[:, 2] - z) < .03) & (np.abs(Pg[:, 0]) < .27)]
            if not len(q): continue
            R = np.sort(np.hypot(q[:, 0], q[:, 1]))[-6:].mean() + .012 + .006 * j; o = A(math.cos(a), math.sin(a), 0); yy = d.C(*-o) - d.C(0, 0, 0); zz = d.C(0, 0, 1) - d.C(0, 0, 0); zz = ct.dv(zz + (d.C(*o) - d.C(0, 0, 0)) * -.10); xx = np.cross(yy, zz); vo_cay(d.C(o[0] * R, o[1] * R, z), h, np.stack([ct.dv(xx), ct.dv(np.cross(zz, ct.dv(xx))), zz], 1), 20 + i + 12 * j)
    for i, a in enumerate(np.linspace(-np.pi, np.pi, 11)[:-1] + .15): d.ta(a, .78, .27 + .03 * (i % 2), .05, ('#5a7a3c', '#4a6a34')[i % 2], VL['da'], .012 + .017 * (i % 2), day=.007, nhon=.22)
    d.ta(-1.5708, .55, .36, .06, '#8a5a30', VL['da'], .050, nhon=.2); d.khoa(.044)
    # râu rậm tết hai chùm, ria
    P = d.nguoc(m.luoi(m.o('head'))[0], d.Md); be = vo_dau(P); RAU = ('#1c1109', '#5c4224'); L = []; go, ng, rr = [], [], []
    for z, A_, dz, r in ((1.590, (-86, 86, 4), .12, .015), (1.560, (-90, 90, 8), .15, .018), (1.530, (-88, 88, 12), .18, .020), (1.505, (-76, 76, 14), .21, .021), (1.482, (-60, 60, 11), .23, .021), (1.464, (-40, 40, 8), .24, .020)):
        for a in np.radians(np.linspace(*A_)):
            if z > 1.515 and abs(a) < (.60 if z < 1.57 else 1.1): continue
            p = be(a, z, -.012); s = 1 if a > 0 else -1; go.append(p); f = abs(a) / 1.5; ng.append(A(.055 * s + p[0] * .35 * f, p[1] - .055 + .050 * f, z - dz * (1 - .35 * f) * g.uniform(.9, 1.08))); rr.append(r * g.uniform(.85, 1.15))
    L += chum_long(d, go, ng, rr, RAU, so=700)
    for s in (1, -1):
        for i, (dx, dz, r) in enumerate(((.080, -.058, .014), (.066, -.082, .013), (.092, -.036, .011))): p = be(.12 * s + .07 * s * i, 1.561, .003); L.append(lon([d.D(*p), d.D(p[0] + s * dx * .35, p[1] - .024, p[2] - .002), d.D(p[0] + s * dx * .75, p[1] - .012, p[2] + dz * .5), d.D(p[0] + s * dx * 1.05, p[1] + .004, p[2] + dz * 1.1)], r, 6, RAU, 760 + i + s * 5, .6, .5, 36, 16, V(0, 0, 1)))
    for x in (0, .015, -.015, .030, -.030): p = be(x * 9, 1.509, .002); L.append(lon([d.D(*p), d.D(x * 1.1, p[1] - .022, 1.492), d.D(x * 1.2, p[1] - .026, 1.462), d.D(x * 1.1, p[1] - .020, 1.40)], .017, 5, RAU, 780 + int(x * 100), .6, .5, 30, 14, V(0, 1, 0)))
    for i, a in enumerate(np.linspace(-2.0, 2.0, 23)):  # tóc vuốt ngược sát đầu, buộc sau gáy
        p = be(a, min(1.728 - .110 * bam(.40, 1.8, abs(a)), 1.728), .001); L.append(lon([d.D(p[0] * .97, p[1] + .006, p[2] - .006), d.D(p[0] * .985, p[1] + .030, p[2] + .016 * (1 - abs(a) / 2.4)), d.D(p[0] * .96, .055, p[2] + .010 - .02 * abs(a)), d.D(p[0] * .80, .125, 1.665 - .02 * abs(a)), d.D(p[0] * .40, .155, 1.60)], .017, 6, RAU, 800 + i, .5, .5, 40, 18, V(0, .2, 1) if abs(a) < 1 else V(1, 0, .3)))
    for i, x in enumerate(np.linspace(-.094, .094, 11)): L.append(lon([d.D(x * .97, -.112, 1.704 - 2.2 * x * x), d.D(x, -.098, 1.738 - 3 * x * x), d.D(x * 1.02, -.060, 1.786 - 4.2 * x * x), d.D(x, .05, 1.788 - 4.2 * x * x), d.D(x * .85, .118, 1.69), d.D(x * .4, .150, 1.60)], .027, 6, RAU, 830 + i, .35, .4, 40, 18, V(0, .3, 1)))
    dan('toc_rau', L, VL['toc']); ct.soi_lon(DUONG, vl.toc('toc_soi', .36, .03), 16000, .00033)
    for s in (1, -1): q = d.D(.060 * s, -.175, 1.325); w = np.linspace(0, 6.2832 * 4, 120); td.ong_cong(q + np.c_[.030 * np.cos(w), .026 * np.sin(w), np.linspace(-.012, .012, 120)], .0050, '#9cae5a', 'da_tron')
    L = []
    for i in range(70): a = g.uniform(0, 6.2832); q = g.uniform(0, 1) ** .6; o = A(math.cos(a), math.sin(a), 0); la(L, d.C(-.275 + o[0] * .085 * q, .0 + o[1] * .10 * q, 1.445 - .030 * q ** 2), o + A(-.35, 0, -.35), A(-.1, 0, 1) + o * .4, g.uniform(.075, .11), g.uniform(.022, .030), ('#3c5426', '#4d6430', '#2f4220', '#6a5a2c')[i % 4], g, .25)
    o = dan('la_rau', L, th.VL['la']); e = o.modifiers.new('d', 'SOLIDIFY'); e.thickness = .0013
    for s in (1, -1): p = be(1.52 * s, 1.560, .012); td.ong_cong(np.array([d.D(p[0] + .013 * math.cos(w) * 0 , p[1] + .017 * math.cos(w), p[2] - .030 + .017 * math.sin(w)) for w in np.linspace(0, 6.2832, 40)]), .0042, '#efe3c6', 'xuong')
    # khúc gỗ vác vai: vỏ sần, vân vòng hai đầu
    k = lambda x: np.array(m.p[x].matrix.translation); tl = k('FK-Hand.L') * .4 + k('FK-Middle1.L') * .6; ax = ct.dv(A(.20, .955, .13)); gx = truc(ax); c = A(tl[0] - .018, 0, 0); vai_ = d.C(.255, .035, 1.385); Rg = .122; c = GO
    def go_(P): x, y, z = P.T; a = np.arctan2(y, x); q = np.hypot(x, y); n1 = nhieu(P * A(1, 1, .22), .024, 6); n2 = nhieu(P, .09, 9); r_ = np.abs(np.sin(a * 13 + n2 * 2.5)); R = Rg * (1 + .05 * n2) + .007 * r_ + .004 * n1; e = np.maximum(q - R, np.abs(z) - .52); dau = np.abs(z) > .5165; k = np.clip(n2 * 2 + np.sin(a) * .7 - .1, 0, 1)[:, None]; v_ = hx(VO) * (.55 + .60 * r_)[:, None] * (1 - k * .7) + hx(REU) * k * .7; t = (.80 + .20 * np.sin(q * 330 + n1 * 1.2))[:, None] * hx('#d8ac70'); return e * .6, np.where((dau & (q < R - .012))[:, None], t, v_).clip(0, 1)
    khoi(go_, c, (.150, .150, .54), .0046, 'da_tang', gx)
    # mặt cưa hai đầu: lưới tròn mịn, vân năm lệch tâm và vài vết nứt
    q_, a_ = np.meshgrid(np.linspace(0, 1, 90), np.linspace(0, 6.2832, 160, endpoint=False), indexing='ij'); q_, a_ = q_.ravel(), a_.ravel(); R_ = Rg * (.925 + .018 * np.sin(a_ * 13) + .012 * np.sin(a_ * 5 + 1)); x_, y_ = q_ * R_ * np.cos(a_), q_ * R_ * np.sin(a_); n_ = nhieu(np.c_[x_, y_, 0 * x_], .045, 12); vong = .5 + .5 * np.sin(q_ * 62 + n_ * 3.2); nut = np.max([np.exp(-(np.angle(np.exp(1j * (a_ - p - n_ * .10))) * q_ / .012) ** 2) * bam(.10, .35, q_) * bam(l, l - .2, q_) for p, l in ((.7, .9), (2.6, .7), (4.4, 1.1))], 0); mau_ = (hx('#d9ae74') * (.66 + .34 * vong ** .7)[:, None] * (1 - .25 * bam(.86, 1, q_))[:, None] * (1 - .6 * nut)[:, None]).clip(0, 1); i_ = np.arange(89 * 160).reshape(89, 160); j_ = np.roll(i_, -1, 1); mat_t = np.r_[np.c_[i_.ravel(), (i_ + 160).ravel(), (j_ + 160).ravel()], np.c_[i_.ravel(), (j_ + 160).ravel(), j_.ravel()]]
    for s in (-1, 1): td.luoi(c + gx[:, 0] * x_[:, None] + gx[:, 1] * y_[:, None] + ax * (s * (.5235 + .0012 * vong - .002 * nut))[:, None], mat_t if s > 0 else mat_t[:, ::-1], mau_, 'da_tron')
    for z_ in (-.20, .24):
        for j in range(3): w = np.linspace(0, 6.2832, 80); td.ong_cong(c + ax * (z_ + .015 * j) + (np.outer(np.cos(w), gx[:, 0]) + np.outer(np.sin(w), gx[:, 1])) * (Rg + .012), .0075, ('#cdb98e', '#b89f70', '#dccba4')[j], 'da_tron')
    L = []
    for i in range(14): w = g.uniform(.3, 2.8); z_ = g.uniform(-.5, .1); la(L, c + ax * z_ + (gx[:, 0] * math.cos(w) + gx[:, 1] * math.sin(w)) * (Rg + .004), g.normal(size=3) * .4 + A(0, -.2, .5), A(-.2, -.8, .5), .060, .016, ('#6fae48', '#8fc45a')[i % 2], g, .15)
    o = dan('la_go', L, th.VL['la']); e = o.modifiers.new('d', 'SOLIDIFY'); e.thickness = .0013
    # sào móc bè
    c, ax = SAO, TSAO; a = c - ax * (c[2] / ax[2] - .01); b = c + ax * .62; t = np.linspace(0, 1, 90)[:, None]; td.ong_cong(a + (b - a) * t, (.0185 + .0008 * np.sin(t[:, 0] * 37)) * np.interp(t[:, 0], [0, .93, 1], [1, 1, .55]), '#6b4a2c', 'go'); ph = A(-1, -.15, 0); td.ong_cong(td.cong(np.array([b - ax * .10, b + ax * .06, b + ax * .17]), 40), np.linspace(.020, .002, 40), '#e9dcbc', 'xuong', 16); td.ong_cong(td.cong(np.array([b - ax * .06, b + ax * .01 + ph * .045, b - ax * .01 + ph * .10, b - ax * .085 + ph * .125]), 50), np.linspace(.018, .002, 50), '#e9dcbc', 'xuong', 16); X = truc(ax)
    for z0, z1, mau in ((-.09, .09, '#3a2818'), (.50, .60, '#9cae5a')): s_ = np.linspace(0, 1, 300); w = s_ * 6.2832 * (z1 - z0) / .0092; td.ong_cong(c + ax * (z0 + (z1 - z0) * s_)[:, None] + (X[:, 0][None] * np.cos(w)[:, None] + X[:, 1][None] * np.sin(w)[:, None]) * .0215, .0046, mau, 'da_tron')
    return dict(m=m, D=d.D, C=d.C, H=d.H, may_anh={'ca': (V(-.02, 0, .98), 2.12, 1.33, (-.05, -1, .03)), 'mat': (V(.02, -.03, 1.58), .66, 1, (-.05, -1, .0))})
def long_vu(L, p, h, n, dai, rong, mau, mau2, g, cong_=.12):
    """Một chiếc lông vũ to: phiến lông có thớ xiên, mép hơi rách, chóp đổi màu, sống lông nổi."""
    h = ct.dv(np.array(h, float)); n = np.array(n, float); n = ct.dv(n - h * (n @ h)); b = np.cross(h, n); nu, nv = 11, 30; u, v = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); w = rong * np.sin(np.pi * np.clip(v * .93 + .07, 0, 1) ** .8) ** .55 * (1 - .13 * np.clip(np.sin(v * 31 + np.sign(u) * 2 + g.uniform(0, 6)) - .72, 0, 1) * 3 * (np.abs(u) > .5)); P = p + h * (dai * (v - .06 * np.abs(u)))[..., None] + b * (u * w)[..., None] + n * (-np.abs(u) * w * .22 - cong_ * dai * v ** 2 + .004 * np.exp(-(u / .16) ** 2))[..., None]; i = np.arange(nu * nv).reshape(nv, nu); F = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    c = hx(mau) * g.uniform(.82, 1.18); C = np.where((v > .72)[..., None], hx(mau2), c) * (1 - .22 * (np.sin(v * 120 - np.abs(u) * 14) > .2))[..., None]; C = np.where((np.abs(u) < .12)[..., None], hx('#e9d9b8') * .8, C); L.append((P.reshape(-1, 3), F, C.reshape(-1, 3), np.c_[u.ravel(), v.ravel(), 0 * v.ravel()]))
def mac_ung_phong():
    """Người cưỡi én: ba mươi, dáng thẳng như lao, mũi khoằm, mắt sắc; tóc đen vuốt ngược một vệt bạc, choàng lông chim xoè như hai cánh, tay giơ ba mũi lao ngắn."""
    DO, DEN = '#c23a4e', '#1d1a22'; m = nam('#c48f68', ('#2a1406', '#c07818', '#ffd070'), ('#120d0c', '#201715', '#0a0706'), mi=.0034, may_n=1700, may_dai=.012, gia=.12, ma=.14, moi='#a8685a', do=.4, vocf=voc_nguoi(1.02, .98, (1.10, 1.02), (.92, .90), (.94, .92), .94, .004), khuonf=khuon(.87, 1.18, .006, .007, -.010, .008)); g = RS(131); rad = math.radians
    m.doi((-.01, 0, -.02)); m.quay('MSTR-Hips', (0, 0, 1), -16)
    m.chi('FK-Thigh_Parent.L', 'FK-Shin.L', V(.150, -.200, .092), V(.2, -1, 0), 'FK-Foot.L'); m.dinh('FK-Foot.L', Matrix.Rotation(rad(12), 3, 'Z')); m.chi('FK-Thigh_Parent.R', 'FK-Shin.R', V(-.165, .110, .092), V(-.5, -1, 0), 'FK-Foot.R'); m.dinh('FK-Foot.R', Matrix.Rotation(rad(-42), 3, 'Z'))
    m.quay('FK-RibCage', (1, 0, 0), -4); m.quay('FK-Chest', (0, 0, 1), -8); m.quay('FK-Chest', (1, 0, 0), -3)
    m.chi('FK-Upperarm_Parent.R', 'FK-Forearm.R', V(-.480, -.130, 1.480), V(-1, .2, -.9), 'FK-Hand.R'); m.dinh('FK-Hand.R', he((-1, 0, 0), (0, -1, 0), (-.25, -.90, .20), (-.42, .10, .88)))
    m.chi('FK-Upperarm_Parent.L', 'FK-Forearm.L', V(.455, -.140, 1.120), V(.8, .6, -.6), 'FK-Hand.L'); m.dinh('FK-Hand.L', he((1, 0, 0), (0, 0, -1), (.80, -.42, -.35), (.30, -.10, .95)))
    nam_can.khep(m, 'R', .0215, A(-.40, .06, .95)); m.nam('L', (6, 12, 18, 24), (0, 5, 8), 7); m.quay('FK-Neck', (0, 0, 1), 8); m.quay('FK-Head', (0, 0, 1), 14); m.quay('FK-Head', (1, 0, 0), -4); m.quay('FK-Head', (0, 1, 0), 3)
    for k, v in {'LipsNarrow': .20, 'LipsDown': .30, 'EyebrowsDown': 1., 'EyebrowsIn': .2, 'Eyelid_Upper_CloseOpen': .54, 'Eyelid_Lower_CloseOpen': .52, 'CheekRaise': .25}.items(): m.hanh(k, v)
    m.nhin(V(-.20, -6, 1.68)); m.xong(); an(m, 'pants', 'hair_base'); d = Do(m)
    son(m.o('shirt'), hx('#3a2a30'), VL['vai']); chan_tay(m, '#4a3a3a', '#2f2420', .40, '#5a2b2c'); giau_chan(m); quan_ung(m, (.11, .35), 3.5, DO); ao_giap(d, '#7a2434', .94, 1.33, .175, .010, .38, (1.20, 1.14, 1.08, 1.02)); d.that_lung(.955, .060, '#2f201a', .018)
    LG = []; hg = lambda a, b=0.: d.H(math.cos(a), math.sin(a), b) - d.H(0, 0, 0)
    for j, (n, dai, le, mau) in enumerate(((17, .30, .020, '#5a3a30'), (16, .20, .034, DO))):
        for i in range(n): a = (i + .5 * j) / n * 6.2832; R = d.ban(a) + le; long_vu(LG, d.H(d.c[0] + R * math.cos(a), d.c[1] + R * math.sin(a), .945), hg(a) * .20 + A(0, 0, -1), hg(a), dai * g.uniform(.92, 1.06), .034, mau, DEN if j == 0 else '#f1e7d3', g, -.04)
    # choàng lông xoè như cánh sau lưng, cổ lông
    sau = d.C(0, 1, 0) - d.C(0, 0, 0); ng_ = d.C(1, 0, 0) - d.C(0, 0, 0)
    for lop, (n, dai, rong, mau, mau2, y, z0) in enumerate(((13, .66, .050, '#2b2530', '#0f0d13', .150, 1.30), (12, .46, .046, '#6a2a34', '#1d1a22', .135, 1.33), (11, .28, .040, DO, '#f1e7d3', .120, 1.36))):
        for s in (1, -1):
            for i in range(n): k = i / (n - 1); go_ = d.C(s * (.03 + .175 * k), y - .05 * k, z0 + .02 * k - .015 * k ** 2); gc = rad(8 + 74 * k ** 1.1 - 8 * lop); h = ng_ * s * math.sin(gc) + A(0, 0, -1) * math.cos(gc) + sau * (.22 + .10 * k); long_vu(LG, go_, h, -sau + ng_ * s * .1, dai * (1 - .22 * abs(k - .45)) * g.uniform(.95, 1.05), rong, mau, mau2, g, -.05)
    for i in range(44): a = 1.5708 + (i - 21.5) / 21.5 * 2.45; o = A(math.cos(a), math.sin(a), 0); long_vu(LG, d.C(o[0] * .140, .000 + o[1] * .135, 1.405 - .045 * max(0, -o[1])), (d.C(*o) - d.C(0, 0, 0)) * .85 + A(0, 0, .35 - .5 * (i % 2)), A(0, 0, 1) + o * .2, .105 * g.uniform(.85, 1.15), .021, ('#2b2530', '#6a2a34')[i % 2], '#f1e7d3' if i % 2 else DEN, g, .25)
    dan('long_vu', LG, th.VL['la'])
    # tóc vuốt ngược, vệt bạc, ba lông cài
    P = d.nguoc(m.luoi(m.o('head'))[0], d.Md); be = vo_dau(P); L = []; TOC = ('#0d0a0c', '#2a2228'); BAC = ('#b8b4b0', '#f2efe8')
    for i, a in enumerate(np.linspace(-1.95, 1.95, 25)):
        z0 = 1.738 - .125 * bam(.35, 1.8, abs(a)); p = be(a, z0, .001 - .018 * bam(1.0, 1.5, abs(a))); b_ = 5 <= i <= 7; L.append(lon([d.D(*p), d.D(p[0] * 1.02, p[1] + .030, z0 + .040 * (1 - abs(a) / 2.6)), d.D(p[0] * 1.03, .050, z0 + .034 - .014 * abs(a)), d.D(p[0] * .95, .135, 1.672 - .02 * abs(a)), d.D(p[0] * .80, .185, 1.580 + .01 * math.sin(i * 2)), d.D(p[0] * .95, .235 + .02 * math.sin(i * 1.7), 1.500 + .02 * math.sin(i))], .0200, 6, BAC if b_ else TOC, 1200 + i, .6, .5, 46, 18, V(0, .2, 1) if abs(a) < 1 else V(1, 0, .3)))
    for i, x in enumerate(np.linspace(-.096, .096, 9)): L.append(lon([d.D(x, -.090, 1.732 - 2.6 * x * x), d.D(x * 1.02, -.040, 1.788 - 4.2 * x * x), d.D(x, .05, 1.786 - 4.2 * x * x), d.D(x * .9, .130, 1.700), d.D(x * .8, .190, 1.600)], .023, 6, BAC if i == 2 else TOC, 1230 + i, .6, .4, 40, 18, V(0, .3, 1)))
    dan('toc', L, VL['toc']); ct.soi_lon(DUONG, vl.toc('toc_soi', .22, .10), 11000, .00030)
    for s in (1, -1):  # chòm râu quai mảnh
        pass
    L = []
    for i, x in enumerate((-.014, 0, .014)): p = be(x * 9, 1.480, -.003); L.append(lon([d.D(*p), d.D(x * .7, p[1] - .010, 1.462), d.D(x * .3, p[1] - .012, 1.435 - .010 * (i == 1))], .0095, 5, TOC, 1260 + i, .6, .5, 26, 12, V(0, 1, 0)))
    dan('rau', L, VL['toc']); LG = []; g0 = d.D(.118, .060, 1.660)
    for i, (dx, dy, dz, l_) in enumerate(((.25, .55, .85, .19), (.45, .75, .60, .21), (.55, .90, .25, .17))): long_vu(LG, g0, d.D(dx, dy, dz) - d.D(0, 0, 0), A(.8, -.6, .1), l_, .024, (DO, '#f1e7d3', '#2b2530')[i], DEN if i < 2 else DO, g, .10)
    dan('long_toc', LG, th.VL['la']); d.dia(d.D(.126, .045, 1.655), d.D(1, -.2, .1) - d.D(0, 0, 0), .020)
    # ba lao ngắn trong tay phải, ống lao bên hông
    k = lambda x: np.array(m.p[x].matrix.translation); c = m.tam['R']
    def lao(c, ax, a, b, mau):
        ax = ct.dv(ax); td.ong_cong(np.array([c - ax * a, c, c + ax * b]), .0080, '#8a5a34', 'go'); e = c + ax * b; khoi(lambda P: ((np.maximum(np.abs(P[:, 0]) * .8 + np.abs(P[:, 1]) * 1.5 - np.interp(P[:, 2], [-.02, 0, .03, .11], [.007, .011, .024, 0]), -.02 - P[:, 2]) + .0012 * nhieu(P, .012, 3)) * .6, np.broadcast_to(hx('#6f6a72'), P.shape) * (1 + .3 * nhieu(P, .02, 2))[:, None]), e, (.034, .022, .115), .0019, 'da_tang', truc(ax)); L_ = []
        for q in range(3): X = truc(ax); w = q * 2.094; o = X[:, 0] * math.cos(w) + X[:, 1] * math.sin(w); long_vu(L_, c - ax * (a - .13), -ax + o * .12, np.cross(ax, o), .13, .020, mau, '#f1e7d3', g, .0)
        dan('lv', L_, th.VL['la']); X = truc(ax); w = np.linspace(0, 6.2832 * 6, 160); td.ong_cong(e - ax * .055 + ax * np.linspace(0, .045, 160)[:, None] + np.outer(np.cos(w), X[:, 0]) * .0095 + np.outer(np.sin(w), X[:, 1]) * .0095, .0034, DO, 'da_tron')
    for i, (o, dl) in enumerate(((A(.014, 0, 0), A(-.18, .06, 1)), (A(0, -.012, 0), A(-.40, .06, .95)), (A(-.014, .0, 0), A(-.62, .06, .84)))): lao(c + o, dl, .30, .36 - .02 * i, DO)
    return dict(m=m, D=d.D, C=d.C, H=d.H, may_anh={'ca': (V(-.02, 0, .97), 2.20, 1.33, (-.05, -1, .03)), 'mat': (V(.0, -.03, 1.63), .62, 1, (-.05, -1, .0))})
def ta_nhiet_van():
    """Người đọc luồng khí nóng: gầy cao, cháy nắng, năm mươi lăm tuổi, ria xoắn dài, khăn quấn vàng, vòng lông kền kền trắng quanh cổ, quạt lông to và chùm tua thử gió."""
    VANG, CAM = '#e0a01f', '#d8642a'; m = nam('#a96b42', ('#2c1a06', '#9a6a20', '#f0c868'), ('#8b7c6c', '#b0a08c', '#6a5c4e'), mi=.0030, may_n=2000, may_dai=.018, gia=.75, ma=.26, moi='#96583f', do=.4, vocf=voc_nguoi(.84, .84, (.90, .88), (.88, .96), (.90, .92), .82), khuonf=khuon(.94, 1.34, .004, .002, -.002, .006)); g = RS(141); rad = math.radians
    m.doi((.02, 0, -.02)); m.quay('MSTR-Hips', (0, 1, 0), 5); m.quay('MSTR-Hips', (0, 0, 1), 8)
    m.chi('FK-Thigh_Parent.L', 'FK-Shin.L', V(.135, .02, .092), V(.3, -1, 0), 'FK-Foot.L'); m.dinh('FK-Foot.L', Matrix.Rotation(rad(24), 3, 'Z')); m.chi('FK-Thigh_Parent.R', 'FK-Shin.R', V(-.150, -.10, .092), V(-.4, -1, 0), 'FK-Foot.R'); m.dinh('FK-Foot.R', Matrix.Rotation(rad(-20), 3, 'Z'))
    m.quay('FK-Spine', (0, 1, 0), -5); m.quay('FK-Chest', (0, 1, 0), -4); m.quay('FK-Chest', (0, 0, 1), 6)
    m.chi('FK-Upperarm_Parent.L', 'FK-Forearm.L', V(.420, -.220, 1.330), V(.8, .5, -1), 'FK-Hand.L'); m.dinh('FK-Hand.L', he((1, 0, 0), (0, -1, 0), (.40, -.90, .10), (.18, -.05, 1)))
    m.chi('FK-Upperarm_Parent.R', 'FK-Forearm.R', V(-.330, -.230, 1.700), V(-1, .1, -.4), 'FK-Hand.R'); m.dinh('FK-Hand.R', he((-1, 0, 0), (0, -1, 0), (-.05, -.15, 1), (.55, -.80, 0)))
    DUOC = ct.dv(A(.26, -.04, 1)); nam_can.khep(m, 'L', .0145, DUOC); m.nam('R', (4, 58, 66, 70), (10, 30, 34)); m.quay('FK-Head', (0, 0, 1), -8); m.quay('FK-Head', (1, 0, 0), -9); m.quay('FK-Head', (0, 1, 0), -7)
    for k, v in {'LipsDown': .75, 'EyebrowsDown': .85, 'EyebrowsIn': .6, 'CheekRaise': .20, 'Eyelid_Upper_CloseOpen': .62, 'Eyelid_Lower_CloseOpen': .34}.items(): m.hanh(k, v)
    m.nhin(V(-.35, -6, 1.95)); m.xong(); an(m, 'pants', 'hair_base'); d = Do(m); son(m.o('shirt'), hx('#efe2c2'), VL['vai']); chan_tay(m, '#d8b878', '#7a4a28', .26, None, .020); giau_chan(m); quan_ung(m, (.11, .23), 2.5, CAM); d.that_lung(.955, .120, CAM, .014)
    soc = lambda m1, m2, n=9, lo=.5: (lambda u, v: np.where((np.abs(((u * n) % 1) - .5) < lo / 2)[:, None], hx(m2), hx(m1)) * (1 - .12 * v)[:, None])
    for i, (a, r_) in enumerate(((-1.5708 + .95, 1.0), (-1.5708 + 2.0, 1.15), (1.5708, 1.1), (-1.5708 - 2.0, 1.15), (-1.5708 - .95, 1.0))): d.ta(a, r_, .40, .13, soc(VANG, '#f4d780', 5, .30), VL['vai'], .014, son_=.022, gio=(.05, .02, 0))
    d.ta(-1.5708, .45, .42, .08, CAM, VL['vai'], .030, nhon=.15, son_=.008); d.khoa(.032)
    for s in (1, -1):
        for i, x in enumerate(np.linspace(.50, .62, 5)): q = m.vo('bang_tay', lambda c: .44 < c.x * s < .68, [(V((x - .013) * s, 0, 0), V(-s, 0, .3)), (V((x + .013) * s, 0, 0), V(s, 0, -.3))], .0035, .005 + .002 * (i % 2), 3); son(q, hx((VANG, '#f4d780')[i % 2]), VL['vai']); q.data.attributes['mep'].data.foreach_set('value', np.zeros(len(q.data.vertices)))
    d.day_deo([(.12, -.06, 1.34), (.05, -.11, 1.22), (-.05, -.11, 1.09), (-.12, -.02, 1.00), (-.05, .08, 1.06), (.09, .07, 1.28)], .060, CAM, VL['vai'], 'GEO-snow-shirt', kin=True, ho=.006); d.day_deo([(.12, -.06, 1.34), (.05, -.11, 1.22), (-.05, -.11, 1.09), (-.12, -.02, 1.00), (-.05, .08, 1.06), (.09, .07, 1.28)], .016, '#f4d780', VL['vai'], 'GEO-snow-shirt', kin=True, ho=.013)
    # vòng lông kền kền trắng quanh cổ
    w = np.linspace(0, 6.2832, 80); co_ = lambda a, r=0., z=0.: d.C(math.cos(a) * (.128 + r), -.004 + math.sin(a) * (.128 + r), 1.402 + z - .022 * max(0, -math.sin(a))); td.ong_cong(np.array([co_(a) for a in w]), .034, '#efe6d6', 'da_thu', 16); a = g.uniform(0, 6.2832, 26000); b = g.uniform(-.6, 3.7, 26000); o = np.array([co_(x) for x in a]); ra = np.c_[np.cos(a), np.sin(a), 0 * a]; h = ra * np.cos(b)[:, None] + np.outer(np.sin(b), [0, 0, 1]); td.long(o + h * .030, h + g.normal(size=(26000, 3)) * .22, .042, .00050, ['#fffaf0', '#efe3cf', '#d9c8ad'], 7, .55, 700, .6)
    LG = []
    for i in range(26): a = 1.5708 + (i - 12.5) / 12.5 * 2.5; o = A(math.cos(a), math.sin(a), 0); long_vu(LG, co_(a, .015, -.02), (d.C(*o) - d.C(0, 0, 0)) * .75 + A(0, 0, -.7), o + A(0, 0, .4), .17 * g.uniform(.85, 1.1), .026, ('#4a382c', '#6a5038')[i % 2], '#efe3cf', g, .10)
    # ria rủ, râu quai nón, khăn quấn đầu
    P = d.nguoc(m.luoi(m.o('head'))[0], d.Md); be = vo_dau(P); BAC = ('#8a7a68', '#ddd2c0'); L = []
    for s in (1, -1):
        for i, (dx, dz, r) in enumerate(((.052, -.062, .0125), (.066, -.044, .0115), (.040, -.074, .0105))): p = be(.08 * s + .06 * s * i, 1.558, .002); L.append(lon([d.D(*p), d.D(p[0] + s * dx * .5, p[1] - .014, p[2] - .006), d.D(p[0] + s * dx * .9, p[1] + .002, p[2] + dz * .5), d.D(p[0] + s * dx, p[1] + .008, p[2] + dz)], r, 5, BAC, 1300 + i + 5 * s, .6, .5, 40, 16, V(0, 0, 1)))
    go, ng, rr = [], [], []
    for z, A_, dz, r in ((1.565, (-88, 88, 6), .030, .010), (1.535, (-88, 88, 10), .045, .012), (1.508, (-80, 80, 14), .070, .014), (1.485, (-62, 62, 12), .100, .016), (1.466, (-42, 42, 8), .125, .016)):
        for x in np.radians(np.linspace(*A_)):
            if z > 1.500 and abs(x) < (.66 if z < 1.52 else 1.15): continue
            p = be(x, z, -.008); f = abs(x) / 1.5; go.append(p); ng.append(A(p[0] * (.72 - .05 * f), p[1] - .030 + .028 * f, z - dz * (1 - .5 * f) * g.uniform(.88, 1.12))); rr.append(r)
    L += chum_long(d, go, ng, rr, BAC, so=1320)
    dan('ria', L, VL['toc']); ct.soi_lon(DUONG, vl.toc('toc_soi', .34, .03), 9000, .00030)
    for j in range(6):
        gc = (-1) ** j * (.34 - .02 * j); z0 = 1.712 + .021 * j; k_ = 1.0 - .035 * j ** 1.35
        tam(lambda u, v, j=j, gc=gc, z0=z0, k_=k_: (lambda a: np.array([d.D(*q) for q in np.c_[np.sin(a) * (.134 * k_ + .016 * np.sin(v * np.pi)), -.022 - np.cos(a) * (.152 * k_ + .016 * np.sin(v * np.pi)), z0 + .058 * (.5 - v) + gc * .10 * np.sin(a) * np.cos(a * .5) ** 2 + .004 * np.sin(a * 9 + j)]]))(u * 6.2832 - np.pi), 100, 12, (VANG, '#c98a18', '#eeb53a')[j % 3], VL['vai'], .005)
    def chop(u, v): a = u * 6.2832; r = np.cos(v * np.pi / 2); return np.array([d.D(*q) for q in np.c_[np.sin(a) * .118 * r, -.018 - np.cos(a) * .134 * r, 1.800 + .042 * np.sin(v * np.pi / 2)]])
    tam(chop, 50, 14, '#c98a18', VL['vai'], .005, False)
    o = d.D(.105, .085, 1.715); tam(lambda u, v: o + np.outer(v, [.30, .22, -.22]) + np.outer((u - .5) * .085 * (1 + .4 * v), [.2, .1, 1]) + np.outer(np.sin(v * 8) * .030 * v, [.1, .6, 1]), 14, 46, soc(VANG, '#f4d780', 3, .3), VL['vai'], .003)
    d.dia(d.D(0, be(0, 1.725)[1] - .026, 1.728), d.D(0, -1, .1) - d.D(0, 0, 0), .024); 
    for i, (dx, l_) in enumerate(((-.10, .20), (.12, .23), (.35, .18))): long_vu(LG, d.D(.012 * i - .01, be(0, 1.725)[1] - .018, 1.735), d.D(dx, .10, 1) - d.D(0, 0, 0), A(0, -1, .1), l_, .024, ('#4a382c', '#efe3cf', '#6a5038')[i], ('#efe3cf', '#4a382c', '#efe3cf')[i], g, .10)
    # quạt lông kền kền
    k = lambda x: np.array(m.p[x].matrix.translation); c, ax = m.tam['L'], DUOC; nx = ct.dv(np.cross(ax, A(0, 1, 0))); td.ong_cong(np.array([c - ax * .16, c, c + ax * .16]), [.013, .014, .016], '#7a4a28', 'go'); e = c + ax * .15; X = truc(ax); w = np.linspace(0, 6.2832 * 11, 300); td.ong_cong(c + ax * np.linspace(.06, .15, 300)[:, None] + (np.outer(np.cos(w), X[:, 0]) + np.outer(np.sin(w), X[:, 1])) * .0165, .0042, CAM, 'da_tron')
    for lop, (n, dai, rong, m1, m2) in enumerate(((11, .42, .044, '#3f3028', '#1c1512'), (10, .30, .038, '#8a6238', '#efe3cf'), (8, .18, .030, '#efe3cf', VANG))):
        for i in range(n): a = (i / (n - 1) - .5) * 2.5; long_vu(LG, e + A(0, -.010 * lop - .002 * (i % 2), 0), ax * math.cos(a) + nx * math.sin(a), A(0, -1, 0), dai * g.uniform(.95, 1.04), rong, m1, m2, g, .06)
    d.dia(e + A(0, -.034, .0), A(0, -1, 0), .030, VANG if False else '#efe3c6'); dan('long_vu', LG, th.VL['la'])
    return dict(m=m, D=d.D, C=d.C, H=d.H, may_anh={'ca': (V(.25, 0, .94), 2.20, 1.33, (-.05, -1, .03)), 'mat': (V(.0, -.03, 1.62), .70, 1, (-.05, -1, .0))})
def cat_tham():
    """Thợ đào hố của sa mạc: lùn chắc, mặt giấu sau khăn vàng, mắt hổ phách nheo đầy nếp chân chim; mũ da khâu hai sừng dẹt, một chân đạp lên xẻng sừng cắm xuống đất."""
    VANG, VANG2, DAT = '#d99a22', '#b57a16', '#6b4a2e'; m = nam('#a8693f', ('#3a1c04', '#d08a1c', '#ffd878'), ('#1a100a', '#2e1c10', '#0f0906'), mi=.0030, may_n=2100, may_dai=.014, gia=.95, ma=.20, moi='#8a5442', do=.4, vocf=voc_nguoi(1.40, 1.34, (1.36, 1.20), (1.44, 1.42), (1.40, 1.30), 1.35, .014), khuonf=khuon(1.06, 1.22, .012, .0, .004)); g = RS(91); rad = math.radians
    vai_em(m.o('shirt'))
    m.doi((.03, .03, -.10)); m.quay('MSTR-Hips', (0, 1, 0), 4); m.quay('MSTR-Hips', (0, 0, 1), -8)
    m.chi('FK-Thigh_Parent.L', 'FK-Shin.L', V(.200, .040, .092), V(.75, -1, 0), 'FK-Foot.L'); m.dinh('FK-Foot.L', Matrix.Rotation(rad(34), 3, 'Z')); m.chi('FK-Thigh_Parent.R', 'FK-Shin.R', V(-.235, -.230, .335), V(-.55, -1, .2), 'FK-Foot.R'); m.dinh('FK-Foot.R', Matrix.Rotation(rad(-14), 3, 'Z') @ Matrix.Rotation(rad(8), 3, 'X'))
    m.quay('FK-Spine', (1, 0, 0), 5); m.quay('FK-RibCage', (1, 0, 0), 5); m.quay('FK-Chest', (0, 0, 1), 6); m.quay('FK-Chest', (0, 1, 0), -4)
    X0 = -.245; nam_can.cam(m, 'R', .0185, (X0 - .03, -.385, 1.10), (1, .05, 0), (0, 0, -1), (-1, .3, -.5))
    nam_can.chong_hong(m, 'L', .950, day=.030)
    m.quay('FK-Neck', (1, 0, 0), 2); m.quay('FK-Head', (0, 0, 1), -4); m.quay('FK-Head', (0, 1, 0), -7); m.quay('FK-Head', (1, 0, 0), 4)
    for k, v in {'JawOpen': .28, 'LipsWide': .85, 'LipsDown': .35, 'Lip_Upper_RollOut': .45, 'Lip_Lower_RollOut': .45, 'EyebrowsDown': 1., 'EyebrowsIn': .7, 'CheekRaise': .8, 'Eyelid_Upper_CloseOpen': .50, 'Eyelid_Lower_CloseOpen': .52}.items(): m.hanh(k, v)
    hd = np.array(m.p['MSTR-Eye.L'].matrix.translation); m.nhin(V(-.05, -6, hd[2] + .02)); m.xong(); an(m, 'pants', 'hair_base'); d = Do(m)
    son(m.o('shirt'), hx('#c9a878'), VL['vai']); chan_tay(m, '#8a6a44', '#5a3a22', .30, '#5e4128', .004); giau_chan(m); quan_ung(m, (.11, .26), 3.5, '#e0c48c'); ao_giap(d, DAT, .94, 1.30, .195, .014, .30, (1.17, 1.10, 1.03)); d.that_lung(.945, .085, '#3e2817', .018, ('GEO-snow-shirt', 'giap', 'quan'))
    for i, a in enumerate((-1.5708 + .85, -1.5708 - .85, 1.5708 + .75, 1.5708 - .75)): d.ta(a, 1.25, .33, .06, ('#8c6238', '#7a532e')[i % 2], VL['da'], .016 + .009 * (i % 2), day=.007, rach=.10, son_=.008)
    d.ta(-1.5708, .62, .34, .06, VANG, VL['vai'], .034, nhon=.15); d.khoa(.036)
    # túi cọc nhọn bên hông
    b0 = d.H(d.c[0] + (d.ban(-.55) + .055) * math.cos(-.55), d.c[1] + (d.ban(-.55) + .055) * math.sin(-.55), .80); khoi(gop(.010, hop([0, 0, 0], [.055, .034, .075], '#6e4526') if False else cau([0, 0, 0], [.062, .042, .085], '#6e4526')), b0, (.075, .055, .10), .004, 'da_tron')
    for i in range(6): p = b0 + A(-.030 + .012 * i, -.012 + .012 * (i % 3), .05); h = ct.dv(A(.02 * (i - 2.5), -.05, 1)); td.ong_cong(np.array([p, p + h * .06, p + h * .085, p + h * .115]), [.0075, .0075, .006, .0008], '#e2c48e', 'go')
    # áo choàng vải bụi sau lưng, tua rua
    def choang(u, v): a = np.pi * (-.12 + 1.24 * u); R1 = .185 + .13 * v ** .8; R2 = .135 + .14 * v ** .8; n1 = .022 * v * np.sin(u * 26) + .012 * np.sin(v * 7 + u * 5) * v; return np.array([d.C(*x) for x in np.c_[np.cos(a) * (R1 + n1), .010 + np.sin(a) * (R2 + n1), 1.375 - .60 * v - .035 * np.abs(np.cos(a)) ** 3]])
    tam(choang, 110, 50, lambda u, v: np.where(((np.abs(v - .82) < .018) | (np.abs(v - .89) < .010))[:, None], hx('#f0dca8'), hx('#a8702c')) * (1 - .18 * v)[:, None], VL['vai'], .004)
    e = choang(np.linspace(.01, .99, 1400), np.full(1400, .995)); td.long(e, np.tile(A(0, .05, -1), (1400, 1)) + g.normal(size=(1400, 3)) * .12, .045, .0007, ['#e0c48c', '#c79a52'], 5, .5, 70, .2)
    # khăn vàng che nửa mặt, quấn cổ, đuôi khăn
    P = d.nguoc(m.luoi(m.o('head'))[0], d.Md); be = vo_dau(P)
    def mat_(u, v):
        a = -np.pi + 2 * np.pi * u; tr = np.exp(-(a / .55) ** 2); z = 1.600 + .012 * tr - .014 * np.abs(a) / np.pi - (.150) * v; Q = np.array([be(k, min(max(z_, 1.485), 1.625), .012) for k, z_ in zip(a, z)]); Q[:, 2] = z; n1 = .0045 * np.sin(v * 26 + 3 * np.sin(a * 1.5)) + .003 * np.sin(v * 47 + a * 2); r_ = np.c_[np.sin(a), -np.cos(a), 0 * a]; Q = Q + r_ * (n1 + .006 * v)[:, None]; return np.array([d.D(*x) for x in Q])
    tam(mat_, 120, 40, VANG, VL['vai'], .004)
    for j, (z, R1, R2, dz) in enumerate(((1.375, .195, .165, .070), (1.415, .158, .150, .062), (1.452, .128, .138, .052))):
        def khan(u, v, z=z, R1=R1, R2=R2, dz=dz, j=j): a = u * 6.2832; n1 = np.sin(a * 3 + j * 2) * .008 + np.sin(a * 8 + j) * .004; w = np.sin(v * np.pi); r = 1 + .15 * w + n1 * 2.5; return np.array([d.C(*x) for x in np.c_[np.cos(a) * R1 * r, -.008 + np.sin(a) * R2 * r, z + dz * (.5 - v) + n1 - .040 * np.clip(-np.sin(a), 0, 1) * (1.2 - .4 * j)]])
        tam(khan, 120, 14, (VANG2, VANG, VANG2)[j], VL['vai'], .004)
    tam(lambda u, v: np.array([d.C(*x) for x in np.c_[.120 + (u - .5) * .105 * (1 + .25 * v) + .02 * np.sin(v * 5), -.155 - .030 * np.sin(v * 2.6) + .010 * np.sin(u * 12 + v * 3), 1.365 - .30 * v]]), 26, 40, lambda u, v: np.where((np.abs(v - .86) < .03)[:, None], hx('#7a3a1c'), hx(VANG)), VL['vai'], .004)
    # mũ da khâu, vành lật, hai sừng dẹt
    HQ = P[P[:, 2] > 1.60]
    def mu(u, v): a = u * 6.2832; b = v * np.pi / 2; r = np.cos(b) ** .72; return np.array([d.D(*x) for x in np.c_[np.sin(a) * .138 * r, -.022 - np.cos(a) * .158 * r, 1.700 + .118 * np.sin(b) ** 1.0 + .006 * np.cos(a)]])
    tam(mu, 90, 26, lambda u, v: hx('#7a4e2a') * (1 - .45 * (np.abs(((u * 6) % 1) - .5) > .485))[:, None], VL['da'], .008, False)
    for i in range(6): a = i / 6 * 6.2832; t = np.linspace(.02, .96, 13); W = np.array([mu(np.array([i / 6]), np.array([k]))[0] for k in t]); s_ = np.array([mu(np.array([(i / 6 + .012) % 1]), np.array([k]))[0] for k in t]) - W; [td.ong_cong(np.array([W[k] - ct.dv(s_[k]) * .008, W[k] + ct.dv(W[k] - d.D(0, 0, 1.70)) * .007, W[k] + ct.dv(s_[k]) * .008]), .0022, '#e8d2a0', 'da_tron') for k in range(0, 12, 1)]
    w = np.linspace(0, 6.2832, 120); td.ong_cong(np.array([d.D(math.sin(a) * .143, -.022 - math.cos(a) * .163, 1.700 + .006 * math.cos(a)) for a in w]), .0165, '#4e311b', 'da_tron', 16); q = np.array([d.D(math.sin(a) * .145, -.022 - math.cos(a) * .165, 1.700 + .006 * math.cos(a)) for a in g.uniform(0, 6.2832, 7000)]); td.long(q, ct.dv(q - d.D(0, -.02, 1.69)) + A(0, 0, .15), .026, .0005, ['#c9a26a', '#a87e48', '#e6cfa0'], 6, .4, 90, .5)
    def sung(s):  # sừng trâu cong vươn lên, vân ngang, chóp sẫm
        t = np.linspace(0, 1, 70); q = td.cong(np.array([d.D(.110 * s, -.030, 1.735), d.D(.190 * s, -.040, 1.742), d.D(.262 * s, -.062, 1.790), d.D(.292 * s, -.090, 1.880), d.D(.262 * s, -.120, 1.965)]), 70)
        td.ong_cong(q, np.interp(t, [0, .5, 1], [.034, .024, .002]) * (1 + .035 * np.sin(t * 95) * (t < .6)), hx('#d8c49c') * (1 - t[:, None]) ** .6 + hx('#2c2018') * (1 - (1 - t[:, None]) ** .6), 'xuong', 20)
    sung(1); sung(-1)
    # xẻng sừng: cán gỗ có tay ngang, lưỡi sừng dẹt cắm đất, đống cát
    k = lambda x: np.array(m.p[x].matrix.translation); c = m.tam['R']; chan_ = k('FK-Foot.R'); a = A(chan_[0] - .005, chan_[1] - .105, .20); ax = ct.dv(c - a); b = c; t = np.linspace(0, 1, 60)[:, None]; td.ong_cong(a + (b - a) * t, .0175 + .001 * np.sin(t[:, 0] * 40), '#80552f', 'go'); X = truc(ax); nx = ct.dv(np.cross(ax, A(0, 1, 0))); td.ong_cong(np.array([c - nx * .075, c, c + nx * .075]), .0180, '#6e4526', 'go'); vien_ = lambda v: np.interp(v, [0, .06, .45, .8, 1], [.115, .118, .108, .070, .0])
    tr = ct.dv(np.cross(nx, ax))
    tam(lambda u, v: a + ax * (.055 - .30 * v)[:, None] + nx * ((u - .5) * 2 * vien_(v))[:, None] + tr * (.030 * (1 - (2 * u - 1) ** 2) - .015)[:, None], 25, 30, lambda u, v: (hx('#e6d3a8') * (1 - v[:, None] * .5) + hx('#8a6a44') * v[:, None] * .5) * (.9 + .12 * np.sin(v * 40 + u * 5))[:, None], td.vat_lieu('xuong'), .014, False)
    for z0, z1 in ((.03, .13), ((np.linalg.norm(b - a)) - .06, (np.linalg.norm(b - a)) - .01)): s_ = np.linspace(0, 1, 220); w = s_ * 6.2832 * (z1 - z0) / .009; td.ong_cong(a + ax * (z0 + (z1 - z0) * s_)[:, None] + (X[:, 0][None] * np.cos(w)[:, None] + X[:, 1][None] * np.sin(w)[:, None]) * .0195, np.full(220, .0046), '#e0c48c', 'da_tron')
    khoi(lambda P: (lambda n1: ((np.sqrt((P[:, 0] / .23) ** 2 + (P[:, 1] / .17) ** 2 + (P[:, 2] / .085) ** 2) - 1) * .06 + .008 * n1, hx('#d8b070') * (1 + .15 * n1)[:, None]))(nhieu(P, .03, 3)), A(a[0] - .02, a[1] - .03, .0), (.25, .19, .10), .006, 'da_tang')
    return dict(m=m, D=d.D, C=d.C, H=d.H, may_anh={'ca': (V(-.02, -.05, .90), 2.14, 1.33, (-.05, -1, .03)), 'than': (V(0, -.05, 1.2), 1.05, 1, (-.05, -1, .03)), 'mat': (V(hd[0] - .035, -.06, hd[2] + .03), .62, 1, (-.05, -1, .0))})
TUONG = {'ung_phong': (mac_ung_phong, 'ky_nguyen'), 'nhiet_van': (ta_nhiet_van, 'sa_lu'), 'cu_moc': (bui_cu_moc, 'lam_uoc'), 'cat_tham': (cat_tham, 'sa_lu'), 'ne_sinh': (ho_ne_sinh, 'thach_tran'), 'hai_trieu': (le_hai_trieu, 'hai_dang'), 'bach_lang': (trinh_bach_lang, 'hai_dang'), 'thach_kien': (do_thach_kien, 'thach_tran'), 'thanh_moc': (kieu_thanh_moc, 'lam_uoc')}
