"""Vẽ khung, thẻ, nút và thanh của giao diện theo kiểu đá đẽo, khớp với khung đá phòng tướng (art/khung_da.py).

Mỗi tệp là một hình cắt chín mảnh: lề (số trước dấu / trong client/src/style.css) giữ nguyên, phần giữa được kéo giãn.
Phần giữa vẽ rộng hơn lề nhiều để vân đá không bị kéo nhoè trên bảng to.
Chạy: python3 art/giao_dien_da.py
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates

UI = Path(__file__).resolve().parent.parent / "assets/ui"
RIM = (156, 122, 82)


def noise(h, w, scale, rng):
    """Nhiễu mượt trong khoảng -1..1, ô to cỡ `scale` điểm."""
    a = gaussian_filter(rng.standard_normal((h, w)), scale, mode="wrap")
    return (a / (np.abs(a).max() + 1e-9)).astype(np.float32)


def stone(name, w, h, radius, face, rim=RIM, edge=0, drop=6, grain=1.0, sunk=False):
    """Một phiến đá: `edge` là bề dày viền đá quanh mặt (0 thì cả phiến một màu), `sunk` là mặt lõm xuống."""
    rng = np.random.default_rng(sum(map(ord, name)))
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    top, bottom = 2.0, h - 2.0 - drop
    r = min(radius, (bottom - top) / 2, (w - 4) / 2)
    qx = np.abs(x + 0.5 - w / 2) - (w / 2 - 2 - r)
    qy = np.abs(y + 0.5 - (top + bottom) / 2) - ((bottom - top) / 2 - r)
    # Cạnh đá đẽo không thẳng tuyệt đối.
    sdf = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r + noise(h, w, 5, rng) * 1.6 * grain
    inside = np.clip(0.5 - sdf, 0, 1)
    depth = distance_transform_edt(inside > 0.5).astype(np.float32)

    colour = np.empty((h, w, 3), np.float32)
    colour[:] = face
    on_rim = np.zeros((h, w), np.float32)
    if edge:
        on_rim = np.clip(edge - depth + 0.5, 0, 1)
        colour += (np.array(rim, np.float32) - colour) * on_rim[..., None]

    # Vân đá: mảng loang, hạt nhỏ, và vài chỗ sứt tối trên viền.
    strong = grain * np.where(on_rim > 0.5, 1.0, 0.42)
    colour *= 1 + (noise(h, w, 9, rng) * 0.13 + noise(h, w, 2.2, rng) * 0.10 + noise(h, w, 0.6, rng) * 0.07)[..., None] * strong[..., None]
    pits = np.clip((noise(h, w, 1.8, rng) - 0.42) * 4, 0, 1) * (on_rim if edge else 1)
    colour *= 1 - (pits * 0.32 * grain)[..., None]

    # Vát mép: sáng ở trên bên trái, tối ở dưới bên phải.
    bevel = min(7.0, (bottom - top) / 6)
    height = gaussian_filter(np.clip(depth / bevel, 0, 1) * bevel + noise(h, w, 3, rng) * 1.3 * grain, 0.8)
    if edge:
        groove = np.clip((depth - edge) / 3.0, 0, 1)
        height += np.where(depth > edge, (1 - groove) * (3.5 if sunk else -2.5) - (3.0 if sunk else 0), 0)
    gy, gx = np.gradient(height)
    colour *= np.clip(1 + (gy * 0.34 + gx * 0.2), 0.45, 1.55)[..., None]
    if edge:
        seam = np.exp(-((depth - edge - 1) ** 2) / 2.2)
        colour *= 1 - (seam * 0.45)[..., None]
    colour *= (1 - 0.55 * np.clip(1.6 - depth, 0, 1))[..., None]  # Đường viền tối quanh phiến.

    shadow = gaussian_filter(map_coordinates(inside, [y - drop + 1, x], order=1), 1.6) * 0.55
    alpha = inside + shadow * (1 - inside)
    rgb = colour.clip(0, 255) * inside[..., None] + np.array((22, 14, 10), np.float32) * (shadow * (1 - inside))[..., None]
    rgb /= np.maximum(alpha, 1e-6)[..., None]
    out = np.dstack([rgb.clip(0, 255), alpha * 255]).astype(np.uint8)
    Image.fromarray(out, "RGBA").save(UI / f"{name}@2x.webp", quality=90, method=6)


def carved(name, corner, face=None):
    """Bảng to lấy đúng khung đá buộc dây của phòng tướng. `corner`: góc khung rộng bao nhiêu điểm, bằng lề cắt trong CSS.
    Có `face` thì thay lòng tối bằng mặt đá sáng, để chữ sẫm vẫn đọc được."""
    frame = Image.open(UI / "ui_khung_da@2x.webp").convert("RGBA")
    k = corner / 128
    frame = frame.resize((round(frame.width * k), round(frame.height * k)), Image.LANCZOS)
    if face is not None:
        w, h = frame.size
        inset = round(66 * k)
        rng = np.random.default_rng(sum(map(ord, name)))
        colour = np.empty((h - 2 * inset, w - 2 * inset, 3), np.float32)
        colour[:] = face
        colour *= 1 + (noise(*colour.shape[:2], 9, rng) * 0.05 + noise(*colour.shape[:2], 1.5, rng) * 0.035)[..., None]
        y, x = np.mgrid[0 : colour.shape[0], 0 : colour.shape[1]]
        rim = np.minimum(np.minimum(x, colour.shape[1] - 1 - x), np.minimum(y, colour.shape[0] - 1 - y))
        colour *= (1 - 0.3 * np.exp(-rim / 5))[..., None]  # Bóng của gờ đá đổ vào lòng bảng.
        frame.paste(Image.fromarray(colour.clip(0, 255).astype(np.uint8)), (inset, inset))
    frame.save(UI / f"{name}@2x.webp", quality=90, method=6)


# Bảng to.
carved("ui_khung", 62, face=(233, 221, 192))
carved("ui_khung_toi", 56)
# Thẻ: viền đá mảnh quanh một mặt đá mịn.
stone("ui_the", 320, 320, 18, (231, 217, 184), edge=9)
stone("ui_the_chon", 320, 320, 18, (236, 184, 92), rim=(176, 112, 40), edge=10)
# Nút: hổ phách là nút chính (chữ sẫm), đá nâu là nút phụ (chữ trắng), đá xám là nút khoá.
stone("ui_nut", 400, 112, 24, (232, 164, 62), rim=(188, 118, 44), edge=9, grain=0.8)
stone("ui_nut_phu", 400, 112, 24, (104, 80, 58), edge=9)
stone("ui_nut_khoa", 400, 112, 24, (118, 114, 108), rim=(142, 137, 128), edge=8)
stone("ui_nut_dong", 112, 112, 56, (168, 56, 40), rim=(150, 92, 62), edge=9, grain=0.8)
# Thanh đầu bảng, ô số liệu, nút tròn ở thanh dưới.
stone("ui_dau", 400, 112, 24, (66, 50, 38), edge=10)
stone("ui_vien", 400, 88, 22, (58, 44, 34), edge=7)
stone("ui_bong", 144, 144, 72, (70, 53, 40), edge=15)
stone("ui_bong_chon", 144, 144, 72, (228, 156, 56), rim=(184, 128, 62), edge=15, grain=0.8)
# Thanh tiến trình.
stone("ui_thanh", 192, 48, 14, (240, 170, 56), drop=2, grain=0.5)
stone("ui_thanh_nen", 208, 64, 26, (34, 25, 20), edge=9, drop=4, sunk=True)
