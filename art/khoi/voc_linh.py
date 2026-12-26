"""Vóc dáng riêng của từng loại quân. Nặn người theo khuôn chung rồi bóp lại theo vóc: mọi thứ dính trên người (đai, khăn, giáp) bị bóp theo nên luôn khớp thân.
Các số là bội so với khuôn. to: cỡ cả người; chan, lung, tay: dài chân, lưng, tay; vai, nguc, eo, hong: bề ngang; day: ngực dày; bung: bụng nhô (đơn vị thật); net: cơ nổi;
bap, cang, dui: bắp tay, cẳng tay, chân to nhỏ; co: cổ dài thêm; dau: cỡ đầu; gu: lưng gù; dang: đứng dạng chân thêm (độ); chung: chùng gối (độ); nu: nữ; the: thế đứng (cúi, nghiêng, vặn);
khan: khăn lông vai dày mỏng; ung: đi ủng lông hay chân trần; longh: lông quanh hông; vat: kiểu khố (kho, ngan, vay, dai); voi: tầm tay cầm vũ khí dời đi (x, y, z);
son: kiểu sơn mình; khoa: khoá sọ ở đai; nanh: vòng nanh; mac: đồ mặc riêng trong dau_rieng; giapv: giáp vai (gai, da, đá); nut: da nứt lửa."""
import numpy as np
MAC = dict(to=1., chan=1., lung=1., tay=1., vai=1., nguc=1., eo=1., hong=1., day=1., bung=0., net=1., bap=1., cang=1., dui=1., co=0., dau=1.02, gu=0., dang=0., chung=0., nu=False, the=(0, 0, 0), khan=1., ung=True, longh=1., vat='kho', voi=(0, 0, 0), son='cheo', khoa=True, nanh=True, mac=(), giapv='gai', nut=False)
VOC = {
    # quân chung
    'vach_da': dict(to=1.10, chan=.74, vai=1.26, nguc=1.32, eo=1.55, hong=1.42, day=1.25, bung=.04, bap=1.38, cang=1.30, dui=1.55, dau=.80, co=-.06, dang=9, khan=1.1, khoa=False, nanh=False, son='', mac=('giap_da',), giapv='da'),
    'sao_vot': dict(to=.96, chan=1.95, lung=1.22, tay=1.38, vai=.74, nguc=.72, eo=.66, hong=.74, day=.76, net=.7, bap=.62, cang=.62, dui=.64, co=.07, dau=.90, khan=.30, longh=0, vat='dai', ung=False, the=(-2, -4, 6), voi=(-.20, .14, 0), khoa=False, nanh=False, son='doc'),
    'loi_bun': dict(to=.88, chan=2.15, lung=.78, tay=1.35, vai=.70, nguc=.72, eo=.68, hong=.72, day=.85, net=.5, bap=.55, cang=.58, dui=.52, co=.10, dau=1.05, gu=.20, chung=20, khan=.35, longh=0, vat='ngan', ung=False, voi=(-.18, .14, 0), khoa=False, nanh=False, son='suon'),
    'bay_ho': dict(to=.92, chan=.55, lung=.86, tay=1.12, vai=1.12, nguc=1.20, eo=1.42, hong=1.30, day=1.18, bung=.05, bap=1.10, cang=1.60, dui=1.25, co=-.05, dau=1.28, gu=.06, dang=9, khan=0, longh=.5, vat='ngan', khoa=False, nanh=False, son='', mac=('tap_de',)),
    'cung_bup': dict(to=.92, chan=1.65, lung=1.02, tay=1.12, vai=.66, nguc=.68, eo=.55, hong=.92, day=.74, net=.3, bap=.50, cang=.56, dui=.80, co=.05, dau=.92, nu=True, khan=0, longh=0, vat='vay', dang=-6, the=(0, 4, 0), khoa=False, nanh=False, son='', mac=('dai_cheo',)),
    'lao_day': dict(to=.98, chan=1.42, lung=1.12, tay=1.30, vai=1.18, nguc=1.08, eo=.72, hong=.78, day=.92, net=1.25, bap=.98, cang=.88, dui=.92, dau=.88, co=.03, khan=0, longh=0, ung=False, khoa=False, nanh=False, son='', mac=('cuon_day',)),
    'quang_lua': dict(to=.98, chan=.66, lung=1.0, vai=.94, nguc=1.12, eo=1.72, hong=1.40, day=1.15, bung=.25, net=.1, bap=.95, cang=.88, dui=1.10, co=-.03, dau=1.10, dang=7, khan=.3, longh=.4, ung=False, the=(-8, 0, 0), voi=(0, -.12, 0), khoa=False, nanh=False, son='tron', mac=('lo_lung',), nut=True),
    'cuoi_mai': dict(to=1.02, chan=.9, vai=1.12, nguc=1.22, eo=1.75, hong=1.5, day=1.2, bung=.20, net=.2, bap=1.15, cang=1.05, dui=1.3, dau=.96, khan=1.1, khoa=False, nanh=False, son='tron'),
    'cuoi_gio': dict(to=.84, chan=1.25, vai=.70, nguc=.70, eo=.58, hong=.86, day=.76, net=.3, bap=.56, cang=.60, dui=.78, tay=1.12, dau=1.04, co=.03, nu=True, khan=.3, longh=0, ung=False, vat='vay', khoa=False, nanh=False, son='', mac=('khan_bay',)),
    'keo_luy': dict(to=1.16, chan=.80, lung=1.04, tay=1.18, vai=1.38, nguc=1.32, eo=1.05, hong=1.0, day=1.35, net=1.35, bap=1.55, cang=1.15, dui=1.25, dau=.68, gu=.17, co=-.03, dang=5, khan=.8, longh=.5, khoa=False, nanh=False, son='', mac=('ach',)),
    # quân vùng
    'leo_tan': dict(to=.86, chan=1.15, lung=.92, tay=1.48, vai=.84, nguc=.80, eo=.68, hong=.74, day=.82, net=.9, bap=.62, cang=.86, dui=.70, dau=1.05, gu=.14, chung=30, dang=9, khan=0, longh=0, ung=False, vat='ngan', khoa=False, nanh=False, son='dom'),
    'lan_da': dict(to=1.02, chan=.78, tay=1.30, vai=1.22, nguc=1.12, eo=.95, hong=1.0, day=1.05, net=1.2, bap=1.08, cang=1.95, dui=1.15, dau=.82, gu=.08, dang=6, khan=.4, longh=.5, khoa=False, nanh=False, son='ngang', giapv='đá'),
    'tha_luoi': dict(to=1.0, chan=1.18, lung=1.05, tay=1.15, vai=1.0, nguc=1.15, eo=1.12, hong=.82, day=1.40, bung=.06, net=.5, bap=.88, cang=1.05, dui=.62, dau=.94, khan=0, longh=0, ung=False, vat='ngan', khoa=False, nanh=False, son='ngang', mac=('khoac_luoi',)),
    'lua_bay': dict(to=.92, chan=1.3, lung=1.12, tay=1.15, vai=.92, nguc=.86, eo=.72, hong=.8, day=.85, net=.8, bap=.74, cang=.74, dui=.8, dau=.96, co=.03, khan=.8, longh=0, khoa=False, son=''),
    'vui_cat': dict(to=.94, lung=1.18, tay=1.32, vai=.84, nguc=.80, eo=.66, hong=.9, day=.8, net=.8, bap=.62, cang=.74, dui=.7, dau=.98, gu=.16, khan=0, longh=0, vat='ngan', khoa=False, nanh=False, son='suon'),
    'thoi_ong': dict(to=.74, chan=.92, lung=.90, tay=1.10, vai=.72, nguc=.78, eo=.84, hong=.8, day=.8, bung=.05, net=.1, bap=.52, cang=.58, dui=.58, dau=1.42, gu=.08, chung=10, khan=0, longh=0, ung=False, vat='ngan', khoa=False, nanh=False, son='dom'),
    'vo_oc': dict(to=1.04, chan=.60, lung=.95, vai=1.10, nguc=1.30, eo=1.65, hong=1.45, day=1.45, bung=.03, net=.4, bap=1.05, cang=1.15, dui=1.35, dau=.90, co=-.06, dang=9, khan=0, longh=.5, khoa=False, nanh=False, son=''),
    'goi_trieu': dict(to=1.02, chan=1.60, lung=1.18, tay=1.25, vai=.76, nguc=.74, eo=.70, hong=.75, day=.78, net=0, bap=.52, cang=.55, dui=.62, dau=.90, co=.06, gu=.05, khan=.5, longh=0, vat='dai', ung=False, khoa=False, nanh=False, son=''),
    # người trong trại, trinh sát
    'trinh_sat': dict(to=.76, chan=1.1, lung=.95, tay=1.1, vai=.72, nguc=.72, eo=.62, hong=.76, day=.78, net=.3, bap=.52, cang=.58, dui=.62, dau=1.22, gu=.10, khan=.4, longh=0, ung=False, vat='ngan', khoa=False, nanh=False, son=''),
    'nguoi_lam': dict(to=.94, chan=.98, lung=.98, tay=1.08, vai=1.12, nguc=1.16, eo=1.30, hong=1.15, day=1.15, bung=.12, net=.4, bap=1.08, cang=1.30, dui=1.1, dau=1.10, co=-.03, dang=5, longh=.4, son='', mac=('tap_de',)),
    'nguoi_ganh': dict(to=.94, chan=1.38, lung=1.04, tay=1.12, vai=.80, nguc=.80, eo=.66, hong=1.02, day=.82, net=.35, bap=.68, cang=.72, dui=.92, dau=.96, co=.02, nu=True, longh=0, vat='vay', ung=False, son=''),
    # cướp: một tên đói gầy còng, một tên đầu sỏ to xác
    'cuop': dict(to=.86, chan=1.35, lung=.98, tay=1.42, vai=.84, nguc=.76, eo=.60, hong=.72, day=.78, net=.8, bap=.56, cang=.66, dui=.58, dau=1.08, co=.04, gu=.24, chung=16, dang=5, khan=.4, longh=0, ung=False, vat='ngan', khoa=False, nanh=False, son='suon'),
    'cuop_duoc': dict(to=1.08, chan=.92, lung=1.05, tay=1.22, vai=1.34, nguc=1.26, eo=1.28, hong=1.1, day=1.28, bung=.14, net=.7, bap=1.35, cang=1.35, dui=1.25, dau=.80, co=-.03, gu=.08, dang=6, khan=1.1, longh=.6),
    # người chạy đói
    'chay_doi_ganh': dict(to=.84, chan=1.42, lung=1.05, tay=1.18, vai=.84, nguc=.70, eo=.60, hong=.74, day=.70, net=.5, bap=.48, cang=.54, dui=.50, dau=1.06, co=.06, gu=.06, longh=0, ung=False, vat='ngan'),
    'chay_doi_gay': dict(to=.76, chan=.92, lung=.88, tay=1.12, vai=.74, nguc=.80, eo=.80, hong=.8, day=.85, net=.1, bap=.46, cang=.52, dui=.50, dau=1.20, co=.04, gu=.32, chung=14, longh=0, ung=False),
    'chay_doi_me': dict(to=.80, chan=1.25, lung=1.0, tay=1.05, vai=.70, nguc=.74, eo=.66, hong=1.05, day=.78, net=.1, bap=.48, cang=.52, dui=.72, dau=1.04, co=.02, nu=True, longh=0, ung=False, vat='vay'),
    'tre_con': dict(to=.80, chan=.80, lung=.86, tay=.92, vai=.76, nguc=.84, eo=.9, hong=.9, day=.9, bung=.04, net=0, bap=.62, cang=.66, dui=.72, dau=1.55, longh=0, ung=False),
    # bốn kiểu người chèo thuyền
    'cheo_gay': dict(to=.92, chan=1.1, lung=1.15, tay=1.25, vai=.84, nguc=.80, eo=.68, hong=.8, day=.8, net=.9, bap=.66, cang=.74, dui=.7, dau=1.0, co=.05, khan=.3, longh=0, ung=False, khoa=False, nanh=False, son='suon'),
    'cheo_beo': dict(to=1.0, chan=.85, lung=.95, vai=1.02, nguc=1.18, eo=1.65, hong=1.4, day=1.2, bung=.20, net=.1, bap=1.0, cang=.95, dui=1.2, dau=1.0, khan=0, longh=.4, khoa=False, nanh=False, son='tron'),
    'cheo_to': dict(to=1.10, chan=.9, tay=1.12, vai=1.28, nguc=1.24, eo=1.0, hong=1.0, day=1.2, net=1.3, bap=1.35, cang=1.3, dui=1.2, dau=.80, khan=.9, longh=.5, khoa=False, nanh=False, son='cheo'),
    'cheo_nu': dict(to=.88, chan=1.2, lung=1.0, tay=1.08, vai=.70, nguc=.72, eo=.58, hong=.92, day=.76, net=.3, bap=.54, cang=.58, dui=.8, dau=1.02, co=.04, nu=True, khan=0, longh=0, ung=False, vat='vay', khoa=False, nanh=False, son=''),
}
def day_du(ten): return {**MAC, **(VOC.get(ten, {}) if isinstance(ten, str) else ten or {})}
def dai_chan(q): return (.53 * q['chan'] + .09) / .62
def bop_than(q, P):
    """Bóp các điểm trên thân (P: n×3, toạ độ khớp 'than' của khuôn)."""
    P = np.array(P, float); x, y, z = P.T; h, e, n, v, d, L = q['hong'], q['eo'], q['nguc'], q['vai'], q['day'], q['lung']; g = q['gu']
    kx = 1.08 * np.interp(z, [-.1, .0, .12, .34, .47, .60], [h, h, e, n, v, .5 + .5 * v]); ky = 1.08 * np.interp(z, [-.1, .0, .12, .34, .47, .60], [h, h, .35 + .65 * e, d, d * .5 + .5, .5 + .5 * d])
    nho = q['bung'] * np.exp(-((z - .10) / np.where(z > .10, .17, .30)) ** 2) * np.clip(-y / .12, 0, 1); t = np.clip(z / .5, 0, 1.3)
    y1 = y * ky - nho - g * t * t + g * .55 * np.exp(-((z - .42) / .16) ** 2) * np.clip(y / .1, 0, 1); z1 = np.where(z > 0, z * L, z * (.45 + .55 * q['chan'])) - g * .22 * t * t + q['co'] * np.clip((z - .54) / .08, 0, 1)
    return np.c_[x * kx, y1, z1]
def bop_tay(q, P):
    P = np.array(P, float); z = P[:, 2]; a, b = q['bap'], q['cang']; k = 1.08 * np.interp(z, [-.235, -.15, 0, .1], [(a + b) / 2, a, a ** .9, a ** .85]); return P * np.c_[k, k, np.where(z < 0, q['tay'], a ** .8)]
def _ban(q): return .45 + .55 * q['cang']
def bop_cang(q, P):
    P = np.array(P, float); z = P[:, 2]; a, b, h = q['bap'], q['cang'], _ban(q); k = 1.08 * np.interp(z, [-.26, -.18, -.07, .02], [h, (b + h) / 2, b, (a + b) / 2]); P[:, :2] *= k[:, None]; P[:, 2] = np.where(z > -.18, z * q['tay'], -.18 * q['tay'] + (z + .18) * h); return P
def bop_dui(q, P): P = np.array(P, float); return P * [1.08 * q['dui'], 1.08 * q['dui'], q['chan']]
def bop_cang_chan(q, P):
    P = np.array(P, float); z = P[:, 2]; b = .5 + .5 * q['dui']; k = 1.08 * np.interp(z, [-.30, -.2, 0], [b, q['dui'] * .8 + .2, q['dui']]); P[:, :2] *= k[:, None]; P[:, 2] = np.where(z > -.25, z * q['chan'], -.25 * q['chan'] + z + .25); return P
def _bop_vat(o, f):
    if o.get('da_bop'): return
    o['da_bop'] = 1; L = np.array(o.location)
    if o.type == 'MESH': n = len(o.data.vertices); c = np.empty(n * 3, 'f4'); o.data.vertices.foreach_get('co', c); o.data.vertices.foreach_set('co', (f(c.reshape(-1, 3) + L) - L).astype('f4').ravel()); o.data.update()
    elif o.type == 'CURVE':
        for s in o.data.splines: n = len(s.points); c = np.empty(n * 4, 'f4'); s.points.foreach_get('co', c); c = c.reshape(-1, 4); c[:, :3] = f(c[:, :3] + L) - L; s.points.foreach_set('co', c.ravel())
    elif o.type == 'EMPTY': o.location = f(L[None])[0]
def bop(J):
    """Bóp mọi vật vừa gắn thêm lên người. Gọi lại bao nhiêu lần cũng được, vật đã bóp thì bỏ qua."""
    q = J['voc']; nhom = [('than', bop_than)] + [(k + b, f) for k, f in (('vai_', bop_tay), ('khuyu_', bop_cang), ('dui_', bop_dui), ('goi_', bop_cang_chan)) for b in 'pt']
    khop_ = {J[k] for k in J if k != 'voc'}
    for k, f in nhom:
        for o in J[k].children:
            if o not in khop_: _bop_vat(o, lambda P, f=f: f(q, P))
def dat_khop(J, V):
    """Dời các khớp theo vóc, gọi một lần khi nặn xong người. V: Vector."""
    q = J['voc']; T = lambda *p: V(bop_than(q, [p])[0]); lc = dai_chan(q); J['be'].scale = [q['to'] * lc] * 3; J['hong'].scale = [1 / lc] * 3
    J['co'].location = T(0, -.105, .565); J['dau'].location.z = .10 + .075 * q['dau']; J['dau'].scale = [q['dau']] * 3
    if 'choang' in J: J['choang'].location = T(0, .17, .50); J['choang'].scale = (.35 + .65 * q['vai'], 1, .35 + .65 * (q['lung'] + q['chan']) / 2)
    for b, g in (('p', -1), ('t', 1)):
        J['vai_' + b].location = T(g * .40, .01, .465); J['khuyu_' + b].location.z = -.235 * q['tay']; J['ban_' + b].location = (0, -.014, -.18 * q['tay'] - .075 * _ban(q)); J['dui_' + b].location.x = g * .145 * 1.08 * (.4 + .6 * max(q['hong'], q['dui'])); J['goi_' + b].location.z = -.28 * q['chan']
    s = .65 * q['tay'] + .35 * q['vai']; c = V((0, .01, .465)); J['tay'].scale = [s] * 3; J['tay'].location = T(0, .01, .465) + V(q['voi']) - c * s
