"""Vách Da dựng theo hình FLUX: mẫu ở thế nghỉ, chiếu hình các mặt lên."""
from vach2 import *
def lam3(s, phe='#2b507c'):
    n = Nguoi2('v', dau=1., tay=1., **{**VACH2, 'mat': GIAN}); H = n.H; ng = H['upperarm_l'].z; ho = H['thigh_l'].z; go = H['calf_l'].z; nk = H['neck_01'].z; eo = ho + .13; tay_ = lambda W, I: W[:, [i for k, i in I.items() if k.startswith(('lowerarm', 'hand'))]].sum(1); vaitay = lambda W, I: W[:, [i for k, i in I.items() if k.startswith(('upperarm', 'lowerarm', 'hand'))]].sum(1)
    da2(n, 'middleage_lightskinned_male_diffuse2.png', .60, (1, .84, .70), .92, .45, .6); mat2(n, 'brown', 0, 4); may2(n, '#060302', 900, 1., 1.15); n.ban_kinh = dict(l=.0165, r=.0186)
    da = vl_da2('#4b2d1b'); da_s = vl_da2('#6b4427'); da_t = vl_da2('#2a1a12'); da_g = vl_da2('#4a3322', 1.35); mo_vl(da_g, .10, .88, .5); xg = vl_xuong('#cdbb98'); lanh = KHO + '/lanh.jpg'; vp = vl_chup('vaiphe', lanh, .42, v(lin(phe)) * 1.75, 1.05, .35, .8, .0012, ban=.45, muc=go - .10, day=.25); vq = vl_chup('vaiquan', lanh, .42, (.17, .155, .15), .8, .6, .8, .0012, ban=.6, muc=.05, day=.2)
    m = May(n); m.do_than()
    x0 = abs(H['upperarm_l'].x); cy = H['neck_01'].y
    def fg(P):  # viền áo giáp: hở nách, hở cổ, gấu ngang hông
        x = abs(P[:, 0]); z = P[:, 2]; tr = P[:, 1] < cy; return np.minimum(np.minimum((np.sqrt((x - x0 - .015) ** 2 + ((z - ng + .035) / 1.3) ** 2) - .078) * np.where(z > ng + .06, -1, 1) , np.sqrt((x / .092) ** 2 + ((z - ng - .065) / np.where(tr, .125, .06)) ** 2) * .1 - .1), z - eo + .07)
    # vải
    a = manh(n, 'helper-tights', lambda P, W, I: (P[:, 2] > eo - .05) & (tay_(W, I) < .62) & (P[:, 2] < nk + .03)); b = manh(n, 'helper-skirt', lambda P, W, I: (P[:, 2] > go + .02) & (P[:, 2] < eo + .06)); q = manh(n, 'helper-tights', lambda P, W, I: (P[:, 2] < eo) & (P[:, 2] > .16) & (tay_(W, I) < .01)); a.name, b.name, q.name = 'ao', 'vay', 'quan'
    for o in (a, b, q): chia(o, 2 if o is not b else 3)
    phong(a, lambda P: .008 + .020 * np.clip((abs(P[:, 0]) - .19) / .06, 0, 1)); phong(b, lambda P: .018 + (lambda t, a: t * (.022 + .017 * np.sin(15 * a + 1.2 * np.sin(3 * a)) + .010 * np.sin(8 * a + 1)))(np.clip((eo - .03 - P[:, 2]) / .45, 0, 1) ** .8, np.arctan2(P[:, 0], -P[:, 1]))); phong(q, lambda P: .008 + .016 * np.clip((ho - P[:, 2]) / .2, 0, 1) * np.clip((P[:, 2] - go) / .1, 0, 1)); 
    n.dang({}); R = [q, b, a]
    for o, vl in zip(R, (vq, vp, vp)): o.data.materials.clear(); o.data.materials.append(vl); z = o.modifiers.new('d', 'SOLIDIFY'); z.thickness = .0022; z = o.modifiers.new('s', 'SUBSURF'); z.levels = z.render_levels = 1
    z = R[2].modifiers.new('m', 'SMOOTH'); z.factor = .5; z.iterations = 5; R[2].modifiers.move(2, 0)
    for g_ in (-1, 1): yem(R[1], eo - .040, ho - .15, 46 * g_ if g_ > 0 else -104, 104 if g_ > 0 else -46, da, n, .017)
    # giáp da
    ngoai = lambda P, W, I: (abs(P[:, 0]) < x0 + .03) & (P[:, 2] > eo - .12) & (P[:, 2] < nk + .02) & (tay_(W, I) < .01)
    giap_da(n, ngoai, lambda P: .019 + 0 * P[:, 0], da, .0055, 3, f=fg)
    for i, (z0, z1) in enumerate(((ng - .11, ng - .165), (ng - .19, ng - .245), (ng - .27, ng - .325))): m.tam('nep', da_s, 0, 360, z0, z1, lambda A, w, i=i: .031 + .0015 * np.sin(5 * A + i) * w, na=120, nz=8, dt=.0045)
    m.tam('dai', da_t, 0, 360, eo + .012, eo - .055, lambda A, w: .036 + 0 * w, na=140, nz=8, dt=.006)
    for i in range(3):
        for g in (-1, 1): c = m.diem(np.radians([g * 9.]), v([ng - .137 - .08 * i]), .040)[0]; m.vay('khuy', c[None], v([[g * .15, -1, 0]]), v([[0, 0, 1.]]), .016, .016, xg, m.theo(c[None], 'than'), day=.005, nghieng=0)
    c = m.diem(0., eo - .021, .046); m.vay('khoa', c[None], v([[0, -1., 0]]), v([[0, 0, 1.]]), .066, .056, xg, m.theo(c[None], 'than'), day=.007, nghieng=0)
    for b_ in 'lr':  # bọc tay, xà cạp, ủng
        E = Ong(m, 'tay_' + b_, H['lowerarm_' + b_], H['hand_' + b_]); E.ao('baotay', da_s, .30, .94, lambda A, w: .0065 + .001 * np.sin(3 * A + 9 * w), dt=.0035); [E.quan('daytay', vl_thung('#6e5a3c'), t, t + .012, 2, .0017, .0085) for t in (.38, .52, .66, .80)]
        C = Ong(m, 'chan_' + b_, H['calf_' + b_], H['foot_' + b_]); C.ao('xacap', da, .22, 1.02, lambda A, w: .020 + .004 * (1 - w) + .0015 * np.sin(4 * A + 11 * w), dt=.004); [C.quan('daychan', vl_thung('#6e5a3c'), t, t + .16, 2, .0028, .0265, h) for t in (.28, .46, .64, .80) for h in (0, 1)]; gi = vd_.giay(m, b_, da_g, None); F_, T_ = v(H['foot_' + b_]), v(n.K['ball_' + b_]); d_ = hd.chuan(T_ - F_)
        for t, ng__, r_ in ((.35, .55, .0034), (.50, .45, .0034), (.42, .5, 0), (.92, .12, .0034), (.86, .12, .0034)):
            if r_: L_ = vong_cat(gi, F_ + (T_ - F_) * t + [0, 0, .01], hd.chuan(d_ * [1, 1, 0] - v([0, 0, ng__]))); L_ = L_ + hd.chuan(L_ - L_.mean(0)) * 0 + (L_ - L_.mean(0)) / np.linalg.norm(L_ - L_.mean(0), axis=1, keepdims=True) * .002; m.day_('daygiay', L_, r_, vl_thung('#6e5a3c'), ten_cay='chan_' + b_)
    # lông thú trên vai
    def vung(P, N): x = abs(P[:, 0]); sau = np.clip((P[:, 1] - cy + .02) / .05, 0, 1); t = np.interp(x, [0, .06, .13, x0, x0 + .07], [ng - .01, ng - .005, ng - .03, ng - .075, ng - .09]) - .13 * sau; return ((P[:, 2] > t) & (P[:, 2] < nk + .012 + .03 * sau) & (x < x0 + .075) & (N[:, 2] > -.35)) * 1.
    Qf = moc_toc(n, vung, 2600, lambda P: .055 + .030 * np.clip((P[:, 1] - cy) / .06, 0, 1), lambda P, N: N * .55 + [0, 0, -.62], k=9, xoan=.12, cung=.7, day=.022, seed=5, nang=.35, tan=.30, xuong='than', tra=True)
    from scipy.spatial import cKDTree as kd_; ib = nhom_dinh('body'); me = n.luoi('tam', 'body'); Vn = np.empty(len(me.data.vertices) * 3, 'f4'); me.data.vertices.foreach_get('normal', Vn); Vp = np.empty(len(me.data.vertices) * 3, 'f4'); me.data.vertices.foreach_get('co', Vp); bpy.data.objects.remove(me); Qf = Qf + gaussian_n(Vp.reshape(-1, 3), Vn.reshape(-1, 3), Qf[:, 0])[:, None] * .038
    g_ = n.luoi('long_nen', 'body'); V = v(g_['goc']); import bmesh; bm = bmesh.new(); bm.from_mesh(g_.data); bm.verts.ensure_lookup_table(); w_ = vung(n.P[V] - [0, 0, .040], np.ones((len(V), 3))) * vung(n.P[V], np.ones((len(V), 3))) * (n.P[V][:, 2] < nk - .012); bmesh.ops.delete(bm, geom=[f_ for f_ in bm.faces if any(w_[x.index] == 0 for x in f_.verts)], context='FACES'); bm.to_mesh(g_.data); z = g_.modifiers.new('d', 'DISPLACE'); z.strength = .035; z.mid_level = 0; g_.data.materials.append(da_t)
    G_ = con(Qf, 26, .0080, .62, (.5, 1.15), .0026, 9); G_ = nan_da(n, G_); o = soi_toc('long', G_, .00013, vl=vl_soi2('#2c190d', .04, .5)); print('soi', len(G_))
    rau2(n, '#0d0704', .015, .062, 1700, 18); mu2(n, da, da_t, xg, .55)
    for t in n.cung: pass
    n.dang.__func__; [setattr(o_, 'matrix_basis', Matrix.Translation(n.Hd[x_]) @ n.Q[x_].to_matrix().to_4x4() @ Matrix.Translation(-n.H[x_]) @ M_) for o_, x_, M_ in n.cung]
    hb = {b_: (v(H['lowerarm_' + b_]), v(H['hand_' + b_])) for b_ in 'lr'}
    def vt(P, N):
        r = 0 * P[:, 0]
        for A_, B_ in hb.values(): d_ = B_ - A_; t = (P - A_) @ d_ / (d_ @ d_); e = np.linalg.norm(P - A_ - t[:, None] * d_, axis=1); r = np.maximum(r, (t > -.25) & (t < 1.15) & (e < .09))
        return r * 1.
    L_ = moc_toc(n, vt, 5000, .016, lambda P, N: N * .35 + np.c_[np.sign(P[:, 0]) * .8, 0 * P[:, 0], 0 * P[:, 0] - .7], k=5, xoan=.12, cung=.7, day=.004, seed=8, nang=.2, tan=.35, xuong='than', tra=True); soi_toc('longtay', nan_da(n, L_), .000028, vl=vl_soi2('#2a160b', 0, .4))
    return n

if __name__ == '__main__':
    s, w, bg = canh(); s.cycles.samples = 8; n = lam3(s, phe='#2b507c'); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    for o in bpy.data.objects:
        if o.type != 'MESH' or o.hide_render: continue
        e = o.evaluated_get(dg); m = e.to_mesh(); P = np.empty(len(m.vertices) * 3, 'f4'); m.vertices.foreach_get('co', P); P = P.reshape(-1, 3)
        if len(P): P = P @ v(e.matrix_world.to_3x3()).T + v(e.matrix_world.translation); print('VAT', o.name, len(P), len(o.data.vertices), P.min(0).round(3), P.max(0).round(3), [q.type for q in o.modifiers], o.parent.name if o.parent else '')
    print({k: [round(q, 3) for q in n.H[k]] for k in ('head', 'neck_01', 'upperarm_l', 'lowerarm_l', 'hand_l', 'middle_01_l', 'thigh_l', 'calf_l', 'foot_l', 'ball_l')}, n.moc)
    bpy.ops.wm.save_as_mainfile(filepath='/tmp/v3.blend')
    bg.inputs[0].default_value = (.8, .8, .8, 1); den((-1, -2, 2), 3, (1, 1, 1), .5); c = bpy.data.cameras.new('c'); O = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(O); s.camera = O; c.type = 'ORTHO'; c.ortho_scale = 2.2; s.render.resolution_x, s.render.resolution_y = 825, 1100
    for k, L_, r in (('t', (0, -5, 1), 0), ('b', (5, 0, 1), 90)): O.location = L_; O.rotation_euler = (math.pi / 2, 0, math.radians(r)); s.render.filepath = f'/tmp/v3_{k}.png'; bpy.ops.render.render(write_still=True)
