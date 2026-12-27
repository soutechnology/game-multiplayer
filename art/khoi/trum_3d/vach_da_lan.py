"""Sơn hai vạch xanh quanh quả đá của Lăn Đá trong tệp 3D; game đổi chỗ xanh sang màu phe như áo lính.
python vach_da_lan.py assets/quan_3d/lan_da.glb   (chạy một lần sau khi xuất và gói gọn)"""
import io, json, struct, sys
import numpy as np
from PIL import Image

tep = sys.argv[1]
b = open(tep, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin_ = b[28 + n:]
KIEU = {5120: 'i1', 5121: 'u1', 5123: 'u2', 5125: 'u4', 5126: 'f4'}
RONG = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}


def doc(i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; w = RONG[a['type']]; kieu = np.dtype(KIEU[a['componentType']])
    buoc = v.get('byteStride', w * kieu.itemsize) // kieu.itemsize
    x = np.frombuffer(bin_, kieu, (a['count'] - 1) * buoc + w, v.get('byteOffset', 0) + a.get('byteOffset', 0))
    x = np.stack([x[k::buoc][:a['count']] for k in range(w)], 1)
    return x / np.iinfo(kieu).max if a.get('normalized') else x


xuong = [j['nodes'][k].get('name') for k in j['skins'][0]['joints']].index('da')
p = next(p for p in j['meshes'][0]['primitives'] if j['materials'][p['material']]['name'] == 'do')
at = p['attributes']
vt, uv, jn, wt = doc(at['POSITION']).astype('f8'), doc(at['TEXCOORD_0']).astype('f8'), doc(at['JOINTS_0']), doc(at['WEIGHTS_0'])
mat = doc(p['indices']).reshape(-1, 3)
cua_da = ((jn == xuong) * wt).sum(1) > .5
tam = (vt[cua_da].max(0) + vt[cua_da].min(0)) / 2
ban = (vt[cua_da].max(0) - vt[cua_da].min(0))[2] / 2
anh = j['materials'][p['material']]['pbrMetallicRoughness']['baseColorTexture']['index']
anh = j['textures'][anh]['extensions']['EXT_texture_webp']['source']
v = j['bufferViews'][j['images'][anh]['bufferView']]
im = np.array(Image.open(io.BytesIO(bin_[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])).convert('RGB')).astype('f4')
cao, rong = im.shape[:2]
son = np.zeros((cao, rong), bool)
for tg in mat[cua_da[mat].all(1)]:
    q = uv[tg] * [rong, cao] - .5
    x0, y0 = np.floor(q.min(0) - 1).astype(int); x1, y1 = np.ceil(q.max(0) + 1).astype(int)
    xs, ys = np.meshgrid(np.arange(max(0, x0), min(rong, x1 + 1)), np.arange(max(0, y0), min(cao, y1 + 1)))
    (ax, ay), (bx, by), (cx, cy) = q
    d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if abs(d) < 1e-9 or not xs.size:
        continue
    u = ((by - cy) * (xs - cx) + (cx - bx) * (ys - cy)) / d
    w = ((cy - ay) * (xs - cx) + (ax - cx) * (ys - cy)) / d
    trong = (u >= -.08) & (w >= -.08) & (1 - u - w >= -.08)
    lech = np.abs(u * vt[tg[0], 2] + w * vt[tg[1], 2] + (1 - u - w) * vt[tg[2], 2] - tam[2]) / ban   # dọc theo trục lăn
    o = trong & (lech > .22) & (lech < .46)
    son[ys[o], xs[o]] = True
sang = im.mean(-1, keepdims=True) / 255
im = np.where(son[..., None], np.clip(np.array([30, 60, 200], 'f4') * (.45 + sang * 1.1), 0, 255), im)
o = io.BytesIO(); Image.fromarray(im.round().astype('u1')).save(o, 'WEBP', quality=90, method=6)
print('đã sơn', int(son.sum()), 'điểm')

manh = [bin_[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]
manh[j['images'][anh]['bufferView']] = o.getvalue()
buf = bytearray()
for v, m in zip(j['bufferViews'], manh):
    while len(buf) % 4: buf.append(0)
    v.update(byteOffset=len(buf), byteLength=len(m)); buf += m
while len(buf) % 4: buf.append(0)
j['buffers'] = [dict(byteLength=len(buf))]
js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
open(tep, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(buf)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(buf), 0x004E4942) + buf)
