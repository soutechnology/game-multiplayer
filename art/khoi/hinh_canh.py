"""Hình nhỏ của mỏ, bãi cá và cột cờ trong các bảng, cắt từ những tấm đã gói: python hinh_canh.py ../../assets"""
import json, sys
import numpy as np
from PIL import Image, ImageChops
from goi_vat import PHE


def khung(ra, tam, ten):
    d = json.load(open(f'{ra}/canh/{tam}@2x.json')); f = d['frames'][ten]; k, o, s = f['frame'], f['spriteSourceSize'], f['sourceSize']
    A = Image.open(f'{ra}/canh/{tam}@2x.webp').convert('RGBA'); S = Image.new('RGBA', (s['w'], s['h'])); S.paste(A.crop((k['x'], k['y'], k['x'] + k['w'], k['y'] + k['h'])), (o['x'], o['y'])); return S, f['anchor']['y']


def thap(a, den):
    """Cộng ánh lửa vào hình, chỉ trong phần có vật."""
    v, l = np.asarray(a).astype('f4'), np.asarray(den.convert('RGB').resize(a.size, 3)).astype('f4'); v[..., :3] = (v[..., :3] * 1.15 + l).clip(0, 255); return Image.fromarray(v.astype('u1'))


def luu(a, ra, ten, co=200):
    m = a.getchannel('A').point(lambda v: 255 * (v > 150)).getbbox(); a = a.crop(m); a.thumbnail((co, co), 3); a.save(f'{ra}/hinh/{ten}.webp', quality=90, method=6)


def main(ra):
    for t, k in dict(luong='mo_luong', go='mo_go', da='mo_da_0', quang='mo_quang_0').items(): luu(thap(khung(ra, 'ban_do', k)[0], khung(ra, 'ban_do_den', k)[0]), ra, f'mo_{t}')
    luu(khung(ra, 'ban_do', 'bai_ca_00')[0], ra, 'bai_ca')
    cot, neo = khung(ra, 'co_lm', 'co_lm'); cot = thap(cot, khung(ra, 'co_lm_den', 'co_lm')[0]); x, y, rong = json.load(open(f'{ra}/canh/co_lm_diem.json'))['co_lm']['co'][0]
    vai, neo_vai = khung(ra, 'ban_do', 'co_bay_02'); mau, _ = khung(ra, 'ban_do', 'co_bay_02_mau');
    b = vai.getchannel('A').point(lambda v: 255 * (v > 150)).getbbox(); ti = rong * 2 / (b[2] - b[0]) * 1.04
    for p, c in PHE.items():
        nhuom = Image.merge('RGBA', (*ImageChops.multiply(mau.convert('RGB'), Image.new('RGB', mau.size, (c >> 16, c >> 8 & 255, c & 255))).split(), mau.getchannel('A'))); v = vai.copy(); v.alpha_composite(nhuom); v = v.crop(b); v = v.resize((round(v.width * ti), round(v.height * ti)), 3)
        a = cot.copy(); a.alpha_composite(v, (round(a.width / 2 + x * 2 - v.width / 2), round(a.height * neo + y * 2))); luu(a, ra, f'co_{p}')


if __name__ == '__main__': main(sys.argv[1])
