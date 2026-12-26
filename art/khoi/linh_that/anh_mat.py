"""Chuẩn bị hình FLUX làm da phủ: tách nền xám, loang màu người ra ngoài viền để rìa mẫu không dính nền."""
import sys, numpy as np, cv2
M = '/tmp/fx/m/'
def tach(a, nguong=16):
    """Nền là vùng trơn, đổi màu chậm, nối liền mép ảnh."""
    L = cv2.cvtColor(a, cv2.COLOR_BGR2LAB).astype('f4'); h, w = a.shape[:2]; m = np.zeros((h, w), bool); m[:, :14] = m[:, -14:] = True; m[:30] = True
    y, x = np.mgrid[0:h, 0:w] / [[[h]], [[w]]]; A = np.stack([1 + 0 * x, x, y, x * y, x ** 2, y ** 2], -1)
    for _ in range(3): c = np.linalg.lstsq(A[m][::7], L[m][::7], rcond=None)[0]; d = np.linalg.norm((L - A @ c) * [.6, 1.4, 1.4], axis=2); m = (d < nguong * .5) 
    nen = (d < nguong).astype('u1'); n, lb = cv2.connectedComponents(nen); k = set(np.unique(np.r_[lb[0], lb[:, 0], lb[:, -1]])) - {0}; return ~np.isin(lb, list(k))
def loang(a, m):
    m = cv2.erode(m.astype('u1'), np.ones((3, 3))) > 0; _, lb = cv2.distanceTransformWithLabels((~m).astype('u1'), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); T = np.zeros((lb.max() + 1, 3), 'u1'); T[lb[m]] = a[m]; r = T[lb]; b = cv2.GaussianBlur(r, (0, 0), 2.5); r[~m] = b[~m]; return r
for k in ('truoc', 'ben', 'sau', 'khien', 'chuy', 'mat'):
    a = cv2.imread(M + k + '.png'); m = tach(a); cv2.imwrite(M + k + '_p.png', loang(a, m)); cv2.imwrite(M + k + '_m.png', m.astype('u1') * 255)
r = [np.hstack([cv2.resize(cv2.imread(M + k + s), (440, 592)) for k in ('truoc', 'ben', 'sau', 'khien')]) for s in ('_p.png', '_m.png')]; cv2.imwrite(M + 'xp.jpg', np.vstack(r))
def lat(a, x0, y0, x1, y1):
    """Lát kín ảnh bằng một mảnh vải/da trong hình, lật gương cho liền."""
    p = a[y0:y1, x0:x1].astype('f4'); p = p - cv2.GaussianBlur(p, (0, 0), 7) + p.mean((0, 1)); p = np.clip(p, 0, 255).astype('u1'); q = np.vstack([np.hstack([p, p[:, ::-1]]), np.hstack([p[::-1], p[::-1, ::-1]])]); h, w = a.shape[:2]; return np.tile(q, (h // q.shape[0] + 1, w // q.shape[1] + 1, 1))[:h, :w]
def ghep(a, m, t, ra): d = cv2.GaussianBlur(cv2.erode(m.astype('u1'), np.ones((3, 3))).astype('f4'), (0, 0), 2)[..., None]; d = np.clip(d * 2 - .8, 0, 1); cv2.imwrite(M + ra, (a * d + t * (1 - d)).astype('u1'))
for k in ('truoc', 'sau'):
    a = cv2.imread(M + k + '.png'); f = cv2.imread(M + k + '_m.png', 0) > 0; h = cv2.cvtColor(a, cv2.COLOR_BGR2HSV); m = (h[..., 0] > 98) & (h[..., 0] < 125) & (h[..., 1] > 75) & (h[..., 2] > 62) & f
    m = cv2.morphologyEx(cv2.morphologyEx(m.astype('u1'), cv2.MORPH_CLOSE, np.ones((27, 27))), cv2.MORPH_OPEN, np.ones((9, 9))) > 0; ghep(a, m & f, lat(a, 400, 640, 470, 735), k + 'v_p.png')
a = cv2.imread(M + 'ben.png'); f = cv2.imread(M + 'ben_m.png', 0) > 0; p = np.zeros(f.shape, 'u1'); cv2.fillPoly(p, [(np.array([[985, 775], [1062, 775], [1062, 850], [905, 850], [912, 824], [935, 808], [965, 799]]) * 1.33333 - [880, 0]).astype(int)], 1); ghep(a, (p > 0) & f & (a.max(2) > 45), lat(a, 445, 1040, 505, 1100), 'giay_p.png')
a = cv2.imread(M + 'truoc.png'); h = cv2.cvtColor(a, cv2.COLOR_BGR2HSV); p = np.zeros(h.shape[:2], 'u1'); p[505:625, 300:372] = 1; p[520:612, 505:576] = 1; m = (h[..., 0] < 22) & (h[..., 1] > 95) & (p > 0); m = cv2.morphologyEx(cv2.morphologyEx(m.astype('u1'), cv2.MORPH_CLOSE, np.ones((9, 9))), cv2.MORPH_OPEN, np.ones((9, 9))) > 0; ghep(a, m, lat(a, 328, 568, 358, 604), 'yem_p.png')
a = cv2.imread(M + 'truoc.png'); p = np.zeros(a.shape[:2], 'u1'); cv2.fillPoly(p, [np.array(q) for q in ([[151, 443], [190, 488], [139, 530], [100, 508]], [[731, 443], [692, 488], [743, 530], [782, 508]])], 1); ghep(a, (p > 0) & (cv2.imread(M + 'truoc_m.png', 0) > 0), lat(a, 328, 568, 358, 604), 'tay_p.png')
cv2.imwrite(M + 'xv.jpg', np.hstack([cv2.resize(cv2.imread(M + k + '_p.png'), (660, 888)) for k in ('truocv', 'sauv', 'yem')]))
