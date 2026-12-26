"""Sửa mô hình Tripo: san phẳng sừng, chân thừa hoặc xoay chúng quanh gốc. python sua.py <mã> <vào.glb> <ra.glb>. File vào phải mở nén bằng giai_nen.mjs trước."""
import bpy,sys,numpy as np,heapq,math
from mathutils import Matrix as M,Vector as V
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import dijkstra,connected_components as cc
class Hinh:
    def __init__(s,f):
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f); s.me=max((o for o in bpy.context.scene.objects if o.type=='MESH'),key=lambda o:len(o.data.polygons)); bpy.context.view_layer.objects.active=s.me; s.me.select_set(True); s.me.data.transform(s.me.matrix_world); s.me.parent=None; s.me.matrix_world=M(); s.doc()
    def doc(s):
        d=s.me.data; n=len(d.vertices); P=np.empty(n*3,'f4'); d.vertices.foreach_get('co',P); s.P=P.reshape(-1,3).astype(float); F=np.empty(len(d.loops),'i4'); d.loops.foreach_get('vertex_index',F); s.F=F.reshape(-1,3); u=np.empty(len(d.loops)*2,'f4'); d.uv_layers[0].data.foreach_get('uv',u); s.UV=u.reshape(-1,3,2)
        _,i,w=np.unique(np.round(s.P,5),axis=0,return_index=True,return_inverse=True); s.w=w.ravel(); s.Q=s.P[i]; s.f=s.w[s.F]; a=np.r_[s.f[:,0],s.f[:,1],s.f[:,2]]; b=np.r_[s.f[:,1],s.f[:,2],s.f[:,0]]; s.G=coo_matrix((np.linalg.norm(s.Q[a]-s.Q[b],axis=1)+1e-9,(a,b)),(len(s.Q),)*2).tocsr(); s.G=s.G.maximum(s.G.T)
    def xa(s,p,h=.6): i=np.argmin(np.linalg.norm(s.Q-np.array(p),axis=1)); return i,dijkstra(s.G,indices=i,limit=h)
    def lat(s,d,bk=.012):
        """Bề rộng lát cắt theo khoảng cách từ mũi."""
        r=[]
        for t in np.arange(bk,.5,bk):
            k=(d>t-bk)&(d<=t)
            if not k.any(): break
            q=s.Q[k]; r.append((round(t,3),round(float(np.linalg.norm(q.max(0)-q.min(0))),3),np.round(q.mean(0),3).tolist()))
        return r
    def dat(s): 
        s.me.data.vertices.foreach_set('co',s.Q[s.w].astype('f4').ravel()); s.me.data.update()
    def bet(s,tip,d0,lun=0.,huong=None,tranh=(),dt=.26):
        """San phẳng một hay nhiều mũi: mọi đỉnh gần mũi hơn d0 căng lại thành màng phẳng trên vành gốc, có thể ấn lún vào trong."""
        from scipy.sparse.linalg import spsolve; from scipy.sparse import diags
        d=np.min([s.xa(p_,d0+.1)[1] for p_ in (tip if isinstance(tip,list) else [tip])],axis=0); A=(s.G>0).astype(float); deg=np.asarray(A.sum(1)).ravel(); t=d<d0
        for p_ in tranh: t&=s.xa(p_,dt+.05)[1]>dt   # chừa các nhánh giữ lại
        t=np.flatnonzero(t); L=(diags(deg)-A).tocsr(); r=np.ones(len(s.Q),bool); r[t]=False; r=np.flatnonzero(r); b=-(L[t][:,r]@s.Q[r]); K=L[t][:,t].tocsc(); X=np.c_[tuple(spsolve(K,b[:,j]) for j in range(3))]
        if lun: h=np.array(huong,float); h/=np.linalg.norm(h); u=spsolve(K,np.ones(len(t))); X-=h*lun*(u/u.max())[:,None]**.5
        s.Q[t]=X; s.dat(); return len(t)
    def xoay(s,tip,goc,d1,d2,truc=(0,0,1)):
        """Xoay một nhánh quanh gốc của nó (độ), êm dần từ d1 tới d2."""
        i,d=s.xa(tip,d2+.02); g=s.Q[(d>d2-.02)&(d<d2)].mean(0); w=np.clip((d2-d)/(d2-d1),0,1); w=w*w*(3-2*w); k=np.flatnonzero(w>0)
        for j in k: s.Q[j]=g+np.array(M.Rotation(math.radians(goc*w[j]),3,V(truc))@V(s.Q[j]-g))
        s.dat(); return g
    def ghi(s,ra):
        d=s.me.data
        for a in ('custom_normal','sharp_face','sharp_edge'):
            if a in d.attributes: d.attributes.remove(d.attributes[a])
        d.polygons.foreach_set('use_smooth',[True]*len(d.polygons)); bpy.ops.object.select_all(action='DESELECT'); s.me.select_set(True); bpy.ops.export_scene.gltf(filepath=ra,use_selection=True,export_format='GLB',export_yup=True)
def cua_dat(h):
    h.bet((.201,-.341,.024),.275,.012,(0,-1,0))
    for mui,goc in (((-.339,-.439,.039),3),((-.101,-.499,.025),6),((.102,-.422,.023),10)): h.xoay(mui,goc,.17,.25)
    k=np.flatnonzero((np.linalg.norm(h.Q[:,:2]-[.094,-.307],axis=1)<.03)&(h.Q[:,2]<.27)); h.bet(h.Q[k[np.argmin(h.Q[k,1])]],.06)
def trum_cua_ganh_cho(h):
    for y in (1,-1):
        h.bet([(-.387,.32*y,.007),(-.345,.403*y,.026)],.345,.015,(-.7,.7*y,0),tranh=((-.424,.225*y,.001),(-.118,.484*y,.032)))
        for mui,goc in (((-.424,.225*y,.001),-21),((-.118,.484*y,.032),11),((.057,.45*y,.013),4)): h.xoay(mui,goc*y,.17,.25)
def trum_song_tuong_bun_0(h):
    mui=np.array([.157,.232,.99]); _,d=h.xa(mui,.3); g=h.Q[(d>.245)&(d<.265)].mean(0); h.xoay(mui,-math.degrees(math.atan2(mui[1]-g[1],mui[0]-g[0])-math.atan2(.241-g[1],.236-g[0])),.19,.265)
def trum_song_tuong_bun_1(h):
    h.bet((.155,.18,.807),.075); h.bet((.13,-.164,.894),.128,.012,(0,-1,0))
    for q in ((.095,-.165,.795),(.165,.175,.785)): h.bet(q,.042)
if __name__=='__main__': h=Hinh(sys.argv[2]); globals()[sys.argv[1]](h); h.ghi(sys.argv[3])
