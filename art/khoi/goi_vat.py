"""Đưa hình đã chụp vào game: python goi_vat.py <nhà|canh|icon> <thư mục hình> <thư mục assets>
nha: mỗi nhà một tệp, kèm lớp màu phe và số đo trong cong_trinh.json. canh: hai tấm gộp, cỡ trại và cỡ bản đồ. icon: icon_<mã>.webp."""
import sys, os, json, glob
import numpy as np
from PIL import Image, ImageChops
from xep import xep, be_rong
from dong_goi import lop_mau
SON = (196, 66, 44)
hop = lambda im, n=6: im.getchannel('A').point(lambda v: 255 * (v > n)).getbbox() or (0, 0, 1, 1)
def ghi(im, f, q=90): im.save(f, quality=q, method=6, alpha_quality=92, exact=False)
def nha(vao, ra):
    os.makedirs(f'{ra}/cong_trinh', exist_ok=True); tep = f'{ra}/cong_trinh/cong_trinh.json'; M = json.load(open(tep)) if os.path.exists(tep) else {}
    for j in sorted(glob.glob(f'{vao}/*.json')):
        k = os.path.basename(j)[:-5]; s = json.load(open(j)); a = Image.open(j[:-5] + '.png').convert('RGBA'); m = lop_mau(a, Image.open(j[:-5] + '_mau.png'))
        if k.endswith('_lua'):  # hình cho cửa sổ: bỏ bóng xa, nhuộm sẵn màu son
            v = np.asarray(a).copy(); v[(v[..., 3] < 190)] = 0; a = Image.fromarray(v); t = ImageChops.multiply(m.convert('RGB'), Image.new('RGB', m.size, SON)); a.paste(t, (0, 0), m.getchannel('A')); b = hop(a, 200); a = a.crop(b); a.thumbnail((288, 288), 3); ghi(a, f'{ra}/cong_trinh/icon_{k[:-6]}.webp'); continue
        o = s['o']; a, m = a.resize((o, o), 3), m.resize((o, o), 3); b = hop(a); ghi(a.crop(b), f'{ra}/cong_trinh/{k}.webp'); co = hop(m, 20); mau = co[2] - co[0] > 4
        if mau: ghi(m.crop(b), f'{ra}/cong_trinh/{k}_mau.webp')
        doi = lambda ds: [[round(x * o + o / 2 - b[0], 1), round(y * o + s['neo'] * o - b[1], 1), round(c * o, 1)] for x, y, c in ds]
        M[k] = {'px': round(o / s['khung'], 2), 'w': b[2] - b[0], 'h': b[3] - b[1], 'x': round(o / 2 - b[0], 1), 'y': round(s['neo'] * o - b[1], 1), 'mau': mau, **{q: doi(s[q]) for q in ('lua', 'khoi', 'sang') if q in s}}
    json.dump(dict(sorted(M.items())), open(tep, 'w'), separators=(',', ':')); print(len(M))
def tam(ten, hinh, ra):
    b = {k: hop(i) for k, (i, _) in hinh.items()}; cd = {k: (x[2] - x[0], x[3] - x[1]) for k, x in b.items()}; W = be_rong(cd, 2048); vt, H = xep(cd, W); A = Image.new('RGBA', (W, H)); f = {}
    for k, (i, neo) in hinh.items(): (x, y), (w, h) = vt[k], cd[k]; A.paste(i.crop(b[k]), (x, y)); f[k] = {'frame': {'x': x, 'y': y, 'w': w, 'h': h}, 'rotated': False, 'trimmed': True, 'spriteSourceSize': {'x': b[k][0], 'y': b[k][1], 'w': w, 'h': h}, 'sourceSize': {'w': i.width, 'h': i.height}, 'anchor': {'x': .5, 'y': neo}}
    ghi(A, f'{ra}/{ten}@2x.webp'); json.dump({'frames': f, 'meta': {'image': f'{ten}@2x.webp', 'format': 'RGBA8888', 'size': {'w': W, 'h': H}, 'scale': '2'}}, open(f'{ra}/{ten}@2x.json', 'w'), separators=(',', ':')); print(ten, W, H)
TRAI = ('cay_', 'bui_', 'da_1', 'da_3', 'co_1', 'co_3', 'goc_cay')
def canh_(vao, ra):
    lon, nho = {}, {}; os.makedirs(f'{ra}/canh', exist_ok=True)
    for j in sorted(glob.glob(f'{vao}/*.json')):
        k = os.path.basename(j)[:-5]; s = json.load(open(j)); a = Image.open(j[:-5] + '.png').convert('RGBA'); px = s['o'] / s['khung']
        if k.startswith(TRAI): lon[k] = (a.resize((s['o'],) * 2, 3), s['neo'])
        o = max(8, round(s['khung'] * min(px, 60) / 2) * 2); nho[k] = (a.resize((o, o), 3), s['neo'])
    tam('trai', lon, f'{ra}/canh'); tam('ban_do', nho, f'{ra}/canh')
def icon(vao, ra):
    for f in sorted(glob.glob(f'{vao}/*.png')):
        a = Image.open(f).convert('RGBA'); a = a.crop(hop(a, 12)); a.thumbnail((116, 116), 3); o = Image.new('RGBA', (120, 120)); o.paste(a, ((120 - a.width) // 2, (120 - a.height) // 2)); ghi(o, f'{ra}/bieu_tuong/{os.path.basename(f)[:-4]}.webp', 92)
if __name__ == '__main__': {'nha': nha, 'canh': canh_, 'icon': lambda v, r: (os.makedirs(f'{r}/bieu_tuong', exist_ok=True), icon(v, r))}[sys.argv[1]](sys.argv[2], sys.argv[3])
