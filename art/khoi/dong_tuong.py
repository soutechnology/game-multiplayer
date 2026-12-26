"""Cho tướng cử động: thở, nhún người, chớp mắt, tóc và khăn bay thành vòng lặp liền.
python dong_tuong.py <mã> <thư mục ra> [ngang] [mẫu] [số khung] [khung đầu:khung cuối] — ra <mã>-NN.png nền trong suốt. Chạy bằng bpy 5.2.

Dựng tướng một lần, chốt mọi lớp thành lưới thế giới, rồi mỗi khung dời điểm bằng một trường chuyển động trơn theo vị trí:
mọi lớp ở cùng một chỗ đi cùng nhau nên áo, tóc, đồ nghề không rời khỏi người."""
import sys, os
import tuong_hoa_si as th
from tuong_hoa_si import *
from scipy.spatial import cKDTree
CUNG = ('go', 'xuong', 'da_tang', 'da_tron', 'sang')  # chất liệu cứng: không phất
THAN = ('GEO-', 'quan', 'ung', 'giap', 'de', 'bao_tay', 'bang_tay', 'vong_tay')
muot = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def _diem(o):
    D = o.data; a = D.attributes['position'].data if o.type == 'CURVES' else D.vertices; P = np.empty(len(a) * 3, 'f4'); a.foreach_get('vector' if o.type == 'CURVES' else 'co', P); return P.reshape(-1, 3)
def _ghi(o, P):
    D = o.data
    if o.type == 'CURVES': D.attributes['position'].data.foreach_set('vector', P.astype('f4').ravel()); D.update_tag()
    else: D.vertices.foreach_set('co', P.astype('f4').ravel()); D.update()
def nham(m, k=1.):
    """Khép mí mắt, giữ nguyên phần còn lại của nét mặt."""
    if m.ten == 'snow': m.hanh('Eyelid_Upper_CloseOpen', .5 + .5 * k); m.hanh('Eyelid_Lower_CloseOpen', .30)
    else:
        for b in 'LR': p = m.p['ACT-Eyelid_Upper.' + b]; p.location.y += (-.0205 - p.location.y) * k; p = m.p['ACT-Eyelid_Lower.' + b]; p.location.y += (.006 - p.location.y) * k
        m.cap()
def _lop(c):
    yield c
    for x in c.children: yield from _lop(x)
def chot(m):
    """Chốt mọi lớp đang hiện thành lưới tĩnh trong toạ độ thế giới; trả về danh sách và mặt lúc nhắm mắt."""
    s = m.s; hien = set()
    def di(c):
        if not c.hide_render: hien.update(o.name for o in c.objects); [di(x) for x in c.children]
    di(s.collection); loai = {c.collection.name for c in _lop(bpy.context.view_layer.layer_collection) if c.exclude}; ds = [o for o in s.objects if o.type == 'MESH' and not o.hide_render and o.name in hien and not all(c.name in loai for c in o.users_collection)]
    for o in ds:
        for q in o.modifiers:  # bộ khớp gốc có trình điều khiển ép độ mịn về 0: gỡ ra để lớp chốt mịn như ảnh tĩnh
            for thuoc in ('levels', 'show_viewport', 'show_render') if q.type == 'SUBSURF' else (): o.driver_remove(f'modifiers["{q.name}"].{thuoc}')
        for q in o.modifiers: q.show_viewport = q.show_render; q.type == 'SUBSURF' and setattr(q, 'levels', min(q.render_levels, 2))
        o.hide_viewport = False
    bpy.context.view_layer.update(); dau = m.o('head'); lay = lambda o: np.c_[_ev(o)]
    def _ev(o):
        e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = e.to_mesh(); P = np.empty(len(q.vertices) * 3, 'f4'); q.vertices.foreach_get('co', P); e.to_mesh_clear(); M = np.array(o.matrix_world); return P.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
    mo_ = lay(dau); L = []; bo = []
    dg = bpy.context.evaluated_depsgraph_get(); moi = []
    for o in ds:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        if not len(me.vertices): bo.append(o); continue
        vl_ = [q.material for q in o.material_slots]; me.materials.clear(); [me.materials.append(x) for x in vl_]; me.transform(o.matrix_world); q = bpy.data.objects.new(o.name + '_chot', me); q['goc'] = o.name; moi.append(q); bo.append(o)
    nham(m); dong = lay(dau); assert dong.shape == mo_.shape
    for o in bo: o.hide_render = True; o.hide_viewport = True
    for q in moi: s.collection.objects.link(q); L.append(q)
    L += [o for o in s.objects if o.type == 'CURVES' and not o.hide_render]; return L, mo_, dong - mo_
class Song:
    """Trường chuyển động lặp liền theo pha 0..1."""
    def __init__(s, m, L, mo_, khep):
        s.L = L; s.P = [_diem(o) for o in L]; than = np.concatenate([p[::3] for o, p in zip(L, s.P) if o.type == 'MESH' and o['goc'].startswith(THAN)]); kd = cKDTree(than); s.kd_ = cKDTree(mo_); s.khep = khep; s.nguc = np.array(m.p['FK-Chest'].matrix.translation); s.co = np.array(m.p['FK-Head'].matrix.translation); s.x = []; mat = np.abs(khep).max(1) > 2e-4; kmi = cKDTree(mo_[mat]) if mat.any() else None; km = khep[mat]
        for o, P in zip(L, s.P):
            vl_ = o.data.materials[0].name if len(o.data.materials) and o.data.materials[0] else ''; ten = o.get('goc', o.name); cung = vl_.split('.')[0] in CUNG or ten.startswith(('GEO-', 'v', 'de')); d = np.zeros(len(P)) if cung else kd.query(P, workers=4)[0]; w = np.clip((d - .035) / .38, 0, 1) ** 1.25; mi = None
            if ten.startswith('GEO-') and len(P) == len(mo_) and np.abs(P[::97] - mo_[::97]).max() < 1e-3: mi = khep
            elif o.type == 'CURVES' and o.name.startswith('mi_tren') or ten.startswith('v') and vl_.startswith('mi_vien'):  # lông mi theo mép mí
                k = len(P) // len(o.data.curves) if o.type == 'CURVES' else 1; g = P.reshape(-1, k, 3)[:, 0]; _, i = kmi.query(g, 16); u = km[i]; u = u[np.arange(len(g)), u[:, :, 2].argmin(1)]; v = np.zeros_like(u)
                for ben in (g[:, 0] > 0, g[:, 0] <= 0):  # mỗi mắt một đường cong trơn theo chiều ngang, hai khoé gần như đứng yên
                    if ben.sum() < 4: continue
                    x = g[ben, 0]; q = 2 * (x - x.min()) / max(1e-6, np.ptp(x)) - 1; H = np.c_[1 - q ** 2, np.ones_like(q)]; v[ben] = H @ np.linalg.lstsq(H, u[ben], rcond=None)[0]
                mi = np.repeat(v, k, 0)
            loai = 'lua' if ten.startswith('lua_chay') else 'nuoc' if vl_.startswith('nuoc') else ''; s.x.append((w, d, mi, loai))
    def khung(s, t, chop=0.):
        f = 2 * np.pi * t; sn, cs = math.sin(f), math.cos(f)
        for o, P, (w, d, mi, loai) in zip(s.L, s.P, s.x):
            Q = P.copy()
            if mi is not None and chop: Q += mi * chop
            z = P[:, 2]; len_ = muot(.55, s.nguc[2], z); Q[:, 0] += .0085 * sn * len_ + .010 * math.sin(f - .7) * muot(s.co[2] - .10, s.co[2] + .28, z); Q[:, 1] += -.0040 * cs * len_ + .007 * math.sin(f + .9) * muot(s.co[2] - .06, s.co[2] + .28, z); Q[:, 2] += .0075 * math.sin(f + .5) * muot(.80, s.nguc[2], z)
            r = P - s.nguc; b = np.exp(-(r[:, 2] / .11) ** 2 - (r[:, 0] / .20) ** 2) * (r[:, 1] < .05); Q[:, 1] -= .0085 * math.sin(f + .5) * b; Q[:, 0] += .030 * math.sin(f + .5) * b * r[:, 0]
            if loai == 'lua': h = z - z.min(); k = np.clip(h / .25, 0, 1); Q[:, 0] += .020 * k * np.sin(3 * f - h * 38 + P[:, 1] * 60); Q[:, 1] += .014 * k * np.cos(2 * f - h * 30); Q[:, 2] += .020 * k ** 2 * np.sin(4 * f + P[:, 0] * 50)
            elif loai == 'nuoc': a = np.arctan2(P[:, 1], P[:, 0]); Q[:, 2] += .016 * np.sin(2 * f - a * 3) + .006 * np.sin(3 * f + z * 25); Q[:, 0] += .007 * np.sin(2 * f - z * 14)
            elif w.any(): p1 = d * 9 + z * 3.; W = w[:, None]; Q += W * (np.outer(np.sin(f - p1), [.045, .040, .020]) + np.outer(np.sin(2 * f - p1 * 1.7 + P[:, 0] * 6), [.014, .022, .016]))
            _ghi(o, Q)
def dat_may(s, co, t, h, hg, w, cao):
    g = Vector(hg).normalized() * 6; co.location = Vector(t) + g; co.data.lens = 36 * 6 / h; co.rotation_euler = (-g).to_track_quat('-Z', 'Y').to_euler(); s.render.resolution_x = w; s.render.resolution_y = cao
def main(ma, ra, w=720, mau=10, n=20, doan=None):
    d = th.TUONG[ma][0](); m = d['m']; s = m.s; os.makedirs(ra, exist_ok=True); canh(m, w, w); k = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', k); s.collection.objects.link(co); s.camera = co; k.sensor_fit = 'VERTICAL'; k.sensor_height = 36; s.cycles.samples = mau; s.render.use_persistent_data = False
    t, h, ty, hg = d.get('may_anh', {}).get('ca', (V(.05, 0, 1.0), 2.24, 1.33, (-.05, -1, .03))); mat = Vector((m.cho('MSTR-Eye.L') + m.cho('MSTR-Eye.R')) / 2) + V(.02, 0, .02); tm, hm, _, gm = d.get('may_anh', {}).get('mat', (mat, .50, 1, (-.12, -1, .02))); may = (('', t, h, hg, w, round(w * 953 / 720)), ('m', tm, hm, gm, round(w * 32 / 45), round(w * 32 / 45))); i = s.render.image_settings; i.media_type = 'IMAGE'; i.file_format = 'PNG'; i.color_mode = 'RGBA'; import time
    S = Song(m, *chot(m)); a, b = map(int, doan.split(':')) if doan else (0, n)
    for q in range(a, b):
        S.khung(q / n, {n - 5: .45, n - 4: 1., n - 3: .55}.get(q, 0.))
        for duoi, *mm in may:  # cả người và chân dung
            f = f'{ra}/{ma}{duoi and "-" + duoi}-{q:02d}.png'
            if os.path.exists(f): continue
            dat_may(s, co, *mm); s.render.filepath = f; t0 = time.time(); bpy.ops.render.render(write_still=True); print('KHUNG', duoi, q, round(time.time() - t0, 1), flush=True)
if __name__ == '__main__':
    import tuong_nam, tuong_nu; th.TUONG.update(tuong_nam.TUONG); th.TUONG.update(tuong_nu.TUONG); main(*sys.argv[1:3], *map(int, sys.argv[3:6]), *sys.argv[6:7])
