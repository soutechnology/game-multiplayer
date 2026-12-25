"""Mo phong tien trien theo cap nghe va Bac Trai (bien dau), buoc tung ngay. Chay: python3 sim_nghe.py
Dung chung bang tam trai, thu nhap, dan so, gia linh voi balance.json. Bo qua thien tai, Ap va net rieng."""
import json, os, sys
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
from sim import C, row, pts, era, W
G = json.load(open(os.path.join(D, 'nghe.json'))); NGHE = list(G['nghe'])

def tam(dau): return max(i + 1 for i, t in enumerate(G['tam_trai_can_dau']) if dau >= t)
def diem_dau(m):
    """Diem de len Bac Trai m."""
    A = G['dau_an']; f = lambda x: A['tong_diem'] * (x / A['toi_da_co_ich']) ** A['mu']
    return max(A['it_nhat'], f(m) - f(m - 1))
def diem_ngay(x):
    d = G['diem_ngay']; return min(x, d['du']) + max(0, min(x, d['nua_den']) - d['du']) / 2
def giam(L, ngay):
    e = era(ngay); g = C['giam_duoi_kip']
    return 1 - g['duoi_moc'] if L <= e else 1 - g['moc_cong_2'] if e and L <= e + 2 else 1

def chay(ten, vao=0, het=70, ngay_moi_tuan=7):
    viec = G['ho_so'][ten]; H = C['ho_so']['gio3' if ten == 'gio3' else 'bot24' if ten == 'bot24' else 'gio1']
    bac = dict.fromkeys(NGHE, 0); diem = dict.fromkeys(NGHE, 0.); dau = 0; bl = 1; quan = {1: 0.}; nguoi = None
    vi = {'xay': 3000., 'nc': 0., 'quan': 0.}; log = []; cho_diem = cho_do = 0
    T = C['thu_thap']; DS = C['dan_so']; S = C['ngan_sach']
    gia = lambda k: (lambda q: q['luong'] + q['go'] + q['quang'] * W['quang'])(C['quan'][k - 1])
    for ngay in range(vao, het):
        d = ngay - vao; choi = d % 7 < ngay_moi_tuan
        for phien in range(4 if d == 0 else 2):   # ngay dau choi nhieu dot theo huong dan
            L = tam(dau); r = row(L); phan = 1 / (4 if d == 0 else 2)
            o = DS['suc_o_theo_suc_chua'] * r['so_dao'] * r['suc_chua_dao']; linh = sum(quan.values())
            nguoi = o if nguoi is None else max(linh, min(o, nguoi + o * DS['hoi_dan_ngay'] * phan)); dan = nguoi - linh
            thu = 4 * r['sx_moi_gio_moi_loai'] * 24 + dan * (DS['dan_lam_ngay'] - DS['dan_an_ngay']) - linh * DS['linh_an_ngay']
            if choi:
                eq = sum(T['he_so'][0 if i < T['moc_day_suc'] else 1 if i < T['moc_giam'] else 2] for i in range(H['vong_thu_thap']))
                tn = C['tan_thu']['chuyen_moi_ngay'] if d < C['tan_thu']['ngay'] else 0
                K = C['dao_kho']['tui_10']['tai_nguyen']
                thu += r['tai_moi_chuyen'] * (r['so_dao'] * eq * (1 + G['hai_luom_them_moi_bac'] * bac['hai_luom'])
                    + H['tran_quai'] * C['san_quai']['tai_nguyen'] + C['nhiem_vu_ngay']['tai_nguyen'] + H['trum'] * C['trum_lien_minh']['tai_nguyen']
                    + H['viec_tuan'] * C['nhiem_vu_tuan']['moi_viec_tai_nguyen'] / 7 + H['dao'] * K['so'] * K['chuyen'] / 10
                    + H['moc_su_kien'] * C['su_kien']['tuan_1_moc']['chuyen'] / 7 + tn)
                for n in NGHE: diem[n] += diem_ngay(viec[n]) * phan * (2 if d < 3 else 1)   # ba ngay dau huong dan cho diem gap doi
            vi['xay'] += thu * phan * S['xay']; vi['nc'] += thu * phan * S['nghien_cuu']; vi['quan'] += thu * phan * S['quan']
            while True:
                if dau >= G['dau_an']['toi_da_co_ich']: break
                L = tam(dau); n_dau = G['tam_trai_can_dau'][L] - G['tam_trai_can_dau'][L - 1]
                Lg = L + 1; k = giam(Lg, ngay); can = diem_dau(dau + 1) * k
                ds = [n for n in NGHE if bac[n] < G['bac_toi_da_moi_nghe'] and diem[n] >= can]
                if not ds: cho_diem += 1; break
                do = pts(Lg) * G['gia_dau_an']['he_so'] * k / n_dau
                if vi['xay'] < do: cho_do += 1; break
                n = max(ds, key=lambda n: diem[n]); vi['xay'] -= do; diem[n] -= can; bac[n] += 1; dau += 1
            q = G['bac_linh'].get(str(bl + 1))
            if q and dau >= q['dau'] and max(bac['san_danh'], bac['che_tac']) >= q.get('san_hoac_che_tac', 0):
                gx = pts(tam(q['dau'])) * C['nghien_cuu_bac_quan'][str(bl + 1)] * giam(tam(q['dau']), ngay)
                if vi['nc'] >= gx: vi['nc'] -= gx; bl += 1; quan.setdefault(bl, 0.)
            tran = pts(min(25, tam(dau) + 1)) * 2
            for v in ('xay', 'nc'):
                if vi[v] > tran: vi['quan'] += vi[v] - tran; vi[v] = tran
            vi = {k: max(0., v) for k, v in vi.items()}
            vt = 1 - S['ty_le_hoi_quan']; giay = 3 * 86400 * phan; linh = sum(quan.values()); cho = max(0, (nguoi - 2 * linh) / 2)
            n = max(0, min(vi['quan'] * vt / gia(bl), giay / C['quan'][bl - 1]['giay'], cho)); quan[bl] += n; vi['quan'] -= n * gia(bl) / vt; giay -= n * C['quan'][bl - 1]['giay']
            for k in sorted(quan):
                if k < bl:
                    x = max(0, min(quan[k], vi['quan'] * vt / (gia(bl) - gia(k)), giay / C['quan'][bl - 1]['giay'])); quan[k] -= x; quan[bl] += x; vi['quan'] -= x * (gia(bl) - gia(k)) / vt; giay -= x * C['quan'][bl - 1]['giay']
        sm = sum(C['quan'][k - 1]['suc_manh'] * v for k, v in quan.items()); r = row(tam(dau)); c = r['so_dao'] * r['suc_chua_dao']; rt = 0
        for k in sorted(quan, reverse=True): x = min(c, quan[k]); c -= x; rt += x * C['quan'][k - 1]['suc_manh']
        log.append(dict(ngay=ngay + 1, dau=dau, tam=tam(dau), bac=dict(bac), linh=bl, quan=round(sum(quan.values())), sm=round(sm), ra_tran=round(rt), cho_diem=cho_diem, cho_do=cho_do, thu=round(thu)))
    return log

if __name__ == '__main__':
    def hien(ten, l, moc):
        print(ten)
        for y in l:
            if y['ngay'] in moc: print(f"  ngay {y['ngay']:2}: Bac Trai {y['dau']:2} tam {y['tam']:2} bac linh {y['linh']} quan {y['quan']:6} suc {y['sm']:6} ra tran {y['ra_tran']:6} nghe {list(y['bac'].values())} thieu diem/do {y['cho_diem']}/{y['cho_do']}")
        x = [y['ngay'] for y in l if y['dau'] >= 60]; print('  Bac Trai 60: ngay', x[0] if x else 'chua')
    for ten in G['ho_so']: hien(ten, chay(ten), (1, 3, 7, 14, 28, 42, 56, 70))
    hien('gio1, 5 ngay moi tuan', chay('gio1', ngay_moi_tuan=5), (7, 28, 70))
    for v in (28, 42): hien(f'gio1 vao ngay {v}', chay('gio1', vao=v), (v + 1, v + 7, v + 14, 70))
