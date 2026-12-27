"""Khung chung cho lính và dân: nạp người, tách đồ cầm, nắm cán, bốn cử động gốc. Mỗi người một tệp nhỏ dùng lại khung này."""
import sys; from nguoi import *
LAM=os.environ.get('LAM','.'); Z3=(0,0,0)
from go import GO
def nap(ma,go=0,them=False): f=f'{LAM}/{ma}_sua.glb'; n=Nguoi(f if os.path.exists(f) else f'{LAM}/{ma}.glb',them=them); n.ma=ma; go and n.go_ao(**dict(GO[ma])); return n
def do_vat(n,ma=None):
    """Đọc file đồ cầm (đã mở nén): đỉnh, mặt, ảnh phủ, vật liệu."""
    s=n.s; truoc=set(s.objects); bpy.ops.import_scene.gltf(filepath=f'{LAM}/{ma or n.ma}_vukhi.glb'); o=next(x for x in s.objects if x not in truoc and x.type=='MESH'); d=o.data; v=np.array([o.matrix_world@x.co for x in d.vertices]); f=np.array([p.vertices[:] for p in d.polygons]); u=np.array([x.uv[:] for x in d.uv_layers[0].data]); mt=d.materials[0]; [bpy.data.objects.remove(x) for x in list(s.objects) if x not in truoc]; return v,f,u,mt
def tach(g,dk):
    """Lấy phần đồ có tâm mặt thoả điều kiện dk(đỉnh)."""
    v,f,u,mt=g; k=dk(v)[f].all(1); i,m=np.unique(f[k],return_inverse=True); q=np.empty((len(i),2)); q[m.ravel()]=u.reshape(-1,3,2)[k].reshape(-1,2); return [v[i].copy(),m.reshape(-1,3),q,mt]
def ca(g): return tach(g,lambda v:v[:,2]>-9)
def thang(g,dai,can,xoay=0,z0=.06,z1=.5,manh=1):
    """Dựng đồ có cán về hệ riêng: +Z dọc cán lên đầu, gốc ở chỗ nắm cách đuôi `can`; trả thêm bán kính cán chỗ nắm. xoay: quay quanh cán để lưỡi hướng +X."""
    a=g[0]; h=np.ptp(a[:,2]); a[:,2]-=a[:,2].min(); t=[]
    for z in (z0*h,z1*h): q=a[np.abs(a[:,2]-z)<.03*h,:2]; t.append((q.max(0)+q.min(0))/2)
    w=(a[:,2]-z0*h)/((z1-z0)*h); a[:,:2]-=np.outer(1-w,t[0])+np.outer(w,t[1]); a*=dai/h; a[:,:2]*=manh; a[:,2]-=can; q=a[np.abs(a[:,2])<.02*dai+.008]; r=float(np.percentile(np.linalg.norm(q[:,:2],axis=1),75)); c,s_=C(D(xoay)),S(D(xoay)); a[:,:2]=a[:,:2]@np.array([[c,s_],[-s_,c]]); g[0]=a; g.append(r); return g
def vat(n,ten,g):
    v,f,u,mt=g[:4]; d=bpy.data.meshes.new(ten); d.from_pydata(v.tolist(),[],f.tolist()); d.uv_layers.new(name='uv'); li=np.empty(len(d.loops),'i4'); d.loops.foreach_get('vertex_index',li); d.uv_layers[0].data.foreach_set('uv',u[li].ravel()); d.polygons.foreach_set('use_smooth',[True]*len(d.polygons)); d.materials.append(mt); o=bpy.data.objects.new(ten,d); n.s.collection.objects.link(o); return o
def cam(n,ten,g,b='r',cheo=0,quay=0,dao=0):
    """Đặt đồ vào tay b: khép ngón theo bán kính cán, cán chéo trong lòng bàn tay `cheo` độ, lưỡi quay `quay` độ quanh cán; dao=1 cầm ngược đầu."""
    h0=(n.H['middle_01_'+b]-n.H['hand_'+b]).normalized(); u=-n.tr[b]; e=(h0-u*h0.dot(u)).normalized(); u=(u*C(D(cheo))+e*S(D(cheo))).normalized(); bao=n.nam_chat(b,g[4],u); e=(h0-u*h0.dot(u)).normalized(); z=-u if dao else u; x=Q(z,D(quay))@e; o=vat(n,ten,g); o.matrix_world=M.Translation(n.nam[b])@M((x,z.cross(x),z)).transposed().to_4x4(); bpy.context.view_layer.update(); n.gan(o,'hand_'+b); q_=g[0][:,2]*(-1 if dao else 1); n.do_ne(b,(float(q_.min()),float(q_.max()),max(g[4],.012))); print('NAM',ten,'ban kinh',round(g[4],3),{k:v[0] for k,v in bao.items()}); return o
def deo(n,ten,g,xuong,m,roi):
    """Đồ đeo trên lưng: xương riêng bám theo `xuong`, khi ngã thì tuột sang bên theo vectơ roi. Trả vật và hàm td(f)."""
    n.them_xuong(ten+'_x'); o=gan_vao(n,ten,g,ten+'_x',m); return o,lambda f:{ten+'_x':lambda W,TT:(TT[xuong]+W[xuong]@(V(roi)*f-n.H[xuong]),W[xuong])}
def gan_vao(n,ten,g,xuong,m): o=vat(n,ten,g); o.matrix_world=m; bpy.context.view_layer.update(); return n.gan(o,xuong)
def khien(n,ten,g,rong,b='l',nghieng=.18,doc=1.02,xoay=0):
    """Khiên áp mặt ngoài cẳng tay: g là phần khiên thô có mặt trước hướng +X. Lùi ra vừa chạm tay; hai quai da ôm cẳng tay, tay nắm lại."""
    a=g[0]; a=(a-(a.max(0)+a.min(0))/2)*rong/np.ptp(a[:,1]); g[0]=np.c_[a[:,1],a[:,2],a[:,0]]; c_,s_=C(D(xoay)),S(D(xoay)); g[0][:,:2]=g[0][:,:2]@np.array([[c_,s_],[-s_,c_]])
    a,h=n.H['lowerarm_'+b],n.H['hand_'+b]; dai=(h-a).length; d=(h-a).normalized(); ngoai=-n.lg[b]; ngoai=(ngoai-d*ngoai.dot(d)).normalized(); x=d*C(nghieng)-ngoai*S(nghieng); z=ngoai*C(nghieng)+d*S(nghieng); y=z.cross(x); tam=a.lerp(h,doc); day=-float(g[0][:,2].min())
    u=sum(n.U[:,n.NH.index(k)] for k in n.NH if k.endswith('_'+b) and k.startswith(('lowerarm','hand')))>.6; q=n.P[u]-np.array(tam); trong=np.linalg.norm(q-np.outer(q@np.array(z),z),axis=1)<rong*.40; xa=float(np.percentile(q[trong]@np.array(z),99.5))+day+.001; o=vat(n,ten,g); o.matrix_world=M.Translation(tam+z*xa)@M((x,y,z)).transposed().to_4x4(); bpy.context.view_layer.update(); n.gan(o,'lowerarm_twist_01_'+b)
    from scipy.spatial import ConvexHull
    V_,F_=[],[]; P=n.P[u]-np.array(a); t=P@np.array(d); Y=np.array(ngoai.cross(d)); Z=np.array(ngoai); mat=(tam+z*(xa-day*.7)-a)
    for c in (.60,.88):
        k=np.abs(t-c*dai)<.022; h_=np.c_[P[k]@Y,P[k]@Z]; hz=float(mat.dot(ngoai))+S(nghieng)/C(nghieng)*(mat.dot(d)-c*dai); hy=float(np.median(h_[:,0])); h_=np.r_[h_,[[hy-.028,hz],[hy+.028,hz]]]; v=h_[ConvexHull(h_).vertices]; m_=36; L_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[v,v[:1]],axis=0),axis=1))]; w=np.linspace(0,L_[-1],m_,endpoint=False); v=np.c_[np.interp(w,L_,np.r_[v[:,0],v[0,0]]),np.interp(w,L_,np.r_[v[:,1],v[0,1]])]
        for _ in range(2): v=(np.roll(v,1,0)+2*v+np.roll(v,-1,0))/4
        tm=v.mean(0); k0=len(V_)
        for dr,dt in ((.001,-.011),(.006,-.010),(.006,.010),(.001,.011)):
            for p in v: r=np.linalg.norm(p-tm); q=p+(p-tm)/r*(dr+.002); V_.append(np.array(a)+np.array(d)*(c*dai+dt)+Y*q[0]+Z*q[1])
        for i in range(4):
            for j in range(m_): F_.append((k0+i*m_+j,k0+i*m_+(j+1)%m_,k0+((i+1)%4)*m_+(j+1)%m_,k0+((i+1)%4)*m_+j))
    r=luoi(n,ten+'_quai',V_,F_,(.10,.045,.02)); n.gan(r,'lowerarm_twist_01_'+b); return o,r
def luoi(n,ten,V_,F_,mau,nham=.8):
    e=bpy.data.meshes.new(ten); e.from_pydata([list(map(float,v)) for v in V_],[],F_); m=bpy.data.materials.new(ten); m.use_nodes=True; w=m.node_tree.nodes['Principled BSDF']; w.inputs['Base Color'].default_value=(*mau,1); w.inputs['Roughness'].default_value=nham; e.materials.append(m); e.polygons.foreach_set('use_smooth',[True]*len(e.polygons)); r=bpy.data.objects.new(ten,e); n.s.collection.objects.link(r); bpy.context.view_layer.update(); return r
def sua(p,**k): q={a:(dict(b) if isinstance(b,dict) else [dict(x) if isinstance(x,dict) else x for x in b] if isinstance(b,list) else b) for a,b in p.items()}; q.update(k); return q
def cong(a,b): return tuple(x+y for x,y in zip(a,b))
def T(p,d,kh,**k): return dict(p=p,d=d,kh=kh,**k)
def buong(y,x=.03,z=-.25,ra=.17): return T((x,ra*y,z),(1,-.25*y,.35),(-.6,.45*y,-.3),nam=.30)
CHAN=[dict(b=(.035,.012,0),xoay=8),dict(b=(-.045,-.012,0),xoay=-14)]
def the_nen(l,r,**k): return sua(dict(vt=(0,0,-.012),hong=(-6,1,0),lung=(-2,2,0),co=(3,0,0),dau=(4,0,0),tay=[l,r],chan=[dict(c) for c in CHAN]),**k)
class Linh:
    """Bốn cử động gốc từ một thế nền."""
    def __init__(s,n,NEN,DI=None,SAI=.46,TD=4.,TI=1.1,lac=(0,0),nga_tay=None,lan=0):
        s.n,s.NEN,s.DI,s.SAI,s.TD,s.TI,s.lac=n,NEN,DI or NEN,SAI,TD,TI,lac; s.nga_tay=nga_tay or [None,None]; s.lan=lan; s.deo=None; n.ne.setdefault('l',(0,0,.035)); n.ne.setdefault('r',(0,0,.035)); n.bk or n.do_ne('l')
    def dung(s,t):
        w=TAU*t/s.TD; h=S(2*w); N=s.NEN; p=sua(N); p['vt']=cong(N['vt'],(.003*C(w),.007*S(w),.003*h)); p['hong']=cong(N['hong'],(0,0,1.2*S(w))); p['lung']=cong(N['lung'],(1.5*S(w),-1.5*h,-1.2*S(w))); p['dau']=cong(N['dau'],(8*S(w+.4),1.5*h,1.5*S(w)))
        for i in (0,1): p['tay'][i]['p']=cong(N['tay'][i]['p'],(0,0,.006*S(2*w-.5-.2*i)))
        p['ao']=((1*S(w),2+1.5*h,0),(1.5*S(w-.6),2*S(2*w-.8),0)); return p
    def buoc(s,t,T_,SAI,bay=.62,cao=.065):
        ch=[]
        for i in (0,1):
            f=(t/T_+(.5 if i else 0))%1; y=(2*i-1)*.018
            if f<bay: u=f/bay; ch.append(dict(b=(SAI*bay*(.5-u),y,0),mu=max(0,(u-.70)/.30)**1.6*32,xoay=(1-2*i)*5))
            else: u=(f-bay)/(1-bay); e=mm(u); ch.append(dict(b=(-SAI*bay*.5+SAI*bay*e,y,cao*S(math.pi*u)**.9),mu=32*(1-mm(u/.5))-9*S(math.pi*mm((u-.4)/.6)),xoay=(1-2*i)*5))
        return ch
    def di(s,t):
        w=TAU*t/s.TI; N=s.DI; p=sua(N); hz=C(2*w); q=S(w)   # q>0: hông phải ra trước
        p['hong']=cong((0,3,0),(6*q,0,2.5*C(w))); p['lung']=cong((N['lung'][0]*.4,N['lung'][1]+2,0),(-13*q,0,-3.5*C(w))); p['co']=(5*q,-3,0); p['dau']=(3*q,0,1*C(w)); p['vt']=(N['vt'][0],.012*C(w),-.026-.011*C(2*w+.5)); p['chan']=s.buoc(t,s.TI,s.SAI)
        for i in (0,1): l=s.lac[i]; y=1-2*i; p['tay'][i]['p']=cong(N['tay'][i]['p'],(l*q*y,-.12*l*y,.006*hz+abs(l)*.25*max(0,q*y)))
        p['ao']=((3*q,7+2*hz,0),(4*S(w-.7),10+5*S(2*w-1),0)); return p
    def moc(s,x,M_):
        """Trộn qua các mốc (giây, thế, kiểu): kiểu 'nhanh' là tăng tốc dần, mặc định êm."""
        if x<=M_[0][0]: return sua(M_[0][1])
        for a,b in zip(M_,M_[1:]):
            if x<=b[0]: w=(x-a[0])/(b[0]-a[0]); w=w**1.9 if len(b)>2 and b[2]=='nhanh' else mm(w); return tron(a[1],b[1],w)
        return sua(M_[-1][1])
    def nhac(s,p,i,x,a,b,cao=.05): p['chan'][i]['b']=cong(p['chan'][i]['b'],(0,0,cao*S(math.pi*max(0,min(1,(x-a)/(b-a)))))); return p
    def rung(s,p,x,t0,k=1.):
        if x>t0: g=k*math.exp(-(x-t0)*9)*S((x-t0)*46); p['vt']=cong(p['vt'],(.006*g,0,-.004*g)); p['lung']=cong(p['lung'],(1*g,1.6*g,0))
        return p
    def nga(s,x):
        """Trúng đòn, khuỵu, ngã ngửa; tay văng ra hai bên."""
        N=s.NEN; do=dan(x,(0,0),(.12,-10),(.30,-6),(.60,-16),(.92,-54),(1.10,-88),(1.18,-84),(1.28,-88),(2.2,-88)); q=mm((x-.60)/.5); p=sua(N,lan=s.lan*q); p['hong']=(dan(x,(0,N['hong'][0]),(.5,0),(2.2,0)),do+N['hong'][1]*(1-q),0); p['vt']=(dan(x,(0,N['vt'][0]),(.14,-.04),(.60,-.08),(1.10,-.24),(2.2,-.24)),0,dan(x,(0,N['vt'][2]),(.3,-.05),(.60,-.12),(1.10,-.14),(2.2,-.14)))
        p['lung']=(dan(x,(0,N['lung'][0]),(.12,9),(.6,2),(1.2,0),(2.2,0)),dan(x,(0,N['lung'][1]),(.12,-9),(.45,5),(.9,6),(1.2,-3),(2.2,1)),0); p['co']=(0,dan(x,(0,0),(.12,-12),(.45,10),(1.0,16),(1.15,-6),(1.4,0),(2.2,0)),0); p['dau']=(dan(x,(0,4),(.12,16),(.5,0),(1.2,0),(1.6,14),(2.2,16)),dan(x,(0,0),(.45,10),(1.0,14),(1.15,-5),(2.2,0)),0)
        r=mm((x-.10)/.85); A=[s.nga_tay[i] or T((-.02,(1-2*i)*.27,-.10+.05*i),(-.05,-.5*(1-2*i),1),(.15,.3*(1-2*i),-1)) for i in (0,1)]; p['tay']=[tron(p['tay'][i],dict(A[i],**({} if 'nam' in A[i] or 'nam' not in p['tay'][i] else dict(nam=p['tay'][i]['nam']))),r) for i in (0,1)]
        p['chan']=[dict(b=(.035-.070*q,.012+.04*q,.02*q),xoay=8+12*q,mu=22*q,theo=mm((x-.64)/.40)),dict(b=(-.045+.020*q,-.012-.03*q,.035*q),xoay=-14,mu=18*q,theo=mm((x-.60)/.40))]; p['ao']=((0,4*(1-r)-1*r,0),(0,4*(1-r)+1*r,0)); p['aot']=1-mm((x-.45)/.5); s.deo and p.update(td=dict(p.get('td',{}),**s.deo(mm((x-.62)/.45)))); return p
    def bon(s,danh,TA,**k): return dict(dung=(s.dung,s.TD),di=(s.di,s.TI),danh=(danh,TA),nga=(k.get('nga',s.nga),2.2))
def chay(m,**k):
    from soi import to; to(sys.modules[m],sys.argv[1:],**dict(dict(cao=.5,xa=2.8,cu=70),**k)); print('CO TAY',m)
def mo(m,n,L,danh,TA,vat_,cam_,may=None,xa=2.75,phu=(),nga=None):
    """Đổ các tên mà soi.py, xuyen.py, phim_nguoi.py cần vào mô-đun."""
    g=sys.modules[m].__dict__; g.update(n=n,s=n.s,SAI=L.SAI,HAM=L.bon(danh,TA,**(dict(nga=nga) if nga else {})),VAT=list(vat_),PHU=list(phu),CAM=cam_,CHAM=dict(nga=.8),SANG=[],XA=xa,MAY=dict(dict(dung=((0,0,.50),70),di=((0,0,.48),66),danh=((.08,0,.52),58),nga=((-.28,0,.38),52)),**(may or {})))
    g.setdefault('sang',lambda a,t:1.)
