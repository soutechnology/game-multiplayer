"""Đóng gói lại hình người chơi phóng to mà soi (ổ thú, trại chính, trại dã chiến, cột cờ) ở cỡ nét hơn, từ tranh đã tách nền.
python art/flux/net_hon.py <isnet.onnx> assets
Cách ghép giống dua_vao.canh, hình đang dùng làm thước, nên cỡ trên bản đồ, điểm neo, chỗ lửa khói cờ và lớp _den giữ nguyên.
Chạy sau dua_vao.py. Gói đã nét rồi thì bỏ qua."""
import sys, os, json
from PIL import Image
import onnxruntime as ort
from tach_nen import tach
from dua_vao import Tam, mang, anh, co_anh, dat, tan_mep, den_len, gop, nguon

def goi(vao, C, ten, lay_tu, loc, ti_le):
    """Gói ten dựng từ các khung của gói lay_tu có tên lọt loc, ti_le điểm hình mỗi điểm bản đồ."""
    T = Tam(f'{C}/{lay_tu}@2x')
    if ten == lay_tu and float(T.d['meta']['scale']) >= ti_le: return print(ten, 'đã nét, bỏ qua')
    D = Tam(f'{C}/{lay_tu}_den@2x'); fd = f'{C}/{lay_tu}_diem.json'; diem = json.load(open(fd)) if os.path.exists(fd) else {}
    K = ti_le / 2; hinh = {}
    for k in filter(loc, T.d['frames']):
        c, neo = T.lay(k); W, H = c.size; v = co_anh(mang(c), round(W * K), round(H * K))
        le = 8 * max(1, round(W * .06 / 8)); leK = round(le * K); cx, cy = W / 2, neo * H
        toi = lambda ds: [[(p[0] * 2 + cx) * K, (p[1] * 2 + cy) * K, p[2] * 2 * K] for p in ds]; s = diem.get(k, {})
        tranh = mang(tach(vao, Image.open(f'{TRANH}/{nguon(k)}.png'), chan=False)); iou, R, dt = dat(tranh, v, leK)
        R = tan_mep(R, 26 * v.shape[1] / 1000 + 6 * K, tranh, dt)
        tu_sang = (0 if s else .3) if k in D.d['frames'] else 0
        tr = den_len(R, v, leK, toi(s.get('lua', [])), toi(s.get('sang', [])), tu_sang)[0]
        hinh[k] = (anh(tr), (cy + le) / (H + 2 * le))
        if iou < .72: print('  khớp kém', k, round(float(iou), 2))
    gop(ten, hinh, C, 'RGBA', 88, ti_le)

if __name__ == '__main__':
    vao, C = ort.InferenceSession(sys.argv[1]), sys.argv[2] + '/canh'
    TRANH = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/goc/tranh/ban-do')
    for ten in ('o_thu', 'co_lm', 'doanh_trai'): goi(vao, C, ten, ten, lambda k: True, 4)
    # Trại chính tách khỏi gói ban_do. Gấp đôi thì tấm hình quá khổ 4096 điểm nên chỉ gấp rưỡi.
    goi(vao, C, 'thanh', 'ban_do', lambda k: k.startswith('thanh_'), 3)
