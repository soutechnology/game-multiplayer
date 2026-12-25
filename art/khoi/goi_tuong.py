"""Gói tướng vào game: python goi_tuong.py <chân dung> <cả người> <khung cử động> <assets>. Chân dung 512, cả người 720x953, cử động là WebP lặp 10 khung mỗi giây."""
import sys, os, glob
from PIL import Image
def main(cd, tt, dong, ra):
    for d in ('tuong', 'tuong_toan_than', 'tuong_dong'): os.makedirs(f'{ra}/{d}', exist_ok=True)
    for f in sorted(glob.glob(f'{cd}/*.png')):
        m = os.path.basename(f)[:-4]; Image.open(f).convert('RGB').resize((512, 512), Image.LANCZOS).save(f'{ra}/tuong/{m}.webp', quality=90, method=6)
        Image.open(f'{tt}/{m}.png').convert('RGB').save(f'{ra}/tuong_toan_than/{m}.webp', quality=86, method=6)
        k = [Image.open(x).convert('RGB') for x in sorted(glob.glob(f'{dong}/{m}_[0-9][0-9].png'))]; k[0].save(f'{ra}/tuong_dong/{m}.webp', save_all=True, append_images=k[1:], duration=100, loop=0, quality=72, method=4)
        print(m, len(k), *(os.path.getsize(f'{ra}/{d}/{m}.webp') // 1024 for d in ('tuong', 'tuong_toan_than', 'tuong_dong')), 'KB')
if __name__ == '__main__': main(*sys.argv[1:5])
