"""Vách Da: ông lính khiên lì đòn."""
import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from mac_do import *; import thu2
def giay(may, b, vl, vlq):
    n=may.n; F_=n.H['foot_'+b]; T=n.K['ball_'+b]; m=may
    def f(P):
        d=m.sdf(P,'chan_'+b,8)-.012; z=P[:,2]; T0=v(T)+[0,-.030,.018]; G0=v(F_)+[0,-.02,-.012]; ax=T0-G0; t=np.clip(((P-G0)@ax)/(ax@ax),0,1.12); q=P-G0-t[:,None]*ax; e=np.sqrt((q[:,0])**2+q[:,1]**2+(q[:,2]*1.25)**2)-(.040+.012*np.sin(np.clip(t,0,1)*2.6)); hh=np.clip(.5+.5*(d-e)/.03,0,1); d=d*(1-hh)+e*hh-.03*hh*(1-hh); d=np.maximum(d,z-F_.z-.10); de=np.maximum(d-.006,np.maximum(z-.012,-z-.010)); d=np.maximum(d,-z-.004); return np.minimum(d,de)
    c=(F_+T)/2; V_,F=m.nan(f,(c.x-.13,min(F_.y,T.y)-.16,-.02),(c.x+.13,F_.y+.12,F_.z+.12),.0055); o=m.vat('giay',V_,F,vl,m.theo(V_,'chan_'+b,8),muot=3); return o
def dung(n, phe=None):
    PHE[0]=phe; m=May(n); m.do_than(); H=n.H; ho=H['thigh_l'].z; eo=H['spine_02'].z; ng=H['upperarm_l'].z; go=H['calf_l'].z
    DA1,DA2,DA3='#a34f22','#6e2f18','#c98a4a'; vl1=vl_da(DA1,chi=True); vl2=vl_da(DA2); vl3=vl_da(DA3); vx=vl_xuong('#f3e4c0'); vv=vl_vai('#6d4c36',vien=None); day=vl_thung(); vp=vl_vai('#fff',phe=True,vien=('#efe0bd',.016)); 
    # quần, ủng
    for b in 'lr':
        O=Ong(m,'chan_'+b,H['thigh_'+b],H['calf_'+b]); C=Ong(m,'chan_'+b,H['calf_'+b],H['foot_'+b])
        O.ao('quan',vv,.30,1.05,.014,nep=.0035,so=4,seed=3); C.ao('quan2',vv,-.06,.45,.013,nep=.003,so=2)
        C.ao('ung',vl2,.18,1.02,lambda A,w:.017+.008*(1-w)**4,dt=.007); giay(m,b,vl2,day)
        for t,ch in ((.30,0),(.31,1)): C.quan('dayung',day,t,.95,4,.0055,.021,ch)
        A=Ong(m,'tay_'+b,H['upperarm_'+b],H['lowerarm_'+b],t0=-.25); E=Ong(m,'tay_'+b,H['lowerarm_'+b],H['hand_'+b])
        A.ao('tayao',vl_vai('#f0deb0'),.05,1.10,lambda a,w:.010+.007*(np.cos(2*a+15*w)*.5+.5)**1.6*mem(w*1.4)+.005*(np.cos(3*a-24*w+1)*.5+.5)**2,nep=.001,so=3); E.ao('tayao2',vl_vai('#f0deb0'),-.16,.40,lambda a,w:.0115+.007*(np.cos(2*a-13*w)*.5+.5)**1.6+.005*(np.cos(3*a+22*w)*.5+.5)**2,nep=.001,so=2)
        E.ao('bao',vl1,.33,1.0,lambda a,w:.0135-.0035*w**3,dt=.009)
        for t in (.44,.63,.84): E.quan('daybao',day,t,t+.03,2,.0048,.0145)
        # tay áo vảy xương
        rows=[]; NR=6; nA=13
        for i in range(NR):
            t=.13+.105*i; a=(np.arange(nA)+.5*(i%2))/nA*2*np.pi; P=A.diem(a,np.full(nA,t),.017+.0012*i); c=A.A+A.d*(t*A.L); rows.append((P,P-c,np.tile(-A.d,(nA,1))))
        P,N,U=(np.concatenate([x[k] for x in rows]) for k in range(3)); gi=m.sdf(P,'than',4)>.045; P,N,U=P[gi],N[gi],U[gi]; m.vay('vay',P,N,U,.048,.056,vl_xuong(theo_le='#b98f5c'),m.theo(P,'tay_'+b,14),day=.0055,nghieng=10)
    # áo màu phe, vạt dài tới gối
    def sdf_ao(P): d=m.sdf(P,'het',10)-.012; return np.maximum.reduce([d,ho+.03-P[:,2],P[:,2]-(H['neck_01'].z+.012-.6*abs(P[:,0])*0),abs(P[:,0])-(abs(H['upperarm_l'].x)+.045)])
    V_,F=m.nan(sdf_ao,(-.33,-.30,ho),(.33,.25,H['neck_01'].z+.04),.0075); m.vat('ao',V_,F,vl_vai('#fff',phe=True),muot=4)
    m.tam('vat',vp,0,360,ho+.065,go+.09,lambda A,w:.022+.010*w+nep_vai(A,w,.075,7,(7,11,17,23)),na=320,nz=70,xoe=.22,nep=0,dt=.006)
    # vảy hàng dưới giáp, phủ hông
    rows=[]
    for i in range(2):
        na=34; a=(np.arange(na)+.5*(i%2))/na*2*np.pi; z=np.full(na,ho+.004-.048*i); P=m.diem(a,z,.047,xoe=.24,nep=.006,so_nep=11); Q=m.diem(a,z+.02,.047,xoe=.24,nep=.006,so_nep=11); N=np.c_[np.sin(a),-np.cos(a),0*a]; rows.append((P,N,Q-P))
    P,N,U=(np.concatenate([x[k] for x in rows]) for k in range(3)); m.vay('vayhong',P,N,U,.066,.074,vl_da('#c06a28',theo_le='#8a4218',mon=False),m.W_ao(P),day=.006,nghieng=8)
    # giáp da bốn lớp ôm ngực
    zz=np.linspace(ng-.045,ho+.045,5)
    for i in range(4): m.tam('giap',vl1,0,360,zz[i]+.018,zz[i+1]-.004,lambda A,w,i=i:.024+.014*w+.0022*np.sin(3*A+i*2)*np.sin(5*w+i)+.0018*np.sin(11*A+i*5+4*w)+.003*np.clip((w-.88)/.12,0,1),na=120,nz=16,dt=.010)
    for i in range(4):
        for a in (-24,24):
            zk=zz[i]-.012
            if abs(-62+124*(ng-.055-zk)/(ng-.155-ho)-a)<24: continue
            p=m.diem(math.radians(a),zz[i]-.012,.036); m.vay('khuy',p[None],v([[math.sin(math.radians(a)),-1,0]]),v([[0,0,1.]]),.026,.026,vx,m.theo(p[None],'than'),day=.007,nghieng=0)
    # thắt lưng to, khoá xương, túi
    m.tam('dai',vl2,0,360,ho+.080,ho+.018,.046,na=140,nz=10,dt=.012); 
    for z in (ho+.076,ho+.022): m.day_('vien',m.diem(np.linspace(0,2*np.pi,120,endpoint=False),np.full(120,z),.050),.0045,day,ten_cay='than',kin=True)
    p=m.diem(0.,ho+.049,.052); m.vay('khoa',p[None],v([[0,-1.,0]]),v([[0,0,1.]]),.105,.088,vx,m.theo(p[None],'than'),day=.014,nghieng=0); m.vay('khoa2',p[None]-[0,.012,0],v([[0,-1.,0]]),v([[0,0,1.]]),.056,.048,vl_da('#3c2216'),m.theo(p[None],'than'),day=.008,nghieng=0)
    # dây đeo chéo ngực, xâu nanh
    a=np.radians(np.linspace(-62,62,60)); z=np.linspace(ng-.055,ho+.10,60); V_=m.diem(a,z,.044); T=np.gradient(V_,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); N=np.c_[np.sin(a),-np.cos(a),0*a]; B=np.cross(T,N); B/=np.linalg.norm(B,axis=1,keepdims=True); prof=[(-.022,0),(-.022,.007),(-.016,.010),(.016,.010),(.022,.007),(.022,0)]; P=np.stack([V_+B*x+N*y for x,y in prof],1).reshape(-1,3); I=np.arange(360).reshape(60,6); J=np.roll(I,-1,1); F=np.stack([I[:-1],J[:-1],J[1:],I[1:]],-1).reshape(-1,4); m.vat('daycheo',P,F,vl2,m.theo(P,'than'),min_=1)
    for k in range(9): i_=6+k*6; c=V_[i_]+N[i_]*.013; L=np.array([c-B[i_]*.020,c+N[i_]*.004,c+B[i_]*.016+N[i_]*.002,c+B[i_]*.034-T[i_]*.004]); m.day_('nanh',L,[.0075,.0085,.006,.0012],vx,ten_cay='than')
    # da gấu phủ vai và áo choàng
    x0=abs(H['upperarm_l'].x); cy=H['neck_01'].y
    def vai(P,N): z=P[:,2]; x=abs(P[:,0]); sau=mem((P[:,1]-cy+.02)/.05); t=np.interp(x,[0,.05,.12,x0,x0+.06],[ng+.030,ng+.020,ng-.010,ng-.045,ng-.045]); t=t-.10*sau; return ((z>t)&(z<H['neck_01'].z+.002+.022*sau)&(x<x0+.060))*1.
    long_khoi(m,vai,1250,lambda P:.075+.035*mem((P[:,1]-cy)/.06),.0150,lambda P,N:N*[1.15,1.05,.1]+[0,0,-.62],'#4d2814',day=.034,lot=.022,min_=.0034,xoan=.05,det=.42,ngon='#c98a4c')
    m.tam('choang',vl_da('#6e3a22',.8,vien=('#caa877',.012)),120,240,ng-.03,.22,lambda A,w:.034+.12*w**.8+w**.8*nep_vai(A,w,.085,3,(7,11,18,26)),thu=.55,na=220,nz=70,xoe=.22,nep=0,dt=.009)
    # túi da bên hông
    for ag,co in ((64,1.),): 
        c=m.diem(math.radians(ag),ho-.01,.044); n_=v([math.sin(math.radians(ag)),-math.cos(math.radians(ag)),0]); m.vay('tui',c[None],n_[None],v([[0,0,1.]]),.095,.105,vl1,m.W_ao(c[None]),day=.030,nghieng=0); m.vay('tuinap',(c+n_*.006+[0,0,.018])[None],n_[None],v([[0,0,1.]]),.104,.075,vl2,m.W_ao(c[None]),day=.034,nghieng=0); m.vay('tuikhuy',(c+n_*.050-[0,0,.004])[None],n_[None],v([[0,0,1.]]),.02,.02,vx,m.W_ao(c[None]),day=.006,nghieng=0)
    return m
def vl_khien(mau,son):
    """Mặt khiên: hai tấm da khâu giữa, loang lông, sơn vách đá màu phe."""
    N=Nut('khien',Roughness=.6); p=N.tt('nghi'); q=N.t.nodes.new('ShaderNodeSeparateXYZ'); N.dat(0,p,q); x,z=q.outputs[0],q.outputs[2]; M=N.tinh; c=tuple(hx(mau)); lo=N.on(p,5,4); c=N.tron(N.ti(lo,.47,.53),c,tuple(hx('#dcb886'))); big=N.on(p,16,5); c=N.tron(N.ti(big,.3,.7,0,.4),c,N.tron(1.,c,(.62,.52,.45),'MULTIPLY'))
    run=M('MULTIPLY',M('SUBTRACT',N.on(p,30,3),.5),.022); X=M('ADD',x,run); Z=M('ADD',M('SUBTRACT',z,.04),run); r_=M('SQRT',M('ADD',M('MULTIPLY',X,X),M('MULTIPLY',Z,Z))); vong=M('LESS_THAN',M('ABSOLUTE',M('SUBTRACT',r_,.205)),.022); trong=M('LESS_THAN',r_,.165)
    h=M('FLOOR',M('DIVIDE',Z,.082)); le=M('MULTIPLY',M('ABSOLUTE',M('MODULO',h,2.)),.055); ug=M('ABSOLUTE',M('SUBTRACT',M('FRACT',M('DIVIDE',M('ADD',X,M('ADD',le,5.)),.11)),.5)); ng_=M('ABSOLUTE',M('SUBTRACT',M('FRACT',M('ADD',M('DIVIDE',Z,.082),20.)),.5)); gach=M('MULTIPLY',M('LESS_THAN',ug,.42),M('LESS_THAN',ng_,.39)); w=M('MAXIMUM',vong,M('MULTIPLY',trong,gach)); moon=N.ti(N.on(p,70,4),.36,.46); w=M('MULTIPLY',w,N.ti(moon,0,1,.35,1)); c=N.tron(w,c,tuple(hx(son)))
    kh=M('LESS_THAN',M('ABSOLUTE',M('ADD',x,M('MULTIPLY',M('SINE',M('MULTIPLY',z,14.)),.012))),.0035); c=N.tron(kh,c,(.03,.015,.01)); b=N.go(N.nut('TexVoronoi',0,{'Vector':p,'Scale':300.}),.12,.002); b=N.go(big,.35,.012,b); b=N.go(kh,-.8,.006,b); b=N.go(w,.3,.002,b); soi=N.on(p,240,4,(1,1,.10)); c=N.tron(N.ti(soi,.35,.65,.45,0),c,N.tron(1.,c,(.5,.4,.32),'MULTIPLY')); xu=N.ti(N.on(p,38,3,(1,1,.06)),.67,.69); xu=M('MAXIMUM',xu,N.ti(N.on(p,30,3,(.12,1,.9)),.685,.70)); c=N.tron(M('MULTIPLY',xu,.7),c,(.13,.07,.04)); b=N.go(soi,.4,.002,b); b=N.go(xu,-.8,.004,b); b=N.go(N.on(p,7,4),.6,.03,b); c=cu_ky(N,c,b,p,manh=.9,tam=.07); c=N.tron(N.ti(M('ADD',z,M('MULTIPLY',M('SUBTRACT',lo,.5),.5)),-.60,-.30,.75,0),c,(.14,.09,.055)); N.dat('Base Color',c).dat('Normal',b).dat('Roughness',N.ti(big,.3,.7,.5,.85)); return N.m
def khien(vlp):
    W_,Hh=.33,.60; na,nz=60,90; u=np.linspace(-1,1,na); w=np.linspace(-1,1,nz); U,W=np.meshgrid(u,w,indexing='ij'); R0=.55
    def mat(U,W,d): x=U*W_*(1-.10*np.clip(W,0,1)**2-.05*np.clip(-W,0,1)**3); a=x/R0; z=Hh*W+.05*(1-U**2)*np.clip(W,0,1)**2; return np.stack([np.sin(a)*(R0+d),-np.cos(a)*(R0+d)+R0,z],-1)
    P=np.r_[mat(U,W,.012+.010*np.cos(U*1.5)*np.cos(W*1.5)).reshape(-1,3),mat(U,W,0).reshape(-1,3)]; m=na*nz; I=np.arange(m).reshape(na,nz); F=np.stack([I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]],-1).reshape(-1,4); F=np.r_[F,F[:,::-1]+m]; e=bpy.data.objects.new('khien',None); bpy.context.collection.objects.link(e)
    def vat(ten,P,F,vl,**at):
        me=bpy.data.meshes.new(ten); me.from_pydata(v(P).tolist(),[],[list(map(int,q)) for q in F]); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); a=me.attributes.new('nghi','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',v(P,'f4').ravel()); [me.attributes.new(k,'FLOAT','POINT').data.foreach_set('value',v(x,'f4')) for k,x in at.items()]; me.update(); o=bpy.data.objects.new(ten,me); bpy.context.collection.objects.link(o); o.data.materials.append(vl); o.parent=e; return o
    vat('mat',P,F,vlp)
    vg=vl_go('#7a4d2c'); vd=vl_thung('#b39564'); vx=vl_xuong('#f3e4c0')
    def ong(L,r,vl,kin=False,M=12):
        L=v(L,float); k=len(L); T=np.roll(L,-1,0)-np.roll(L,1,0) if kin else np.gradient(L,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); n_=np.tile(v([0,1.,0.0]),(k,1)); n_-=T*(n_*T).sum(1,keepdims=True); n_/=np.linalg.norm(n_,axis=1,keepdims=True); B=np.cross(T,n_); a=np.linspace(0,2*np.pi,M,endpoint=False); r=np.broadcast_to(r,k); P=(L[:,None]+r[:,None,None]*(np.cos(a)[None,:,None]*n_[:,None]+np.sin(a)[None,:,None]*B[:,None])).reshape(-1,3); I=np.arange(k*M).reshape(k,M); J=np.roll(I,-1,1); F=np.stack([I[:-1],J[:-1],J[1:],I[1:]],-1).reshape(-1,4).tolist(); F+=np.stack([I[-1],J[-1],J[0],I[0]],-1).tolist() if kin else [I[0][::-1].tolist(),I[-1].tolist()]; return vat('o',P,F,vl)
    t=np.linspace(-1,1,40); bien=np.r_[mat(t,np.full(40,-1.),.006),mat(np.ones(40),t,.006)[1:],mat(t[::-1],np.ones(40),.006)[1:],mat(-np.ones(40),t[::-1],.006)[1:-1]]
    for _ in range(3): bien=(np.roll(bien,1,0)+2*bien+np.roll(bien,-1,0))/4
    ong(bien,.024+.003*np.sin(np.arange(len(bien))*.9),vg,True)
    L=np.cumsum(np.r_[0,np.linalg.norm(np.diff(bien,axis=0),axis=1)]); S=L[-1]
    for i in range(30):
        s=(i+.5)/30*S; c=v([np.interp(s,L,bien[:,k]) for k in range(3)]); c2=v([np.interp(s+.004,L,bien[:,k]) for k in range(3)]); T=(c2-c)/np.linalg.norm(c2-c); y=v([0,1.,0]); y-=T*(y@T); y/=np.linalg.norm(y); x_=np.cross(T,y); a=np.linspace(0,2*np.pi*2.6,42); ong(c+.0275*(np.cos(a)[:,None]*y+np.sin(a)[:,None]*x_)+T*np.linspace(-.014,.014,42)[:,None],.0052,vd,M=8)
    for g in (-1,1):
        for zc in (-.36,.40): p=mat(v([g*.62]),v([zc/Hh]),.03)[0]; q=mat(v([g*.62]),v([zc/Hh]),.10)[0]; ong([p,(p+q)/2+[0,0,.012],q+[0,0,.045]],[.030,.020,.003],vx)
    ong([[0,.05,-.10],[0,.075,-.05],[0,.075,.05],[0,.05,.10]],.013,vd); return e
def chuy():
    """Chùy gỗ lim đầu đá, buộc dây da, cắm nanh. Chuôi ở gốc toạ độ, đầu hướng +z."""
    e=bpy.data.objects.new('chuy',None); bpy.context.collection.objects.link(e); sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); from hinh_khoi import cau,ong,hop,gop,gon,duc,quay
    def vat(d,lo,hi,st,vl):
        P,F,_=duc(d,lo,hi,st); me=bpy.data.meshes.new('c'); me.from_pydata(P.tolist(),[],F.tolist()); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.attributes.new('nghi','FLOAT_VECTOR','POINT').data.foreach_set('vector',P.astype('f4').ravel()); me.update(); o=bpy.data.objects.new('c',me); bpy.context.collection.objects.link(o); o.data.materials.append(vl); o.parent=e
    X='#888888'; vat(gon(gop([.02,.02],ong([0,0,-.20],[0,0,.40],.0165,.022,X),ong([0,0,.38],[0,0,.66],.024,.040,X),cau([0,0,-.21],.026,X)),.003,30,2),[-.07,-.07,-.27],[.07,.07,.76],.005,vl_go('#7a4a2a'))
    N=Nut('da',Roughness=.75); p=N.tt('nghi'); g=N.on(p,24,6); c=N.tron(N.ti(g,.3,.7),tuple(hx('#6d7078')),tuple(hx('#a3a6ab'))); lo=N.nut('NewGeometry','Pointiness'); c=N.tron(N.ti(lo,.51,.57,0,.7),c,tuple(hx('#d5d6d4'))); v2=N.on(p,95,7); c=N.tron(N.ti(v2,.4,.62,.55,0),c,tuple(hx('#3f4148'))); c=N.tron(N.ti(N.on(p,15,5),.55,.68,0,.5),c,tuple(hx('#7c7460'))); h_=N.go(v2,.7,.004); h_=N.go(g,.8,.012,h_); c=cu_ky(N,c,h_,p,mon=tuple(hx('#c4c4bd')),tam=.05); N.dat('Base Color',c).dat('Normal',h_).dat('Roughness',.88).dat('Specular IOR Level',.3)
    def da_(P):
        d=np.linalg.norm((P-[0,0,.60])*[1,1.,.80],axis=1)-.095; g=RS(4)
        for _ in range(26): n=g.normal(size=3); n/=np.linalg.norm(n); d=np.maximum(d,(P-[0,0,.60])@(n*[1,1,.8])-g.uniform(.070,.092))
        return d,np.ones((len(P),3))*.5
    vat(da_,[-.13,-.13,.44],[.13,.13,.76],.0045,N.m); vx=vl_xuong('#efe0c0'); vd=vl_thung()
    for i in range(10): a=i/10*6.283; h=.56 if i%2 else .65; d=v([math.cos(a),math.sin(a),.15]); vat(ong(d*.07+[0,0,h],d*.150+[0,0,h],.017,.002,X),d*.11+[0,0,h]-v([.07]*3),d*.11+[0,0,h]+v([.07]*3),.0045,vx)
    for z0,z1,r in ((.44,.50,.036),(-.07,.09,.0215)):
        k=int((z1-z0)/.0085); a=np.linspace(0,2*np.pi*k,k*22); L=np.c_[np.cos(a)*r,np.sin(a)*r,np.linspace(z0,z1,len(a))]; c=bpy.data.curves.new('d','CURVE'); c.dimensions='3D'; c.bevel_depth=.0052; q=c.splines.new('POLY'); q.points.add(len(L)-1); q.points.foreach_set('co',np.c_[L,np.ones(len(L))].ravel()); o=bpy.data.objects.new('d',c); bpy.context.collection.objects.link(o); o.data.materials.append(vd); o.parent=e
    return e
