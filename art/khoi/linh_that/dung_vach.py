from vach_da import *
import time; t0=time.time()
bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=int(os.environ.get('MAU','24')); s.cycles.use_denoising=True
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(.62,.74,.95,1); bg.inputs[1].default_value=.88; s.view_settings.view_transform='Standard'
n=Nguoi('v',dau=1.10,tay=1.10,**thu2.VACH); n.nhich=dict(l=-.006,r=.006); thu2.lam(n); print('mat',time.time()-t0); m=dung(n,'#2f6fb8'); print('ao',time.time()-t0)
K=khien(vl_khien('#b07a48','#2f6fb8')); K.parent=n.arm; C=chuy(); C.parent=n.arm
def dang():
    goc={'pelvis':(0,-2,6),'spine_01':(-1,1,-3),'spine_02':(-2,1,-4),'neck_01':(3,0,4),'head':(0,-3,6)}; n.dang(goc); z=n.H['foot_l'].z
    tl,cl=n.chan_toi('l',(.20,-.10,z)); tr,cr=n.chan_toi('r',(-.17,.09,z),(-.35,-1,0)); dt=-.012
    dl=(.47,-.26,1.285); dr=(-.33,-.30,1.16)
    ul,ll=n.tay_toi('l',dl,(.8,.4,-.6)); ur,lr=n.tay_toi('r',dr,(-.7,.5,-.8)); T={}; T.update(n.nam('l',.42)); T.update(n.nam('r',.9))
    n.dang(goc,dict(thigh_l=tl,calf_l=cl,thigh_r=tr,calf_r=cr,foot_l=(.35,-1,-.42),foot_r=(-.45,-1,-.42),upperarm_l=ul,lowerarm_l=ll,upperarm_r=ur,lowerarm_r=lr,hand_l=(.06,-.95,-.22),hand_r=(.25,-.55,.8)),(0,0,dt),truc=T,cam=dict(l=(1,.25,0),r=(.12,-.9,-.42)))
dang(); K.location=(.54,-.335,.615); K.rotation_euler=(math.radians(-6),0,math.radians(26))
def cam_vu_khi(o,b,d,lan=0):
    n.arm.data.pose_position='POSE'; M=n.Hd['hand_'+b]+n.Q['hand_'+b]@(n.diem_nam(b)-n.H['hand_'+b]); o.matrix_basis=Matrix.Translation(M)@Vector(d).to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Rotation(math.radians(lan),4,'Z')
cam_vu_khi(C,'r',-(n.Q['hand_r']@n.truc_nam['r']))
def den(h,e,c,a=.15):
    l=bpy.data.lights.new('d','SUN'); l.energy=e; l.color=c; l.angle=a; o=bpy.data.objects.new('d',l); bpy.context.collection.objects.link(o); o.rotation_euler=(-Vector(h)).to_track_quat('-Z','Y').to_euler()
den((-.75,-1.5,1.1),3.2,(1,.93,.82),.5); den((1.2,.8,.9),1.8,(.95,.95,1),.3)
bpy.ops.mesh.primitive_plane_add(size=30); g=bpy.context.object; N=Nut('nen',Roughness=.9,Base_Color=(.42,.44,.30)); g.data.materials.append(N.m)
c=bpy.data.cameras.new('c'); c.type='PERSP'; c.lens=80; o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); s.camera=o
def chup(ten,goc,tam,xa,co,cao=4):
    a=math.radians(goc); e=math.radians(cao); o.location=Vector(tam)+Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))*xa; o.rotation_euler=(Vector(tam)-o.location).to_track_quat('-Z','Y').to_euler(); s.render.resolution_x,s.render.resolution_y=co; s.render.filepath=f'{RA}/{ten}.png'; bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    for v_ in os.environ.get('ANH','truoc sau').split():
        chup(v_,*dict(truoc=(0,(.05,0,.88),5.2,(700,900)),sau=(150,(.0,0,.88),5.2,(700,900)),mat=(14,(.03,-.05,1.54),1.6,(800,800)),tay=(10,(.45,-.2,1.2),1.2,(600,600)),cheo=(38,(0,0,.88),5.2,(700,900)))[v_])
    print('xong',time.time()-t0)
