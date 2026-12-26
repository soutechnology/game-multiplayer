"""Đọc bộ cử động mẫu CC0 (Quaternius Universal Animation Library 1, 2) từ GLB: khớp và hướng xương theo thời gian."""
import json, struct, glob, os
import numpy as np
from scipy.interpolate import CubicSpline
GOC = os.environ.get('MAUDONG', '/tmp/mc')
def qm(q):
    x, y, z, w = np.moveaxis(np.asarray(q, float), -1, 0); return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1), np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1), np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], -2)
DOI = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float)  # GLB trục Y lên, mặt +Z -> Blender trục Z lên, mặt -Y
TEN1 = dict(zip('DEF-hips DEF-spine.001 DEF-spine.002 DEF-spine.003 DEF-neck DEF-head DEF-shoulder.L DEF-upper_arm.L DEF-forearm.L DEF-hand.L DEF-shoulder.R DEF-upper_arm.R DEF-forearm.R DEF-hand.R DEF-thigh.L DEF-shin.L DEF-foot.L DEF-toe.L DEF-thigh.R DEF-shin.R DEF-foot.R DEF-toe.R'.split(), 'pelvis spine_01 spine_02 spine_03 neck_01 head clavicle_l upperarm_l lowerarm_l hand_l clavicle_r upperarm_r lowerarm_r hand_r thigh_l calf_l foot_l ball_l thigh_r calf_r foot_r ball_r'.split()))
for a_, b_ in zip('LR', 'lr'):
    for f_ in ('index', 'middle', 'pinky'): TEN1[f'DEF-f_{f_}.01.{a_}'] = f'{f_}_01_{b_}'
class Kho:
    def __init__(s, bo):
        f = [q for q in glob.glob(f'{GOC}/{"ual" if bo == 1 else "ual2"}/**/*.glb', recursive=True) if 'Mannequin_F' not in q][0]; d = open(f, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; s.j = json.loads(d[20:20 + n]); s.b = d[28 + n:]; s.N = s.j['nodes']; s.cha = {c: i for i, x in enumerate(s.N) for c in x.get('children', [])}; s.dong = {a['name']: a for a in s.j['animations']}
        s.ten = [TEN1.get(x.get('name'), x.get('name')) for x in s.N]; s.ten = ['head' if t == 'Head' else t for t in s.ten]; s.thu = []; [s._thu(i) for i in range(len(s.N)) if i not in s.cha]; s.nghi = s.lay('A_TPose', [0.])
    def _thu(s, i): s.thu.append(i); [s._thu(c) for c in s.N[i].get('children', [])]
    def acc(s, k):
        a = s.j['accessors'][k]; v = s.j['bufferViews'][a['bufferView']]; c = dict(SCALAR=1, VEC3=3, VEC4=4)[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); return np.frombuffer(s.b, '<f4', a['count'] * c, o).reshape(-1, c).astype(float)
    def dai(s, ten): a = s.dong[ten]; return max(s.acc(q['input'])[-1, 0] for q in a['samplers'])
    def the(s, K, n):
        G = {}
        for i in s.thu:
            x = s.N[i]; k = K.get(i, {}); T = k.get('translation', np.tile(x.get('translation', [0, 0, 0]), (n, 1))); R = qm(k.get('rotation', np.tile(x.get('rotation', [0, 0, 0, 1]), (n, 1))))
            if i in s.cha: P, Q = G[s.cha[i]]; T = P + np.einsum('nij,nj->ni', Q, T); R = Q @ R
            G[i] = (T, R)
        return {s.ten[i]: (T @ DOI.T, DOI @ R) for i, (T, R) in G.items()}
    def lay(s, ten, t):
        """Vị trí, hướng (thế giới, trục Blender) của mọi xương ở các thời điểm t giây."""
        t = np.atleast_1d(np.asarray(t, float)); K = {}
        for c in s.dong[ten]['channels']:
            q = s.dong[ten]['samplers'][c['sampler']]; X, Y = s.acc(q['input'])[:, 0], s.acc(q['output']); p = c['target']['path']
            if p == 'scale' or q.get('interpolation') == 'CUBICSPLINE': continue
            if p == 'rotation': sg = np.cumprod(np.r_[1, np.where((Y[1:] * Y[:-1]).sum(1) < 0, -1, 1)]); Y = Y * sg[:, None]
            Z = CubicSpline(X, Y)(np.clip(t, X[0], X[-1])) if len(X) > 2 else np.stack([np.interp(t, X, Y[:, a]) for a in range(Y.shape[1])], 1); K.setdefault(c['target']['node'], {})[p] = Z / np.linalg.norm(Z, axis=1, keepdims=True) if p == 'rotation' else Z
        return s.the(K, len(t))
XG = [('pelvis', 'spine_01'), ('spine_01', 'spine_02'), ('spine_02', 'spine_03'), ('spine_03', 'neck_01'), ('neck_01', 'head')] + [(a + b, c + b) for b in 'lr' for a, c in (('clavicle_', 'upperarm_'), ('upperarm_', 'lowerarm_'), ('lowerarm_', 'hand_'), ('thigh_', 'calf_'), ('calf_', 'foot_'), ('foot_', 'ball_'))]
if __name__ == '__main__':
    import sys, cv2
    ds = [q.split(':') for q in sys.argv[1:]]; hg = []; K = {b: Kho(b) for b in {int(q[0]) for q in ds}}
    g, e = np.radians(-35), np.radians(25); r = np.array([np.cos(g), np.sin(g), 0]); f = np.array([-np.sin(g) * np.cos(e), np.cos(g) * np.cos(e), -np.sin(e)]); u = np.cross(r, f)
    for bo, ten in ds:
        k = K[int(bo)]; d = k.dai(ten); t = np.linspace(0, d, 14); G = k.lay(ten, t); o = np.full((190, 14 * 135, 3), 235, 'u1')
        for i in range(14):
            p = lambda n_: (int(i * 135 + 67 + 85 * (G[n_][0][i] @ r)), int(150 - 85 * (G[n_][0][i] @ u)))
            for a, b in XG: cv2.line(o, p(a), p(b), (40, 40, 200) if b.endswith('_l') else (180, 90, 20) if b.endswith('_r') else (30, 30, 30), 3, cv2.LINE_AA)
            h = G['hand_r']; q = h[0][i] + h[1][i] @ np.array([0, 0, .6]); 
        cv2.putText(o, f'{ten} {d:.2f}s', (5, 14), 0, .45, (0, 0, 0), 1); hg.append(o)
    cv2.imwrite('/tmp/md.jpg', np.concatenate(hg))
