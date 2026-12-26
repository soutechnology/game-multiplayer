# do_xuyen.py <canh> <mốc đầu> <mốc cuối> <bước khung>: đo tay, tên, dây đâm vào đầu và thân (mm, người cao 1,8 m)
import sys,importlib.util,numpy as np,bpy
k,a,b,st=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); sys.argv=[sys.argv[0],k]
import os
sp=importlib.util.spec_from_file_location('cc',os.environ.get('MA',os.path.join(os.path.dirname(os.path.abspath(__file__)),'canh.py'))); C=importlib.util.module_from_spec(sp); sp.loader.exec_module(C)
from mathutils.bvhtree import BVHTree
from mathutils import Vector as V
K,ham,_=C.HE[k](); O_=C.dung(1); K.may(O_); ham(0)
o=[x for x in bpy.data.objects if x.type=='MESH' and any(m.type=='ARMATURE' for m in x.modifiers)]; o=max(o,key=lambda x:len(x.data.vertices)); ten=o.vertex_groups
n=len(o.data.vertices); G={g.index:g.name for g in ten}; W={x:np.zeros(n) for x in('dau','tay_r','tay_l')}
CON=('hand','lowerarm','thumb','index','middle','ring','pinky')
for v in o.data.vertices:
    for g in v.groups:
        m=G[g.group]
        if m.startswith(('head','neck')): W['dau'][v.index]+=g.weight
        for s in 'rl':
            if m.endswith('_'+s) and m.startswith(CON): W['tay_'+s][v.index]+=g.weight
F=np.array([p.vertices[:3] for p in o.data.polygons]); D=W['dau']>.5; R=W['tay_r']>.6; L=W['tay_l']>.6
L_=np.zeros(n,bool)
for v in o.data.vertices: L_[v.index]=sum(g.weight for g in v.groups if G[g.group].endswith('_l') and any(c in G[g.group] for c in ('lowerarm','upperarm')))>.5
RL=np.zeros(n,bool)
for v in o.data.vertices: RL[v.index]=sum(g.weight for g in v.groups if G[g.group].endswith('_r') and any(c in G[g.group] for c in ('lowerarm','upperarm')))>.5
arm=np.zeros(n,bool)
for v in o.data.vertices: arm[v.index]=sum(g.weight for g in v.groups if any(c in G[g.group] for c in CON+('upperarm','clavicle')))>.25
fd=F[D[F].all(1)]; ft=F[(~arm&~D)[F].all(1)]
def quan(T,q):
    # số vòng quấn quanh điểm: >0,5 là thật sự nằm trong khối, không bị mặt lá hở đánh lừa
    a,b,c=(T[:,i]-q for i in range(3)); A,B,C_=(np.linalg.norm(x,axis=1) for x in (a,b,c)); return np.arctan2(np.einsum('ij,ij->i',a,np.cross(b,c)),A*B*C_+np.einsum('ij,ij->i',a,b)*C_+np.einsum('ij,ij->i',b,c)*A+np.einsum('ij,ij->i',c,a)*B).sum()/(2*np.pi)
def sau(bv,P):
    r=[]
    for p in P:
        c,nn,_,d=bv.find_nearest(V(p),.06)
        if c is not None:
            x=(V(p)-c).dot(nn)
            if x<0 and x<-.5*d: r.append((d,p))
    r=[x for x in r[::max(1,len(r)//40)] if quan(TT,np.array(x[1]))>.5] if r else r
    return (len(r),round(max((q[0] for q in r),default=0)*1837,1))
def lay(x):
    e=x.evaluated_get(bpy.context.evaluated_depsgraph_get()); m=e.to_mesh(); P=np.empty(len(m.vertices)*3); m.vertices.foreach_get('co',P); P=P.reshape(-1,3); M=np.array(x.matrix_world); e.to_mesh_clear(); return P@M[:3,:3].T+M[:3,3]
day=bpy.data.objects.get('day'); mui=[x for x in bpy.data.objects if x.type=='MESH' and x is not o and len(x.data.vertices)>100]
for f in ([int(x) for x in os.environ['BANG'].split(',')] if 'BANG' in os.environ else range(a,b,st)):
    ham(f/60); bpy.context.view_layer.update(); P=lay(o); bd=BVHTree.FromPolygons(P.tolist(),fd.tolist()); bt=BVHTree.FromPolygons(P.tolist(),ft.tolist()); TT=P[F[(~arm)[F].all(1)]]; s=f'KQ {f:3d}'
    for nm,T in (('tayP',P[R][::2]),('tayT',P[L][::4])): s+=f' {nm}-dau{sau(bd,T)} {nm}-than{sau(bt,T)}'
    if day:
        q=[V(p.co[:3]) for p in day.data.splines[0].points]; T=[q[i].lerp(q[i+1],u) for i in(0,1) for u in np.linspace(0,1,80)]; s+=f' day-dau{sau(bd,T)} day-than{sau(bt,T)}'
    for i,x in enumerate(mui):
        if not x.hide_render: s+=f' do{i}-dau{sau(bd,lay(x)[::6])}'
    # dây và tên với cẳng tay cầm cung (bỏ bàn tay)
    if day:
        TT=P[F[L_[F].all(1)]]; bl=BVHTree.FromPolygons(P.tolist(),F[L_[F].all(1)].tolist()); s+=f' day-tayT{sau(bl,T)}'
        for i,x in enumerate(mui):
            if not x.hide_render and len(x.data.vertices): s+=f' do{i}-tayT{sau(bl,lay(x)[::3])}'
    if day:
        fr=F[RL[F].all(1)]; TT=P[fr]; br=BVHTree.FromPolygons(P.tolist(),fr.tolist())
        for i,x in enumerate(mui):
            if not x.hide_render: s+=f' do{i}-tayP2{sau(br,lay(x)[::3])}'
    print(s,flush=True)
