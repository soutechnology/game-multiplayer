"""Dò chỗ xuyên nhau: python xuyen.py <mô-đun trùm> <động tác> <số khung>. In từng khung cặp bộ phận nào cắt nhau (số cặp mặt, đã trừ thế nghỉ) và vật nào lún đất."""
import sys,importlib; mo,a,k=sys.argv[1],sys.argv[2],int(sys.argv[3]); sys.argv=[mo]; B=importlib.import_module(mo); from nguoi import *
from mathutils.bvhtree import BVHTree as T
n=B.n; me=n.me.data; F=np.empty(len(me.polygons)*3,'i4'); me.polygons.foreach_get('vertices',F); F=F.reshape(-1,3)
def nh(x):
    b=x[-1] if x[-2:] in('_l','_r') else ''
    if x.startswith(('head','neck')): return 'dau'
    if x.startswith(('spine','pelvis','clavicle')): return 'than'
    if x.startswith('upperarm'): return 'bap_'+b
    if x.startswith('lowerarm'): return 'cang_'+b
    if x.startswith(('thigh',)): return 'dui_'+b
    if x.startswith(('calf','foot','ball')): return 'chan_'+b
    return 'tay_'+b if b else 'than'
nh=getattr(B,'NHOM',nh); tn=[nh(x) for x in n.NH]; U=n.U; mv=U.argmax(1); chac=U.max(1)>.6; g=np.array(tn)[mv]; NF={x:F[(g[F]==x).all(1)&chac[F].all(1)] for x in set(tn)}
VAT={o.name:(np.array([v.co for v in o.data.vertices]),[tuple(p.vertices) for p in o.data.polygons],o.vertex_groups[0].name) for o in B.VAT}
def cay(D_):
    A=np.array([D_[x] for x in n.NH]); P=np.einsum('vk,kij,vj->vi',U,A,n.Ph)[:,:3]; r={}; z={}
    for x,f in NF.items():
        if len(f)<20: continue
        i,j=np.unique(f,return_inverse=True); r[x]=T.FromPolygons(P[i].tolist(),j.reshape(-1,3).tolist()); z[x]=P[i,2].min()
    for x,(v,f,b) in VAT.items(): m=np.array(D_[b]); q=v@m[:3,:3].T+m[:3,3]; r[x]=T.FromPolygons(q.tolist(),f); z[x]=q[:,2].min()
    return r,z
ke={('dau','than')}|{(p+b,q+b) for b in 'lr' for p,q in (('bap_','cang_'),('cang_','tay_'),('dui_','chan_'))}|{(p+b,'than') for b in 'lr' for p in ('bap_','dui_')}|{('dui_l','dui_r'),('bap_l','dau'),('bap_r','dau')}|getattr(B,'KE',set())
bo={(o.name,x) for o in B.VAT for x in B.CAM[o.name]}
I=M.Identity(4); r0,_=cay({x:I for x in n.ten}); ten=sorted(r0); cap=[(x,y) for i,x in enumerate(ten) for y in ten[i+1:] if not {(x,y),(y,x)}&(ke|bo)]; nen={c:len(r0[c[0]].overlap(r0[c[1]])) if not {c[0],c[1]}&set(VAT) else 0 for c in cap}
f,TG=B.HAM[a]; xau={}
for i in range(k):
    t=TG*i/(k-1); r,z=cay(n.dat(f(t),B.CHAM.get(a))); e=[]
    for c in cap:
        s=len(r[c[0]].overlap(r[c[1]]))-nen[c]
        if s>6: e.append(f'{c[0]}×{c[1]}={s}')
    e+=[f'{x} lún {-v:.3f}' for x,v in z.items() if v<-.012]
    for b,(g_,l_,*v_) in getattr(n,'cotay',{}).items():
        if g_>30 or abs(l_)>32 or v_ and abs(v_[0])>95: e.append(f'CỔ TAY {b} gập {g_:.0f} lệch {l_:.0f} vặn {v_[0] if v_ else 0:.0f}')
    e+=[f'HỤT TAY {b} {v:.3f}' for b,v in getattr(n,'hut',{}).items() if v>.012]
    print(f'{a} {t:.2f}s',' '.join(e) or 'sạch',flush=True)
print('CUOI',{x:round(float(v),3) for x,v in z.items()})
