"""python ten.py <ra.png> <rộng> <mẫu> : tên game trên mặt trời đá, ôm bằng hai ngà voi, nền trong. ICON=1 thì ra biểu tượng app"""
import sys,os,math,bpy,numpy as np
from shapely.geometry import LineString,Polygon,Point
from shapely.ops import unary_union
from shapely.affinity import translate,scale as co_
from shapely import contains_xy
from scipy.ndimage import distance_transform_edt,gaussian_filter
from mathutils import Vector
RA=sys.argv[1]; W=int(sys.argv[2]); MAU=int(sys.argv[3]); RS=np.random.RandomState; ICON=bool(os.environ.get('ICON'))
hx=lambda s:tuple(np.where((c:=np.array([int(s[i:i+2],16) for i in (1,3,5)])/255)<=.04045,c/12.92,((c+.055)/1.055)**2.4))
# ---- bộ chữ đẽo riêng
def net(P,w=.235,dau=(1,1)):
    P=[np.array(p,float) for p in P]; g=[LineString(P).buffer(w/2,cap_style=2,join_style=2,mitre_limit=2.2)]
    for i,(a,b) in enumerate(((P[0],P[1]),(P[-1],P[-2]))):
        if not dau[i]: continue
        d=(b-a)/np.linalg.norm(b-a); n=np.array([-d[1],d[0]]); k=1.42*dau[i]; g.append(Polygon([a-n*w/2*k-d*.012,a+n*w/2*k+d*.02,a+n*w/2*1.06+d*.13,a+n*w/2*.96+d*.21,a-n*w/2*.96+d*.21,a-n*w/2*1.06+d*.10]))
    return unary_union(g)
CHU={
'K':(.80,[net([(.15,0),(.15,1)]),net([(.24,.40),(.68,1)],.21,(0,1)),net([(.36,.60),(.72,0)],.235,(0,1))]),
'Y':(.80,[net([(.41,0),(.41,.50)],.235,(1,0)),net([(.41,.40),(.11,1)],.22,(0,1)),net([(.41,.40),(.72,1)],.22,(0,1))]),
'N':(.86,[net([(.14,0),(.14,1)],.21),net([(.72,0),(.72,1)],.21),net([(.13,.96),(.73,.04)],.24,(0,0))]),
'G':(.86,[net([(.72,.70),(.58,.885),(.31,.885),(.13,.69),(.13,.31),(.31,.115),(.58,.115),(.71,.25),(.71,.47)],.225,(.9,0)),net([(.44,.45),(.83,.45)],.17,(0,.9))]),
'U':(.84,[net([(.13,1),(.13,.31),(.29,.115),(.56,.115),(.71,.31),(.71,1)],.225)]),
'E':(.70,[net([(.15,0),(.15,1)]),net([(.10,.895),(.62,.895)],.20,(0,1)),net([(.10,.50),(.54,.50)],.18,(0,1)),net([(.10,.105),(.64,.105)],.20,(0,1))]),
'B':(.80,[net([(.15,0),(.15,1)]),net([(.06,.895),(.46,.895),(.60,.78),(.60,.65),(.48,.53),(.10,.53)],.195,(0,0)),net([(.10,.53),(.50,.53),(.67,.41),(.67,.24),(.52,.105),(.06,.105)],.205,(0,0))]),
'A':(.90,[net([(.12,0),(.42,.93)],.215,(1,0)),net([(.78,0),(.48,.93)],.235,(1,0)),net([(.24,.30),(.68,.30)],.15,(0,0)),Polygon([(.30,.84),(.45,1.09),(.62,.84)])]),
'C':(.78,[net([(.70,.70),(.57,.885),(.31,.885),(.13,.69),(.13,.31),(.31,.115),(.57,.115),(.71,.30)],.225,(.9,.9))]),
'H':(.86,[net([(.14,0),(.14,1)]),net([(.72,0),(.72,1)]),net([(.14,.50),(.72,.50)],.19,(0,0))])}
def nanh(P,w0,w1=.0,n=26):  # nanh thú cong
    P=np.array(P,float); t=np.linspace(0,1,n)[:,None]; C=(1-t)**2*P[0]+2*t*(1-t)*P[1]+t*t*P[2]; T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); N=np.c_[-T[:,1],T[:,0]]; r=(w0*(1-t**1.5)+w1)*np.minimum(1,.72+t*3); return Polygon(np.r_[C+N*r,(C-N*r)[::-1]]).buffer(0)
def sac(x,y): return nanh([(x-.13,y-.02),(x+.02,y+.15),(x+.32,y+.17)],.085)
def mu(x,y): return unary_union([nanh([(x+.045,y+.21),(x-.10,y+.20),(x-.27,y-.035)],.080),nanh([(x-.045,y+.21),(x+.10,y+.20),(x+.27,y-.035)],.080)])
def hoi(x,y):  # móc sừng: vòng lên rồi cụp về
    a=np.linspace(math.radians(165),math.radians(-95),30); C=np.c_[x+.125*np.cos(a),y+.165+.092*np.sin(a)]; C=np.r_[C,[[x-.005,y+.0]]]; T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); N=np.c_[-T[:,1],T[:,0]]; t=np.linspace(0,1,len(C))[:,None]; r=.018+.046*np.sin(np.pi*np.clip(t*.86+.10,0,1)); return Polygon(np.r_[C+N*r,(C-N*r)[::-1]]).buffer(0)
def dong(s,kh=.045,seed=1):
    r=RS(seed); x=0; g=[]; dau=[]
    for k in s:
        if k==' ': x+=.34; continue
        goc={'Ỷ':'Y','Ê':'E','Á':'A','Ủ':'U'}.get(k,k); w,ds=CHU[goc]; q=unary_union(ds).buffer(0); mx=q.bounds
        for _ in range(4):  # vết đẽo sứt ở mép
            c=q.exterior if q.geom_type=='Polygon' else max(q.geoms,key=lambda e:e.area).exterior; p=c.interpolate(r.uniform(0,c.length)); a=r.uniform(0,6.28); l=r.uniform(.025,.045); q=q.difference(Polygon([(p.x+l*math.cos(a+b),p.y+l*math.sin(a+b)) for b in (0,2.1,4.0)]))
        g.append(translate(q,x)); 
        if k=='Ỷ': dau.append(translate(hoi(.415,1.03),x))
        if k=='Ủ': dau.append(translate(hoi(.42,1.03),x))
        if k=='Ê': dau.append(translate(mu(.36,1.09),x))
        if k=='Á': dau.append(translate(sac(.46,1.13),x))
        x+=w+kh
    return g,dau,x-kh
# ---- cảnh
bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=MAU; s.cycles.use_denoising=True; s.render.film_transparent=True; s.view_settings.view_transform='Standard'; s.cycles.max_bounces=5
class V:
    def __init__(o,ten,**k): m=o.m=bpy.data.materials.new(ten); m.use_nodes=True; o.t=m.node_tree; o.b=o.t.nodes['Principled BSDF']; [o.dat(a.replace('_',' '),x) for a,x in k.items()]
    def noi(o,x,i):
        if isinstance(x,bpy.types.NodeSocket): o.t.links.new(x,i)
        else: i.default_value=(*hx(x),1) if isinstance(x,str) else (*x,1) if isinstance(x,tuple) and len(x)==3 and i.type=='RGBA' else x
    def dat(o,a,x): o.noi(x,o.b.inputs[a]); return o
    def n(o,l,ra=0,v=None,**k):
        q=o.t.nodes.new('ShaderNode'+l); [setattr(q,a,b) for a,b in k.items()]; [o.noi(x,q.inputs[a]) for a,x in (v or {}).items()]; return q.outputs[ra]
    def P(o): return o.n('NewGeometry','Position')
    def on(o,c,d=6,k=(1,1,1)): return o.n('TexNoise',0,{0:o.n('Mapping',0,{0:o.P(),3:k}),2:c,3:d})
    def ti(o,x,a,b,c=0.,d=1.): return o.n('MapRange',0,{0:x,1:a,2:b,3:c,4:d})
    def tron(o,f,a,b,k='MIX'):
        q=o.t.nodes.new('ShaderNodeMix'); q.data_type='RGBA'; q.blend_type=k; [o.noi(x,q.inputs[i]) for i,x in ((0,f),(6,a),(7,b))]; return q.outputs[2]
    def tt(o,a): return o.n('Attribute',2,None,attribute_name=a)
    def toan(o,f,a,b=0.): return o.n('Math',0,{0:a,1:b},operation=f)
    def go(o,h,m=.4,d=.02,sau=None): return o.n('Bump',0,{'Height':h,'Strength':m,'Distance':d,**({'Normal':sau} if sau else {})})
def luoi(P,F,m,muot=True,**at):
    d=bpy.data.meshes.new('l'); P=np.asarray(P,'f4'); F=np.asarray(F,'i4'); n=F.shape[1]; d.vertices.add(len(P)); d.vertices.foreach_set('co',P.ravel()); d.loops.add(F.size); d.loops.foreach_set('vertex_index',F.ravel()); d.polygons.add(len(F)); d.polygons.foreach_set('loop_start',np.arange(len(F),dtype='i4')*n); d.update(calc_edges=True); d.polygons.foreach_set('use_smooth',np.full(len(F),muot)); d.materials.append(m)
    for a,x in at.items(): d.attributes.new(a,'FLOAT','POINT').data.foreach_set('value',np.asarray(x,'f4'))
    o=bpy.data.objects.new('l',d); bpy.context.collection.objects.link(o); return o
def noi_hinh(g,m,mat_cat,z=0.,day=.16,uon=None,px=.0042,le=.02,tho=0.):
    """Biến hình phẳng thành khối: mat_cat(d) cho độ cao theo khoảng cách tới mép."""
    if g.is_empty: return None
    x0,y0,x1,y1=g.bounds; x=np.arange(x0-le,x1+le,px); y=np.arange(y0-le,y1+le,px); X,Y=np.meshgrid(x,y,indexing='ij'); I=contains_xy(g,X.ravel(),Y.ravel()).reshape(X.shape); d=(distance_transform_edt(I)-distance_transform_edt(~I))*px; d=gaussian_filter(d,1.1); K=np.clip((d+px*1.2)/(px*2.4),0,1); Z=np.where(d>-px*1.2,mat_cat(np.maximum(d,0)),0)*K-day*(1-K)
    if tho: r=RS(4); q=gaussian_filter(r.normal(size=X.shape),5); q/=q.std(); Z=Z+tho*q*K
    giu=d>-px*3; i=np.full(X.shape,-1); i[giu]=np.arange(giu.sum()); Q=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4); Q=Q[(Q>=0).all(1)]; P=np.stack([X[giu],Y[giu],Z[giu]+z],-1); D=d[giu]
    if uon: P=uon(P)
    return luoi(P,Q,m,d=D)
def ong(L,r,m,k=20,det=1.):
    L=np.array(L,float); q=len(L); T=np.gradient(L,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); u=np.cross(T,[.02,.03,1]); u/=np.linalg.norm(u,axis=1,keepdims=True); w=np.cross(T,u); a=np.linspace(0,2*np.pi,k,endpoint=False); r=np.broadcast_to(r,q); P=(L[:,None]+r[:,None,None]*(np.cos(a)[None,:,None]*u[:,None]+det*np.sin(a)[None,:,None]*w[:,None])).reshape(-1,3); i=np.arange(q-1)[:,None]*k; j=np.arange(k)[None]; e=(j+1)%k; return luoi(P,np.stack([i+j,i+k+j,i+k+e,i+e],-1).reshape(-1,4),m,t=np.repeat(np.linspace(0,1,q),k))
def cong(P,n=60):
    P=np.array(P,float); t=np.linspace(0,1,n)[:,None]; k=len(P)-1; return sum(math.comb(k,i)*(1-t)**(k-i)*t**i*P[i] for i in range(k+1))
def cau(p,r,m,n=4):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=n,radius=1,location=p); o=bpy.context.object; o.scale=r if hasattr(r,'__len__') else (r,)*3; o.data.materials.append(m); o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); return o
S=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
def vang(mat=('#ffcf4a','#f08a12'),vien='#fff0b8',ten='vang',y0=0.,y1=1.):
    """Mặt chữ: viền vàng sáng bóng, lòng chuyển màu có vết đẽo."""
    v=V(ten,Roughness=.24,Metallic=.0); d=v.tt('d'); y=v.n('SeparateXYZ',1,{0:v.P()}); c=v.tron(v.ti(y,y0,y1),mat[1],mat[0]); g=v.on(9,8); c=v.tron(v.ti(g,.40,.70,0,.55),c,mat[1]); r=v.ti(d,.040,.052); c=v.tron(r,vien,c); v.dat('Base Color',c); v.dat('Metallic',v.ti(d,.040,.052,.55,.25)); v.dat('Roughness',v.ti(d,.04,.052,.16,.34)); v.dat('Normal',v.go(v.toan('MULTIPLY',v.on(26,6),r),.35,.012)); return v.m
def xuong(ten='xuong',a='#f7e3b8',b='#b3854a'):
    v=V(ten,Roughness=.34); g=v.on(3,8,(1,1,1)); h=v.on(14,6); c=v.tron(v.ti(g,.40,.66),a,b); c=v.tron(v.ti(h,.56,.64,0,.55),c,'#5b3d20'); v.dat('Base Color',c).dat('Normal',v.go(h,.45,.02)); v.dat('Subsurface Weight',.08); return v.m
def da(ten,a,b,nham=.7,co=3.):
    v=V(ten,Roughness=nham); g=v.on(co,9); vo=v.n('TexVoronoi',0,{'Vector':v.n('VectorMath',0,{0:v.P(),1:v.n('VectorMath',0,{0:v.n('TexNoise',1,{0:v.P(),2:2.2,3:6}),1:(.8,.8,.8)},operation='MULTIPLY')},operation='ADD'),'Scale':co*.8},feature='DISTANCE_TO_EDGE'); k=v.ti(vo,0,.014); c=v.tron(v.ti(g,.36,.66),a,b); c=v.tron(k,'#120d0c',c); n=v.n('Bevel',0,{0:.03},samples=4); w=v.toan('MULTIPLY',v.toan('SUBTRACT',1.,v.n('VectorMath','Value',{0:n,1:v.n('NewGeometry','True Normal')},operation='DOT_PRODUCT')),4.); c=v.tron(v.ti(w,0,1,0,.6),c,'#fff0d8'); v.dat('Base Color',c).dat('Normal',v.go(v.toan('ADD',g,v.toan('MULTIPLY',k,.5)),.8,.05)); return v.m
def go(ten='go',a='#8a4d24',b='#3f1d0c'):
    v=V(ten,Roughness=.5); g=v.on(2.2,9,(7,.7,2)); v.dat('Base Color',v.tron(v.ti(g,.38,.62),a,b)).dat('Normal',v.go(g,.9,.05)); return v.m
def vai_da(ten,a,b,nham=.55):
    v=V(ten,Roughness=nham); g=v.on(2.4,8); f=v.on(60,3); v.dat('Base Color',v.tron(v.ti(g,.35,.7),a,b)).dat('Normal',v.go(v.toan('ADD',g,v.toan('MULTIPLY',f,.4)),.5,.02)); return v.m
def chu(g,m,z,day=.2,uon=None,goc_=.62):
    def mc(d): return np.minimum(d,.026)*1.25-.016*S((d-.040)/.012)+np.clip(d-.052,0,.09)*goc_
    return noi_hinh(g,m,mc,z,day,uon)
def hai_dong(tren='KỶ NGUYÊN',duoi='BÁ CHỦ',k1=.60,k2=1.18,y1=1.55,cong_=.10,kh=.05):
    if ICON: return [],[],[],[],1,1
    a,da_,w=dong(tren,kh,2); b,db,w2=dong(duoi,kh,5); f=lambda ds,k,w,y:[translate(co_(q,k,k,origin=(0,0)),-w*k/2,y) for q in ds]
    return f(a,k1,w,y1),f(da_,k1,w,y1),f(b,k2,w2,0),f(db,k2,w2,0),w*k1,w2*k2
def den(p,n,c,r,d=(0,.9,0)):
    l=bpy.data.lights.new('l','AREA'); l.energy=n*.62; l.color=c; l.size=r; o=bpy.data.objects.new('l',l); bpy.context.collection.objects.link(o); o.location=p; o.rotation_euler=(Vector(d)-Vector(p)).to_track_quat('-Z','Y').to_euler()
def troi(tren=(1,.95,.85),giua=(.42,.36,.42),duoi=(.12,.05,.06),k=.62):
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; t=w.node_tree; N,L=t.nodes.new,t.links.new; g=N('ShaderNodeTexCoord'); p=N('ShaderNodeSeparateXYZ'); L(g.outputs['Generated'],p.inputs[0]); q=N('ShaderNodeMapRange'); q.inputs[1].default_value=-1; L(p.outputs[1],q.inputs[0]); r=N('ShaderNodeValToRGB'); L(q.outputs[0],r.inputs[0]); e=r.color_ramp.elements; e[0].color=(*duoi,1); e[1].color=(*tren,1); e.new(.5).color=(*giua,1); e.new(.62).color=(*[x*.9 for x in tren],1); L(r.outputs[0],t.nodes['Background'].inputs[0]); t.nodes['Background'].inputs[1].default_value=k
def riu(goc,tam,m_go,m_da,m_day,dai=2.5,seed=1):
    """Rìu đá: cán gỗ, lưỡi đá đẽo mài sắc, dây da quấn."""
    e=bpy.data.objects.new('r',None); bpy.context.collection.objects.link(e); r=RS(seed); ds=[]; t=np.linspace(-dai/2,dai/2,50); L=np.c_[.03*np.sin(t*1.6),t,0*t]; ds.append(ong(L,.060+.022*S((t-dai*.3)/.4)+.018*S((-dai*.40-t)/.1),m_go))
    y=dai/2-.30; pts=[(-.17,.13),(.08,.17),(.40,.33),(.56,.40),(.66,.20),(.70,-.02),(.66,-.24),(.54,-.43),(.36,-.30),(.08,-.16),(-.20,-.13),(-.26,0)]; g=Polygon([(a+r.normal()*.012,b+y+r.normal()*.012) for a,b in pts])
    v=lambda d:np.minimum(d,.20)*.62
    for l in (1,-1): o=noi_hinh(g,m_da,v,0,.0,None,.008,.02,.004); o.scale=(1,1,l); ds.append(o)
    a=np.linspace(0,2*np.pi*9,300); 
    for k in (1,-1): ds.append(ong(np.c_[.12*np.cos(a),y+.20*k*np.linspace(-1,1,300)+0*a,.135*np.sin(a)],.020,m_day,8))
    a=np.linspace(0,2*np.pi*10,300); ds.append(ong(np.c_[.075*np.cos(a),np.linspace(-dai/2+.12,-dai/2+.5,300),.075*np.sin(a)],.018,m_day,8))
    for o in ds: o.parent=e
    e.location=tam; e.rotation_euler=(0,0,math.radians(goc)); return e
def nga(L,r,m,m2=None):
    t=np.linspace(0,1,len(L)); return ong(L,r*(1-.985*t**2.1)*(1+.02*np.sin(t*70)*(1-t)),m,24)
# Đĩa đá mặt trời, ngà voi ôm hai bên, chữ hắc diện viền vàng
A,DA_,B,DB,w1,w2=hai_dong('KỶ NGUYÊN','BÁ CHỦ',.70,1.20,1.92)
D=da('dia','#8b7f78','#cfc0ac',.7,1.6); D2=da('dia2','#4c4650','#7f7780',.6,2.4); X=xuong(); DY=vai_da('day','#d8a766','#8d5a2a'); VG=vang(('#ffcf4a','#e67c10'),'#fff0b8','vg',-1,3.4)
c0=(0,1.35); dia=Point(c0).buffer(2.35,64); r=RS(3)
vong=lambda a,b:Point(c0).buffer(a,64).difference(Point(c0).buffer(b,64))
noi_hinh(dia,D,lambda d:np.minimum(d,.10)*.9,-.62,.34,None,.012,.03,.004); noi_hinh(vong(2.16,1.98),VG,lambda d:np.minimum(d,.05)*1.,-.50,.06,None,.008); noi_hinh(vong(1.36,1.22),VG,lambda d:np.minimum(d,.05),-.46,.06,None,.008)
def tia(a,r0,r1,w0,w1): d=np.array([math.cos(a),math.sin(a)]); n=np.array([-d[1],d[0]]); p=np.array(c0); return Polygon([p+d*r0-n*w0,p+d*r0+n*w0,p+d*r1+n*w1,p+d*r1-n*w1])
noi_hinh(unary_union([tia(i*math.pi/8,1.42,1.93,.17,.02) for i in range(16)]),VG,lambda d:np.minimum(d,.08)*1.,-.50,.05,None,.008)
noi_hinh(unary_union([Point(c0[0]+1.72*math.cos((i+.5)*math.pi/8),c0[1]+1.72*math.sin((i+.5)*math.pi/8)).buffer(.085) for i in range(16)]),D2,lambda d:np.minimum(d,.08)*1.,-.50,.05,None,.008)
noi_hinh(unary_union([tia(i*math.pi/12+.13,2.30,2.78+.16*(i%2),.20,.0) for i in range(24)]),VG,lambda d:np.minimum(d,.12)*.9,-.80,.2,None,.004)
for sx in (-1,1): L=cong([(sx*.05,-1.25,-.25),(sx*2.9,-1.55,-.10),(sx*4.6,.3,-.05),(sx*3.7,2.6,-.05),(sx*2.55,3.35,.10)],110); nga(L,.29,X); a=np.linspace(0,2*np.pi*7,200); q=L[8:26]; c_=np.stack([np.interp(np.linspace(0,17,200),np.arange(18),q[:,k]) for k in range(3)],-1); T=np.gradient(c_,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); N_=np.cross(T,[0,0,1.]); ong(c_+.295*(np.cos(a)[:,None]*N_+np.sin(a)[:,None]*np.array([0,0,1.])),.030,DY,8)
def u1(P): P=P.copy(); P[:,1]+=-.075*P[:,0]**2+.05; return P
def u2(P): P=P.copy(); x=P[:,0]/2.4; P[:,1]=P[:,1]*(1+.08*x**2)-.02; return P
def den_(ten): 
    v=V(ten,Roughness=.12); d=v.tt('d'); r_=v.ti(d,.040,.052); f=v.n('TexVoronoi',0,{'Vector':v.P(),'Scale':5.5}); y=v.n('SeparateXYZ',1,{0:v.P()}); c=v.tron(v.ti(v.on(3,6),.4,.65),'#7a1410','#d93a1c'); v.dat('Base Color',v.tron(r_,'#ffd98a',c)).dat('Metallic',v.ti(d,.040,.052,.75,0)).dat('Roughness',v.ti(d,.04,.052,.18,.10)).dat('Normal',v.go(v.toan('MULTIPLY',f,r_),.5,.05)).dat('Coat Weight',1.); return v.m
nen=unary_union([q.buffer(.095,join_style=2,mitre_limit=1.5) for q in B+DB]).buffer(.03).buffer(-.03); noi_hinh(nen,da('nenchu','#2b2024','#5c4b4c',.4,3.),lambda d:np.minimum(d,.06)*.9,.02,.5,u2,.006)
chu(unary_union(B),den_('dc'),.22,.2,u2,.75); chu(unary_union(DB),vang(('#fff7e2','#e3b878'),'#ffffff','nanhd',1.2,1.7),.25,.2,u2)
nn=unary_union([q.buffer(.085,join_style=2,mitre_limit=1.5) for q in A+DA_]).buffer(.04).buffer(-.04); noi_hinh(nn,da('nenchu2','#2b2024','#5c4b4c',.4,4.),lambda d:np.minimum(d,.04),.04,.45,u1,.005)
chu(unary_union(A),vang(('#ffe48a','#f09a20'),'#fff6d0','v2',1.5,2.2),.16,.12,u1,.5); chu(unary_union(DA_),vang(('#fff7e2','#e3b878'),'#ffffff','v3',2.2,2.6),.18,.12,u1,.5)
troi(); den((-3,5,6),900,(1,.90,.70),2.5); den((6,2,4),600,(.55,.50,1),2.5); den((0,-4,5),160,(1,.55,.32),4); den((0,6,-2),700,(1,.8,.6),3)
for k,(a,b,c) in enumerate(((.44,.0,D2),(.35,.10,VG))): noi_hinh(Polygon([(a*math.cos(t),-1.20+a*math.sin(t)) for t in np.arange(6)*math.pi/3+math.pi/6]),c,lambda d:np.minimum(d,.08)*.9,.12+b,.3,None,.006)
noi_hinh(Polygon([(0,-1.0),(.17,-1.2),(0,-1.42),(-.17,-1.2)]),den_('ngoc'),lambda d:np.minimum(d,.12)*1.1,.32,.1,None,.004)
if ICON:
    q=translate(co_(unary_union(CHU['B'][1]),2.5,2.5,origin=(0,0)),-1.03,.12); noi_hinh(q.buffer(.15,join_style=2),da('nb','#2b2024','#5c4b4c',.4,3.),lambda d:np.minimum(d,.05),-.1,.4); noi_hinh(q,den_('dcb'),lambda d:np.minimum(d,.05)*1.2+np.clip(d-.052,0,.2)*.7,.1,.2)
BIEU=(0,1.1,8.3,1.)
KHUNG=(0,1.12,9.0,1.45)
C=bpy.data.cameras.new('c'); C.type='ORTHO'; o=bpy.data.objects.new('c',C); bpy.context.collection.objects.link(o); s.camera=o; tx,ty,rong,tile=KHUNG if not ICON else BIEU; C.ortho_scale=rong; a=math.radians(NGHIENG if 'NGHIENG' in globals() else 9); o.location=(tx,ty-math.sin(a)*12,math.cos(a)*12); o.rotation_euler=(a,0,0); C.sensor_fit='HORIZONTAL'; s.render.resolution_x,s.render.resolution_y=W,round(W/tile); s.render.filepath=RA; bpy.ops.render.render(write_still=True)
