"""Khung cho lính cưỡi thú: hai bộ xương trong một cảnh. Người ngồi vào một xương của con thú, thân tự giữ thăng bằng, thú ngã thì người văng xuống đất."""
from linh import *
from mathutils.bvhtree import BVHTree
def goc_xoay(R_):
    """Ma trận xoay → (xoay, cúi, nghiêng) độ, đúng thứ tự của R()."""
    e=R_.to_euler('XYZ'); return tuple(math.degrees(a) for a in (e.z,e.y,e.x))
class Cuoi:
    def __init__(s,thu,D_thu,me_thu,n,xuong,cho,co,nga_truoc=0,giu=.65):
        """thu(a,t)->D_ đặt con thú; n: Nguoi; xuong, cho: xương thú và chỗ khớp hông người nằm trên lưng thú; co: cỡ người so với thú."""
        s.thu,s.D_thu,s.me,s.n,s.xuong,s.cho,s.co,s.nga_truoc,s.giu=thu,D_thu,me_thu,n,xuong,V(cho),co,nga_truoc,giu; s.s=n.s; s.phu=[]; s.G=M.Identity(4); s.cotay=n.cotay; s.hut=n.hut; s.DAY=None; s.lun=0.   # lun: áo choàng dưới lưng lún xuống đất bấy nhiêu để thân nằm sát đất
    def ngoi(s,D): b=D[s.xuong]; return b@M.Translation(s.cho)@M.Rotation(D_(s.nga_truoc),4,'Y')@M.Scale(s.co,4)@M.Translation(-s.n.H['pelvis'])
    def dat(s,q,cham=None):
        """q=(tên động tác, giây, thế người, văng) — văng: None hoặc (0..1, thế G lúc nằm, độ cao bay)."""
        a,t,p,vang=q; D=s.thu(a,t); s.DT=D; G=s.ngoi(D); f=vang[0] if vang else 0; Rb=D[s.xuong].to_3x3().normalized(); p=sua(p); y_,c_,r_=goc_xoay(Rb); k=s.giu*(1-f); p['lung']=cong(p['lung'],(-k*y_*.4,-k*c_,-k*r_)); p['dau']=cong(p['dau'],(0,-(1-k)*.4*c_*(1-f),0))
        if 'td_' in p: p['td']=p['td_'](s,D,G)
        DN=s.n.dat(p,None)
        if f>0:
            G1=vang[1]; l0,r0,_=G.decompose(); l1,r1,_=G1.decompose(); l=l0.lerp(l1,f)+V((0,0,vang[2]*4*f*(1-f))); G=M.LocRotScale(l,r0.slerp(r1,mm(f*1.15)),V((s.co,)*3)); X=np.einsum('vk,kj,vj->v',s.n.U[::5],np.array([(G@DN[b])[2] for b in s.n.NH]),s.n.Ph[::5]); lo=float(np.percentile(X,.6)); lo+=s.lun*f; G=M.Translation((0,0,max(0,-lo) if f<1 else -lo))@G
        s.G=G; s.n.ar.matrix_world=G; s.DN=DN
        if s.DAY: s.DAY(D,G,DN,f)
        return D
D_=math.radians
def doi_toi(co,x,y,xoay): return M.Translation((x,y,0))@M.Rotation(D_(xoay),4,'Z')@M.Scale(co,4)
def yen(s_,me,P,F,ten,x0,x1,rong,xuong_,mau,day=.006,goc=1.12,ar=None,NH=None,U=None,vien=None,cung=.0):
    """Tấm yên phủ sát lưng thú: rải lưới từ trên xuống, theo trọng số chỗ da ngay dưới."""
    t=BVHTree.FromPolygons(P.tolist(),F.tolist()); nx,ny=22,31; Z=np.zeros((nx,ny)); tamy=0
    X=np.zeros((nx,ny,3)); from mathutils.kdtree import KDTree
    for i in range(nx):
        x=x0+(x1-x0)*i/(nx-1); z0=None
        for sg in (1,-1):
            # đi dọc sườn từ sống lưng xuống theo cung
            c=t.ray_cast(V((x,.004*sg,2)),V((0,0,-1)))[0]; tt=V((x,0,c.z-rong*.75))
            for j in range(ny//2+1):
                g=math.pi/2*goc*j/(ny//2); d=V((0,sg*S(g),C(g))); h=t.ray_cast(tt+d*2,-d)[0]; k=ny//2+sg*j; X[i,k]=np.array(h if h else tt+d*rong)
    rr=X.copy()
    for _ in range(14):
        q=rr.copy(); q[1:-1]=(rr[:-2]+2*rr[1:-1]+rr[2:])/4; r2=q.copy(); r2[:,1:-1]=(q[:,:-2]+2*q[:,1:-1]+q[:,2:])/4; rr=r2
    # không chìm dưới lông: đẩy ra theo hướng xa tâm
    tam=np.stack([X[...,0],0*X[...,1],np.repeat((X[:,ny//2,2]-rong*.75)[:,None],ny,1)],-1); hd=rr-tam; l=np.linalg.norm(hd,axis=-1,keepdims=True); lx=np.linalg.norm(X-tam,axis=-1,keepdims=True); rr=tam+hd/l*(np.maximum(l,lx-.006)+day)
    V_=[tuple(p) for p in rr.reshape(-1,3)]+[tuple(p) for p in (rr-hd/l*day*1.6).reshape(-1,3)]; m=nx*ny; F_=[]
    for i in range(nx-1):
        for j in range(ny-1): a=i*ny+j; F_+=[(a,a+1,a+ny+1,a+ny),(m+a,m+a+ny,m+a+ny+1,m+a+1)]
    vg=[(i,0) for i in range(nx)]+[(nx-1,j) for j in range(1,ny)]+[(i,ny-1) for i in range(nx-2,-1,-1)]+[(0,j) for j in range(ny-2,0,-1)]
    for (a,b),(c,d) in zip(vg,vg[1:]+vg[:1]): p,q=a*ny+b,c*ny+d; F_.append((p,q,m+q,m+p))
    e=bpy.data.meshes.new(ten); e.from_pydata(V_,[],F_); e.polygons.foreach_set('use_smooth',[True]*len(e.polygons))
    for k,c in enumerate((mau,vien or mau)): mt=bpy.data.materials.new(f'{ten}{k}'); mt.use_nodes=True; w=mt.node_tree.nodes['Principled BSDF']; w.inputs['Base Color'].default_value=(*c,1); w.inputs['Roughness'].default_value=.9; e.materials.append(mt)
    for q in e.polygons:
        ij=[divmod(v%m,ny) for v in q.vertices]; q.material_index=int(all(i<2 or i>nx-3 or j<2 or j>ny-3 for i,j in ij))
    o=bpy.data.objects.new(ten,e); s_.collection.objects.link(o); kd=KDTree(len(P)); [kd.insert(p,i) for i,p in enumerate(P)]; kd.balance(); gs={}
    W=np.array([np.mean([U[i] for _,i,_ in kd.find_n(v,6)],0) for v in V_[:m]]); W=np.r_[W,W]
    for k,b in enumerate(NH):
        if W[:,k].max()>.01:
            g=o.vertex_groups.new(name=b)
            for i in np.flatnonzero(W[:,k]>.004): g.add([int(i)],float(W[i,k]),'REPLACE')
    o.parent=ar; o.modifiers.new('x','ARMATURE').object=ar; return o
class Day:
    """Dây cương: mỗi sợi đi qua các điểm neo, chỉnh lại từng khung bằng xương riêng."""
    def __init__(s,sc,ten,neo,r=.0042,mau=(.16,.09,.045)):
        s.k=neo; ad=bpy.data.armatures.new(ten); s.ar=bpy.data.objects.new(ten,ad); sc.collection.objects.link(s.ar); bpy.context.view_layer.objects.active=s.ar; bpy.ops.object.mode_set(mode='EDIT')
        N_=24; s.N=N_
        for i in range(N_+1): b=ad.edit_bones.new(f'{ten}{i}'); b.head=(0,0,0); b.tail=(0,0,.05)
        bpy.ops.object.mode_set(mode='OBJECT'); m=7; V_=[(r*C(TAU*j/m),r*S(TAU*j/m),0) for i in range(N_+1) for j in range(m)]; F_=[(i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j) for i in range(N_) for j in range(m)]
        e=bpy.data.meshes.new(ten); e.from_pydata(V_,[],F_); e.polygons.foreach_set('use_smooth',[True]*len(F_)); mt=bpy.data.materials.new(ten); mt.use_nodes=True; mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*mau,1); mt.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.9; e.materials.append(mt); s.o=bpy.data.objects.new(ten,e); sc.collection.objects.link(s.o)
        for i in range(N_+1): s.o.vertex_groups.new(name=f'{ten}{i}').add(list(range(i*m,i*m+m)),1,'REPLACE')
        s.o.parent=s.ar; s.o.modifiers.new('x','ARMATURE').object=s.ar; s.ten=ten
    def dat(s,P):
        P=[np.array(p) for p in P]; l=np.r_[0,np.cumsum([np.linalg.norm(b-a) for a,b in zip(P,P[1:])])]+np.arange(len(P))*1e-6; f=PC(l,np.array(P)); u=np.linspace(0,l[-1],s.N+1); X=f(u); T_=np.gradient(X,axis=0); s.X=X
        for i in range(s.N+1): d=V(T_[i]).normalized(); q=V((0,0,1)).rotation_difference(d); b=s.ar.pose.bones[f'{s.ten}{i}']; b.matrix=M.Translation(X[i])@q.to_matrix().to_4x4()@s.ar.data.bones[b.name].matrix_local.to_3x3().to_4x4()
