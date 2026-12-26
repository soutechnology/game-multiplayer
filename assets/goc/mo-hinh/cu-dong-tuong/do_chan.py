# do_chan.py <canh> <giây,giây>: đế giày trên màn hình (điểm ảnh khung 2560) + khung bao + hụt tay
import sys,importlib.util,bpy,os,gc,math,numpy as np
from bpy_extras.object_utils import world_to_camera_view as w; from mathutils import Vector as V
k=sys.argv[1]; ms=[float(x) for x in sys.argv[2].split(',')]; sys.argv=['x',k]
sp=importlib.util.spec_from_file_location('cc',os.environ.get('MA',os.path.join(os.path.dirname(os.path.abspath(__file__)),'canh.py'))); C=importlib.util.module_from_spec(sp); sp.loader.exec_module(C)
K,ham,_=C.HE[k](); O=C.dung(1); K.may(O); ham(0); z=next(o for o in gc.get_objects() if type(o).__name__=='Tuong'); G={g.index:g.name for g in z.than.vertex_groups}; I={b:[v.index for v in z.than.data.vertices if sum(g.weight for g in v.groups if G[g.group] in ('foot_'+b,'ball_'+b))>.6] for b in 'lr'}
for t in ms:
    z.LE.clear(); ham(t); bpy.context.view_layer.update(); e=z.than.evaluated_get(bpy.context.evaluated_depsgraph_get()); m=e.to_mesh(); s=f'KQ {k} {t:.2f} hut {max(z.LE,default=0)*1800:.0f}mm'
    for b in 'rl':
        P=[m.vertices[i].co for i in I[b]]; q=min(P,key=lambda c:c.z); y=[(1-w(C.s,O,c).y)*1440 for c in P]; s+=f' | {b} z {q.z*1800:5.0f}mm y {max(y):.0f}'
    print(s,flush=True); e.to_mesh_clear()
