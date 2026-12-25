"""Vật đứng yên trên bản đồ, dựng khối: python vat_tinh.py <thư mục khung> <thư mục atlas>
Ra một tấm co_lien_minh@2x và lớp nhuộm co_lien_minh_mau@2x."""
import sys, os, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, canh
from canh import khop, luoi, soi
from hinh_khoi import *
from nhan_vat import GO, XUONG, DAY, LONG, DATHU, tua, mau_phe
from binh_chung import huong
rad = math.radians
def tang(cha, p, r, seed, mau='#9a93a6'):
    o = khop('tang', cha, p); g = np.random.RandomState(seed); o.rotation_euler = (g.uniform(-.3, .3), g.uniform(-.3, .3), g.uniform(0, 6))
    luoi(*duc(gon(hop([0, 0, 0], [r, r * .8, r * .62], r * .38, mau), r * .12, 3 / r * .5, seed, .22), [-r * 1.3] * 3, [r * 1.3] * 3, max(.012, r * .1)), 'da_tang', o)
def dat_nen(cha, r, mau='#9c8a68', seed=1, chay=False):
    def f(P):
        n = nhieu(P, 3, seed); R = np.hypot(P[:, 0], P[:, 1]) / (r * (1 + .22 * n)); d = np.maximum(P[:, 2] - .07 * np.sqrt(np.clip(1 - R * R, 0, 1)), (R - 1) * r * .5); c = np.broadcast_to(hx(mau), P.shape) * (1 + .5 * nhieu(P, 14, seed + 2)[:, None])
        if chay: k = np.clip((.85 - R) * 3 + n * 2, 0, 1)[:, None]; c = c * (1 - k) + hx('#2f2830') * k
        return d, c.clip(0, 1.0)
    luoi(*duc(f, [-r * 1.3, -r * 1.3, -.04], [r * 1.3, r * 1.3, .12], .022), 'da_tang', cha)
def cot(cha, cao, r, nghieng=0, goc=0.):
    o = khop('cot', cha, (0, 0, 0)); o.rotation_euler = (0, rad(nghieng), rad(goc)); luoi(*duc(gon(ong([0, 0, -.05], [0, 0, cao], r, r * .72, GO), r * .12, 9, 4, .2), [-r * 1.5, -r * 1.5, -.1], [r * 1.5, r * 1.5, cao + .1], .015), 'go', o)
    soi([(np.array([[math.cos(t) * r * 1.02, math.sin(t) * r * 1.02, z + t * .006] for t in np.linspace(0, 31, 90)]), [.014] * 90) for z in (.35, cao * .52)], DAY, 'long', o); return o
def oc_dinh(cha, z, k):
    t = np.linspace(0, 1, 60); a = t * 16; e = 1 - .93 * t; p = np.c_[np.cos(a) * .055 * e, np.sin(a) * .055 * e, .40 * t]; o = khop('oc', cha, (0, 0, z)); o.scale = [k] * 3
    luoi(*duc(gop([.008] * 58, *[ong(p[i], p[i + 1], .10 * e[i], .10 * e[i + 1], '#f0dcc6' if i % 4 else '#c98f7a') for i in range(59)]), [-.24, -.24, -.1], [.24, .24, .5], .013), 'vo', o)
def vai_co(cha, z, rong, cao, seed=0):
    """Lá cờ da nhuộm màu liên minh, mép dưới xẻ, viền khâu; phất về bên phải."""
    def f(P):
        x, y, h = P.T; u = np.clip(x / rong, 0, 1); y0 = .11 * np.sin(u * 6.2 + .6) * u ** .6 + .03 * np.sin(h * 7); duoi = -cao * (1 - .22 * np.abs(np.sin(u * 7.5))) - .05 * u; tren = -.10 * u + .03 * np.sin(u * 6)
        d = np.maximum.reduce([np.abs(y - y0) - .016, -x, x - rong, h - tren, duoi - h]) * .75; mep = np.minimum.reduce([rong - x, tren - h, h - duoi]); k = (np.abs(mep - .06) < .017)[:, None] * 1.; return d, mau_phe() * (1 - k) + hx('#fbf3e0') * k
    luoi(*duc(gon(f, .004, 14, seed, .0), [-.02, -.2, -cao - .15], [rong + .04, .2, .08], .012), 'vai', khop('vaico', cha, (0, 0, z)))
def co_lm(g):
    dat_nen(g, .55); c = cot(g, 2.0, .062); [tang(g, (math.cos(a) * .24, math.sin(a) * .22, .07), .13, i) for i, a in enumerate(np.linspace(0, 6.28, 6)[:-1])]
    soi([(np.array([[-.04, 0, 1.9], [.45, -.03, 1.86], [.92, 0, 1.80]]), [.028, .026, .02])], GO, 'go', c); vai_co(c, 1.83, .86, .74); oc_dinh(c, 1.98, 1.)
def co_lm_goc(g):
    dat_nen(g, .95); c = cot(g, 2.75, .09); [tang(g, (math.cos(a) * .36, .12 + math.sin(a) * .3, .10), .17, i + 9, ('#9a93a6', '#b3aabd')[i % 2]) for i, a in enumerate(np.linspace(0, 6.28, 8)[:-1])]
    soi([(np.array([[-.06, 0, 2.6], [.6, -.03, 2.55], [1.22, 0, 2.47]]), [.038, .034, .026])], GO, 'go', c); vai_co(c, 2.52, 1.14, 1.0, 2); oc_dinh(c, 2.72, 1.5)
    for s in (-1, 1):  # hai ngà lớn chống hai bên
        t = np.linspace(0, 1, 12); p = np.c_[s * (.62 - .34 * t ** 2.2), .10 + 0 * t, 1.05 * t]; luoi(*duc(gop([.02] * 10, *[ong(p[i], p[i + 1], .075 * (1 - t[i]) + .008, .075 * (1 - t[i + 1]) + .008, XUONG) for i in range(11)]), [min(s * .2, s * .75), -.02, -.1], [max(s * .2, s * .75), .22, 1.1], .014), 'xuong', g)
    f = khop('lua', g, (0, -.52, 0)); [tang(f, (math.cos(a) * .27, math.sin(a) * .22, .05), .085, i + 30) for i, a in enumerate(np.linspace(0, 6.28, 10)[:-1])]
    for a in (0, 60, 120): o = khop('cui', f, (0, 0, .09)); o.rotation_euler = (0, rad(80), rad(a)); luoi(*duc(gon(ong([0, 0, -.2], [0, 0, .2], .042, .038, '#5b3a30'), .004, 18, a, .2), [-.06, -.06, -.25], [.06, .06, .25], .011), 'go', o)
    lua(f, (0, 0, .07), 1.25)
def lua(cha, p, k):
    o = khop('l', cha, p); o.scale = [k] * 3; f = gop([.05, .04, .04], ong([0, 0, .02], [.02, 0, .22], .11, .07, '#ff7a24'), ong([.02, 0, .22], [-.02, .01, .46], .07, .004, '#ff5a1c'), ong([-.06, 0, .06], [-.13, -.01, .30], .055, .004, '#ff7a24'), ong([.07, .02, .06], [.14, .02, .27], .05, .004, '#ff7a24'))
    luoi(*duc(to(f, lambda P: (np.clip(1.25 - np.hypot(np.hypot(P[:, 0], P[:, 1] + .06) / .09, (P[:, 2] - .10) / .16), 0, 1), '#ffe27a')), [-.22, -.16, -.1], [.22, .16, .5], .011), 'lua', o)
def co_lm_dung(g):
    dat_nen(g, .55); [tang(g, (math.cos(a) * .27, math.sin(a) * .24, .07), .12, i) for i, a in enumerate(np.linspace(.3, 5.2, 4))]; c = cot(g, 1.9, .062, 17, 0)
    dinh = np.array([1.75 * math.sin(rad(17)), 0, 1.75 * math.cos(rad(17))])
    for x, y in ((-.75, -.35), (-.65, .45), (.35, -.62)):  # cọc neo và dây chằng
        o = khop('coc', g, (x, y, 0)); huong(o, (x, y, 2.4)); luoi(*duc(ong([0, 0, -.05], [0, 0, .24], .035, .042, '#9b6748'), [-.06, -.06, -.1], [.06, .06, .3], .012), 'go', o); a = np.array([x, y, .2]); soi([(np.array([a, (a + dinh) / 2 - [0, 0, .06], dinh]), [.011] * 3)], DAY, 'long', g)
    o = khop('cuon', g, (.55, .28, .10)); o.rotation_euler = (0, rad(90), rad(35)); luoi(*duc(gon(ong([0, 0, -.32], [0, 0, .32], .085, .085, 'phe'), .008, 9, 2, .0), [-.13, -.13, -.45], [.13, .13, .45], .012), 'vai', o); soi([(np.array([[math.cos(t) * .09, math.sin(t) * .09, z] for t in np.linspace(0, 6.4, 24)]), [.013] * 24) for z in (-.18, .18)], DAY, 'long', o)
    for i, y in enumerate((-.02, .09)): o = khop('go', g, (-.35 + .05 * i, -.42 + y, .06)); o.rotation_euler = (0, rad(90), rad(20 + 6 * i)); luoi(*duc(gon(ong([0, 0, -.33], [0, 0, .33], .045, .042, '#9b6748'), .004, 16, i, .2), [-.07, -.07, -.4], [.07, .07, .4], .012), 'go', o)
def co_lm_tan(g):
    dat_nen(g, .72, chay=True); c = cot(g, .42, .066, 8, 40); luoi(*duc(gon(ong([0, 0, .33], [0, 0, .5], .062, .02, '#231c22'), .03, 14, 3, .3), [-.12, -.12, .26], [.12, .12, .56], .011), 'da_tang', c)
    o = khop('gay', g, (.2, -.18, .07)); o.rotation_euler = (0, rad(86), rad(-24)); luoi(*duc(gon(ong([0, 0, -.1], [0, 0, .82], .058, .046, '#4a3530'), .008, 12, 5, .3), [-.09, -.09, -.2], [.09, .09, .9], .013), 'go', o)
    [tang(g, (x, y, .05), r, i + 50, '#6f6874') for i, (x, y, r) in enumerate(((-.42, .1, .12), (-.3, -.34, .09), (.38, .3, .13), (.05, .42, .1), (-.1, -.16, .07)))]
    def manh(P): x, y, z = P.T; h = .035 + .03 * np.sin(x * 14) * np.cos(y * 11); r = np.maximum(np.abs(x + .2 * y) - .22 - .035 * np.sin(y * 31), np.abs(y) - .13 - .04 * np.sin(x * 23)); k = np.clip(r * 14 + 1.2, 0, 1)[:, None]; return np.maximum(np.abs(z - h) - .012, r) * .6, mau_phe() * (1 - k) + hx('#2f2830') * k
    luoi(*duc(manh, [-.34, -.3, -.05], [.34, .3, .12], .010), 'vai', khop('m', g, (-.28, -.12, .07)))
VAT = {'co_lm': co_lm, 'co_lm_goc': co_lm_goc, 'co_lm_dung': co_lm_dung, 'co_lm_tan': co_lm_tan}; O, KHUNG, TAM = 256, 4.24, 1.1
def main(tam, ra):
    from PIL import Image
    from dong_goi import lam_bong, lop_mau, xep, CAO_DO
    os.makedirs(tam, exist_ok=True); lop = {'': {}, '_mau': {}}
    for k, f in VAT.items():
        canh.moi(O * 2, O * 2, 40); g = khop('goc'); f(g); g.rotation_euler = (0, 0, rad(-14)); canh.nang(); canh.san(9); canh.may(CAO_DO, (0, 0, TAM), KHUNG); canh.bat_mat_na(); canh.xuat_hai_lop(f'{tam}/{k}')
        a = lam_bong(Image.open(f'{tam}/{k}.png')); lop[''][k] = a.resize((O, O), 3); lop['_mau'][k] = lop_mau(a, Image.open(f'{tam}/{k}_mau.png')).resize((O, O), 3)
    for hau, hinh in lop.items():
        b = {k: i.getchannel('A').point(lambda v: 255 * (v > 3)).getbbox() for k, i in hinh.items()}; cd = {k: (x[2] - x[0], x[3] - x[1]) for k, x in b.items()}; W = 512; vt, H = xep(cd, W); A = Image.new('RGBA', (W, H)); fr = {}
        for k, i in hinh.items(): (x, y), (w, h) = vt[k], cd[k]; A.paste(i.crop(b[k]), (x, y)); fr[k + hau] = {'frame': {'x': x, 'y': y, 'w': w, 'h': h}, 'rotated': False, 'trimmed': True, 'spriteSourceSize': {'x': b[k][0], 'y': b[k][1], 'w': w, 'h': h}, 'sourceSize': {'w': O, 'h': O}, 'anchor': {'x': .5, 'y': round(.5 + TAM * math.cos(rad(CAO_DO)) / KHUNG, 4)}}
        n = f'co_lien_minh{hau}@2x'; A.save(f'{ra}/{n}.png', optimize=True); json.dump({'frames': fr, 'meta': {'image': n + '.png', 'format': 'RGBA8888', 'size': {'w': W, 'h': H}, 'scale': '2'}}, open(f'{ra}/{n}.json', 'w'), separators=(',', ':'))
if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
