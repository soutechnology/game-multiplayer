"""Ghi gọn tệp lính 3D: pháp tuyến 1 byte, uv 2 byte, trọng số 1 byte. Mắt không thấy khác, tệp nhỏ đi gần một nửa.
python goi_gon.py tệp.glb..."""
import json, struct, sys
import numpy as np

KIEU = {5120: 'i1', 5121: 'u1', 5123: 'u2', 5125: 'u4', 5126: 'f4'}
RONG = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
GON = {'NORMAL': (5120, 127), 'TEXCOORD_0': (5123, 65535), 'WEIGHTS_0': (5121, 255)}

def goi(tep):
    b = open(tep, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin_ = b[28 + n:]
    doi = {}
    for m in j['meshes']:
        for p in m['primitives']:
            for ten, i in p['attributes'].items():
                if ten in GON and j['accessors'][i]['componentType'] == 5126: doi[i] = ten
    manh = {i: bin_[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for i, v in enumerate(j['bufferViews'])}
    for i, ten in doi.items():
        a = j['accessors'][i]; w = RONG[a['type']]; tu = a.get('byteOffset', 0); vi = a['bufferView']
        assert 'byteStride' not in j['bufferViews'][vi]
        x = np.frombuffer(manh[vi], 'f4', a['count'] * w, tu).reshape(-1, w)
        if ten == 'TEXCOORD_0' and (x.min() < 0 or x.max() > 1): continue
        kieu, he = GON[ten]
        q = np.rint(x * he).astype(KIEU[kieu])
        le = (-q.shape[1] * q.itemsize) % 4
        moi = np.zeros((len(q), q.shape[1] * q.itemsize + le), 'u1'); moi[:, :q.shape[1] * q.itemsize] = q.view('u1').reshape(len(q), -1)
        a.update(bufferView=len(j['bufferViews']), byteOffset=0, componentType=kieu, normalized=True); a.pop('min', None); a.pop('max', None)
        v = dict(buffer=0, byteLength=moi.size, target=34962)
        if le: v['byteStride'] = moi.shape[1]
        manh[len(j['bufferViews'])] = moi.tobytes(); j['bufferViews'].append(v)
    dung = sorted({a['bufferView'] for a in j['accessors']} | {im['bufferView'] for im in j['images']})
    moi_so = {cu: k for k, cu in enumerate(dung)}
    buf = bytearray(); views = []
    for cu in dung:
        while len(buf) % 4: buf.append(0)
        v = dict(j['bufferViews'][cu], byteOffset=len(buf), byteLength=len(manh[cu])); views.append(v); buf += manh[cu]
    for a in j['accessors']: a['bufferView'] = moi_so[a['bufferView']]
    for im in j['images']: im['bufferView'] = moi_so[im['bufferView']]
    while len(buf) % 4: buf.append(0)
    j['bufferViews'] = views; j['buffers'] = [dict(byteLength=len(buf))]
    s = json.dumps(j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4)
    open(tep, 'wb').write(struct.pack('<III', 0x46546c67, 2, 28 + len(s) + len(buf)) + struct.pack('<II', len(s), 0x4e4f534a) + s + struct.pack('<II', len(buf), 0x4e4942) + bytes(buf))
    print(tep, len(b) // 1024, '->', (28 + len(s) + len(buf)) // 1024, 'KB')

for tep in sys.argv[1:]: goi(tep)
