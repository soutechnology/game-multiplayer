"""Thử mặt người thật: chụp cận mặt và nửa người."""
from nguoi2 import *; import time
from khung_linh import canh, den, DEN
MAU = os.environ.get('MAU', '24'); t0 = time.time()
VACH2 = dict(gia=.34, co=.80, beo=.58, cao=.72, chung=dict(caucasian=.62, asian=.30, african=.08), can=.55,
    net={'nose/nose-hump-incr': .55, 'nose/nose-scale-horiz-incr': .30, 'nose/nose-width1-incr': .35, 'chin/chin-width-incr': .45, 'chin/chin-bones-incr': .45, 'cheek/*cheek-bones-incr': .45, 'eyebrows/eyebrows-trans-forward': .55, 'head/head-square': .45, 'neck/neck-scale-horiz-incr': .8, 'forehead/forehead-nubian-incr': .15, 'eyes/*eye-scale-decr': .15, 'torso/torso-scale-horiz-incr': .35, 'arms/*lowerarm-muscle-incr': .7, 'arms/*upperarm-muscle-incr': .5, 'arms/*upperarm-shoulder-muscle-incr': .5},
    mat={'browDown': 1.0, 'eyeSquint': .45, 'noseSneer': .45, 'mouthPress': .25, 'mouthFrown': .25, 'cheekSquint': .25})
def rau2(n, mau='#2a1810', bac=.06, dai_=.085, so=900, con_=16):
    M = n.moc; C = M['cam']; f = vung_rau(n, 1.05, .8, .0); dich = C + [0, -.004, -.10]
    def dai(P): return np.interp(abs(P[:, 0]), [0, .03, .05, .07], [1., .72, .36, .16]) * dai_ * np.clip((M['mieng'][2] + .03 - P[:, 2]) / .03, .28, 1)
    def ve(P, N): H = dich - P; H /= np.linalg.norm(H, axis=1, keepdims=True); mep = (P[:, 2] > M['mieng'][2] + .003)[:, None]; H = np.where(mep, np.c_[np.sign(P[:, 0]) * .9, 0 * P[:, 0] - .1, -.55 + 0 * P[:, 0]], H); return H * [.75, .8, 1.] + N * .28
    Q = moc_toc(n, f, so, dai, ve, k=12, xoan=.10, cung=.80, day=.004, seed=4, nang=.45, tan=.22, tra=True); return soi_dau(n, con(Q, con_, .0042, .45, (.55, 1.15), .0022, 5), .000085, vl_soi2(mau, bac))
def toc2(n, mau='#22140d', bac=.05, dai_=.10, so=1300, con_=14, tran=.055):
    f = vung_dau(n, tran); T = n.tam_dau
    def ve(P, N): return N * .25 + np.c_[P[:, 0] * 2.2, .75 + 0 * P[:, 0], -.55 + 0 * P[:, 0]]
    Q = moc_toc(n, f, so, dai_, ve, k=12, xoan=.06, cung=.92, day=.006, seed=2, nang=.40, tan=.10, tra=True); return soi_dau(n, con(Q, con_, .0050, .5, (.6, 1.1), .0018, 7), .000060, vl_soi2(mau, bac))
def anh_sang(s, bg):
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = .25; bg.inputs[0].default_value = (.42, .48, .56, 1); bg.inputs[1].default_value = .45
    den((-1.3, -1.0, 1.1), 3.6, (1, .87, .72), .10); den((1.5, 1.2, .8), 3.4, (.62, .78, 1), .12)
    for q, h_ in DEN: q.rotation_euler = (-h_).to_track_quat('-Z', 'Y').to_euler()
if __name__ == '__main__':
    s, w, bg = canh(); s.cycles.samples = int(MAU); s.cycles.max_bounces = 8; n = Nguoi('v', dau=1., tay=1., **VACH2); da2(n, 'middleage_lightskinned_male_diffuse2.png', .72, (1, .86, .74), .95, .35, .5); mat2(n, 'brown', 0, 0); may2(n, gian=1.); print('dau', time.time() - t0); rau2(n); toc2(n); print('toc', time.time() - t0); n.dang({'neck_01': (4, 0, 0)}); anh_sang(s, bg)
    # áo tạm che thân
    o = n.luoi('ao', 'body', P=None); V = v(o['goc']); import bmesh; b = bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); xoa = [f for f in b.faces if any(n.P[V[x.index], 2] > n.H['neck_01'].z - .01 for x in f.verts)]; bmesh.ops.delete(b, geom=xoa, context='FACES'); b.to_mesh(o.data); q = o.modifiers.new('d', 'DISPLACE'); q.strength = .012; N = Nut('vai', Roughness=.9, Base_Color=lin('#23364f')); o.data.materials.append(N.m)
    c = bpy.data.cameras.new('c'); O = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(O); s.camera = O; md = Vector(n.moc['mat']); c.lens = 85; s.render.resolution_percentage = 100
    for k, (g, xa, dz) in dict(a=(18, 1.15, -.03), b=(-35, 1.15, -.03)).items():
        if k not in os.environ.get('ANH', 'a b'): continue
        t = md + Vector((0, .03, dz)); a = math.radians(g); O.location = t + Vector((math.sin(a), -math.cos(a), .03)) * xa; O.rotation_euler = (t - O.location).to_track_quat('-Z', 'Y').to_euler(); s.render.resolution_x = s.render.resolution_y = int(os.environ.get('CO', '900')); s.render.filepath = f'/tmp/mt_{k}.png'; bpy.ops.render.render(write_still=True)
    print('xong', time.time() - t0)
