"""Đóng gói ba chiếc thuyền trên bản đồ (assets/quan_khoi) từ tranh FLUX đủ năm hướng, đã tách nền.
python art/flux/goi_thuyen.py <thư mục tranh đã tách nền> [mã thuyền…]
Ba hướng bên trái là ảnh lật của ba hướng bên phải. Động tác là tranh nhấp nhô, chồm tới và chìm xuống, vì thuyền không cần dựng 3D.
Chỗ vải xanh lam được tách thành lớp `_mau` để game phủ màu phe."""
import json
import math
import sys
from pathlib import Path
import numpy as np
from PIL import Image

VAO, RA = Path(sys.argv[1]), Path(__file__).resolve().parents[2] / 'assets/quan_khoi'
O, NEO, TAM = 256, (0.5, 0.5634), (128, 134)   # khung, chỗ neo như gói cũ, tâm chiếc thuyền trong khung
RONG = 196   # bề ngang hình nhìn ngang, điểm ảnh trong khung 2x
HUONG = {'n': '_xuong', 'dn': '', 'd': '_ngang', 'db': '_cheo_len', 'b': '_len'}
TRAI = {'tn': 'dn', 't': 'd', 'tb': 'db'}
TOI = {'n': (0, 1), 'dn': (.8, .6), 'd': (1, 0), 'db': (.8, -.6), 'b': (0, -1), 'tn': (-.8, .6), 't': (-1, 0), 'tb': (-.8, -.6)}


def cat(tep):
    im = Image.open(tep).convert('RGBA')
    return im.crop(im.getchannel('A').point(lambda a: 255 * (a > 40)).getbbox())


def lop_mau(im):
    """Chỗ xanh lam thành lớp xám sáng, nhân với màu phe thì ra vải màu phe."""
    h, s, v = (np.asarray(k, 'f4') / 255 for k in im.convert('RGB').convert('HSV').split())
    he = np.clip((h * 360 - 180) / 15, 0, 1) * np.clip((250 - h * 360) / 15, 0, 1) * np.clip((s - .3) / .15, 0, 1) * (v > .22)
    sang = (np.clip(v * 1.45, 0, 1) * 255).astype('u1')
    alpha = (he * np.asarray(im.getchannel('A'), 'f4')).astype('u1')
    return Image.merge('RGBA', [Image.fromarray(sang)] * 3 + [Image.fromarray(alpha)])


def khung(im, huong, dong, i):
    """Một khung hình: đặt chiếc thuyền vào ô rồi xê dịch theo động tác."""
    dx = dy = xoay = 0.0
    mo = 1.0
    if dong == 'dung':
        dy = -1.5 * math.sin(math.pi * i / 4 * 2) - .5
    elif dong == 'di':
        dy, xoay = -2.5 * math.sin(2 * math.pi * i / 8), 1.4 * math.sin(2 * math.pi * i / 8 + 1.2)
    elif dong == 'danh':
        toi = (0, -3, -5, 4, 10, 7, 3, 0)[i]
        dx, dy = TOI[huong][0] * toi, TOI[huong][1] * toi * .6
    else:
        dy, xoay, mo = i * 9.0, i * 3.0, 1 - i * .14
    o = Image.new('RGBA', (O, O))
    o.paste(im, (TAM[0] - im.width // 2, TAM[1] - im.height // 2))
    if xoay or dx or dy:
        o = o.rotate(xoay, Image.BICUBIC, center=TAM, translate=(round(dx), round(dy)))
    a = np.array(o)
    if dong == 'guc':
        nuoc = TAM[1] + im.height // 2 - 2   # phần chìm dưới mặt nước thì mất
        a[nuoc:, :, 3] = 0
        a[..., 3] = (a[..., 3] * mo).astype('u1')
    return Image.fromarray(a)


def dong_goi(ten, anh):
    """Xếp các khung đã cắt viền vào một tấm, ghi kèm .json cho PixiJS."""
    cat_ = {k: (v, v.getchannel('A').point(lambda a: 255 * (a > 8)).getbbox() or (0, 0, 1, 1)) for k, v in anh.items()}
    cho, x, y, hang, rong = {}, 1, 1, 0, 2048
    for k, (_, b) in sorted(cat_.items(), key=lambda kv: kv[1][1][1] - kv[1][1][3]):
        w, h = b[2] - b[0], b[3] - b[1]
        if x + w + 1 > rong:
            x, y, hang = 1, y + hang + 1, 0
        cho[k] = (x, y)
        x, hang = x + w + 1, max(hang, h)
    tam = Image.new('RGBA', (rong, y + hang + 1))
    frames, dong = {}, {}
    for k, (v, b) in cat_.items():
        w, h = b[2] - b[0], b[3] - b[1]
        tam.paste(v.crop(b), cho[k])
        frames[k] = {'frame': {'x': cho[k][0], 'y': cho[k][1], 'w': w, 'h': h}, 'rotated': False, 'trimmed': True,
                     'spriteSourceSize': {'x': b[0], 'y': b[1], 'w': w, 'h': h}, 'sourceSize': {'w': O, 'h': O}, 'anchor': {'x': NEO[0], 'y': NEO[1]}}
        goc = k.removesuffix('_mau')
        dong.setdefault(goc.rsplit('_', 1)[0] + ('_mau' if k.endswith('_mau') else ''), []).append(k)
    tam.save(RA / f'{ten}@2x.webp', quality=86, alpha_quality=92, method=4)
    meta = {'app': 'trieu-rut', 'image': f'{ten}@2x.webp', 'format': 'RGBA8888', 'size': {'w': tam.width, 'h': tam.height}, 'scale': '2'}
    (RA / f'{ten}@2x.json').write_text(json.dumps({'frames': frames, 'animations': dong, 'meta': meta}, separators=(',', ':')))


for ma in sys.argv[2:] or ('thuyen_khoet', 'be_lao', 'be_huc'):
    tranh = {h: cat(VAO / f'{ma}{duoi}.png') for h, duoi in HUONG.items()}
    he = RONG / tranh['d'].width
    tranh = {h: im.resize((round(im.width * he), round(im.height * he)), Image.LANCZOS) for h, im in tranh.items()}
    for h, goc in TRAI.items():
        tranh[h] = tranh[goc].transpose(Image.FLIP_LEFT_RIGHT)
    for phia, huongs in (('', tuple(HUONG)), ('_trai', tuple(TRAI))):
        than, mau = {}, {}
        for h in huongs:
            lop = lop_mau(tranh[h])
            for dong, so in (('dung', 4), ('di', 8), ('danh', 8), ('guc', 6)):
                for i in range(so):
                    ten = f'{ma}_{dong}_{h}_{i:02d}'
                    than[ten] = khung(tranh[h], h, dong, i)
                    mau[f'{ten}_mau'] = khung(lop, h, dong, i)
        dong_goi(f'{ma}{phia}', than)
        dong_goi(f'{ma}_mau{phia}' if phia == '' else f'{ma}_trai_mau', mau)
    print(ma, {h: im.size for h, im in tranh.items() if h in HUONG})
