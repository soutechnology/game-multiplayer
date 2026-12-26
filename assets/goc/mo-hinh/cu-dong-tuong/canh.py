"""Các cảnh khớp tranh. Vị trí tay, chân, đồ ghi bằng toạ độ điểm trong tranh mẫu rồi đổi ra không gian."""
from tuong import *
GOC=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D=GOC+'/'; NG=''
class Khung:
    """az: máy quay lệch quanh người (độ, âm = thấy bên phải người, mặt hướng phải màn hình); goc: điểm (x, y chân) trong tranh; k: điểm ảnh trên một đơn vị; rong: bề ngang tranh theo hệ toạ độ đang ghi"""
    def __init__(z,az,goc,k,rong,cao,ra): z.az=math.radians(az); z.goc=goc; z.k=k; z.w,z.h=rong,cao; z.ra=ra; z.f=V((math.cos(z.az),math.sin(z.az),0)); z.r=V((-math.sin(z.az),math.cos(z.az),0))
    def __call__(z,x,y,sau=0.): return z.r*((x-z.goc[0])/z.k)+z.f*sau+V((0,0,(z.goc[1]-y)/z.k))
    def may(z,O,D_=8.,cao=.5):
        s.render.resolution_x,s.render.resolution_y=z.ra; O.location=z.f*D_+V((0,0,cao)); O.rotation_euler=(-z.f).to_track_quat('-Z','Y').to_euler(); c=O.data; c.sensor_fit='HORIZONTAL'; c.lens=36*D_*z.k/z.w; c.shift_x=(z.w/2-z.goc[0])/z.w; c.shift_y=((z.goc[1]-cao*z.k)-z.h/2)/z.w
def den_(l,vt,e,c,sz=.8): L=bpy.data.lights.new('a','AREA'); L.energy=e; L.color=c; L.size=sz; o=bpy.data.objects.new('a',L); s.collection.objects.link(o); o.location=vt; o.rotation_euler=(V((0,0,.55))-V(vt)).to_track_quat('-Z','Y').to_euler(); return o
def dung(mau=12):
    s.render.engine='CYCLES'; s.cycles.samples=mau; s.cycles.use_denoising=True; s.cycles.max_bounces=4; s.cycles.transparent_max_bounces=16; s.render.use_persistent_data=True; s.render.film_transparent=True; s.view_settings.view_transform='Standard'; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'
    c=bpy.data.cameras.new('c'); O=bpy.data.objects.new('c',c); s.collection.objects.link(O); s.camera=O; return O
def nen_(c,e): w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; b=w.node_tree.nodes['Background']; b.inputs[0].default_value=(*c,1); b.inputs[1].default_value=e
def den_bo(K,chinh,phu,vien,nen):
    """đèn theo khung nhìn: chinh=(phải, trên, trước, công suất, màu)…"""
    for i,(a,b,c,e,m) in enumerate((chinh,phu,*vien)): den_(None,K.r*a+K.f*c+V((0,0,b)),e*(1.3 if i<2 else 1.9),m)
    nen_(*nen)
def chon_tay(z,p,b,muon=None):
    x=z.tim(p,b,muon=muon); t=list(p['tay'][b]); t[2]=x[0][3]; p['tay'][b]=tuple(t); print('KQ tay',b,x[0]); return p
T=5.; import copy, random
S=lambda t,n=1,ph=0.: math.sin(2*math.pi*n*t/T+ph)
def em(x): x=max(0.,min(1.,x)); return x*x*(3-2*x)
def cho(t,a,b,c,d_): return em((t-a)/(b-a))*(1-em((t-c)/(d_-c)))
def them_(p,**k):
    """cộng thêm góc/vị trí vào thế gốc; tay_r, tay_l: dời điểm nắm"""
    p=copy.deepcopy(p)
    for a,v in k.items():
        if a in('tay_r','tay_l'): b=a[-1]; q=list(p['tay'][b]); q[0]=tuple(V(q[0])+V(v)); p['tay'][b]=tuple(q)
        elif a in('vai_l','vai_r'): p['vai'][a[-1]]=tuple(x+y for x,y in zip(p['vai'][a[-1]],v))
        else: p[a]=tuple(x+y for x,y in zip(p[a],v))
    return p
def song(p,t,toc=9,ao=7,n=2):
    """tóc và áo choàng gợn sóng"""
    if 'them' not in p: return p
    p=dict(p); H={}
    for k,v in p['them'].items(): i=int(k[-1]); a=(toc if k[0]=='t' else ao)*(.35+.3*i); H[k]=(v[0]+a*S(t,n,-1.15*i),v[1]+a*.7*S(t,n,-1.15*i+1.1),v[2]+a*.4*S(t,n+1,-.9*i),*v[3:])
    p['them']=H; return p
def tho_(p,t,m=1.): b=S(t,2); c=S(t,1); return them_(p,vt=(0,.008*c*m,.0022*b*m),xoay=(0,0,1.2*c*m),spine=(0,-1.4*b*m,1.6*c*m),dau=(0,1.1*b*m,0),vai_l=(1.8*b*m,0,0),vai_r=(-1.8*b*m,0,0))
def vl(ten,mau,phat=0.):
    m=bpy.data.materials.new(ten); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs[0].default_value=(*mau,1); b.inputs['Roughness'].default_value=1
    if phat: b.inputs['Emission Color'].default_value=(*mau,1); b.inputs['Emission Strength'].default_value=phat
    return m
def tam_mo(ten,mau_nodes): pass
class Bui:
    """bụi và đá văng quanh điểm vt, bắt đầu lúc t0"""
    def __init__(z,vt,O,n=26,da=34,mau=(.44,.34,.27),cao=1.,seed=4):
        rd=random.Random(seed); z.vt=V(vt); z.O=O; m=vl('da',(.17,.13,.11)); z.da=[]; z.bui=[]
        for i in range(da):
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1); q=bpy.context.object; q.data.materials.append(m)
            for v in q.data.vertices: v.co*=rd.uniform(.65,1.25)
            a=rd.uniform(0,2*math.pi); g=rd.uniform(.25,.75); z.da.append((q,V((math.cos(a)*g,math.sin(a)*g,rd.uniform(.9,2.1)*cao)),rd.choice((.006,.008,.011,.016)),V([rd.uniform(-9,9) for _ in range(3)]),V((math.cos(a),math.sin(a),0))*rd.uniform(.05,.17)))
        for i in range(0):
            bpy.ops.mesh.primitive_plane_add(size=1); q=bpy.context.object; q.visible_shadow=False; m=bpy.data.materials.new('bui'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); N=t.nodes.new; ou=N('ShaderNodeOutputMaterial'); mx=N('ShaderNodeMixShader'); tp=N('ShaderNodeBsdfTransparent'); e=N('ShaderNodeEmission'); k=rd.uniform(.8,1.15); e.inputs[0].default_value=(*[c*k for c in mau],1); c=N('ShaderNodeTexCoord'); mp=N('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(2,2,2); mp.inputs['Location'].default_value=(-1,-1,0); gr=N('ShaderNodeTexGradient'); gr.gradient_type='SPHERICAL'; no=N('ShaderNodeTexNoise'); no.noise_dimensions='4D'; no.inputs['Scale'].default_value=3.2; no.inputs['Detail'].default_value=5; a1=N('ShaderNodeMapRange'); a1.inputs[1].default_value=.36; a1.inputs[2].default_value=.72; mu=N('ShaderNodeMath'); mu.operation='MULTIPLY'; m2=N('ShaderNodeMath'); m2.operation='MULTIPLY'
            L=t.links.new; L(c.outputs['UV'],mp.inputs[0]); L(mp.outputs[0],gr.inputs[0]); L(c.outputs['UV'],no.inputs[0]); L(no.outputs[0],a1.inputs[0]); L(a1.outputs[0],mu.inputs[0]); L(gr.outputs[1],mu.inputs[1]); L(mu.outputs[0],m2.inputs[0]); L(m2.outputs[0],mx.inputs[0]); L(tp.outputs[0],mx.inputs[1]); L(e.outputs[0],mx.inputs[2]); L(mx.outputs[0],ou.inputs[0]); q.data.materials.append(m); z.bui.append((q,m2,no,2*math.pi*i/n*3+rd.uniform(-.2,.2),rd.uniform(.12,.42),rd.uniform(.02,.16),rd.uniform(.14,.26),rd.uniform(.9,1.7)))
    def __call__(z,u):
        for q,v,r,w,p0 in z.da:
            q.hide_render=u<0
            if u<0: continue
            tl=2*v.z/5.2; x=min(u,tl); q.location=z.vt+p0+V((v.x*x,v.y*x,max(r*.4,v.z*x-2.6*x*x))); q.rotation_euler=w*x; f=max(0,1-max(0,u-1.0)/.4); q.scale=(r*f,)*3; q.hide_render=f<=0
        for q,m2,no,a,vr,hz,sz,li in z.bui:
            q.hide_render=u<0 or u>li
            if q.hide_render: continue
            e=1-math.exp(-3.2*u); q.location=z.vt+V((math.cos(a)*(.06+vr*e),math.sin(a)*(.06+vr*e),.02+hz*e+.04*u)); k=sz*(.4+e); q.scale=(k,k*.8,1); q.rotation_euler=(z.O.location-q.location).to_track_quat('Z','Y').to_euler(); m2.inputs[1].default_value=1.1*(1-u/li)**1.4*min(1,u/.03+.4); no.inputs['W'].default_value=a*5+u*.6
class Lua:
    """ngọn lửa vẽ kiểu hoạt hình: tấm hướng máy quay, lưỡi lửa cuộn lên, lặp khít sau T giây"""
    def __init__(z,cao,rong,O,seed=0.,sang=6.):
        z.O=O; z.cao=cao; bpy.ops.mesh.primitive_plane_add(size=1); q=z.q=bpy.context.object; q.visible_shadow=False; q.scale=(rong,cao,1); m=bpy.data.materials.new('lua'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); N=t.nodes.new; L=t.links.new
        def toan(o,a,b=None):
            x=N('ShaderNodeMath'); x.operation=o
            for i,v in enumerate((a,b)):
                if v is None: continue
                if isinstance(v,(int,float)): x.inputs[i].default_value=v
                else: L(v,x.inputs[i])
            return x.outputs[0]
        c=N('ShaderNodeTexCoord'); sp=N('ShaderNodeSeparateXYZ'); L(c.outputs['UV'],sp.inputs[0]); x,y=sp.outputs[0],sp.outputs[1]; z.di=[]; tr=[]
        for ty in (2.2,5.):
            hai=[]
            for k in (0,1):
                mp=N('ShaderNodeMapping'); L(c.outputs['UV'],mp.inputs[0]); mp.inputs['Scale'].default_value=(ty,ty*.62,1); no=N('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=1.; no.inputs['Detail'].default_value=1.; L(mp.outputs[0],no.inputs[0]); hai.append(no.outputs[0]); z.di.append((mp,ty,k,seed))
            v=N('ShaderNodeValue'); z.di.append((v,None,None,None)); a=toan('MULTIPLY',hai[0],toan('SUBTRACT',1.,v.outputs[0])); b=toan('MULTIPLY',hai[1],v.outputs[0]); tr.append(toan('SUBTRACT',toan('ADD',a,b),.5))
        lech=toan('MULTIPLY',toan('ADD',tr[0],toan('MULTIPLY',tr[1],.5)),toan('MULTIPLY',y,1.15)); xx=toan('ABSOLUTE',toan('ADD',toan('SUBTRACT',x,.5),lech)); r=N('ShaderNodeFloatCurve'); L(toan('ADD',y,toan('MULTIPLY',tr[1],.42)),r.inputs[1]); cu=r.mapping.curves[0]; cu.points[0].location=(0,.17); cu.points[1].location=(1,0.); [cu.points.new(a,b) for a,b in ((.14,.34),(.32,.36),(.58,.20),(.84,.05))]; r.mapping.update()
        ti=toan('DIVIDE',xx,toan('MAXIMUM',r.outputs[0],.001)); do=toan('SUBTRACT',1.,ti); al=N('ShaderNodeMapRange'); al.interpolation_type='SMOOTHSTEP'; al.inputs[1].default_value=0; al.inputs[2].default_value=.13; L(do,al.inputs[0]); nh=toan('SUBTRACT',toan('MULTIPLY',do,1.15),toan('MULTIPLY',y,.55)); cr=N('ShaderNodeValToRGB'); e_=cr.color_ramp.elements; e_[0].position=.0; e_[0].color=(.80,.06,.01,1); e_[1].position=.62; e_[1].color=(1,.80,.22,1); a=e_.new(.16); a.color=(1,.17,.015,1); a=e_.new(.36); a.color=(1,.42,.03,1); L(nh,cr.inputs[0])
        em_=N('ShaderNodeEmission'); em_.inputs[1].default_value=1.; L(cr.outputs[0],em_.inputs[0]); tp=N('ShaderNodeBsdfTransparent'); mx=N('ShaderNodeMixShader'); ou=N('ShaderNodeOutputMaterial'); L(al.outputs[0],mx.inputs[0]); L(tp.outputs[0],mx.inputs[1]); L(em_.outputs[0],mx.inputs[2]); L(mx.outputs[0],ou.inputs[0]); q.data.materials.append(m)
        l=bpy.data.lights.new('lua','POINT'); l.color=(1,.50,.16); l.shadow_soft_size=.05; z.l=l; z.e=sang; z.o=bpy.data.objects.new('lua',l); s.collection.objects.link(z.o); z.seed=seed
    def dat(z,vt,t):
        u=(t%T)/T; vt=V(vt); f=(z.O.location-vt); f.z=0; f.normalize(); r=V((0,0,1)).cross(f); z.q.rotation_euler=Matrix((r,V((0,0,1)),f)).transposed().to_euler(); z.q.location=vt+V((0,0,z.cao*.5))+f*.012; z.o.location=vt+V((0,0,z.cao*.45))+f*.05
        for a in z.di:
            if a[1] is None: a[0].outputs[0].default_value=1-u
            else: a[0].inputs['Location'].default_value=(a[3],a[3]*1.7-(u-a[2]*0+(0 if a[2]==1 else -1))*T*a[1]*.62*1.25,0)
        z.l.energy=z.e*(1+.16*S(t,7,z.seed)+.10*S(t,13,z.seed*2)+.07*S(t,23))
def da_nau(z):
    """da Đỗ Thạch Kiên: bớt hồng, kéo về nâu ấm đều màu"""
    import colorsys
    for im in {n.image for m in z.than.data.materials for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and n.image and n.image.colorspace_settings.name=='sRGB'}:
        n=im.size[0]*im.size[1]; p=np.empty(n*4,'f4'); im.pixels.foreach_get(p); p=p.reshape(-1,4); r,g,b=p[:,0],p[:,1],p[:,2]; mx=p[:,:3].max(1); mn=p[:,:3].min(1); sa=(mx-mn)/np.maximum(mx,1e-4); ti=lambda x,a,b_:np.clip((x-a)/(b_-a),0,1)
        w=ti(sa,.24,.36)*ti(mx,.40,.55)*(r>=g)*ti(g-b,-.06,.0)*ti(.80-g/np.maximum(r,1e-4),0,.08); L=p[:,:3]@np.array((.35,.5,.15),'f4'); dich=np.stack([L*1.33,L*.91,L*.61],1)*.91; w=(w*.8)[:,None]; p[:,:3]=np.clip(p[:,:3]*(1-w)+dich*w,0,1); im.pixels.foreach_set(p.ravel()); im.update(); print('KQ da',im.name,float(w.mean()))
HE={}
def canh(f): HE[f.__name__]=f; return f
CL=(1,.90,.78); LA=(.70,.80,1); CAM=(1,.55,.25)
def goc_chan(b): return -8 if b=='r' else 8
def co_so(z,**k): return dict(dict(vt=(0,0,-.012),xoay=(0,0,0),spine=(0,0,0),dau=(0,0,0),vai=dict(l=(0,0,0),r=(0,0,0))),**k)
def noi_quai(d,k,u0=.70):
    """nới rộng quai đèn (phần trên u0) để hai dây nằm ngoài nắm tay"""
    for v in d.o.data.vertices: v.co.y*=1+(k-1)*em((v.co.z/d.dai-u0)/(.93-u0))
@canh
def hai_dang():
    K=Khung(0,(202,378),350,400,400,(1088,1088)); z=Tuong(D+'le_hai_trieu/co-xuong.glb'); den=Do(D+'le_hai_trieu/do-cam-tay.glb',.225,(-1,-.06),(.9,1)); riu=Do(D+'le_hai_trieu/do-cam-tay.glb',.40,(-.06,1),(0,.2)); z.ban('l',riu.rc); noi_quai(den,1.35); z.vay(.325,.545); z.nach()
    F={b:z.H['foot_'+b].z for b in 'lr'}; q=lambda x,sau,b:tuple(V((*K(x,0,sau)[:2],F[b])))
    p=co_so(z,xoay=(0,0,0),spine=(0,-3,0),dau=(0,4,-3),vai=dict(l=(0,0,0),r=(-20,0,0)),chan=dict(r=(q(166,.0,'r'),-22),l=(q(245,.02,'l'),22)),tay=dict(r=(tuple(K(97,24,.05)),(0,-1,.0),(.6,0,-.8),None,1.),l=(tuple(K(274,204,.08)),(.10,-.1,1),(0,-1,0),(-.6,1,.2),1.)))
    p=chon_tay(z,p,'l'); p=chon_tay(z,p,'r')
    l=bpy.data.lights.new('den','POINT'); l.color=(1,.62,.25); l.shadow_soft_size=.04; ol=bpy.data.objects.new('den',l); s.collection.objects.link(ol)
    z.THANG=dict(l=0.)
    def ham(t):
        h=cho(t,.5,1.5,3.0,4.4); gi=cho(t,.85,1.75,3.15,4.25); q=tho_(p,t); q=them_(q,tay_r=(.05*h,-.030*math.sin(math.pi*2*h*.5)+.05*h,.014*h),tay_l=tuple(K(243-2*gi,162-30*gi,.133-.018*gi)-K(274,204,.08)),vt=(0,-.014*h,-.006*h),xoay=(0,0,4*h),spine=(0,2.5*h,5*h),dau=(0,-3*h,16*cho(t,.4,1.2,2.0,2.8)-20*cho(t,2.4,3.3,3.9,4.8)))
        # khuỷu gập sẵn, rìu dựng cạnh vai trái cả vòng nên cổ tay luôn thẳng; đến nhịp thì giơ rìu lên
        g_=math.radians(17-13*gi); e=V((.32-.36*gi+.02*S(t,2,.6),math.sin(g_),math.cos(g_))).normalized(); l_=list(q['tay']['l']); l_[1]=tuple(-e); l_[3]=tuple(V((-.35,.62,-.9)).lerp(V((-.3,.9,-.6)),gi)); q['tay']['l']=tuple(l_)
        G=z.the(q); a=.15*S(t,4)*(.55+.45*h); b=.07*S(t,4,1.2); dn=V((-.31-.03*h-b*.6,-a,1)).normalized(); g=G['r']; den.dat(g+V((-.009,.004,.013)),dn,(1,0,0),.965); ol.location=g-dn*.15+V((.03,0,0)); l.energy=1.7*(1+.10*S(t,6)+.08*S(t,11,1.)+.35*h)
        riu.dat(G['l'],e,V((.62,1,0)).cross(e),.24)
    den_bo(K,(-1.3,2.0,2.0,60,(.95,.92,1)),(1.8,1.0,1.4,18,LA),[(1.4,1.6,-1.5,50,(.75,.70,1)),(-1.4,1.4,-1.3,40,CAM)],((.40,.42,.52),.55))
    return K,ham,NG+'khung_hai_dang.png'
@canh
def lam_uoc():
    K=Khung(0,(177,370),338,400,400,(1088,1088)); z=Tuong(D+'kieu_thanh_moc/co-xuong.glb'); cung=Do(D+'kieu_thanh_moc/do-cam-tay.glb',.55,(-1,.0),(.42,.52)); ten=Do(D+'kieu_thanh_moc/do-cam-tay.glb',.455,(.08,1),(.3,.6)); z.ban('l',.011); z.ban('r',.008)
    P=np.array([v.co for v in cung.o.data.vertices]); MUT=[V(P[P[:,2].argmin()]),V(P[P[:,2].argmax()])]; cung.o.shape_key_add(name='goc'); sk=cung.o.shape_key_add(name='cong'); CO=lambda c:V((c[0],c[1]-.075*(abs(c[2]-.387)/.4)**2,.387+(c[2]-.387)*(1-.05*(abs(c[2]-.387)/.4)**2))); [setattr(sk.data[i_],'co',CO(c_)) for i_,c_ in enumerate(P)]; day=bpy.data.curves.new('day','CURVE'); day.dimensions='3D'; day.bevel_depth=.0016; sp=day.splines.new('POLY'); sp.points.add(2); od=bpy.data.objects.new('day',day); s.collection.objects.link(od); m=bpy.data.materials.new('day'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(.45,.34,.2,1); day.materials.append(m)
    F={b:z.H['foot_'+b].z for b in 'lr'}; q=lambda x,sau,b:tuple(V((*K(x,0,sau)[:2],F[b])))
    dc=V((.0,.06,.99)); dt=(K(140,236,.13)-K(74,190,.02))
    p=co_so(z,vt=(0,.012,-.012),dau=(0,3,0),spine=(0,-1,0),chan=dict(r=(q(143,-.02,'r'),-24),l=(q(229,.04,'l'),26)),tay=dict(r=(tuple(K(104,208,.10)),tuple(-dt.normalized()),(0,1,0),(-.5,-1,.1),1.),l=(tuple(K(290,147,.11)),tuple(-dc),(.71,-.7,.12),(-.1,.6,-1),1.)))
    p=chon_tay(z,p,'r')
    z.THANG=dict(l=0.,r=0.); A=math.radians(76); hg=V((math.cos(A),math.sin(A),.0)).normalized(); W=V((-math.sin(A),math.cos(A),0)); NGHIENG=math.radians(4)
    NG_=(V((0,0,1))*math.cos(NGHIENG)-W*math.sin(NGHIENG)).normalized(); NEO=V((0.106,-.004,.762)); GL=V((0.158,.425,.757)); e_=(GL-NEO).normalized(); KT=dict(r=(q(128,-.02,'r'),-14),l=(q(236,.02,'l'),30))
    # cung thủ thật: ngực vuông góc đường tên, vai trước chỉ về mục tiêu, lưng thẳng, khuỷu tay kéo nằm trên đường tên
    def ngam(keo,ha=0.):
        gl=(GL-e_*.135+V((0.1,.02,-.050))).lerp(GL,keo); GR=(gl-e_*.085).lerp(NEO,keo)
        return dict(p,vt=(-.010,-.006,-.040),xoay=(0,0,-5),spine=(0,-2.5,-8-3*keo),dau=(0,1,62+8*keo),chan=KT,vai=dict(l=(0,0,0),r=(0,0,-10*keo)),tay=dict(l=(tuple(gl),tuple(-NG_),(.45,.88,.02),(-.1,.0,-1),1.),r=(tuple(GR),tuple(-NG_),tuple((W*.80-hg*.45).normalized()),(lerp(.7,-.45,keo),-1,lerp(.05,.32,keo)),.92)))
    na=ngam(0.); keo=ngam(1.); bung=dict(keo,dau=(0,1,70),tay=dict(l=keo['tay']['l'],r=(tuple(NEO-e_*.050+V((-.004,0,.004))),*keo['tay']['r'][1:4],.55)))
    cho_=dict(p,chan=KT,vt=(-.006,-.002,-.034),xoay=(0,0,-5),spine=(0,-1,-7),dau=(0,2,34),tay=dict(l=((.17,.350,.62),tuple((-NG_).lerp(V((0,-.05,-1)),.5)),(.6,.6,.05),(-.1,.4,-1),1.),r=((.225,-.055,.635),(-.2,-.75,-.55),(.2,.5,-.75),(-.9,-.55,-.55),1.)))
    ong=dict(cho_,spine=(0,-1,-9),dau=(0,2,30),vai=dict(l=(0,0,0),r=(-10,0,0)),tay=dict(l=((.17,.345,.60),*cho_['tay']['l'][1:]),r=((-.010,-.140,.850),(.20,-.55,.70),(-.5,.45,.6),(.25,-1,-.05),1.)))
    # rút tên: nhấc thẳng khỏi ống, mũi tên trôi sau vai rồi lật qua vai ra trước
    rut=dict(cho_,vai=dict(l=(0,0,0),r=(-8,0,0)),tay=dict(l=ong['tay']['l'],r=((.070,-.175,.880),(.75,-.35,.25),(-.15,.75,.45),(.15,-1,-.30),1.)))
    ha_=dict(cho_,tay=dict(l=cho_['tay']['l'],r=((.180,-.150,.760),(.30,-.75,-.10),(.10,.75,-.10),(-.05,-1,-.35),1.)))
    HT=[(3.70,V((-.25,.30,-.92))),(3.95,V((-.88,-.10,.20))),(4.09,V((-.62,-.42,.60))),(4.22,V((.42,-.42,.62))),(4.34,V((.75,.45,.28))),(4.55,V((.18,.88,-.36)))]
    def huong_rut(t):
        for (a_,u_),(b_,v_) in zip(HT,HT[1:]):
            if t<=b_: w=max(0,(t-a_)/(b_-a_)); g_=u_.angle(v_); return (u_*math.sin((1-w)*g_)+v_*math.sin(w*g_)).normalized()
        return HT[-1][1].normalized()
    MOC=[(0,p,'s'),(.20,p,'s'),(.75,cho_,'s'),(1.10,na,'s'),(1.85,keo,'s'),(2.75,keo,'s'),(2.80,bung,'l'),(3.10,bung,'s'),(3.62,ong,'s'),(3.70,ong,'s'),(3.95,rut,'s'),(4.18,ha_,'s'),(4.45,cho_,'s'),(5.0,p,'s')]; THA=2.75
    huong_ten={0:dt.normalized()}; bay={}
    def ham(t):
        t%=T; q=nhip(MOC,t,T) if t>0 else p; run=.0012*S(t,43)*cho(t,1.8,2.1,2.7,2.75); q=them_(tho_(q,t,.5*(1-cho(t,1.0,1.6,3.0,3.5))),tay_r=(0,run,run),tay_l=(0,0,run)); G=z.the(q); w=em((t-.25)/.80)*(1-em((t-3.15)/1.4)); f=V((0,1,0)).lerp(hg,w); f.z=0; f.normalize(); up=dc.lerp(NG_,w).normalized(); xb=math.radians(10)*(1-em((t-.95)/.25)*(1-em((t-THA)/.16))); fx=Q(up,xb)@f; cung.dat(G['l'],up,fx.cross(up),.452); bpy.context.view_layer.update(); M=cung.o.matrix_world; kd=em((t-1.10)/.75) if t<=THA else max(0,math.exp(-14*(t-THA))*math.cos(70*(t-THA))); sk.value=kd; sk.slider_min=-1; a,b=[M@c.lerp(CO(c),kd) for c in MUT]
        kd=1. if 1.10<=t<=THA else 0.; tay=G['r']; giua=(a+b)/2
        if t>THA: u=t-THA; x=math.exp(-9*u)*math.cos(60*u); giua=giua-f*.03*x
        g=giua if not kd else tay
        if .90<t<1.10: g=giua.lerp(tay,em((t-.90)/.20))
        [setattr(sp.points[i],'co',(*c,1)) for i,c in enumerate((a,g,b))]
        ten.o.hide_render=False
        if t<=THA:
            e=(G['l']+NG_*.044-tay).normalized(); nh=em((t-.25)/.75); dd=dt.normalized().lerp(V((.12,.92,-.32)),em(t/.0001) if 0 else em((t-.22)/.5)).normalized().lerp(e,em((t-.70)/.40)).normalized(); u_=lerp(.42,.03,em((t-.42)/.44)); ten.dat(tay,dd,(0,0,1) if nh>.5 else (1,0,0),u_)
            if t>THA-.02: bay['v']=(V(tay),V(e))
        elif t<3.70:
            if 'v' not in bay: k_=z.the(keo); bay['v']=(V(k_['r']),(k_['l']+NG_*.044-k_['r']).normalized()); z.the(q)
            u=t-THA; g0,e=bay['v']; ten.dat(g0+e*(6.5*u),e,(0,0,1),.03); ten.o.hide_render=u>.35
        else:
            dd=huong_rut(t).lerp(dt.normalized(),em((t-4.50)/.48)).normalized(); w=em((t-4.52)/.46); ten.dat(tay,dd,V((0,1,.0)).lerp(V((1,0,0)),em((t-4.2)/.4)),lerp(lerp(.12,.04,em((t-4.20)/.10)),.42,w))
    den_bo(K,(-1.2,2.2,1.8,60,(1,.96,.85)),(1.8,1.0,1.5,22,(.85,1,.85)),[(-1.3,2.0,-1.4,75,(1,.92,.65)),(1.5,1.4,-1.3,30,(.75,1,.7))],((.52,.58,.48),.6)); return K,ham,NG+'khung_lam_uoc.png'
LUA=[]
def no_lua(t): u=(t%T)-1.62; return .0 if u<0 else em(u/.10)*math.exp(-1.5*max(0,u-.25))*(1-em((u-2.2)/.8))
@canh
def sa_lu():
    K=Khung(0,(196,374),343,400,400,(1088,1088)); z=Tuong(D+'sa_nhuoc_lan/co-xuong.glb'); bat=Do(D+'sa_nhuoc_lan/do-cam-tay.glb',.075,(-1,.0),(0,.1)); duoc=Do(D+'sa_nhuoc_lan/do-cam-tay.glb',.90,(.0,1),(.5,.7)); z.ban('l',.013); z.ban('r',.0); z.vay(.14,.54)
    for v in duoc.o.data.vertices: v.co.x*=.75; v.co.y*=.75
    F={b:z.H['foot_'+b].z for b in 'lr'}; q=lambda x,sau,b:tuple(V((*K(x,0,sau)[:2],F[b])))
    p=co_so(z,vt=(0,-.05,-.012),dau=(0,3,0),chan=dict(r=(q(156,.0,'r'),-16),l=(q(236,.03,'l'),14)),tay=dict(r=(tuple(K(112,172,.14)),(.35,.93,-.2),(0,0,1),(-.6,-.2,-1),.16),l=(tuple(K(272,147,.11)),(.0,.0,-1),(.7,-.7,0),(-.2,.5,-1),1.)))
    L=[]; HIT=1.62; gx=lambda t:em((t-.55)/.72)*(1-em((t-1.40)/.22)**1.6) if t<HIT else .0
    # dộng gậy đuốc xuống cát: nhấc cao, nện, người nhún theo; lửa bùng do dong_goi.py vẽ theo LUA
    def ham(t):
        if not L:
            L.extend((Lua(.165,.125,s.camera,1.,1.5),Lua(.175,.14,s.camera,5.,1.6)))
            for x_ in L: x_.q.hide_render=True
        t%=T; k=gx(t); u=t-HIT; n=math.exp(-5.5*u)*math.cos(11*u) if u>0 else em((t-1.45)/.17); n*=1-em((t-3.2)/1.); h=em((t-1.55)/.40)*(1-em((t-3.0)/1.25)); no=no_lua(t)
        q=tho_(p,t); q=them_(q,vt=(.0,-.012*k+.004*n,.010*k-.030*n),spine=(0,-7*k+9*n-2*h,-5*k-6*h),dau=(0,-5*k+4*n-3*h,5*k-6*h),vai_l=(-9*k,0,0),vai_r=(-6*h,0,0),tay_r=(.045*h+.01*k,-.020*h,+.030*k*(1-h)+.135*h-.012*n+.003*S(t,2,.5)),tay_l=(.02*k,.012*k,.080*k-.004*n)); G=z.the(q); g=G['r']+V((0,0,.002)); bat.dat(g,(0,0,1),(1,0,0),.0)
        e=V((-.03+.05*k,.02+.05*k,1)); duoc.dat(G['l'],e,(1,0,0),(147-374)/-343/.90); c=duoc.o.location+e.normalized()*.90
        for x_,o_,t_ in ((L[0],g+V((0,0,.056)),t),(L[1],c+V((0,0,-.018)),t+1.7)): x_.dat(o_,t_); x_.l.energy*=1.5*(.8+1.5*no)
        LUA[:]=[g+V((0,0,.054)),c+V((0,0,-.016))]
    den_bo(K,(-1.2,2.0,2.0,55,(1,.90,.75)),(1.8,1.0,1.5,24,(1,.85,.7)),[(1.4,1.8,-1.4,60,(1,.7,.4)),(-1.4,1.5,-1.3,45,(1,.6,.35))],((.60,.50,.42),.6)); return K,ham,NG+'khung_sa_lu.png'
@canh
def thach_tran():
    K=Khung(0,(185,366),338,400,400,(1088,1088)); z=Tuong(D+'do_thach_kien/co-xuong.glb',.019); da_nau(z); bua=Do(D+'do_thach_kien/do-cam-tay.glb',.67,None,(.6,1)); r=.0193/.6*.67; z.ban('l',r); z.ban('r',r)
    F={b:z.H['foot_'+b].z for b in 'lr'}; q=lambda x,sau,b:tuple(V((*K(x,0,sau)[:2],F[b])))
    p=co_so(z,vt=(.0,-.02,-.06),xoay=(0,2,0),spine=(0,11,0),dau=(0,-9,0),vai=dict(l=(0,0,-14),r=(0,0,14)),chan=dict(r=(q(120,-.03,'r'),-24),l=(q(253,-.03,'l'),24)),tay=dict(r=(tuple(K(186,155,.20)),(0,.0,-1),(-.3,1,0),(-.3,-1,-.4),1.),l=(tuple(K(186,176,.20)),(0,.0,-1),(-.3,-1,0),(-.3,1,-.4),1.)))
    p['doi']=True; z.THANG=dict(l=0.,r=0.)
    B=[None]; DAP=2.02
    def ham(t):
        if B[0] is None: B[0]=Bui(V((.21,-.02,0)),s.camera,mau=(.40,.30,.34))
        n=em((t-.55)/.95)*(1-em((t-1.86)/.16)**1.5) if t<DAP else 0.; u=t-DAP; x=em(u/.10)*(1-em((u-.35)/1.1)) if u>0 else 0.; g=.012*math.exp(-7*u)*math.sin(50*u) if u>0 else 0.
        q=tho_(p,t,1-n); q=them_(q,vt=(0,0,.046*n-.025*x+g*.4),spine=(0,-11*n+7*x,0),dau=(0,-1*n-7*x,0),tay_r=(-.015*n+.01*x,0,.128*n-.012*x*0),tay_l=(-.015*n+.01*x,0,.128*n)); G=z.the(q,8); c=(G['l']+G['r'])/2; z0=.128*n
        bua.dat(c,(-.02-.05*n,0,1),(1,0,0),(c.z+.012-z0*1.)/.67 if n<1e-3 else ham.u); ham.u=ham.u if n>1e-3 else (c.z+.012)/.67; B[0](u if u>0 else -1)
    ham.u=.93
    den_bo(K,(-1.2,2.0,2.0,60,(1,.93,.88)),(1.8,1.0,1.5,24,(.85,.75,1)),[(1.4,1.7,-1.4,60,(.72,.5,1)),(-1.4,1.5,-1.3,55,(1,.55,.25))],((.46,.40,.50),.6)); return K,ham,NG+'khung_thach_tran.png'
def manh(o,k):
    for v in o.o.data.vertices: v.co.x*=k; v.co.y*=k
    o.rc*=k
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
def vung_toc(z):
    P,C=z.du_lieu(); x,y,h=P.T; S_=np.stack([z.lan(C[:,i],5) for i in range(3)],1); r,g,b=S_.T; rg=r/np.maximum(g,1e-3); rb=r/np.maximum(b,1e-3)
    ta=np.array(z.H['upperarm_l']); tb=np.array(z.H['hand_l']); tt=np.clip((P-ta)@(tb-ta)/((tb-ta)@(tb-ta)),0,1); da=np.linalg.norm(P-ta-tt[:,None]*(tb-ta),axis=1)
    do_=(rg>3.3); nau=(rb>3.4)&(rg>1.6)&~do_
    dai=(rg>2.6)&(h>.70)&(h<.90)&(((x<-.005)&(y>.055))|(y>.13)) # dải băng
    sau=(x<-.045)|((x<-.022)&(h<.84)&(h>.76)&(np.abs(y)<.12))|((y>.085)&(h<.90))|((h>.925)&(x<.0))
    m=(h>.56)&sau&(nau|dai)&~((da<.055)&(tt>.02)&(x>-.045)); m=z.lan(m,6)>.5; m&=~((da<.045)&(x>-.045))
    a,b_=z.trung[z.canh[:,0]],z.trung[z.canh[:,1]]; mt=np.zeros(z.trung.max()+1,bool); mt[z.trung[m]]=True; k=mt[a]&mt[b_]; n=len(mt); _,lb=connected_components(coo_matrix((np.ones(k.sum()),(a[k],b_[k])),shape=(n,n)),directed=False); dem=np.bincount(lb[mt]); lon=dem.argmax(); m2=mt&(lb==lon)
    # lấp lỗ: vùng không phải tóc mà bị tóc bao kín
    k=~m2[a]&~m2[b_]; _,lb=connected_components(coo_matrix((np.ones(k.sum()),(a[k],b_[k])),shape=(n,n)),directed=False); dem=np.bincount(lb[~m2],minlength=lb.max()+1); m2|=(dem[lb]<1200)&~m2
    return m2[z.trung]
def ma_(rc=.012,khoeo=False):
    """tóc giữ nguyên khối Tripo đúc, chỉ tách khỏi cổ lông và áo choàng ở chỗ khuất rồi gắn chuỗi xương theo dáng rủ tự nhiên"""
    z=Tuong(D+'ma_phi_van/co-xuong.glb',rc); toc=vung_toc(z); P,C=z.du_lieu(); x,y,h=P.T; S_=np.stack([z.lan(C[:,i],4) for i in range(3)],1); r,g,b=S_.T
    da=np.full(len(P),9.)
    for b_ in 'lr': ta,tb=np.array(z.H['upperarm_'+b_]),np.array(z.H['hand_'+b_]); tt=np.clip((P-ta)@(tb-ta)/((tb-ta)@(tb-ta)),0,1); da=np.minimum(da,np.where(tt>.12,np.linalg.norm(P-ta-tt[:,None]*(tb-ta),axis=1),9.))
    ao=(r>g*3.)&(x<-.0)&((h>.30)|(x<-.045)); ao|=(h<.70)&(x<-.058); ao&=(h>.26)&(h<.76)&~toc; ao=(z.lan(ao,4)>.45)&(x<.02)&(h<.76)&(h>.26)&~toc&(da>.062)
    vien=(z.lan(ao,7)>.02)&(h<.70)&(h>.24)&(x<-.004)&(da>.047)&~toc&((np.abs(y)>.125)|(h<.34)|(x<-.05)); ao|=vien; ao|=(z.lan(ao,3)>.5)&~toc&(da>.047)&(h>.24)&(h<.76)
    print('KQ cat',z.cat(toc,.84),z.cat(ao,.66),'vun',z.bo_vun(np.ones(len(P),bool),60))
    # mặt trong (lộ ra ở chỗ tách): tóc tối màu, không để đen kịt
    for q in z.than.data.materials:
        t=q.node_tree; o=[n for n in t.nodes if n.type=='OUTPUT_MATERIAL'][0]; c=o.inputs[0].links[0].from_socket; mx=t.nodes.new('ShaderNodeMixShader'); ge=t.nodes.new('ShaderNodeNewGeometry'); tr=t.nodes.new('ShaderNodeEmission'); im=[n for n in t.nodes if n.type=='TEX_IMAGE' and n.image and n.image.name.startswith('Color')][0]; tr.inputs[1].default_value=.42; t.links.new(im.outputs[0],tr.inputs[0]); t.links.new(ge.outputs['Backfacing'],mx.inputs[0]); t.links.new(c,mx.inputs[1]); t.links.new(tr.outputs[0],mx.inputs[2]); t.links.new(mx.outputs[0],o.inputs[0])
    vt_=(z.lan((r>g*2.6)&(x>.015)&(h>.27)&(h<.57)&(np.abs(y)<.09),5)>.12)&(x>.03)&(h<.56); i_=np.where(vt_)[0]; t_=np.clip((.55-h[i_])/.13,0,1); t_=t_*t_*(3-2*t_)*.97; l_=np.clip(y[i_]/.10+.75,.15,1) if khoeo else np.clip(y[i_]/.10+.5,0,1)
    z.bo_tay(.19,.60); z.gan(i_,dict(pelvis=1-t_,thigh_l=t_*l_,thigh_r=t_*(1-l_))); me_=z.than.data; [setattr(me_.vertices[int(a)],'co',me_.vertices[int(a)].co+z.than.matrix_world.inverted().to_3x3()@V((.007*float(b),0,0))) for a,b in zip(i_,t_)]; z.chuoi('ao',[(-.03,0,.74),(-.055,0,.58),(-.075,0,.42),(-.09,0,.28),(-.095,0,.15)],'spine_05',ao); z.du_lieu(); z.chuoi('toc',[(-.065,.02,.945),(-.105,.03,.87),(-.12,.05,.79),(-.13,.07,.70),(-.135,.085,.61)],'head',toc); print('KQ toc',toc.sum(),'ao',ao.sum()); return z
def cat_gian(z,ham,ts,lan_=4.,dai=.03):
    """xoá các mặt bị kéo giãn quá mức khi vào thế (chỗ Tripo đúc dính hai món với nhau), rồi xoá mẩu vụn"""
    import bmesh; me=z.than.data; n=len(me.vertices); X=np.zeros(len(me.polygons),bool); F=np.array([list(p.vertices) for p in me.polygons]); R0=np.empty(n*3,'f4'); me.vertices.foreach_get('co',R0); R0=R0.reshape(-1,3); L=lambda R:np.stack([np.linalg.norm(R[F[:,i]]-R[F[:,(i+1)%3]],axis=1) for i in range(3)],1); l0=L(R0)
    for t in ts:
        ham(t); bpy.context.view_layer.update(); e=z.than.evaluated_get(bpy.context.evaluated_depsgraph_get()); m=e.to_mesh(); R=np.empty(n*3,'f4'); m.vertices.foreach_get('co',R); e.to_mesh_clear(); l=L(R.reshape(-1,3)); X|=((l>l0*lan_)&(l>dai)).any(1)
    bm=bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[bm.faces[int(i)] for i in np.where(X)[0]],context='FACES_ONLY'); bm.to_mesh(me); bm.free()
    F=F[~X]; z.canh=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); print('KQ gian',int(X.sum()),z.bo_vun(np.ones(n,bool),60))
def ta_truoc(z,mau,hem,eo,lech=.75,day=.009):
    """tà vải phía trước nằm phủ lên đùi: bám theo đùi thay vì để đùi đâm xuyên"""
    P,C=z.du_lieu(); x,y,h=P.T; S_=np.stack([z.lan(C[:,i],4) for i in range(3)],1); v=(z.lan(mau(*S_.T)&(x>.0)&(h>hem-.03)&(h<eo+.02)&(np.abs(y)<.11),5)>.12)&(x>.0)&(h<eo+.01); i=np.where(v)[0]; t=np.clip((eo-h[i])/.13,0,1); t=t*t*(3-2*t)*.97; l=np.clip(y[i]/.10+lech,.0,1); z.gan(i,dict(pelvis=1-t,thigh_l=t*l,thigh_r=t*(1-l))); M=z.than.matrix_world.inverted().to_3x3()
    for a,b in zip(i,t): q=z.than.data.vertices[int(a)]; q.co=q.co+M@V((day*float(b),0,0))
    print('KQ ta',len(i),round(float(h[i].min()),3) if len(i) else 0)
def gio(tx,ax): return {**{f'toc{k+1}':v for k,v in enumerate(tx)},**{f'ao{k+1}':v for k,v in enumerate(ax)}}
def chan_(z,K,r,l,gr,gl): return dict(r=(tuple(V((*K(r[0],0,r[1])[:2],z.H['foot_r'].z))),gr),l=(tuple(V((*K(l[0],0,l[1])[:2],z.H['foot_l'].z))),gl))
@canh
def ky_nguyen():
    K=Khung(-20,(232,368),302,400,400,(1088,1088)); z=ma_(); giao=Do(D+'ma_phi_van/do-cam-tay.glb',1.2,None,(.3,.5)); manh(giao,.62); z.ban('r',.012); z.ban('l',.004)
    d=(K(133,8,.14)-K(167,370,.06)).normalized()
    p=co_so(z,xoay=(0,0,0),dau=(0,2,4),chan=chan_(z,K,(188,-.03),(284,.05),-34,14),them=gio([(6,3,0),(9,2,0),(9,0,0),(6,0,0)],[(7,5,0),(13,6,0),(12,4,0),(8,0,0)]),tay=dict(r=(tuple(K(148,172,.10)),tuple(-d),(.8,.6,0),(-.3,-.8,-.8),1.),l=(tuple(K(288,238,.02)),(-.75,.1,-.35),(.1,-.9,-.3),(-.7,1,-.1),1.12)))
    p=chon_tay(z,p,'r',(1,.2,0))
    def ham(t):
        h=cho(t,.7,1.45,3.3,4.3); lac=S(t,10)*cho(t,1.5,1.8,2.9,3.3); g=em((t-.35)/.35)*(1-em((t-.7)/.4)); q=song(tho_(p,t,1-.5*h),t); q=them_(q,vt=(0,.0,-.020*g+.006*h),spine=(0,5*g-9*h,-5*h),dau=(0,-3*g-3*h,3*h),vai_r=(-10*h,0,0),tay_r=V((.05,.07,.31))*h+V((.125,.045,-.125*(1-h)+.065*h))*(4*h*(1-h))+V((0,0,.022*lac-.0*g)),tay_l=V((.02,-.0,.06))*h)
        r=list(q['tay']['r']); r[3]=tuple(V((-.3,-.8,-.8)).lerp(V((-.1,-1,-.5)),h)); q['tay']['r']=tuple(r); e=d.lerp(V((.12,.92,.34)),em((h-.02)/.70)).normalized(); r[1]=tuple(-e); q['tay']['r']=tuple(r); G=z.the(q); giao.dat(G['r'],e,(-1,0,0),.545-.075*h)
    cat_gian(z,ham,(0,1.,1.8,3.7)); den_bo(K,(-1.2,2.0,2.0,55,(1,.88,.80)),(1.8,1.0,1.5,24,(1,.75,.7)),[(1.4,1.8,-1.4,60,(1,.55,.40)),(-1.4,1.5,-1.3,45,(1,.45,.35))],((.52,.42,.44),.6)); return K,ham,NG+'khung_ky_nguyen.png'
SB=lambda K:den_bo(K,(-1.0,2.2,2.0,55,(1,.92,.84)),(1.6,1.0,1.8,26,(.88,.88,1)),[(1.2,1.8,-1.5,60,(1,.70,.40)),(-1.2,1.8,-1.5,60,(1,.70,.45))],((.56,.50,.50),.6))
def ghi(p,t,K,k):
    """hai người ghì vũ khí: xê dịch cùng chiều trên màn hình nên chỗ chạm không rời nhau"""
    x=(.030*S(t,1)+.009*S(t,3)+.0016*S(t,37)*(.6+.4*S(t,2)))*430/k; w=K.r*x; ve=1 if K.az<0 else -1; q=song(tho_(p,t,.8),t,11,11,3); return them_(q,vt=tuple(w*1.1+V((0,0,-.008*abs(S(t,1))))),spine=(0,ve*x*150,0),dau=(0,-ve*x*110,0),tay_r=w+V((0,0,.0012*S(t,41))),tay_l=w+V((0,0,.0012*S(t,41))))
CHAM=2.05
def don(t):
    """nhịp ra đòn: (lấy đà 0..1, rung sau khi chạm 0..1, dội ra 0..1); chạm đúng lúc CHAM"""
    t%=T; u=t-CHAM; da=em((t-.65)/.85)*(1-max(0,min(1,(t-1.86)/(CHAM-1.86)))**1.8); sau=0 if u<0 else math.exp(-3.2*u)*(1-em((u-1.2)/.8)); doi=0 if not 0<u<.42 else math.sin(math.pi*u/.42)**1.5; return da,sau,doi
def xoay_vk(q,K,b,do_,dich):
    """xoay vũ khí cùng hai tay quanh chỗ nắm của tay b (độ, dương = ngược chiều kim đồng hồ trên màn hình) rồi dời đi"""
    R=Q(K.f,math.radians(do_)); G0=V(q['tay'][b][0]); q['tay']={c:(tuple(G0+R@(V(v[0])-G0)+V(dich)),tuple(R@V(v[1])),tuple(R@V(v[2])),v[3],v[4]) for c,v in q['tay'].items()}; return q
def buoc(q,K,b,lui,nhac):
    """nhấc chân b lên, lùi lại"""
    c=q['chan'][b]; q['chan'][b]=(tuple(V(c[0])+K.r*lui+V((0,0,nhac))),c[1]); return q
@canh
def bia_ma():
    K=Khung(-55,(762,505),430,1920,1080,(2560,1440)); z=ma_(khoeo=True); giao=Do(D+'ma_phi_van/do-cam-tay.glb',.98,None,(.3,.5)); manh(giao,.72); z.ban('r',.0105); z.ban('l',.0105); d=(K(955,120,.17)-K(622,360,.10)).normalized()
    p=co_so(z,vt=tuple(V((K(790,0,0).x,K(790,0,0).y,-.092))-V((.04,0,0))),xoay=(0,6,-6),spine=(0,4,-14),dau=(0,-6,42),chan=chan_(z,K,(676,-.02),(868,.02),-40,20),them=gio([(0,16,0),(0,14,0),(0,10,0),(0,4,0)],[(-6,22,0),(-6,24,0),(0,14,0),(0,-6,0)]),tay=dict(r=(tuple(K(768,253,.14)),tuple(-d),(.3,1,0),(-.8,-.8,.0),1.),l=(tuple(K(862,200,.17)),tuple(-d),(.3,-1,.3),(.1,.3,-1),1.)))
    p=chon_tay(z,p,'r'); p=chon_tay(z,p,'l',(.2,-.5,.8)); z.THANG=dict(l=0.,r=0.)
    def ham(t):
        a,b,c=don(t); w=K.r; L=.135*a+.022*c; q=them_(ghi(p,t,K,430),vt=tuple(-w*(.095*a+.014*c)+V((0,0,-.012*a-.022*b))),spine=(0,-9*a+5*b,-9*a),dau=(0,4*a-3*b,9*a)); q=xoay_vk(q,K,'r',-13*a-3*c,-w*L+K.f*(.018*a)+V((0,0,-.022*a+.0022*b*S(t,53)))); q=buoc(q,K,'l',-.075*em(a),.045*math.sin(math.pi*min(1,max(0,a)))**1.)
        G=z.the(q); g=G['r']; giao.dat(g,(G['l']-G['r']),(1,0,0),.44)
    cat_gian(z,ham,(0,1.2,1.7,3.7)); SB(K); return K,ham,NG+'bia_chinh.png'
@canh
def bia_le():
    K=Khung(55,(1190,505),450,1920,1080,(2560,1440)); z=Tuong(D+'le_hai_trieu/co-xuong.glb'); riu=Do(D+'le_hai_trieu/do-cam-tay.glb',.62,(-.06,1),(0,.2)); manh(riu,.66); r=riu.rc*.9; z.ban('l',r); z.ban('r',r); z.vay(.325,.545); d=(K(1000,90,.20)-K(1215,305,.12)).normalized()
    p=co_so(z,vt=tuple(V((K(1152,0,0).x,K(1152,0,0).y,-.092))),xoay=(0,4,8),spine=(0,4,22),dau=(0,0,-26-22),chan=chan_(z,K,(1072,.02),(1286,-.02),-20,40),tay=dict(r=(tuple(K(1062,180,.204)),tuple(-d),(.3,1,0),(.1,-.3,-1),1.),l=(tuple(K(1187,272,.18)),tuple(-d),(.3,-1,.3),(-.8,.8,-.2),1.)))
    p=chon_tay(z,p,'r',(.2,.5,.8)); p=chon_tay(z,p,'l'); z.THANG=dict(l=0.,r=0.); yb=-K.r-V((0,0,1))
    def ham(t):
        a,b,c=don(t); w=K.r; q=them_(ghi(p,t,K,450),vt=tuple(w*(.085*a+.014*c)+V((0,0,-.006*a-.022*b))),spine=(0,-8*a+5*b,9*a),dau=(0,4*a-3*b,-9*a)); q=xoay_vk(q,K,'l',-20*a-4*c,w*(.045*a+.022*c)+V((0,0,.050*a+.0022*b*S(t,53)))); q=buoc(q,K,'r',.070*em(a),.045*math.sin(math.pi*min(1,max(0,a))))
        G=z.the(q); e=G['r']-G['l']; riu.dat(G['l'],e,yb.cross(e),.05)
    SB(K); return K,ham,NG+'bia_chinh.png'
@canh
def bia_do():
    K=Khung(-50,(310,1056),700,1920,1080,(2560,1440)); z=Tuong(D+'do_thach_kien/co-xuong.glb',.019); da_nau(z); bua=Do(D+'do_thach_kien/do-cam-tay.glb',.70,None,(.6,1)); ta_truoc(z,lambda r,g,b:(b>r*1.05)&(b>g*1.25),.28,.54); manh(bua,.80); r=.0193*.95; z.ban('l',r); z.ban('r',r); d=(K(112,722,.10)-K(503,505,.24)).normalized()
    p=co_so(z,vt=tuple(V((K(322,0,0).x,K(322,0,0).y,-.075))),xoay=(0,4,-6),spine=(0,6,-30),dau=(0,-4,24-(-30)),chan=chan_(z,K,(150,-.03),(480,.03),-40,18),tay=dict(r=(tuple(K(215,660,.15)),tuple(d),(.3,1,0),(-.8,-.8,.0),1.),l=(tuple(K(400,575,.26)),tuple(d),(.3,-1,.3),(.2,1,-.4),1.)))
    p=chon_tay(z,p,'r'); p=chon_tay(z,p,'l',(-.05,-.81,.59)); z.THANG=dict(l=0.,r=0.)
    # vác búa lên vai lấy đà rồi vung mạnh xuống trước mặt
    def ham(t):
        a,b,c=don(t-1.); w=K.r; q=tho_(p,t,1.6); q=them_(q,vt=tuple(-w*(.060*a-.030*b)+V((0,0,-.012*a-.030*b))),spine=(0,-8*a+7*b,-19*a+7*b),dau=(0,-7*a-3*b,19*a-6*b)); q=xoay_vk(q,K,'r',58*a-9*b*math.cos(9*(t-1-CHAM)),-w*(.105*a-.030*b)+K.f*(.062*a)+V((0,0,-.045*a-.020*b)))
        G=z.the(q); bua.dat(G['r'],G['r']-G['l'],K.f,.80)
    SB(K); return K,ham,NG+'bia_chinh.png'
@canh
def bia_bui():
    K=Khung(50,(1625,1050),692,1920,1080,(2560,1440)); z=Tuong(D+'bui_cu_moc/co-xuong.glb'); chuy=Do(D+'bui_cu_moc/do-cam-tay.glb',.74,(-1,.07),(0,.2)); r=chuy.rc*.85; z.ban('l',r); z.ban('r',r); z.bo_tay(.2,.60); print('KQ rc',chuy.rc); d=(K(1440,470,.24)-K(1808,722,.10)).normalized()
    p=co_so(z,vt=tuple(V((K(1640,0,0).x,K(1640,0,0).y,-.075))),xoay=(0,4,6),spine=(0,6,24),dau=(0,0,-36+18-6-24),chan=chan_(z,K,(1460,.03),(1790,-.03),-18,40),tay=dict(r=(tuple(K(1610,600,.28)),tuple(-d),(.3,1,0),(.1,-.8,-.8),1.),l=(tuple(K(1752,668,.24)),tuple(-d),(.3,-1,.3),(-.8,.8,.0),1.)))
    p=chon_tay(z,p,'r'); p=chon_tay(z,p,'l',(.61,.47,-.64)); z.THANG=dict(l=0.,r=0.)
    # vung chùy ra sau vai rồi quật xuống
    def ham(t):
        a,b,c=don(t+.65); w=K.r; q=tho_(p,t,1.6); q=them_(q,vt=tuple(w*(.060*a-.030*b)+V((0,0,-.012*a-.030*b))),spine=(0,-8*a+7*b,12*a-6*b),dau=(0,4*a-3*b,-12*a+5*b)); q=xoay_vk(q,K,'l',-58*a+9*b*math.cos(9*(t+.65-CHAM)),w*(.105*a-.030*b)+V((0,0,-.015*a-.020*b)))
        G=z.the(q); chuy.dat(G['l'],G['r']-G['l'],(1,0,0),.13)
    SB(K); return K,ham,NG+'bia_chinh.png'
VUNG=dict(hai_dang=(.10,1,0,1),lam_uoc=(0,.99,0,1),sa_lu=(.14,.84,0,1),thach_tran=(.10,.90,0,1),ky_nguyen=(0,.99,0,1),bia_ma=(.20,.56,.48,1),bia_le=(.46,.80,.48,1),bia_do=(.0,.36,0,.85),bia_bui=(.65,1,0,.85))
if __name__=='__main__':
    ten=sys.argv[1]; bong=os.environ.get('BONG'); K,ham,nen=HE[ten](); O=dung(int(os.environ.get('MAU','10'))); K.may(O); ti=float(os.environ.get('TI','.55')); s.render.resolution_percentage=int(100*ti); s.cycles.max_bounces=int(os.environ.get('NAY','3')); s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.04; s.cycles.use_adaptive_sampling=os.environ.get('TD','0')=='1'; s.cycles.denoising_prefilter='FAST'; s.cycles.pixel_filter_type='BLACKMAN_HARRIS'; s.cycles.filter_width=1.5
    import time
    if bong:
        bpy.ops.mesh.primitive_plane_add(size=30); q=bpy.context.object; q.is_shadow_catcher=True; q.name='san'; s.cycles.use_denoising=True; nen_((1,1,1),.55)
        for i,o_ in enumerate([o_ for o_ in bpy.data.objects if o_.type=='LIGHT']):
            if i==0: o_.data.size=1.6
            elif o_.data.type=='AREA': o_.hide_render=True
    ra=os.environ.get('RA'); ra=os.path.abspath(ra) if ra else None; FPS=60
    if ra: v=VUNG[ten]; s.render.use_border=True; s.render.use_crop_to_border=False; s.render.border_min_x,s.render.border_max_x,s.render.border_min_y,s.render.border_max_y=v
    ds=[i/FPS for i in range(int(os.environ.get('BD','0')),300,int(os.environ.get('BUOC','1')))] if ra else [float(x) for x in os.environ.get('THU','0').split(',')]
    if ra: s.render.image_settings.compression=15
    for t in ds:
        f=f'{ra}/{round(t*60):03d}.png' if ra else os.path.abspath(f'{ten}_{t:.2f}.png')
        if ra and os.path.exists(f): continue
        t0=time.time(); ham(t)
        if bong:
            for o_ in bpy.data.objects:
                if o_.type in('MESH','CURVE') and o_.name!='san': o_.visible_camera=False
        s.render.filepath=f; bpy.ops.render.render(write_still=True); print('KQ khung',t,round(time.time()-t0,1),flush=True)
