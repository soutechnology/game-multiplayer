"""RAIN=rain.blend python tuong.py <rộng> <mẫu> : Mã Phi Vân của trang đầu, mở mắt và nhắm mắt. Cần tuong_hoa_si.py của bộ tướng mới"""
import os; TAM=os.environ.get("TAM","/tmp/trang_dau"); os.makedirs(TAM,exist_ok=True)
import sys,os; RA,W,MAU=TAM+'/tuong.png',int(sys.argv[1]),int(sys.argv[2]); sys.argv=[sys.argv[0],'x']; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from tuong_hoa_si import *
import tuong_hoa_si as T
d=T.ma_phi_van(); m=d['m']; s=m.s; T.canh(m,W,W)
for o in list(bpy.data.objects):
    if o.type=='LIGHT': bpy.data.objects.remove(o)
def den(p,nhin,e,z,k):
    l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=z; l.color=k; o=bpy.data.objects.new('l',l); s.collection.objects.link(o); o.location=p; o.rotation_euler=(V(*nhin)-V(*p)).to_track_quat('-Z','Y').to_euler()
den((-2.0,-2.3,2.7),(0,0,1.35),165,.7,(1,.88,.70))      # sáng chính: trái trước, cao
den((2.6,-1.6,1.2),(0,0,1.2),16,1.8,(.62,.74,1))         # bù lạnh rất nhẹ
den((1.7,2.0,2.2),(.1,0,1.4),620,.7,(1,.66,.30))         # viền nắng sau phải
den((-1.9,1.7,1.9),(-.1,0,1.3),330,.7,(.45,.72,1))       # viền xanh trời sau trái
den((.3,-1.2,.2),(0,0,1.1),7,1.2,(1,.55,.30))            # hắt đất
w=s.world.node_tree.nodes['Background']; w.inputs[1].default_value*=.55
for M in bpy.data.materials:  # bớt bóng nhựa
    if not M.node_tree: continue
    for b in M.node_tree.nodes:
        if b.type=='BSDF_PRINCIPLED' and 'eye' not in M.name.lower() and 'toc' not in M.name:
            i=b.inputs['Specular IOR Level']; 
            if not i.links: i.default_value*=.55
            r=b.inputs['Roughness']
            if not r.links: r.default_value=max(r.default_value,.5)
            if b.inputs['Coat Weight'].default_value and not b.inputs['Coat Weight'].links: b.inputs['Coat Weight'].default_value*=.3
k=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',k); s.collection.objects.link(co); s.camera=co; k.lens=43; co.location=(-.10,-3.05,1.08); t=V(.16,0,1.335); co.rotation_euler=(t-co.location).to_track_quat('-Z','Y').to_euler()
s.cycles.samples=MAU; s.render.resolution_x=W; s.render.resolution_y=W*10//16; i=s.render.image_settings; i.media_type='IMAGE'; i.file_format='PNG'; i.color_mode='RGBA'; s.render.filepath=RA; bpy.ops.render.render(write_still=True)
from bpy_extras.object_utils import world_to_camera_view as wc
mat=(m.cho('MSTR-Eye.L')+m.cho('MSTR-Eye.R'))/2; q=wc(s,co,mat); print('MAT',q[0],1-q[1])
import dong_tuong; dong_tuong.nham(m,1.); bpy.context.view_layer.update()
s.render.use_border=True; s.render.use_crop_to_border=False; s.render.border_min_x,s.render.border_max_x,s.render.border_min_y,s.render.border_max_y=q[0]-.07,q[0]+.07,q[1]-.05,q[1]+.05
s.render.filepath=RA.replace('.png','_nham.png'); bpy.ops.render.render(write_still=True)
