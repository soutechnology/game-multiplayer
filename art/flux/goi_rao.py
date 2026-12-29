"""Đóng gói tường bao trại: python goi_rao.py <thư mục tranh rao_* đã tách nền> <thư mục assets>
Mỗi cấp bốn tranh: đoạn ngang (doan), đoạn chạy dọc (doc), tháp góc (thap) và cổng (cong).
Cổng là hình của nhà `tuong` trong cong_trinh, ba tranh còn lại nằm ở canh/ để client tự xếp quanh khu đất. Chạy sau dua_vao.py."""
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
vao, ra = sys.argv[1:]
PX = 1.17  # điểm ảnh trên một đơn vị cảnh, một ô là 100 đơn vị
TRANG = np.array([.66, .74, .90])  # ánh trăng, như nhà trong trại
# Theo cấp 1, 2, 3: bề cao đoạn ngang, bề ngang đoạn dọc, tháp, cổng (đơn vị cảnh)
CO = [(130, 100, 170, 450), (160, 120, 210, 570), (195, 140, 250, 650)]
# Chỗ lửa bập bùng trên tranh cổng, tính theo phần của hình đã cắt sát
# Phần bề ngang giữ lại của tranh cổng: bỏ đoạn tường vẽ kèm hai bên, để đoạn tường thật của game nối thẳng vào cổng
GIU = [(.14, .86), (.08, .92), (.14, .855)]
LUA = [[], [], [(.27, .76), (.73, .75)]]
def mo(ten):
    v = np.asarray(Image.open(f'{vao}/{ten}.png').convert('RGBA')).copy(); lon, n = nd.label(v[..., 3] > 40)
    if n > 1: S = nd.sum(np.ones_like(lon), lon, range(1, n + 1)); v[..., 3] *= np.isin(lon, [i + 1 for i, s in enumerate(S) if s > S.max() * .02] + [0])  # bỏ mảnh vụn còn sót
    y, x = np.nonzero(v[..., 3] > 40); return Image.fromarray(v[y.min():y.max() + 1, x.min():x.max() + 1])
def co(i, w=None, h=None):
    w = w or round(i.width * h / i.height); h = h or round(i.height * w / i.width)
    return i.convert('RGBa').resize((round(w), round(h)), 3).convert('RGBA')
def dem(i):
    v = np.asarray(i).astype('f4'); v[..., :3] *= TRANG; return Image.fromarray(v.round().astype('u1'))
def doc_lien(i, rong):
    """Khúc giữa của đoạn dọc: nắn từng hàng cho thẳng, rồi hoà hai đầu để lặp được."""
    v = np.asarray(i); h = v.shape[0]; hang = []
    for r in v[int(h * .25):int(h * .65)]:
        x = np.flatnonzero(r[:, 3] > 128); hang.append(np.asarray(Image.fromarray(r[None, x[0]:x[-1] + 1]).resize((round(rong), 1), 2))[0])
    g = co(Image.fromarray(np.stack(hang)), round(rong), round(len(hang) * rong / np.median([(r[:, 3] > 128).sum() for r in v[int(h * .25):int(h * .65)]]))); a = np.asarray(g).astype('f4'); k = len(a) // 5; t = np.linspace(0, 1, k)[:, None, None]; a[:k] = a[:k] * t + a[-k:] * (1 - t); return Image.fromarray(a[:-k].round().astype('u1'))
def ghi(i, f): i.save(f'{ra}/{f}.webp', quality=88, method=6, alpha_quality=80)
M = json.load(open(f'{ra}/cong_trinh/cong_trinh.json'))
for c, (cao, doc, thap, cong) in enumerate(CO, 1):
    ghi(dem(co(mo(f'rao_doan_{c}'), h=cao * PX)), f'canh/rao_{c}_doan')
    ghi(dem(doc_lien(mo(f'rao_doc_{c}'), doc * PX)), f'canh/rao_{c}_doc')
    ghi(dem(co(mo(f'rao_thap_{c}'), w=thap * PX)), f'canh/rao_{c}_thap')
    v = mo(f'rao_cong_{c}'); a, b = GIU[c - 1]; v = v.crop((round(v.width * a), 0, round(v.width * b), v.height)); v = v.crop(v.getbbox()); g = co(v, w=cong * (b - a) * PX); ghi(dem(g), f'cong_trinh/tuong_{c}')
    M[f'tuong_{c}'] = {'px': round(100 * PX, 2), 'w': g.width, 'h': g.height, 'x': g.width / 2, 'y': round(g.height * .93, 1), 'mau': False, 'lua': [[round(x * g.width, 1), round(y * g.height, 1), 30.0] for x, y in LUA[c - 1]]}
    if c == 2: ghi(co(v, w=288), 'cong_trinh/icon_tuong')
json.dump(M, open(f'{ra}/cong_trinh/cong_trinh.json', 'w'), separators=(',', ':'))
