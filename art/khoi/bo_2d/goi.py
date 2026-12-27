"""Ghép khung chụp bằng chup.mjs thành gói hình 2D cho game: python goi.py <thư mục khung> <thư mục ra> <mã> …
Gói 2D nhờ vậy trông đúng như lính 3D. Lớp _mau là chỗ nhuộm theo phe: điểm ảnh khác nhau giữa bản chụp màu trắng và màu đen."""
import json, sys, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from xep import xep, be_rong

LEFT, RIGHT = ('tn', 't', 'tb'), ('n', 'dn', 'd', 'db', 'b')
ACTIONS = {'dung': 4, 'di': 8, 'danh': 8, 'guc': 6}

def layers(folder, name, scale):
    """Một khung: hình thường và lớp nhuộm phe, đã thu về cỡ trong gói."""
    open_ = lambda tone: Image.open(f'{folder}/{name}.{tone}.png').convert('RGBA')
    grey, white, black = open_('grey'), open_('white'), open_('black')
    diff = np.asarray(white, np.int16)[..., :3] - np.asarray(black, np.int16)[..., :3]
    mask = np.clip((diff.max(-1) - 6) / 60, 0, 1)
    tint = np.array(white); tint[..., 3] = (tint[..., 3] * mask).astype(np.uint8); tint[tint[..., 3] == 0] = 0
    size = (max(1, round(grey.width * scale)), max(1, round(grey.height * scale)))
    return grey.resize(size, Image.LANCZOS), Image.fromarray(tint).resize(size, Image.LANCZOS)

def pack(folder, out, code, directions, suffix, shrink=1.0, most=2048):
    anchors = json.load(open(f'{folder}/{code}/neo.json'))
    names = [f'{a}_{d}_{i:02d}' for a, n in ACTIONS.items() for d in directions for i in range(n)]
    scale = .5 * shrink
    pictures = {n: layers(f'{folder}/{code}', n, scale) for n in names}
    # Cỡ ô chung: đủ chứa mọi khung khi đặt chân vào cùng một chỗ, chân luôn ở giữa chiều ngang.
    at = {n: (anchors[n][0] * scale, anchors[n][1] * scale) for n in names}
    half = int(np.ceil(max(max(x, pictures[n][0].width - x) for n, (x, _) in at.items())))
    above = int(np.ceil(max(y for _, y in at.values())))
    below = int(np.ceil(max(pictures[n][0].height - y for n, (_, y) in at.items())))
    width, height = 2 * half, above + below
    for layer, tail in ((0, ''), (1, '_mau')):
        boxes, cut = {}, {}
        for n in names:
            picture = pictures[n][layer]
            box = picture.getchannel('A').point(lambda v: 255 * (v > 3)).getbbox() or (0, 0, 1, 1)
            boxes[n], cut[n] = box, picture.crop(box)
        sizes = {n: c.size for n, c in cut.items()}
        sheet_width = be_rong(sizes, most)
        places, sheet_height = xep(sizes, sheet_width)
        if sheet_height > most: return pack(folder, out, code, directions, suffix, shrink * .95, most)
        sheet = Image.new('RGBA', (sheet_width, sheet_height)); frames = {}
        for n in names:
            (x, y), (w, h) = places[n], sizes[n]
            sheet.paste(cut[n], (x, y))
            left = round(half - at[n][0]) + boxes[n][0]; top = round(above - at[n][1]) + boxes[n][1]
            frames[f'{code}_{n}{tail}'] = {'frame': {'x': x, 'y': y, 'w': w, 'h': h}, 'rotated': False, 'trimmed': True,
                'spriteSourceSize': {'x': left, 'y': top, 'w': w, 'h': h}, 'sourceSize': {'w': width, 'h': height},
                'anchor': {'x': .5, 'y': round(above / height, 4)}}
        file = f'{code}{suffix}{tail}@2x'
        sheet.save(f'{out}/{file}.webp', quality=88, alpha_quality=92, method=5)
        animations = {f'{code}_{a}_{d}{tail}': [f'{code}_{a}_{d}_{i:02d}{tail}' for i in range(n)] for a, n in ACTIONS.items() for d in directions}
        meta = {'app': 'trieu-rut', 'image': file + '.webp', 'format': 'RGBA8888', 'size': {'w': sheet_width, 'h': sheet_height}, 'scale': f'{2 * shrink:g}'}
        json.dump({'frames': frames, 'animations': animations, 'meta': meta}, open(f'{out}/{file}.json', 'w'), separators=(',', ':'))
        print(file, sheet_width, sheet_height, f'{shrink:.2f}')

if __name__ == '__main__':
    for code in sys.argv[3:]:
        pack(sys.argv[1], sys.argv[2], code, RIGHT, '')
        pack(sys.argv[1], sys.argv[2], code, LEFT, '_trai')
