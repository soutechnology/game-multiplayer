"""Chụp và gói thú, địch ban đêm: python xuat_quai.py chup <thư mục khung> <mã> [hướng,hướng]   |   python xuat_quai.py goi <thư mục khung> <thư mục assets> <mã>…
Khung đã có thì bỏ qua, nên dừng giữa chừng rồi chạy tiếp được. Tên khung giữ đúng như game đang đọc."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quai_bo as b
from quai_dem import QUAI
from xuat_quan import CAO_DO, HUONG, DONG_TAC
BOI, MAU = 1.25, 20
def chup(ra, ma, huong):
    L = QUAI[ma]; w = int(L.o * BOI); viec = [(h, d, i, n) for h in huong for d, n in DONG_TAC.items() for i in range(n) if not os.path.exists(f'{ra}/{ma}_{d}_{h}_{i:02d}.png')]
    if not viec: return
    os.makedirs(ra, exist_ok=True); b.moi(w, w, MAU); b.dem(); b.san(); b.may(CAO_DO, (0, 0, L.tam), L.khung); g = b.K(); c = L(g)
    for h, d, i, n in viec: g.dat(R=b.quay(z=HUONG[h])); c.dat(d, i / (n - 1) if d == 'guc' else i / n); b.xuat(f'{ra}/{ma}_{d}_{h}_{i:02d}')
if __name__ == '__main__':
    if sys.argv[1] == 'chup': chup(sys.argv[2], sys.argv[3], (sys.argv[4] if len(sys.argv) > 4 else ','.join(HUONG)).split(','))
    else:
        import danh_sach; danh_sach.TAT_CA.update(QUAI)
        import dong_goi; [dong_goi.goi(sys.argv[2], sys.argv[3], m) for m in sys.argv[4:]]
