"""Gói cảnh bản đồ đêm vào game: python goi_ban_do.py <thư mục hình> <thư mục assets>
canh/ban_do@2x: hình dưới trăng, cờ bay từng khung. canh/ban_do_den@2x: riêng ánh sáng, nửa cỡ. canh/ban_do_diem.json: chỗ có lửa, khói, đèn, cờ, tính theo điểm bản đồ từ điểm neo."""
import sys, os, json, glob
import numpy as np
from PIL import Image
from goi_vat import hop, mep, PHE, khung_quan
from goi_dem import den_khung
from dong_goi import lop_mau
from xep import xep, be_rong
PX = 72  # điểm hình mỗi đơn vị nặn, hai điểm hình là một điểm bản đồ
NHO = {'nui_': 58, 'mo_': 60, 'co_bay': 80}
def nhuom_dem(a, m, mau):
    """Nhuộm màu phe: lấy độ sáng của khối, bỏ ánh lam của trăng, để năm màu đêm vẫn khác nhau rõ."""
    v = np.asarray(a).astype('f4'); k = np.asarray(m.convert('L').resize(a.size)).astype('f4')[..., None] / 255; s = v[..., :3] @ [.3, .59, .11]; c = np.array([mau >> 16, mau >> 8 & 255, mau & 255], 'f4'); t = np.clip(s[..., None] / 255 * 1.7, 0, 1.15) * c; return Image.fromarray(np.dstack([v[..., :3] * (1 - k) + t * k, v[..., 3]]).clip(0, 255).astype('u1'))
def xam(a, m):
    """Lớp nhuộm của cờ: chỉ còn độ sáng, game nhân với màu phe."""
    b = lop_mau(a, m); v = np.asarray(b).astype('f4'); s = np.clip(v[..., :3] @ [.3, .59, .11] * 1.7, 0, 255); return Image.fromarray(np.dstack([s, s, s, v[..., 3]]).astype('u1'))
def tam(ten, hinh, ra, che, q, ti_le):
    b = {k: (hop(i) if che == 'RGBA' else den_khung(i)) for k, (i, _) in hinh.items()}; cd = {k: (x[2] - x[0], x[3] - x[1]) for k, x in b.items()}; W = be_rong(cd, 2048); vt, H = xep(cd, W); assert H <= 4096, H; A = Image.new(che, (W, H)); f = {}
    for k, (i, neo) in hinh.items(): (x, y), (w, h) = vt[k], cd[k]; A.paste(i.crop(b[k]), (x, y)); f[k] = {'frame': {'x': x, 'y': y, 'w': w, 'h': h}, 'rotated': False, 'trimmed': True, 'spriteSourceSize': {'x': b[k][0], 'y': b[k][1], 'w': w, 'h': h}, 'sourceSize': {'w': i.width, 'h': i.height}, 'anchor': {'x': .5, 'y': neo}}
    A.save(f'{ra}/{ten}@2x.webp', quality=q, method=6, **({'alpha_quality': 92} if che == 'RGBA' else {})); json.dump({'frames': f, 'meta': {'image': f'{ten}@2x.webp', 'format': 'RGBA8888', 'size': {'w': W, 'h': H}, 'scale': str(ti_le)}}, open(f'{ra}/{ten}@2x.json', 'w'), separators=(',', ':')); print(ten, W, H, os.path.getsize(f'{ra}/{ten}@2x.webp') // 1024, 'KB')
def main(vao, ra):
    hinh, den, diem = {}, {}, {}; R = f'{ra}/canh'; os.makedirs(R, exist_ok=True)
    for j in sorted(glob.glob(f'{vao}/*.json')):
        t = os.path.basename(j)[:-5]; s = json.load(open(j)); a = Image.open(f'{vao}/{t}.png').convert('RGBA'); m = Image.open(f'{vao}/{t}_mau.png'); k = {'mo_da_0': 'mo_da', 'mo_quang_0': 'mo_quang'}.get(t, t); px = next((v for p, v in NHO.items() if k.startswith(p)), PX); px = min(px, s['o'] / s['khung']); w = max(8, round(s['khung'] * px / 4) * 4); co = lambda i: i.resize((w, w), 3); bp = s['khung'] * px / 2
        if k.startswith('co_bay'): hinh[k] = (co(a), s['neo']); hinh[k + '_mau'] = (co(xam(a, m)), s['neo']); continue
        a = mep(a, .12)
        if k.startswith('bai_ca'): v = np.asarray(a).astype('f4'); v[..., :3] *= 1.7; v[..., 3] *= 1.25; a = Image.fromarray(v.clip(0, 255).astype('u1'))  # cá dưới nước tối nên sáng hơn
        for p, c in PHE.items() if k == 'doan_hang' else [(None, PHE.get(k[6:-2]) if k.startswith('thanh_') else 0xd8c49a)]: hinh[f'{k}_{p}' if p else k] = (co(nhuom_dem(a, m, c)), s['neo'])
        if os.path.exists(f'{vao}/{t}_den.png'): den[k] = (Image.open(f'{vao}/{t}_den.png').convert('RGB').resize((w // 2, w // 2), 3), s['neo'])
        d = {q: [[round(x * bp, 1), round(y * bp, 1), round(c * bp, 1)] for x, y, c in s[q]] for q in ('lua', 'khoi', 'sang', 'co') if q in s}
        if d and not k.startswith(('ron', 'day', 'bien')): diem[k] = d
    for k in ('cua_dat', 'thu_gio'): hinh[k] = (khung_quan(ra, k, f'{k}_dung_dn_00')[0], json.load(open(f'{ra}/quan_khoi/{k}@2x.json'))['frames'][f'{k}_dung_dn_00']['anchor']['y'])
    tam('ban_do', hinh, R, 'RGBA', 88, 2); tam('ban_do_den', den, R, 'RGB', 80, 1); json.dump(diem, open(f'{R}/ban_do_diem.json', 'w'), separators=(',', ':'))
if __name__ == '__main__': main(*sys.argv[1:])
