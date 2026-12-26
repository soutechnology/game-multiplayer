"""Đưa cử động mẫu lên khung xương lính đã phủ hình. PHIM='dung:* di:0,10' BUOC=1 (cách khung) RONG=480"""
from cu_dong import *
import mau_dong as md
FPS = 60; NG = Quaternion
def mx(d, a):
    """Khung hướng từ hướng xương d và trục phụ a (cột)."""
    d = hd.chuan(d); a = v(a, float) - d * (d @ v(a, float)); a = hd.chuan(a); return np.stack([d, a, np.cross(d, a)], 1)
CON = dict(clavicle_='upperarm_', upperarm_='lowerarm_', lowerarm_='hand_', hand_='middle_01_', thigh_='calf_', calf_='foot_')
class Dich:
    """Chép hướng xương từ mẫu sang lính, giữ bàn chân đúng chỗ theo tỉ lệ chân."""
    def __init__(s, n):
        s.n = n; s.K = {b: md.Kho(b) for b in (1, 2)}; s.A = {}; H = {k: v(h) for k, h in n.H.items()}
        for bo, K in s.K.items():
            P = {k: a[0][0] for k, a in K.nghi.items()}
            for b in 'lr':
                for x, c in CON.items():
                    tay = x in ('upperarm_', 'lowerarm_', 'hand_'); ph = lambda Q: Q['pinky_01_' + b] - Q['index_01_' + b] if tay else C_(1, 0, 0) if x != 'clavicle_' else C_(0, 1, 0)
                    s.A[bo, x + b] = mx(P[c + b] - P[x + b], ph(P)) @ mx(H[c + b] - H[x + b], ph(H)).T
            s.A[bo, 'cao'] = P
            for x, g in dict(pelvis=-5, spine_01=-5, spine_02=0, spine_03=16, neck_01=5, head=14).items(): s.A[bo, x] = xoay((-g, 0, 0))  # lúc đứng thường của mẫu là lưng thẳng của lính
        L = lambda Q: np.linalg.norm(Q['calf_l'] - Q['thigh_l']) + np.linalg.norm(Q['foot_l'] - Q['calf_l']); s.k = {bo: L(H) / L(s.A[bo, 'cao']) for bo in s.K}; s.Hn = H
    def lay(s, bo, ten, t):
        """Danh sách thế theo thời gian t: hướng quay so với thế nghỉ, chỗ hông, cổ chân, gối."""
        K = s.K[bo]; G = K.lay(ten, t); P0 = s.A[bo, 'cao']; k = s.k[bo]; ra = []
        for i in range(len(t)):
            R = {}
            for x in getattr(s.n, 'thu_mau', s.n.thu_tu):
                if x not in G or x.startswith(('index', 'middle', 'ring', 'pinky', 'thumb')): continue
                D = G[x][1][i] @ K.nghi[x][1][0].T; R[x] = D @ s.A.get((bo, x), np.eye(3))
            if hasattr(s.n, 'chia'): R = s.n.chia(R)
            p = {b: s.Hn['foot_' + b] * [0, 1, 1] + [G['foot_' + b][0][i][0] * k, (G['foot_' + b][0][i][1] - P0['foot_' + b][1]) * k, (G['foot_' + b][0][i][2] - P0['foot_' + b][2]) * k] for b in 'lr'}
            goi = {b: G['calf_' + b][0][i] - (G['thigh_' + b][0][i] + G['foot_' + b][0][i]) / 2 for b in 'lr'}
            ra.append(dict(R=R, dat=(G['pelvis'][0][i] - P0['pelvis']) * k, chan=p, goi=goi, tay={b: (G['hand_' + b][0][i] - G['spine_03'][0][i]) * k for b in 'lr'}))
        return ra
def xoay(g): return v((Quaternion((0, 0, 1), math.radians(g[2])) @ Quaternion((1, 0, 0), math.radians(g[0])) @ Quaternion((0, 1, 0), math.radians(g[1]))).to_matrix())
def qt(M): return Matrix(v(M).tolist()).to_quaternion()
def mu(M, k):
    """Phóng góc quay lên k lần."""
    q = qt(M); a, g = q.to_axis_angle(); g = (g + math.pi) % (2 * math.pi) - math.pi; return v(Quaternion(a, g * k).to_matrix())
def tron_T(A, B, w):
    R = {x: v(qt(A['R'][x]).slerp(qt(B['R'][x]), w).to_matrix()) for x in A['R'] if x in B['R']}; f = lambda a, b: a * (1 - w) + b * w
    return dict(R=R, dat=f(A['dat'], B['dat']), chan={b: f(A['chan'][b], B['chan'][b]) for b in 'lr'}, goi={b: f(A['goi'][b], B['goi'][b]) for b in 'lr'}, tay={b: f(A['tay'][b], B['tay'][b]) for b in 'lr'})
LUNG = ('pelvis', 'spine_01', 'spine_02', 'spine_03', 'spine_04', 'spine_05', 'neck_01', 'neck_02', 'head')
def dat_Q(n, T, khien=None, chuy=None, ngua=0., nghieng=None, nhanh=False):
    """T: thế từ Dich.lay. khien: dict(p: lòng bàn tay trái so với ngực, f: mặt khiên, zk: trục đứng) trong hệ ngực. ngua: ngẩng đầu thêm (độ)."""
    R = dict(T['R']); H = n.H; Q, Hd = {}, {}; pb = n.arm.pose.bones; nt = {**n.nam('l', getattr(n, 'nam_k', .95)), **n.nam('r', getattr(n, 'nam_k', .95))}; ng = nghieng or {}; nguc = getattr(n, 'nguc', 'spine_03')
    than = np.eye(3)
    for x in n.thu_tu:
        c = n.B[x]['parent']
        if x in LUNG and x in ng: than = xoay(ng[x]) @ than
        if x in R: q = qt(than @ R[x] if x in LUNG or x.startswith(('clav', 'upperarm', 'lowerarm', 'hand')) else R[x])
        else: q = Q[c].copy() if c else Quaternion()
        if x in nt: q = q @ Quaternion(nt[x][0], math.radians(nt[x][1]))
        if x == 'head' and ngua: q = Quaternion(q @ Vector((1, 0, 0)), math.radians(-ngua)) @ q
        Hd[x] = Hd[c] + Q[c] @ (H[x] - H[c]) if c else H[x] + Vector(T['dat'])
        if x[:-1] == 'thigh_':
            b = x[-1]; a1, a2 = (H['calf_' + b] - H['thigh_' + b]).length, (H['foot_' + b] - H['calf_' + b]).length; e = hai_khuc(Hd[x], Vector(T['chan'][b]), a1, a2, Vector(T['goi'][b]) + Vector((0, -.02, 0))); R['_c' + b] = e[1]; q = (q @ (H['calf_' + b] - H[x])).rotation_difference(Vector(e[0])) @ q
        if x[:-1] == 'calf_' and '_c' + x[-1] in R: b = x[-1]; q = (q @ (H['foot_' + b] - H[x])).rotation_difference(Vector(R['_c' + b])) @ q
        if khien and x == 'upperarm_l':
            m_ = v(Q[nguc].to_matrix()); yaw = math.degrees(math.atan2(m_[1, 0], m_[0, 0])); w_ = khien.get('day', 0); N = v(qt(xoay((0, 0, yaw * .55))).slerp(qt(m_), w_).to_matrix()); N2 = v(qt(xoay((0, 0, yaw * .8))).slerp(qt(m_), w_).to_matrix()); f = hd.chuan(N @ khien['f']); zk = hd.chuan(N @ khien['zk']); f = hd.chuan(f - zk * (f @ zk)); tay = -np.cross(f, zk); qh = qt(mx(tay, -zk) @ mx(H['middle_01_l'] - H['hand_l'], n.truc_nam['l']).T)
            if (qh @ n.long_tay['l']).dot(Vector(f)) < 0 and 0: pass
            p = Hd[nguc] + Vector((0, 0, getattr(n, 'bu_nguc', 0))) + Vector(N2 @ khien['p']); co = p - qh @ (n.diem_nam('l') - H['hand_l']); a1, a2 = (H['lowerarm_l'] - H[x]).length, (H['hand_l'] - H['lowerarm_l']).length; e = hai_khuc(Hd[x], co, a1, a2, Q[nguc] @ Vector((.75, .5, -.7))); R['_t'] = (e[1], qh); q = (q @ (H['lowerarm_l'] - H[x])).rotation_difference(Vector(e[0])) @ q; n.khien = (zk, f)
        if khien and x == 'lowerarm_l': q = (q @ (H['hand_l'] - H[x])).rotation_difference(Vector(R['_t'][0])) @ q
        if khien and x == 'hand_l': q = R['_t'][1]
        if '_twist_0' in x and x.startswith('lowerarm') : q = q.slerp(q, 0)
        Q[x] = q
    lun = max(0, *[.075 - Hd[k].z for k in ('hand_l', 'hand_r', 'lowerarm_l', 'lowerarm_r')], .17 - Hd[nguc].z, .15 - Hd['pelvis'].z, .12 - Hd['head'].z)
    if lun: Hd = {k: q + Vector((0, 0, lun)) for k, q in Hd.items()}  # nằm thì không lún đất
    n.Q, n.Hd = Q, Hd; n.lun = lun
    for x in n.thu_tu:
        c = n.B[x]['parent']; M = Matrix.Translation(Hd[x]) @ (Q[x].to_matrix() @ n.nghi[x]).to_4x4(); r = n.arm.data.bones[x].matrix_local
        if c: Mc = Matrix.Translation(Hd[c]) @ (Q[c].to_matrix() @ n.nghi[c]).to_4x4(); rc = n.arm.data.bones[c].matrix_local; pb[x].matrix_basis = (rc.inverted() @ r).inverted() @ (Mc.inverted() @ M)
        else: pb[x].matrix_basis = r.inverted() @ M
    if not n.do: bpy.context.view_layer.update(); return
    kh, ch = n.do; zk, f = n.khien; hd_M(kh, zk, -f); kh.location = Vector(hd.long(n, 'l')) - hd_R(zk, -f) @ Vector((0, .105, 0)) * kh.scale[0]
    d = Q['hand_r'] @ -n.truc_nam['r']; u = Q['hand_r'] @ (H['middle_01_r'] - H['hand_r']).normalized(); d = (d + u * (chuy or .25)).normalized(); P_ = Vector(hd.long(n, 'r')); L_ = (660 - 155) * SC; d.z = max(d.z, (.10 - P_.z) / L_); d.normalize(); ch.location = P_; ch.rotation_quaternion = d.to_track_quat('Z', 'Y')
    if not nhanh: bpy.context.view_layer.update(); getattr(n, 'soi', None) and theo_soi(n)
ms = lambda x, a, b: (lambda t: t * t * t * (t * (6 * t - 15) + 10))(float(np.clip((x - a) / (b - a), 0, 1)))
THU = dict(p=C_(.30, -.40, -.02), f=C_(.22, -1, .06), zk=C_(.04, .04, 1), day=0.)
def canh_vach(D):
    """Năm động tác của Vách Da. Trả về {tên: danh sách (thế, tuỳ chọn)}."""
    T = lambda d: np.arange(int(round(d * FPS))) / FPS; ra = {}; tr = lambda a, b, w: {k: a[k] * (1 - w) + b[k] * w for k in a}
    d = D.K[1].dai('Sword_Idle'); I = D.lay(1, 'Sword_Idle', T(d)); g0 = dict(spine_02=(-3, 0, 0)); ra['dung'] = [(q, dict(khien=dict(THU, p=THU['p'] + C_(0, 0, .010 * math.sin(2 * math.pi * i / len(I) - .6))), ngua=15, nghieng=g0)) for i, q in enumerate(I)]
    d = D.K[1].dai('Walk_Loop'); W = D.lay(1, 'Walk_Loop', T(d)); ra['di'] = [(q, dict(khien=dict(THU, p=C_(.33, -.36 + .03 * math.sin(2 * math.pi * i / len(W)), -.03 + .012 * math.sin(4 * math.pi * i / len(W) + .8)), f=C_(.38, -1, .05)), ngua=13, nghieng=dict(pelvis=(3, 0, 0), spine_02=(2, 0, 0)))) for i, q in enumerate(W)]
    # đánh: lấy đà chậm, vung nhanh, bớt đoạn đứng khựng
    d = D.K[1].dai('Sword_Attack'); m = Pc([0, .34, .52, .62, .80, 1.25], [0, .29, .45, .62, .86, d]); t = T(1.25); S = D.lay(1, 'Sword_Attack', m(t)); GIU = dict(p=C_(.44, -.24, -.02), f=C_(.55, -.9, .1), zk=C_(-.08, .10, 1), day=0.)
    ra['danh'] = [(tron_T(I[0], q, ms(x, 0, .1) * (1 - ms(x, 1.1, 1.25))), dict(khien=tr(THU, GIU, ms(x, .12, .5) * (1 - ms(x, .8, 1.15))), ngua=15, nghieng=g0)) for x, q in zip(t, S)]
    # trúng đòn: ngực giật ra sau, vai co, chân phải lùi nửa bước rồi về
    t = T(.62); d = D.K[1].dai('Hit_Chest'); G = D.lay(1, 'Hit_Chest', np.minimum(t * .8, d)); L = []
    for x, g in zip(t, G):
        q = dict(I[int(x * FPS) % len(I)]); s1 = ms(x, 0, .09) * (1 - ms(x, .16, .60)); s2 = ms(x, .02, .13) * (1 - ms(x, .26, .60)); R = dict(q['R'])
        for k_, a in (('pelvis', (-5, 0, -8)), ('spine_01', (-9, 0, -14)), ('spine_02', (-15, 2, -20)), ('spine_03', (-21, 4, -26)), ('neck_01', (-10, 4, -16)), ('head', (2, 6, -8))): R[k_] = xoay(v(a) * (s1 if k_ != 'head' else s2)) @ R[k_]
        for k_, a in (('clavicle_r', (-20, 0, -26)), ('upperarm_r', (-34, 14, -30)), ('lowerarm_r', (-46, 10, -30)), ('hand_r', (-50, 10, -28))): R[k_] = xoay(v(a) * s2) @ R[k_]
        b = ms(x, .0, .12) * (1 - ms(x, .30, .58)); nh = .07 * math.sin(math.pi * min(1, x / .12)) * (x < .12) + .05 * math.sin(math.pi * np.clip((x - .30) / .28, 0, 1)); q = dict(q, R=R, dat=q['dat'] + C_(-.03, .22, -.05) * s2, chan=dict(l=q['chan']['l'], r=q['chan']['r'] + C_(-.04, .28 * b, nh))); L.append((q, dict(khien=tr(THU, dict(p=C_(.40, -.28, .10), f=C_(.45, -1, .40), zk=C_(-.20, .40, 1), day=0.), s2), ngua=15, nghieng=g0)))
    ra['trung'] = L
    d = 1.62; t = T(d); G = D.lay(1, 'Death01', t);
    for x, g in zip(t, G):  # nằm xuống thì khép và duỗi chân cho váy phủ đùi
        k_ = ms(x, .85, 1.45); tb = (g['chan']['l'][0] + g['chan']['r'][0]) / 2
        for b, dx in (('l', .11), ('r', -.13)): g['chan'][b] = g['chan'][b] * [1, 1, 1] + C_((tb + dx - g['chan'][b][0]) * k_ * .75, 0, 0)
    nam_ = dict(p=C_(.44, -.10, -.02), f=C_(.5, -1, .1), zk=C_(.1, .1, 1), day=1.); ra['guc'] = [(tron_T(I[0], g, ms(x, 0, .25)), dict(khien=tr(THU, nam_, ms(x, .3, .9)), ngua=15 * (1 - ms(x, .2, .6)), nghieng={k_: tuple(v(a) * (1 - ms(x, .2, .6))) for k_, a in g0.items()})) for x, g in zip(t, G)]
    return ra
if __name__ == '__main__':
    s, w, bg, n = (__import__(os.environ['MAU3D']).dung if os.environ.get('MAU3D') else phu)(); s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('LUONG', 2)); (n.anh if hasattr(n, 'anh') else anh_game)(s, bg); s.cycles.samples = int(os.environ.get('MAU', 8)); n.do = getattr(n, 'do', None) or tao_do(n) or n.do; D = Dich(n); C = canh_vach(D); V = Vay(n) if not hasattr(n, 'khong_vay') else None; RA_ = os.environ.get('RA_', '/tmp/phim60'); os.makedirs(RA_, exist_ok=True); print('KHUNG', {k: len(q) for k, q in C.items()}, 'TILE', D.k, flush=True)
    R_ = int(os.environ.get('RONG', '480')); g = math.radians(float(os.environ.get('XOAY', '-35'))); e = math.radians(float(os.environ.get('CAO', '38'))); T_ = Vector((0, .05, 1.0)); may_(s, T_ + Vector((math.sin(g) * math.cos(e), -math.cos(g) * math.cos(e), math.sin(e))) * 9, T_, 0); s.camera.data.type = 'ORTHO'; s.camera.data.ortho_scale = 3.5; s.render.resolution_x, s.render.resolution_y = R_, int(R_ * 1.03)
    for q in os.environ['PHIM'].split():
        dt, ds = q.split(':'); N_ = len(C[dt]); a, b = (ds.split('/') + ['1'])[:2]; ds = list(range(N_))[int(a.split('+')[1]) if '+' in a else 0::int(b)] if a[0] == '*' else [int(x) for x in a.split(',')]; tu, NH_, t1 = [], [], time.time()
        for th, o in C[dt]: dat_Q(n, th, nhanh=True, **o); M_ = np.eye(4); M_[:3, :3] = v(n.Q['pelvis'].to_matrix()); M_[:3, 3] = v(n.Hd['pelvis']) - M_[:3, :3] @ v(n.H['pelvis']); tu.append((M_, np.stack([v(n.Hd[k]) for k in ('thigh_l', 'calf_l', 'foot_l', 'thigh_r', 'calf_r', 'foot_r', 'pelvis', 'spine_02')]))); NH_.append(nho_the(n))
        t2 = time.time(); X = V.chay(tu, dt in ('dung', 'di'), 1 / FPS, None) if V else None; print('THE', dt, N_, round(t2 - t1, 1), 'VAY', round(time.time() - t2, 1), flush=True)
        for i in ds:
            if os.path.exists(f'{RA_}/{dt}_{i}.png') and os.environ.get('TIEP'): continue
            goi_the(n, NH_[i]); V and V.ap(X[i]); s.render.filepath = f'{RA_}/{dt}_{i}.png'; bpy.ops.render.render(write_still=True); ghi_moc(n, s, dt, i)
        print('XONG', dt, round(time.time() - t2, 1), flush=True)
