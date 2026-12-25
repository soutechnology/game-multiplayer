"""Mo phong tran danh ngoai dong (chua gom tuong, tuong thanh, tiep vien). Chay: python3 sim_tran.py"""
import json, os, itertools, statistics as st
D = os.path.dirname(os.path.abspath(__file__))
C = json.load(open(os.path.join(D, 'chien-tranh.json')))
B, H, T = C['binh_chung'], C['he_so'], C['tran']
Q, BAC = C['quai'], C['chi_so_theo_bac']
K = C['khi_hau']


def muc_hai(u, kh):
    """0 = khong hai, 1 = hai, 2 = hai nang."""
    n, k = {'lanh': (1, 'chiu_lanh'), 'buot': (2, 'chiu_lanh'), 'nong': (1, 'chiu_nong'), 'gat': (2, 'chiu_nong'), 'am': (1, 'chiu_am'), 'am_dac': (2, 'chiu_am')}.get(kh, (0, 'chiu_lanh'))
    return max(0, n - {'so': 0, 'thuong': 1, 'chiu': 2}[B[u][k]])


def dat(u, vung, kh, ngay=0):
    """He so dia hinh va mua hoac khi hau, cong don. kh = ten mua (mua 1) hoac on_hoa, nong, gat (mua 2), am, am_dac (mua 3), lanh, buot (mua 4). ngay = so ngay da o lien tuc."""
    b = B[u]
    if kh in C['dong_bang']['khi_hau'] and vung in C['dong_bang']['vung']: vung = None
    k = H['mua'] * ((kh == b['mua_manh']) - (kh == b['mua_yeu']))
    if b['chiu_nong' if kh in ('nong', 'gat') else 'chiu_am' if kh in ('am', 'am_dac') else 'chiu_lanh'] == 'chiu': k += K['cong_cho_linh_chiu'].get(kh, 0)
    m = muc_hai(u, kh)
    if m: h = K['hai'][f'muc_{m}']; k -= min(h['yeu_toi_da'], h['yeu_ngay_dau'] + h['yeu_them_moi_ngay'] * ngay)
    return 1 + H['vung'] * ((vung in b['vung_manh']) - (vung in b['vung_yeu'])) + k


def o_lau(ngay, muc, n=1000, giam=1):
    """Linh bi hai, khong chua: (khoe, om, chet). Om tu ngay thu 2; om qua moi 48 gio thi 20% so om chet."""
    khoe, chet, lo = n, 0, []
    for d in range(1, ngay + 1):
        for i, (d0, x) in enumerate(lo):
            if (d - d0) % 2 == 0: c = x * K['chet_trong_so_om_qua_48h']; lo[i] = (d0, x - c); chet += c
        if d >= 2: x = khoe * K['hai'][f'muc_{muc}']['om_moi_ngay'] * giam; khoe -= x; lo.append((d, x))
    return khoe, sum(x for _, x in lo), chet


def chi_so(u, bac=1):
    """Tan cong, toc do danh, giap, xuyen giap, mau cua mot linh hoac quai o mot bac."""
    b = Q[u] if u in Q else B[u]; g = BAC[bac - 1]
    return b['tan_cong'] * g, b['toc_do_danh'], b['giap'] * g, b['xuyen_giap'] * g, b['mau'] * g


def guc(u, v, bu=1, bv=1):
    """So linh v guc moi nhip khi mot linh u danh, chua tinh dia hinh va mua."""
    a, s, _, x, _ = chi_so(u, bu); _, _, g, _, m = chi_so(v, bv)
    ru, rv = (Q[i]['vai'] if i in Q else i for i in (u, v))
    return s * a * a / (a + max(0, g - x)) * (1 + H['khac_che'] * (rv in B[ru]['khac'])) / m


def tran(a, b, vung=None, kh=None, bac=(1, 1), cong=(1, 1), nhip=None):
    """a, b = {binh chung: so linh}. Tra ve ty le con lai cua hai ben va so nhip."""
    q = [dict(a), dict(b)]; dau = [sum(a.values()), sum(b.values())]
    m = {u: dat(u, vung, kh) if u in B else 1 for u in {*a, *b}}
    g = [{(u, v): guc(u, v, bac[s], bac[1 - s]) * m[u] / m[v] * cong[s] for u in q[s] for v in q[1 - s]} for s in (0, 1)]
    n = 0
    while n < (nhip or T['nhip_toi_da']):
        n += 1; mat = []
        for s in (0, 1):
            d = 1 - s; tong = sum(q[d].values())
            mat.append({v: sum(k * g[s][u, v] for u, k in q[s].items()) * k2 / tong for v, k2 in q[d].items()})
        for s in (0, 1):
            for v, x in mat[s].items(): q[1 - s][v] = max(0, q[1 - s][v] - x)
        r = [sum(q[s].values()) / dau[s] for s in (0, 1)]
        if min(r) <= T['vo_tran_khi_con']: break
    return r[0], r[1], n


def diem(r):
    return .5 if abs(r[0] - r[1]) < .03 else float(r[0] > r[1])


def quan_can(a, b, **k):
    """b can gap may lan quan so cua a moi hoa."""
    lo, hi = .3, 4
    for _ in range(40):
        x = (lo + hi) / 2; r = tran(a, {u: v * x for u, v in b.items()}, nhip=200, **k)
        if r[0] > r[1]: lo = x
        else: hi = x
    return lo


if __name__ == '__main__':
    U = list(B); ten = lambda u: B[u]['ten']
    for u in U: assert len(B[u]['khac']) == 3 and sum(u in B[v]['khac'] for v in U) == 3 and not any(u in B[v]['khac'] for v in B[u]['khac']), u
    k = U[4]
    print('khac che 1-1, ben khac con / ben kia con / nhip:', [tuple(round(x, 2) for x in tran({u: 1000}, {v: 1000})) for u in U for v in B[u]['khac']][:6])
    print('quan can de hoa khi bi khac:', *(round(f([quan_can({u: 1000}, {v: 1000}) for u in U for v in B[u]['khac']]), 2) for f in (min, st.mean, max)))
    tl = {}
    for u in U:
        w = {(v, m): st.mean(diem(tran({u: 1000}, {x: 1000}, v, m)) for x in U if x != u) for v in list(C['vung']) for m in ['xuan']}
        tl[u] = w
        print(f"{ten(u):12} dat bang {st.mean(diem(tran({u:1000},{x:1000})) for x in U if x!=u):.2f} trung binh 8 dia hinh {st.mean(w.values()):.2f} thap {min(w.values()):.2f} cao {max(w.values()):.2f}")
    print('\ndao 3 binh chung, 120 to hop danh vong tron o 8 dia hinh')
    X = list(itertools.combinations(U, 3)); tong = {x: [] for x in X}; nhat = {}
    for v in C['vung']:
        for m in ['xuan']:
            s = {x: 0 for x in X}
            for x, y in itertools.combinations(X, 2):
                r = diem(tran({u: 1000 for u in x}, {u: 1000 for u in y}, v, m)); s[x] += r; s[y] += 1 - r
            for x in X: tong[x].append(s[x] / (len(X) - 1))
            z = max(X, key=lambda x: s[x]); nhat[v, m] = z
            print(v, m, '+'.join(map(ten, z)), round(s[z] / 119, 2))
    tb = sorted(((st.mean(v), x) for x, v in tong.items()), reverse=True)
    print('to hop tot nhat / te nhat trung binh:', [(round(a, 2), '+'.join(map(ten, x))) for a, x in tb[:3] + tb[-3:]])
    print('so to hop khac nhau dung dau:', len(set(nhat.values())))
    print('so lan moi binh chung co trong to hop dung dau:', {ten(u): sum(u in z for z in nhat.values()) for u in U})
    print('\nnguoi 1 gio (nha 23, bac 4, 8.600) gap nguoi 3 gio (nha 25, bac 5, 10.000), tuan 10')
    a, b = 8600, 10000
    for lab, u, v, vg, mu in [('dat bang', 'cuoi_gio', 'cung_bup', None, None), ('khac che', 'loi_bun', 'quang_lua', None, None), ('khac + vung', 'loi_bun', 'bay_ho', 'dam_bun', None), ('khac + vung doi', 'loi_bun', 'quang_lua', 'dam_bun', None), ('du ca, mua xuan', 'loi_bun', 'quang_lua', 'dam_bun', 'xuan')]:
        print(lab, [round(x, 2) for x in tran({u: a}, {v: b}, vg, mu, bac=(4, 5))])
    print('\n1.000 linh bi hai, khong chua (khoe, om, chet)')
    for m in (1, 2):
        for d in (3, 7, 14): print('muc', m, 'ngay', d, [round(x) for x in o_lau(d, m)], 'co Keo Luy', [round(x) for x in o_lau(d, m, giam=K['keo_luy_giam_om'])])
    for mua, khoa, quan, cot in (('2 Ha', 'vung_mua_2_ha', 'ha', 'chiu_nong'), ('3 Thu', 'vung_mua_3_thu', 'thu', 'chiu_am'), ('4 Dong', 'vung_mua_4_dong', 'dong', 'chiu_lanh')):
        print(f'\nmua {mua}, tung vung, ngay dau: doi hinh dung dau')
        vung = [(tv, v, kh) for kh, vs in K[khoa].items() for tv, v in vs.items()]
        for tv, v, kh in vung:
            s = {x: 0 for x in X}
            for x, y in itertools.combinations(X, 2):
                r = diem(tran({u: 1000 for u in x}, {u: 1000 for u in y}, v, kh)); s[x] += r; s[y] += 1 - r
            print(f"{tv:14} {K['ten'][kh]:18}", '+'.join(map(ten, max(X, key=lambda x: s[x]))))
        tb = lambda: {ten(u): round(st.mean(diem(tran({u: 1000}, {x: 1000}, v, kh)) for _, v, kh in vung for x in U if x != u), 2) for u in U}
        print('ty le thang, chi quan goc:', tb())
        cu = dict(B)
        for q in C['quan_mua_do_da'][quan].values(): B[q['vai']] = dict(B[q['vai']], **{cot: 'chiu'}, mua_yeu=None)
        print('ty le thang, co ba quan mua:', tb())
        B.update(cu)
