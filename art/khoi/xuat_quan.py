"""Xuất khung hình một binh chủng: python xuat_quan.py <mã> <thư mục ra> <hướng,hướng> [bội số cỡ ô]
Mỗi khung ra hai tệp: hình đã tô sáng, và <tên>_mau: phần nhuộm màu phe."""
import sys, math, os, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import canh
from binh_chung import TAT_CA
HUONG = {'n': 0, 'dn': 45, 'd': 90, 'db': 135, 'b': 180}; DONG_TAC = {'dung': 4, 'di': 8, 'danh': 8}; CAO_DO, SO_MAU = 38, 28
def main(ma, ra, huong, boi=2, chi=None):
    L = TAT_CA[ma]; o = int(L.o * boi); s = canh.moi(o, o, SO_MAU); q = L(); canh.nang(); sn = canh.san(9); canh.may(CAO_DO, (0, 0, L.tam), L.khung); os.makedirs(ra, exist_ok=True)
    s.render.image_settings.compression = 20
    for mat_na in (0, 1):
        canh.che_do_mat_na(mat_na, SO_MAU, sn)
        for h in huong:
            q.goc.rotation_euler = (0, 0, math.radians(HUONG[h]))
            for dt, n in DONG_TAC.items():
                for i in range(n):
                    if chi and f'{dt}_{i}' not in chi: continue
                    q.dat(dt, i / n); canh.xuat(f'{ra}/{ma}_{dt}_{h}_{i:02d}{"_mau" if mat_na else ""}.png')
if __name__ == '__main__': a = sys.argv; main(a[1], a[2], a[3].split(','), float(a[4]) if len(a) > 4 else 2, a[5].split(',') if len(a) > 5 else None)
