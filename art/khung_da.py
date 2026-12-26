"""Cắt khung đá khắc cho phòng trang bị từ bảng đá của trang chọn phe.

Bảng gốc có cặp ngà ở giữa cạnh trên nên kéo giãn là méo ngà. Ở đây cạnh trên lấy từ cạnh dưới
lật ngược, còn cặp ngà cắt thành hình riêng để đặt lại đúng cỡ.
Chạy: python3 art/khung_da.py
"""
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent / "assets"
GOC = 190  # lề chứa trọn góc đá và dây buộc, tính trên hình gốc
CO = 128 / GOC  # góc còn 128 điểm, hiện ở 64 điểm trên màn hình 2x

bang = Image.open(ROOT / "web/bang_lon.webp").convert("RGBA")
w, h = bang.size
nga = bang.crop((262, 0, 810, 94))
CANH = 92  # bề dày cạnh đá, chưa lấn vào mặt bảng
khung = bang.copy()
khung.paste(ImageOps.flip(bang.crop((GOC, h - CANH, w - GOC, h))), (GOC, 0))
for hinh, ten in ((khung, "ui_khung_da@2x"), (nga, "ui_nga@2x")):
    hinh.resize((round(hinh.width * CO), round(hinh.height * CO)), Image.LANCZOS).save(ROOT / f"ui/{ten}.webp", quality=88, method=6)
