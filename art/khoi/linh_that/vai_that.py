"""Vải thật: may rộng theo người rồi cho rơi, nhăn bằng mô phỏng vải của Blender trong lúc người chuyển từ thế nghỉ sang thế đánh."""
from tay_thu import *
def luoi_diem(P, F, ten='vai'): me = bpy.data.meshes.new(ten); me.from_pydata(P.tolist(), [], [list(map(int, q)) for q in F]); me.polygons.foreach_set('use_smooth', [True] * len(F)); me.update(); o = bpy.data.objects.new(ten, me); bpy.context.collection.objects.link(o); return o
def manh(n, nhom, loc, min_=1):
    """Cắt một mảnh từ lưới áo có sẵn của MakeHuman. loc(P, W): giữ đỉnh nào. Trả về vật đã chia nhỏ, có gắn xương."""
    F = [q for q in goc()['F'][nhom]]; I = {k: i for i, k in enumerate(n.ten_x)}; giu = loc(n.P, n.W, I); F = [q for q in F if all(giu[x[0]] for x in q)]; return n.luoi('vai', mat=F)
def ap(o, ten=None):
    """Áp các biến đổi hình của vật rồi trả lưới."""
    dg = bpy.context.evaluated_depsgraph_get(); return bpy.data.meshes.new_from_object(o.evaluated_get(dg))
def dung_san(n, F0=1, F1=26):
    """Ghi khoá: khung F0 thế nghỉ, F1 thế hiện tại."""
    pb = n.arm.pose.bones; cuoi = {b.name: b.matrix_basis.copy() for b in pb}
    for b in pb:
        for f, M in ((F0, Matrix()), (F1, cuoi[b.name])): b.matrix_basis = M; [b.keyframe_insert(k, frame=f) for k in ('location', 'rotation_quaternion')]
    return cuoi
def than_cham(n):
    """Thân dùng để vải va vào: không chia nhỏ, không hiện khi chụp."""
    o = n.luoi('cham', 'body'); m = o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = .004; o.collision.thickness_inner = .02; o.collision.cloth_friction = 12; o.hide_render = True; return o
def vai(o, ghim=None, kl=.22, cang=14, be=.35, rong=.0, no=0.):
    """Bật mô phỏng. ghim: hàm(P)→0..1 giữ chặt theo người. rong: may dư (tỉ lệ)."""
    P = np.empty(len(o.data.vertices) * 3, 'f4'); o.data.vertices.foreach_get('co', P); P = P.reshape(-1, 3); m = o.modifiers.new('vai', 'CLOTH'); s = m.settings; s.quality = 6; s.mass = kl; s.tension_stiffness = s.compression_stiffness = cang; s.shear_stiffness = cang * .35; s.bending_stiffness = be; s.air_damping = 1.2; s.tension_damping = s.compression_damping = 6; m.collision_settings.collision_quality = 3; m.collision_settings.distance_min = .004; m.collision_settings.use_self_collision = False; s.shrink_min = -rong
    if no: s.use_pressure = True; s.uniform_pressure_force = no
    if ghim is not None:
        w = ghim(P); g = o.vertex_groups.new(name='ghim'); [g.add([int(i)], float(x), 'REPLACE') for i, x in enumerate(w) if x > .001]; s.vertex_group_mass = 'ghim'
    return m
def chia(o, lan=1):
    """Chia nhỏ lưới vải trước khi mô phỏng, giữ trọng số xương."""
    q = o.modifiers.new('chia', 'SUBSURF'); q.levels = q.render_levels = lan; bpy.context.view_layer.objects.active = o; 
    with bpy.context.temp_override(object=o, active_object=o): bpy.ops.object.modifier_move_to_index(modifier='chia', index=0); bpy.ops.object.modifier_apply(modifier='chia')
def phong(o, f):
    """Nới vải ra ngoài theo pháp tuyến, f(P) mét."""
    me = o.data; k = len(me.vertices); P = np.empty(k * 3, 'f4'); N = np.empty(k * 3, 'f4'); me.vertices.foreach_get('co', P); me.vertices.foreach_get('normal', N); P = P.reshape(-1, 3); N = N.reshape(-1, 3); me.vertices.foreach_set('co', (P + N * f(P)[:, None]).astype('f4').ravel()); me.update()
def chay(s, n, ds, F1=26, het=52):
    t0 = time.time(); s.frame_start = 1; s.frame_end = het
    for o in ds: o.modifiers['vai'].point_cache.frame_end = het
    for f in range(1, het + 1): s.frame_set(f)
    print('mo phong', round(time.time() - t0, 1), 's'); R = []
    for o in ds: me = ap(o); q = bpy.data.objects.new(o.name, me); bpy.context.collection.objects.link(q); q.data.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); R.append(q); o.hide_render = True
    return R
if __name__ == '__main__':
    s, w, bg = canh(); s.cycles.samples = int(MAU); n = Nguoi2('v', dau=1., tay=1., **VACH2); da2(n, 'middleage_lightskinned_male_diffuse2.png', .72, (1, .86, .74), .95, .35, .5); mat2(n); H = n.H; ng = H['upperarm_l'].z; ho = H['thigh_l'].z; go = H['calf_l'].z; anh_sang(s, bg)
    for t in ('helper-tights', 'helper-skirt'): i = nhom_dinh(t); print(t, n.P[i].min(0).round(2), n.P[i].max(0).round(2))
    eo = ho + .12; tay_ = lambda W, I: W[:, [i for k, i in I.items() if k.startswith(('lowerarm', 'hand'))]].sum(1)
    a = manh(n, 'helper-tights', lambda P, W, I: (P[:, 2] > eo - .05) & (tay_(W, I) < .35) & (P[:, 2] < H['neck_01'].z + .03)); b = manh(n, 'helper-skirt', lambda P, W, I: (P[:, 2] > go + .10) & (P[:, 2] < eo + .06)); q = manh(n, 'helper-tights', lambda P, W, I: (P[:, 2] < eo) & (P[:, 2] > .10) & (tay_(W, I) < .01))
    for o in (a, b, q): chia(o, 2 if o is not b else 3)
    phong(a, lambda P: .012 + .022 * np.clip((abs(P[:, 0]) - .17) / .06, 0, 1)); phong(b, lambda P: .010 + 0 * P[:, 0]); phong(q, lambda P: .010 + .016 * np.clip((ho - P[:, 2]) / .2, 0, 1)); cham = than_cham(n)
    hd.the(n, {'pelvis': (2, 0, -10), 'spine_02': (3, 0, -6)}, dict(l=((.20, -.26, 0), (.2, -1, 0)), r=((-.20, .22, 0), (-.3, -1, 0))), dict(r=dict(p=(-.42, -.10, ng + .30), d=(-.3, .5, .8), ban=(.3, -.6, .6), cam=(.4, -.9, 0), khuyu=(-1, -.1, -.4)), l=dict(p=(.40, -.42, ng - .16), d=(-.1, .06, 1), ban=(-.2, -1, .1), cam=(-1, 0, 0), khuyu=(.7, .5, -.8))), (0, 0, -.06))
    dung_san(n); vai(a, lambda P: np.maximum(np.clip((eo - .01 - P[:, 2]) / .03, 0, 1), np.clip((P[:, 2] - H['neck_01'].z - .005) / .02, 0, .8)), rong=.05); vai(b, lambda P: np.clip((P[:, 2] - eo + .02) / .03, 0, 1), rong=.02); vai(q, lambda P: np.maximum(np.clip((P[:, 2] - eo + .05) / .03, 0, 1), np.clip((.14 - P[:, 2]) / .02, 0, 1)), rong=.06); print([len(o.data.vertices) for o in (a, b, q)])
    R = chay(s, n, [a, b, q]); 
    for o, mau in zip(R, ('#2c4a73', '#2c4a73', '#4a4034')): N = Nut('vai', Roughness=.92, Base_Color=lin(mau)); p = N.nut('TexCoord', 3); N.dat('Normal', N.go(N.on(p, 400, 3), .3, .0008)); o.data.materials.clear(); o.data.materials.append(N.m); m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = 1
    c = bpy.data.cameras.new('c'); O = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(O); s.camera = O; c.lens = 70
    for k, g in enumerate((15, -50)): t = Vector((0, 0, .95)); g = math.radians(g); O.location = t + Vector((math.sin(g), -math.cos(g), 0)) * 4.6; O.rotation_euler = (t - O.location).to_track_quat('-Z', 'Y').to_euler(); s.render.resolution_x, s.render.resolution_y = 750, 1000; s.render.filepath = f'/tmp/vt_{k}.png'; bpy.ops.render.render(write_still=True)
    print('xong', time.time() - t0)
