"""Cử động Thú gió: đứng, chạy, vồ, ngã. Mỗi hàm nhận giây, trả thế; dat() đặt vào khung xương."""
import bpy,math,sys,numpy as np
from mathutils import Vector as V, Matrix as M, Euler
from scipy.interpolate import PchipInterpolator as PC
from khung import X,LAM
bpy.ops.wm.open_mainfile(filepath=LAM+'/thu_gio.blend'); s=bpy.context.scene
me=bpy.data.objects['thu_gio']; ar=bpy.data.objects['xuong']; ten=list(X); D=lambda a:math.radians(a)
S=math.sin; C=math.cos; TAU=2*math.pi
def R(y=0,p=0,r=0): return (M.Rotation(D(y),3,'Z')@M.Rotation(D(p),3,'Y')@M.Rotation(D(r),3,'X'))
H={n:V(X[n][1]) for n in ten}; K={n:V(X[n][2]) for n in ten}; cha={n:X[n][0] for n in ten}
def trong_so():
    d=np.load(LAM+'/w.npz'); U=d['U'].copy(); nh=[str(a) for a in d['nh']]; P=d['P']
    tot=U.sum(1); xau=tot<.5
    from mathutils.kdtree import KDTree
    ok=np.flatnonzero(~xau); kd=KDTree(len(ok)); [kd.insert(P[i],int(i)) for i in ok]; kd.balance()
    for i in np.flatnonzero(xau): U[i]=U[kd.find(P[i])[1]]
    U/=U.sum(1,keepdims=True); jd,jh=nh.index('dau'),nh.index('ham'); T=U[:,jd]+U[:,jh]; x,z=P[:,0],P[:,2]; m=lambda a:np.clip(a,0,1)**2*(3-2*np.clip(a,0,1))
    duong=.350-(x-.388)*.706; le=np.where(x>.388,.0015,.0015+(.388-x)*.5); w=m((duong-z)/(2*le)+.5)*m((x-.315)/.07); U[:,jh]=T*w; U[:,jd]=T*(1-w)
    for g in me.vertex_groups: pass
    for k,n in enumerate(nh):
        g=me.vertex_groups[n]
        for i in np.flatnonzero(U[:,k]>.004): g.add([int(i)],float(U[i,k]),'REPLACE')
    return U,nh,P
U_,NH,P0=trong_so(); P0h=np.c_[P0,np.ones(len(P0))]
def cat_mieng():
    # răng và mép miệng Tripo dính liền hai hàm: cắt chỗ dính ở phía trước, chỗ còn lại thành lòng miệng tối
    J=U_[:,NH.index('ham')]; d=me.data; F=np.array([list(q.vertices) for q in d.polygons]); j=J[F]; lan=j.max(1)-j.min(1); x=P0[F][...,0].mean(1); z=P0[F][...,2].mean(1); y=np.abs(P0[F][...,1].mean(1)); hop=(lan>.22)&(x>.384)&(z<.37)&(y<.06); cat=hop&(x>.415); toi=hop&~cat; print('MIENG',cat.sum(),toi.sum())
    mt=bpy.data.materials.new('long_mieng'); mt.use_nodes=True; b=mt.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(.07,.008,.008,1); b.inputs['Roughness'].default_value=.6; d.materials.append(mt); d.polygons.foreach_set('material_index',toi.astype('i4'))
    import bmesh; bm=bmesh.new(); bm.from_mesh(d); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[bm.faces[i] for i in np.flatnonzero(cat)],context='FACES_ONLY'); bm.to_mesh(d); bm.free()
def trong_mieng():
    # mặt trong của lưới nhìn thấy qua chỗ cắt thì thành thịt đỏ sẫm
    m=me.data.materials[0]; t=m.node_tree; b=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED'); l=b.inputs['Base Color'].links[0]; mx=t.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; g=t.nodes.new('ShaderNodeNewGeometry'); t.links.new(g.outputs['Backfacing'],mx.inputs['Factor']); t.links.new(l.from_socket,mx.inputs['A']); mx.inputs['B'].default_value=(.10,.010,.010,1); t.links.new(mx.outputs['Result'],b.inputs['Base Color'])
def nanh(goc,ngon,r,xuong):
    n,k=10,9; g,e=V(goc),V(ngon); u=(e-g).normalized(); a=u.orthogonal().normalized(); c=u.cross(a); vs=[]; cong=V((-1,0,0))*(e-g).length*.10
    for i in range(k):
        f=i/(k-1); p=g.lerp(e,f)-cong*4*f*(1-f)*.6; rr=r*(1-f**1.6)+.0004; vs+=[p+(a*C(TAU*j/n)+c*S(TAU*j/n))*rr for j in range(n)]
    fs=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(k-1) for j in range(n)]+[tuple(range((k-1)*n,k*n))]
    d=bpy.data.meshes.new('nanh'); d.from_pydata(vs,[],fs); d.polygons.foreach_set('use_smooth',[True]*len(fs)); o=bpy.data.objects.new('nanh_'+xuong,d); s.collection.objects.link(o); m=bpy.data.materials.get('nanh') or bpy.data.materials.new('nanh'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(.62,.47,.29,1); b.inputs['Roughness'].default_value=.45; d.materials.append(m); o.parent=ar; w=o.vertex_groups.new(name=xuong); w.add(list(range(len(vs))),1,'REPLACE'); o.modifiers.new('x','ARMATURE').object=ar
cat_mieng(); trong_mieng()
for y_ in (1,-1): nanh((.459,y_*.0195,.337),(.447,y_*.0205,.3015),.0062,'dau'); nanh((.4515,y_*.0115,.2985),(.4535,y_*.0125,.3165),.0040,'ham')
rest={n:ar.data.bones[n].matrix_local.copy() for n in ten}
for b in ar.pose.bones: b.rotation_mode='QUATERNION'
def xoay(a,b): return a.rotation_difference(b).to_matrix()
GO=dict(vt=(0,0,0),hong=(0,0,0),lung=(0,0,0),nguc=(0,0,0),co=(0,0,0),dau=(0,0,0),ham=0,tai=(0,0),duoi=[(0,0)]*5,tay=[(0,0,0,0)]*2,chan=[dict(b=(0,0,0),mu=0,ng=0,xoe=0,theo=0)]*2)
def the(p):
    p={**GO,**p}; W={}; T={}
    def fk(n,r):
        c=cha[n]
        if c: W[n]=W[c]@r; T[n]=T[c]+W[c]@(H[n]-H[c])
    W['hong']=R(*p['hong']); T['hong']=H['hong']+V(p['vt'])
    for n in ('lung','nguc','co','dau'): fk(n,R(*p[n]))
    fk('ham',R(0,p['ham'],0))
    for i,b in enumerate('lr'):
        y=1-2*i; fk('tai_'+b,R(y*p['tai'][0],p['tai'][1],0)); a=p['tay'][i]; fk('vai_'+b,R(0,a[0],y*a[1])); fk('tay_'+b,R(0,a[2],0)); fk('vuot_'+b,R(0,a[3],0))
    for i,(yw,pt) in enumerate(p['duoi']): fk(f'duoi{i+1}',R(yw,pt,0))
    for i,b in enumerate('lr'):
        c=p['chan'][i]; d,g,n,e=(k+b for k in ('dui_','cang_','ban_','ngon_')); hip=T['hong']+W['hong']@(H[d]-H['hong']); B0=H[e]
        Bw=B0+V(c['b']); Bt=T['hong']+W['hong']@(B0-H['hong']+V(c['b'])); th=c.get('theo',0); B=Bw.lerp(Bt,th); nen=M.Identity(3).to_quaternion().slerp(W['hong'].to_quaternion(),th).to_matrix()@R(c.get('xoe',0),0,0)
        L1,L2=(K[d]-H[d]).length,(K[g]-H[g]).length; mu=c['mu']
        for _ in range(60):
            Rb=nen@R(0,mu,0); hk=B+Rb@(H[n]-B0); q=hk-hip
            if q.length<=.985*(L1+L2): break
            mu+=1.5
        l=max(min(q.length,.985*(L1+L2)),abs(L1-L2)+.01); u=q.normalized(); cuc=W['hong']@V((1,(1-2*i)*(.25-.4*th),.1)); f=(cuc-u*cuc.dot(u)).normalized(); a=(L1*L1-L2*L2+l*l)/(2*l); k=hip+u*a+f*math.sqrt(max(0,L1*L1-a*a)); hk=hip+u*l if q.length>l else hk
        def huong(n,d1):
            d0=W['hong']@(K[n]-H[n]); return xoay(d0,d1)@W['hong']
        W[d]=huong(d,k-hip); T[d]=hip; W[g]=huong(g,hk-k); T[g]=k; W[n]=Rb; T[n]=hk; W[e]=nen@R(0,c['ng'],0); T[e]=T[n]+W[n]@(H[e]-H[n])
    return W,T
def ma(W,T): return {n:M.Translation(T[n])@W[n].to_4x4()@M.Translation(-H[n]) for n in ten}
def diem(D_): return np.einsum('vk,kij,vj->vi',U_,np.array([D_[n] for n in NH]),P0h)[:,:3]
def dat(p,cham=False,cham_=.15):
    W,T=the(p); D_=ma(W,T)
    if cham:
        z=diem(D_)[:,2]; dz=-np.percentile(z,cham_); D_={n:M.Translation((0,0,dz))@m for n,m in D_.items()}
    A={n:D_[n]@rest[n] for n in ten}
    for n in ten:
        b=ar.pose.bones[n]; c=cha[n]; b.matrix_basis=(rest[n].inverted()@A[n]) if not c else ((rest[c].inverted()@rest[n]).inverted()@A[c].inverted()@A[n])
    return D_
S=math.sin; C=math.cos; TAU=2*math.pi; mm=lambda a:max(0,min(1,a))**2*(3-2*max(0,min(1,a)))
T_DUNG,T_CHAY,T_VO,T_NGA=3.2,31/60,1.9,1.7; SAI=1.12
def dung(t):
    w=TAU*t/T_DUNG; ho=S(3*w); la=S(w); ve=mm((S(w+.6)-.2)/.5)
    giat=math.exp(-((t-1.15)/.06)**2)+math.exp(-((t-1.38)/.05)**2)
    return dict(vt=(.006*C(w),.010*S(w),-.022+.003*ho),hong=(1.5*la,2+.8*ho,2*S(w)),lung=(1*la,-1.0*ho,0),nguc=(2*la,-1.5*ho,0),co=(7*S(w+.3),-6+2*ho+2*la,0),dau=(9*S(w+.1),7-1.5*ho-3*la,3*S(2*w)),ham=2+5*(.5+.5*S(6*w))*(1-ve)-7*ve,tai=(6*giat-3*ve,-14*giat-6*ve),
     duoi=[(8*S(w*2-.55*i),(3 if i<2 else 5)*S(w-.5*i)-2) for i in range(5)],tay=[(4+3*S(3*w-.6+.5*i),2,-6+4*S(3*w-1+.4*i),8*S(3*w-1.5)) for i in (0,1)],chan=[dict(b=(.01,0,0),mu=0,ng=0),dict(b=(-.035,0,0),mu=0,ng=0)])
def buoc(f):
    f%=1; st=.32; nua=st*SAI/2
    if f<st:
        u=f/st; return dict(b=(.015+nua-2*nua*u,0,.045*max(0,(u-.72)/.28)**2),mu=-8+58*mm((u-.15)/.85),ng=62*max(0,(u-.62)/.38)**1.4)
    q=(f-st)/(1-st); v=-SAI*(1-st); h=lambda a,b,u:(2*u**3-3*u*u+1)*a+(u**3-2*u*u+u)*v+(-2*u**3+3*u*u)*b+(u**3-u*u)*v; x=h(-nua,nua,q)
    z=float(PC([0,.2,.45,.75,.93,1],[.045,.125,.165,.085,.018,0])(q)); return dict(b=(.015+x*.94+.0,0,z),mu=float(PC([0,.22,.5,.8,1],[50,78,52,4,-8])(q)),ng=float(PC([0,.25,.55,.85,1],[62,88,58,-14,0])(q)))
def chay(t):
    f=t/T_CHAY; w=TAU*f; bb=C(2*w-2*TAU*.16)
    return dict(vt=(.012*S(2*w),0,-.012-.020*bb),hong=(7*C(w),4+3*S(2*w-.6),3.5*S(w-.9)),lung=(-4*C(w),2*S(2*w-1.0),-1.5*S(w-.9)),nguc=(-6*C(w),3+3*S(2*w-1.4),-2*S(w-.9)),co=(1.5*C(w),10-4*S(2*w-1.6),0),dau=(1.5*C(w),-13-3*S(2*w-1.8),-1*S(w-.9)),ham=6+5*S(2*w-1),tai=(-10,-24+7*S(2*w-1.5)),
     duoi=[(-(6+1.5*i)*C(w-.55*i-.3),(-3 if i<3 else -8)+(3+i)*S(2*w-1.0-.6*i)) for i in range(5)],tay=[(22+13*S(w+math.pi*i-.4),2,-34+9*S(w+math.pi*i-1.1),14+8*S(2*w-1.5)) for i in (0,1)],chan=[buoc(f),buoc(f+.5)])
class Moc:
    """Các mốc thế theo giây; nối mềm bằng pchip."""
    def __init__(s,ds):
        s.t=[a for a,_ in ds]; s.ds=[]; cu=None
        for _,p in ds:
            b=dict(s.ds[-1]) if s.ds else s.phang({**GO,'chan':[dict(b=(.01,0,0),mu=0,ng=0,theo=0,xoe=0),dict(b=(-.035,0,0),mu=0,ng=0,theo=0,xoe=0)],'vt':(0,0,-.022),'hong':(0,2,0),'co':(0,-6,0),'dau':(0,7,0)}); b.update(p); s.ds.append(b)
        s.f={k:PC(s.t,[float(d[k]) for d in s.ds]) for k in s.ds[0]}
    @staticmethod
    def phang(p):
        o={}
        for k in ('vt','hong','lung','nguc','co','dau','tai'):
            for i,v in enumerate(p[k]): o[f'{k}{i}']=v
        o['ham']=p['ham']
        for i,(a,b) in enumerate(p['duoi']): o[f'duoi{i}0'],o[f'duoi{i}1']=a,b
        for j in (0,1):
            for i,v in enumerate(p['tay'][j]): o[f'tay{j}{i}']=v
            c=p['chan'][j]
            for i in range(3): o[f'chan{j}{i}']=c['b'][i]
            for k in ('mu','ng','theo','xoe'): o[f'chan{j}{k}']=c.get(k,0)
        return o
    def __call__(s,t):
        t=max(s.t[0],min(s.t[-1],t)); g=lambda k:float(s.f[k](t)); v=lambda k,n:tuple(g(f'{k}{i}') for i in range(n))
        return dict(vt=v('vt',3),hong=v('hong',3),lung=v('lung',3),nguc=v('nguc',3),co=v('co',3),dau=v('dau',3),tai=v('tai',2),ham=g('ham'),duoi=[v(f'duoi{i}',2) for i in range(5)],tay=[v(f'tay{j}',4) for j in (0,1)],chan=[dict(b=v(f'chan{j}',3),**{k:g(f'chan{j}{k}') for k in ('mu','ng','theo','xoe')}) for j in (0,1)])
def m(vt=None,hong=None,lung=None,nguc=None,co=None,dau=None,ham=None,tai=None,duoi=None,duoiy=None,tay=None,cl=None,cr=None,tayr=None):
    o={}
    for k,v in dict(vt=vt,hong=hong,lung=lung,nguc=nguc,co=co,dau=dau,tai=tai).items():
        if v is not None: o.update({f'{k}{i}':a for i,a in enumerate(v)})
    if ham is not None: o['ham']=ham
    if duoi is not None: o.update({f'duoi{i}1':a for i,a in enumerate(duoi)})
    if duoiy is not None: o.update({f'duoi{i}0':a for i,a in enumerate(duoiy)})
    for j,a in ((0,tay),(1,tayr or tay)):
        if a is not None: o.update({f'tay{j}{i}':x for i,x in enumerate(a)})
    for j,c in ((0,cl),(1,cr)):
        if c is not None: o.update({f'chan{j}{i}':x for i,x in enumerate(c[0])}); o.update({f'chan{j}{k}':x for k,x in zip(('mu','ng','theo','xoe'),c[1:])})
    return o
XA=.40
vo_=Moc([(0,m()),
 (.34,m(vt=(-.075,0,-.105),hong=(0,-3,0),lung=(0,3,0),nguc=(0,5,0),co=(0,14,0),dau=(0,-16,0),ham=-6,tai=(-12,-30),duoi=(9,6,4,2,0),tay=(38,4,-48,10),cl=((.03,0,0),-10,0),cr=((-.02,0,0),-10,0))),
 (.46,m(vt=(-.080,0,-.112),hong=(0,-6,0),co=(0,16,0),dau=(0,-16,0),ham=-7,duoi=(12,9,6,4,2))),
 (.60,m(vt=(.12,0,.055),hong=(0,-20,0),lung=(0,-3,0),nguc=(0,-3,0),co=(0,-4,0),dau=(0,2,0),ham=15,tai=(-14,-34),duoi=(-10,-6,-4,-4,-4),tay=(-52,14,-22,-30),cl=((-.005,0,.012),58,42),cr=((-.045,0,.012),58,42))),
 (.72,m(vt=(.27,0,.150),hong=(0,-4,0),co=(0,2,0),dau=(0,-6,0),ham=22,duoi=(-4,-8,-8,-6,-6),tay=(-78,18,-6,-34),cl=((.14,0,.20),62,60),cr=((.10,0,.18),66,64))),
 (.85,m(vt=(.385,0,.060),hong=(0,15,0),lung=(0,5,0),nguc=(0,6,0),co=(0,8,0),dau=(0,2,0),ham=24,duoi=(6,8,8,6,6),tay=(-66,8,18,26),cl=((.48,0,.045),-6,-16),cr=((.43,0,.055),-6,-16))),
 (.93,m(vt=(.405,0,-.070),hong=(0,14,0),nguc=(0,8,0),co=(0,16,0),dau=(0,10,0),ham=-7,tay=(-28,4,22,34),duoi=(12,12,8,6,4),cl=((.49,0,0),-12,0),cr=((.44,0,0),-12,0))),
 (1.02,m(vt=(.405,0,-.085),hong=(4,12,0),co=(10,14,0),dau=(20,8,14),ham=-7,duoiy=(-6,-10,-12,-10,-8))),
 (1.12,m(vt=(.400,0,-.075),hong=(-4,9,0),co=(-12,10,0),dau=(-22,4,-14),ham=-6,duoiy=(6,10,12,10,8),tay=(4,3,-6,6))),
 (1.24,m(vt=(.385,0,-.080),hong=(0,2,0),lung=(0,0,0),nguc=(0,2,0),co=(0,4,0),dau=(0,-6,0),ham=4,duoiy=(0,0,0,0,0),duoi=(4,2,0,0,0),tay=(14,3,-20,6),tai=(-6,-14),cl=((.45,0,0),-4,0),cr=((.40,0,0),-4,0))),
 (1.38,m(vt=(.19,0,.020),hong=(0,-8,0),co=(0,2,0),dau=(0,2,0),ham=8,duoi=(-8,-6,-4,-4,-2),cl=((.20,0,.085),34,30),cr=((.13,0,.085),34,30))),
 (1.52,m(vt=(.03,0,-.055),hong=(0,5,0),nguc=(0,0,0),co=(0,-2,0),dau=(0,4,0),ham=2,duoi=(6,6,4,2,0),tay=(4,2,-8,0),cl=((.01,0,0),-6,0),cr=((-.035,0,0),-6,0))),
 (1.9,m(vt=(0,0,-.022),hong=(0,2,0),co=(0,-6,0),dau=(0,7,0),ham=0,tai=(0,0),duoi=(0,)*5,tay=(0,0,0,0),cl=((.01,0,0),0,0),cr=((-.035,0,0),0,0)))])
nga_=Moc([(0,m()),
 (.10,m(vt=(-.05,.02,-.02),hong=(-8,-10,8),lung=(-4,-4,0),nguc=(-6,-6,4),co=(-14,-18,0),dau=(-20,-14,-16),ham=20,tai=(-16,-34),duoi=(-10,-14,-14,-10,-8),tay=(-30,16,-10,-20))),
 (.32,m(vt=(-.10,.01,-.055),hong=(-4,4,-10),lung=(2,4,0),nguc=(4,8,0),co=(8,14,0),dau=(10,10,14),ham=10,duoi=(8,10,8,6,4),duoiy=(8,10,10,8,8),tay=(10,8,-20,10),cl=((-.05,0,.0),4,0),cr=((-.13,0,0),6,0))),
 (.55,m(vt=(-.08,-.06,-.105),hong=(6,8,-34),nguc=(6,6,-6),co=(4,10,-6),dau=(4,4,-6),ham=16,duoi=(6,4,0,-4,-4),duoiy=(2,0,-4,-6,-8),tay=(-18,18,-18,14),cl=((-.05,.01,.03),20,14,.35),cr=((-.13,0,0),4,0,.25))),
 (.80,m(vt=(-.04,-.15,-.17),hong=(10,4,-82),lung=(4,2,-3),nguc=(6,0,-4),co=(10,2,-4),dau=(4,0,-6),ham=22,duoi=(-4,-6,-6,-4,-4),duoiy=(-4,-8,-10,-10,-10),tay=(-40,-24,-22,18),tayr=(-14,4,-16,16),cl=((.05,-.095,.03),24,22,1),cr=((-.02,.05,.03),16,20,1))),
 (.93,m(vt=(-.03,-.165,-.17),hong=(12,2,-90),co=(16,-4,-4),dau=(14,-4,-4),ham=14,duoiy=(4,4,2,0,0),tay=(-34,-26,-24,10),cl=((.06,-.10,.04),30,28,1),cr=((-.02,.055,.045),20,24,1))),
 (1.12,m(vt=(-.03,-.17,-.17),hong=(12,2,-86),co=(4,2,-4),dau=(-6,2,-4),ham=12,duoiy=(-6,-6,-6,-6,-4),tay=(-30,-28,-26,20),cl=((.04,-.10,.03),24,30,1),cr=((-.03,.085,.03),18,26,1))),
 (1.45,m(vt=(-.03,-.17,-.17),hong=(12,2,-87),co=(4,3,-4),dau=(-4,4,-4),ham=9,tai=(-6,-10),duoiy=(-5,-6,-7,-6,-4),tay=(-26,-28,-28,24),tayr=(-6,2,-18,20),cl=((.03,-.10,.02),22,34,1),cr=((-.03,.085,.02),18,30,1))),
 (1.7,m())])
vo=lambda t:vo_(t)
def nga(t):
    p=nga_(t); lat=lambda a:(-a[0],a[1],-a[2])  # đổ về phía xa máy, chân và mặt quay ra ngoài
    for k in ('hong','lung','nguc','co','dau'): p[k]=lat(p[k])
    p['vt']=(p['vt'][0],-p['vt'][1],p['vt'][2]); p['duoi']=[(-a,b) for a,b in p['duoi']]; p['tay']=p['tay'][::-1]; c=[dict(q,b=(q['b'][0],-q['b'][1],q['b'][2])) for q in p['chan'][::-1]]; k=.045*mm((t-.55)/.3)
    p['chan']=[dict(c[0],b=(c[0]['b'][0]+k,*c[0]['b'][1:])),dict(c[1],b=(c[1]['b'][0]-k,*c[1]['b'][1:]))]; return p
HAM={'dung':(dung,T_DUNG),'chay':(chay,T_CHAY),'vo':(vo,T_VO),'nga':(nga,T_NGA)}
def anhsang(w,h,mau=8,nen=(.62,.60,.58)):
    s.render.engine='CYCLES'; s.cycles.samples=mau; s.cycles.use_denoising=True; s.cycles.max_bounces=3; s.render.use_persistent_data=True; s.render.resolution_x,s.render.resolution_y=w,h; s.view_settings.view_transform='Standard'
    wd=bpy.data.worlds.new('w'); s.world=wd; wd.use_nodes=True; b=wd.node_tree.nodes['Background']; b.inputs[0].default_value=(.75,.80,.95,1); b.inputs[1].default_value=.55
    def den(vt,nl,mau_,co):
        l=bpy.data.lights.new('d','AREA'); l.energy=nl; l.color=mau_; l.size=co; o=bpy.data.objects.new('d',l); s.collection.objects.link(o); o.location=vt; o.rotation_euler=(V((0,0,.2))-V(vt)).to_track_quat('-Z','Y').to_euler(); return o
    den((1.4,1.6,2.2),62,(1,.93,.82),.7); den((1.8,-1.8,1.0),14,(.75,.85,1),1.6); den((-1.8,-.4,1.6),34,(1,.75,.5),.8)
    c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); s.collection.objects.link(c); s.camera=c
    bpy.ops.mesh.primitive_plane_add(size=60); g=bpy.context.object; mt=bpy.data.materials.new('dat'); mt.use_nodes=True; mt.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(*nen,1); mt.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=1; g.data.materials.append(mt); return c,g
def nhin(c,tu,den_,cu=50): c.location=tu; c.rotation_euler=(V(den_)-V(tu)).to_track_quat('-Z','Y').to_euler(); c.data.lens=cu
V_=LAM+'/v/s_'+'_'.join(sys.argv[1:3])+'.png'
if __name__=='__main__':  # tờ soi: python dong.py <động tác> [số khung]
    from PIL import Image
    a,n=sys.argv[1],int(sys.argv[2]); g_=D(float(sys.argv[3])) if len(sys.argv)>3 else D(80); f,T=HAM[a]; c,g=anhsang(480,380,4); hs=[]
    for i in range(n):
        t=T*i/(n if a in('dung','chay') else n-1); dat(f(t),a=='nga',.15+1.6*mm((t-.6)/.35)); nhin(c,(.05+3*C(g_),3*S(g_),.8),(.12,0,.22),82); s.render.filepath=V_; bpy.ops.render.render(write_still=True); hs.append(Image.open(V_).convert('RGB'))
    o=Image.new('RGB',(480*4,380*((n+3)//4))); [o.paste(h,(480*(i%4),380*(i//4))) for i,h in enumerate(hs)]; o.save(LAM+f'/soi_{a}.jpg')
