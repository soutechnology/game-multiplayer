"""Các binh chủng dựng khối và động tác của chúng.

Mỗi binh chủng là một lớp có: o (cỡ ô @2x), khung (bề rộng ô theo đơn vị cảnh), chan (điểm chân, 0 là mép trên ô)
và hàm dat(dong_tac, t) đặt tư thế ở thời điểm t trong [0, 1)."""
import math, os
from canh import khop
from nhan_vat import nguoi, vach_da, chuy_xuong, cua_dat, bua_da
THU_MUC = os.path.dirname(os.path.abspath(__file__))
S = lambda t: math.sin(2 * math.pi * t)
def xoay(o, x=0, y=0, z=0): o.rotation_euler = (math.radians(x), math.radians(y), math.radians(z))
def noi(moc, t):
    """Nội suy êm giữa các mốc [(thời điểm, (số, …))]; mốc cuối nối về mốc đầu."""
    m = list(moc) + [(1., moc[0][1])]
    for (a, p), (b, q) in zip(m, m[1:]):
        if a <= t <= b: k = (t - a) / (b - a); k = k * k * (3 - 2 * k); return [u + (v - u) * k for u, v in zip(p, q)]

class VachDa:
    """Lính khiên da: chậm, chắc, giơ vách đỡ đòn rồi bổ chùy xương."""
    ma, o, khung, tam = 'vach_da', 128, 2.12, .70
    def __init__(s, phe='lam_uoc'):
        s.goc = khop('goc'); s.J = J = nguoi(s.goc, 'phe'); s.chuy = khop('chuy', J['ban_p']); chuy_xuong(s.chuy)
        s.khien = khop('khien', J['ban_t'], (.02, -.07, .02)); s.khien.scale = [.84] * 3
        vach_da(s.khien, (f'{THU_MUC}/dau_{phe}.png', .42, 0, .03), 'phe')
    def tay(s, vp, kp, chuy, vt=(-22, -26, 0), kt=-52, khien=(74, 0, 10)):
        J = s.J; xoay(J['vai_p'], *vp); xoay(J['khuyu_p'], kp); xoay(s.chuy, chuy); xoay(J['vai_t'], *vt); xoay(J['khuyu_t'], kt); xoay(s.khien, *khien)
    def chan(s, p, gp, t, gt): J = s.J; xoay(J['dui_p'], p, 5); xoay(J['goi_p'], gp); xoay(J['dui_t'], t, -5); xoay(J['goi_t'], gt)
    def dat(s, dt, t):
        J = s.J; J['hong'].location = (0, 0, .62); xoay(J['hong']); xoay(J['than']); xoay(J['dau'])
        if dt == 'dung':
            b = S(t); J['hong'].location.z = .612 + .008 * b; s.chan(-3, 6, 4, 4); xoay(J['than'], 2 - 1.5 * b); xoay(J['dau'], b * 1.5, 0, 0)
            s.tay((14 + 2 * b, 16, 0), -62 - 3 * b, 82, (-22 + 2 * b, -26, 0))
        elif dt == 'di':
            b = S(t); c = math.cos(4 * math.pi * t); J['hong'].location.z = .60 + .022 * c; xoay(J['hong'], 0, 2.5 * b, 5 * b); xoay(J['than'], 7, 0, -8 * b); xoay(J['dau'], -5, 0, 4 * b)
            n = lambda f: 8 + 48 * max(0, math.sin(2 * math.pi * (t + f)))
            s.chan(-32 * b, n(.27), 32 * b, n(.77)); s.tay((10 + 26 * b, 14, 0), -58, 84, (-24 - 5 * b, -26, 0), -52 - 3 * b)
        else:
            th, ng, vp, vy, kp, ch, vt, kt, ha, dp, dtt = noi([(0, (2, 0, 14, 16, -62, 82, -22, -52, .612, -3, 4)), (.3, (-9, -24, -150, 26, -72, 40, -38, -48, .625, 12, -14)), (.42, (-11, -28, -165, 26, -78, 26, -42, -46, .63, 14, -16)),
                (.58, (24, 24, -72, 6, -14, 104, -4, -62, .565, 24, -40)), (.72, (22, 22, -52, 4, -14, 108, -4, -62, .565, 24, -40))], t)
            J['hong'].location = (0, -.05 * (dp > 0) * dp / 24, ha); xoay(J['than'], th, 0, ng); xoay(J['dau'], -th * .6, 0, -ng * .7); s.chan(dp, 12, dtt, max(4, -dtt * .9)); s.tay((vp, vy, 0), kp, ch, (vt, -26, 0), kt)

class CuoiMai:
    """Kỵ sĩ cưỡi cua đất, búa đá buộc dây. Cua bò ngang lắc lư, đánh bằng cả càng lẫn búa."""
    ma, o, khung, tam = 'cuoi_mai', 192, 3.18, .84
    def __init__(s, phe=None):
        s.goc = khop('goc'); s.g = khop('nho', s.goc); s.g.scale = [.92] * 3; s.C = cua_dat(s.g); g = khop('ng', s.C['ngoi'], (0, 0, -.53)); s.J = J = nguoi(g, 'phe')
        for q, k in (('p', -1), ('t', 1)): xoay(J['dui_' + q], -72, -k * 38); xoay(J['goi_' + q], 70)
        s.bua = khop('bua', J['ban_p']); bua_da(s.bua, 1.12)
        s.goc_chan = {k: s.C[k].rotation_euler.z for k in s.C if k.startswith('chan_')}
    def dat(s, dt, t):
        C, J = s.C, s.J; b = S(t); xoay(J['hong']); xoay(J['than']); xoay(J['dau'])
        def chan(bien, nhac):
            for i in range(3):
                for q, k in (('p', -1), ('t', 1)):
                    f = t + (.5 if (i + (k > 0)) % 2 else 0); C[f'chan_{q}{i}'].rotation_euler = (0, k * math.radians(-nhac * max(0, math.cos(2 * math.pi * f))), s.goc_chan[f'chan_{q}{i}'] + k * math.radians(bien * S(f)))
        def cang(p, tt, mo): xoay(C['cang_p'], *p); xoay(C['cang_t'], *tt); xoay(C['ngon_p'], 0, 0, -mo); xoay(C['ngon_t'], 0, 0, mo)
        xoay(J['vai_t'], -42, -12); xoay(J['khuyu_t'], -44)
        if dt == 'dung':
            C['than'].location = (0, 0, .59 + .012 * b); xoay(C['than']); chan(0, 0); cang((3 * b, 0, 2 * b), (-3 * b, 0, 2 * b), 6 + 6 * b)
            xoay(J['than'], 2 * b); xoay(J['vai_p'], -8, 40); xoay(J['khuyu_p'], -78 + 2 * b); xoay(s.bua, 70)
        elif dt == 'di':
            C['than'].location = (.03 * b, 0, .61 + .022 * math.cos(4 * math.pi * t)); xoay(C['than'], 1.5 * math.cos(4 * math.pi * t), 3 * b); chan(17, 17); cang((4 * b, 0, 6 * b), (-4 * b, 0, 6 * b), 8)
            xoay(J['hong'], 6, -4 * b); xoay(J['than'], 3, 0, 4 * b); xoay(J['vai_p'], -8 + 5 * b, 40); xoay(J['khuyu_p'], -78); xoay(s.bua, 72)
        else:
            cx, cz, y, th, ng, vp, vy, kp, bu, c1, mo = noi([(0, (0, .59, 0, 0, 0, -8, 40, -78, 70, 0, 6)), (.3, (-7, .64, .07, -12, -22, -150, 34, -66, 30, -26, 34)), (.42, (-8, .65, .08, -14, -26, -162, 34, -72, 18, -30, 38)),
                (.58, (8, .55, -.13, 24, 20, -72, 14, -10, 96, 22, -4)), (.72, (7, .56, -.11, 22, 18, -56, 14, -10, 100, 20, -4))], t)
            C['than'].location = (0, y, cz); xoay(C['than'], cx); chan(0, 0); cang((c1, 0, c1 * .5), (c1 * .8, 0, -c1 * .5), mo)
            xoay(J['than'], th, 0, ng); xoay(J['dau'], -th * .6, 0, -ng * .6); xoay(J['vai_p'], vp, vy); xoay(J['khuyu_p'], kp); xoay(s.bua, bu)
TAT_CA = {c.ma: c for c in (VachDa, CuoiMai)}
