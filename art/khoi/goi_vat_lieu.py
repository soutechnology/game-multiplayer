"""Gói mỏ vật liệu vào game: python goi_vat_lieu.py <thư mục hình> <thư mục assets>
canh/vat_lieu@2x, canh/vat_lieu_den@2x và canh/vat_lieu_diem.json cùng khuôn với gói ban_do, để riêng nên thêm mỏ mới không phải chụp lại cả bản đồ. Kèm hinh/mo_<vật liệu>.webp cho thẻ mỏ."""
import sys, os, json, glob
from PIL import Image, ImageChops
from goi_vat import mep
import goi_ban_do as gb
def main(vao, ra):
    hinh, den, diem = {}, {}, {}
    for j in sorted(glob.glob(f'{vao}/mo_*.json')):
        k = os.path.basename(j)[:-5]; s = json.load(open(j)); a = mep(Image.open(f'{vao}/{k}.png').convert('RGBA'), .12); px = min(gb.NHO['mo_'], s['o'] / s['khung']); w = max(8, round(s['khung'] * px / 4) * 4); m = Image.open(f'{vao}/{k}_mau.png'); bp = s['khung'] * px / 2
        hinh[k] = (gb.nhuom_dem(a, m, 0xd8c49a).resize((w, w), 3), s['neo']); f = f'{vao}/{k}_den.png'; lua = Image.open(f).convert('RGB') if os.path.exists(f) else None
        if lua: den[k] = (lua.resize((w // 2, w // 2), 3), s['neo'])
        d = {q: [[round(x * bp, 1), round(y * bp, 1), round(c * bp, 1)] for x, y, c in s[q]] for q in ('lua', 'khoi', 'sang', 'co') if q in s}
        if d: diem[k] = d
        if not k.endswith('_lon'):  # hình trong thẻ: cộng sẵn ánh lửa, chỉ giữ phần có vật
            b = a.convert('RGB'); b = ImageChops.add(b, lua.resize(a.size, 3)) if lua else b; b = Image.merge('RGBA', (*b.split(), a.getchannel('A'))); b = b.crop(a.getchannel('A').point(lambda v: 255 * (v > 215)).getbbox()); b.thumbnail((200, 200), 3); b.save(f'{ra}/hinh/{k}.webp', quality=90, method=6)
    R = f'{ra}/canh'; gb.tam('vat_lieu', hinh, R, 'RGBA', 88, 2); gb.tam('vat_lieu_den', den, R, 'RGB', 80, 1); json.dump(diem, open(f'{R}/vat_lieu_diem.json', 'w'), separators=(',', ':'))
if __name__ == '__main__': main(*sys.argv[1:])
