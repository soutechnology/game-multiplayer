"""Trùm nửa thân: trên là người hai tay, dưới là khối bùn hay sóng loe ra đất. Mô hình nhìn về +X, tay trái ở +Y, cao 1.
Khối dưới co giãn theo hông nên cúi, lướt và tan chảy được; sáu xương váy cho mép gợn sóng."""
from cua import *
def _huong(d,k): return huong(d,k)
class Nua:
    def __init__(s,tep,tay,vai,nam,dau,eo=.40,nguc=.56,co=.72,mui=.13,khuyu=.35,noi=(.44,.60),bk=.115,sung=None,mem=90):
        """tay, vai, nam: điểm đầu ngón, khớp vai, chỗ nắm của tay trái và tay phải; dau(Q)->0..1 phần đầu; mui, khuyu: khoảng cách từ đầu ngón tới cổ tay và khuỷu."""
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=tep); s.s=bpy.context.scene; s.me=next(o for o in s.s.objects if o.type=='MESH'); s.me.data.transform(s.me.matrix_world); s.me.parent=None; s.me.matrix_world=M()
        d=s.me.data; n=len(d.vertices); P=np.empty(n*3,'f4'); d.vertices.foreach_get('co',P); P=P.reshape(-1,3); P[:,2]-=P[:,2].min(); d.vertices.foreach_set('co',P.ravel()); s.P=P; s.Ph=np.c_[P,np.ones(n)]; F=np.empty(len(d.loops),'i4'); d.loops.foreach_get('vertex_index',F); F=F.reshape(-1,3); _,i,w=np.unique(np.round(P,5),axis=0,return_index=True,return_inverse=True); w=w.ravel(); Q=P[i].astype(float); f=w[F]; a=np.r_[f[:,0],f[:,1],f[:,2]]; b=np.r_[f[:,1],f[:,2],f[:,0]]; G=coo_matrix((np.linalg.norm(Q[a]-Q[b],axis=1)+1e-9,(a,b)),(len(Q),)*2).tocsr(); G=G.maximum(G.T); x,y,z=Q.T
        s.NH,s.H,s.cha,U=[],{},{},[]
        def them(t,cha,h,u): s.NH.append(t); s.cha[t]=cha; s.H[t]=V(h); U.append(u)
        cl=lambda a: np.clip(a,0,1); len_=cl((z-.03)/(eo+.12)); ng=em((z-eo)/(nguc+.06-eo)); hd=dau(Q)
        if sung:   # sừng xoè xuống ngang vai: tách theo liền mạch từ đỉnh đầu, chừa cổ
            R1=(z>sung[0])&~((np.abs(y)<sung[1])&(z<sung[2])); g_=G[R1][:,R1]; from scipy.sparse.csgraph import connected_components as cc; _,l_=cc(g_,False); k_=np.flatnonzero(R1); r1=np.zeros(len(Q),bool); r1[k_]=l_==l_[np.argmax(z[k_])]; hd=np.where(np.abs(y)>=sung[1],r1*1.,hd); print('SUNG',r1.sum(),Q[r1].min(0).round(3))
        con=1.; TU=[]
        for j,p in enumerate(tay):
            dd=np.minimum(dijkstra(G,indices=int(np.argmin(np.linalg.norm(Q-np.array(p),axis=1))),limit=1.2),1.2); y0=1-2*j; tr=(y*y0>.10)
            v=(1-em((dd-noi[0])/(noi[1]-noi[0])))*tr; cg=(1-em((dd-khuyu+.05)/.10))*tr; c2=(1-em((dd-(mui+khuyu)/2+.01)/.08))*tr; ty=(1-em((dd-mui-.02)/.05))*tr; tb=lambda q: V(Q[(np.abs(dd-q)<.012)&tr].mean(0)); KH_=tb(khuyu); A_=np.array(vai[j]); q_=np.array(KH_)-A_; t_=np.clip((Q-A_)@q_/(q_@q_),0,1); xa_=np.linalg.norm(Q-A_-t_[:,None]*q_,axis=1); trong_=(A_[1]-y0*0-y)*y0; r_=bk-.035*np.clip(trong_/.06,0,1)*np.clip((A_[2]-z)/.08,0,1); v=np.maximum(v*(1-em((xa_-r_)/.045)),cg); TU.append((v,cg,c2,ty,KH_,tb((mui+khuyu)/2+.02),tb(mui+.045)))
        tay_=TU[0][0]+TU[1][0]; hd=hd*(1-tay_); than=1-tay_-hd; r=np.hypot(x,y); thap=(1-len_)*than
        g=np.arctan2(y,x); vay=[]
        for k in range(8): c=np.cos(g-k*TAU/8); vay.append(np.maximum(0,c)**6)
        vs=sum(vay); ria=em((r-.16)/.14)
        them('goc',None,(0,0,0),thap*(1-ria)); them('eo','goc',(0,0,eo),than*len_*(1-ng)); them('nguc','eo',(0,0,nguc),than*len_*ng); them('dau','nguc',(.02,0,co),hd)
        for k in range(8): them(f'vay_{k}','goc',(.3*C(k*TAU/8),.3*S(k*TAU/8),0),thap*ria*vay[k]/vs)
        s.nam,s.r0={},{}
        for j,b in enumerate('lr'):
            v,cg,c2,ty,K,G2,W_=TU[j]; them('bap_'+b,'nguc',vai[j],v-cg); them('cang_'+b,'bap_'+b,K,cg-c2); them('cong_'+b,'cang_'+b,G2,c2-ty); them('tay_'+b,'cong_'+b,W_,ty); s.nam[b]=V(nam[j])
        U=np.clip(np.array(U).T,0,None); U/=U.sum(1,keepdims=True); Lk=(G>0).astype(float); Lk=Lk.multiply(1/np.asarray(Lk.sum(1)).ravel()[:,None]).tocsr(); cu_=U[:,s.NH.index('dau')]>.97
        for _ in range(mem): Un=.5*U+.5*(Lk@U); Un[cu_]=U[cu_]; U=Un   # làm mềm chỗ nối cho da nách không bị kéo thành mảng
        U/=U.sum(1,keepdims=True); s.U=U[w].astype('f4'); s.NH.append('vk'); s.cha['vk']=None; s.H['vk']=s.nam['r'].copy(); s.U=np.c_[s.U,np.zeros(n,'f4')]; s.ten=list(s.NH); Cua.dung_xuong(s); s.vk=None
    dat=Nguoi.dat; gan=Nguoi.gan
    def the(s,p):
        """p: vt dời eo, eo/nguc/dau (xoay, cúi, nghiêng), vay: 8 độ nở mép, day: dời mép (x,y), tay[l,r]: p chỗ nắm trong hệ ngực, d hướng cán, k hướng ngón, kh hướng khuỷu, tw/dw pha hướng thế giới; tg=1 thì p là toạ độ đất. vk: (vị trí, ma trận, pha) khi vũ khí rời tay."""
        W,T,H={},{},s.H; I=M.Identity(3); dx=V((*p.get('day',(0,0)),0)); W['goc']=I; T['goc']=dx*.6
        for k in range(8): a=k*TAU/8; r=p.get('vay',[0]*8)[k]; W[f'vay_{k}']=I; T[f'vay_{k}']=H[f'vay_{k}']+dx+V((C(a)*r,S(a)*r,0))
        W['eo']=R(*p['eo']); T['eo']=H['eo']+V(p['vt']); W['nguc']=W['eo']@R(*p['nguc']); T['nguc']=T['eo']+W['eo']@(H['nguc']-H['eo']); W['dau']=W['nguc']@R(*p['dau']); T['dau']=T['nguc']+W['nguc']@(H['dau']-H['nguc'])
        for i,b in enumerate('lr'):
            a=p['tay'][i]; ua,la,l2,ha=('bap_'+b,'cang_'+b,'cong_'+b,'tay_'+b); he=W['nguc'] if not a.get('tg') else I; T[ua]=T['nguc']+W['nguc']@(H[ua]-H['nguc']); G=V(a['p']) if a.get('tg') else T['nguc']+he@V(a['p']); d=(he@V(a['d']).normalized()).lerp(V(a.get('dw',(1,0,0))).normalized(),a.get('tw',0)); k=he@V(a['k']); h0=(H[ha]-H[l2]).normalized(); Wh=huong(d,k)@huong((1,0,0),h0).transposed()
            wr=G-Wh@(s.nam[b]-H[ha]); L1=(H[la]-H[ua]).length; L2=(H[ha]-H[la]).length; q=wr-T[ua]; L=max(min(q.length,.995*(L1+L2)),abs(L1-L2)*1.05+.02); s.thieu=max(getattr(s,'thieu',0),q.length-L); u=q.normalized(); f=he@V(a['kh']); f=(f-u*f.dot(u)).normalized(); x=(L1*L1-L2*L2+L*L)/(2*L); K=T[ua]+u*x+f*math.sqrt(max(0,L1*L1-x*x)); wr=T[ua]+u*L; n0=(H[la]-H[ua]).cross(H[ha]-H[la]).normalized(); ph=(K-T[ua]).cross(wr-K).normalized()
            o=lambda n1,n2,d1: huong(d1,ph)@huong((H[n2]-H[n1]).normalized(),n0).transposed()
            W[ua]=o(ua,la,K-T[ua]); W0=o(la,ha,wr-K); tr=(wr-K).normalized(); qd=(Wh@W0.transposed()).to_quaternion(); go=2*math.atan2(V((qd.x,qd.y,qd.z)).dot(tr),qd.w); go=(go+math.pi)%TAU-math.pi; s.van=max(getattr(s,'van',0),abs(math.degrees(go))); be=math.degrees((Wh@h0).angle(tr)); s.be=max(getattr(s,'be',0),be)
            W[la]=Q(tr,go*.2).to_matrix()@W0; T[la]=K; W[l2]=Q(tr,go*.65).to_matrix()@W0; T[l2]=K+W0@(H[l2]-H[la]); W[ha]=Wh; T[ha]=wr
        W['vk']=W['tay_r'].copy(); T['vk']=T['tay_r']+W['tay_r']@(H['vk']-H['tay_r'])
        if p.get('vk'):
            v,m,e=p['vk']; W['vk']=W['vk'].to_quaternion().slerp(m.to_quaternion(),e).to_matrix(); T['vk']=T['vk'].lerp(V(v),e)
        return W,T
def nap_vk(n,tep,dai,can,xoay=0):
    """Vũ khí cán dài: dọc +X qua chỗ nắm tay phải, gốc cách đuôi cán một đoạn can; dai là chiều dài thật."""
    truoc=set(n.s.objects); bpy.ops.import_scene.gltf(filepath=tep); o=next(x for x in n.s.objects if x not in truoc and x.type=='MESH'); o.data.transform(o.matrix_world); o.parent=None; o.matrix_world=M(); [bpy.data.objects.remove(x) for x in list(n.s.objects) if x not in truoc and x!=o]
    P=np.array([v.co for v in o.data.vertices]); t=[P[(P[:,2]>a)&(P[:,2]<a+.06),:2].mean(0) for a in (.08,.45)]; g=np.clip((P[:,2]-.11)/.37,-.5,2.5); P[:,:2]-=np.outer(1-g,t[0])+np.outer(g,t[1]); P*=dai; P[:,2]-=can; a=D(xoay); q=P[:,:2]@np.array([[C(a),S(a)],[-S(a),C(a)]]); P=np.c_[P[:,2],q[:,1],-q[:,0]]+np.array(n.nam['r']); o.data.vertices.foreach_set('co',P.astype('f4').ravel()); o.data.update(); o.name='vk'; bpy.context.view_layer.update(); return n.gan(o,'vk')
def phang(p):
    if isinstance(p,dict): return [x for k in sorted(p) for x in phang(p[k])]
    if isinstance(p,(list,tuple)): return [x for q in p for x in phang(q)]
    return [float(p)]
def dung_lai(p,v):
    if isinstance(p,dict): return {k:dung_lai(p[k],v) for k in sorted(p)}
    if isinstance(p,(list,tuple)): return type(p)(dung_lai(q,v) for q in p)
    return next(v)
def khoa(t,*K):
    """Nội suy êm giữa các thế chốt (giây, thế) cùng dạng."""
    return dung_lai(K[0][1],iter(np.atleast_1d(dan(t,*[(a,phang(p)) for a,p in K]))))
def the_(vt=(0,0,0),eo=(0,0,0),nguc=(0,0,0),dau=(0,0,0),vay=0.,day=(0.,0.),L=None,R_=None): return dict(vt=vt,eo=eo,nguc=nguc,dau=dau,vay=[vay]*8 if not isinstance(vay,list) else vay,day=day,tay=[L,R_])
def ta(p,d,k,kh,tg=0,tw=0,dw=(1,0,0)): return dict(p=p,d=d,k=k,kh=kh,tg=tg,tw=tw,dw=dw)
def nap_khien(n,tep,rong,nghieng=.10,xuoi=.92):
    """Khiên áp mặt ngoài cẳng tay trái, vừa chạm da, kèm hai quai da ôm cẳng tay."""
    from scipy.spatial import ConvexHull
    s=n.s; truoc=set(s.objects); bpy.ops.import_scene.gltf(filepath=tep); o=next(x for x in s.objects if x not in truoc and x.type=='MESH'); o.data.transform(o.matrix_world); o.parent=None; o.matrix_world=M(); [bpy.data.objects.remove(x) for x in list(s.objects) if x not in truoc and x!=o]; o.name='khien'
    b=np.array([v.co for v in o.data.vertices]); b=b-b.mean(0); w,e=np.linalg.eigh(b.T@b); z=e[:,0]*np.sign(e[0,0]); y=np.array([0,0,1.]); y-=z*y@z; y/=np.linalg.norm(y); b=b@np.c_[np.cross(y,z),y,z]; b[:,:2]-=(b[:,:2].max(0)+b[:,:2].min(0))/2; b*=rong/np.ptp(b[:,1]); day=-b[:,2].min()
    A,B_=n.H['cang_l'],n.H['tay_l']; dai=(B_-A).length; d=(B_-A).normalized(); ng=V((-.15,1,0)); ng=(ng-d*ng.dot(d)).normalized(); X=d*C(nghieng)-ng*S(nghieng); Z=ng*C(nghieng)+d*S(nghieng); Y=ng.cross(d); tam=A.lerp(B_,xuoi)
    u=sum(n.U[:,n.NH.index(k)] for k in ('cang_l','cong_l','tay_l'))>.6; q=n.P[u]-np.array(tam); tr=np.linalg.norm(q-np.outer(q@np.array(Z),Z),axis=1)<rong*.46; xa=float((q[tr]@np.array(Z)).max())+day+.002; R3=np.array(M((X,Y,Z)).transposed()); b=b@R3.T+np.array(tam+Z*xa); o.data.vertices.foreach_set('co',b.astype('f4').ravel()); o.data.update(); n.gan(o,'cong_l')
    V_,F_=[],[]; P=n.P[u]-np.array(A); t=P@np.array(d); Yn,Zn=np.array(Y),np.array(ng); m_=40
    for c in (.42,.86):
        k=np.abs(t-c*dai)<.022; h=np.c_[P[k]@Yn,P[k]@Zn]; lung=(tam+Z*(xa-day*.55)-A); hz=float((lung-d*(lung.dot(d)-c*dai)).dot(ng))+S(nghieng)/C(nghieng)*(lung.dot(d)-c*dai); hy=float(np.median(h[:,0])); h=np.r_[h,[[hy-.035,hz],[hy+.035,hz]]]; v=h[ConvexHull(h).vertices]; q=np.r_[v,v[:1]]; L_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]; g=np.linspace(0,L_[-1],m_,endpoint=False); v=np.c_[np.interp(g,L_,q[:,0]),np.interp(g,L_,q[:,1])]
        for _ in range(2): v=(np.roll(v,1,0)+2*v+np.roll(v,-1,0))/4
        tm=v.mean(0); k0=len(V_)
        for dr,dt in ((.001,-.016),(.008,-.013),(.008,.013),(.001,.016)):
            for p in v: r=np.linalg.norm(p-tm); p2=p+(p-tm)/r*(dr+.002); V_.append(np.array(A)+np.array(d)*(c*dai+dt)+Yn*p2[0]+Zn*p2[1])
        for i in range(4):
            for j in range(m_): a=k0+i*m_+j; b_=k0+i*m_+(j+1)%m_; F_.append((a,b_,k0+((i+1)%4)*m_+(j+1)%m_,k0+((i+1)%4)*m_+j))
    e=bpy.data.meshes.new('quai'); e.from_pydata([list(map(float,v)) for v in V_],[],F_); mt=bpy.data.materials.new('da_quai'); mt.use_nodes=True; w=mt.node_tree.nodes['Principled BSDF']; w.inputs['Base Color'].default_value=(.10,.045,.02,1); w.inputs['Roughness'].default_value=.8; e.materials.append(mt); e.polygons.foreach_set('use_smooth',[True]*len(e.polygons)); r=bpy.data.objects.new('quai',e); s.collection.objects.link(r); bpy.context.view_layer.update(); return o,n.gan(r,'cong_l')
CHUNG=dict(CHAM={},NHOM=lambda x: 'day' if x[:3] in('vay','goc') or x=='eo' else x,SANG=[],sang=lambda a,t:1,XA=3.2,MAY=dict(dung=((.05,0,.50),64),di=((.05,0,.50),62),danh=((.18,0,.46),56),nga=((.10,0,.36),58)),KE={('nguc','day'),('nguc','dau'),('nguc','bap_l'),('nguc','bap_r'),('dau','day')}|{(a+b,c+b) for b in 'lr' for a,c in (('bap_','cang_'),('cang_','cong_'),('cong_','tay_'),('cang_','tay_'))})
class NuaCD:
    """Bốn cử động chung cho trùm nửa thân: NEN, GIO (vung lên), DANH (giáng xuống), GUC là các thế riêng từng con."""
    def __init__(s,n,NEN,GIO,DANH,NGHI,vk_nga,td=4.,ti=1.6,tn=2.4,sai=.5): s.n,s.NEN,s.GIO,s.DANH,s.NGHI,s.vk,s.td,s.ti,s.tn,s.SAI=n,NEN,GIO,DANH,NGHI,vk_nga,td,ti,tn,sai; s.ve_nguc(NGHI); s.HAM=dict(dung=(s.dung,td),di=(s.di,ti),danh=(s.danh,2.2),nga=(s.nga,tn))
    def ve_nguc(s,p):
        """Đổi chỗ đặt tay tính theo mặt đất sang hệ ngực, để nội suy không giật."""
        W,T=s.n.the(p); Wn=W['nguc'].transposed(); s.n.thieu=0
        for a in p['tay']:
            if a['tg']: a['p']=tuple(Wn@(V(a['p'])-T['nguc'])); a.update({k:tuple(Wn@V(a[k])) for k in ('d','k','kh')}); a['tg']=0
    def chep(s,p): return dung_lai(p,iter(phang(p)))
    def cong(s,p,k,v): p[k]=tuple(a+b for a,b in zip(p[k],v))
    def tay(s,p,i,v): p['tay'][i]['p']=tuple(a+b for a,b in zip(p['tay'][i]['p'],v))
    def dung(s,t):
        w=TAU*t/s.td; p=s.chep(s.NEN); s.cong(p,'vt',(.006*S(w),.008*C(w),.007*S(2*w))); s.cong(p,'eo',(1.5*S(w),1.2*S(2*w),1.2*C(w))); s.cong(p,'nguc',(2*S(w+.5),-1.8*S(2*w+.3),0)); s.cong(p,'dau',(6*S(w+1.1),1.5*S(2*w+.9),0)); p['vay']=[a+.012*S(w*2-k*TAU/8*2) for k,a in enumerate(p['vay'])]
        for i in (0,1): s.tay(p,i,(.008*S(w+i),0,.010*S(2*w-.6+i)))
        return p
    def di(s,t):
        w=TAU*t/s.ti; p=s.chep(s.NEN); s.cong(p,'vt',(.045+.012*S(2*w),.026*S(w),-.012+.016*S(2*w+.8))); s.cong(p,'eo',(7*S(w),9+2*S(2*w),4*S(w))); s.cong(p,'nguc',(-10*S(w),3-2*S(2*w),-3*S(w))); s.cong(p,'dau',(3*S(w),-7,0)); p['day']=(-.035-.012*S(2*w),0.)
        p['vay']=[a+.030*S(2*w+C(k*TAU/8)*2.6)-.022*max(0,C(k*TAU/8)) for k,a in enumerate(p['vay'])]
        for i in (0,1): y=1-2*i; s.tay(p,i,(.05*y*S(w),0,.018*S(2*w+i)))
        return p
    def danh(s,t):
        r=.0 if t<.86 else math.exp(-(t-.86)*7)*S((t-.86)*42); p=khoa(t,(0,s.NEN),(.50,s.GIO),(.66,s.GIO),(.84,s.DANH),(1.20,s.DANH),(1.95,s.NEN),(2.2,s.NEN)); s.cong(p,'vt',(0,0,.010*r)); s.cong(p,'dau',(0,3*r,0)); b=S(math.pi*min(1,t/.5)); s.tay(p,1,(.12*b,-.10*b,0)); v=.05*(mm((t-.80)/.12)-mm((t-1.0)/.7)); p['vay']=[a+v*max(.25,C(k*TAU/8)) for k,a in enumerate(p['vay'])]; return p
    def nga(s,t):
        G=s.chep(s.NEN); s.cong(G,'vt',(-.05,0,.02)); s.cong(G,'eo',(6,-12,4)); s.cong(G,'dau',(-8,-14,0)); p=khoa(t,(0,s.NEN),(.22,G),(.45,G),(.95,s.tron(G,s.NGHI,.55)),(1.45,s.NGHI),(s.tn,s.NGHI)); e=mm((t-.55)/.22)
        if e>0:
            f=min(1,max(0,(t-.55)/.55)); a,b=V(s.vk[0]),V(s.vk[1]); x=a.lerp(b,mm(f)); z=a.z+(b.z-a.z)*f*f; p['vk']=((x.x,x.y,z),s.vk[2].to_quaternion().slerp(s.vk[3].to_quaternion(),mm(f)).to_matrix(),e)
        return p
    def tron(s,a,b,w): x,y=phang(a),phang(b); return dung_lai(a,iter([i+(j-i)*w for i,j in zip(x,y)]))
