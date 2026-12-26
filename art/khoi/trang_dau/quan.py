"""python quan.py <rộng> <mẫu> : đoàn quân cờ đỏ trên đáy biển vừa cạn. Ra ct.png, ct_xa.png, ct_co.png trong thư mục TAM.
Trong TAM cần có sẵn năm tệp quân lưu từ xuat_quan.py: cung_bup, lao_day, quang_lua, sao_vot, vach_da (.blend)"""
import os; TAM=os.environ.get("TAM","/tmp/trang_dau"); os.makedirs(TAM,exist_ok=True)
import bpy,sys,math,numpy as np
from mathutils import Vector,Matrix
W,MAU=int(sys.argv[1]),int(sys.argv[2]); R=np.random.RandomState(4)
bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene
hx=lambda q:np.where((c:=np.array([int(q[i:i+2],16) for i in (1,3,5)])/255)<=.04045,c/12.92,((c+.055)/1.055)**2.4)
class V_:
    def __init__(o,ten,**k): o.m=bpy.data.materials.new(ten); o.m.use_nodes=True; o.t=o.m.node_tree; o.b=o.t.nodes['Principled BSDF']; [o.dat(a.replace('_',' '),x) for a,x in k.items()]
    def noi(o,x,i):
        if isinstance(x,bpy.types.NodeSocket): o.t.links.new(x,i)
        else: i.default_value=(*hx(x),1) if isinstance(x,str) else x
    def dat(o,a,x): o.noi(x,o.b.inputs[a]); return o
    def n(o,l,ra=0,v=None,**k): q=o.t.nodes.new('ShaderNode'+l); [setattr(q,a,b) for a,b in k.items()]; [o.noi(x,q.inputs[a]) for a,x in (v or {}).items()]; return q.outputs[ra]
    def P(o,k=(1,1,1)): return o.n('Mapping',0,{0:o.n('NewGeometry','Position'),3:k})
    def on(o,c,d=6,k=(1,1,1)): return o.n('TexNoise',0,{0:o.P(k),2:c,3:d})
    def ti(o,x,a,b,c=0.,d=1.): return o.n('MapRange',0,{0:x,1:a,2:b,3:c,4:d})
    def tron(o,f,a,b):
        q=o.t.nodes.new('ShaderNodeMix'); q.data_type='RGBA'; [o.noi(x,q.inputs[i]) for i,x in ((0,f),(6,a),(7,b))]; return q.outputs[2]
    def go(o,h,m,d): return o.n('Bump',0,{'Height':h,'Strength':m,'Distance':d})
def luoi(P,F,m,muot=True):
    me=bpy.data.meshes.new('l'); me.from_pydata(np.asarray(P,float).tolist(),[],[list(map(int,f)) for f in F]); me.polygons.foreach_set('use_smooth',[muot]*len(me.polygons)); me.materials.append(m); o=bpy.data.objects.new('l',me); s.collection.objects.link(o); return o
def ong(L,r,m,k=10):
    L=np.array(L,float); q=len(L); T=np.gradient(L,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); u=np.cross(T,[.31,.9,.2]); u/=np.linalg.norm(u,axis=1,keepdims=True); w=np.cross(T,u); a=np.linspace(0,2*np.pi,k,endpoint=False); r=np.broadcast_to(r,q); P=(L[:,None]+r[:,None,None]*(np.cos(a)[None,:,None]*u[:,None]+np.sin(a)[None,:,None]*w[:,None])).reshape(-1,3); i=np.arange(q-1)[:,None]*k; j=np.arange(k)[None]; e=(j+1)%k; return luoi(P,np.stack([i+j,i+e,i+k+e,i+k+j],-1).reshape(-1,4),m)
# cát ướt, vũng nước soi trời
v=V_('cat'); a=v.on(.22,8,(1,.45,1)); b=v.on(3.,7); nuoc=v.ti(a,.50,.53); c=v.tron(v.ti(b,.35,.65),'#e0a765','#a8693c'); c=v.tron(v.ti(a,.44,.50,0,1),c,'#7a4a30'); v.dat('Base Color',v.tron(nuoc,c,'#2f6f86')).dat('Roughness',v.ti(nuoc,0,1,.85,.03)).dat('Normal',v.go(v.n('Math',0,{0:v.n('Math',0,{0:b,1:v.ti(nuoc,0,1,1,0)},operation='MULTIPLY'),1:v.ti(a,.4,.53,.6,0)},operation='ADD'),.7,.16))
bpy.ops.mesh.primitive_plane_add(size=900,location=(0,300,0)); bpy.context.object.data.materials.append(v.m)
# sườn cá voi
x=V_('xuong',Roughness=.6); g=x.on(.5,8); x.dat('Base Color',x.tron(x.ti(g,.4,.65),'#f3dfb8','#a97f52')).dat('Normal',x.go(g,.6,.1))
for i in range(8):
    y=26+i*3.6; h=9.5-abs(i-3)*.7
    for sx in (-1,1):
        t=np.linspace(0,1,40); L=np.c_[sx*(6.8*np.sin(t*2.35+.22)+0*t)+1.5,y+t*1.5,h*(1-np.cos(t*2.3))/1.67-.3]; ong(L,.42*(1-t*.82)+.02,x.m,14)
# trụ đá, vách xa
d=V_('da',Roughness=.8); g=d.on(.16,10,(1,1,.5)); z_=d.n('SeparateXYZ',2,{0:d.n('NewGeometry','Position')}); d.dat('Base Color',d.tron(d.ti(g,.38,.62),'#c98a62','#6d4a56')).dat('Normal',d.go(g,1.,1.2))
def tru(x0,y0,r,h,seed):
    q=np.random.RandomState(seed); nz,na=26,34; ph=q.uniform(0,6.3,5); P=[]
    for i in range(nz):
        t=i/(nz-1)
        for j in range(na): a=j/na*2*np.pi; rr=r*(1.15-.35*t+.30*max(0,t-.72)*2)*(1+.12*np.sin(2*a+ph[0]+t*2)+.09*np.sin(5*a+ph[1]-t*5)+.05*np.sin(9*a+ph[2]+t*11)+.05*np.sin(t*26+ph[3]))*(1 if t<.97 else .4); P.append([x0+rr*np.cos(a),y0+rr*np.sin(a),h*t-.5])
    i=np.arange(nz-1)[:,None]*na; j=np.arange(na)[None]; e=(j+1)%na; luoi(P,np.stack([i+j,i+e,i+na+e,i+na+j],-1).reshape(-1,4),d.m)
for k,(a_,b_,r_,h_) in enumerate(((-34,78,6,30),(-22,96,4.5,22),(-52,92,9,42),(36,84,6,28),(50,100,10,44),(25,112,4,20),(70,140,14,52),(-78,150,16,56),(8,170,9,26),(-14,190,12,32))): tru(a_,b_,r_,h_,k)
# lều da
def leu(x0,y0,k,seed):
    q=np.random.RandomState(seed); na,nz=26,14; m=V_('leu',Roughness=.85); z=m.n('SeparateXYZ',2,{0:m.n('NewGeometry','Position')}); g=m.on(1.2,7); c=m.tron(m.ti(g,.35,.65),'#f0cf96','#c08f58'); H=4.6*k
    for z0,z1,cc in ((.30,.38,'#c2261c'),(.41,.43,'#c2261c'),(.80,1.05,'#6b3a22')): c=m.tron(m.n('Math',0,{0:m.n('Math',0,{0:z,1:H*z0},operation='GREATER_THAN'),1:m.n('Math',0,{0:z,1:H*z1},operation='LESS_THAN')},operation='MULTIPLY'),c,cc)
    m.dat('Base Color',c).dat('Normal',m.go(g,.5,.1)); P=[]
    for i in range(nz):
        t=i/(nz-1)
        for j in range(na): a=j/na*2*np.pi; r=2.1*k*(1-t*.93)*(1+.035*np.sin(9*a)*(1-t)); P.append([x0+r*np.cos(a),y0+r*np.sin(a),H*t*(1-.04*np.sin(9*a)*(1-t))])
    i=np.arange(nz-1)[:,None]*na; j=np.arange(na)[None]; e=(j+1)%na; luoi(P,np.stack([i+j,i+e,i+na+e,i+na+j],-1).reshape(-1,4),m.m)
    for j in range(5): a=j*1.257+q.uniform(0,1); ong([[x0+.5*k*np.cos(a),y0+.5*k*np.sin(a),H*.8],[x0-.45*k*np.cos(a),y0-.45*k*np.sin(a),H*1.18]],.055*k,go_.m,6)
go_=V_('go',Roughness=.7); go_.dat('Base Color','#6b4226')
for k,(a_,b_,q_) in enumerate(((-6.4,12.5,1.),(-11.5,17,1.1),(-17,25,1.2),(8.2,13.5,1.05),(13.5,19,1.15),(20,27,1.3),(-9,30,1.),(11,34,1.1),(-26,36,1.3),(29,40,1.4))): leu(a_,b_,q_,k)
# cờ phe
CO=[]
def co(x0,y0,h,seed):
    q=np.random.RandomState(seed); ong([[x0,y0,0],[x0,y0,h]],.045,go_.m,8); u,w=np.meshgrid(np.linspace(0,1,24),np.linspace(0,1,14)); L=1.7+q.uniform(0,.8); B=.95; p=q.uniform(0,6); hh=B*(1-.62*u); P=np.stack([x0+L*u,y0+.20*np.sin(u*7+p)*u,h-.12-(B-hh)/2-hh*w+.10*np.sin(u*6+p)*u-.12*u*u],-1).reshape(-1,3); i=np.arange(24*14).reshape(14,24); o=luoi(P,np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4),vc.m); at=o.data.attributes.new('u','FLOAT','POINT'); at.data.foreach_set('value',np.tile(np.linspace(0,1,24),14).astype('f4')); CO.append(o)
vc=V_('co',Roughness=.7,Subsurface_Weight=.2); vc.dat('Base Color','#b81810'); vc.dat('Emission Color','#ff3a1a').dat('Emission Strength',.12)
# quân
C=[]
for t in ('vach_da','sao_vot','cung_bup','lao_day','quang_lua'):
    try:
        with bpy.data.libraries.load(f'{TAM}/{t}.blend') as (a,b): b.objects=a.objects
    except Exception as e: print(t,e); continue
    C.append(b.objects[0]); 
xanh=hx('#1f6fd0')
for M in bpy.data.materials:
    if M.node_tree and M.name not in('cat','xuong','da','leu','go','co'):
        for n in M.node_tree.nodes:
            for i in list(n.inputs)+[n.outputs[0]] if n.outputs else n.inputs:
                if i.type=='RGBA':
                    q=np.array(i.default_value[:3])
                    if q[2]>q[0]*1.6 and q[2]>q[1]*1.15 and q[2]>.05: k_=max(q)/xanh[2]; i.default_value=(*(hx('#d02a1c')*k_*1.1).clip(0,1),1)
def dan(n,x0,x1,y0,y1,co_=0):
    P=[]
    while len(P)<n:
        p=np.array([R.uniform(x0,x1),y0+(y1-y0)*R.uniform()**.8])
        if abs(p[0])<.6 and p[1]<7: continue
        if all(np.hypot(*(p-q))>.85 for q in P): P.append(p)
    for i,p in enumerate(P): o=bpy.data.objects.new('q',C[R.choice(len(C),p=PQ)].data); s.collection.objects.link(o); o.location=(*p,0); o.rotation_euler=(0,0,R.normal()*.35-p[0]*.02); o.scale=(R.uniform(.95,1.08),)*3; (R.uniform()<.10) and co(p[0]+.4,p[1]+.3,R.uniform(3.2,4.6),i)
PQ=np.array([.32,.27,.18,.17,.06][:len(C)]); PQ/=PQ.sum()
dan(44,-10,10.5,10.5,14); dan(120,-18,19,14,25); dan(150,-30,32,24,44)
# lửa trại
f=V_('lua'); f.dat('Base Color','#000000').dat('Emission Color','#ff7a18').dat('Emission Strength',2.6)
for x0,y0 in ((-4.2,10.5),(5.6,11.2),(-13,20),(15.5,21),(3,22)):
    for k in range(0): a=k*1.26; ong([[x0+.12*np.cos(a),y0+.12*np.sin(a),.1],[x0+.10*np.cos(a+1),y0+.1*np.sin(a+1),.5],[x0+.03*np.cos(a),y0,.75+.25*(k%3)]],[.16,.11,.005],f.m,8)
    l=bpy.data.lights.new('l','POINT'); l.energy=45; l.color=(1,.45,.12); l.shadow_soft_size=.3; o=bpy.data.objects.new('l',l); o.location=(x0,y0-.2,1.1); s.collection.objects.link(o)
def den(h,n,c,g=.03): l=bpy.data.lights.new('s','SUN'); l.energy=n; l.color=c; l.angle=g; o=bpy.data.objects.new('s',l); s.collection.objects.link(o); o.rotation_euler=(-Vector(h)).to_track_quat('-Z','Y').to_euler()
den((.42,1,.42),7.,(1,.68,.34)); den((-.8,-.8,.7),1.7,(1,.84,.68),.2)
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; t=w.node_tree; g=t.nodes.new('ShaderNodeTexCoord'); p=t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(g.outputs['Generated'],p.inputs[0]); r=t.nodes.new('ShaderNodeValToRGB'); t.links.new(p.outputs[2],r.inputs[0]); e=r.color_ramp.elements; e[0].position=0; e[0].color=(1.,.62,.32,1); e[1].position=.75; e[1].color=(.08,.30,.72,1); q=e.new(.22); q.color=(.62,.62,.66,1); t.links.new(r.outputs[0],t.nodes['Background'].inputs[0]); t.nodes['Background'].inputs[1].default_value=.8
k=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',k); s.collection.objects.link(o); s.camera=o; k.lens=33; o.location=(0,0,1.75); o.rotation_euler=(math.radians(93.5),0,0); k.clip_end=2000
s.render.engine='CYCLES'; c=s.cycles; c.samples=MAU; c.use_denoising=True; c.max_bounces=4; c.use_adaptive_sampling=True; c.adaptive_threshold=.04; s.render.film_transparent=True; s.view_settings.view_transform='Standard'; s.render.resolution_x=W; s.render.resolution_y=W*10//16; i=s.render.image_settings; i.file_format='PNG'; i.color_mode='RGBA'
s.render.filepath=f'{TAM}/ct.png'; bpy.ops.render.render(write_still=True)
z=bpy.data.materials.new('z'); z.use_nodes=True; t=z.node_tree; em=t.nodes.new('ShaderNodeEmission'); cd=t.nodes.new('ShaderNodeCameraData'); mm=t.nodes.new('ShaderNodeMath'); mm.operation='DIVIDE'; mm.inputs[0].default_value=4.; t.links.new(cd.outputs['View Z Depth'],mm.inputs[1]); t.links.new(mm.outputs[0],em.inputs[0]); t.links.new(em.outputs[0],[n for n in t.nodes if n.type=='OUTPUT_MATERIAL'][0].inputs[0])
s.view_layers[0].material_override=z; c.samples=4; c.use_denoising=False; s.view_settings.view_transform='Raw'; i.color_depth='16'; s.render.filepath=f'{TAM}/ct_xa.png'; bpy.ops.render.render(write_still=True)
# lượt hai: mỗi điểm nằm ở đâu trên lá cờ (0 ở cán, 1 ở đuôi)
den_=V_('den'); den_.dat('Base Color','#000000'); den_.dat('Specular IOR Level',0.)
m=bpy.data.materials.new('u'); m.use_nodes=True; t=m.node_tree; em=t.nodes.new('ShaderNodeEmission'); at=t.nodes.new('ShaderNodeAttribute'); at.attribute_name='u'; t.links.new(at.outputs[2],em.inputs[0]); t.links.new(em.outputs[0],[n for n in t.nodes if n.type=='OUTPUT_MATERIAL'][0].inputs[0])
for me in bpy.data.meshes:
    for k_ in range(len(me.materials)): me.materials[k_]=den_.m
for o in CO: o.data.materials[0]=m
for l in list(bpy.data.objects):
    if l.type=='LIGHT': bpy.data.objects.remove(l)
s.world.node_tree.nodes['Background'].inputs[1].default_value=0; c.samples=4; c.use_denoising=False; s.view_settings.view_transform='Raw'; s.render.film_transparent=False; s.render.filepath=f'{TAM}/ct_co.png'; bpy.ops.render.render(write_still=True)
