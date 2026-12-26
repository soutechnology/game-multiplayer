"""Blender 4.3 • Kỷ Nguyên Bá Chủ / Thương Nguyên. Run from this directory."""
import bpy as b, math as m, json, os
from math import pi, sin, cos
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=24
s.cycles.max_bounces=2
s.cycles.use_denoising=False
s.render.film_transparent=True
s.render.image_settings.color_mode='RGBA'
s.render.resolution_percentage=100
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.world=b.data.worlds.new('Sky')
s.world.color=(.36,.44,.57)
b.ops.object.camera_add(location=(0,0,12))
s.camera=b.context.object
s.camera.data.type='ORTHO'
for p,e,c in [((-4,5,6),850,(1,.84,.62)),((3,2,2),320,(.45,.93,1))]:
 b.ops.object.light_add(type='AREA', location=p)
 o=b.context.object;o.data.energy=e;o.data.color=c;o.data.shape='DISK';o.data.size=4
 o.rotation_euler=(-Vector(p)).to_track_quat('-Z','Y').to_euler()
mats={}
for k,h in zip('dwgbtijrsaf','102d39 763526 e99228 fff0bf 009a91 81fff1 346074 c9321d 7892a2 76b42e ff6308'.split()):
 mat=b.data.materials.new(k);mat.use_nodes=True
 node=mat.node_tree.nodes.get('Principled BSDF')
 col=tuple((int(h[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
 node.inputs['Base Color'].default_value=col
 if k in 'if':
  node.inputs['Emission Color'].default_value=col;node.inputs['Emission Strength'].default_value=2
 mats[k]=mat
def shape(k,x,y,z,u,v,h=.1,a=0,kind='box',bevel=.045):
 if kind=='box':b.ops.mesh.primitive_cube_add()
 elif kind=='ring':b.ops.mesh.primitive_torus_add(major_radius=.86,minor_radius=.14,major_segments=40,minor_segments=8)
 else:b.ops.mesh.primitive_ico_sphere_add(subdivisions=int(kind))
 o=b.context.object;o.location=(x,y,z);o.scale=(u,v,h);o.data.materials.append(mats[k])
 if kind=='box':
  b.ops.object.transform_apply(location=False,rotation=False,scale=True)
  mod=o.modifiers.new('Carved edge','BEVEL');mod.width=bevel;mod.segments=3
 o.rotation_euler.z=a
 return o
def gem(k,x,y,z,u,v,a=0,n=1):return shape(k,x,y,z,u,v,min(u,v)*.86,a,str(n))
def ring(k,r,z=0,x=0,y=0):shape(k,x,y,z,r,r,r,kind='ring')
def line(k,x,y,X,Y,z=.2,w=.05):shape(k,(x+X)/2,(y+Y)/2,z,m.hypot(X-x,Y-y)/2+w,w,w,m.atan2(Y-y,X-x))
def rays(k,N,r,R,z=.2,w=.04,offset=0):
 for j in range(N):
  a=j*2*pi/N+offset;line(k,r*cos(a),r*sin(a),R*cos(a),R*sin(a),z,w)
def clear():
 for o in list(s.objects):
  if o.type=='MESH':b.data.objects.remove(o,do_unlink=True)
def render(name,w,h,scale):
 s.camera.data.ortho_scale=scale
 s.render.resolution_x=w;s.render.resolution_y=h
 s.render.filepath=os.path.abspath('out/'+name+'.png')
 b.ops.render.render(write_still=True)
def badge(k='t'):
 gem('d',0,0,0,.76,.76,0,2);ring('g',.72,.43);gem(k,0,0,.54,.58,.58,0,2)
def spear(a,z):
 x,y=sin(a),cos(a)
 line('w',-.7*x,-.7*y,.62*x,.62*y,z,.075)
 gem('b',.51*x,.51*y,z+.06,.21,.39,-a)
 for r in (.18,.28):line('g',r*x-.09*y,r*y+.09*x,r*x+.09*y,r*y-.09*x,z+.1,.04)
def rocks(k):
 for x,y,u,a in [(0,.24,.5,.2),(-.33,-.22,.44,-.2),(.35,-.32,.41,.4)]:gem(k,x,y,-y,u,u*.86,a)
def leaf(k,x,y,a,z=.3):
 gem(k,x,y,z,.25,.53,a,2)
 line('b',x+.38*sin(a),y-.38*cos(a),x-.18*sin(a),y+.18*cos(a),z+.19,.021)
def icon(i):
 if i==0:
  leaf('a',.2,.41,-1)
  for x,y in [(-.34,.06),(.32,.02),(0,-.32)]:
   gem('r',x,y,-y,.41,.4,0,2);gem('g',x-.1,y+.12,.34-y,.09,.08)
 elif i==1:
  for x,y in [(-.2,.18),(.21,-.18),(0,0)]:
   z=.5 if x==0 else 0
   shape('w',x,y,z,.72,.19,.18,.68,bevel=.1)
   gem('g',x-.51,y-.4,z+.13,.18,.19,0,2);gem('w',x-.51,y-.4,z+.26,.09,.09)
  line('b',-.17,.23,.17,-.23,.73,.07)
 elif i in (2,3,35):
  rocks('s' if i==2 else 'd' if i==3 else 'w')
  if i==3:
   for x in [-.4,.1,.45]:gem('f',x,.36,.6,.1,.27,-.4)
  if i==35:gem('g',.45,.55,0,.23,.27)
 elif i==4:
  for j in (-1,1,0):gem('i' if j==0 else 't',j*.4,0,.2-abs(j)*.25,.32,.83 if not j else .61,-j*.58)
  gem('b',-.22,-.43,.5,.36,.24)
 elif i in (5,19,21,29,30,31,38,40,50):
  badge({29:'g',30:'r',31:'j',38:'w',50:'a'}.get(i,'t'))
  if i==5:
   for j in range(24):
    a=j*.31;r=.02*j;gem('i',r*cos(a),r*sin(a),1.06,.079,.079)
  elif i==19:
   for y in (-.23,.15):
    for d in (-1,1):line('b',0,y+.24,d*.35,y,1,.08)
  elif i==30:leaf('g',0,0,-.6,1)
  elif i==40:ring('b',.32,1,-.16);ring('g',.32,1.1,.16)
  else:
   rays('i' if i==31 else 'b',{21:5,29:10,31:6,38:8,50:6}[i],.12,.48,1,.052)
   gem('r' if i==38 else 'g',0,0,1.1,.23,.24,0,2)
 elif i in (6,32,48):
  if i==32:rocks('j')
  if i==48:gem('w',0,-.47,0,.56,.33)
  for d in [-1,1]:gem('f' if i==48 else 'g',d*.12,d*.31,.7,.24,.54,-.58)
  gem('b',0,0,.95,.26,.12)
 elif i in (7,13,42,43,44,47):
  if i in (7,13,44):spear(-.78,0)
  if i in (13,42):badge('r' if i==13 else 'j')
  if i==47:ring('g',.52,0,0,-.23)
  spear(.78 if i!=43 else .22,1.2)
  if i==44:line('t',-.6,-.46,.6,-.46,1.5,.1)
 elif i in (8,23,25):
  if i==8:badge('j');gem('b',0,0,1,.25,.49)
  else:
   ring('g',.46,0,0,.29)
   shape('w',0,-.2,.2,.68,.43,.19,bevel=.11)
   for x in (-.51,.51):shape('g',x,-.2,.4,.065,.4)
   gem('d' if i==23 else 't',0,-.2,.52,.19,.27)
 elif i in (9,10,12,49):
  for j in range(3):
   d=-1 if i==10 else 1
   x=d*(.55-j*.18);y=.41-j*.38
   line(['b','g','t','s'][[9,10,12,49].index(i)],x,y,x-d*.72,y-.2,.2,.095)
  if i==49:leaf('b',.27,-.1,-.7,.6)
  else:
   for d in (-1,1):line('g' if i==9 else 't',.68 if i!=10 else -.68,.05,.26 if i!=10 else -.26,d*.46,.5,.1)
   if i==12:spear(.4,.78)
 elif i in (11,17,39,45):
  ring('w',.77);ring('g',.61,.1)
  if i==11:gem('b',0,0,.1,.6,.35);gem('t',0,0,.33,.28,.28,0,2);gem('d',0,0,.59,.11,.18)
  if i==17:rays('b',8,.49,.78,.2,.1);ring('t',.33,.24)
  if i==39:gem('r',0,0,.2,.2,.65,-.64);gem('b',0,0,.34,.56,.14,-.64)
  if i==45:
   for x in (-.39,0,.39):line('b',x,-.5,x,.5);line('g',-.5,x,.5,x)
 elif i in (14,15,16,20):
  shape('b',0,0,0,.69,.51)
  if i==14:
   for j in (-1,0,1):line('t',.39*j,-.46,.39*j+.13,.46,.13,.05)
   gem('r',.25,.17,.25,.18,.19)
  if i==15:line('t',-.4,0,-.1,-.24);line('t',-.1,-.24,.43,.31)
  if i==16:
   for d in (-1,1):line('w',d*.61,.4,0,-.09)
   gem('r',0,-.11,.42,.2,.21,0,2)
  if i==20:
   for d in (-1,1):line('w',d*.39,-.55,-d*.39,.55)
   gem('g',0,-.31,.32,.35,.23)
 elif i in (18,22,26,51):
  if i in (22,26):line('w',-.55,.55,.55,-.55,0,.12)
  line('w',-.55,-.55,.48,.48,.25,.115)
  if i!=26:shape('s',.29,.29,.42,.5,.21,.19,-.78,bevel=.13);line('g',.15,.15,.43,.43,.64,.08)
  if i==51:line('g',-.6,-.54,.64,-.54,.6,.14)
 elif i in (24,27):
  for d in (-1,1):
   gem('b',d*.47,.3,0,.23,.58,-d*.55)
   gem('r' if i==24 else 'i',d*.25,0,.58,.15,.11,d*.32)
  gem('d' if i==24 else 't',0,-.07,.12,.65,.68,0,2);gem('g',0,-.38,.59,.14,.23)
 elif i==28:leaf('a',-.3,.06,.78);leaf('t',.24,.28,-.56);line('g',0,-.66,0,.16)
 elif i in (33,34,36,37):
  rocks('s' if i==36 else 'j')
  for j in (-1,0,1):gem('g' if i==37 else 'i',j*.42,-.52,.64,.1,.28,.48 if i!=34 else 0)
  if i==33:line('t',-.72,-.49,.72,-.49,.78,.08)
  if i==34:rays('b',6,0,.48,.8)
 elif i==41:line('w',-.43,-.78,-.43,.76,0,.07);shape('b',.09,.35,.12,.52,.32,.06,-.14)
 elif i==46:
  for j in range(12):
   a=j*pi/12;line('w',-.55*cos(a),.62*sin(a)-.14,-.55*cos(a+pi/12),.62*sin(a+pi/12)-.14,.1,.073)
  line('b',-.55,-.14,.55,-.14);spear(0,.34)
 else:raise ValueError(i)
KEYS=['icon_luong', 'icon_go', 'icon_da', 'icon_quang', 'icon_muoi_co', 'icon_diem_trieu', 'icon_suc_ben', 'icon_tan_cong', 'icon_phong_thu', 'icon_toc_do', 'icon_hoi_quan', 'icon_do_tham', 'icon_hanh_quan', 'icon_ban_do', 'icon_lien_minh', 'icon_nhiem_vu', 'icon_thu', 'icon_cai_dat', 'icon_xay_dung', 'icon_nang_cap', 'icon_thoi_gian', 'icon_kinh_nghiem', 'icon_tho_xay', 'icon_khoa', 'icon_trum', 'icon_kho_do', 'icon_dong', 'icon_tro_choi', 'icon_mua_xuan', 'icon_mua_ha', 'icon_mua_thu', 'icon_mua_dong', 'icon_tt_giong_set', 'icon_tt_lu_tuyet_tan', 'icon_tt_ret_muon', 'icon_tt_sat_lo', 'icon_tt_mua_dam', 'icon_benh', 'icon_kham_pha', 'icon_hiep_dinh', 'icon_giao_thuong', 'icon_dau_hang', 'icon_vai_vach_da', 'icon_vai_sao_vot', 'icon_vai_loi_bun', 'icon_vai_bay_ho', 'icon_vai_cung_bup', 'icon_vai_lao_day', 'icon_vai_quang_lua', 'icon_vai_cuoi_gio', 'icon_vai_cuoi_mai', 'icon_vai_keo_luy']
data=json.load(open('../../assets/danh-muc.json'))
for i,key in enumerate(KEYS):
 v=data['hinh'][key]
 clear();icon(i)
 w,h=v['rong'],v['cao']
 render(key,2*w,2*h,2.08*max(w,h)/min(w,h))
for key,v in data['ui'].items():
 clear()
 w,h=v['rong'],v['cao']
 k={'ui_nut':'t','ui_nut_phu':'w','ui_nut_khoa':'j','ui_khung':'b','ui_khung_toi':'d','ui_thanh_nen':'d','ui_thanh':'t'}[key]
 for z,col,pad in [(0,'d',1),(.09,'s' if k in 'dj' else 'g',3),(.18,k,5)]:
  shape(col,0,0,z,(w/2-pad)/40,(h/2-pad)/40,.09,bevel=.085)
 if h>=64:
  for d in (-1,1):
   for y in ([-1,1] if h==160 else [0]):
    x=d*1.65;Y=y*1.65
    shape('d',x,Y,.28,.16,.16,.06,pi/4)
    gem('s' if k=='j' else 'g',x,Y,.37,.14,.2)
    if y:
     line('g',x,Y,x-d*.25,Y,.3,.028);line('g',x,Y,x,Y-y*.25,.3,.028)
 render(key,2*w,2*h,4)
def effect(key,t):
 power=sin(pi*t)**.65
 k='i' if key in ('trieu','hoi_phuc') else 'f'
 for j in range(14):
  a=j*2*pi/14+.22*sin(j*4)+t*.47
  r=(.18+.7*t)*(.73+.23*sin(j*7))
  x,y=r*cos(a),r*sin(a)
  if key in ('hoi_phuc','nang_cap'):x=.64*cos(a);y=-.9+1.8*t+.18*sin(7*j)
  gem(k if j%3 else 'b',x,y,.35,.028*power,.088*power,a-pi/2 if key in ('trieu','chem') else 0)
 if key=='trieu':
  for j in range(3):
   r=.12+.75*t-.12*j
   if r>.03:
    o=b.context.object
    shape('i' if j==0 else 't',0,0,0,r,.57*r,r*power,kind='ring')
    b.context.object.scale.x*=power**.24;b.context.object.scale.y*=power**.24
 elif key=='chem':
  for j in range(24):
   a=t*4+j*.105-2.8
   gem('b' if j>17 else 'f',.78*cos(a),.62*sin(a),.1,.008+.086*power*j/24,.095*power,a)
 elif key=='hoi_phuc':
  for d in (-1,1):leaf('a' if d==1 else 't',d*.21,-.54+t,-d*.76)
 else:
  for j in range(2):
   y=t*1.2-.78+.36*j
   for d in (-1,1):line('b' if j else 'g',0,y+.26,.37*d,y,.12,.084*power)
for key in ['trieu','chem','hoi_phuc','nang_cap']:
 for n in range(12):
  clear();effect(key,(n+.5)/12)
  render('%s_%02d'%(key,n),192,192,2.4)
