"""Người không phải lính: trinh sát bay, người làm việc, Đoàn Chạy Đói và Đám Cướp Đói."""
import canh
from binh_chung import *
from binh_chung import QuanBo, tay_nam, huong, coc_nhon, la, gio, noi, xoay, nga, ta_ao, luoi_da, quan_day, chuy_gai, ngon_lua, soi_cong, choang, BO_LONG, S, V, HAI_TAY
R = np.random.RandomState
O = dict(o=176, khung=2.915, tam=.80)

# ---- Trinh sát cưỡi cánh da
def canh_da(cha):
    """Con cánh da: đầu mỏ dài có mào, cánh màng căng trên xương ngón. Trả về khớp."""
    C, C2, X = '#4b4252', '#2a2430', '#d8c49a'; J = {}; T = J['than'] = khop('bay', cha)
    luoi(*duc(gon(gop([.10, .08, .06], cau([0, 0, 0], [.21, .46, .20], C), cau([0, -.26, .03], [.25, .24, .21], C), ong([0, -.40, .06], [0, -.66, .26], .13, .085, C), ong([0, .36, 0], [0, .74, .02], .11, .03, C)), .008, 14, 2, .25), [-.32, -.80, -.28], [.32, .82, .40], .016), 'dathu', T)
    D = J['dau'] = khop('dau', T, (0, -.68, .28)); f = gop([.04, .02, .03, .03], cau([0, -.02, .02], [.105, .16, .105], X), ong([0, -.12, .01], [0, -.62, -.10], .070, .010, X), ong([0, .02, .06], [0, .46, .30], .065, .012, X), ong([-.05, -.14, .075], [.05, -.14, .075], .035, .035, X))
    f = to(f, lambda P: ((((P[:, 1] > .10) & (np.sin(P[:, 1] * 38) > .1)) | ((np.abs(P[:, 0]) < .022) & (P[:, 2] > .03) & (P[:, 1] < -.10))) * 1., 'phe'))
    for g in (-1, 1): f = khoet(.006, f, cau([g * .085, -.085, .035], [.035, .045, .028], '#160f10'), '#160f10'); luoi(*duc(cau([g * .082, -.088, .035], [.020, .026, .017], '#ff8a24'), [g * .082 - .04, -.13, .0], [g * .082 + .04, -.05, .07], .005), 'mat_lua', D)
    luoi(*duc(gon(f, .004, 18, 3, .18), [-.15, -.68, -.16], [.15, .52, .36], .010), 'xuong', D); luoi(*duc(ong([0, -.06, -.07], [0, -.52, -.17], .045, .008, '#a8906a'), [-.07, -.56, -.21], [.07, .02, .0], .009), 'xuong', D)
    for i, m in enumerate(BO_LONG['xam']): soi(tua(np.array([0, -.34, .08]), .20, .17, 70, .22, .017, 9 + i, .7), m, 'long', T)
    for q, g in HAI_TAY:
        A = J['canh_' + q] = khop('canh', T, (g * .16, -.24, .10)); B = J['mut_' + q] = khop('mut', A, (g * .78, -.10, 0))
        def mang(P, a, b, sau0, sau1, rach):  # màng cánh giữa hai mép, mép sau rách lượn
            x, y, z = P.T; u = np.clip((x * g - a) / (b - a), 0, 1); truoc = -.02 - .10 * u if rach == 0 else .02 + .62 * u ** 1.5; sau = sau0 + (sau1 - sau0) * u - .085 * np.abs(np.sin(u * np.pi * (3 if rach == 0 else 4))); d = np.maximum.reduce([np.abs(z + .05 * np.sin(np.clip((y - truoc) / .6, 0, 1) * 3.1)) - .010, truoc - y, y - sau, a - x * g, x * g - b]); k = np.clip(np.abs(np.sin(u * np.pi * 3)) * 3 - .3, 0, 1)[:, None]; c = hx('#6e4a52') * k + hx(C2) * (1 - k); ph = (y > sau - .13)[:, None]; return d * .7, np.where(ph, hx('phe'), c)
        lo = lambda a, b: (min(g * a, g * b) - .03, max(g * a, g * b) + .03)
        x0, x1 = lo(0, .80); luoi(*duc(lambda P: mang(P, 0, .80, .62, .78, 0), [x0, -.16, -.08], [x1, .84, .04], .014), 'vai', A); x0, x1 = lo(0, 1.05); luoi(*duc(lambda P: mang(P, 0, 1.05, .88, .70, 1), [x0, -.05, -.08], [x1, .98, .04], .014), 'vai', B)
        soi_cong([([[0, 0, 0], [g * .40, -.10, .05], [g * .78, -.10, 0]], .055, .032, 12)], '#a8906a', A); soi_cong([([[0, 0, 0], [g * .55, .16, .03], [g * 1.05, .62, 0]], .045, .005, 14), ([[0, 0, 0], [g * .05, -.10, .02], [g * .02, -.18, -.04]], .030, .004, 7), ([[0, 0, 0], [g * .30, .40, .01], [g * .42, .78, 0]], .024, .004, 10), ([[0, 0, 0], [g * .06, .45, .01], [g * .04, .82, 0]], .022, .004, 10)], '#a8906a', B)
        soi_cong([([[g * .10, .34, -.08], [g * .13, .56, -.20], [g * .13, .74, -.18]], .050, .020, 8)] + [([[g * .13 + x, .74, -.18], [g * .13 + x * 2, .84, -.22], [g * .13 + x * 2, .86, -.30]], .022, .003, 6) for x in (-.04, 0, .04)], C2, T)
    return J
class TrinhSat:
    """Trinh sát cưỡi con cánh da, bay trên cao, bóng rơi xuống đất."""
    ma, o, khung, tam, dong_tac = 'trinh_sat', 272, 4.505, 1.02, ('dung', 'di')
    def __init__(s):
        s.goc = khop('goc'); s.nho = khop('nho', s.goc); s.C = canh_da(s.nho); g = khop('ng', s.C['than'], (0, .02, -.42)); g.scale = [.86] * 3; s.J = J = nguoi(g, 'phe', kieu='mo', long='xam', to_=.80, giap=0, choang_=True)
        for q, k in HAI_TAY: xoay(J['dui_' + q], -40, -k * 34); xoay(J['goi_' + q], 88)
        s.tu = khop('duoc', J['than']); coc_nhon(s.tu, -.3, .38, .030, GO, dm=0); f = khop('ngon', s.tu, (0, 0, .38)); ngon_lua(f, .55); s.lua = f
    def dat(s, dt, t):
        C, J = s.C, s.J; b = S(t); di = dt == 'di'; bien = 34 if di else 24; a = bien * b + 6; a2 = bien * .9 * S(t - .14) + 4
        s.nho.location = (0, 0, 1.42 - .10 * S(t - .05)); xoay(C['than'], (9 if di else -10) + 3 * S(t - .2)); xoay(C['dau'], (-6 if di else 12) - 4 * S(t - .2))
        for q, g in HAI_TAY: xoay(C['canh_' + q], 0, -g * a, g * (6 if di else 0)); xoay(C['mut_' + q], 0, -g * a2, g * (-14 if di else -4))
        xoay(J['hong']); xoay(J['than'], 18 if di else 6, 0, 0); xoay(J['dau'], -14 if di else -4, 0, 0 if di else 14 * b); tay_nam(J, 't', (.14, -.42, .20)); A = V(-.42, -.24, .36); s.tu.location = A; huong(s.tu, (-.2, .25 if di else -.1, 1)); tay_nam(J, 'p', A); s.lua.scale = [.55, .55, .55 * (1 + .2 * S(2 * t))]; xoay(J['choang'], 42 + 9 * S(2 * t) if di else 18 + 5 * b)

# ---- Người làm việc trong trại
class NguoiLam(QuanBo):
    """Thợ trong trại: vai trần, băng trán màu phe, rìu đá. Động tác danh là bổ củi, đẽo đá."""
    ma, o, khung, tam, mu, kho_, giu, dong_tac = 'nguoi_lam', 176, 2.915, .80, 'dan', dict(to_=.92, giap=0, don=True, dau_to=1.05), ('riu',), ('dung', 'di', 'danh')
    def do(s, th):
        s.riu = khop('riu', th); coc_nhon(s.riu, -.36, .52, .034, GO, dm=0); luoi_da(s.riu, (0, .04, .42), (0, -1, 0), .34, .13, .05, 3, .7); quan_day(s.riu, .32, .52, .060, DAY, 7); gio(th, (.10, .33, .26), 1.25, '#7a5630'); [luoi(*duc(ong([x, .30 + y, .25], [x * 1.5, .32 + y, .62], .040, .036, m), [x * 1.5 - .1, .2 + y, .18], [x * 1.5 + .1, .42 + y, .7], .011), 'go', th) for x, y, m in ((.04, 0, '#7a4b35'), (.13, .04, '#8f5f49'), (.20, -.02, '#6b4030'))]
    def dung(s, b): A = (-.34, -.24, .20 + .008 * b); s.riu.location = A; huong(s.riu, (.10, .75, .75)); tay_nam(s.J, 'p', A); tay_nam(s.J, 't', (.34, -.10, .04), (1, .3, -.2))
    def di(s, b): A = (-.32, -.24 + .02 * b, .22); s.riu.location = A; huong(s.riu, (.10, .75, .75)); tay_nam(s.J, 'p', A); tay_nam(s.J, 't', (.38, -.10 + .16 * b, .04))
    def danh(s, t):
        a, ng, th, ha, dp, dtt = noi([(0, (70, -6, 4, .6, 4, -8)), (.36, (150, -10, -14, .62, 10, -12)), (.55, (-22, 6, 34, .53, 18, -34)), (.72, (-18, 5, 32, .535, 18, -34))], t); s.nguoi_nghieng(th, ng, ha, dp, dtt); r = math.radians(a); A = V(-.10, -.30, .16 + .16 * math.sin(r)); d = V(.05, -math.cos(r), math.sin(r)).normalized(); s.riu.location = A; huong(s.riu, d); tay_nam(s.J, 'p', A + d * .16); tay_nam(s.J, 't', A - d * .14)
class NguoiGanh(QuanBo):
    """Thợ khuân vác: vác khúc gỗ trên vai."""
    ma, o, khung, tam, mu, kho_, dong_tac = 'nguoi_ganh', 176, 2.915, .80, 'dan', dict(to_=.96, giap=0, don=True, dau_to=1.0, da=('#a0663f', '#7c4a2e')), ('dung', 'di')
    def do(s, th):
        s.go = khop('go', th, (-.40, .02, .72)); huong(s.go, (.05, -1, .05)); luoi(*duc(gon(gop(.01, ong([0, 0, -.70], [0, 0, .70], .135, .125, '#6d4632'), ong([0, 0, .70], [0, 0, .72], .115, .105, '#cfa56f'), ong([0, 0, -.72], [0, 0, -.70], .115, .115, '#cfa56f')), .010, 12, 2, .3), [-.18, -.18, -.90], [.18, .18, .90], .015), 'go', s.go); quan_day(s.go, -.34, -.22, .145, DAY, 4); quan_day(s.go, .22, .34, .142, 'phe', 4)
    def dung(s, b): xoay(s.J['dau'], 0, 10, -8); tay_nam(s.J, 'p', (-.46, -.26, .64)); tay_nam(s.J, 't', (.10, -.42, .50), (1, .1, -.3))
    def di(s, b): xoay(s.J['than'], 10, 4, -3 * b); xoay(s.J['dau'], -6, 8, 0); tay_nam(s.J, 'p', (-.46, -.26, .64)); tay_nam(s.J, 't', (.36, -.16 + .16 * b, .06))

# ---- Đoàn Chạy Đói: gầy, còng, trùm vải rách
class Doi(QuanBo):
    o, khung, tam, mu, co_mau, dong_tac = 160, 2.65, .72, 'bong', False, ('dung', 'di'); vai_rach = '#6f5b45'
    kho_ = dict(to_=.72, giap=0, don=True, dau_to=.92, long='cat', da=('#9a6c4c', '#6f4a36'), mat='#7a5a34')
    def __init__(s): canh.MAU_THU[0] = s.vai_rach; super().__init__(); s.ao_rach(s.than)
    def ao_rach(s, th):
        def f(P):
            x, y, z = P.T; a = np.arctan2(x, y); R_ = np.hypot(x, y / .80); q = .30 + .14 * np.clip(.40 - z, 0, 1) + .018 * np.sin(a * 9 + 3 * z) * np.clip(.6 - z, 0, 1); vai = np.clip(z - .42, 0, .3) * 1.1; d = np.maximum.reduce([np.abs(R_ - q + vai) - .016, z - .64, -(z + .30 + .07 * np.sin(a * 13) * np.cos(a * 5)), (np.abs(a) - 2.35) * R_ * .8]); n = nhieu(P, 7, 4)[:, None]; k = ((np.abs(x - .16) < .07) & (np.abs(z - .1) < .08))[:, None]; return d * .7, np.where(k, hx('#8d7a55'), hx('phe') * 1.)
        luoi(*duc(f, [-.56, -.46, -.44], [.56, .46, .68], .014), 'vai', th)
    def cong(s, dt, b): xoay(s.J['than'], 20 + (2 * b if dt == 'di' else b)); xoay(s.J['dau'], -4 + 2 * b, 0, 4 * b)
class DoiGanh(Doi):
    """Người gánh gồng: đòn gánh hai đầu giỏ, đồ đạc còn lại của cả nhà."""
    ma, vai_rach, o, khung = 'chay_doi_ganh', '#6f5b45', 176, 2.915
    def do(s, th):
        s.don = khop('don', th, (.05, .06, .72)); soi_cong([([[g * 0., 0, 0], [g * .55, 0, .03], [g * .95, 0, -.08]], .034, .022, 12) for g in (-1, 1)], '#7a4b35', s.don); s.gio_ = []
        for g in (-1, 1):
            c = khop('treo', s.don, (g * .92, 0, -.07)); s.gio_.append(c); soi([(np.array([[0, 0, 0], [x, y, -.42]]), [.011, .011]) for x, y in ((.17, 0), (-.17, 0), (0, .17), (0, -.17))], DAY, 'long', c); q = gio(c, (0, 0, -.52), 1.35, '#8a6238')
            luoi(*duc(gop(.05, cau([0, 0, .12], [.17, .17, .10], '#8f7f66' if g < 0 else '#74413a'), cau([.06, .04, .20], [.08, .09, .07], '#a08a5c')), [-.22, -.22, -.0], [.22, .22, .30], .014), 'vai', q)
    def dung(s, b): s.cong('dung', b); s.treo(2 * b); tay_nam(s.J, 'p', (-.30, -.10, .64), (.8, -.2, -.6)); tay_nam(s.J, 't', (.36, -.08, .66), (.8, -.2, -.6))
    def treo(s, k): xoay(s.don, -14, k * .6, 0); [xoay(c, 14 + k * 2.5) for c in s.gio_]
    def di(s, b): s.cong('di', b); s.treo(4 * b); tay_nam(s.J, 'p', (-.30, -.10, .64), (.8, -.2, -.6)); tay_nam(s.J, 't', (.36, -.08, .66), (.8, -.2, -.6))
class DoiGay(Doi):
    """Người già chống gậy, bọc đồ to trên lưng."""
    ma, vai_rach = 'chay_doi_gay', '#5a6450'
    def do(s, th):
        s.gay = khop('gay', th); soi_cong([([[0, 0, -.60], [.02, .01, .2], [0, 0, .60], [0, -.10, .74], [0, -.18, .66]], .024, .015, 18)], '#7a5a3c', s.gay); luoi(*duc(gon(gop(.06, cau([0, .36, .36], [.27, .22, .26], '#7d6a4c'), cau([.10, .34, .60], [.12, .11, .10], '#8f7f66')), .016, 9, 3, .3), [-.36, .06, .04], [.36, .64, .78], .017), 'vai', th); soi([(np.array([[g * .10, .18, .60], [g * .22, -.05, .58], [g * .22, -.24, .36], [g * .10, .20, .12]]), [.018] * 4) for g in (-1, 1)] + [(np.array([[math.cos(a) * .275, .36 + math.sin(a) * .225, .36 + .03 * math.sin(3 * a)] for a in np.linspace(0, 6.3, 24)]), [.014] * 24)], DAY, 'long', th)
    def cam(s, y): A = V(-.32, -.36 + y, .22); s.gay.location = A; huong(s.gay, (0, .30 - y * .8, 1)); tay_nam(s.J, 'p', A); tay_nam(s.J, 't', (.18, -.26, .34))
    def dung(s, b): s.cong('dung', b); s.cam(0)
    def di(s, b): s.cong('di', b); s.cam(-.08 * b)
class DoiMe(Doi):
    """Mẹ địu con trước ngực, dắt một đứa nhỏ đi bên cạnh."""
    ma, vai_rach, o, khung = 'chay_doi_me', '#74483f', 176, 2.915
    def __init__(s):
        super().__init__(); g = s.con = khop('con', s.goc, (.80, -.10, 0)); g.scale = [.54] * 3; c = khop('v', g); s.C = nguoi(c, 'phe', kieu='bong', **{**Doi.kho_, 'dau_to': 1.35, 'long': 'bun'}); s.ao_rach(s.C['than'])
    def do(s, th): b = khop('be', th, (.02, -.30, .34)); luoi(*duc(gon(gop(.03, cau([0, 0, 0], [.20, .13, .12], '#a08a5c'), cau([.13, -.03, .07], [.085, .085, .085], '#a08a5c'), cau([.14, -.09, .075], [.055, .045, .055], '#c08a64')), .006, 15, 3, .2), [-.26, -.19, -.18], [.26, .17, .2], .011), 'vai', b); soi([(np.array([[-.20, .0, .0], [-.30, .25, .22], [.10, .48, .26], [.26, .22, .22], [.16, .02, .05]]), [.034] * 5)], '#a08a5c', 'vai', b)
    def dat(s, dt, t):
        super().dat(dt, t); J = s.C; b = S(t + .5); c = math.cos(4 * math.pi * t); J['hong'].location = (0, 0, .605 + (.02 * c if dt == 'di' else .006 * b)); xoay(J['than'], 10); xoay(J['dau'], -8, 0, 14 if dt == 'dung' else 0); d = 30 * b if dt == 'di' else 3; n = lambda f: 8 + 40 * max(0, math.sin(2 * math.pi * (t + f))) if dt == 'di' else 6
        xoay(J['dui_p'], -d, 6); xoay(J['goi_p'], n(.77)); xoay(J['dui_t'], d, -6); xoay(J['goi_t'], n(.27)); tay_nam(J, 'p', (-.40, -.06, .72), (.8, .2, .2)); tay_nam(J, 't', (.30, -.12, .06))
    def dung(s, b): s.cong('dung', b); xoay(s.J['dau'], 14 + 3 * b, 0, 6); tay_nam(s.J, 'p', (-.02, -.44, .24)); tay_nam(s.J, 't', (.46, -.10, .10), (.6, .4, -.4))
    def di(s, b): s.cong('di', b); tay_nam(s.J, 'p', (-.02, -.44, .24)); tay_nam(s.J, 't', (.46, -.10, .10), (.6, .4, -.4))

# ---- Đám Cướp Đói: vẫn là người đói, nhưng đã cầm vũ khí
class Cuop(QuanBo):
    """Cướp trùm khăn đỏ gỉ, mặt nạ hàm xương, dao xương to bản, bao đồ cướp trên lưng."""
    ma, o, khung, tam, mu, co_mau, giu = 'cuop', 176, 2.915, .80, 'bong', False, ('dao',); vai_rach = '#8c2f1f'
    kho_ = dict(to_=.90, giap=1, long='gi', da=('#96644a', '#6b4433'), mat='#ff6a1e')
    def __init__(s): canh.MAU_THU[0] = s.vai_rach; super().__init__()
    def do(s, th):
        s.dao = khop('dao', th); coc_nhon(s.dao, -.18, .22, .036, GO, dm=0); quan_day(s.dao, -.12, .10, .044, 'phe', 7)
        def f(P): x, y, z = P.T; t = np.clip((z - .16) / .72, 0, 1); w = .075 + .085 * t; ra = -.02 - .05 * t; d = np.maximum.reduce([np.abs(y - ra) - w + .018 * np.abs(np.sin(z * 31)) * (y < ra), np.abs(x) - .030 * np.clip(1.1 - np.clip((ra - y) / w, 0, 1), .1, 1), .16 - z, z - .88 + 1.1 * np.clip(y - ra + w * .2, 0, 1)]); k = np.clip((ra - y) / w * 1.5, 0, 1)[:, None]; return d * .7, hx('#9a6f3c') * (1 - k) + hx('#e8c486') * k
        luoi(*duc(f, [-.05, -.28, .12], [.05, .16, .92], .0105), 'xuong', s.dao); luoi(*duc(gon(gop(.05, cau([.05, .38, .34], [.27, .23, .30], '#6b563a'), ong([-.05, .30, .60], [-.16, .16, .72], .10, .05, '#6b563a')), .016, 9, 3, .3), [-.34, .02, -.02], [.40, .68, .82], .017), 'vai', th); soi_cong([([[.16, .44, .56], [.22, .50, .74], [.16, .52, .90]], .050, .006, 9)], '#cdb88e', th); quan_day(khop('d', th, (-.12, .22, .66)), -.03, .03, .078, DAY, 3)
        dau = s.J['dau']; luoi(*duc(khoet(.01, gop(.03, cau([0, -.105, -.085], [.125, .100, .062], '#d8c49a'), ong([-.12, -.03, -.06], [.12, -.03, -.06], .055, .055, '#d8c49a')), cau([0, .0, -.05], [.11, .10, .08], '#160f10'), '#160f10'), [-.2, -.24, -.18], [.2, .1, .02], .009), 'xuong', dau); soi_cong([([[x, -.185 + 1.6 * x * x, -.05], [x * 1.05, -.205 + 1.6 * x * x, .015 + .035 * (abs(x) > .06)]], .018, .003, 5) for x in (-.09, -.055, -.02, .02, .055, .09)], '#efe3c4', dau)
    def dung(s, b): A = (-.42, -.22, .14 + .008 * b); s.dao.location = A; huong(s.dao, (-.15, -.55, .85)); tay_nam(s.J, 'p', A); tay_nam(s.J, 't', (.24, -.20, .52), (1, .2, -.3))
    def di(s, b): A = (-.42, -.12 - .10 * b, .14); s.dao.location = A; huong(s.dao, (-.15, -.8, .65)); tay_nam(s.J, 'p', A); tay_nam(s.J, 't', (.24, -.20, .52), (1, .2, -.3))
    def danh(s, t):
        a, ng, th, ha, dp, dtt = noi([(0, (60, -10, 4, .6, 2, -6)), (.34, (160, -34, -10, .61, 12, -14)), (.55, (-25, 28, 26, .55, 24, -40)), (.74, (-18, 22, 22, .555, 24, -40))], t); s.nguoi_nghieng(th, ng, ha, dp, dtt, .05 if dtt < -20 else 0); r = math.radians(a); A = (-.22, -.12 - .26 * math.cos(r), .30 + .30 * math.sin(r)); s.dao.location = A; huong(s.dao, (.2, -math.cos(r), math.sin(r))); tay_nam(s.J, 'p', A, (.8, .3, -.4)); tay_nam(s.J, 't', (.40, -.05, .26))
class CuopDuoc(Cuop):
    """Tên cầm đầu: sừng gãy, chùy gai và đuốc cháy."""
    ma, mu, giu = 'cuop_duoc', 'gai', ('chuy',)
    kho_ = dict(to_=1.0, giap=2, long='hung', da=('#96644a', '#6b4433'), mat='#ff6a1e', so='#b59c72', choang_=True)
    def do(s, th): s.chuy = khop('chuy', th); chuy_gai(s.chuy); s.duoc = khop('duoc', th); coc_nhon(s.duoc, -.32, .40, .034, GO, dm=0); quan_day(s.duoc, .26, .42, .056, '#4b2f22', 5); s.lua = khop('ngon', s.duoc, (0, 0, .40)); ngon_lua(s.lua, .75)
    def dat(s, dt, t): super().dat(dt, t); s.lua.scale = [.75, .75, .75 * (1 + .18 * S(2 * t))]
    def cam(s, A, d, B, e): s.chuy.location = A; huong(s.chuy, d); tay_nam(s.J, 'p', A, (.8, .3, -.4)); s.duoc.location = B; huong(s.duoc, e); tay_nam(s.J, 't', B)
    def dung(s, b): s.cam((-.44, -.20, .12 + .008 * b), (-.2, -.6, .8), (.42, -.28, .32), (.15, -.1, 1))
    def di(s, b): s.cam((-.44, -.12 - .1 * b, .14), (-.15, -.7, .8), (.42, -.28 + .05 * b, .34), (.1, .15, 1))
    def tha(s, t): s.duoc.location = (.44, -.20 * (1 - t), .28); huong(s.duoc, (.3 + t, 0, 1 - .8 * t)); tay_nam(s.J, 't', (.44, -.20 * (1 - t), .28))
    def danh(s, t):
        a, ng, th, ha, dp, dtt = noi([(0, (60, -10, 4, .6, 2, -6)), (.34, (160, -30, -12, .61, 12, -14)), (.55, (-20, 26, 28, .55, 24, -40)), (.74, (-12, 20, 24, .555, 24, -40))], t); s.nguoi_nghieng(th, ng, ha, dp, dtt, .05 if dtt < -20 else 0); r = math.radians(a); s.cam((-.24, -.12 - .26 * math.cos(r), .30 + .30 * math.sin(r)), (.12, -math.cos(r), math.sin(r)), (.46, -.14, .34), (.3, .2, 1))
DAN = {c.ma: c for c in (TrinhSat, NguoiLam, NguoiGanh, DoiGanh, DoiGay, DoiMe, Cuop, CuopDuoc)}
