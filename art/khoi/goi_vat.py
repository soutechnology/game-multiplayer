"""Đưa hình đã chụp vào game: python goi_vat.py <nhà|canh|icon> <thư mục hình> <thư mục assets>
nha: mỗi nhà một tệp, kèm lớp màu phe và số đo trong cong_trinh.json. canh: hai tấm gộp, cỡ trại và cỡ bản đồ, thêm thư mục hình nhà ở cuối lệnh. icon: icon_<mã>.webp."""
import sys, os, json, glob
import numpy as np
from PIL import Image, ImageChops
from xep import xep, be_rong
from dong_goi import lop_mau
SON = (196, 66, 44)
hop = lambda im, n=6: im.getchannel('A').point(lambda v: 255 * (v > n)).getbbox() or (0, 0, 1, 1)
def mep(im, le=.2):
    """Bóng đổ dài quá khung thì tan dần trước khi chạm mép, không bị cắt thẳng. Phần vật đặc giữ nguyên."""
    v = np.asarray(im).copy(); h, w = v.shape[:2]; m = lambda n: np.clip(np.minimum(np.arange(n), n - 1 - np.arange(n)) / (n * le), 0, 1); k = np.minimum(m(h)[:, None], m(w)[None]); k = k * k * (3 - 2 * k); bong = (v[..., 3] < 205) & (v[..., :3].max(-1) < 70); v[..., 3] = np.where(bong, v[..., 3] * k * .85, v[..., 3]); return Image.fromarray(v)
def ghi(im, f, q=90): im.save(f, quality=q, method=6, alpha_quality=92, exact=False)
def nha(vao, ra):
    os.makedirs(f'{ra}/cong_trinh', exist_ok=True); tep = f'{ra}/cong_trinh/cong_trinh.json'; M = json.load(open(tep)) if os.path.exists(tep) else {}
    for j in sorted(glob.glob(f'{vao}/*.json')):
        k = os.path.basename(j)[:-5]; s = json.load(open(j)); a = mep(Image.open(j[:-5] + '.png').convert('RGBA')); m = lop_mau(a, Image.open(j[:-5] + '_mau.png'))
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
PHE = {'lam_uoc': 0x3fa065, 'thach_tran': 0x7d5fc7, 'hai_dang': 0x2b8fd0, 'ky_nguyen': 0xdd4668, 'sa_lu': 0xe0a01f}
BAI = {'mo_luong': 'ruong', 'mo_go': 'xuong_go', 'mo_da': 'mo_da', 'mo_quang': 'mo_quang'}  # bãi trên bản đồ dùng lại hình bãi trong trại
def nhuom(a, f, mau):
    if not os.path.exists(f): return a
    m = lop_mau(a, Image.open(f)); a = a.copy(); a.paste(ImageChops.multiply(m.convert('RGB'), Image.new('RGB', m.size, (mau >> 16, mau >> 8 & 255, mau & 255))), (0, 0), m.getchannel('A')); return a
def canh_(vao, ra, nha_=None, px_bd=72):
    lon, nho = {}, {}; os.makedirs(f'{ra}/canh', exist_ok=True); co = lambda a, s, px: a.resize((max(8, round(s['khung'] * px / 2) * 2),) * 2, 3)
    for j in sorted(glob.glob(f'{vao}/*.json')):
        k = os.path.basename(j)[:-5]; s = json.load(open(j)); a = mep(Image.open(j[:-5] + '.png').convert('RGBA')); px = s['o'] / s['khung']; f = j[:-5] + '_mau.png'
        if k.startswith(TRAI): lon[k] = (a.resize((s['o'],) * 2, 3), s['neo'])
        if k == 'doan_hang':
            for p, c in PHE.items(): nho[f'{k}_{p}'] = (co(nhuom(a, f, c), s, min(px, px_bd)), s['neo'])
        else: nho[k] = (co(nhuom(a, f, PHE[k[6:-2]]) if k.startswith('thanh_') else a, s, min(px, px_bd)), s['neo'])
    for k, n in BAI.items():
        for c, t in ((1, k), (3, k + '_lon')): s = json.load(open(f'{nha_}/{n}_{c}.json')); nho[t] = (co(nhuom(Image.open(f'{nha_}/{n}_{c}.png').convert('RGBA'), f'{nha_}/{n}_{c}_mau.png', 0xc4422c), s, 44), s['neo'])
    for k in ('cua_dat', 'thu_gio'):  # hai loài lớn đứng thẳng trên bản đồ, lấy khung đứng yên của gói hình quân
        S = khung_quan(ra, k, f'{k}_dung_dn_00')[0]; nho[k] = (S, json.load(open(f'{ra}/quan_khoi/{k}@2x.json'))['frames'][f'{k}_dung_dn_00']['anchor']['y'])
    tam('trai', lon, f'{ra}/canh'); tam('ban_do', nho, f'{ra}/canh')
def khung_quan(ra, k, khung):  # một khung đứng yên trong gói hình quân, kèm lớp màu phe
    def lay(ten, hau):
        f = f'{ra}/quan_khoi/{ten}@2x.json'
        if not os.path.exists(f): return None
        d = json.load(open(f)); q = d['frames'].get(khung + hau)
        if not q: return None
        b, o = q['frame'], q['spriteSourceSize']; S = Image.new('RGBA', (q['sourceSize']['w'], q['sourceSize']['h'])); S.paste(Image.open(f"{ra}/quan_khoi/{d['meta']['image']}").convert('RGBA').crop((b['x'], b['y'], b['x'] + b['w'], b['y'] + b['h'])), (o['x'], o['y'])); return S
    return lay(k, ''), lay(k + '_mau', '_mau')
def hinh(ra, nha_, canh_vao):
    """Hình nhỏ cho bảng và thẻ: từng loại quân theo màu phe, thú, bãi, cờ."""
    os.makedirs(f'{ra}/hinh', exist_ok=True); luu = lambda a, t: ghi(a.crop(hop(a, 40)), f'{ra}/hinh/{t}.webp', 88); nh = lambda a, m, c: (lambda b: (b.alpha_composite(Image.merge('RGBA', (*ImageChops.multiply(m.convert('RGB'), Image.new('RGB', m.size, (c >> 16, c >> 8 & 255, c & 255))).split(), m.getchannel('A')))), b)[1])(a.copy())
    for f in sorted(glob.glob(f'{ra}/quan_khoi/*@2x.json')):
        k = os.path.basename(f)[:-8]
        if k.endswith('_mau') or k == 'co_lien_minh': continue
        a, m = khung_quan(ra, k, f'{k}_dung_dn_00')
        if m is None: luu(a, k); continue
        for p, c in PHE.items(): luu(nh(a, m, c), f'{k}_{p}')
    a, m = khung_quan(ra, 'co_lien_minh', 'co_lm')
    for p, c in PHE.items(): luu(nh(a, m, c), f'co_{p}')
    for t, n in BAI.items(): a = nhuom(Image.open(f'{nha_}/{n}_1.png').convert('RGBA'), f'{nha_}/{n}_1_mau.png', 0xc4422c); a.thumbnail((200, 200), 3); luu(a, t)
    a = Image.open(f'{canh_vao}/bai_ca.png').convert('RGBA'); a.thumbnail((200, 200), 3); luu(a, 'bai_ca')
def icon(vao, ra):
    for f in sorted(glob.glob(f'{vao}/*.png')):
        a = Image.open(f).convert('RGBA'); a = a.crop(hop(a, 12)); a.thumbnail((116, 116), 3); o = Image.new('RGBA', (120, 120)); o.paste(a, ((120 - a.width) // 2, (120 - a.height) // 2)); ghi(o, f'{ra}/bieu_tuong/{os.path.basename(f)[:-4]}.webp', 92)
if __name__ == '__main__': {'nha': nha, 'canh': canh_, 'hinh': hinh, 'icon': lambda v, r: (os.makedirs(f'{r}/bieu_tuong', exist_ok=True), icon(v, r))}[sys.argv[1]](*sys.argv[2:])
