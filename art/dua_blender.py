"""Đưa bộ hình, hiệu ứng và âm thanh trong art/trieu_blender vào assets/ để game dùng. Chạy lại bao nhiêu lần cũng được.

  python art/dua_blender.py

- 52 biểu tượng: thay hình cũ cùng mã bằng art/thay_hinh.py (svg và gói atlas icon).
- 7 mảnh giao diện: assets/ui/<mã>@2x.webp, giữ nguyên kích thước 2x để cắt 9 mảnh.
- 4 hiệu ứng: assets/hieu_ung/<mã>@2x.webp và .json đúng định dạng spritesheet của PixiJS, giữ lưới 4x3, ô 192px.
- 8 âm thanh: assets/am_thanh/<mã>.mp3, chép nguyên.

Cần: pip install pillow numpy
"""
import json, shutil, tempfile
from pathlib import Path
from PIL import Image
from thay_hinh import GOC, May, khung_bao

NGUON, ASSETS = GOC / 'art/trieu_blender', GOC / 'assets'
HIEU_UNG = ['trieu', 'chem', 'hoi_phuc', 'nang_cap']
# Hai hình này bị đặt tên ngược trong bộ nguồn: tấm bản đồ mang tên lien_minh, còn khiên và giáo mang tên ban_do.
DOI_TEN = {'icon_ban_do': 'icon_lien_minh', 'icon_lien_minh': 'icon_ban_do'}
COT, HANG, O, FPS = 4, 3, 192, 12


def webp(im, p):
    p.parent.mkdir(parents=True, exist_ok=True)
    im.save(p, 'WEBP', quality=92, method=6)


def bieu_tuong():
    with tempfile.TemporaryDirectory() as tam:
        vao = Path(tam)
        (vao / 'hinh').mkdir()
        for p in sorted((NGUON / 'out').glob('icon_*.png')):
            # Hình gốc chừa lề rộng cho bóng đổ, cắt sát để biểu tượng nhỏ vẫn đọc được.
            im = Image.open(p).convert('RGBA')
            im.crop(khung_bao(im)).save(vao / 'hinh' / f'{DOI_TEN.get(p.stem, p.stem)}.png')
        if not May(vao, ASSETS, thay=True, tam=False).chay():
            raise SystemExit('Có biểu tượng không đạt, xem lỗi ở trên.')


def giao_dien():
    dm = json.loads((ASSETS / 'danh-muc.json').read_text('utf8'))['ui']
    for ma, d in dm.items():
        im = Image.open(NGUON / 'out' / f'{ma}.png').convert('RGBA')
        if im.size != (d['rong'] * 2, d['cao'] * 2):
            raise SystemExit(f'{ma}: cần {d["rong"] * 2}x{d["cao"] * 2}, đang là {im.width}x{im.height}')
        webp(im, ASSETS / 'ui' / f'{ma}@2x.webp')
        (ASSETS / 'ui' / f'{ma}@2x.png').unlink(missing_ok=True)


def hieu_ung():
    for ma in HIEU_UNG:
        im = Image.open(NGUON / f'{ma}.png').convert('RGBA')
        if im.size != (COT * O, HANG * O):
            raise SystemExit(f'{ma}: cần {COT * O}x{HANG * O}, đang là {im.width}x{im.height}')
        webp(im, ASSETS / 'hieu_ung' / f'{ma}@2x.webp')
        ten = [f'{ma}_{i:02d}' for i in range(COT * HANG)]
        o = {'x': 0, 'y': 0, 'w': O, 'h': O}
        khung = {t: {'frame': {**o, 'x': i % COT * O, 'y': i // COT * O}, 'rotated': False, 'trimmed': False,
                     'spriteSourceSize': o, 'sourceSize': {'w': O, 'h': O}, 'anchor': {'x': .5, 'y': .5}} for i, t in enumerate(ten)}
        meta = {'image': f'{ma}@2x.webp', 'format': 'RGBA8888', 'size': {'w': im.width, 'h': im.height}, 'scale': '2', 'fps': FPS}
        (ASSETS / 'hieu_ung' / f'{ma}@2x.json').write_text(json.dumps({'frames': khung, 'animations': {ma: ten}, 'meta': meta}), 'utf8')


def am_thanh():
    (ASSETS / 'am_thanh').mkdir(exist_ok=True)
    for p in sorted((NGUON / 'sfx').glob('*.mp3')):
        shutil.copyfile(p, ASSETS / 'am_thanh' / p.name)


if __name__ == '__main__':
    bieu_tuong()
    giao_dien()
    hieu_ung()
    am_thanh()
    print('Đã đưa bộ Blender vào assets/.')
