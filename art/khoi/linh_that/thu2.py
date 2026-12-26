import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); from da_toc import *; from soi import *
bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=16; s.cycles.use_denoising=True; s.render.resolution_x,s.render.resolution_y=1400,900
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.62,.74,.95,1); w.node_tree.nodes['Background'].inputs[1].default_value=.75
VACH=dict(gia=.62,co=.95,beo=.68,cao=.58,chung=dict(asian=.45,african=.15,caucasian=.40),can=.6,net={'nose/nose-hump-incr':.9,'nose/nose-scale-horiz-incr':.6,'nose/nose-scale-depth-incr':.6,'nose/nose-scale-vert-incr':.7,'nose/nose-width1-incr':.7,'nose/nose-trans-out':.35,'chin/chin-width-incr':1.,'chin/chin-bones-incr':.8,'chin/chin-prominent-incr':.5,'cheek/*cheek-bones-incr':1.,'eyebrows/eyebrows-trans-forward':1.,'head/head-square':1.,'neck/neck-scale-horiz-incr':1.,'torso/torso-scale-horiz-incr':.9,'torso/torso-scale-depth-incr':.7,'torso/torso-vshape-incr':1.,'torso/torso-muscle-pectoral-incr':.8,'arms/*lowerarm-muscle-incr':1.,'arms/*lowerarm-scale-horiz-incr':.8,'arms/*lowerarm-scale-depth-incr':.8,'arms/*upperarm-shoulder-muscle-incr':.8,'hands/*hand-fingers-diameter-incr':.8,'legs/*lowerleg-scale-horiz-incr':.4,'forehead/forehead-nubian-incr':.5,'nose/nose-width2-incr':.6,'nose/nose-volume-incr':.4,'cheek/*cheek-inner-decr':.5,'head/head-scale-vert-decr':.3,'eyes/*eye-scale-incr':1.25,'eyes/*eye-height2-incr':.5,'mouth/mouth-scale-horiz-incr':.5,'ears/*ear-scale-incr':.4},mat={'browDownLeft':1.,'browDownRight':.45,'browOuterUpRight':.8,'browInnerUp':.1,'noseSneerLeft':.3,'mouthSmileLeft':.9,'mouthSmileRight':.2,'mouthPress':.15,'mouthDimpleLeft':.5,'eyeSquintLeft':.45,'cheekSquintLeft':.5})
mem_=lambda t: np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
def nep_mat(n,k=1.):
    M=n.moc; e=M['mat']; m=M['mieng']; O=[]
    for i,(z,w) in enumerate(((.043,.034),(.053,.028))): O.append(([v([x*w,0,e[2]+z+.0035*math.cos(x*2.4)]) for x in np.linspace(-1,1,9)],.0017*k))
    for g,b in ((1,'l'),(-1,'r')):
        O.append(([v([g*.0065,0,e[2]+.012]),v([g*.0085,0,e[2]+.021]),v([g*.0075,0,e[2]+.029])],.0019*k))
        O.append(([v([g*(.0205+.018*t**.8),0,m[2]+.030-.034*t]) for t in np.linspace(0,1,4)],.0022*k)); c=M[b]
        for q in (-.008,.0,.008): O.append(([c+[g*.0245,0,q*.5+.001],c+[g*.034,0,q*1.5]],.0014*k))
        O.append(([c+[-g*.012,0,-.0135],c+[g*.002,0,-.0175],c+[g*.015,0,-.0135]],.0018*k))
    return O
def lam(n):
    M=n.moc; e=M['l']; da(n,'#c67c4c',nep_=nep_mat(n),rau=.55,tuoi=1.,seo=[(e+[.004,-.03,.046],e+[.014,-.03,.016],.0052),(e+[.018,-.03,-.016],e+[.030,-.02,-.046],.0052)]); mat(n,'#7a4a1c')
    V_=vung_dau(n,.054); T=n.tam_dau; B=T+[0,.072,.082]
    def ve(P,N): return B-P+N*.0
    Q=moc_toc(n,V_,260,lambda P:np.linalg.norm(P-B,axis=1)*1.12,ve,xoan=.012,cung=1.,day=.007,nang=0,k=10,tra=True,tan=.02)
    bh=lambda P: np.exp(-((P[:,2]-e[2]-.004)/.028)**2)*(abs(P[:,0])>.05)*.42
    khoi_toc(n,[(Q,.0088,.72)],'#3a2118',(V_,.0045),bac=bh,min_=.0019,lang=2,goc_=.3); bui(n,B+[0,.016,.012],.030,'#3a2118')
    n.gan_cung(soi_luoi('soitoc',con(moc_toc(n,V_,900,lambda P:np.linalg.norm(P-B,axis=1)*1.08,ve,xoan=.01,cung=1.,day=.0085,nang=0,k=12,tra=True,tan=.02,seed=6),14,.0042,.5,roi=.0005),.00034,vl_soi('#2a1a14','#6a4128'),bh),'head')
    R_=vung_rau(n,1.15,0.,.0); C=M['cam']; dich=C+[0,-.014,-.082]
    def dai(P): return np.interp(abs(P[:,0]),[0,.03,.05,.07],[.92,.80,.55,.36])*np.linalg.norm(P-dich,axis=1)
    def ve_(P,N): H=dich-P; H/=np.linalg.norm(H,axis=1,keepdims=True); return H*[.9,1.,1.]+N*.16+np.c_[.10*np.sin(P[:,2]*160+P[:,0]*60),0*P[:,0],0*P[:,0]]
    Q=moc_toc(n,R_,240,dai,ve_,xoan=.06,cung=.95,day=.009,nang=.15,k=11,tra=True,tan=.10,seed=4); Q2=moc_toc(n,R_,260,lambda P:dai(P)*.6,ve_,xoan=.08,cung=.95,day=.012,nang=.1,k=11,tra=True,tan=.14,seed=9)
    m=M['mieng']; bv=BVHTree.FromPolygons(n.P.tolist(),[[y[0] for y in q] for q in goc()['F']['body']]); mep=[]
    for k in (1,-1):
        for a in range(5):
            L=[]
            for t in np.linspace(0,1,9): x=k*(.003+t*.040); z=m[2]+.0145-.0018*a-.002*t-.026*t**2.2; h=bv.ray_cast(Vector((x,-1,z)),Vector((0,1,0))); L.append(v(h[0])-[0,.0035,0])
            mep.append(L)
    br=lambda P: np.exp(-(P[:,0]/.034)**2)*mem_((C[2]+.012-P[:,2])/.07)*.55
    khoi_toc(n,[(Q,.0050,.6),(Q2,.0038,.7),(v(mep),.0052,.8)],'#3a2118',(lambda P,N:R_(P,N)*(P[:,2]<M['mieng'][2]+.002),lambda P:.0035+.0035*mem_((M['mieng'][2]-P[:,2])/.03)),min_=.0016,bac=br,lang=2,goc_=.15)
    sr=vl_soi('#26170f','#7d4a2a'); n.gan_cung(soi_luoi('soirau',np.concatenate([con(Q,34,.0082,.30,(.8,1.22)),con(Q2,24,.0065,.3,(.7,1.2),seed=8)]),.00042,sr,br),'head'); n.gan_cung(soi_luoi('soimep',con(v(mep),46,.0050,.3,(.85,1.12),.0006),.00034,sr),'head'); long_may_khoi(n)
def long_may_khoi(n,mau='#2a1a14',day=1.):
    ds=[]
    for k,b in ((1,'l'),(-1,'r')):
        e=n.moc[b]; x=np.linspace(-.020,.031,9); bv=BVHTree.FromPolygons(n.P.tolist(),[[y[0] for y in q] for q in goc()['F']['body']]); L=[]
        i=n.than[(n.P[n.than][:,1]<e[1]+.02)]; 
        for a in x:
            z=e[2]+.0215+.007*np.clip(a/.02,-1,1)-.010*np.clip((a-.014)/.016,0,1)+_may(n,b); h=bv.ray_cast(Vector((e[0]+k*a,-1,z)),Vector((0,1,0))); L.append(v(h[0])-[0,.0012,0])
        ds.append((v([L]),.0070*day,.5))
    bac=int(mau[1:3],16)>150  # lông mày bạc: sợi cùng màu, dài và rậm hơn
    n.gan_cung(soi_luoi('soimay',con(np.concatenate([d[0] for d in ds]),700 if bac else 260,.0075 if bac else .0040,.45,(.5,1.05),.0030 if bac else .0008),.00042 if bac else .00030,vl_soi('#8f887c','#e8e2d6') if bac else vl_soi('#1e120c','#3a261a')),'head'); khoi_toc(n,ds,mau,min_=.0011,goc_=.35)
def _may(n,b): return n.nhich.get(b,0)
if __name__=='__main__':
    n=Nguoi('v',dau=1.1,**VACH); n.nhich=dict(l=-.006,r=.006); lam(n); n.dang({'neck_01':(4,0,0)})
    def den(h,e,c,a=.15):
        l=bpy.data.lights.new('d','SUN'); l.energy=e; l.color=c; l.angle=a; o=bpy.data.objects.new('d',l); bpy.context.collection.objects.link(o); o.rotation_euler=(-Vector(h)).to_track_quat('-Z','Y').to_euler()
    den((-.9,-1.3,1.2),2.9,(1,.93,.82),.5); den((1.2,.8,.9),1.8,(.95,.95,1),.3)
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=.66; o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); s.camera=o; z=n.moc['mat'][2]-.02
    for i,(a,x) in enumerate(((20,0),)):
        import copy
    # hai góc nhìn trong một khung: xoay người
    s.render.resolution_x=700
    c.ortho_scale=.38
    for i,a in enumerate((-8,42)):
        n.arm.rotation_euler.z=math.radians(a); o.location=(0,-5,z); o.rotation_euler=(math.pi/2,0,0); s.render.filepath=f'{RA}/m{i}.png'; bpy.ops.render.render(write_still=True)
    from PIL import Image
    S=Image.new('RGB',(1400,900)); [S.paste(Image.open(f'{RA}/m{i}.png').convert('RGB'),(i*700,0)) for i in (0,1)]; S.save(f'{RA}/m.png')
