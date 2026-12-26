"""Ghi bốn động tác vào khung xương rồi xuất: cu-dong.blend để sửa tay, cu-dong.glb bản nhẹ.
LAM=<thư mục làm việc> MAT=30000 TEXC=1024 python xuat.py <thư mục ra>"""
import os,sys
RA=sys.argv[1]; sys.argv=['xuat.py','khong']
from dong import *
MAT,TEXC=int(os.environ.get('MAT',30000)),int(os.environ.get('TEXC',1024)); s.render.fps=60
an=[o for o in s.objects if o.name.startswith('nanh_')]; ar.animation_data_create()
for a,(f,T) in HAM.items():
    vong=a in ('dung','chay'); n=round(T*60); ac=bpy.data.actions.new(a); ac.use_fake_user=True; ar.animation_data.action=ac; truoc={}
    for i in range(n+1):
        t=(i%n if vong else i)/60; dat(f(t),a=='nga',.15+1.6*mm((t-.6)/.35))
        for b in ar.pose.bones:
            l,r,_=b.matrix_basis.decompose(); r=-r if b.name in truoc and truoc[b.name].dot(r)<0 else r; truoc[b.name]=r.copy()
            b.rotation_quaternion=r; b.location=l; b.scale=(1,1,1); b.keyframe_insert('rotation_quaternion',frame=i); b.keyframe_insert('location',frame=i)
    tr=ar.animation_data.nla_tracks.new(); tr.name=a; st=tr.strips.new(a,0,ac); tr.mute=True; ar.animation_data.action=None; print('DONG',a,n+1,flush=True)
ar.animation_data.action=bpy.data.actions['dung']; ar.animation_data.action_slot=bpy.data.actions['dung'].slots[0]
s.frame_start,s.frame_end=0,192; s.frame_set(0)
bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=RA+'/cu-dong.blend',compress=True)
# bản nhẹ: ít mặt, ảnh nhỏ, bỏ nút tô lòng miệng vì glTF không hiểu
ar.animation_data.action=None
for tr in ar.animation_data.nla_tracks: tr.mute=False
for b in ar.pose.bones: b.matrix_basis.identity()
bpy.context.view_layer.objects.active=me; m=me.modifiers.new('g','DECIMATE'); m.ratio=MAT/len(me.data.polygons); bpy.ops.object.modifier_move_to_index(modifier='g',index=0); bpy.ops.object.modifier_apply(modifier='g')
nt=me.data.materials[0].node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); mx=b.inputs['Base Color'].links[0].from_node; nt.links.new(mx.inputs['A'].links[0].from_socket,b.inputs['Base Color'])
for q in nt.nodes:
    if q.type=='TEX_IMAGE' and q.image: q.image.scale(TEXC,TEXC)
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in (ar,me,*an)]
bpy.ops.export_scene.gltf(filepath=RA+'/cu-dong.glb',export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True,export_optimize_animation_size=True,export_image_format='WEBP',export_image_quality=88)
print('XONG',len(me.data.polygons))
