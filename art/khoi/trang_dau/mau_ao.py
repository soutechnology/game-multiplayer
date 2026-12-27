"""Nhuộm chỗ vải xanh lam trong tranh sang màu phe. Cùng công thức với client/src/site/dye.ts."""
import numpy as np
from PIL import Image


def nhuom(hinh, mau):
    """Đổi riêng chỗ xanh lam sang màu phe, giữ nguyên sáng tối của vải."""
    hinh = hinh.convert('RGBA')
    h, s, v = (np.asarray(k, 'f4') / 255 for k in hinh.convert('RGB').convert('HSV').split())
    dich_h, dich_s, dich_v = (k / 255 for k in Image.new('RGB', (1, 1), f'#{mau:06x}').convert('HSV').getpixel((0, 0)))
    # Mép hai đầu dải màu chuyển dần để không lộ viền.
    he = np.clip((h * 360 - 170) / 15, 0, 1) * np.clip((265 - h * 360) / 15, 0, 1) * np.clip((s - .08) / .08, 0, 1)
    moi = np.stack([np.full_like(h, dich_h), np.clip(s * dich_s / .45, 0, 1), np.clip(v * (1.35 if 30 < dich_h * 360 < 60 else .55 + .55 * dich_v), 0, 1)], -1)
    moi = np.asarray(Image.fromarray((moi * 255).round().astype('u1'), 'HSV').convert('RGB'), 'f4')
    cu = np.asarray(hinh.convert('RGB'), 'f4')
    ra = Image.fromarray((cu + (moi - cu) * he[..., None]).round().astype('u1'), 'RGB')
    ra.putalpha(hinh.getchannel('A'))
    return ra
