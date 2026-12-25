"""Đưa hình đêm vào game: python goi_dem.py <nha|trai|ban_do> <thư mục hình> <thư mục assets> [thư mục hình nhà]
Mỗi nhà ba tệp: hình, lớp màu phe, và _den là ánh lửa cộng thêm (nửa cỡ). trai gộp trai@2x (cây trong trại, cờ bay). ban_do gộp ban_do@2x và ban_do_den@2x, cần thêm thư mục hình nhà."""
import sys, os, json, glob
import numpy as np
from PIL import Image, ImageChops
from goi_vat import hop, mep, ghi, nhuom, PHE, TRAI, BAI, khung_quan
from dong_goi import lop_mau
from xep import xep, be_rong
def den_khung(d):  # khung ôm phần có ánh lửa
    return Image.fromarray((np.asarray(d).max(-1) > 5).astype('u1') * 255).getbbox() or (0, 0, 2, 2)
def nha(vao, ra):
    R = f'{ra}/cong_trinh'; os.makedirs(R, exist_ok=True); tep = f'{R}/cong_trinh.json'; M = {}
    for j in sorted(glob.glob(f'{vao}/*.json')):
        k = os.path.basename(j)[:-5]; s = json.load(open(j)); o = s['o']; a = mep(Image.open(f'{vao}/{k}.png').convert('RGBA'), .12); m = lop_mau(a, Image.open(f'{vao}/{k}_mau.png')); d = Image.open(f'{vao}/{k}_den.png').convert('RGB'); b = hop(a); ghi(a.crop(b), f'{R}/{k}.webp'); co = hop(m, 20); mau = co[2] - co[0] > 4
        if mau: ghi(m.crop(b), f'{R}/{k}_mau.webp')
        n = d.width / o; c = den_khung(d); d.crop(c).save(f'{R}/{k}_den.webp', quality=82, method=6)
        doi = lambda ds: [[round(x * o + o / 2 - b[0], 1), round(y * o + s['neo'] * o - b[1], 1), round(c_ * o, 1)] for x, y, c_ in ds]
        M[k] = {'px': round(o / s['khung'], 2), 'w': b[2] - b[0], 'h': b[3] - b[1], 'x': round(o / 2 - b[0], 1), 'y': round(s['neo'] * o - b[1], 1), 'mau': mau, 'den': [round(c[0] / n - b[0], 1), round(c[1] / n - b[1], 1), round(1 / n, 3)], **{q: doi(s[q]) for q in ('lua', 'khoi', 'sang', 'co') if q in s}}
    for k in {x[:-2] for x in M}:  # hình nhỏ cho cửa sổ: đủ lửa, cờ màu son, không bóng
        c = max(i for i in (1, 2, 3) if f'{k}_{i}' in M); a = Image.open(f'{vao}/{k}_{c}.png').convert('RGBA'); v = np.asarray(a).copy(); al = v[..., 3] >= 235; d = np.asarray(Image.open(f'{vao}/{k}_{c}_den.png').convert('RGB').resize(a.size, 3)).astype(int); mk = np.asarray(Image.open(f'{vao}/{k}_{c}_mau.png').convert('L'))[..., None] / 255.; rgb = v[..., :3] * (1 - mk) + v[..., :3] * mk * np.array([196, 66, 44]) / 255; rgb = np.clip(rgb * 1.15 + d, 0, 255); q = Image.fromarray(np.dstack([rgb, np.where(al, 255, 0)]).astype('u1')); al2 = Image.fromarray((al * 255).astype('u1')); q.putalpha(al2); q = q.crop(hop(q, 200)); q.thumbnail((288, 288), 3); ghi(q, f'{R}/icon_{k}.webp')
    json.dump(dict(sorted(M.items())), open(tep, 'w'), separators=(',', ':')); print(len(M))
def tam(ten, hinh, ra, che='RGBA', q=90):
    b = {k: (hop(i) if che == 'RGBA' else den_khung(i)) for k, (i, _) in hinh.items()}; cd = {k: (x[2] - x[0], x[3] - x[1]) for k, x in b.items()}; W = be_rong(cd, 2048); vt, H = xep(cd, W); A = Image.new(che, (W, H)); f = {}
    for k, (i, neo) in hinh.items(): (x, y), (w, h) = vt[k], cd[k]; A.paste(i.crop(b[k]), (x, y)); f[k] = {'frame': {'x': x, 'y': y, 'w': w, 'h': h}, 'rotated': False, 'trimmed': True, 'spriteSourceSize': {'x': b[k][0], 'y': b[k][1], 'w': w, 'h': h}, 'sourceSize': {'w': i.width, 'h': i.height}, 'anchor': {'x': .5, 'y': neo}}
    A.save(f'{ra}/{ten}@2x.webp', quality=q, method=6, **({'alpha_quality': 92} if che == 'RGBA' else {})); json.dump({'frames': f, 'meta': {'image': f'{ten}@2x.webp', 'format': 'RGBA8888', 'size': {'w': W, 'h': H}, 'scale': '2'}}, open(f'{ra}/{ten}@2x.json', 'w'), separators=(',', ':')); print(ten, W, H)
def trai(vao, ra):
    lon = {}; R = f'{ra}/canh'; os.makedirs(R, exist_ok=True)
    for j in sorted(glob.glob(f'{vao}/*.json')):
        k = os.path.basename(j)[:-5]; neo = json.load(open(j))['neo']; a = Image.open(f'{vao}/{k}.png').convert('RGBA')
        if k.startswith('co_bay'): lon[k] = (a, neo); lon[k + '_mau'] = (lop_mau(a, Image.open(f'{vao}/{k}_mau.png')), neo)
        elif k.startswith(TRAI): lon[k] = (mep(a, .12), neo)
    tam('trai', lon, R)
def ban_do(vao, ra, nha_, px_bd=72):
    nho, den = {}, {}; R = f'{ra}/canh'; os.makedirs(R, exist_ok=True)
    def them(k, thu, ten, px, phe=None):
        s = json.load(open(f'{thu}/{ten}.json')); a = mep(Image.open(f'{thu}/{ten}.png').convert('RGBA'), .12); f = f'{thu}/{ten}_mau.png'; a = nhuom(a, f, phe) if phe else a; w = max(8, round(s['khung'] * min(px, s['o'] / s['khung']) / 2) * 2); nho[k] = (a.resize((w, w), 3), s['neo'])
        if os.path.exists(f'{thu}/{ten}_den.png'): den[k] = (Image.open(f'{thu}/{ten}_den.png').convert('RGB').resize((w, w), 3), s['neo'])
    for j in sorted(glob.glob(f'{vao}/*.json')):
        k = os.path.basename(j)[:-5]; 
        if k.startswith('co_bay'): continue
        if k == 'doan_hang': [them(f'{k}_{p}', vao, k, px_bd, c) for p, c in PHE.items()]
        else: them(k, vao, k, px_bd, PHE[k[6:-2]] if k.startswith('thanh_') else None)
    for k, n in BAI.items(): them(k, nha_, f'{n}_1', 44, 0xc4422c); them(k + '_lon', nha_, f'{n}_3', 44, 0xc4422c)
    for k in ('cua_dat', 'thu_gio'): S = khung_quan(ra, k, f'{k}_dung_dn_00')[0]; nho[k] = (S, json.load(open(f'{ra}/quan_khoi/{k}@2x.json'))['frames'][f'{k}_dung_dn_00']['anchor']['y'])
    tam('ban_do', nho, R); tam('ban_do_den', den, R, 'RGB', 84)
if __name__ == '__main__': {'nha': nha, 'trai': trai, 'ban_do': ban_do}[sys.argv[1]](*sys.argv[2:])
