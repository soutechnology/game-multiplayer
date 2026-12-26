"""Tô sẵn bảy tướng đứng khuất trong khói sau cảnh giao đấu, để trình duyệt khỏi phải chạy bộ lọc trên ảnh lớn.
Mỗi tướng cần một ảnh nền trong 720x953 tên <mã>.webp hoặc <mã>.png trong thư mục truyền vào.

    python3 doi_hinh.py <thư mục ảnh tướng>
"""
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

TUONG = ["kieu_thanh_moc", "sa_nhuoc_lan", "ho_ne_sinh", "mac_ung_phong", "lam_truc_vi", "cat_tham", "trinh_bach_lang"]
RA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../assets/web")


def toi(anh, sang, tuong_phan, no, am, vien, nhoe):
    a = np.asarray(anh, np.float32) / 255
    c, d = a[..., :3], a[..., 3:]
    c = np.clip((c * sang - 0.5) * tuong_phan + 0.5, 0, 1) if tuong_phan != 1 else c * sang
    xam = c @ np.array([0.213, 0.715, 0.072], np.float32)
    c = xam[..., None] + (c - xam[..., None]) * no
    c = c * (1 - am) + xam[..., None] * np.array([1.25, 1.02, 0.74], np.float32) * am
    hinh = Image.fromarray((np.clip(np.dstack([c, d]), 0, 1) * 255).astype("u1"), "RGBA")
    # Viền lửa hắt từ sau lưng, ló lên phía trên dáng người.
    bong = Image.new("L", hinh.size)
    bong.paste(hinh.getchannel("A"), (0, -2))
    lop = Image.new("RGBA", hinh.size, (255, 146, 64, 0))
    lop.putalpha(bong.filter(ImageFilter.GaussianBlur(1.2)).point(lambda v: int(v * vien)))
    lop.alpha_composite(hinh)
    return lop.filter(ImageFilter.GaussianBlur(nhoe)) if nhoe else lop


for ma in TUONG:
    tep = next(p for p in (os.path.join(sys.argv[1], ma + duoi) for duoi in (".png", ".webp")) if os.path.exists(p))
    toi(Image.open(tep).convert("RGBA"), 0.27, 1, 1, 0.45, 0.65, 0.6).save(f"{RA}/doi_{ma}.webp", quality=82, alpha_quality=88, method=6)
