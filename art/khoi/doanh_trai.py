"""Doanh trại dựng ngoài bản đồ: đang dựng dở và dựng xong. Nhỏ hơn trại chính, năm phe chung một dáng, khác màu vải và cờ.
Chụp: MAU=16 python xuat_dem.py <thư mục> doanh_trai doanh_trai_dung      Gói: python doanh_trai.py <thư mục> ../../assets"""
import sys, os, json
from ban_do_dem import *

TRAI = ('doanh_trai', 'doanh_trai_dung')


def khung_leu(o, dai, rong, cao):
    """Hai đầu hồi bắt chéo và một đòn nóc."""
    for y in (-dai / 2, dai / 2):
        for s in (-1, 1): khoi_go(o, (s * rong / 2 * 1.06, y, 0), (-s * .13, y, cao + .22), .055, 3 + s)
    coc(o, (0, -dai / 2 - .16, cao + .02), (0, dai / 2 + .12, cao + .02), .05, M['go'][1])


def leu(g, x, y, z, k=1., dai=1.5, rong=1.35, cao=1.12, seed=1):
    """Lều hai mái bằng da thú, sọc màu phe chạy từ nóc xuống, vạt trước vén lên thấy ánh đèn bên trong."""
    o = K(g, x, y, z, k); khung_leu(o, dai, rong, cao)
    m, n = 36, 20; u, w = (q.ravel() for q in np.meshgrid(np.linspace(0, 1, m), np.linspace(0, 1, n))); i = np.arange(m * n).reshape(n, m); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); T = np.r_[np.c_[a, b, c], np.c_[a, c, d]]
    for s in (-1, 1):
        nep = .022 * np.sin(u * 27 + seed * 2 + s) * w; V = np.c_[s * (w * rong / 2 * (1.02 + .05 * np.sin(u * 9 + seed)) + .02), (u - .5) * dai * 1.06, cao * (1 - w) + .05 - .13 * np.sin(np.pi * w) + nep]
        C = np.where((np.abs(((u * 4 + .5) % 1) - .5) < .22)[:, None], hx(PHE), hx(M['vai']) * (1 + .10 * nhieu(V, 6, seed))[:, None]); C[w > .93] = hx('#5b3c2a'); C[w < .05] = hx('#fff2d2'); luoi(V, T, np.where(C > 1.5, C, C.clip(0, 1)), 'vai', o)
        for q in (-.42, 0, .42): da(o, (s * (rong / 2 + .07), q * dai, .03), .085, int(seed * 9 + q * 10 + s))
    # Mặt sau kín, mặt trước hai vạt vén sang bên.
    P = np.array([[-rong / 2 * .98, dai / 2, .03], [rong / 2 * .98, dai / 2, .03], [0, dai / 2, cao]]); luoi(P, np.array([[0, 1, 2]]), np.tile(hx('#6b4a35'), (3, 1)), 'vai', o)
    for s in (-1, 1): P = np.array([[s * rong / 2 * .98, -dai / 2, .03], [s * rong * .23, -dai / 2 - .05, .03], [s * rong * .12, -dai / 2 - .02, cao * .62], [0, -dai / 2, cao]]); luoi(P, np.array([[0, 1, 2], [0, 2, 3]]), np.tile(hx('#8a6241'), (4, 1)), 'vai', o)
    den_long(o, (0, -dai / 2 + .25, cao * .56), .085)
    dung(o, cau([0, .1, .07], [rong * .30, dai * .36, .08], M['da'][0]), [-rong / 2, -dai / 2, -.02], [rong / 2, dai / 2, .2], .03, 'dathu')


def noi_treo(g, x, y):
    """Bếp lửa giữa trại, nồi đá treo trên giá ba chân: chỗ quân ăn uống."""
    lua_hoi(g, x, y, .56); dinh = (x, y, 1.02)
    [khoi_go(g, (x + math.cos(rad(t)) * .42, y + math.sin(rad(t)) * .36, 0), dinh, .038, j) for j, t in enumerate((25, 150, 268))]
    soi([(np.array([dinh, (x, y, .72)]), [.014] * 2)], DAY, 'long', g)
    dung(khop('noi', g, (x, y, .58)), khoet(.02, cau([0, 0, 0], [.19, .19, .16], M['da'][1]), cau([0, 0, .13], [.15, .15, .10], '#d98b3c')), [-.24, -.24, -.2], [.24, .24, .22], .018, 'da_tang')


def doanh_trai(g):
    san_mo(g, 1.95, '#7a6048', 6)
    rao_vong(g, 1.78, 12, 168, .62, 4, tru=.085)
    leu(g, -.92, .42, 24, .98, seed=1); leu(g, .95, .46, -24, .98, seed=4)
    noi_treo(g, .02, -.52)
    # Góc chữa thương: giường lót da dưới lá thuốc phơi, sát bếp cho ấm.
    giuong(g, (1.12, -.72), 62)
    for s, x in ((1, .78), (1, 1.52)): khoi_go(g, (x, -.36, 0), (x, -.36, .92), .042, 5)
    coc(g, (.70, -.36, .86), (1.60, -.36, .86), .032, M['go'][0])
    k = np.arange(6); phien(np.c_[.84 + .12 * k, 0 * k - .38, 0 * k + .84], np.c_[.1 * np.sin(k * 2.), 0 * k - .1, 0 * k - 1.], np.tile([0, -1., 0], (6, 1)), .30, .10, np.array([hx('#8cc07a'), hx('#5f9a63')] * 3), 'vai', .1, .1, g)
    tui(g, (-1.22, -.72), 1.0); tui(g, (-1.48, -.50), .85); gio(g, (-.88, -.92, .03), 1.1, trong=('#ff4a5c', '#ffb52e'))
    gia_giao(g, (-1.50, -.08), 3, 70, 1.05)
    co_to(g, 0, 1.02, 2.25, 1, .92); q = khop('so', g, (0, .92, 1.12)); q.scale = [.7] * 3; from_so(q)
    [coc(g, p, c, .10, M['go'][j], seed=j, phang=True) for j, (p, c) in enumerate((((-.62, -1.12, .10), (-.22, -1.24, .10)), ((.26, -1.22, .10), (.66, -1.10, .10))))]


def doanh_trai_dung(g):
    san_mo(g, 1.95, '#74604a', 6)
    rao_vong(g, 1.78, 80, 168, .62, 4, tru=.085)
    khung_leu(K(g, -.92, .42, 24, .98), 1.5, 1.35, 1.12); khung_leu(K(g, .95, .46, -24, .98), 1.5, 1.35, 1.12)
    go_dong(g, .62, -.95, 3, 1.05, r=.085); riu(g, (-.15, -.62, .26), 1.25, -28); coc(g, (-.20, -.60, -.02), (-.20, -.60, .28), .20, M['go'][0], phang=True)
    # Cuộn da màu phe chờ căng lên khung.
    for j, (x, y) in enumerate(((-1.05, -.72), (-.88, -.92))): coc(g, (x - .34, y, .13), (x + .34, y - .12, .13), .13, PHE if j == 0 else M['vai'], seed=j, loai='vai', day=(.25, .75), phang=True)
    tui(g, (-1.48, -.40), .85); lua_hoi(g, .02, -.18, .46); duoc(g, -1.42, -.86, .34, .60)


for ten, f in (('doanh_trai', doanh_trai), ('doanh_trai_dung', doanh_trai_dung)): them(ten, 5.0, .80, f, px=80)


def goi(vao, ra):
    from PIL import Image
    from goi_vat import mep, PHE as MAU_PHE
    from goi_ban_do import PX, nhuom_dem, tam as tam_
    hinh, den, diem = {}, {}, {}
    for k in TRAI:
        t = json.load(open(f'{vao}/{k}.json')); w = round(t['khung'] * PX / 4) * 4; bp = t['khung'] * PX / 2
        a, m = mep(Image.open(f'{vao}/{k}.png').convert('RGBA'), .12), Image.open(f'{vao}/{k}_mau.png')
        for p, c in MAU_PHE.items(): hinh[f'{k}_{p}'] = (nhuom_dem(a, m, c).resize((w, w), 3), t['neo'])
        den[k] = (Image.open(f'{vao}/{k}_den.png').convert('RGB').resize((w // 2, w // 2), 3), t['neo'])
        diem[k] = {q: [[round(v * bp, 1) for v in d] for d in t[q]] for q in ('lua', 'khoi', 'sang', 'co') if q in t}
    tam_('doanh_trai', hinh, f'{ra}/canh', 'RGBA', 90, 2); tam_('doanh_trai_den', den, f'{ra}/canh', 'RGB', 82, 1)
    with open(f'{ra}/canh/doanh_trai_diem.json', 'w') as f: json.dump(diem, f, separators=(',', ':'))


if __name__ == '__main__': goi(*sys.argv[1:])
