"""Gói 16 tướng vẽ bằng FLUX vào game: python goi_tuong_ve.py <chân dung vuông> <hình đứng 3:4> <assets>
tuong/ là chân dung đứng yên, tuong_toan_than/ là hình cả người, tuong_dong/ là chân dung thở nhẹ, lặp liền."""
import glob, math, os, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image

KHUNG, GIAY = 16, 150  # một nhịp thở 2,4 giây


def tho(anh, k):
    """Ngực nở và vai nhô lên theo nhịp thở, chân ảnh đứng yên nên không hở mép."""
    w, h = anh.size
    s = (1 - math.cos(2 * math.pi * k / KHUNG)) / 2
    moc = [h * i / 32 for i in range(33)]
    # nửa trên trôi lên cùng nhau nên mặt không bị méo, chỉ phần ngực giãn ra
    len_ = lambda y: 9 * s * (min(1, (h - y) / (h * .38)) ** 2 * (3 - 2 * min(1, (h - y) / (h * .38))))
    no = lambda y: .009 * s * math.exp(-(((y / h) - .86) / .13) ** 2)
    luoi = []
    for a, b in zip(moc, moc[1:]):
        ya, yb = min(h, a + len_(a)), min(h, b + len_(b))
        xa, xb = w * no(a) / 2, w * no(b) / 2
        luoi.append(((0, round(a), w, round(b)), (xa, ya, xb, yb, w - xb, yb, w - xa, ya)))
    return anh.transform(anh.size, Image.MESH, luoi, Image.BICUBIC).resize((512, 512), Image.LANCZOS)


def goi(viec):
    f, dung, ra = viec
    ma = os.path.basename(f)[:-4]
    mat = Image.open(f).convert('RGB').resize((1024, 1024), Image.LANCZOS)
    mat.resize((512, 512), Image.LANCZOS).save(f'{ra}/tuong/{ma}.webp', quality=90, method=6)
    ca = Image.open(f'{dung}/{ma}.png').convert('RGB').resize((880, 1184), Image.LANCZOS)
    ca.crop((0, 6, 880, 1171)).save(f'{ra}/tuong_toan_than/{ma}.webp', quality=88, method=6)
    k = [tho(mat, i) for i in range(KHUNG)]
    k[0].save(f'{ra}/tuong_dong/{ma}.webp', save_all=True, append_images=k[1:], duration=GIAY, loop=0, quality=68, method=4)
    return ma, *(os.path.getsize(f'{ra}/{d}/{ma}.webp') // 1024 for d in ('tuong', 'tuong_toan_than', 'tuong_dong'))


if __name__ == '__main__':
    cd, dung, ra = sys.argv[1:4]
    with ProcessPoolExecutor(4) as p:
        for x in p.map(goi, [(f, dung, ra) for f in sorted(glob.glob(f'{cd}/*.png'))]):
            print(*x, 'KB')
