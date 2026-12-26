"""Bộ xương tự dựng cho con vật không có xương Tripo: trọng số tính từ hình, cử động bằng góc xoay cộng chân tay đi tới đích.
Mô hình nhìn về +X, bên trái ở +Y."""
from cua import *
class Khop:
    def __init__(s,tep):
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=tep); s.s=bpy.context.scene; s.me=next(o for o in s.s.objects if o.type=='MESH'); s.me.data.transform(s.me.matrix_world); s.me.parent=None; s.me.matrix_world=M()
        d=s.me.data; n=len(d.vertices); P=np.empty(n*3,'f4'); d.vertices.foreach_get('co',P); P=P.reshape(-1,3); P[:,2]-=P[:,2].min(); d.vertices.foreach_set('co',P.ravel()); d.update(); s.P=P; s.Ph=np.c_[P,np.ones(n)]; F=np.empty(len(d.loops),'i4'); d.loops.foreach_get('vertex_index',F); s.F=F.reshape(-1,3); _,i,w=np.unique(np.round(P,5),axis=0,return_index=True,return_inverse=True); s.w=w.ravel(); s.Q=P[i].astype(float); f=s.w[s.F]; a=np.r_[f[:,0],f[:,1],f[:,2]]; b=np.r_[f[:,1],f[:,2],f[:,0]]; G=coo_matrix((np.linalg.norm(s.Q[a]-s.Q[b],axis=1)+1e-9,(a,b)),(len(s.Q),)*2).tocsr(); s.G=G.maximum(G.T); s.NH,s.H,s.cha,s._U=[],{},{},[]; s.chi=[]
    def xa(s,p,h=1.5): return np.minimum(dijkstra(s.G,indices=int(np.argmin(np.linalg.norm(s.Q-np.array(p),axis=1))),limit=h),h)
    def tam(s,k): return V(s.Q[k].mean(0))
    def them(s,t,cha,h,u): s.NH.append(t); s.cha[t]=cha; s.H[t]=V(h); s._U.append(np.asarray(u,float))
    def xong(s,mem=60,cung=()):
        """Chuẩn hoá, làm mềm chỗ nối; xương trong cung giữ cứng."""
        U=np.clip(np.array(s._U).T,0,None); U/=U.sum(1,keepdims=True)+1e-12; L=(s.G>0).astype(float); L=L.multiply(1/np.asarray(L.sum(1)).ravel()[:,None]).tocsr(); k=np.zeros(len(U),bool)
        for t in cung: k|=U[:,s.NH.index(t)]>.97
        for _ in range(mem): X=.5*U+.5*(L@U); X[k]=U[k]; U=X
        U/=U.sum(1,keepdims=True); s.U=U[s.w].astype('f4'); s.ten=list(s.NH); Cua.dung_xuong(s)
    dat=Nguoi.dat; gan=Nguoi.gan
    def the(s,p):
        """p: fk {xương: (dời, (xoay, cúi, nghiêng))}; ik {chi: dict(b dời đích trên đất, theo 0..1 theo thân, xoay bàn (xoay, cúi, nghiêng), kh hướng khớp)}."""
        W,T,H={},{},s.H; trong={x for c in s.chi for x in c['x']}
        def fk(n):
            c=s.cha[n]; d,r=p['fk'].get(n,((0,0,0),(0,0,0))); W0=W[c] if c else M.Identity(3); W[n]=W0@R(*r); T[n]=(T[c]+W0@(H[n]-H[c]+V(d))) if c else H[n]+V(d)
        for n in s.ten:
            if n not in trong and s.cha[n] not in trong: fk(n)
        for c in s.chi:
            a,b,e=c['x']; q=p['ik'].get(c['ten'],{}); ch=s.cha[a]; th=W[ch]; goc=T[ch]; T[a]=goc+th@(H[a]-H[ch]); m=H[e]+V(q.get('b',(0,0,0))); f=q.get('theo',0); m=m.lerp(goc+th@(m-H[ch]),f); Wb=M.Identity(3).to_quaternion().slerp(th.to_quaternion(),f).to_matrix()@R(*q.get('xoay',(0,0,0)))
            L1,L2=(H[b]-H[a]).length,(H[e]-H[b]).length; u=m-T[a]; L=max(min(u.length,.995*(L1+L2)),abs(L1-L2)*1.03+.005); s.thieu=max(getattr(s,'thieu',0),u.length-L); u=u.normalized(); k=th@V(q.get('kh',c['kh'])); k=(k-u*k.dot(u)).normalized(); x=(L1*L1-L2*L2+L*L)/(2*L); K=T[a]+u*x+k*math.sqrt(max(0,L1*L1-x*x)); m=T[a]+u*L
            n0=(H[b]-H[a]).cross(H[e]-H[b]); n1=(K-T[a]).cross(m-K); n0=n0 if n0.length>1e-5 else V((0,1,0)); W[a]=khung(K-T[a],n1)@khung(H[b]-H[a],n0).transposed(); W[b]=khung(m-K,n1)@khung(H[e]-H[b],n0).transposed(); T[b]=K; W[e]=Wb; T[e]=m
        for n in s.ten:
            if n not in W: fk(n)
        return W,T
