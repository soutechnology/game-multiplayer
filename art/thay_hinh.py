"""Kiểm tra hình mới rồi thay vào game, không phải sửa mã. Quy cách: docs/quy-cach-hinh.md

  python art/thay_hinh.py                 chỉ kiểm tra thư mục hinh_moi/, in lỗi và xuất hinh_moi/xem_truoc.png
  python art/thay_hinh.py --thay          kiểm tra, hình nào đạt thì ghi vào assets/
  python art/thay_hinh.py --thay --tam    quân thiếu khung thì mượn khung có sẵn để chơi thử

Cần: pip install pillow numpy
"""
import argparse, base64, io, json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
GOC = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(GOC / 'art/khoi'))
from xep import xep, be_rong
DONG_TAC = {'dung': 4, 'di': 8, 'danh': 8, 'guc': 6}
HUONG = ['n', 'dn', 'd', 'db', 'b']
PHE = {'lam_uoc': '#3fa065', 'thach_tran': '#7d5fc7', 'hai_dang': '#2b8fd0', 'ky_nguyen': '#dd4668', 'sa_lu': '#e0a01f'}
KHONG_PHE = {'oc_bun', 'quan_reu', 'cua_dat', 'thu_gio'}
CO_LM = ['co_lm', 'co_lm_goc', 'co_lm_dung', 'co_lm_tan']
HIEU_UNG_O, TUONG_DONG = 256, (6, 4)

class Loi(Exception): pass
def mo(p):
    try: return Image.open(p).convert('RGBA')
    except Exception as e: raise Loi(f'không mở được ({e})')
def khung_bao(im, nguong=8): return im.getchannel('A').point(lambda v: 255 * (v > nguong)).getbbox()
def khung_than(im): return khung_bao(im, 200) or khung_bao(im)  # bỏ qua bóng đổ mờ
def can_trong_suot(im):
    a = np.asarray(im.getchannel('A')); vien = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    if a.min() > 250: raise Loi('nền chưa trong suốt (nền trắng hoặc ô caro vẽ sẵn không dùng được, phải tách nền)')
    if not khung_bao(im): raise Loi('hình trống')
    if (vien > 200).mean() > .5: raise Loi('nền chưa tách sạch, viền hình vẫn đục')
def webp_b(im): b = io.BytesIO(); im.save(b, 'WEBP', quality=92, method=6); return b.getvalue()
def png_b(im): b = io.BytesIO(); im.save(b, 'PNG', optimize=True); return b.getvalue()
def tach_mau_phe(im):
    """Chỗ tô hồng cánh sen (#FF00FF, đậm nhạt tùy ý) thành lớp nhuộm màu phe. Trả về (thân, lớp nhuộm)."""
    v = np.asarray(im).astype(np.float32); r, g, b, a = v[..., 0], v[..., 1], v[..., 2], v[..., 3]; to = np.maximum(np.maximum(r, b), 1)
    m = np.clip(((np.minimum(r, b) - g) / to - .5) / .22, 0, 1) * (to > 25); xam = np.clip(to * .92 + g * .08, 0, 255)[..., None].repeat(3, -1)
    than = np.dstack([v[..., :3] * (1 - m[..., None]) + xam * m[..., None], a]); mau = np.dstack([xam, a * m]); mau[mau[..., 3] < 3] = 0
    return Image.fromarray(than.astype('u1')), Image.fromarray(mau.astype('u1'))

def nhuom(than, mau, ma_mau):
    c = np.array([int(ma_mau[i:i + 2], 16) for i in (1, 3, 5)] + [255]) / 255; than = than.copy(); than.alpha_composite(Image.fromarray((np.asarray(mau) * c).astype('u1'))); return than

class May:
    def __init__(s, vao, ra, thay, tam):
        s.vao, s.ra, s.thay, s.tam = vao, ra, thay, tam; s.dat, s.loi, s.nhac, s.xem = [], [], [], []
        s.dm = json.loads((ra / 'danh-muc.json').read_text('utf8'))['hinh']
    def ghi(s, p, d):
        if s.thay: p.parent.mkdir(parents=True, exist_ok=True); p.write_bytes(d) if isinstance(d, bytes) else p.write_text(d, 'utf8')
    def thu(s, ten, f, *a):
        try: f(*a); s.dat.append(ten)
        except Loi as e: s.loi.append(f'{ten}: {e}')
    def xem_them(s, ten, cu, moi):
        s.xem.append((ten, cu, moi))
    # ---- Hình đứng yên có trong danh mục: công trình, cây đá, mỏ, thành, biểu tượng, cờ phe...
    def hinh_tinh(s, ds):
        goi = {}
        for p in ds:
            ma = p.stem
            if ma not in s.dm and not (s.ra / 'svg' / f'{ma}.svg').exists(): s.loi.append(f'hinh/{p.name}: tên không có trong game'); continue
            s.thu(f'hinh/{p.name}', s.mot_hinh, p, ma, goi)
        for ten, hinh in goi.items(): s.dong_atlas(ten, hinh)
    def mot_hinh(s, p, ma, goi, im=None):
        rieng = im is None; im = im or mo(p); can_trong_suot(im); im = im.crop(khung_bao(im)); d = s.dm.get(ma, {'rong': 64, 'cao': 64}); W, H = d['rong'], d['cao']
        k = min(W / im.width, H * 1.35 / im.height)  # rộng như cũ, được cao hơn cũ tối đa 35%
        w, h = max(1, round(im.width * k)), max(1, round(im.height * k))
        if rieng and k > .5: s.nhac.append(f'hinh/{p.name}: hơi nhỏ, nên lớn hơn {W * 4}px bề rộng')
        if rieng and (im.width / im.height > W / H * 1.6 or im.width / im.height < W / H / 1.6): s.nhac.append(f'hinh/{p.name}: tỉ lệ khác hình cũ ({W}x{H}), vào game sẽ to nhỏ khác đi')
        to = im.resize((min(im.width, w * 4), min(im.height, h * 4)), Image.LANCZOS)
        s.ghi(s.ra / 'svg' / f'{ma}.svg', f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><image width="{w}" height="{h}" href="data:image/png;base64,{base64.b64encode(png_b(to)).decode()}"/></svg>')
        if ma in s.dm: goi.setdefault(d['goi'], {})[ma] = im
        if not rieng: return
        cu = None
        if ma in s.dm:
            f = json.loads((s.ra / f"atlas/{d['goi']}@2x.json").read_text('utf8'))['frames'][ma]['frame']; cu = Image.open(s.ra / f"atlas/{d['goi']}@2x.png").convert('RGBA').crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h']))
        s.xem_them(ma, cu, im)
    def dong_atlas(s, ten, moi):
        """Dựng lại cả gói: hình không thay giữ nguyên, hình mới giữ khoảng cách từ điểm chạm đất tới đáy."""
        if not s.thay: return
        for k, hau in ((2, '@2x'), (1, '')):
            pj, pp = s.ra / f'atlas/{ten}{hau}.json', s.ra / f'atlas/{ten}{hau}.png'; j = json.loads(pj.read_text('utf8')); tam = Image.open(pp).convert('RGBA'); hinh = {}
            for ma, f in j['frames'].items():
                q = f['frame']; ax, ay = f['anchor']['x'], f['anchor']['y']
                if ma in moi:
                    d = s.dm[ma]; im = moi[ma]; t = min(d['rong'] / im.width, d['cao'] * 1.35 / im.height) * k; w, h = max(1, round(im.width * t)), max(1, round(im.height * t)); duoi = q['h'] * (1 - ay)
                    hinh[ma] = (im.resize((w, h), Image.LANCZOS), .5 if abs(ax - .5) < .12 else ax, max(.3, 1 - duoi / h))
                else: hinh[ma] = (tam.crop((q['x'], q['y'], q['x'] + q['w'], q['y'] + q['h'])), ax, ay)
            cd = {m: i[0].size for m, i in hinh.items()}; W = be_rong(cd, 4096); vt, H = xep(cd, W); A = Image.new('RGBA', (W, H))
            for m, (i, ax, ay) in hinh.items():
                x, y = vt[m]; w, h = i.size; A.paste(i, (x, y)); j['frames'][m] = {'frame': {'x': x, 'y': y, 'w': w, 'h': h}, 'rotated': False, 'trimmed': False, 'spriteSourceSize': {'x': 0, 'y': 0, 'w': w, 'h': h}, 'sourceSize': {'w': w, 'h': h}, 'anchor': {'x': round(ax, 4), 'y': round(ay, 4)}}
            j['meta']['size'] = {'w': W, 'h': H}; s.ghi(pp, png_b(A)); s.ghi(pj, json.dumps(j))
    # ---- Chân dung, nền đất
    def tuong(s, p):
        ma = p.stem; cu = s.ra / 'tuong' / f'{ma}.png'
        if not cu.exists(): raise Loi('không có tướng này')
        im = mo(p)
        if im.width != im.height: raise Loi(f'phải vuông, đang là {im.width}x{im.height}')
        if im.width < 512: raise Loi('nhỏ hơn 512px')
        if np.asarray(im.getchannel('A')).min() < 250: raise Loi('chân dung phải có nền, không để trong suốt')
        im = im.convert('RGB').resize((512, 512), Image.LANCZOS); s.xem_them(ma, Image.open(cu).convert('RGBA'), im.convert('RGBA')); d = png_b(im); s.ghi(cu, d); s.ghi(s.ra / 'tuong_khoi/chan_dung' / f'{ma}.png', d)
    def nen(s, p):
        cu = s.ra / 'nen' / p.name
        if not cu.exists(): raise Loi('không có nền này')
        im = mo(p)
        if im.width != im.height or im.width < 512: raise Loi('phải vuông, từ 512px trở lên')
        im = im.convert('RGB').resize((512, 512), Image.LANCZOS); v = np.asarray(im).astype(float)
        trong = max(np.abs(np.diff(v, axis=0)).mean(), np.abs(np.diff(v, axis=1)).mean()); mep = max(np.abs(v[0] - v[-1]).mean(), np.abs(v[:, 0] - v[:, -1]).mean())
        if mep > trong * 2.2 + 4: raise Loi(f'không lặp liền mạch, mép lệch {mep:.0f} (nên dưới {trong * 2.2 + 4:.0f})')
        s.xem_them(p.stem, Image.open(cu).convert('RGBA'), im.convert('RGBA')); s.ghi(cu, png_b(im))
    # ---- Quân và thú có hoạt cảnh
    def quan(s, tm):
        ma = tm.name; pj = s.ra / 'quan_khoi' / f'{ma}@2x.json'
        if not pj.exists(): raise Loi('không có mã quân này')
        cu = json.loads(pj.read_text('utf8'))['frames']; hinh = {}
        for d, n in DONG_TAC.items():
            for h in HUONG:
                dai = tm / f'{d}_{h}.png'
                if dai.exists():
                    im = mo(dai); can_trong_suot(im)
                    if im.width % n: raise Loi(f'{dai.name}: bề rộng {im.width} không chia hết cho {n} khung')
                    o = im.width // n
                    if abs(o - im.height) > 2: raise Loi(f'{dai.name}: mỗi khung phải vuông, đang là {o}x{im.height}')
                    for i in range(n): hinh[d, h, i] = im.crop((i * o, 0, i * o + o, o))
                for i in range(n):
                    p = tm / f'{d}_{h}_{i:02d}.png'
                    if p.exists(): hinh[d, h, i] = mo(p); can_trong_suot(hinh[d, h, i])
        if not hinh: raise Loi('chưa có khung nào đúng tên')
        if len({i.size for i in hinh.values()}) > 1: raise Loi('các khung không cùng cỡ: ' + ', '.join(sorted({f'{i.width}x{i.height}' for i in hinh.values()})))
        thieu = [(d, h) for d, n in DONG_TAC.items() for h in HUONG if any((d, h, i) not in hinh for i in range(n))]
        if thieu and not s.tam: raise Loi(f'thiếu {len(thieu)} trên 20 dải: ' + ', '.join('_'.join(t) for t in thieu[:6]) + ('...' if len(thieu) > 6 else '') + ' (thêm --tam để chơi thử)')
        if thieu: s.muon(hinh); s.nhac.append(f'quan/{ma}: mượn khung cho {len(thieu)} dải còn thiếu')
        for (d, h, i), im in hinh.items():
            if not khung_bao(im): raise Loi(f'{d}_{h} khung {i} trống')
        # Cỡ và chỗ đứng lấy theo khung đứng yên, nên hình mới to nhỏ thế nào cũng được miễn cả bộ cùng tỉ lệ
        b = khung_than(hinh['dung', 'd', 0]); q = cu[f'{ma}_dung_d_00']; day = q['anchor']['y'] * q['sourceSize']['h'] - q['spriteSourceSize']['y'] - q['spriteSourceSize']['h']
        k = q['spriteSourceSize']['h'] / (b[3] - b[1]); goc = ((b[0] + b[2]) / 2, b[3] + day / k)
        for h in HUONG:
            e = khung_than(hinh['di', h, 0]); f = khung_than(hinh['dung', h, 0])
            if not .75 < (e[3] - e[1]) / (f[3] - f[1]) < 1.33: s.nhac.append(f'quan/{ma}: hướng {h}, lúc đi và lúc đứng cao thấp khác nhau nhiều')
        lop = {'': {}, '_mau': {}}
        for (d, h, i), im in hinh.items():
            t = f'{ma}_{d}_{h}_{i:02d}'; than = im
            if ma not in KHONG_PHE: than, lop['_mau'][t] = tach_mau_phe(im)
            lop[''][t] = than
        if ma not in KHONG_PHE and not any(khung_bao(i) for i in lop['_mau'].values()): s.nhac.append(f'quan/{ma}: chưa thấy chỗ nào tô hồng cánh sen, nên quân sẽ không hiện màu phe')
        if ma not in KHONG_PHE:  # hình nhỏ từng phe trong bảng luyện quân lấy luôn từ khung đứng yên
            goi = {}; ten = f'{ma}_dung_dn_00'
            for ph, c in PHE.items(): s.mot_hinh(tm, f'{ma}_{ph}', goi, nhuom(lop[''][ten], lop['_mau'][ten], c))
            for g, ds in goi.items(): s.dong_atlas(g, ds)
        s.xem_them(ma, s.lay_khung('quan_khoi', f'{ma}@2x', f'{ma}_dung_d_00'), hinh['dung', 'd', 0].crop(b))
        for hau, ds in lop.items():
            if ds: s.dong_quan(f'{ma}{hau}@2x', hau, ds, k, goc, {f'{ma}_{d}_{h}{hau}': [f'{ma}_{d}_{h}_{i:02d}{hau}' for i in range(n)] for d, n in DONG_TAC.items() for h in HUONG})
    def lay_khung(s, tm, goi, ten):
        q = json.loads((s.ra / tm / f'{goi}.json').read_text('utf8'))['frames'][ten]['frame']; return Image.open(s.ra / tm / f'{goi}.png').convert('RGBA').crop((q['x'], q['y'], q['x'] + q['w'], q['y'] + q['h']))
    def muon(s, hinh):
        co = dict(hinh); gan = lambda h: sorted(HUONG, key=lambda x: abs(HUONG.index(x) - HUONG.index(h)))
        def tim(ds, h, i):
            for d in ds:
                for g in gan(h):
                    k = [j for j in range(DONG_TAC[d]) if (d, g, j) in co]
                    if k: return co[d, g, min(k, key=lambda j: abs(j - i % (max(k) + 1)))]
        for d, n in DONG_TAC.items():
            for h in HUONG:
                for i in range(n):
                    if (d, h, i) in hinh: continue
                    im = tim([d], h, i)
                    if im is None:
                        im = tim(['dung', 'di', 'danh', 'guc'], h, i)
                        if d == 'guc': b = khung_bao(im); q = im.crop(b).rotate(-88 * min(1, i / 4), Image.BICUBIC, expand=True); q.thumbnail((im.width, im.height)); im = Image.new('RGBA', im.size); im.paste(q, (max(0, min(im.width - q.width, (b[0] + b[2] - q.width) // 2)), max(0, b[3] - q.height)))
                    hinh[d, h, i] = im
    def dong_quan(s, ten, hau, ds, k, goc, dong):
        if not s.thay: return
        nho = {}; bao = {}; r = max(max(goc[0], next(iter(ds.values())).width - goc[0]), 1) * k; tren = goc[1] * k; duoi = max(0, (next(iter(ds.values())).height - goc[1]) * k); O = int(2 * max(r, tren, duoi)) + 2
        for t, im in ds.items():
            to = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS); b = khung_bao(to) or (0, 0, 1, 1); nho[t] = to.crop(b); bao[t] = (round(b[0] - goc[0] * k + O / 2), round(b[1] - goc[1] * k + O / 2))
        cd = {t: i.size for t, i in nho.items()}; W = be_rong(cd, 2048); vt, H = xep(cd, W)
        if H > 2048: raise Loi(f'tấm {ten} quá 2048px, hình có phần thừa quá rộng quanh nhân vật')
        A = Image.new('RGBA', (W, H)); f = {}
        for t, i in nho.items(): (x, y), (w, h) = vt[t], cd[t]; A.paste(i, (x, y)); f[t + hau] = {'frame': {'x': x, 'y': y, 'w': w, 'h': h}, 'rotated': False, 'trimmed': True, 'spriteSourceSize': {'x': bao[t][0], 'y': bao[t][1], 'w': w, 'h': h}, 'sourceSize': {'w': O, 'h': O}, 'anchor': {'x': .5, 'y': .5}}
        s.ghi(s.ra / 'quan_khoi' / f'{ten}.png', png_b(A)); s.ghi(s.ra / 'quan_khoi' / f'{ten}.json', json.dumps({'frames': f, **({'animations': dong} if dong else {}), 'meta': {'app': 'trieu-rut', 'image': f'{ten}.png', 'format': 'RGBA8888', 'size': {'w': W, 'h': H}, 'scale': '2'}}, separators=(',', ':')))
    def co(s, tm):
        """Bốn hình cột cờ liên minh, phải có đủ, cùng cỡ, chân cột cùng một chỗ."""
        hinh = {m: tm / f'{m}.png' for m in CO_LM}; thieu = [m for m, p in hinh.items() if not p.exists()]
        if thieu: raise Loi('thiếu ' + ', '.join(thieu))
        hinh = {m: mo(p) for m, p in hinh.items()}; [can_trong_suot(i) for i in hinh.values()]
        if len({i.size for i in hinh.values()}) > 1: raise Loi('bốn hình phải cùng cỡ')
        cu = json.loads((s.ra / 'quan_khoi/co_lien_minh@2x.json').read_text('utf8'))['frames']['co_lm']; b = khung_than(hinh['co_lm']); k = cu['spriteSourceSize']['h'] / (b[3] - b[1]); goc = ((b[0] + b[2]) / 2, b[3]); lop = {'': {}, '_mau': {}}
        for m, im in hinh.items(): lop[''][m], lop['_mau'][m] = tach_mau_phe(im)
        s.xem_them('co_lm', s.lay_khung('quan_khoi', 'co_lien_minh@2x', 'co_lm'), hinh['co_lm'].crop(b))
        for hau, ds in lop.items(): s.dong_quan(f'co_lien_minh{hau}@2x', hau, ds, k, goc, None)
    # ---- Phần chờ nối vào game: giao diện, hiệu ứng, tướng cử động
    def giao_dien(s, p): im = mo(p); s.xem_them(p.stem, None, im); s.ghi(s.ra / 'ui' / f'{p.stem}@2x.webp', webp_b(im))
    def hieu_ung(s, p):
        im = mo(p); can_trong_suot(im); n, du = divmod(im.width, im.height)
        if du or n < 2: raise Loi('phải là dải ngang gồm các khung vuông')
        im = im.resize((n * HIEU_UNG_O, HIEU_UNG_O), Image.LANCZOS); cot = min(n, 8); A = Image.new('RGBA', (cot * HIEU_UNG_O, -(-n // cot) * HIEU_UNG_O)); f = {}
        for i in range(n): x, y = i % cot * HIEU_UNG_O, i // cot * HIEU_UNG_O; A.paste(im.crop((i * HIEU_UNG_O, 0, (i + 1) * HIEU_UNG_O, HIEU_UNG_O)), (x, y)); f[f'{p.stem}_{i:02d}'] = {'frame': {'x': x, 'y': y, 'w': HIEU_UNG_O, 'h': HIEU_UNG_O}, 'rotated': False, 'trimmed': False, 'spriteSourceSize': {'x': 0, 'y': 0, 'w': HIEU_UNG_O, 'h': HIEU_UNG_O}, 'sourceSize': {'w': HIEU_UNG_O, 'h': HIEU_UNG_O}, 'anchor': {'x': .5, 'y': .5}}
        s.xem_them(p.stem, None, A); s.ghi(s.ra / 'hieu_ung' / f'{p.stem}@2x.webp', webp_b(A)); s.ghi(s.ra / 'hieu_ung' / f'{p.stem}@2x.json', json.dumps({'frames': f, 'animations': {p.stem: list(f)}, 'meta': {'image': f'{p.stem}@2x.webp', 'format': 'RGBA8888', 'size': {'w': A.width, 'h': A.height}, 'scale': '2'}}))
    def tuong_dong(s, p):
        im = mo(p); c, h = TUONG_DONG
        if im.width * h != im.height * c: raise Loi(f'phải là lưới {c} cột x {h} hàng, mỗi ô vuông')
        im = im.convert('RGB').resize((c * 384, h * 384), Image.LANCZOS); s.xem_them(p.stem, None, im.convert('RGBA')); b = io.BytesIO(); im.save(b, 'WEBP', quality=86); s.ghi(s.ra / 'tuong_dong' / f'{p.stem}.webp', b.getvalue())
    def chay(s):
        L = lambda t: sorted((s.vao / t).glob('*.png')) if (s.vao / t).is_dir() else []
        s.hinh_tinh(L('hinh'))
        for t, f in (('tuong', s.tuong), ('nen', s.nen), ('giao_dien', s.giao_dien), ('hieu_ung', s.hieu_ung), ('tuong_dong', s.tuong_dong)):
            for p in L(t): s.thu(f'{t}/{p.name}', f, p)
        if (s.vao / 'quan').is_dir():
            for tm in sorted(p for p in (s.vao / 'quan').iterdir() if p.is_dir()): s.thu(f'quan/{tm.name}', s.co if tm.name == 'co_lien_minh' else s.quan, tm)
        if s.xem: s.ve_xem()
        for d, ds in (('LỖI', s.loi), ('NHẮC', s.nhac)):
            for x in ds: print(f'{d}  {x}')
        print(f'\n{len(s.dat)} đạt, {len(s.loi)} lỗi, {len(s.nhac)} nhắc. ' + ('Đã ghi hình đạt vào assets/.' if s.thay else 'Mới kiểm tra, chưa thay gì. Thêm --thay để đưa vào game.')); return not s.loi
    def ve_xem(s):
        """Bảng so sánh: hình cũ bên trái, hình mới bên phải."""
        o, cot = 190, 4; A = Image.new('RGB', (cot * (2 * o + 14), -(-len(s.xem) // cot) * (o + 24)), (178, 184, 128)); d = ImageDraw.Draw(A)
        for i, (ten, cu, moi) in enumerate(s.xem):
            x, y = i % cot * (2 * o + 14), i // cot * (o + 24); d.text((x + 6, y + 4), ten, fill=(30, 20, 40))
            for j, im in enumerate((cu, moi)):
                if im: t = im.copy(); t.thumbnail((o - 10, o - 10)); A.paste(t, (x + j * o + (o - t.width) // 2, y + 20 + o - 10 - t.height), t)
        A.save(s.vao / 'xem_truoc.png'); print('Bảng so sánh cũ và mới:', s.vao / 'xem_truoc.png')
if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); p.add_argument('--thay', action='store_true', help='ghi hình đạt vào assets/'); p.add_argument('--tam', action='store_true', help='mượn khung còn thiếu'); p.add_argument('--vao', default=GOC / 'hinh_moi', type=Path); p.add_argument('--ra', default=GOC / 'assets', type=Path); a = p.parse_args()
    if not a.vao.is_dir(): sys.exit(f'Chưa có thư mục {a.vao}')
    sys.exit(0 if May(a.vao, a.ra, a.thay, a.tam).chay() else 1)
