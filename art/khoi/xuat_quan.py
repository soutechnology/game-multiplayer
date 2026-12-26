"""Xuất khung hình một binh chủng: python xuat_quan.py <mã> <thư mục ra> <hướng,hướng> [bội số cỡ ô] [động tác_số,…]
Mỗi khung ra hình đã tô sáng có bóng đổ, và <tên>_mau là phần nhuộm màu phe (trừ thú hoang, người chạy đói, cướp). Khung đã có sẵn thì bỏ qua, nên chạy lại là chạy tiếp.
Hướng: n dn d db b, và ba hướng trái tn t tb chụp riêng để bóng đổ cùng phía với bóng nhà, không lật gương."""
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, canh
from danh_sach import TAT_CA
HUONG = {'n': 0, 'dn': 45, 'd': 90, 'db': 135, 'b': 180}; HUONG_TRAI = {'tn': -45, 't': -90, 'tb': -135}; DONG_TAC = {'dung': 4, 'di': 8, 'danh': 8, 'guc': 6}; CAO_DO, SO_MAU = 38, 24
def dong_tac(L): return {k: n for k, n in DONG_TAC.items() if k in getattr(L, 'dong_tac', DONG_TAC)}
def main(ma, ra, huong, boi=1., chi=None):
    L = TAT_CA[ma]; o = int(L.o * boi); canh.moi(o, o, SO_MAU); q = L(); canh.gop_vat(); canh.dem(); canh.nhanh(SO_MAU)
    if getattr(L, 'duoi_nuoc', False): canh.mat_nuoc(9).name = 'nuoc'
    dat = canh.san_bong(); canh.may(CAO_DO, (0, 0, L.tam), L.khung); canh.bat_mat_na(); os.makedirs(ra, exist_ok=True)
    viec = [(h, dt, i, n, f'{ra}/{ma}_{dt}_{h}_{i:02d}') for h in huong for dt, n in dong_tac(L).items() for i in range(n) if not chi or f'{dt}_{i}' in chi or dt in chi]; viec = [v for v in viec if not os.path.exists(v[4] + '.xong')]
    for bong in (True, False):
        canh.che_do_bong(dat, bong)
        for h, dt, i, n, ten in viec:
            q.goc.rotation_euler = (0, 0, math.radians({**HUONG, **HUONG_TRAI}[h])); q.dat(dt, i / (n - 1) if dt == 'guc' else i / n)
            if bong: canh.xuat(ten + '_b.exr')
            else: canh.xuat_hai_lop(ten, getattr(L, 'co_mau', True)); canh.lot_bong(ten); open(ten + '.xong', 'w').close()
if __name__ == '__main__': a = sys.argv; main(a[1], a[2], a[3].split(','), float(a[4]) if len(a) > 4 else 1., a[5].split(',') if len(a) > 5 else None)
