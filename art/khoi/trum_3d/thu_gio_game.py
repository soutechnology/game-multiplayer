"""Thú gió hoang: dùng nguyên cử động của thu_3d, đổi tên cho khớp các con khác. THU_GIO là thư mục có dong.py, khung.py, thu_gio.blend, w.npz."""
import os, sys
_lam = os.environ.get('LAM', '.'); TG = os.environ.get('THU_GIO', _lam + '/tg'); os.environ['LAM'] = TG; sys.path.insert(0, TG)
import dong as G; os.environ['LAM'] = _lam
class n:
    me = G.me
    @staticmethod
    def dat(q, ch=None): a, t = q; G.dat(G.HAM[a][0](t), a == 'nga', .15 + 1.6 * G.mm((t - .6) / .35))
CHAM = {}; HAM = {ten: ((lambda a: lambda t: (a, t))(a), G.HAM[a][1]) for ten, a in dict(dung='dung', di='chay', danh='vo', nga='nga').items()}
SAI = G.SAI
