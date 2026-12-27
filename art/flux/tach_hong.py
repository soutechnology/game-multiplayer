"""Tách vật khỏi nền hồng tím đặc (dùng cho vật nhiều khe hở như giàn giáo): python tach_hong.py <tranh.png> <ra.webp> [bề ngang]"""
import sys
import numpy as np
from PIL import Image
v = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype('f4')
hong = np.minimum(v[..., 0], v[..., 2]) - v[..., 1]                 # độ hồng tím của từng điểm
a = np.clip(1 - (hong - 20) / 100, 0, 1)
v[..., 0] -= np.clip(hong, 0, None) * (hong > 0); v[..., 2] -= np.clip(hong, 0, None) * (hong > 0)   # khử ánh hồng ở viền
im = Image.fromarray(np.dstack([v.clip(0, 255), a * 255]).astype('u1'))
im = im.crop(im.getchannel('A').point(lambda q: 255 * (q > 40)).getbbox())
rong = int(sys.argv[3]) if len(sys.argv) > 3 else 384
im.resize((rong, round(im.height * rong / im.width)), Image.LANCZOS).save(sys.argv[2], quality=88, method=6)
print(im.size)
