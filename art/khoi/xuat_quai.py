"""Chụp và gói thú, trùm, nhóm người đi đường ban đêm.
python xuat_quai.py chup <thư mục khung> <mã> [hướng,hướng]     khung đã có thì bỏ qua, dừng giữa chừng rồi chạy tiếp được
python xuat_quai.py chan_dung <thư mục khung> <mã>…             hình lớn cho bảng thông tin
python xuat_quai.py goi <thư mục khung> <thư mục assets> <mã>…  gói vào assets/quan_khoi, kèm assets/hinh và atlas trùm nếu có
python xuat_quai.py goi_trai <thư mục khung> <thư mục assets> <mã>…  gói ba hướng trái tn t tb thành <mã>_trai
python xuat_quai.py goi_o <thư mục hình> <thư mục assets>       gói ổ thú do xuat_dem.py chụp (o_oc_bun o_quan_reu o_cua_dat o_thu_gio)
Tên khung giữ đúng như game đang đọc: <mã>_<động tác>_<hướng>_<số>."""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quai_bo as b
from quai_dem import QUAI
from trum_dem import TRUM, TRUM_LE
from nhom_dem import NHOM
from xuat_quan import CAO_DO, HUONG, HUONG_TRAI, DONG_TAC
MAU = 12
def bo(ma):
    """Lớp dựng hình, bảng góc xoay từng hướng, số khung từng động tác, độ phóng khi chụp."""
    if ma in TRUM or ma in TRUM_LE: return {**TRUM, **TRUM_LE}[ma], {'dn': 25}, {'dung': 8, 'danh': 8}, 1.
    if ma in NHOM: return NHOM[ma], HUONG, {'dung': 4, 'di': 8}, 1.25
    return QUAI[ma], HUONG, DONG_TAC, getattr(QUAI[ma], 'boi', 1.25)
def canh_(L, w, mau): b.moi(w, w, mau); b.dem(); b.san(); b.may(CAO_DO, (0, 0, L.tam), L.khung); g = b.K(); return g, L(g)
def chup(ra, ma, huong=None):
    L, H, D, boi = bo(ma); viec = [(h, d, i, n) for h in huong or H for d, n in D.items() for i in range(n) if not os.path.exists(f'{ra}/{ma}_{d}_{h}_{i:02d}.png')]
    if not viec: return
    os.makedirs(ra, exist_ok=True); g, c = canh_(L, int(L.o * boi), MAU)
    for h, d, i, n in viec: g.dat(R=b.quay(z={**HUONG_TRAI, **H}[h])); c.dat(d, i / (n - 1) if d == 'guc' else i / n); b.xuat(f'{ra}/{ma}_{d}_{h}_{i:02d}')
def chan_dung(ra, ma): L = bo(ma)[0]; g, c = canh_(L, 640, 32); g.dat(R=b.quay(z=30)); c.dat('dung', 0); b.xuat(f'{ra}/{ma}_chan_dung')
def bong_mem(a, le=0.):
    """Bóng đổ (xanh đen, nửa trong) tan dần về mép ô (thụt vào le phần bề rộng, chỗ chừa cho đuôi và càng) để không bị cắt thành vạch; rìa gần như trong suốt thì bỏ cho tấm hình gọn."""
    import numpy as np
    from PIL import Image
    v = np.asarray(a).copy(); h, w = v.shape[:2]; y, x = np.mgrid[:h, :w]; k = np.clip((np.minimum.reduce([x, y, w - 1 - x, h - 1 - y]) / w - le) / (.2 - .4 * le), 0, 1); k = k * k * (3 - 2 * k)
    la = (v[..., :3].max(-1) < 34) & (v[..., 3] < 150); v[..., 3] = np.where(la, v[..., 3] * k, v[..., 3]); v[v[..., 3] <= 12] = 0; return Image.fromarray(v)
def goi(vao, ra, cac_ma, trai=False):
    from PIL import Image
    import danh_sach, dong_goi; danh_sach.TAT_CA.update({**QUAI, **TRUM, **TRUM_LE, **NHOM})
    for L in (*QUAI.values(), *TRUM.values(), *TRUM_LE.values(), *NHOM.values()): L.co_mau = False
    for ma in cac_ma:
        L, dong_goi.HUONG, D, _ = bo(ma); dong_goi.lam_bong = lambda a, le=getattr(L, 'le', 0.): bong_mem(a, le); dong_goi.dong_tac = lambda L, D=D: D; dong_goi.goi(vao, f'{ra}/quan_khoi', ma, trai=trai); f = f'{vao}/{ma}_chan_dung.png'
        if os.path.exists(f): a = Image.open(f); m = a.getchannel('A').point(lambda v: 255 * (v > 190)).getbbox(); a = a.crop(m); a.thumbnail((400, 400), 3); a.save(f'{ra}/hinh/{ma}.webp', quality=90, method=6)
    if set(TRUM) <= set(cac_ma):  # tấm hình đứng yên của năm trùm, giữ tên cũ
        from xep import xep, be_rong
        for ti, hau in ((1., '@2x'), (.5, '')):
            hinh, neo = {}, {}
            for ma, L in TRUM.items(): a = dong_goi.lam_bong(Image.open(f'{vao}/{ma}_dung_dn_00.png').convert('RGBA')); m = a.getchannel('A').point(lambda v: 255 * (v > 3)).getbbox(); w = a.width; c = a.crop(m); s = (max(1, round(c.width * ti)), max(1, round(c.height * ti))); hinh[ma] = c.resize(s, 3); neo[ma] = ((w / 2 - m[0]) / c.width, (w * dong_goi.neo(L) - m[1]) / c.height)
            cd = {k: v.size for k, v in hinh.items()}; W = be_rong(cd, 2048); vt, H = xep(cd, W); A = Image.new('RGBA', (W, H)); F = {}
            for k, v in hinh.items(): A.paste(v, vt[k]); w, h = v.size; F[k] = {'frame': {'x': vt[k][0], 'y': vt[k][1], 'w': w, 'h': h}, 'rotated': False, 'trimmed': False, 'spriteSourceSize': {'x': 0, 'y': 0, 'w': w, 'h': h}, 'sourceSize': {'w': w, 'h': h}, 'anchor': {'x': round(neo[k][0], 4), 'y': round(neo[k][1], 4)}}
            A.save(f'{ra}/atlas/trum{hau}.png', optimize=True); json.dump({'frames': F, 'meta': {'app': 'trieu-rut', 'image': f'trum{hau}.png', 'format': 'RGBA8888', 'size': {'w': W, 'h': H}, 'scale': '2' if hau else '1'}}, open(f'{ra}/atlas/trum{hau}.json', 'w'), separators=(',', ':'))
def goi_o(vao, ra):
    from PIL import Image
    from goi_vat import mep
    from goi_ban_do import PX, tam
    hinh, den = {}, {}
    for ma in QUAI: k = f'o_{ma}'; t = json.load(open(f'{vao}/{k}.json')); w = round(t['khung'] * PX / 4) * 4; hinh[k] = (mep(Image.open(f'{vao}/{k}.png').convert('RGBA'), .12).resize((w, w), 3), t['neo']); den[k] = (Image.open(f'{vao}/{k}_den.png').convert('RGB').resize((w // 2, w // 2), 3), t['neo'])
    tam('o_thu', hinh, f'{ra}/canh', 'RGBA', 90, 2); tam('o_thu_den', den, f'{ra}/canh', 'RGB', 82, 1)
if __name__ == '__main__':
    viec, vao = sys.argv[1:3]
    if viec == 'chup': chup(vao, sys.argv[3], sys.argv[4].split(',') if len(sys.argv) > 4 else None)
    elif viec == 'chan_dung': [chan_dung(vao, m) for m in sys.argv[3:]]
    elif viec == 'goi_trai': goi(vao, sys.argv[3], sys.argv[4:], True)
    elif viec == 'goi_o': goi_o(vao, sys.argv[3])
    else: goi(vao, sys.argv[3], sys.argv[4:])
