"""Dò xuyên cho lính cưỡi: python xuyen2.py <mô-đun> <động> <khung>. Cặp phần người với thú, đồ cầm với cả hai; số = số cặp mặt cắt nhau, 'sâu' = sâu nhất của đỉnh người chìm vào thú (theo cỡ thú)."""
import sys,importlib; mo,a,k=sys.argv[1],sys.argv[2],int(sys.argv[3]); sys.argv=['x']; B=importlib.import_module(mo); from nguoi import *
from mathutils.bvhtree import BVHTree as T
Q_=B.Q_; n=Q_.n; dg=bpy.context.evaluated_depsgraph_get
def nh(x):
    b=x[-1] if x[-2:] in('_l','_r') else ''
    for c,t in (('head','dau'),('neck','dau'),('spine','than'),('pelvis','mong'),('clavicle','than'),('upperarm','bap_'),('lowerarm','cang_'),('thigh','dui_'),('calf','ong_'),('foot','ban_'),('ball','ban_')):
        if x.startswith(c): return t+(b if t.endswith('_') else '')
    return 'tay_'+b if b else 'than'
mv=n.U.argmax(1); g=np.array([nh(x) for x in n.NH])[mv]
def mat(o):
    e=o.evaluated_get(dg()); m=e.to_mesh(); P=np.empty(len(m.vertices)*3,'f4'); m.vertices.foreach_get('co',P); P=P.reshape(-1,3)@np.array(o.matrix_world.to_3x3()).T+np.array(o.matrix_world.translation); m.calc_loop_triangles(); F=np.empty(len(m.loop_triangles)*3,'i4'); m.loop_triangles.foreach_get('vertices',F); e.to_mesh_clear(); return P,F.reshape(-1,3)
f,TG=B.HAM[a]
for i in range(k):
    t=TG*i/(k-1); n_=B.n.dat(f(t)); bpy.context.view_layer.update(); PT,FT=mat(Q_.me); th=T.FromPolygons(PT.tolist(),FT.tolist()); PN,FN=mat(n.me); e=[]; ng={}
    for x in sorted(set(g)):
        fx=FN[(g[FN]==x).all(1)]; 
        if len(fx)<20: continue
        ii,jj=np.unique(fx,return_inverse=True); ng[x]=T.FromPolygons(PN[ii].tolist(),jj.reshape(-1,3).tolist()); c=len(ng[x].overlap(th))
        if c>6:
            sau=0
            for p in PN[ii][::12]:
                q,no,_,d=th.find_nearest(V(p))
                if no.dot(V(p)-q)<0: sau=max(sau,d)
            e.append(f'{x}×thu={c}({sau:.3f})')
    for o in Q_.phu:
        if o is n.me or o.name.startswith(('cuong','yen','lua')): continue
        P,F=mat(o); w=T.FromPolygons(P.tolist(),F.tolist()); c=len(w.overlap(th)); c>6 and e.append(f'{o.name}×thu={c}'); [e.append(f'{o.name}×{x}={len(w.overlap(ng[x]))}') for x in ng if not x.startswith('tay') and len(w.overlap(ng[x]))>6]; P[:,2].min()<-.012 and e.append(f'{o.name} lún {-P[:,2].min():.3f}')
    PN[:,2].min()<-.012 and e.append(f'người lún {-PN[:,2].min():.3f}')
    for b,(g_,l_,v_) in n.cotay.items():
        if g_>30 or abs(l_)>32 or abs(v_)>95: e.append(f'CỔ TAY {b} {g_:.0f}/{l_:.0f}/{v_:.0f}')
    e+=[f'HỤT {b} {v:.3f}' for b,v in n.hut.items() if v>.012]; print(f'{a} {t:.2f}s',' '.join(e) or 'sạch',flush=True)
