"""Tướng cử động: đứng thở lặp liền (nghi) và ra oai một lượt (oai). Khung đầu của hai kiểu trùng nhau để game nối không giật.
Góc tính bằng độ. than x+: cúi tới, y+: nghiêng sang trái tướng. P y+: nâng tay vũ khí sang ngang, P x+: bổ tay đang giơ tới trước. ha: dời hông."""
import math
import numpy as np
import tuong_voc as tv
# ngh: biên độ lúc đứng (than, dau, P, CP, T), nhip: số nhịp thở mỗi vòng. oai: các mốc (thời điểm, dáng); hai đầu luôn là dáng đứng.
VAI = {
    'kieu_thanh_moc': dict(nhip=1, lac=(1.0, 1.6, 2.5), gio=1.2, oai=[(.24, dict(than=(-4, 13, 0), dau=(0, 6, 0), ha=(.05, .02, -.03))), (.40, dict(than=(-5, 16, 3), dau=(-4, 5, 4), ha=(.06, .03, -.04))), (.58, dict(than=(-5, 16, 3), dau=(-4, 5, 4), ha=(.06, .03, -.04))), (.70, dict(than=(6, -7, -5), dau=(4, -4, -6), ha=(-.07, -.03, -.02)))]),
    'do_thach_kien': dict(nhip=1, lac=(.5, 1.2, .5), gio=.6, oai=[(.22, dict(than=(7, 0, 0), dau=(6, 0, 0), P=(2, 0, 0), ha=(0, 0, -.06))), (.38, dict(than=(-6, 0, 0), dau=(-10, 0, 0), P=(-6, 6, 0), ha=(0, .02, .05), vach=(0, 0, .16))), (.48, dict(than=(9, 0, 0), dau=(-6, 0, 0), P=(4, -2, 0), ha=(0, -.02, -.08))), (.70, dict(than=(6, 0, 0), dau=(-12, 0, 0), P=(3, 0, 0), ha=(0, -.02, -.06)))]),
    'le_hai_trieu': dict(nhip=1, lac=(1.2, 1.5, 2.0), gio=.9, oai=[(.22, dict(than=(-6, 4, 0), dau=(-6, 0, 0), P=(0, 6, 0), T=(-10, 0, 14), ha=(.02, .02, .01))), (.36, dict(than=(-9, 5, 0), dau=(-14, 0, 0), P=(0, 7, 0), T=(-4, 0, -22), ha=(.02, .03, .01))), (.46, dict(than=(-9, 5, 0), dau=(-16, 0, 0), P=(0, 7, 0), T=(-10, 0, 10), ha=(.02, .03, .01))), (.56, dict(than=(-9, 5, 0), dau=(-14, 0, 0), P=(0, 7, 0), T=(-4, 0, -22), ha=(.02, .03, .01))), (.70, dict(than=(-6, 3, 0), dau=(-10, 0, 0), P=(0, 6, 0), T=(-10, 0, 8), ha=(.01, .02, 0)))]),
    'ma_phi_van': dict(nhip=1, lac=(2.2, 3.0, 2.0), gio=2.6, bay=.0, nhun=.035, oai=[(.24, dict(than=(4, 10, -12), dau=(0, 0, 8), P=(0, 0, -10), T=(0, 10, 0), ca=(.10, .02, -.05))), (.42, dict(than=(4, -14, 14), dau=(-4, 0, -8), P=(-14, 14, 12), T=(10, -18, 0), ca=(-.10, -.06, .16))), (.62, dict(than=(3, -12, 12), dau=(-8, 0, -8), P=(-12, 12, 10), T=(8, -16, 0), ca=(-.09, -.05, .13)))]),
    'sa_nhuoc_lan': dict(nhip=1, lac=(1.8, 2.0, 3.0), gio=1.1, xoay=2, oai=[(.20, dict(than=(-3, 5, 0), dau=(-3, -4, 0), P=(0, 8, 0), ha=(.05, 0, 0))), (.40, dict(than=(-3, -5, 0), dau=(-3, 4, 0), P=(0, 8, 0), ha=(-.05, 0, 0))), (.60, dict(than=(-4, 6, 0), dau=(-4, -4, 0), P=(0, 8, 0), ha=(.05, 0, 0))), (.74, dict(than=(6, -6, 12), dau=(-6, 0, 0), P=(18, -4, 0), T=(0, -6, 0), ha=(-.04, -.03, -.02)))]),
    'lam_truc_vi': dict(nhip=1, lac=(.8, 1.4, 1.0), gio=1., oai=[(.22, dict(than=(-6, 5, 0), dau=(-4, 0, 0), P=(-6, 4, 0), T=(0, -22, 0), ha=(.03, .02, 0))), (.34, dict(than=(-7, 6, 0), dau=(-5, 0, 0), P=(-6, 5, 0), T=(0, -26, 0), ha=(.03, .02, 0))), (.46, dict(than=(5, -3, 0), dau=(-10, 0, 0), P=(4, -4, 0), T=(0, 4, 0), ha=(-.01, -.03, -.05))), (.68, dict(than=(4, -2, 0), dau=(-14, 0, 0), P=(3, -4, 0), T=(0, 3, 0), ha=(-.01, -.02, -.04)))]),
    'ho_ne_sinh': dict(nhip=2, lac=(2.2, 4.0, 3.0), gio=1.2, oai=[(.18, dict(than=(10, 0, 0), dau=(8, 0, 0), T=(14, 0, 0), ha=(0, 0, -.10))), (.36, dict(than=(-12, 6, 0), dau=(-16, 10, 0), P=(-10, 12, 0), T=(-50, -30, 0), ha=(.02, 0, .14))), (.52, dict(than=(-10, -6, 0), dau=(-16, -10, 0), P=(-10, 10, 0), T=(-60, -40, 0), ha=(-.02, 0, .12))), (.68, dict(than=(-10, 6, 0), dau=(-14, 10, 0), P=(-8, 10, 0), T=(-46, -30, 0), ha=(.02, 0, .10)))]),
    'trinh_bach_lang': dict(nhip=1, lac=(1.2, 1.4, 1.6), gio=1., oai=[(.24, dict(than=(-6, 10, -12), dau=(0, -4, 8), P=(0, 6, -8), ha=(.09, .04, -.03))), (.36, dict(than=(-7, 11, -14), dau=(0, -4, 10), P=(0, 7, -9), ha=(.10, .05, -.03))), (.48, dict(than=(8, -10, 14), dau=(-6, 0, -6), P=(8, -10, 8), T=(10, 8, 0), ha=(-.10, -.06, -.05))), (.66, dict(than=(7, -9, 12), dau=(-14, 0, -6), P=(7, -9, 7), T=(10, 8, 0), ha=(-.09, -.05, -.05)))]),
    'quach_mai': dict(nhip=1, lac=(1.4, 1.6, 2.4), gio=.9, oai=[(.20, dict(than=(6, 0, 0), dau=(6, 0, 0), P=(0, -8, 0), T=(0, 8, 0), ha=(0, 0, -.07))), (.36, dict(than=(-8, 0, 0), dau=(-14, 0, 0), P=(0, 10, 0), T=(0, -10, 0), ha=(0, .02, .03))), (.50, dict(than=(6, 0, 0), dau=(-10, 0, 0), P=(10, -4, 14), T=(10, 4, -14), ha=(0, -.03, -.08))), (.70, dict(than=(4, 0, 0), dau=(-16, 0, 0), P=(4, 6, 0), T=(4, -6, 0), ha=(0, -.02, -.06)))]),
    'cat_tham': dict(nhip=1, lac=(1.0, 1.8, 1.6), gio=1., oai=[(.24, dict(than=(-6, -6, 0), dau=(0, 4, 0), P=(-14, 0, 0), ha=(-.02, .03, .03))), (.44, dict(than=(14, 4, -6), dau=(-10, 0, 0), P=(34, 0, 6), T=(-6, 0, 0), ha=(.02, -.04, -.05))), (.60, dict(than=(12, 4, -6), dau=(-14, 0, 0), P=(30, 0, 6), T=(-6, 0, 0), ha=(.02, -.04, -.05))), (.76, dict(than=(-4, -3, 0), dau=(-6, 0, 0), P=(-8, 0, 0), ha=(-.01, .02, .02)))]),
    'vong_trieu': dict(nhip=1, lac=(1.8, 2.0, 3.0), gio=1.7, bay=.035, oai=[(.26, dict(than=(4, 0, 0), dau=(8, 0, 0), P=(0, -10, 0), T=(0, 16, 0), ha=(0, 0, -.05))), (.48, dict(than=(-8, 0, 0), dau=(-14, 0, 0), P=(0, 8, 0), T=(0, -16, 0), ha=(0, .02, .07))), (.68, dict(than=(-7, 0, 0), dau=(-16, 0, 0), P=(0, 7, 0), T=(0, -14, 0), ha=(0, .02, .06)))]),
}
KHOP = ('than', 'dau', 'P', 'CP', 'T', 'CT', 'ha', 'ca', 'vach')
def _noi(moc, t):
    """Nối mượt qua các mốc, dừng êm ở từng mốc."""
    for (a, x), (b, y) in zip(moc, moc[1:]):
        if a <= t <= b: u = (t - a) / (b - a); u = u * u * (3 - 2 * u); return {k: tuple(np.array(x.get(k, (0, 0, 0))) * (1 - u) + np.array(y.get(k, (0, 0, 0))) * u) for k in KHOP if k in x or k in y}
    return {}
def nghi(ma, t):
    """Đứng thở ở thời điểm t trong [0, 1)."""
    v = VAI[ma]; a = 2 * math.pi * t; S = math.sin; l0, l1, l2 = v['lac']; tho = .5 - .5 * math.cos(a * v['nhip']); g = dict(than=(-1.1 * tho, l0 * S(a), .6 * l0 * S(a)), dau=(1.4 * tho, -.7 * l1 * S(a), l1 * (S(a - .6) + S(.6))), P=(0, l2 * .6 * tho, 0), T=(0, -l2 * .6 * tho, 0), ha=(.006 * l0 * S(a), 0, -.006 * tho + v.get('bay', 0) * (1 - math.cos(a)) / 2))
    if v.get('nhun'): g['ca'] = (.4 * v['nhun'] * S(a), 0, v['nhun'] * (1 - math.cos(a)))
    g['CP'] = (l2 * .5 * S(a), 0, 0); return tv.dat_dang(g, tho * 1.2, v['gio'], a, (-.012 * S(a), 0, 0))
def oai(ma, t):
    """Ra oai, t từ 0 tới 1; hai đầu là dáng đứng."""
    v = VAI[ma]; moc = [(0, {}), *v['oai'], (1, {})]; g = _noi(moc, t); h = .03; tr = _noi(moc, max(0, t - h)); s = _noi(moc, min(1, t + h)); d = np.array(s.get('than', (0, 0, 0))) - np.array(tr.get('than', (0, 0, 0))); e = np.array(s.get('ha', (0, 0, 0))) - np.array(tr.get('ha', (0, 0, 0))); hut = math.sin(math.pi * t)
    if v.get('xoay'): a = 2 * math.pi * v['xoay'] * t / .8; m = math.sin(math.pi * min(1, t / .8)) if t < .8 else 0; x, y, z = g.get('P', (0, 0, 0)); g['P'] = (x + 17 * m * math.sin(a), y + 17 * m * math.cos(a), z)
    rung = math.sin(t * 90) * .5 * max(0, 1 - abs(t - .52) / .16); x, y, z = g.get('dau', (0, 0, 0)); g['dau'] = (x + rung * 2, y, z + rung * 2)
    return tv.dat_dang(g, 1.6 * hut, v['gio'] * (1 + 1.2 * hut), 4 * math.pi * t, tuple(np.clip([-.012 * d[1] - 1.1 * e[0], .010 * d[0] - 1.1 * e[1], .004 * abs(d[1])], -.16, .16)))
