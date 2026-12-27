"""Đặt tranh FLUX của thủ lĩnh (assets/web/nv) lên cảnh trống `_trong` của từng phe, ra `phe_<phe>.webp` và bản `_nho`.
Ghi luôn chỗ người đứng vào kênh lam nửa trên của `phe_<phe>_dong.webp`, để cờ, mây và cỏ cử động ở sau lưng, không kéo theo người.
Chạy lại lop_dong_phe.py thì phải chạy lại tệp này. Dùng: python3 phe_tranh.py
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import binary_propagation

WEB = Path(__file__).resolve().parents[3] / "assets/web"
OUT = (720, 408)
# Thủ lĩnh; trong tranh người: đỉnh đầu, gót chân, giữa hai chân; trong cảnh 1920x1088: đỉnh đầu, gót chân, giữa hai chân.
LEADERS = {
    "lam_uoc": ("kieu_thanh_moc", (57, 752, 214), (105, 1005, 520)),
    "ky_nguyen": ("ma_phi_van", (100, 750, 235), (175, 1000, 670)),
    "hai_dang": ("le_hai_trieu", (50, 752, 233), (100, 1025, 556)),
    "thach_tran": ("do_thach_kien", (3, 750, 307), (175, 1032, 520)),
    "sa_lu": ("sa_nhuoc_lan", (50, 737, 149), (140, 1010, 487)),
}


def cut(name):
    """Tranh người, bỏ mảng nền trắng còn sót dưới đế giày."""
    rgba = np.array(Image.open(WEB / f"nv/{name}.webp").convert("RGBA"))
    rgb = rgba[..., :3].astype(np.int16)
    pale = (rgb.min(2) > 165) & (rgb.max(2) - rgb.min(2) < 40) & (np.arange(rgba.shape[0])[:, None] > rgba.shape[0] * 0.9)
    edge = rgba[..., 3] < 40
    rgba[..., 3][pale & binary_propagation(edge, mask=pale | edge)] = 0
    return Image.fromarray(rgba)


for land, (name, (top, feet, middle), (to_top, to_feet, to_middle)) in LEADERS.items():
    man = cut(name)
    k = (to_feet - to_top) / (feet - top)
    man = man.resize((round(man.width * k), round(man.height * k)), Image.LANCZOS)
    at = (round(to_middle - middle * k), round(to_feet - feet * k))
    scene = Image.open(WEB / f"phe_{land}_trong.webp").convert("RGBA")
    shade = Image.new("L", scene.size)
    wide = (to_feet - to_top) * 0.21
    ImageDraw.Draw(shade).ellipse((to_middle - wide, to_feet - 24, to_middle + wide, to_feet + 20), fill=150)
    scene.paste((12, 8, 6, 255), (0, 0), shade.filter(ImageFilter.GaussianBlur(14)))
    layer = Image.new("RGBA", scene.size)
    layer.paste(man, at)
    scene = Image.alpha_composite(scene, layer).convert("RGB")
    scene.save(WEB / f"phe_{land}.webp", quality=84, method=6)
    scene.resize((1200, 680), Image.LANCZOS).save(WEB / f"phe_{land}_nho.webp", quality=82, method=6)

    sheet = np.array(Image.open(WEB / f"phe_{land}_dong.webp").convert("RGB"))
    here = np.asarray(layer.getchannel("A").resize(OUT, Image.LANCZOS).filter(ImageFilter.MaxFilter(3)))
    half = sheet[: OUT[1]]
    keep = 1 - here[..., None] / 255
    half[..., :2] = (half[..., :2] * keep).astype(np.uint8)
    half[..., 2] = here
    sheet[OUT[1] :, :] = (sheet[OUT[1] :, :] * keep).astype(np.uint8)
    Image.fromarray(sheet).save(WEB / f"phe_{land}_dong.webp", quality=88, method=6)
