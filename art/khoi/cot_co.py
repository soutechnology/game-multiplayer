"""Cột cờ liên minh ban đêm: đang dựng, cờ thường, cờ gốc, bị chặt. Lá cờ do game vẽ từng khung nên ở đây chỉ ghi chỗ treo.
Chụp: MAU=16 python xuat_dem.py <thư mục> co_lm co_lm_goc co_lm_dung co_lm_tan      Gói: python cot_co.py <thư mục> ../../assets"""
import sys, os, json
from ban_do_dem import *

COT = ('co_lm', 'co_lm_goc', 'co_lm_dung', 'co_lm_tan')


def vong_da(g, r, n, co_da, seed): [da(g, (math.cos(a) * r, math.sin(a) * r * .9, .05), co_da, seed + i) for i, a in enumerate(np.linspace(0, 6.283, n + 1)[:-1])]


def co_lm(g):
    san_mo(g, .95, '#6f5a44', 3); vong_da(g, .34, 7, .17, 3)
    la_co(g, (0, 0, 0), 2.5, .95, 1.3, 1)
    q = khop('so', g, (0, -.10, 1.05)); q.scale = [.85] * 3; from_so(q)
    ngon_lua(g, (-.62, -.34, .30), .34); khoi_go(g, (-.62, -.34, 0), (-.62, -.34, .28), .05, 5)


def co_lm_goc(g):
    san_mo(g, 1.7, '#6a5340', 7); vong_da(g, .62, 10, .24, 11)
    la_co(g, (0, 0, 0), 3.5, 1.4, 1.9, 1)
    q = khop('so', g, (0, -.16, 1.45)); q.scale = [1.5] * 3; from_so(q)
    for s in (-1, 1): nga(g, (s * .95, .05, -.05), 1.5, -.55, .15, 0, s); khoi_go(g, (s * 1.15, -.62, 0), (s * 1.15, -.62, .42), .07, 5 + s); ngon_lua(g, (s * 1.15, -.62, .46), .46)


def co_lm_dung(g):
    san_mo(g, .95, '#6f5a44', 3); vong_da(g, .36, 5, .16, 3)
    coc(g, (0, 0, -.05), (.62, 0, 1.95), .075, M['go'][0], day=(.2, .6))
    for x, y in ((-.85, -.30), (-.70, .46), (.50, -.72)):
        khoi_go(g, (x, y, 0), (x * 1.05, y * 1.05, .30), .045, 3); soi([(np.array([[x, y, .24], [(x + .55) / 2, y / 2, .95], [.55, 0, 1.72]]), [.016] * 3)], M['vai'], 'long', g)
    [khoi_go(g, (-.55 + .1 * i, -.62 + .12 * i, .08), (.15 + .1 * i, -.74 + .12 * i, .08), .06, 8 + i) for i in range(3)]


def co_lm_tan(g):
    san_mo(g, 1.0, '#3a2f2c', 4, co_=False); vong_da(g, .40, 6, .15, 20)
    coc(g, (0, 0, -.05), (.08, 0, .46), .085, '#2c2220', day=(.7,)); coc(g, (.15, -.36, .08), (1.0, -.62, .10), .065, '#3a2a24', day=(.3,))
    ngon_lua(g, (-.18, -.20, .06), .22)


for ten, khung, tam, f in (('co_lm', 4.4, 1.15, co_lm), ('co_lm_goc', 6.2, 1.6, co_lm_goc), ('co_lm_dung', 4.0, .9, co_lm_dung), ('co_lm_tan', 3.4, .4, co_lm_tan)): them(ten, khung, tam, f, px=80)


def goi(vao, ra):
    from PIL import Image
    from goi_vat import mep
    from goi_ban_do import PX, tam as tam_
    hinh, den, diem = {}, {}, {}
    for k in COT:
        t = json.load(open(f'{vao}/{k}.json')); w = round(t['khung'] * PX / 4) * 4; bp = t['khung'] * PX / 2
        hinh[k] = (mep(Image.open(f'{vao}/{k}.png').convert('RGBA'), .12).resize((w, w), 3), t['neo'])
        if os.path.exists(f'{vao}/{k}_den.png'): den[k] = (Image.open(f'{vao}/{k}_den.png').convert('RGB').resize((w // 2, w // 2), 3), t['neo'])
        diem[k] = {q: [[round(v * bp, 1) for v in d] for d in t[q]] for q in ('lua', 'khoi', 'co') if q in t}
    tam_('co_lm', hinh, f'{ra}/canh', 'RGBA', 90, 2); tam_('co_lm_den', den, f'{ra}/canh', 'RGB', 82, 1)
    with open(f'{ra}/canh/co_lm_diem.json', 'w') as f: json.dump(diem, f, separators=(',', ':'))


if __name__ == '__main__': goi(*sys.argv[1:])
