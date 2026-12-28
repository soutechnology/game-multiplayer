"""Vẽ và đóng gói hai cái bè trên mặt nước: bè kê cột cờ liên minh và sàn trại nổi.
python art/flux/ve_be.py <isnet-general-use.onnx> [--ve]
Tranh gốc và câu lệnh ở assets/goc/tranh/ban-do/be_*.{png,txt}, hình trong game ở assets/canh/be_*.webp.
Tranh nào chưa có, hoặc có --ve, thì gọi FLUX 3.1 Image chế độ fast (assets/goc/tranh/ve.py, khoảng 0,011 đô một tấm) rồi mới đóng gói.
Cần pillow numpy scipy onnxruntime, mô hình tách nền như ở tach_nen.py."""
import os, sys, subprocess
from PIL import Image
import onnxruntime as ort
from tach_nen import tach
from dua_vao import TRANG, mang, anh, co_anh, hop, ghi

GOC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../')
TRANH, CANH = GOC + 'assets/goc/tranh/ban-do/', GOC + 'assets/canh/'
MAU = GOC + 'assets/goc/tranh/mau/kieu-chung.png'
# Bề ngang trong game, tính bằng điểm ảnh bản 2x.
BE = {'be_co': 168, 'be_trai': 400}

def main(model, lai):
    session = ort.InferenceSession(model)
    for name, wide in BE.items():
        png = f'{TRANH}{name}.png'
        if lai or not os.path.exists(png):
            subprocess.run([sys.executable, GOC + 'assets/goc/tranh/ve.py', f'{TRANH}{name}.txt', png, MAU], check=True, env={**os.environ, 'CO': '1168x880'})
        cut = mang(tach(session, Image.open(png)))
        x0, y0, x1, y1 = hop(cut[..., 3], .3)
        small = co_anh(cut[y0:y1, x0:x1], wide, round((y1 - y0) * wide / (x1 - x0)))
        small[..., :3] *= TRANG * 1.08  # hạ về ánh trăng như các hình khác trên bản đồ
        ghi(anh(small), f'{CANH}{name}.webp', 88)
        print(name, small.shape[1], small.shape[0])

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if a != '--ve']
    if len(args) != 1: sys.exit(__doc__)
    main(args[0], '--ve' in sys.argv)
