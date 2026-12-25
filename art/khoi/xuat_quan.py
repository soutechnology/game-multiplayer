"""Xuất khung hình một binh chủng: python xuat_quan.py <mã> <thư mục ra> <hướng,hướng> [bội số cỡ ô] [động tác_số,…]
Mỗi khung ra hình đã tô sáng, và <tên>_mau là phần nhuộm màu phe (trừ thú hoang)."""
import sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import canh
from danh_sach import TAT_CA
HUONG = {'n': 0, 'dn': 45, 'd': 90, 'db': 135, 'b': 180}; DONG_TAC = {'dung': 4, 'di': 8, 'danh': 8, 'guc': 6}; CAO_DO, SO_MAU = 38, 28
def main(ma, ra, huong, boi=1.5, chi=None):
    L = TAT_CA[ma]; o = int(L.o * boi); canh.moi(o, o, SO_MAU); q = L(); canh.nang(1.1); (canh.mat_nuoc if getattr(L, 'duoi_nuoc', False) else canh.san)(9); canh.may(CAO_DO, (0, 0, L.tam), L.khung); canh.bat_mat_na(); os.makedirs(ra, exist_ok=True)
    for h in huong:
        q.goc.rotation_euler = (0, 0, math.radians(HUONG[h]))
        for dt, n in DONG_TAC.items():
            for i in range(n):
                if chi and f'{dt}_{i}' not in chi and dt not in chi: continue
                q.dat(dt, i / (n - 1) if dt == 'guc' else i / n); canh.xuat_hai_lop(f'{ra}/{ma}_{dt}_{h}_{i:02d}', getattr(L, 'co_mau', True))
if __name__ == '__main__': a = sys.argv; main(a[1], a[2], a[3].split(','), float(a[4]) if len(a) > 4 else 1.5, a[5].split(',') if len(a) > 5 else None)
