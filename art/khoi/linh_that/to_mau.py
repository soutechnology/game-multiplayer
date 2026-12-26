"""Chỉnh màu sau khi chụp cho khớp ảnh gốc: bớt cam, đậm hơn, tương phản hơn."""
import numpy as np
from PIL import Image
def chinh(im):
    a = np.asarray(im.convert('RGBA')).astype('f4'); c = a[..., :3] / 255 * [.93, .985, 1.04]; c = np.clip(c, 0, 1); l = (c @ [.3, .55, .15])[..., None]; c = l + (c - l) * (1.12 - .42 * np.clip((c[..., :1] - c[..., 2:]) * 3.2, 0, 1)); c = np.clip(c, 0, 1) ** 1.22; c = c + .10 * np.sin((c - .35) * np.pi) * (c * (1 - c)) * 4 * .5
    a[..., :3] = np.clip(c, 0, 1) * 255; return Image.fromarray(a.astype('u1'), 'RGBA')
