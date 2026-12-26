"""Vẽ lớp chỉ chỗ chuyển động cho năm cảnh của trang chọn phe. Mỗi tệp `_dong` gồm hai nửa chồng dọc, client/src/site/landMotion.ts đọc:
nửa trên đỏ là vải và tóc bay (càng sáng càng bay nhiều), lục là mây khói trôi, lam là người đứng trước;
nửa dưới đỏ là lửa, lục là chỗ tự sáng (tinh thể, đèn), lam là mặt nước hoặc cỏ.
Phe có cảnh trống `_trong` (tướng nằm trong phim, xem phim_phe.py) thì đọc cảnh đó và để trống phần người.
Dùng: pip install onnxruntime; python3 lop_dong_phe.py <isnet-general-use.onnx của rembg> [phe ...]. Đổi tranh thì sửa lại các khung dưới đây.
"""
import sys
from pathlib import Path
import numpy as np
import onnxruntime
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, binary_opening

WEB = Path(__file__).resolve().parents[3] / "assets/web"
SIZE = (1000, 567)  # Mọi toạ độ dưới đây tính trên cỡ này.
OUT = (720, 408)
ANY = lambda r, g, b: r > -1
RED = lambda r, g, b: (r > g * 1.7) & (r > b * 1.35) & (r > 45)
BLUE = lambda r, g, b: (b > r * 1.25) & (b > 40)
HAIR = lambda r, g, b: (r > g * 1.35) & (r > b * 1.5) & (r < 225)
PURPLE = lambda r, g, b: (b > g * 1.35) & (r > g * 1.05)
YELLOW = lambda r, g, b: (r > b * 1.8) & (r > 90)
FIRE = lambda r, g, b: (r > 205) & (g > 85) & (r - b > 105)
CRYSTAL = lambda r, g, b: (b > 125) & (r > 100) & (b > g * 1.45) & (r > g * 1.2)
WATER = lambda r, g, b: (b > r * 0.86) & (g > r * 0.8) & (r + g + b > 105)

# cloth: (màu, trục, chỗ buộc, ngọn, đa giác hoặc khung, độ mạnh). Trục 0 là ngang, 1 là dọc.
SCENES = {
    "lam_uoc": dict(cloth=[
        (ANY, 1, 134, 270, (30, 134, 83, 272), 1), (ANY, 1, 160, 222, (511, 158, 539, 224), 1), (ANY, 1, 262, 362, (486, 262, 524, 364), 1),
        (ANY, 1, 338, 440, (678, 338, 726, 440), 1), (ANY, 1, 172, 325, (864, 172, 914, 326), 1),
        (ANY, 0, 244, 0, [(0, 0), (224, 0), (159, 45), (44, 95), (0, 110)], .55), (ANY, 1, 90, 0, [(314, 0), (1000, 0), (1000, 80), (884, 70), (584, 30), (334, 60)], .3),
        (ANY, 1, 430, 567, [(0, 440), (59, 530), (74, 567), (0, 567)], .7),
    ], drift=[(314, 280, 984, 520), (84, 300, 314, 440)], fire=[(122, 370, 154, 420), (616, 408, 652, 442), (804, 130, 849, 160)], glow=None, ground=None),
    "ky_nguyen": dict(cloth=[
        (RED, 1, 188, 285, (45, 188, 112, 290), 1), (RED, 1, 252, 328, (472, 250, 522, 330), 1),
        (RED, 0, 290, 135, [(125, 240), (290, 225), (290, 300), (262, 388), (225, 390), (125, 290)], 1), (HAIR, 0, 325, 205, [(195, 130), (240, 90), (320, 88), (330, 130), (300, 215), (200, 215)], 1),
        (RED, 0, 206, 140, (135, 112, 210, 208), .9), (RED, 1, 285, 392, (340, 285, 378, 394), .45),
    ], drift="sky", sky=300, fire=[], glow=None, ground=("grass", 372)),
    "hai_dang": dict(cloth=[
        (BLUE, 0, 441, 481, (440, 284, 482, 334), 1), (BLUE, 0, 538, 601, (536, 240, 604, 306), 1), (BLUE, 0, 644, 698, (642, 262, 700, 312), 1), (BLUE, 0, 740, 806, (738, 262, 808, 330), 1),
    ], drift="sky", sky=285, fire=[(566, 310, 596, 332), (721, 310, 976, 345), (921, 60, 961, 95)], glow=[(104, 60, 164, 134)], ground=("water", 298)),
    "thach_tran": dict(cloth=[
        (PURPLE, 1, 83, 202, (24, 82, 92, 204), 1), (PURPLE, 1, 262, 332, (494, 260, 542, 334), 1), (PURPLE, 1, 312, 372, (655, 310, 714, 374), 1), (PURPLE, 1, 265, 388, (250, 262, 302, 392), .55),
    ], drift="sky", sky=200, fire=[(100, 300, 190, 345), (370, 230, 450, 290), (380, 330, 440, 350), (530, 340, 690, 410)], glow=CRYSTAL, ground=None),
    "sa_lu": dict(cloth=[
        (YELLOW, 0, 40, 128, (40, 178, 128, 312), 1), (YELLOW, 0, 447, 520, (446, 288, 522, 368), 1), (YELLOW, 0, 555, 592, (554, 346, 594, 402), 1),
        (YELLOW, 0, 330, 420, [(312, 200), (345, 215), (365, 240), (422, 270), (418, 285), (365, 286), (310, 240)], 1), (YELLOW, 1, 260, 440, (185, 260, 262, 446), .4),
    ], drift="sky", sky=300, fire=[(368, 18, 420, 92), (132, 158, 184, 222), (100, 330, 138, 378), (500, 368, 532, 412)], glow=None, ground=None),
}

model = onnxruntime.InferenceSession(sys.argv[1])


def person(image):
    """Cắt riêng người: chỉ đưa cho mô hình phần bên trái, nơi tướng đứng."""
    k = image.width / SIZE[0]
    crop = image.crop((int(62 * k), 0, int(573 * k), image.height))
    x = np.asarray(crop.resize((1024, 1024))).astype(np.float32) / 255 - 0.5
    y = model.run(None, {model.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0][0, 0]
    whole = Image.new("L", image.size)
    whole.paste(Image.fromarray(((y - y.min()) / np.ptp(y) * 255).astype(np.uint8)).resize(crop.size), (int(62 * k), 0))
    return np.asarray(whole.resize(SIZE, Image.LANCZOS)).astype(np.float32) / 255


def inside(area):
    shape = Image.new("L", SIZE)
    pen = ImageDraw.Draw(shape)
    pen.polygon(area, fill=255) if isinstance(area, list) else pen.rectangle(area, fill=255)
    return np.asarray(shape) > 0


rows, columns = np.mgrid[0 : SIZE[1], 0 : SIZE[0]].astype(np.float32)
for name, scene in SCENES.items():
    if sys.argv[2:] and name not in sys.argv[2:]:
        continue
    empty = WEB / f"phe_{name}_trong.webp"
    image = Image.open(empty if empty.exists() else WEB / f"phe_{name}.webp").convert("RGB")
    pixels = np.asarray(image.resize(SIZE, Image.LANCZOS)).astype(np.float32)
    rgb = pixels.transpose(2, 0, 1)
    body = np.zeros(SIZE[::-1], np.float32) if empty.exists() else person(image)
    top, low = np.zeros((*SIZE[::-1], 3), np.float32), np.zeros((*SIZE[::-1], 3), np.float32)
    for colour, axis, root, tip, area, power in scene["cloth"]:
        cloth = inside(area) & colour(*rgb)
        cloth = gaussian_filter((cloth if colour is ANY else binary_opening(cloth)).astype(np.float32), 4 if colour is ANY else 1.6)
        ramp = np.clip(((rows if axis else columns) - root) / (tip - root), 0, 1)
        top[..., 0] = np.maximum(top[..., 0], cloth * ramp * power)
    away = np.clip(distance_transform_edt(body < 0.2) / 14, 0, 1) if body.any() else np.ones_like(body)
    if scene["drift"] == "sky":
        # Trời là chỗ ít nét. Lùi xa đường viền để mây trôi không kéo theo cảnh vật.
        grey = pixels.mean(2)
        detail = gaussian_filter(np.abs(grey - gaussian_filter(grey, 1.5)), 2)
        sky = binary_opening((rows < scene["sky"]) & (detail < 3.4) & (body < 0.2), iterations=3)
        padded = np.pad(sky, ((1, 0), (1, 1)), constant_values=True)
        top[..., 1] = gaussian_filter(np.clip(distance_transform_edt(padded)[1:, 1:-1] / 16, 0, 1), 2)
    else:
        for area in scene["drift"]:
            top[..., 1] = np.maximum(top[..., 1], gaussian_filter(inside(area).astype(np.float32), 26))
        top[..., 1] *= away
    top[..., 2] = body
    for area in scene["fire"]:
        low[..., 0] = np.maximum(low[..., 0], gaussian_filter((inside(area) & FIRE(*rgb)).astype(np.float32), 1.6) * 1.2)
    if callable(scene["glow"]):
        low[..., 1] = gaussian_filter((scene["glow"](*rgb) & (body < 0.5) & (rows > 195) & (top[..., 0] < 0.05) & (gaussian_filter(rgb[2] - rgb[1], 3) > 62)).astype(np.float32), 1.8)
    elif scene["glow"]:
        low[..., 1] = gaussian_filter((inside(scene["glow"][0]) & (rgb[0] > 215) & (rgb[1] > 150)).astype(np.float32), 1.8)
    if scene["ground"]:
        kind, line = scene["ground"]
        field = (rows > line) & (body < 0.3) & (WATER(*rgb) if kind == "water" else True)
        low[..., 2] = gaussian_filter(binary_opening(field, iterations=2).astype(np.float32), 3) * away * np.clip((rows - line) / 40, 0, 1)
    sheet = Image.new("RGB", (OUT[0], OUT[1] * 2))
    for i, half in enumerate((top, low)):
        sheet.paste(Image.fromarray((half.clip(0, 1) * 255).astype(np.uint8)).resize(OUT, Image.LANCZOS), (0, OUT[1] * i))
    sheet.save(WEB / f"phe_{name}_dong.webp", quality=80, method=6)
