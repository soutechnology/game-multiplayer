"""Đóng gói Bến Chở Quân từ tranh FLUX (assets/goc/tranh/thuyen-cho-quan/ben.png), cùng khuôn với các mỏ trên bản đồ.
python art/flux/goi_ben.py <isnet-general-use.onnx>
Ra canh/ben@2x (hình dưới trăng), canh/ben_den@2x (ánh lửa), canh/ben_diem.json (chỗ có lửa, khói) và hinh/ben_cho_quan.webp cho thẻ."""
import json, os, sys
import numpy as np
import onnxruntime as ort
from PIL import Image
from scipy import ndimage as nd
from tach_nen import tach
from dua_vao import mang, anh, co_anh, hop, ghi, tan_mep, den_len, gop, nho_lai

GOC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../')
CANH = GOC + 'assets/canh'
RONG, NEO = 380, .62           # bề ngang ở bản 2x, điểm neo theo chiều cao
LUA = [(232, 462), (956, 472)]  # hai chậu lửa, điểm ảnh trên tranh gốc
SANG = [(540, 405)]             # cửa chòi
CO = 22.6                       # cỡ ngọn lửa ở bản 2x, bằng ở mỏ
LE = 48

tranh = mang(tach(ort.InferenceSession(sys.argv[1]), Image.open(GOC + 'assets/goc/tranh/thuyen-cho-quan/ben.png'), chan=False))
x0, y0, x1, y1 = hop(tranh[..., 3], .3)
k = RONG / (x1 - x0)
nho = co_anh(tranh[y0:y1, x0:x1], RONG, round((y1 - y0) * k))
H, W = nho.shape[0] + 2 * LE, RONG + 2 * LE
R = np.zeros((H, W, 4), 'f4'); R[LE:H - LE, LE:W - LE] = nho
dt = (k, LE - x0 * k, LE - y0 * k)
R = tan_mep(R, 16, tranh, dt)
doi = lambda ds: [[x * k + dt[1], y * k + dt[2], CO] for x, y in ds]
# Bóng đổ về bên trái như các hình khác: bóng của hình ép dẹt, làm nhoè và đẩy sang.
a = R[..., 3]
bong = nd.shift(nd.gaussian_filter(a, 7), (6, -30), order=1) * .55
cu = np.where((a > .5)[..., None], R, np.dstack([np.zeros((H, W, 3), 'f4'), bong]))
hinh, den, lua = den_len(R, cu, 0, doi(LUA), doi(SANG))
neo_y = LE + (H - 2 * LE) * NEO
gop('ben', {'ben_cho_quan': (anh(hinh), neo_y / H)}, CANH, 'RGBA', 90, 2)
d = anh(den)
gop('ben_den', {'ben_cho_quan': (d.resize((W // 2, H // 2), 3), neo_y / H)}, CANH, 'RGB', 80, 1)
diem = lambda x, y: [round((x - W / 2) / 2, 1), round((y - neo_y) / 2, 1), round(CO / 2, 1)]
cho = [diem(x, y) for x, y, _ in lua]
json.dump({'ben_cho_quan': {'lua': cho, 'khoi': [[x, y - 8, 7.6] for x, y, _ in cho]}}, open(f'{CANH}/ben_diem.json', 'w'), separators=(',', ':'))
ghi(nho_lai(tranh, 420), GOC + 'assets/hinh/ben_cho_quan.webp', 88)
