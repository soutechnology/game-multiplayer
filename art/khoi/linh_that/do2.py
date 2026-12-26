"""Khiên và chùy bản người thật: viền mảnh, dây nhỏ, gai ngắn."""
import os
from vach_da import *
def khien2(vlp):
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
    ong(bien,.0135+.0012*np.sin(np.arange(len(bien))*.37)+.0008*np.sin(np.arange(len(bien))*1.1),vg,True)
    L=np.cumsum(np.r_[0,np.linalg.norm(np.diff(bien,axis=0),axis=1)]); S=L[-1]
    for i in range(46):
        s=(i+.5+.22*math.sin(i*2.3))/46*S; c=v([np.interp(s,L,bien[:,k]) for k in range(3)]); c2=v([np.interp(s+.004,L,bien[:,k]) for k in range(3)]); T=(c2-c)/np.linalg.norm(c2-c); y=v([0,1.,0]); y-=T*(y@T); y/=np.linalg.norm(y); x_=np.cross(T,y); a=np.linspace(0,2*np.pi*2.6,42); ong(c+.0152*(np.cos(a)[:,None]*y+np.sin(a)[:,None]*x_)+T*np.linspace(-.008,.008,42)[:,None],.0027,vd,M=8)
    for g in (-1,1):
        for zc in (-.36,.40): p=mat(v([g*.62]),v([zc/Hh]),.03)[0]; q=mat(v([g*.62]),v([zc/Hh]),.050)[0]; ong([p,(p+q)/2+[0,0,.0],q],[.015,.011,.007],vx)
    ong([[0,.05,-.10],[0,.075,-.05],[0,.075,.05],[0,.05,.10]],.013,vd); return e
def chuy2():
    """Chùy gỗ lim đầu đá, buộc dây da, cắm nanh. Chuôi ở gốc toạ độ, đầu hướng +z."""
    e=bpy.data.objects.new('chuy',None); bpy.context.collection.objects.link(e); sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); from hinh_khoi import cau,ong,hop,gop,gon,duc,quay
    def vat(d,lo,hi,st,vl):
        P,F,_=duc(d,lo,hi,st); me=bpy.data.meshes.new('c'); me.from_pydata(P.tolist(),[],F.tolist()); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.attributes.new('nghi','FLOAT_VECTOR','POINT').data.foreach_set('vector',P.astype('f4').ravel()); me.update(); o=bpy.data.objects.new('c',me); bpy.context.collection.objects.link(o); o.data.materials.append(vl); o.parent=e
    X='#888888'; vat(gon(gop([.02,.02],ong([0,0,-.20],[0,0,.40],.0165,.022,X),ong([0,0,.38],[0,0,.66],.024,.040,X),cau([0,0,-.21],.026,X)),.003,30,2),[-.07,-.07,-.27],[.07,.07,.76],.005,vl_go('#7a4a2a'))
    N=Nut('da',Roughness=.75); p=N.tt('nghi'); g=N.on(p,24,6); c=N.tron(N.ti(g,.3,.7),tuple(hx('#6d7078')),tuple(hx('#a3a6ab'))); lo=N.nut('NewGeometry','Pointiness'); c=N.tron(N.ti(lo,.51,.57,0,.7),c,tuple(hx('#d5d6d4'))); v2=N.on(p,95,7); c=N.tron(N.ti(v2,.4,.62,.55,0),c,tuple(hx('#3f4148'))); c=N.tron(N.ti(N.on(p,15,5),.55,.68,0,.5),c,tuple(hx('#7c7460'))); h_=N.go(v2,.7,.004); h_=N.go(g,.8,.012,h_); c=cu_ky(N,c,h_,p,mon=tuple(hx('#c4c4bd')),tam=.05); N.dat('Base Color',c).dat('Normal',h_).dat('Roughness',.88).dat('Specular IOR Level',.3)
    def da_(P):
        d=np.linalg.norm((P-[0,0,.60])*[1,1.,.80],axis=1)-.082; g=RS(4)
        for _ in range(26): n=g.normal(size=3); n/=np.linalg.norm(n); d=np.maximum(d,(P-[0,0,.60])@(n*[1,1,.8])-g.uniform(.058,.080))
        return d,np.ones((len(P),3))*.5
    vat(da_,[-.13,-.13,.44],[.13,.13,.76],.0045,N.m); vx=vl_xuong('#efe0c0'); vd=vl_thung()
    for i in range(10): a=i/10*6.283; h=.56 if i%2 else .65; d=v([math.cos(a),math.sin(a),.15]); vat(ong(d*.07+[0,0,h],d*(.104+.022*math.sin(i*2.7)**2)+[0,0,h],.0115,.002,X),d*.11+[0,0,h]-v([.07]*3),d*.11+[0,0,h]+v([.07]*3),.0045,vx)
    for z0,z1,r in ((.44,.50,.036),(-.07,.09,.0178)):
        k=int((z1-z0)/(.0085 if z0>0 else .0044)); a=np.linspace(0,2*np.pi*k,k*22); L=np.c_[np.cos(a)*r,np.sin(a)*r,np.linspace(z0,z1,len(a))]; c=bpy.data.curves.new('d','CURVE'); c.dimensions='3D'; c.bevel_depth=.0052 if z0>0 else .0023; q=c.splines.new('POLY'); q.points.add(len(L)-1); q.points.foreach_set('co',np.c_[L,np.ones(len(L))].ravel()); o=bpy.data.objects.new('d',c); bpy.context.collection.objects.link(o); o.data.materials.append(vd); o.parent=e
    return e
