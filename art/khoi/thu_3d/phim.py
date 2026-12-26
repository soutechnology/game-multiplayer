"""Chụp khung phim: python phim.py <động tác> <bắt đầu> <bước> | thu"""
import sys,os,random; from dong import *
from PIL import Image
c,g=anhsang(960,720,8); [bpy.data.objects.remove(o) for o in list(s.objects) if o.type=='LIGHT']
def mt(ten,mau,r=1): m=bpy.data.materials.new(ten); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*mau,1); b.inputs['Roughness'].default_value=r; b.inputs['Specular IOR Level'].default_value=.1; return m
g.data.materials.clear(); g.data.materials.append(mt('co',(.10,.115,.05)))
b=s.world.node_tree.nodes['Background']; b.inputs[0].default_value=(.62,.72,.95,1); b.inputs[1].default_value=.62
def nang(goc,nl,mau,mem,bong=True): l=bpy.data.lights.new('n','SUN'); l.energy=nl; l.color=mau; l.angle=D(mem); l.use_shadow=bong; o=bpy.data.objects.new('n',l); s.collection.objects.link(o); o.rotation_euler=(-V(goc)).to_track_quat('-Z','Y').to_euler()
nang((1.0,1.1,1.7),3.4,(1,.90,.74),5); nang((-1.6,-.6,1.0),1.6,(1,.66,.38),10)
# cỏ, sỏi lặp theo đúng một sải chạy nên vòng chạy ghép liền
rd=random.Random(7); dat_=bpy.data.objects.new('dat_',None); s.collection.objects.link(dat_); L=SAI
g.parent=dat_; t=g.data.materials[0].node_tree; N=t.nodes.new; k=t.links.new; tc=N('ShaderNodeTexCoord'); xy=N('ShaderNodeSeparateXYZ'); k(tc.outputs['Object'],xy.inputs[0])  # nhiễu cuộn tròn theo x nên lặp đúng một sải
def pt(op,a,b=None):
    n=N('ShaderNodeMath'); n.operation=op
    for i,v in enumerate((a,b)):
        if v is None: continue
        if isinstance(v,(int,float)): n.inputs[i].default_value=v
        else: k(v,n.inputs[i])
    return n.outputs[0]
a_=pt('MULTIPLY',xy.outputs[0],TAU/L); cb=N('ShaderNodeCombineXYZ'); k(pt('MULTIPLY',pt('COSINE',a_),L/TAU),cb.inputs[0]); k(pt('MULTIPLY',pt('SINE',a_),L/TAU),cb.inputs[1]); k(xy.outputs[1],cb.inputs[2])
n1=N('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=5; n1.inputs['Detail'].default_value=9; n1.inputs['Roughness'].default_value=.68; k(cb.outputs[0],n1.inputs['Vector']); cr=N('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=.36; e[0].color=(.050,.064,.024,1); e[1].position=.66; e[1].color=(.150,.128,.066,1); q=e.new(.52); q.color=(.092,.105,.042,1); k(n1.outputs[0],cr.inputs[0]); k(cr.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color'])
da=mt('soi',(.24,.215,.185)); la=[mt(f'la{i}',m_) for i,m_ in enumerate(((.19,.24,.085),(.25,.27,.10),(.14,.19,.08)))]; dam=mt('dam',(.200,.165,.105))
goc=[]
for i in range(4):
    vs,fs=[],[]
    for _ in range(11):
        a=rd.uniform(0,TAU); r=rd.uniform(0,.014); h=rd.uniform(.022,.05); n=len(vs); px,py=r*C(a),r*S(a); w=.0035; e=rd.uniform(.4,1.1)*h; vs+=[(px-w*S(a),py+w*C(a),0),(px+w*S(a),py-w*C(a),0),(px+e*.4*C(a),py+e*.4*S(a),h*.7),(px+e*C(a),py+e*S(a),h)]; fs+=[(n,n+1,n+2),(n,n+2,n+3),(n+1,n+3,n+2)]
    d_=bpy.data.meshes.new('co'); d_.from_pydata(vs,[],fs); d_.materials.append(la[i%3]); goc.append(d_)
soi=[]
for i in range(3):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1); o=bpy.context.object
    for v in o.data.vertices: v.co*=rd.uniform(.82,1.12); 
    o.data.materials.append(da); soi.append(o.data); bpy.data.objects.remove(o)
cho=[]
for _ in range(80): cho.append(('co',rd.randrange(4),rd.uniform(0,L),rd.uniform(-2.6,1.3),rd.uniform(.7,1.4),rd.uniform(0,TAU)))
for _ in range(26): cho.append(('soi',rd.randrange(3),rd.uniform(0,L),rd.uniform(-2.6,1.3),rd.uniform(.007,.020),rd.uniform(0,TAU)))
for loai,i,x,y,k,a in cho:
    if abs(y)<.27: continue
    for j in range(-5,5):
        o=bpy.data.objects.new('v',goc[i] if loai=='co' else soi[i]); s.collection.objects.link(o); o.location=(x+j*L,y,0 if loai=='co' else k*.25); o.scale=(k,k,k if loai=='co' else k*.6); o.rotation_euler=(0,0,a); o.parent=dat_
def may(a):
    if a=='chay': nhin(c,(2.05,2.95,1.45),(.0,0,.225),98)
    else: nhin(c,(2.15+.10,2.95,1.45),(.0,0,.225) if a=='dung' else (.19,0,.235) if a=='vo' else (.03,0,.17),98 if a!='vo' else 80)
def chup(a,i):
    f,T=HAM[a]; t=i/60; dat(f(t),a=='nga',.15+1.6*mm((t-.6)/.35)); dat_.location.x=-(SAI*t/T_CHAY)%L if a=='chay' else 0; may(a); s.render.image_settings.file_format='JPEG'; s.render.image_settings.quality=95; s.render.filepath=LAM+f'/v/{a}_{i:03d}.jpg'; bpy.ops.render.render(write_still=True)
# Nền đứng yên chụp một lần; mỗi khung chỉ chụp ô có con thú và bóng rồi ghép vào
import numpy as np
from PIL import ImageFilter
from bpy_extras.object_utils import world_to_camera_view as wc
NANG=[V((1.0,1.1,1.7)),V((-1.6,-.6,1.0))]; W,H=960,720; an=[me]+[o for o in s.objects if o.name.startswith('nanh_')]
def khung_o():
    e=me.evaluated_get(bpy.context.evaluated_depsgraph_get()); m=e.data; n=len(m.vertices); p=np.empty(n*3,'f4'); m.vertices.foreach_get('co',p); p=p.reshape(-1,3)[::25]; M=np.array(me.matrix_world); p=p@M[:3,:3].T+M[:3,3]
    q=np.concatenate([p]+[p-np.outer(p[:,2]/v.z,np.array(v)) for v in NANG]); u=np.array([wc(s,c,V(x))[:2] for x in q]); x0,y0=u.min(0)*(W,H); x1,y1=u.max(0)*(W,H); k=34
    return max(0,int(x0)-k),max(0,int(y0)-k),min(W,int(x1)+k),min(H,int(y1)+k)
def nen(a):
    may(a); dat_.location.x=0
    for o in an: o.hide_render=True
    s.render.use_border=False; s.render.image_settings.file_format='PNG'; s.render.filepath=LAM+f'/v/nen_{a}.png'; bpy.ops.render.render(write_still=True)
    for o in an: o.hide_render=False
NEN={}
def chup_o(a,i,ra):
    f,T=HAM[a]; t=i/60; dat(f(t),a=='nga',.15+1.6*mm((t-.6)/.35)); dat_.location.x=0; may(a); bpy.context.view_layer.update(); x0,y0,x1,y1=khung_o()
    r=s.render; r.use_border=r.use_crop_to_border=True; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=x0/W,x1/W,y0/H,y1/H; r.image_settings.file_format='PNG'; r.filepath=ra+'.o.png'; bpy.ops.render.render(write_still=True)
    if a not in NEN: NEN[a]=Image.open(LAM+f'/v/nen_{a}.png').convert('RGB')
    h=Image.open(ra+'.o.png').convert('RGB'); v=Image.new('L',h.size,0); l=[0 if z else 12 for z in (x0==0,y1==H,x1==W,y0==0)]; v.paste(255,(l[0],l[1],h.width-l[2],h.height-l[3])); v=v.filter(ImageFilter.BoxBlur(9)); g_=NEN[a].copy(); g_.paste(h,(x0,H-y1),v); g_.save(ra+'.tam.jpg',quality=95); os.remove(ra+'.o.png'); os.rename(ra+'.tam.jpg',ra); return h.size
if sys.argv[1]=='nen':
    for a in ('dung','vo','nga'): nen(a)
elif sys.argv[1]=='phan':   # phan <k> <n>: chụp phần thứ k trong n phần
    s.render.threads_mode='FIXED'; s.render.threads=1; k,n=int(sys.argv[2]),int(sys.argv[3])
    ds=[(a,i) for a in ('chay','vo','nga','dung') for i in range(round(HAM[a][1]*60)+(a in('nga','vo')))]
    for a,i in ds[k::n]:
        ra=LAM+f'/v/{a}_{i:03d}.jpg'
        if os.path.exists(ra): continue
        if a=='chay': s.render.use_border=False; chup(a,i)
        else: chup_o(a,i,ra)
        print('KH',a,i,flush=True)
