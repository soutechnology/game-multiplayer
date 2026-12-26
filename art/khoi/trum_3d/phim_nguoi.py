"""Chụp phim trùm dáng người: python phim_nguoi.py <mô-đun> soi|nen|phan <k> <n>. Nền đứng yên chụp một lần, mỗi khung chỉ chụp ô có nhân vật."""
import sys,os,random,importlib,time; T0=time.time(); mo,viec=sys.argv[1:3]; doi=sys.argv[3:]; sys.argv=[mo]; B=importlib.import_module(mo); from nguoi import *
from PIL import Image,ImageFilter
from bpy_extras.object_utils import world_to_camera_view as wc
n=B.n; s=n.s; LAM=os.environ.get('LAM','.'); W,H=[int(x) for x in os.environ.get('CO','960,720').split(',')]; c,g=canh(s,W,H,8,(.10,.115,.05)); L=B.SAI
def mt(ten,mau): m=bpy.data.materials.new(ten); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*mau,1); b.inputs['Roughness'].default_value=1; b.inputs['Specular IOR Level'].default_value=.1; return m
rd=random.Random(7); dat_=bpy.data.objects.new('dat_',None); s.collection.objects.link(dat_); g.parent=dat_; t=g.data.materials[0].node_tree; N=t.nodes.new; k=t.links.new; tc=N('ShaderNodeTexCoord'); xy=N('ShaderNodeSeparateXYZ'); k(tc.outputs['Object'],xy.inputs[0])
def pt(op,a,b=None):
    q=N('ShaderNodeMath'); q.operation=op
    for i,v in enumerate((a,b)):
        if v is None: continue
        if isinstance(v,(int,float)): q.inputs[i].default_value=v
        else: k(v,q.inputs[i])
    return q.outputs[0]
a_=pt('MULTIPLY',xy.outputs[0],TAU/L); cb=N('ShaderNodeCombineXYZ'); k(pt('MULTIPLY',pt('COSINE',a_),L/TAU),cb.inputs[0]); k(pt('MULTIPLY',pt('SINE',a_),L/TAU),cb.inputs[1]); k(xy.outputs[1],cb.inputs[2])
n1=N('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=5; n1.inputs['Detail'].default_value=9; n1.inputs['Roughness'].default_value=.68; k(cb.outputs[0],n1.inputs['Vector']); cr=N('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=.36; e[0].color=(.050,.064,.024,1); e[1].position=.66; e[1].color=(.150,.128,.066,1); q=e.new(.52); q.color=(.092,.105,.042,1); k(n1.outputs[0],cr.inputs[0]); k(cr.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color'])
da=mt('soi',(.24,.215,.185)); la=[mt(f'la{i}',m_) for i,m_ in enumerate(((.19,.24,.085),(.25,.27,.10),(.14,.19,.08)))]; goc=[]; soi=[]
for i in range(4):
    vs,fs=[],[]
    for _ in range(11): a=rd.uniform(0,TAU); r=rd.uniform(0,.014); h=rd.uniform(.022,.05); j=len(vs); px,py=r*C(a),r*S(a); w=.0035; f_=rd.uniform(.4,1.1)*h; vs+=[(px-w*S(a),py+w*C(a),0),(px+w*S(a),py-w*C(a),0),(px+f_*.4*C(a),py+f_*.4*S(a),h*.7),(px+f_*C(a),py+f_*S(a),h)]; fs+=[(j,j+1,j+2),(j,j+2,j+3),(j+1,j+3,j+2)]
    d_=bpy.data.meshes.new('co'); d_.from_pydata(vs,[],fs); d_.materials.append(la[i%3]); goc.append(d_)
for i in range(3):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1); o=bpy.context.object
    for v in o.data.vertices: v.co*=rd.uniform(.82,1.12)
    o.data.materials.append(da); soi.append(o.data); bpy.data.objects.remove(o)
cho=[('co',rd.randrange(4),rd.uniform(0,L),rd.uniform(-2.2,7.5),rd.uniform(.9,1.7),rd.uniform(0,TAU)) for _ in range(170)]+[('soi',rd.randrange(3),rd.uniform(0,L),rd.uniform(-2.2,4.2),rd.uniform(.010,.028),rd.uniform(0,TAU)) for _ in range(34)]
for loai,i,x,y,k_,a in cho:
    if abs(y)<.40: continue
    for j in range(-16,9): o=bpy.data.objects.new('v',goc[i] if loai=='co' else soi[i]); s.collection.objects.link(o); o.location=(x+j*L,y,0 if loai=='co' else k_*.25); o.scale=(k_,k_,k_ if loai=='co' else k_*.6); o.rotation_euler=(0,0,a); o.parent=dat_
if viec!='nen':   # bản nhẹ để chụp nhanh, nhìn ở cỡ phim không khác
    m_=n.me.modifiers.new('nhe','DECIMATE'); m_.ratio=.35; bpy.context.view_layer.objects.active=n.me; bpy.ops.object.modifier_move_to_index(modifier='nhe',index=0); bpy.ops.object.modifier_apply(modifier='nhe')
    for x in bpy.data.images:
        if x.size[0]>2048: x.scale(2048,2048)
an=[n.me]+list(B.VAT)+list(getattr(B,'PHU',[])); NANG=[V((1.0,1.1,1.7))]; s.cycles.samples=6; s.cycles.denoising_quality='FAST'; s.cycles.denoising_prefilter='FAST'; [setattr(o.data,'use_shadow',False) for o in s.objects if o.type=='LIGHT' and o.data.energy<2]   # đèn viền không đổ bóng cho ô chụp nhỏ lại
MAY=dict(dung=((.02,0,.60),74),di=((.02,0,.545),66),danh=((.20,0,.55),64),nga=((-.36,-.10,.52),50))
MAY=getattr(B,'MAY',MAY); XA=getattr(B,'XA',3.35)
def may(a): d,cu=MAY[a]; nhin(c,(d[0]+XA*C(D(-42)),XA*S(D(-42)),1.75*XA/3.35),d,cu)
def dat_khung(a,i):
    f,T=B.HAM[a]; t=i/60; n.dat(f(t),B.CHAM.get(a)); sg=B.sang(a,t)
    for x in B.SANG: x.default_value=sg
    dat_.location.x=-(B.SAI*t/T)%L if a=='di' else 0; may(a); bpy.context.view_layer.update()
def khung_o():
    P=[]; dg=bpy.context.evaluated_depsgraph_get()
    for o in an: m=o.evaluated_get(dg).data; p=np.empty(len(m.vertices)*3,'f4'); m.vertices.foreach_get('co',p); P.append(p.reshape(-1,3)[::31])
    p=np.concatenate(P); q=np.concatenate([p]+[p-np.outer(p[:,2]/v.z,np.array(v)) for v in NANG]); u=np.array([wc(s,c,V(x))[:2] for x in q]); x0,y0=u.min(0)*(W,H); x1,y1=u.max(0)*(W,H); k=34; return max(0,int(x0)-k),max(0,int(y0)-k),min(W,int(x1)+k),min(H,int(y1)+k)
NEN={}; r=s.render
def chup(a,i,ra):
    dat_khung(a,i)
    if a=='di': r.use_border=False; r.image_settings.file_format='JPEG'; r.image_settings.quality=95; r.filepath=ra+'.tam.jpg'; bpy.ops.render.render(write_still=True); os.rename(ra+'.tam.jpg',ra); return
    x0,y0,x1,y1=khung_o(); r.use_border=r.use_crop_to_border=True; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=x0/W,x1/W,y0/H,y1/H; r.image_settings.file_format='PNG'; r.filepath=ra+'.o.png'; bpy.ops.render.render(write_still=True)
    if a not in NEN: NEN[a]=Image.open(LAM+f'/v/nen_{a}.png').convert('RGB')
    h=Image.open(ra+'.o.png').convert('RGB'); v=Image.new('L',h.size,0); l=[0 if z else 12 for z in (x0==0,y1==H,x1==W,y0==0)]; v.paste(255,(l[0],l[1],h.width-l[2],h.height-l[3])); v=v.filter(ImageFilter.BoxBlur(9)); g_=NEN[a].copy(); g_.paste(h,(x0,H-y1),v); g_.save(ra+'.tam.jpg',quality=95); os.remove(ra+'.o.png'); os.rename(ra+'.tam.jpg',ra)
if viec=='nen':
    for a in ('dung','danh','nga'):
        may(a)
        for o in an: o.hide_render=True
        r.image_settings.file_format='PNG'; r.filepath=LAM+f'/v/nen_{a}.png'; bpy.ops.render.render(write_still=True)
        for o in an: o.hide_render=False
else:
    if viec=='phan': r.threads_mode='FIXED'; r.threads=1; k,m=int(doi[0]),int(doi[1]); ds=[(a,i) for a in ('danh','di','nga','dung') for i in range(0,round(min(B.HAM[a][1],float(os.environ.get('DUNG','9')) if a=='dung' else 99)*60)+(a in('nga','danh')),2)][k::m]
    else: ds=[(x.split(':')[0],int(x.split(':')[1])) for x in doi]
    for a,i in ds:
        ra=LAM+f'/v/{a}_{i:03d}.jpg'
        if os.path.exists(ra): continue
        chup(a,i,ra); print('KH',a,i,round(time.time()-T0),flush=True)
