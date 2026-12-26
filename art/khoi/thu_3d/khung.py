"""Dựng khung xương riêng cho Thú gió rồi gắn vào mô hình Tripo. python khung.py thu_gio.glb thu_gio.blend"""
import bpy,os,sys,math,numpy as np
from mathutils import Vector as V
LAM=os.environ.get('LAM','.')  # thư mục làm việc: thu_gio.glb, thu_gio.blend, w.npz
X={'hong':(None,(-.02,0,.295),(.055,0,.305)),'lung':('hong',(.055,0,.305),(.125,0,.32)),'nguc':('lung',(.125,0,.32),(.20,0,.35)),'co':('nguc',(.20,0,.35),(.29,0,.40)),'dau':('co',(.29,0,.40),(.47,0,.375)),'ham':('dau',(.335,0,.362),(.455,0,.305)),
 'duoi1':('hong',(-.04,0,.315),(-.135,0,.295)),'duoi2':('duoi1',(-.135,0,.295),(-.235,0,.297)),'duoi3':('duoi2',(-.235,0,.297),(-.325,0,.325)),'duoi4':('duoi3',(-.325,0,.325),(-.405,0,.37)),'duoi5':('duoi4',(-.405,0,.37),(-.485,0,.42))}
for b,y in (('l',1),('r',-1)):
    X.update({f'tai_{b}':('dau',(.295,y*.052,.425),(.235,y*.095,.505)),f'dui_{b}':('hong',(.02,y*.075,.275),(.068,y*.108,.172)),f'cang_{b}':(f'dui_{b}',(.068,y*.108,.172),(-.040,y*.118,.128)),f'ban_{b}':(f'cang_{b}',(-.040,y*.118,.128),(.0,y*.150,.028)),f'ngon_{b}':(f'ban_{b}',(.0,y*.150,.028),(.095,y*.165,.012)),
     f'vai_{b}':('nguc',(.165,y*.075,.30),(.150,y*.095,.205)),f'tay_{b}':(f'vai_{b}',(.150,y*.095,.205),(.205,y*.068,.135)),f'vuot_{b}':(f'tay_{b}',(.205,y*.068,.135),(.215,y*.060,.075))})
if __name__=='__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=sys.argv[1]); s=bpy.context.scene
    me=[o for o in s.objects if o.type=='MESH'][0]; M=me.matrix_world.copy(); me.parent=None; me.data.transform(M); me.matrix_world.identity(); me.name='thu_gio'
    for o in list(s.objects):
        if o!=me: bpy.data.objects.remove(o)
    P=np.empty(len(me.data.vertices)*3,'f4'); me.data.vertices.foreach_get('co',P); P=P.reshape(-1,3); print('HOP',P.min(0),P.max(0),len(me.data.polygons))
    P[:,2]-=P[:,2].min(); me.data.vertices.foreach_set('co',P.ravel()); me.data.update()
    ad=bpy.data.armatures.new('xuong'); ar=bpy.data.objects.new('xuong',ad); s.collection.objects.link(ar); bpy.context.view_layer.objects.active=ar; bpy.ops.object.mode_set(mode='EDIT')
    for n,(c,a,b) in X.items(): e=ad.edit_bones.new(n); e.head=a; e.tail=b; e.parent=ad.edit_bones[c] if c else None
    bpy.ops.object.mode_set(mode='OBJECT')
    # lưới thay thế liền khối để tính trọng số, rồi chép sang lưới thật
    px=me.copy(); px.data=me.data.copy(); s.collection.objects.link(px); r=px.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=.0055; bpy.context.view_layer.objects.active=px; bpy.ops.object.select_all(action='DESELECT'); px.select_set(True); bpy.ops.object.modifier_apply(modifier='r'); px.data.materials.clear(); px.data.transform(__import__('mathutils').Matrix.Scale(10,4)); ar.data.transform(__import__('mathutils').Matrix.Scale(10,4)); print('LUOI THAY',len(px.data.vertices))
    ar.select_set(True); bpy.context.view_layer.objects.active=ar; bpy.ops.object.parent_set(type='ARMATURE_AUTO'); n0=sum(1 for v in px.data.vertices if not v.groups); print('THIEU',n0)
    px.data.transform(__import__('mathutils').Matrix.Scale(.1,4)); ar.data.transform(__import__('mathutils').Matrix.Scale(.1,4))
    from mathutils.kdtree import KDTree
    nh=[g.name for g in px.vertex_groups]; W=np.zeros((len(px.data.vertices),len(nh)),'f4'); kd=KDTree(len(px.data.vertices))
    for v in px.data.vertices:
        kd.insert(v.co,v.index)
        for g in v.groups: W[v.index,g.group]=g.weight
    kd.balance(); U=np.zeros((len(P),len(nh)),'f4')
    for i,p in enumerate(P):
        q=kd.find_n(V(p),4); w=np.array([1/(d+1e-4) for _,_,d in q]); U[i]=(W[[j for _,j,_ in q]]*w[:,None]).sum(0)/w.sum()
    # hàm dưới: phần đầu nằm dưới đường miệng
    jd,jh=nh.index('dau'),nh.index('ham'); x,z=P[:,0],P[:,2]; np.savez(LAM+'/w.npz',P=P,U=U,nh=nh)
    bpy.data.objects.remove(px); 
    for k,n in enumerate(nh): me.vertex_groups.new(name=n)
    me.parent=ar; m=me.modifiers.new('xuong','ARMATURE'); m.object=ar; bpy.ops.wm.save_as_mainfile(filepath=sys.argv[2])
