"""Các binh chủng dựng khối và động tác của chúng.

Mỗi binh chủng là một lớp có: o (cỡ ô @2x), khung (bề rộng ô theo đơn vị cảnh), chan (điểm chân, 0 là mép trên ô)
và hàm dat(dong_tac, t) đặt tư thế ở thời điểm t trong [0, 1)."""
import math, os
import numpy as np
import bpy  # phải nạp trước mathutils
from mathutils import Vector, Matrix
from canh import khop, luoi, soi
from hinh_khoi import cau, ong, hop, vong, gop, khoet, gon, to, duc, quay, hx, nhieu
from nguoi_dam import nguoi, cong_ong
from nhan_vat import vach_da, chuy_xuong, cua_dat, bua_da, tua, mau_phe, GO, XUONG, DAY, LONG, DATHU, DATHU2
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
        s.goc = khop('goc'); s.J = J = nguoi(s.goc, 'phe', kieu='cuu'); s.chuy = khop('chuy', J['ban_p']); chuy_xuong(s.chuy); s.chuy.scale = VU_KHI['chuy']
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
        elif dt == 'guc': s.tay((14, 16 + 30 * t, 0), -62 + 40 * t, 82, (-22 + 30 * t, -26, 0), -52, (74, 0, 10)); nga(J, t)
        elif dt == 'di':
            b = S(t); c = math.cos(4 * math.pi * t); J['hong'].location.z = .60 + .022 * c; xoay(J['hong'], 0, 2.5 * b, 5 * b); xoay(J['than'], 7, 0, -8 * b); xoay(J['dau'], -5, 0, 4 * b)
            n = lambda f: 8 + 48 * max(0, math.sin(2 * math.pi * (t + f)))
            s.chan(-32 * b, n(.27), 32 * b, n(.77)); s.tay((10 + 26 * b, 14, 0), -58, 84, (-24 - 5 * b, -26, 0), -52 - 3 * b)
        else:
            th, ng, vp, vy, kp, ch, vt, kt, ha, dp, dtt = noi([(0, (2, 0, 14, 16, -62, 82, -22, -52, .612, -3, 4)), (.3, (-9, -24, -150, 26, -72, 40, -38, -48, .625, 12, -14)), (.42, (-11, -28, -165, 26, -78, 26, -42, -46, .63, 14, -16)),
                (.58, (24, 24, -72, 6, -14, 104, -4, -62, .565, 24, -40)), (.72, (22, 22, -52, 4, -14, 108, -4, -62, .565, 24, -40))], t)
            J['hong'].location = (0, -.05 * (dp > 0) * dp / 24, ha); xoay(J['than'], th, 0, ng); xoay(J['dau'], -th * .6, 0, -ng * .7); s.chan(dp, 12, dtt, max(4, -dtt * .9)); s.tay((vp, vy, 0), kp, ch, (vt, -26, 0), kt)

def cua_guc(C, goc_chan, t):
    k = t * t * (3 - 2 * t); C['than'].location = (0, 0, .59 - .30 * k); xoay(C['than'], 4 * k, 5 * k)
    for i in range(3):
        for q, g in (('p', -1), ('t', 1)): C[f'chan_{q}{i}'].rotation_euler = (0, -g * math.radians(27 * k), goc_chan[f'chan_{q}{i}'])
    xoay(C['cang_p'], 10 * k, 0, 18 * k); xoay(C['cang_t'], 10 * k, 0, -18 * k); xoay(C['ngon_p']); xoay(C['ngon_t'])
class CuoiMai:
    """Kỵ sĩ cưỡi cua đất, búa đá buộc dây. Cua bò ngang lắc lư, đánh bằng cả càng lẫn búa."""
    ma, o, khung, tam = 'cuoi_mai', 192, 3.18, .84
    def __init__(s, phe=None):
        s.goc = khop('goc'); s.g = khop('nho', s.goc); s.g.scale = [.92] * 3; s.C = cua_dat(s.g); g = khop('ng', s.C['ngoi'], (0, 0, -.53)); s.J = J = nguoi(g, 'phe', kieu='nga')
        for q, k in (('p', -1), ('t', 1)): xoay(J['dui_' + q], -72, -k * 38); xoay(J['goi_' + q], 70)
        s.bua = khop('bua', J['ban_p']); bua_da(s.bua, 1.12); s.bua.scale = VU_KHI['bua']
        s.goc_chan = {k: s.C[k].rotation_euler.z for k in s.C if k.startswith('chan_')}
    def dat(s, dt, t):
        C, J = s.C, s.J; b = S(t); xoay(J['hong']); xoay(J['than']); xoay(J['dau'])
        def chan(bien, nhac):
            for i in range(3):
                for q, k in (('p', -1), ('t', 1)):
                    f = t + (.5 if (i + (k > 0)) % 2 else 0); C[f'chan_{q}{i}'].rotation_euler = (0, k * math.radians(-nhac * max(0, math.cos(2 * math.pi * f))), s.goc_chan[f'chan_{q}{i}'] + k * math.radians(bien * S(f)))
        def cang(p, tt, mo): xoay(C['cang_p'], *p); xoay(C['cang_t'], *tt); xoay(C['ngon_p'], 0, 0, -mo); xoay(C['ngon_t'], 0, 0, mo)
        xoay(J['vai_t'], -42, -12); xoay(J['khuyu_t'], -44)
        if dt == 'guc':
            cua_guc(C, s.goc_chan, t); xoay(J['than'], 38 * t, 14 * t, 0); xoay(J['dau'], 24 * t); xoay(J['vai_p'], -8 - 20 * t, 40 + 20 * t); xoay(J['khuyu_p'], -78 + 50 * t); xoay(s.bua, 70 + 30 * t)
        elif dt == 'dung':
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

# ---- Quân cầm vũ khí dài: đặt tay bằng điểm nắm, khuỷu tự gập theo
HAI_TAY = (('p', -1), ('t', 1)); V = lambda *a: Vector(a)
def huong(o, d, lan=0):
    """Xoay vật để trục z của nó chỉ theo d."""
    o.rotation_euler = (Vector(d).to_track_quat('Z', 'Y').to_matrix() @ Matrix.Rotation(math.radians(lan), 3, 'Z')).to_euler()
def tay_nam(J, q, dich, khuyu=(.5, .35, -.8)):
    """Đưa bàn tay q tới điểm dich (toạ độ thân). khuyu là hướng khuỷu tay chĩa ra."""
    g = -1 if q == 'p' else 1; a, b = .21, .228; s = J['vai_' + q].location; r = Vector(dich) - s; d = min(max(r.length, .08), a + b - .004); u = r.normalized()
    h = V(g * khuyu[0], khuyu[1], khuyu[2]); h = (h - u * h.dot(u)).normalized(); c = (a * a + d * d - b * b) / (2 * a * d); e = u * (a * c) + h * (a * math.sqrt(max(0, 1 - c * c))); f = u * d - e
    def khung(w):
        z = -w.normalized(); y = V(0, 1, 0) if abs(z.y) < .9 else V(0, 0, 1); x = y.cross(z).normalized(); return Matrix((x, z.cross(x), z)).transposed()
    m = khung(e); J['vai_' + q].rotation_euler = m.to_euler(); J['khuyu_' + q].rotation_euler = (m.transposed() @ khung(f)).to_euler()
VU_KHI = {'sao': (1.9, 1.9, 1.04), 'gay': (1.65, 1.65, 1.12), 'cung': (1.25, 1.25, 1.15), 'ten': (1.7, 1.7, 1), 'lao': (1.8, 1.8, 1.05), 'ong_': (1.4, 1.4, 1), 'chuy': (1.5, 1.5, 1.25), 'giao': (1.9, 1.9, 1.04), 'bua': (1.3, 1.3, 1.2)}  # vũ khí phóng to cho xứng với dáng người
class QuanBo:
    """Khung chung của lính đi bộ: đứng thở, bước chân. Lớp con đặt tay và vũ khí."""
    o, khung, tam, mu = 144, 2.385, .72, 'bo'
    def __init__(s, seed=0): s.goc = khop('goc'); s.J = nguoi(s.goc, 'phe', kieu=s.mu, seed=seed); s.than = s.J['than']; s.do(s.than); s.phong()
    def phong(s):
        for k, ti in VU_KHI.items():
            if hasattr(s, k): o = getattr(s, k); o.scale = [a * b for a, b in zip(o.scale, ti)]
    def chan(s, p, gp, t, gt): J = s.J; xoay(J['dui_p'], p, 5); xoay(J['goi_p'], gp); xoay(J['dui_t'], t, -5); xoay(J['goi_t'], gt)
    def dat(s, dt, t):
        J = s.J; b = S(t); c = math.cos(4 * math.pi * t); J['hong'].location = (0, 0, .62); xoay(J['hong']); xoay(J['than']); xoay(J['dau'])
        if dt == 'dung': J['hong'].location.z = .612 + .008 * b; s.chan(-4, 6, 5, 4); xoay(J['than'], 2 - 1.5 * b); xoay(J['dau'], b * 1.5); s.dung(b)
        elif dt == 'di':
            n = lambda f: 8 + 48 * max(0, math.sin(2 * math.pi * (t + f)))
            J['hong'].location.z = .60 + .022 * c; xoay(J['hong'], 0, 2.5 * b, 5 * b); xoay(J['than'], 7, 0, -7 * b); xoay(J['dau'], -5, 0, 3 * b); s.chan(-32 * b, n(.27), 32 * b, n(.77)); s.di(b)
        elif dt == 'guc': s.dung(0); nga(J, t); s.tha(t)
        else: s.danh(t)
    def tha(s, t):
        tay_nam(s.J, 't', (.33 + .08 * t, -.12 * (1 - t), .10 + .22 * t))
    def di(s, b): s.dung(b)
    def nguoi_nghieng(s, th, ng, ha, dp, dtt, toi=0):
        """Nghiêng và vặn thân, chùng gối khi ra đòn."""
        J = s.J; J['hong'].location = (0, -toi, ha); xoay(J['than'], th, 0, ng); xoay(J['dau'], -th * .7, 0, -ng * .8); s.chan(dp, 12, dtt, max(4, -dtt * .9))
def nga(J, t, truoc=0):
    """Gục: khuỵu gối rồi ngã ngửa, nằm yên. t từ 0 tới 1."""
    k = t * t * (3 - 2 * t); q = min(1, t / .45); J['hong'].location = (0, truoc + .10 * k, .62 - .22 * q * (1 - k) - .43 * k); xoay(J['hong'], -84 * k, 0, 10 * k); xoay(J['than'], 10 * q * (1 - k)); xoay(J['dau'], 14 * q * (1 - k) + 8 * k, 0, 18 * k)
    for g, d in HAI_TAY: xoay(J['dui_' + g], -50 * q * (1 - k) - (14 if d > 0 else 0) * k, d * 8 * k); xoay(J['goi_' + g], 75 * q * (1 - k) + (26 if d > 0 else 6) * k)
def la(cha, p, d, dai=.2, mau='#5b9a58', rong=.42, step=.012):
    o = khop('la', cha, p); huong(o, d)
    def f(P):
        z = np.clip(P[:, 2] / dai, 0, 1); w = dai * rong * np.sin(np.pi * z ** .75) * .5 + .004; y = P[:, 1] - .25 * dai * z * z + .05 * dai * np.abs(P[:, 0]) / (dai * rong)
        k = np.maximum(np.hypot(P[:, 0] / w, y / .014) - 1, 0) * .010 - (np.hypot(P[:, 0] / w, y / .014) < 1) * .004; d_ = np.maximum(k, np.maximum(-P[:, 2], P[:, 2] - dai)); g = np.clip(1 - np.abs(P[:, 0]) / .008, 0, 1)[:, None]
        return d_, hx(mau) * (1 - .35 * g)
    luoi(*duc(f, [-dai * .3, -.04, -.02], [dai * .3, dai * .36, dai + .02], step * .7), 'vai', o); return o
def coc_nhon(cha, a, b, r, mau=GO, mui=XUONG, dm=.2, loai='go'):
    """Cây gậy từ a tới b (dọc trục z), đầu gắn mũi nhọn dài dm."""
    luoi(*duc(gon(ong([0, 0, a], [0, 0, b], r, r * .85, mau), .003, 22, 3, .16), [-r * 2, -r * 2, a - .05], [r * 2, r * 2, b + .05], .0095), loai, cha)
    if dm: luoi(*duc(ong([0, 0, b - .03], [0, 0, b + dm], r * 1.5, .003, mui), [-.07, -.07, b - .09], [.07, .07, b + dm + .02], .008), 'xuong', cha); soi([(np.array([[math.cos(t) * r * 1.35, math.sin(t) * r * 1.35, b - .09 + t * .005] for t in np.linspace(0, 19, 60)]), [.008] * 60)], DAY, 'long', cha)
def moc_xuong(cha, z, k=1.):
    """Móc xương cong ở đầu gậy, chĩa về -y."""
    t = np.linspace(0, 1, 9); p = np.c_[0 * t, -.02 - .21 * k * np.sin(t * 2.7), z + .16 * k * (1 - np.cos(t * 2.7)) * .8]
    luoi(*duc(gop([.03] * 7, *[ong(p[i], p[i + 1], (.042 - .035 * t[i]) * k, (.042 - .035 * t[i + 1]) * k, XUONG) for i in range(8)]), [-.07, -.32 * k, z - .07], [.07, .09, z + .36 * k], .009), 'xuong', cha)
    soi([(np.array([[math.cos(a) * .045, math.sin(a) * .045, z - .1 + a * .0055] for a in np.linspace(0, 19, 60)]), [.009] * 60)], DAY, 'long', cha)
def gio(cha, p, k=1., mau='#c9975c'):
    o = khop('gio', cha, p)
    def f(P):
        r = np.hypot(P[:, 0], P[:, 1]); R0 = (.115 + .16 * (P[:, 2] + .13)) * k; d = np.maximum(np.abs(r - R0) - .014 * k, np.abs(P[:, 2]) - .13 * k); d = np.minimum(d, np.maximum(r - R0, np.abs(P[:, 2] + .12 * k) - .012 * k)); a = np.arctan2(P[:, 1], P[:, 0]); v = np.sin(a * 14) * np.sin(P[:, 2] / k * 95); return d - .006 * v, hx(mau) * (1 + .28 * v[:, None]).clip(0, 1.15).clip(0, 1.2) * .95
    luoi(*duc(f, [-.21 * k] * 2 + [-.16 * k], [.21 * k] * 2 + [.16 * k], .009), 'dathu', o); return o

class SaoVot(QuanBo):
    ma, o, khung, tam = 'sao_vot', 176, 2.915, .86
    mu = 'bo'
    def do(s, th): s.sao = khop('sao', th); coc_nhon(s.sao, -.72, 1.12, .024, GO, XUONG, .24); soi(tua(np.array([0, 0, 1.0]), .03, .03, 60, .15, .009, 3, .35), 'phe', 'vai', s.sao)
    def cam(s, A, d, kc): A, d = Vector(A), Vector(d).normalized(); s.sao.location = A; huong(s.sao, d); tay_nam(s.J, 'p', A); tay_nam(s.J, 't', A + d * kc)
    def dung(s, b): A = (-.30, -.24, .20 + .008 * b); s.sao.location = A; huong(s.sao, (-.05, -.06, 1)); tay_nam(s.J, 'p', A); tay_nam(s.J, 't', (.33, -.10, .06))
    def di(s, b): s.cam((-.24, -.08 - .03 * b, .14), (.42, -.75, .62), .36)
    def danh(s, t):
        y, z, th, ng, ha, dp, dtt, toi = noi([(0, (-.04, .2, 4, -14, .6, 4, -10, 0)), (.32, (.13, .22, -4, -30, .6, 14, -14, -.05)), (.5, (-.24, .24, 17, 16, .56, 26, -42, .13)), (.7, (-.2, .24, 15, 12, .565, 26, -40, .12))], t); s.nguoi_nghieng(th, ng, ha, dp, dtt, toi)
        s.cam((-.17, y, z), (.22 - ng * .006, -1, .02 + th * .012), .33)
class LoiBun(QuanBo):
    ma = 'loi_bun'
    mu = 'nga'
    def do(s, th):
        s.gay = khop('gay', th); coc_nhon(s.gay, -.55, .72, .026, GO, dm=0); moc_xuong(s.gay, .72, 1.05)
        for q, g in HAI_TAY:  # guốc lội bùn bằng ván và ống chân lấm bùn
            c = s.J['goi_' + q]; luoi(*duc(gon(hop([0, -.05, -.335], [.12, .2, .014], .012, '#c98f5f'), .005, 18, 2, .2), [-.17, -.3, -.38], [.17, .2, -.29], .011), 'go', c)
            luoi(*duc(gon(ong([0, .01, -.16], [0, -.0, -.285], .078, .088, '#6b584c'), .014, 16, 5, .25), [-.14] * 2 + [-.37], [.14] * 2 + [-.05], .012), 'mat', c); soi([(np.array([[-.115, -.06, -.33], [-.05, -.085, -.235], [.05, -.085, -.235], [.115, -.06, -.33]]), [.013] * 4)], DAY, 'long', c)
        gio(th, (.17, .17, .12), .8)
    def cam(s, A, d, kc=.28): A, d = Vector(A), Vector(d).normalized(); s.gay.location = A; huong(s.gay, d); tay_nam(s.J, 'p', A); tay_nam(s.J, 't', A + d * kc)
    def dung(s, b): A = (-.31, -.24, .18 + .008 * b); s.gay.location = A; huong(s.gay, (-.08, -.05, 1)); tay_nam(s.J, 'p', A); tay_nam(s.J, 't', (.33, -.1, .05))
    def di(s, b): s.cam((-.24, -.2, .10), (.32, -.2, 1), .3)
    def danh(s, t):
        a, ng, th, ha, dp, dtt = noi([(0, (75, -10, 4, .6, 2, -6)), (.32, (128, -34, -10, .61, 12, -14)), (.55, (-2, 26, 22, .55, 24, -40)), (.72, (6, 20, 20, .555, 24, -40))], t); s.nguoi_nghieng(th, ng, ha, dp, dtt, .05 if dtt < -20 else 0)
        r = math.radians(a); s.cam((-.15, -.2, .2 + .1 * math.sin(r)), (.1, -math.cos(r), math.sin(r)), .26)
class BayHo(QuanBo):
    ma = 'bay_ho'
    mu = 'cuu'
    def do(s, th):
        s.gay = khop('gay', th); coc_nhon(s.gay, -.5, .62, .028, GO, dm=0)
        luoi(*duc(gon(gop(.03, ong([0, .06, .64], [0, -.16, .62], .05, .06, '#8a829c'), ong([0, -.16, .62], [0, -.31, .52], .075, .012, '#8a829c')), .010, 12, 3, .2), [-.12, -.36, .44], [.12, .14, .74], .011), 'da_tang', s.gay); soi([(np.array([[-.04, -.04, .55], [0, -.055, .62], [.04, -.04, .69], [.04, .05, .69], [0, .06, .62], [-.04, .05, .55], [-.04, -.04, .55]]) * [g, 1, 1], [.012] * 7) for g in (1, -1)], DAY, 'long', s.gay)
        g = gio(th, (0, .25, .27), 1.15, '#a8743f'); xoay(g, -12)
        for i, (x, y) in enumerate(((-.07, .02), (.0, -.04), (.075, .02), (.02, .07), (-.04, .08))): c = khop('coc', g, (x, y, -.08)); huong(c, (x * 1.6, y * 1.6, 1)); coc_nhon(c, 0, .36 + .03 * (i % 3), .022, GO, XUONG, .13)
        soi([(np.array([[g_ * .1, .2, .42], [g_ * .17, .0, .52], [g_ * .15, -.17, .36], [g_ * .16, .0, .14], [g_ * .1, .17, .14]]), [.017] * 5) for g_ in (-1, 1)], DATHU2, 'long', th)
    cam, dung, di = LoiBun.cam, LoiBun.dung, LoiBun.di
    def danh(s, t):
        a, ng, th, ha, dp, dtt = noi([(0, (80, -6, 4, .6, 2, -6)), (.34, (142, -12, -13, .62, 10, -10)), (.54, (-18, 8, 34, .53, 20, -44)), (.74, (-12, 6, 32, .535, 20, -44))], t); s.nguoi_nghieng(th, ng, ha, dp, dtt, .04 if dtt < -20 else 0)
        r = math.radians(a); s.cam((-.11, -.22, .18 + .16 * math.sin(r)), (.12, -math.cos(r), math.sin(r)), .26)
class CungBup(QuanBo):
    ma = 'cung_bup'
    mu = 'trum'
    def do(s, th):
        s.cung = khop('cung', th); t = np.linspace(-1, 1, 15); p = np.c_[0 * t, .02 + .19 * t * t - .05 * np.exp(-(t * 5) ** 2) + .05 * (np.abs(t) > .97), .52 * t]
        luoi(*duc(gop([.02] * 13, *[ong(p[i], p[i + 1], .030 - .016 * abs(t[i]), .030 - .016 * abs(t[i + 1]), '#8d5a3c') for i in range(14)]), [-.06, -.1, -.6], [.06, .31, .6], .009), 'go', s.cung); soi([(np.array([[math.cos(a) * .035, -.03 + math.sin(a) * .035, -.07 + a * .0045] for a in np.linspace(0, 31, 80)]), [.009] * 80)], 'phe', 'vai', s.cung)
        s.dau_cung = [Vector(p[0]), Vector(p[-1])]; s.day = soi([(np.array([q, [0, .2, 0]]), [.0065, .0065]) for q in (p[0], p[-1])], '#fff0d0', 'long', s.cung)
        s.ten = khop('ten', th); coc_nhon(s.ten, 0, .5, .011, '#d9b27c', '#4d4560', .1); [la(s.ten, (0, 0, .02), (x, y, -.9), .11, '#e0486a', .5) for x, y in ((.5, 0), (-.25, .43), (-.25, -.43))]
        o = khop('ong_ten', th, (-.13, .21, .27)); huong(o, (-.38, .1, 1)); luoi(*duc(gon(khoet(.01, ong([0, 0, -.2], [0, 0, .17], .07, .085, DATHU), ong([0, 0, .0], [0, 0, .4], .06, .07, DATHU), '#4a2c26'), .004, 18, 4, .15), [-.12, -.12, -.3], [.12, .12, .28], .011), 'dathu', o)
        for i in range(5): c = khop('t', o, (.03 * math.cos(i * 2.4), .03 * math.sin(i * 2.4), .1)); huong(c, (.12 * math.cos(i * 2.4), .12 * math.sin(i * 2.4), 1)); coc_nhon(c, 0, .2, .010, '#d9b27c', dm=0); [la(c, (0, 0, .12), (x, y, .9), .11, ('#e0486a', '#587f3d')[i % 2], .5) for x, y in ((.4, 0), (-.4, 0))]
        dau = s.J['dau']  # mào lá búp trên mũ
        for x, y, d, k, m in ((-.13, .02, (-.9, .1, .75), .27, '#2f5a44'), (.13, .02, (.9, .1, .75), .27, '#2f5a44'), (-.07, -.05, (-.45, -.1, 1), .31, '#587f3d'), (.07, -.05, (.45, -.1, 1), .31, '#587f3d'), (0, -.02, (0, .1, 1), .34, '#2f5a44')): la(dau, (x, y, .235), d, k, m, .5)
        for i, x in enumerate((-.22, -.1, .02, .14, .24)): la(th, (x, -.13 + abs(x) * .45, .43), (x * .8, -.55, -.8), .19, ('#2f5a44', '#587f3d')[i % 2], .55)
    def ban(s, B, d, keo, ten):
        """B: chỗ nắm cung, d: hướng bắn, keo: độ kéo dây 0..1"""
        B, d = Vector(B), Vector(d).normalized(); q = (-d).to_track_quat('Y', 'Z').to_matrix(); s.cung.location = B; s.cung.rotation_euler = q.to_euler(); m = Vector((0, .21 + .29 * keo, 0)); R_ = B + q @ m; tay_nam(s.J, 't', B, (.6, .1, -.7)); tay_nam(s.J, 'p', R_, (.8, .5, .1))
        for sp in s.day.data.splines: sp.points[1].co = (*m, 1)
        s.ten.location = R_; huong(s.ten, d); s.ten.scale = [1 if ten else .001] * 3
    def dung(s, b):
        d = Vector((.55, -.6, -.5)).normalized(); s.ban((.27, -.22, .10 + .01 * b), d, 0, False); tay_nam(s.J, 'p', (-.33, -.09, .06))
    def danh(s, t):
        keo, bz, ng, th, ten = noi([(0, (0, .30, -40, 0, 1)), (.2, (.15, .42, -66, -2, 1)), (.5, (1, .45, -74, -4, 1)), (.56, (1, .45, -74, -4, 1)), (.6, (0, .45, -72, -2, 0)), (.82, (0, .38, -60, 0, 0))], t); s.nguoi_nghieng(th, ng, .6, 16, -18); s.J['dau'].rotation_euler.z = math.radians(-ng * .85)
        r = math.radians(-ng); d = Vector((math.sin(r), -math.cos(r), .03)); s.ban(V(.235, 0, bz) + d * .40, d, keo, ten > .5)
class LaoDay(QuanBo):
    ma, o, khung, tam = 'lao_day', 160, 2.65, .8
    mu = 'mao'
    def do(s, th):
        s.lao = khop('lao', th); coc_nhon(s.lao, -.5, .55, .022, GO, XUONG, .22); luoi(*duc(gop(.01, *[ong([0, 0, .62], [x, 0, .5], .02, .003, XUONG) for x in (-.085, .085)]), [-.11, -.04, .46], [.11, .04, .66], .008), 'xuong', s.lao); soi(tua(np.array([0, 0, -.42]), .02, .02, 40, .13, .010, 3, .5), 'phe', 'vai', s.lao)
        s.cuon = khop('cuon', th, (.24, .06, -.02)); xoay(s.cuon, 8, 72); soi([(np.array([[math.cos(a) * (.135 + .008 * math.sin(a * 3.3)), math.sin(a) * .135, .045 * math.sin(a * 1.7)] for a in np.linspace(0, 44, 170)]), [.0125] * 170)], DAY, 'long', s.cuon)
        o = khop('giat', th, (-.1, .19, .28))  # hai cây lao dự trữ sau lưng
        for i in (0, 1): c = khop('l', o, (.09 * i, .03 * i, 0)); huong(c, (-.5 + .18 * i, .05, 1)); coc_nhon(c, -.45, .42, .019, GO, XUONG, .18)
    def nem(s, A, d, co): s.lao.location = A; huong(s.lao, d); s.lao.scale = [1 if co else .001] * 3; tay_nam(s.J, 'p', A, (.9, .4, -.3))
    def dung(s, b): s.nem((-.31, -.2, .22 + .008 * b), (-.12, -.35, 1), 1); tay_nam(s.J, 't', (.33, -.1, .05))
    def di(s, b): s.nem((-.3, -.1 - .05 * b, .22), (-.05, -1, .42), 1); tay_nam(s.J, 't', (.3, -.14 + .1 * b, .12))
    def danh(s, t):
        x, y, z, th, ng, dp, dtt, co, dz = noi([(0, (-.3, -.1, .35, 2, -10, 4, -6, 1, .3)), (.34, (-.34, .2, .56, -14, -42, 18, -22, 1, .32)), (.46, (-.33, .1, .62, -12, -34, 18, -26, 1, .2)), (.56, (-.2, -.36, .56, 20, 22, 28, -38, 0, 0)), (.74, (-.12, -.36, .28, 24, 28, 28, -38, 0, 0))], t); s.nguoi_nghieng(th, ng, .59, dp, dtt, .05 if co < .5 else 0)
        r = math.radians(-ng * .8); s.nem((x, y, z), (math.sin(r), -math.cos(r), dz), co > .5); tay_nam(s.J, 't', (.28, -.36, .5) if co > .5 else (.34, -.05, .12))
class QuangLua(QuanBo):
    ma, o, khung, tam = 'quang_lua', 160, 2.65, .84
    mu = 'gac'
    def hu(s, cha, p, k=1., lua=True):
        o = khop('hu', cha, p); o.scale = [k] * 3; luoi(*duc(gon(khoet(.02, gop(.03, cau([0, 0, 0], [.115, .115, .1], '#b0793f'), ong([0, 0, .07], [0, 0, .12], .065, .075, '#b0793f')), ong([0, 0, .06], [0, 0, .3], .05, .06, '#b0793f'), '#3a2420'), .005, 16, 3, .2), [-.15] * 3, [.15, .15, .2], .010), 'da_tang', o); soi([(np.array([[math.cos(a) * .118, math.sin(a) * .118, .0 + .012 * math.sin(a * 6)] for a in np.linspace(0, 6.3, 40)]), [.012] * 40)], '#e8cfa0', 'long', o)
        if lua:
            f = gop([.05, .04, .04], ong([0, 0, .1], [.02, 0, .25], .075, .05, '#ff7a24'), ong([.02, 0, .25], [-.02, .01, .42], .05, .004, '#ff5a1c'), ong([-.03, 0, .15], [-.09, -.01, .31], .04, .004, '#ff7a24'), ong([.04, .02, .14], [.095, .02, .28], .038, .004, '#ff7a24')); f = to(f, lambda P: (np.clip(1.25 - np.hypot(np.hypot(P[:, 0], P[:, 1] + .04) / .06, (P[:, 2] - .16) / .13), 0, 1), '#ffe27a')); luoi(*duc(f, [-.16, -.12, .02], [.16, .12, .46], .010), 'lua', o)
        return o
    def do(s, th):
        s.vien = s.hu(th, (0, 0, 0), .85); s.quai = soi([(np.array([[0, 0, 0.], [0, 0, 1.]]), [.009, .009]) for _ in (0, 1)], DAY, 'long', th)
        s.hu(th, (.27, .05, -.02), .8, False); s.hu(th, (.13, .22, .0), .75, False); s.hu(th, (-.12, .22, .0), .75, False)
    def quay_day(s, A, B, co=1):
        A, B = Vector(A), Vector(B); s.vien.location = B; s.vien.scale = [.85 if co else .001] * 3; tay_nam(s.J, 'p', A, (.8, .3, -.4)); d = B - A if co else V(.05, -.12, -.36)
        for i, sp in enumerate(s.quai.data.splines): e = A + d + V((-.07, .07)[i], 0, .06 if co else 0); sp.points[0].co = (*A, 1); sp.points[1].co = (*e, 1)
    def dung(s, b): A = V(-.35, -.18, .16); s.quay_day(A, A + V(-.03 + .03 * b, -.05, -.42)); tay_nam(s.J, 't', (.33, -.12, .1))
    def danh(s, t):
        g, z, th, ng, dtt, co = noi([(0, (200, .62, 0, -8, -6, 1)), (.25, (430, .68, -4, -18, -12, 1)), (.5, (690, .68, -6, -24, -20, 1)), (.6, (810, .66, 16, 14, -36, 1)), (.68, (840, .5, 22, 24, -38, 0)), (.86, (900, .4, 14, 14, -26, 0))], t) if t < .86 else (900, .4, 10, 8, -20, 0); s.nguoi_nghieng(th, ng, .6 - (dtt < -30) * .03, 18, dtt)
        r = math.radians(g); A = V(-.24 + .04 * math.cos(r), -.08 - (z < .66) * .2, z); s.quay_day(A, A + V(math.cos(r) * .4, -math.sin(r) * .4, .10), co > .5); tay_nam(s.J, 't', (.33, -.25, .3))

# ---- Thú gió
def thu_gio(cha, step=.018, yen_ngua=True):
    """Thú săn hai chân: đầu bọc sọ, hàm nanh, gai dọc sống lưng, mào tai rách, đuôi chuỳ gai. Trả về khớp."""
    J = {}; C, C2, S1, X = '#6e4636', '#38241f', '#a77b56', '#d8c49a'; than = J['than'] = khop('thu', cha, (0, 0, .98))
    f = gop([.1, .1, .08, .07, .05, .05], cau([0, .12, 0], [.25, .36, .25], C), cau([0, -.22, .05], [.27, .28, .27], C), ong([0, -.34, .14], [0, -.54, .42], .20, .14, C), ong([0, -.54, .42], [0, -.58, .60], .14, .11, C), ong([0, .4, .0], [0, .72, -.02], .18, .11, C), cau([-.19, -.16, .0], [.11, .19, .2], C), cau([.19, -.16, .0], [.11, .19, .2], C))
    def van(P):
        d, c = f(P); y, z = P[:, 1], P[:, 2]; b = np.clip((-.08 - z) * 9 + .3, 0, 1)[:, None] * (y > -.45)[:, None]; c = c * (1 - b) + hx(S1) * b; v = (np.clip(np.sin(y * 26 + 3 * np.abs(P[:, 0])) * 3 - 1., 0, 1) * np.clip((z + .08) * 9, 0, 1))[:, None]; return d - .006 * v[:, 0], c * (1 - v) + hx(C2) * v
    luoi(*duc(gon(van, .005, 17, 3, .2), [-.38, -.78, -.34], [.38, .85, .78], step), 'dathu', than)
    ga = [cong_ong([[0, y, z], [0, y + .05, z + l * .6], [0, y + .13, z + l]], .038, .003, X, 9)[0] for y, z, l in ((-.42, .50, .17), (-.30, .36, .21), (-.16, .27, .22), (.34, .21, .20), (.48, .14, .18), (.62, .07, .14))]; soi(ga, X, 'xuong', than, tron=3)
    dau = J['dau'] = khop('dauthu', than, (0, -.58, .62)); dau.scale = [1.25] * 3
    luoi(*duc(gop([.04, .04], cau([0, 0, .0], [.12, .15, .12], C), ong([0, -.12, -.055], [0, -.36, -.075], .070, .040, C2)), [-.18, -.46, -.18], [.18, .18, .18], .012), 'dathu', dau)
    so = gop([.04, .03, .03], cau([0, -.05, .055], [.135, .155, .095], X), ong([0, -.14, .045], [0, -.38, -.005], .078, .046, X), ong([-.03, -.17, .10], [-.12, -.07, .13], .030, .028, X), ong([.03, -.17, .10], [.12, -.07, .13], .030, .028, X))
    for g in (-1, 1): so = khoet(.008, so, cau([g * .098, -.135, .062], [.040, .052, .030], '#201411'), '#201411'); so = khoet(.005, so, cau([g * .022, -.42, .008], [.012, .035, .015], '#201411'), '#201411')
    luoi(*duc(gon(so, .004, 20, 4, .2), [-.18, -.46, -.06], [.18, .13, .2], .009), 'xuong', dau)
    soi([cong_ong([[g * x, y, -.02], [g * x * 1.02, y - .006, -.02 - l]], .013, .002, '#efe3c4', 6)[0] for g in (-1, 1) for x, y, l in ((.030, -.385, .085), (.044, -.33, .055), (.052, -.28, .062), (.060, -.23, .045))], '#efe3c4', 'xuong', dau)
    for g in (-1, 1):
        luoi(*duc(cau([g * .100, -.140, .060], [.018, .026, .017], '#ff8a24'), [g * .1 - .03, -.18, .03], [g * .1 + .03, -.10, .09], .005), 'mat_lua', dau); soi([cong_ong([[g * .09, .02, .11], [g * .17, .09, .17], [g * .20, .10, .29]], .036, .003, '#8d7350')[0]], '#8d7350', 'xuong', dau, tron=3)
        t = J['tai_' + ('p' if g < 0 else 't')] = khop('tai', dau, (g * .08, .05, .06))
        for i, (e, l) in enumerate(((.25, .30), (.65, .36), (1.1, .30))): la(t, (0, .01 * i, 0), (g * .8, .6, e), l, ('#a63a2c', '#c4553a', '#a63a2c')[i], .34)
        d = J['dui_' + ('p' if g < 0 else 't')] = khop('duithu', than, (g * .20, .1, -.02)); luoi(*duc(gon(gop(.05, cau([0, 0, -.03], [.145, .22, .23], C), ong([0, 0, -.1], [0, -.13, -.36], .145, .085, C)), .005, 17, 5, .2), [-.2, -.3, -.5], [.2, .27, .25], .016), 'dathu', d)
        q = J['goi_' + ('p' if g < 0 else 't')] = khop('goithu', d, (0, -.13, -.36)); luoi(*duc(gop([.03, .03, .02, .02, .02], ong([0, 0, 0], [0, .24, -.27], .085, .054, C), ong([0, .24, -.27], [0, .15, -.545], .054, .050, C2), ong([0, .15, -.55], [0, -.09, -.57], .050, .036, C2), ong([0, .13, -.55], [-.095, -.05, -.57], .040, .030, C2), ong([0, .13, -.55], [.095, -.05, -.57], .040, .030, C2)), [-.17, -.18, -.63], [.17, .34, .12], .012), 'dathu', q); soi([cong_ong([[x, y, -.565], [x * 1.15, y - .07, -.55], [x * 1.2, y - .12, -.605]], .028, .003, X, 8)[0] for x, y in ((0, -.10), (-.10, -.06), (.10, -.06))], X, 'xuong', q)
    d1 = J['duoi'] = khop('duoi', than, (0, .68, -.02)); luoi(*duc(gop([.05, .04], ong([0, 0, 0], [0, .35, .08], .115, .08, C), ong([0, .35, .08], [0, .62, .22], .08, .055, C2), cau([0, .70, .26], [.10, .12, .09], C2)), [-.17, -.15, -.16], [.17, .86, .4], .014), 'dathu', d1)
    soi([cong_ong([[math.cos(a) * .07, .70 + .02 * i, .27 + math.sin(a) * .06], [math.cos(a) * .22, .76 + .02 * i, .28 + math.sin(a) * .19]], .036, .003, X, 7)[0] for i, a in enumerate(np.linspace(-.5, 3.64, 6))], X, 'xuong', d1, tron=3)
    if not yen_ngua: return J
    def yen(P):
        x, y, z = P.T; e = np.hypot(np.hypot(x / .235, (y - .08) / .5), z / .25) - 1; d = np.maximum(np.maximum(np.abs(e * .22 - .01) - .017, np.abs(y - .02) - .24), -.12 - z); w = (np.abs(np.abs(y - .02) - .18) < .035)[:, None] * 1.; return d, mau_phe() * (1 - w) + hx('#fbf3e0') * w
    luoi(*duc(yen, [-.34, -.3, -.2], [.34, .34, .34], .013), 'vai', than); soi([(np.array([[g * .11, -.55, .56], [g * .19, -.3, .42], [g * .1, -.12, .42]]), [.012] * 3) for g in (-1, 1)], DAY, 'long', than)
    J['ngoi'] = khop('ngoi', than, (0, .02, .2)); return J
def thu_guc(C, t):
    k = t * t * (3 - 2 * t); C['than'].location = (0, 0, .975 - .64 * k); xoay(C['than'], 5 * k, 24 * k); xoay(C['dau'], 48 * k, 0, 20 * k); xoay(C['duoi'], 14 * k)
    for q, g in HAI_TAY: xoay(C['dui_' + q], -58 * k, g * 10 * k); xoay(C['goi_' + q], 66 * k); xoay(C['tai_' + q], -45 * k, g * 25 * k)
class CuoiGio:
    ma, o, khung, tam = 'cuoi_gio', 192, 3.18, 1.0
    def __init__(s):
        s.goc = khop('goc'); s.C = thu_gio(s.goc); g = khop('ng', s.C['ngoi'], (0, 0, -.50)); g.scale = [.86] * 3; s.J = J = nguoi(g, 'phe', kieu=getattr(s, 'mu', 'mao'), seed=4)
        for q, k in HAI_TAY: xoay(J['dui_' + q], -48, -k * 30); xoay(J['goi_' + q], 62)
        s.giao = khop('giao', J['than']); coc_nhon(s.giao, -.55, .95, .024, GO, '#4d4560', .22); soi(tua(np.array([0, 0, .84]), .025, .025, 50, .14, .010, 3, .4), 'phe', 'vai', s.giao)
    def dat(s, dt, t):
        C, J = s.C, s.J; b = S(t); c = math.cos(2 * math.pi * t); xoay(J['hong']); xoay(J['than']); xoay(J['dau']); G = lambda A, d: (setattr(s.giao, 'location', A), huong(s.giao, d), tay_nam(J, 'p', A)); tay_nam(J, 't', (.12, -.36, .16))
        if dt == 'guc': thu_guc(C, t); xoay(J['than'], 30 * t, 12 * t); xoay(J['dau'], 24 * t); G((-.32, -.2, .2 - .05 * t), (-.1 - .5 * t, -.25 - t, 1 - .9 * t)); tay_nam(J, 't', (.16, -.34, .1))
        elif dt == 'dung':
            C['than'].location = (0, 0, .975 + .008 * b); xoay(C['than']); xoay(C['dau'], 3 * b, 0, 5 * b); xoay(C['duoi'], 0, 0, 8 * b)
            for q, k in HAI_TAY: xoay(C['dui_' + q], k * 3); xoay(C['goi_' + q], 0); xoay(C['tai_' + q], 0, k * 5 * b)
            G((-.32, -.2, .2), (-.1, -.25, 1))
        elif dt == 'di':
            C['than'].location = (0, 0, .99 + .045 * math.cos(4 * math.pi * t)); xoay(C['than'], 5 + 3 * math.cos(4 * math.pi * t)); xoay(C['dau'], -4 - 5 * math.cos(4 * math.pi * t)); xoay(C['duoi'], -8 + 6 * math.cos(4 * math.pi * t), 0, 10 * b); xoay(J['than'], 10); xoay(J['dau'], -8)
            for q, k in HAI_TAY: p = t + (.5 if k > 0 else 0); xoay(C['dui_' + q], -40 * S(p)); xoay(C['goi_' + q], 12 + 48 * max(0, S(p + .25))); xoay(C['tai_' + q], -14 + 6 * b, k * 8)
            G((-.3, -.16, .2), (.05, -1, .32))
        else:
            tt, z, cx, y, ay, dy, th, ng, dd = noi([(0, (0, .98, 0, .05, -.1, -.6, 2, -8, 0)), (.32, (-10, 1.0, .1, .14, .12, -.9, -8, -30, -16)), (.52, (13, .94, -.12, 0, -.34, -1, 20, 20, 14)), (.72, (10, .95, -.1, 0, -.3, -1, 17, 16, 10))], t); C['than'].location = (0, cx, z); xoay(C['than'], tt); xoay(C['dau'], dd); xoay(C['duoi'], -tt)
            for q, k in HAI_TAY: xoay(C['dui_' + q], -tt + k * 10 * (tt > 5)); xoay(C['goi_' + q], 0); xoay(C['tai_' + q], -tt * 1.5, k * 6)
            xoay(J['than'], th, 0, ng); xoay(J['dau'], -th * .7, 0, -ng * .7); G((-.27, ay, .3), (-ng * -.006 + .1, dy, -.05 + y * 2))
class KeoLuy(QuanBo):
    ma, o, khung, tam = 'keo_luy', 192, 3.18, .74
    mu = 'bo'
    def do(s, th):
        s.goc_ng = s.J['hong']; s.J['hong'].location.y = -.7; s.chuy = khop('chuy', th); chuy_xuong(s.chuy); s.chuy.scale = [.85] * 3; X = s.xe = khop('xe', s.goc, (0, .45, 0))
        ds = [ong([g * .36, -.62, .16], [g * .36, -.45, .05], .045, .045, XUONG) for g in (-1, 1)] + [ong([g * .36, -.45, .05], [g * .36, .62, .05], .045, .042, XUONG) for g in (-1, 1)]; luoi(*duc(gon(gop([.03] * 3, *ds), .005, 14, 3, .14), [-.45, -.72, -.02], [.45, .72, .25], .014), 'xuong', X)
        luoi(*duc(gon(gop(.004, *[ong([-.42, y, .13], [.42, y, .13], .05, .046, m) for y, m in zip(np.linspace(-.38, .55, 8), (GO, '#9b6748') * 4)]), .005, 16, 5, .2), [-.52, -.5, .05], [.52, .66, .21], .013), 'go', X)
        for i, x in enumerate((-.34, -.17, 0, .17, .34)): h = .74 + .07 * ((i * 3) % 4) / 2; luoi(*duc(gon(gop(.01, ong([x, .1, .12], [x, .16, h], .082, .076, ('#8f5f49', '#a56f50')[i % 2]), ong([x, .16, h], [x, .175, h + .17], .076, .006, '#d9b27c')), .006, 14, i, .2), [x - .11, 0, .05], [x + .11, .3, h + .22], .013), 'go', X)
        soi([(np.array([[x, (.02 if (i + k) % 2 else .215) + .055 * (z - .3), z + .02 * (i % 2)] for i, x in enumerate(np.linspace(-.44, .44, 11))]), [.016] * 11) for z in (.34, .62) for k in (0, 1)], DAY, 'long', X)
        o = khop('dau', X, (0, .045, .47)); luoi(*duc(to(cau([0, 0, 0], [.17, .035, .17], DATHU), lambda P: ((np.abs(np.hypot(P[:, 0], P[:, 2]) - .115) < .026) * 1., 'phe')), [-.2, -.06, -.2], [.2, .06, .2], .009), 'dathu', o)
        g = gio(X, (-.22, .42, .3), 1.15); luoi(*duc(gop(.02, *[cau([x, y, .1], .062, m) for x, y, m in ((-.06, 0, '#d9604f'), (.06, .03, '#c23f8f'), (0, -.07, '#e58c4a'), (.01, .08, '#d9604f'))]), [-.16, -.16, .02], [.16, .16, .19], .011), 'da', g); gio(X, (.2, .42, .29), 1.05, '#a8743f')
        s.day = soi([(np.array([[g * .1, 0, 0.], [g * .2, .3, 0], [g * .34, .5, 0]]), [.014] * 3) for g in (-1, 1)], DAY, 'long', s.goc)
    def dat(s, dt, t):
        super().dat(dt, t); s.J['hong'].location.y -= .7 - (.12 * t if dt == 'guc' else 0); b = S(t); s.xe.rotation_euler = (math.radians(1.2 * math.cos(4 * math.pi * t)) if dt == 'di' else 0, 0, 0); z = s.J['hong'].location.z
        for g, sp in zip((-1, 1), s.day.data.splines):
            for p, q in zip(sp.points, ((g * .16, -.72, z + .40), (g * .27, -.42, z - .02), (g * .36, -.16, .15))): p.co = (*q, 1)
    def dung(s, b): A = (-.33, -.16, .1); s.chuy.location = A; huong(s.chuy, (-.25, -.7, .6)); tay_nam(s.J, 'p', A); tay_nam(s.J, 't', (.17, -.24, .32 + .005 * b))
    def di(s, b): xoay(s.J['than'], 20, 0, -4 * b); xoay(s.J['dau'], -16); tay_nam(s.J, 'p', (-.14, -.25, .36)); tay_nam(s.J, 't', (.14, -.25, .34)); s.chuy.location = (-.2, .16, .16); huong(s.chuy, (.25, .1, 1))
    def danh(s, t):
        a, ng, th, ha, dp, dtt = noi([(0, (60, -8, 4, .6, 2, -4)), (.34, (150, -28, -12, .62, 10, -10)), (.55, (-15, 22, 24, .56, 18, -34)), (.72, (-5, 18, 20, .565, 18, -34))], t); s.nguoi_nghieng(th, ng, ha, dp, dtt); r = math.radians(a); A = (-.24, -.12 - .22 * math.cos(r), .26 + .3 * math.sin(r)); s.chuy.location = A; huong(s.chuy, (.05, -math.cos(r), math.sin(r))); tay_nam(s.J, 'p', A, (.8, .3, -.4)); tay_nam(s.J, 't', (.28, -.2, .15))

# ---- Thú hoang và địch, không có màu phe
class ThuGio:
    ma, o, khung, tam, co_mau = 'thu_gio', 160, 2.65, .72, False
    def __init__(s): s.goc = khop('goc'); s.C = thu_gio(s.goc, yen_ngua=False)
    def dat(s, dt, t):
        C = s.C; b = S(t); c = math.cos(4 * math.pi * t)
        if dt == 'guc': return thu_guc(C, t)
        if dt == 'dung': C['than'].location = (0, 0, .975 + .008 * b); xoay(C['than']); xoay(C['dau'], 4 * b, 0, 9 * b); xoay(C['duoi'], 0, 0, 10 * b); p, g, ta = (0, 0), (0, 0), 6 * b
        elif dt == 'di': C['than'].location = (0, 0, .99 + .045 * c); xoay(C['than'], 5 + 3 * c); xoay(C['dau'], -4 - 5 * c); xoay(C['duoi'], -8 + 6 * c, 0, 10 * b); p, g, ta = (-40 * b, 40 * b), (12 + 48 * max(0, S(t + .25)), 12 + 48 * max(0, S(t + .75))), -14 + 6 * b
        else:  # hất chân đá tới trước
            tt, z, y, d1, g1, dd = noi([(0, (0, .98, 0, 0, 0, 0)), (.3, (-14, 1.0, .1, 26, 40, -14)), (.52, (-24, 1.06, -.12, -78, -8, 12)), (.7, (-14, 1.0, -.08, -50, 6, 8))], t); C['than'].location = (0, y, z); xoay(C['than'], tt); xoay(C['dau'], dd - tt * .5); xoay(C['duoi'], tt * .6); p, g, ta = (d1 - tt, -tt), (g1, 0), tt
        for i, (q, k) in enumerate(HAI_TAY): xoay(C['dui_' + q], p[i], k * 2); xoay(C['goi_' + q], g[i]); xoay(C['tai_' + q], ta, k * 5)
class CuaDat:
    ma, o, khung, tam, co_mau = 'cua_dat', 176, 2.915, .42, False
    def __init__(s): s.goc = khop('goc'); g = khop('nho', s.goc); g.scale = [.92] * 3; s.C = cua_dat(g, yen_da=False); s.goc_chan = {k: s.C[k].rotation_euler.z for k in s.C if k.startswith('chan_')}
    def dat(s, dt, t):
        C = s.C; b = S(t); c = math.cos(4 * math.pi * t)
        if dt == 'guc': return cua_guc(C, s.goc_chan, t)
        bien = 17 if dt == 'di' else 0
        for i in range(3):
            for q, k in (('p', -1), ('t', 1)): f = t + (.5 if (i + (k > 0)) % 2 else 0); C[f'chan_{q}{i}'].rotation_euler = (0, k * math.radians(-bien * max(0, math.cos(2 * math.pi * f))), s.goc_chan[f'chan_{q}{i}'] + k * math.radians(bien * S(f)))
        if dt == 'dung': C['than'].location = (0, 0, .59 + .012 * b); xoay(C['than']); a, r, mo = 3 * b, 3 * b, 7 + 8 * b
        elif dt == 'di': C['than'].location = (.03 * b, 0, .61 + .022 * c); xoay(C['than'], 1.5 * c, 3 * b); a, r, mo = 4 * b, 0, 8
        else: x, z, y, a, r, mo = noi([(0, (0, .59, 0, 0, 0, 6)), (.35, (-12, .66, .10, -40, -22, 40)), (.55, (8, .55, -.2, 14, 26, -4)), (.72, (7, .56, -.17, 12, 22, -4))], t); C['than'].location = (0, y, z); xoay(C['than'], x)
        xoay(C['cang_p'], a, 0, r); xoay(C['cang_t'], a, 0, -r); xoay(C['ngon_p'], 0, 0, -mo); xoay(C['ngon_t'], 0, 0, mo)
class OcBun:
    """Ốc bùn: vỏ xoắn phủ bùn và cỏ nước, thân nhớt, bốn râu mắt."""
    ma, o, khung, tam, co_mau = 'oc_bun', 144, 2.385, .5, False
    def __init__(s):
        s.goc = khop('goc'); N, N2 = '#5f4a52', '#93747a'; b = s.bung = khop('bung', s.goc)
        def than(P):
            d, c = gop([.12, .1, .1, .06], cau([0, .1, .10], [.36, .72, .15], N), cau([0, -.45, .16], [.27, .3, .19], N), ong([0, -.5, .2], [0, -.72, .42], .2, .165, N), cau([0, -.80, .42], [.15, .13, .13], N2), ong([0, .5, .06], [0, .98, .03], .16, .03, N))(P); m = np.sin(P[:, 1] * 30 + 4 * np.abs(P[:, 0])); d = np.maximum(d, -P[:, 2]); g = np.clip(1 - P[:, 2] / .12, 0, 1)[:, None]; return d - .007 * m * np.clip(1 - P[:, 2] * 3, 0, 1), c * (1 - .55 * g) + hx(N2) * .55 * g
        luoi(*duc(gon(than, .006, 14, 3, .14), [-.48, -1.02, -.03], [.48, 1.08, .64], .017), 'mai', b)
        s.rau = []
        for x, y, z, r, l in ((-.09, -.78, .5, .052, .26), (.09, -.78, .5, .052, .26)):
            k = khop('rau', b, (x, y, z)); s.rau.append(k); luoi(*duc(gop(.02, ong([0, 0, -.03], [x * .8, -.05, l], .04, .026, N2), cau([x * .8, -.06, l + .03], r * .9, '#3a2a30')), [-.17, -.18, -.08], [.17, .08, l + .12], .009), 'mai', k); luoi(*duc(cau([x * .8, -.06 - r * .62, l + .035], [.030, .024, .024], '#c8ff4a'), [x * .8 - .05, -.15, l - .02], [x * .8 + .05, -.05, l + .09], .005), 'mat_lua', k)
        luoi(*duc(cau([0, -.915, .40], [.105, .045, .055], '#1c0f12'), [-.13, -.98, .32], [.13, -.85, .48], .008), 'mat', b)
        soi([cong_ong([[x, -.945 + abs(x) * .3, .40 + g * .052], [x, -.968 + abs(x) * .3, .40 + g * .005]], .014, .002, '#e8dcb8', 5)[0] for g in (-1, 1) for x in (-.075, -.04, 0, .04, .075)], '#e8dcb8', 'xuong', b)
        v = s.vo = khop('vo', b, (0, .18, .26)); M = 130; t = np.linspace(0, 1, M); th = math.radians(150) - t * math.radians(980); e = np.exp(-t * 2.5); p = np.c_[.42 * t ** 1.2, np.cos(th) * .30 * e, .30 + np.sin(th) * .30 * e]; r = .30 * e
        def vo_(P):
            d = np.full(len(P), 9.); w = np.zeros(len(P))
            for i in range(M): q = np.linalg.norm(P - p[i], axis=1) - r[i]; m = q < d; d = np.where(m, q, d); w = np.where(m, t[i], w)
            g = np.abs(np.sin(w * 46)); n = nhieu(P, 5, 2); k = np.clip(1 - g * 2.4, 0, 1)[:, None]; c = hx('#7a4c3c') * (1 - w[:, None]) + hx('#8b5a63') * w[:, None]; c = c * (1 - .7 * k) + hx('#5b3a35') * .7 * k; bun = np.clip((.20 - P[:, 2]) * 6 + n * 2.2, 0, 1)[:, None]; reu = np.clip((P[:, 2] - .36) * 5 + n * 5 - .6, 0, 1)[:, None] * .8
            c = c * (1 - bun) + hx('#6b574a') * bun; c = c * (1 - reu) + hx('#4f6636') * reu; return d - .022 * g ** .6 * (1 - w) - .018 * reu[:, 0] - .012 * bun[:, 0], c
        luoi(*duc(gon(vo_, .010, 9, 6, .12), [-.42, -.72, -.36], [.72, .72, .98], .018), 'mai', v)
        ga = []
        for i in range(4, 62, 7):
            for k in (-1, 0, 1): h = np.array([k * .75, (p[i] - p[0])[1] - 0 + math.cos(th[i]), math.sin(th[i])]); h /= np.linalg.norm(h); o = p[i] + h * r[i] * .92; ga.append(cong_ong([o, o + h * .16 * e[i] ** .4, o + h * .26 * e[i] ** .4 + [0, .05, .05]], .050 * e[i] ** .5, .003, '#d8c49a', 8)[0])
        soi([q for q in ga if q[0][0][2] > .12], '#d8c49a', 'xuong', v, tron=3)
        g = np.random.RandomState(3); soi([(np.array([[x, y, z], [x * 1.1, y * 1.15, z + l * .6], [x * 1.1 + g.normal() * .05, y * 1.2 + g.normal() * .05, z + l]]), [.012, .010, .002]) for x, y, z, l in ((g.normal() * .11, g.normal() * .15, .60, g.uniform(.12, .24)) for _ in range(34))], '#8dab4e', 'vai', v)
    def dat(s, dt, t):
        b = S(t); xoay(s.bung); s.bung.scale = [1] * 3; s.bung.location = (0, 0, 0); xoay(s.vo); s.vo.location = (0, .18, .26); r = 6 * b
        if dt == 'dung': s.vo.location.z = .26 + .012 * b
        elif dt == 'di': s.bung.scale = (1 - .05 * b, 1 + .11 * b, 1 - .05 * b); s.vo.location = (0, .18 + .06 * S(t - .2), .27); xoay(s.vo, 5 * S(t - .15)); r = 12 * S(t + .2)
        elif dt == 'guc': k = t * t * (3 - 2 * t); s.bung.scale = (1 + .08 * k, 1 - .30 * k, 1 - .22 * k); s.vo.location = (0, .1, .26 - .05 * k); xoay(s.vo, 0, 26 * k); r = 60 * k
        else: x, y, v, r = noi([(0, (0, 0, 0, 0)), (.35, (-6, .16, -20, -30)), (.55, (4, -.24, 34, 34)), (.72, (3, -.2, 26, 26))], t); s.bung.location = (0, y, 0); xoay(s.bung, 0); s.vo.location = (0, .18 - v * .006, .26 + abs(v) * .005); xoay(s.vo, v)
        if dt != 'guc': s.vo.scale = [1] * 3
        for k in s.rau: xoay(k, r)
class QuanReu(QuanBo):
    """Quân rêu: lính đá của người xưa, khớp đá rời, phủ rêu, mắt nước xanh."""
    ma, co_mau = 'quan_reu', False
    def __init__(s):
        s.goc = khop('goc'); D, D2, X = '#5f6070', '#767789', '#5f7f3a'; J = s.J = {}; hong = J['hong'] = khop('hong', s.goc, (0, 0, .62)); th = J['than'] = khop('than', hong, (0, 0, .04))
        def phu(f, bat, seed, day=.022):
            def h(P):
                d, c = f(P); n = nhieu(P, 6, seed); e = .012; gz = f(P + [0, 0, e])[0] - d; m = np.clip((gz / e - .35) * 2.4 + n * 3 + (P[:, 2] - bat) * 2, 0, 1); v = 1 + .5 * nhieu(P, 40, seed + 1); return d - day * m, c * (1 - m[:, None]) + hx(X) * m[:, None] * v[:, None].clip(.6, 1.3)
            return h
        def khoi(cha, f, lo, hi, bat, seed, st=.014): luoi(*duc(phu(gon(f, .014, 8, seed, .2), bat, seed), lo, hi, st), 'da_tang', cha)
        khoi(th, gop([.05, .03], hop([0, 0, .28], [.25, .16, .2], .06, D2, quay(0, 3, 0)), hop([0, 0, .02], [.18, .13, .09], .05, D), cau([0, .06, .42], [.27, .17, .11], D2)), [-.36, -.28, -.14], [.36, .28, .62], .38, 2)
        for x, z, a in ((-.09, .30, 0), (.09, .30, 0), (0, .16, 0)): pass
        luoi(*duc(gop(.003, *[ong([math.cos(a) * r, -.178, .29 + math.sin(a) * r], [math.cos(b) * q, -.178, .29 + math.sin(b) * q], .013, .013, '#5fe6da') for a, r, b, q in ((lambda i: (i * .5, .02 + .0065 * i, (i + 1) * .5, .02 + .0065 * (i + 1)))(i) for i in range(13))]), [-.13, -.21, .16], [.13, -.15, .42], .006), 'lua', th)
        J['co'] = co = khop('co', th, (0, -.02, .5)); dau = J['dau'] = khop('dau', co, (0, -.03, .13)); khoi(dau, khoet(.02, gop(.04, hop([0, 0, .03], [.15, .14, .14], .06, D2), hop([0, -.1, .08], [.13, .06, .035], .025, D)), hop([0, -.17, .005], [.095, .05, .03], .015, D), '#2c2a38'), [-.24, -.24, -.18], [.24, .24, .27], .06, 5, .011)
        luoi(*duc(gop(.002, *[cau([x, -.125, .008], [.034, .022, .019], '#7ff5ea') for x in (-.05, .05)]), [-.09, -.16, -.02], [.09, -.1, .04], .005), 'mat_lua', dau)
        g = np.random.RandomState(5); soi([(np.array([[x, y, .16], [x * 1.3, y * 1.3, .16 + l * .5], [x * 1.7 + g.normal() * .02, y * 1.7, .14 + l * .8]]), [.011, .009, .002]) for x, y, l in ((g.normal() * .06, g.normal() * .06, g.uniform(.1, .2)) for _ in range(60))], '#93b254', 'vai', dau)
        la(dau, (.03, 0, .16), (.35, 0, 1), .2, '#8dbb5a', .6); la(dau, (.0, 0, .16), (-.55, .1, 1), .15, '#6fae52', .6)
        for q, k in HAI_TAY:
            v = J['vai_' + q] = khop('vai', th, (k * .31, 0, .40)); khoi(v, gop(.03, cau([k * .02, 0, .02], [.125, .125, .115], D2), hop([0, 0, -.14], [.055, .055, .07], .03, D)), [-.18, -.18, -.26], [.18, .18, .18], .04, 7 + k, .012)
            h = J['khuyu_' + q] = khop('khuyu', v, (0, 0, -.21)); khoi(h, gop(.02, hop([0, 0, -.10], [.068, .07, .09], .03, D2, quay(0, 6 * k, 8)), hop([0, -.01, -.25], [.092, .09, .075], .035, D)), [-.15, -.15, -.37], [.15, .15, .05], .1, 9 + k, .012); soi([(np.array([[k * .05, .05, -.15], [k * .09, .07, -.24], [k * (.08 + .02 * i), .05 - .05 * i, -.36 - .03 * i]]), [.010, .009, .003]) for i in range(3)], '#6d8f3f', 'vai', h)
            d = J['dui_' + q] = khop('dui', hong, (k * .13, 0, 0)); khoi(d, hop([0, 0, -.14], [.082, .085, .115], .035, D, quay(4, 3 * k, 0)), [-.14, -.14, -.3], [.14, .14, .03], .1, 11 + k, .012); p = J['goi_' + q] = khop('goi', d, (0, 0, -.28)); khoi(p, gop(.02, hop([0, 0, -.12], [.08, .08, .1], .03, D2), hop([0, -.045, -.285], [.105, .14, .05], .03, D)), [-.16, -.24, -.37], [.16, .16, .03], .0, 13 + k, .012)
        s.than = th
        for q in 'pt': J['vai_' + q].scale = [1.30, 1.30, 1.]; J['khuyu_' + q].scale = [1.18, 1.18, 1.05]
    def dung(s, b): tay_nam(s.J, 'p', (-.43, -.10, .02 + .01 * b)); tay_nam(s.J, 't', (.43, -.10, .02 + .01 * b))
    def di(s, b): tay_nam(s.J, 'p', (-.42, -.05 + .22 * b, .06)); tay_nam(s.J, 't', (.42, -.05 - .22 * b, .06))
    def tha(s, t): tay_nam(s.J, 'p', (-.43 - .05 * t, -.1 * (1 - t), .02 + .15 * t)); tay_nam(s.J, 't', (.43 + .05 * t, -.1 * (1 - t), .02 + .15 * t))
    def danh(s, t):  # vung hai nắm đá bổ xuống
        x, y, z, th, ha, dtt = noi([(0, (.40, -.12, .06, 3, .6, -4)), (.36, (.20, -.06, .82, -16, .63, -14)), (.55, (.13, -.38, .10, 32, .54, -42)), (.72, (.13, -.38, .10, 29, .545, -42))], t); s.nguoi_nghieng(th, 0, ha, 18, dtt); tay_nam(s.J, 'p', (-x, y, z), (.9, .2, -.3)); tay_nam(s.J, 't', (x, y, z), (.9, .2, -.3))
TAT_CA = {c.ma: c for c in (VachDa, CuoiMai, SaoVot, LoiBun, BayHo, CungBup, LaoDay, QuangLua, CuoiGio, KeoLuy, ThuGio, CuaDat, OcBun, QuanReu)}
