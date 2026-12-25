"""Bóng đổ dài bị ô hình cắt ngang thì lộ một đường thẳng trên đất. Tệp này cho hình mờ dần ở sát mép ô.
python mo_mep.py ../../assets/quan_khoi <mã>…     không ghi mã thì xét tất cả, chỉ sửa gói nào có hình chạm mép"""
import glob, json, os, sys
import numpy as np
from PIL import Image

RONG = 16


def sua(tep):
    d = json.load(open(tep)); anh = os.path.join(os.path.dirname(tep), d['meta']['image'])
    A = np.asarray(Image.open(anh).convert('RGBA')).copy(); cham = 0
    for f in d['frames'].values():
        k, o, s = f['frame'], f['spriteSourceSize'], f['sourceSize']; v = A[k['y']:k['y'] + k['h'], k['x']:k['x'] + k['w']]
        x, y = np.arange(k['w']) + o['x'], np.arange(k['h']) + o['y']
        gan = np.minimum(np.minimum(x, s['w'] - 1 - x)[None], np.minimum(y, s['h'] - 1 - y)[:, None])
        if not (v[..., 3][gan <= 1] > 14).any(): continue
        toi = v[..., :3].max(-1) < 70  # chỉ làm mờ bóng, giữ nguyên thân
        v[..., 3] = np.where(toi, v[..., 3] * np.clip(gan / RONG, 0, 1), v[..., 3]).astype('u1'); cham += 1
    if cham: Image.fromarray(A).save(anh, quality=92, alpha_quality=95, method=5); print(os.path.basename(anh), cham, 'khung')


if __name__ == '__main__':
    for t in sorted(glob.glob(f'{sys.argv[1]}/*@2x.json')):
        ma = os.path.basename(t)[:-8]
        if not ma.endswith('_mau') and t and json.load(open(t))['meta']['image'].endswith('.webp') and (len(sys.argv) < 3 or ma in sys.argv[2:]): sua(t)
