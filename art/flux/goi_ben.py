"""Đóng gói Bến Chở Quân từ tranh FLUX (assets/goc/tranh/thuyen-cho-quan/ben.png).
python art/flux/goi_ben.py <isnet-general-use.onnx>
Bản đồ (assets/canh) hạ về ánh trăng như các hình khác, hình cho bảng và thẻ (assets/hinh) giữ màu ban ngày."""
import os, sys
import onnxruntime as ort
from PIL import Image
from tach_nen import tach
from dua_vao import TRANG, mang, anh, co_anh, hop, ghi

GOC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../')
RONG = 360  # bề ngang, điểm ảnh bản 2x

cut = mang(tach(ort.InferenceSession(sys.argv[1]), Image.open(GOC + 'assets/goc/tranh/thuyen-cho-quan/ben.png'), chan=False))
x0, y0, x1, y1 = hop(cut[..., 3], .3)
small = co_anh(cut[y0:y1, x0:x1], RONG, round((y1 - y0) * RONG / (x1 - x0)))
ghi(anh(small), GOC + 'assets/hinh/ben_cho_quan.webp', 88)
small[..., :3] *= TRANG * 1.08
ghi(anh(small), GOC + 'assets/canh/ben_cho_quan.webp', 88)
print(small.shape[1], small.shape[0])
