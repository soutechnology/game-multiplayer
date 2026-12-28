"""Vẽ và đóng gói thành cờ liên minh và hai cái bè trên mặt nước: bè kê thành cờ và sàn trại nổi.
python art/flux/ve_be.py <isnet-general-use.onnx> [--ve]
Tranh gốc và câu lệnh ở assets/goc/tranh/ban-do/{be_*,thanh_co}.{png,txt}, hình trong game ở assets/canh.
Vải xanh lam trên thành được tách riêng ra thanh_co_mau.webp (xám), game tô lại bằng màu liên minh.
Tranh nào chưa có, hoặc có --ve, thì gọi FLUX 3.1 Image chế độ fast (assets/goc/tranh/ve.py, khoảng 0,011 đô một tấm) rồi mới đóng gói.
Cần pillow numpy scipy onnxruntime, mô hình tách nền như ở tach_nen.py."""
import os, sys, subprocess
import numpy as np
from PIL import Image
import onnxruntime as ort
from tach_nen import tach
from dua_vao import TRANG, mang, anh, co_anh, hop, ghi

GOC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../')
TRANH, CANH = GOC + 'assets/goc/tranh/ban-do/', GOC + 'assets/canh/'
MAU = GOC + 'assets/goc/tranh/mau/kieu-chung.png'
# Bề ngang trong game, tính bằng điểm ảnh bản 2x.
BE = {'be_co': 260, 'be_trai': 400, 'thanh_co': 300}

def vai(v):
    """Phần vải xanh lam, đổi thành xám sáng để tô màu."""
    r, g, b = v[..., 0], v[..., 1], v[..., 2]
    mask = np.clip(((b - r) / np.maximum(b, .01) - .3) / .25, 0, 1) * np.clip((b - g * .95) / .05, 0, 1)
    sang = np.clip(b / max(np.percentile(b[mask > .5], 90), .01), 0, 1)
    return np.dstack([sang, sang, sang, v[..., 3] * mask])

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
        if name == 'thanh_co': ghi(anh(vai(small)), f'{CANH}{name}_mau.webp', 90)
        print(name, small.shape[1], small.shape[0])

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if a != '--ve']
    if len(args) != 1: sys.exit(__doc__)
    main(args[0], '--ve' in sys.argv)
