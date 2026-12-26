"""Đồ bay trong trận và mảnh văng: tên, lao, đá ném, bầu lửa, mảnh đá, mảnh gỗ, dải lá. Đầu quay về bên phải, mã game xoay theo đường bay.
python dan.py <thư mục ra>. Ra dan@2x."""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from PIL import Image
import canh
from do_vat import coc, tang, khop_x, phien, pha
from nhan_vat import GO, XUONG, DAY
import numpy as np

O = (112, 56)  # mỗi hình một ô, cỡ gốc 2x
KHUNG = 2.0    # bề ngang ô tính theo đơn vị cảnh


def ten(c):
    coc(c, (-.8, 0, 0), (.62, 0, 0), .036, GO)
    coc(c, (.56, 0, 0), (.93, 0, 0), .085, XUONG, nhon=.3, loai='xuong')
    n = 14
    g = np.random.RandomState(2)
    goc = np.stack([np.linspace(-.82, -.5, n), np.zeros(n), np.zeros(n)], 1)
    dau = np.where(np.arange(n) % 2, 1, -1)
    phien(goc, np.stack([-np.ones(n), dau * .15, dau * .9], 1), np.tile([0, -1, 0], (n, 1)), .24, .10, pha(['#e9dcc0', '#c8b48a'], n, g), cha=c)


def lao(c):
    coc(c, (-.9, 0, 0), (.45, 0, 0), .055, GO)
    coc(c, (.38, 0, 0), (.95, 0, 0), .13, XUONG, nhon=.5, loai='xuong')
    coc(c, (.30, 0, 0), (.44, 0, 0), .095, DAY, loai='vai')


def da(c): tang(c, (0, 0, 0), .40, seed=4, bet=.9)


def binh(c):
    coc(c, (-.36, 0, 0), (.30, 0, 0), .34, '#c98a3e', loai='da_tang', thon=.6)
    coc(c, (.26, 0, 0), (.46, 0, 0), .15, '#7a4a20', loai='vai')
    coc(c, (.02, 0, 0), (.07, 0, 0), .30, '#7a4a20', loai='vai', thon=1)


def manh(seed, r):
    return lambda c: tang(c, (0, 0, 0), r, seed=seed, bet=.62)


def go(c): coc(c, (-.5, 0, -.1), (.5, 0, .12), .10, GO, seed=3)


HINH = {'ten': ten, 'lao': lao, 'da': da, 'binh': binh, 'manh_0': manh(1, .42), 'manh_1': manh(7, .36), 'manh_2': manh(12, .40), 'go': go}


def main(ra):
    khung, w, h = {}, O[0], O[1]
    tam = Image.new('RGBA', (4 * (w + 4), 2 * (h + 4)))
    for i, (ma, ve) in enumerate(HINH.items()):
        canh.moi(w * 2, h * 2, 48)
        c = khop_x('goc', None)
        ve(c)
        canh.may(18, (0, 0, 0), KHUNG)
        canh.nang(1.05)
        canh.xuat('/tmp/dan.png')
        x, y = i % 4 * (w + 4) + 2, i // 4 * (h + 4) + 2
        tam.paste(Image.open('/tmp/dan.png').convert('RGBA').resize((w, h), Image.LANCZOS), (x, y))
        khung[ma] = {'frame': {'x': x, 'y': y, 'w': w, 'h': h}, 'sourceSize': {'w': w, 'h': h}, 'spriteSourceSize': {'x': 0, 'y': 0, 'w': w, 'h': h}, 'anchor': {'x': .5, 'y': .5}}
    tam.save(f'{ra}/dan@2x.webp', quality=90, method=6)
    json.dump({'frames': khung, 'meta': {'image': 'dan@2x.webp', 'scale': '2', 'size': {'w': tam.width, 'h': tam.height}}}, open(f'{ra}/dan@2x.json', 'w'), separators=(',', ':'))


if __name__ == '__main__': main(sys.argv[1])
