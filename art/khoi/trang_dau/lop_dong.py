"""Vẽ lớp chỉ chỗ chuyển động cho tranh bìa: đỏ là cờ bay sang phải, lam là tóc và áo choàng bay sang trái, lục là trời.
Càng sáng càng lay nhiều. Dùng: python3 lop_dong.py, đọc và ghi trong assets/web. Đổi tranh bìa thì phải sửa lại các đa giác dưới đây.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, binary_opening

WEB = Path(__file__).resolve().parents[3] / "assets/web"
RED = lambda r, g, b: (r > g * 1.7) & (r > b * 1.35) & (r > 45)
BLUE = lambda r, g, b: (b > r * 1.25) & (b > 40)
HAIR = lambda r, g, b: (r > g * 1.45) & (r > b * 1.5) & (r < 215)

# Mỗi mảnh: kênh màu, màu cần có, x ở gốc (chỗ buộc, đứng yên), x ở ngọn (bay nhiều nhất), đa giác theo điểm ảnh của tranh gốc.
SCENES = {
    # Tranh gốc 1344x768, cắt bớt đáy.
    "bia_chinh": (1344, 768 * 1440 / 1463, 0, [
        (0, RED, 8, 180, [(8, 40), (185, 80), (185, 190), (8, 160)]), (0, RED, 0, 85, [(0, 140), (90, 145), (90, 225), (0, 215)]),
        (0, RED, 294, 440, [(294, 95), (445, 130), (445, 210), (294, 190)]), (0, RED, 200, 365, [(200, 140), (289, 140), (289, 185), (370, 195), (370, 280), (200, 270)]),
        (0, BLUE, 1078, 1270, [(1078, 68), (1275, 110), (1275, 185), (1078, 170)]), (0, BLUE, 1150, 1330, [(1190, 130), (1344, 140), (1344, 250), (1215, 262)]),
        (0, BLUE, 1020, 1150, [(1022, 145), (1072, 150), (1150, 175), (1150, 235), (1022, 210)]), (0, BLUE, 1084, 1150, [(1084, 150), (1150, 160), (1150, 240), (1084, 225)]),
        (2, HAIR, 548, 412, [(556, 60), (520, 40), (440, 45), (405, 120), (420, 172), (500, 170), (548, 120)]), (2, RED, 510, 395, [(515, 158), (470, 165), (388, 205), (400, 245), (470, 258), (500, 215)]),
    ], [(0, 0), (1344, 0), (1344, 90), (1000, 200), (900, 290), (430, 290), (400, 200), (0, 90)]),
    # Tranh gốc 1536x672, cắt hai mép.
    "bia_ngang": (2340 / 1.60714, 672, 40.2, [
        (0, RED, 54, 210, [(54, 35), (215, 65), (215, 160), (54, 120)]), (0, RED, 0, 110, [(0, 90), (47, 92), (115, 100), (115, 200), (0, 195)]),
        (0, RED, 360, 490, [(360, 75), (495, 105), (495, 190), (360, 165)]), (0, RED, 265, 420, [(270, 120), (352, 115), (352, 160), (425, 185), (425, 235), (265, 235)]),
        (0, BLUE, 1206, 1420, [(1206, 60), (1465, 110), (1465, 235), (1300, 235), (1270, 160)]), (0, BLUE, 1148, 1280, [(1148, 120), (1196, 122), (1262, 150), (1275, 205), (1148, 190)]),
        (2, HAIR, 665, 535, [(672, 55), (640, 38), (560, 45), (530, 110), (545, 150), (620, 145), (665, 105)]), (2, RED, 630, 520, [(632, 140), (590, 148), (512, 188), (525, 218), (590, 228), (618, 190)]),
    ], [(0, 0), (1536, 0), (1536, 60), (1080, 160), (1000, 250), (540, 250), (500, 160), (0, 60)]),
    "bia_doc": (704, 1520, 0, [
        (0, RED, -30, 75, [(0, 320), (80, 360), (70, 450), (0, 440)]),
        (2, HAIR, 208, 35, [(215, 240), (150, 226), (60, 255), (25, 330), (50, 400), (150, 385), (205, 320)]), (2, RED, 150, 0, [(155, 395), (100, 405), (0, 455), (0, 500), (90, 545), (150, 480)]),
    ], [(0, 0), (704, 0), (704, 500), (430, 540), (300, 540), (0, 300)]),
}

for name, (width, height, left, pieces, sky) in SCENES.items():
    image = Image.open(WEB / f"{name}.webp").convert("RGB")
    size = (image.width // 2, image.height // 2)
    pixels = np.asarray(image.resize(size, Image.LANCZOS)).astype(np.float32)
    k = size[0] / width
    assert abs(size[1] / height - k) < 0.02, name

    def inside(polygon):
        shape = Image.new("L", size)
        ImageDraw.Draw(shape).polygon([((x - left) * k, y * k) for x, y in polygon], fill=255)
        return np.asarray(shape) > 0

    columns = np.arange(size[0])[None] / k + left
    out = np.zeros((size[1], size[0], 3), np.float32)
    for channel, colour, root, tip, polygon in pieces:
        cloth = binary_opening(inside(polygon) & colour(*pixels.transpose(2, 0, 1)), iterations=1)
        cloth = gaussian_filter(cloth.astype(np.float32), 2.2 * k)
        out[..., channel] = np.maximum(out[..., channel], cloth * np.clip((columns - root) / (tip - root), 0, 1))
    # Trời là chỗ ít nét. Lùi xa người và vũ khí để mây trôi không kéo theo đường viền.
    grey = pixels.mean(2)
    detail = gaussian_filter(np.abs(grey - gaussian_filter(grey, 1.5 * k)), 2 * k)
    open_sky = inside(sky) & (detail < 2.6) & (gaussian_filter(grey, k) > 92)
    open_sky = binary_opening(open_sky, iterations=int(3 * k))
    padded = np.pad(open_sky, ((1, 0), (1, 1)), constant_values=True)  # Mép tranh không phải là đường viền.
    out[..., 1] = np.clip(distance_transform_edt(padded)[1:, 1:-1] / (26 * k), 0, 1)
    out[..., 1] = gaussian_filter(out[..., 1], 3 * k)
    Image.fromarray((out.clip(0, 1) * 255).astype(np.uint8)).resize((size[0] // 2, size[1] // 2), Image.LANCZOS).save(WEB / f"{name}_dong.webp", quality=80)
