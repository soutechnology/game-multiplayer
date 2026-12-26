"""Tượng Canh Nứt: giáo tay phải, khiên tay trái. python canh_nut.py <động tác> <số khung> [góc] ra tờ soi."""
import sys; from nguoi import *
LAM=os.environ.get('LAM','.')
n=Nguoi(LAM+'/trum_tuong_canh_nut.glb'); n.ghi_nang(); s=n.s
SANG=[]  # các nút chỉnh độ sáng vết nứt
def phat_sang(mt):
    """Vết nứt và mắt xanh tự phát sáng: lấy đúng chỗ xanh ngọc trong ảnh màu."""
    mt.cycles.emission_sampling='NONE'; t=mt.node_tree; N=t.nodes.new; k=t.links.new; b=t.nodes['Principled BSDF']; mau=b.inputs['Base Color'].links[0].from_socket; q=N('ShaderNodeSeparateColor'); q.mode='HSV'; k(mau,q.inputs[0])
    def pt(op,x,y,z=None):
        n=N('ShaderNodeMath'); n.operation=op
        for i,v in enumerate((x,y,z)):
            if v is None: continue
            if isinstance(v,(int,float)): n.inputs[i].default_value=v
            else: k(v,n.inputs[i])
        return n.outputs[0]
    h=pt('COMPARE',q.outputs[0],.48,.07); sa=N('ShaderNodeMapRange'); sa.inputs[1].default_value=.45; sa.inputs[2].default_value=.75; k(q.outputs[1],sa.inputs[0]); va=N('ShaderNodeMapRange'); va.inputs[1].default_value=.10; va.inputs[2].default_value=.40; k(q.outputs[2],va.inputs[0]); sg=N('ShaderNodeValue'); sg.outputs[0].default_value=1; SANG.append(sg.outputs[0]); k(mau,b.inputs['Emission Color']); k(pt('MULTIPLY',pt('MULTIPLY',h,pt('MULTIPLY',sa.outputs[0],va.outputs[0])),sg.outputs[0]),b.inputs['Emission Strength'])
def vat(ten,vf,mt):
    v,f,u=vf; d=bpy.data.meshes.new(ten); d.from_pydata(v.tolist(),[],f.tolist()); d.uv_layers.new(name='uv'); li=np.empty(len(d.loops),'i4'); d.loops.foreach_get('vertex_index',li); d.uv_layers[0].data.foreach_set('uv',u[li].ravel()); d.polygons.foreach_set('use_smooth',[True]*len(d.polygons)); d.materials.append(mt); o=bpy.data.objects.new(ten,d); s.collection.objects.link(o); return o
def nap_vu_khi():
    """Tách giáo và khiên từ file vũ khí Tripo (đã mở nén), đưa về hệ riêng: giáo dọc +Z gốc ở chỗ nắm, khiên mặt trước là +Z gốc ở tâm."""
    truoc=set(s.objects); bpy.ops.import_scene.gltf(filepath=LAM+'/trum_tuong_canh_nut_vukhi.glb'); o=next(x for x in s.objects if x not in truoc and x.type=='MESH'); d=o.data; v=np.array([o.matrix_world@x.co for x in d.vertices]); f=np.array([p.vertices[:] for p in d.polygons]); u=np.array([x.uv[:] for x in d.uv_layers[0].data]); mt=d.materials[0]; [bpy.data.objects.remove(x) for x in list(s.objects) if x not in truoc]
    g=v[:,1]<-.12; g=g[f].all(1); r=[]
    for k in (g,~g): i,m=np.unique(f[k],return_inverse=True); q=np.empty((len(i),2)); q[m.ravel()]=u.reshape(-1,3,2)[k].reshape(-1,2); r.append([v[i],m.reshape(-1,3),q])
    a=r[0][0]; c=a[:,2]<.6; t=[np.median(a[(a[:,2]>z-.03)&(a[:,2]<z+.03),:2],axis=0) for z in (.05,.6)]; z=(a[:,2]-.05)/.55; a[:,:2]-=np.outer(1-z,t[0])+np.outer(z,t[1]); a[:,2]-=a[:,2].min(); a*=DAI/a[:,2].max(); a[:,2]-=CAN; r[0][0]=a[:,[1,0,2]]*[1,-1,1]
    b=r[1][0]; b=b-b.mean(0); w,e=np.linalg.eigh(b.T@b); z=e[:,0]*np.sign(e[0,0]); y=np.array([0,0,1.]); y-=z*y@z; y/=np.linalg.norm(y); x=np.cross(y,z); b=b@np.c_[x,y,z]; b[:,:2]-=(b[:,:2].max(0)+b[:,:2].min(0))/2; b[:,2]-=(b[:,2].max()+b[:,2].min())/2; r[1][0]=b*KHIEN/np.ptp(b[:,1]); return r,mt
DAI,CAN,KHIEN=1.15,.44,.40   # dài giáo, chỗ nắm tính từ đuôi, bề ngang khiên
(GIAO,KH),MT=nap_vu_khi(); phat_sang(MT); phat_sang(n.me.data.materials[0])
def dat_giao(o,truot=0): z=-n.tr['r']; x=n.lg['r']; x=(x-z*x.dot(z)).normalized(); o.matrix_world=M.Translation(n.nam['r'])@M((x,z.cross(x),z)).transposed().to_4x4()@M.Translation((0,0,-truot)); bpy.context.view_layer.update(); return n.gan(o,'hand_r')
def dat_khien(o,nghieng=.24):
    """Khiên áp sát mặt ngoài cẳng tay trái: lùi ra vừa chạm đá, không cắt vào, không hở. Kèm hai quai da ôm cẳng tay."""
    a,b=n.H['lowerarm_l'],n.H['hand_l']; dai=(b-a).length; d=(b-a).normalized(); ngoai=-n.lg['l']; ngoai=(ngoai-d*ngoai.dot(d)).normalized(); x=d*C(nghieng)-ngoai*S(nghieng); z=ngoai*C(nghieng)+d*S(nghieng); y=ngoai.cross(d); tam=a.lerp(b,1.08); day=-min(v.co.z for v in o.data.vertices)
    u=sum(n.U[:,n.NH.index(k)] for k in n.NH if k.endswith('_l') and k.startswith(('lowerarm','hand')))>.6; q=n.P[u]-np.array(tam); trong=np.linalg.norm(q-np.outer(q@np.array(z),z),axis=1)<KHIEN*.46; xa=float((q[trong]@np.array(z)).max())+day+.002; o.matrix_world=M.Translation(tam+z*xa)@M((x,y,z)).transposed().to_4x4(); bpy.context.view_layer.update(); n.gan(o,'lowerarm_twist_01_l')
    from scipy.spatial import ConvexHull
    V_,F_=[],[]; P=n.P[u]-np.array(a); t=P@np.array(d); Y=np.array(y); Z=np.array(ngoai)
    for c in (.62,.90):
        k=np.abs(t-c*dai)<.028; h=np.c_[P[k]@Y,P[k]@Z]; lung=(tam+z*(xa-day*.55)-a); sz=(lung-d*(lung.dot(d)-c*dai)); hz=float(sz.dot(ngoai))+S(nghieng)/C(nghieng)*(lung.dot(d)-c*dai); hy=float(np.median(h[:,0])); h=np.r_[h,[[hy-.035,hz],[hy+.035,hz]]]; v=h[ConvexHull(h).vertices]; g=np.linspace(0,1,len(v)+1); m_=40; L_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[v,v[:1]],axis=0),axis=1))]; w=np.linspace(0,L_[-1],m_,endpoint=False); v=np.c_[np.interp(w,L_,np.r_[v[:,0],v[0,0]]),np.interp(w,L_,np.r_[v[:,1],v[0,1]])]
        for _ in range(2): v=(np.roll(v,1,0)+2*v+np.roll(v,-1,0))/4
        tm=v.mean(0); k0=len(V_)
        for dr,dt in ((.001,-.014),(.007,-.012),(.007,.012),(.001,.014)):
            for p in v: r=np.linalg.norm(p-tm); q=p+(p-tm)/r*(dr+.002); V_.append(np.array(a)+np.array(d)*(c*dai+dt)+Y*q[0]+Z*q[1])
        for i in range(4):
            for j in range(m_): A=k0+i*m_+j; B_=k0+i*m_+(j+1)%m_; F_.append((A,B_,k0+((i+1)%4)*m_+(j+1)%m_,k0+((i+1)%4)*m_+j))
    e=bpy.data.meshes.new('quai'); e.from_pydata([list(map(float,v)) for v in V_],[],F_); m=bpy.data.materials.new('da_quai'); m.use_nodes=True; w=m.node_tree.nodes['Principled BSDF']; w.inputs['Base Color'].default_value=(.10,.045,.02,1); w.inputs['Roughness'].default_value=.8; e.materials.append(m); e.polygons.foreach_set('use_smooth',[True]*len(e.polygons)); r=bpy.data.objects.new('quai',e); s.collection.objects.link(r); bpy.context.view_layer.update(); n.gan(r,'lowerarm_twist_01_l'); return o,r
giao=dat_giao(vat('giao',GIAO,MT)); khien,quai=dat_khien(vat('khien',KH,MT))
T_DUNG,T_DI,T_DANH,T_NGA=4.0,1.3,2.3,2.2; SAI=.57
# thế thủ: giáo dựng bên phải, khiên che trước ngực trái
NEN=dict(vt=(-.01,0,-.035),hong=(-14,3,0),lung=(-6,6,0),co=(8,-2,0),dau=(10,2,0),
 tay=[dict(p=(.22,.17,-.13),d=(.10,-.55,.85),k=(.35,-.85,-.35),kh=(-.25,1,-.75),nam=1),dict(p=(.13,-.33,-.17),d=(.10,-.04,1),k=(1,.15,-.1),kh=(-.55,-.8,-.7),nam=1,tw=0,dw=(1,0,0))],
 chan=[dict(b=(.055,.03,0),xoay=8),dict(b=(-.075,-.03,0),xoay=-18)])
def sua(p,**k): q={a:(b.copy() if isinstance(b,dict) else [dict(x) if isinstance(x,dict) else x for x in b] if isinstance(b,list) else b) for a,b in p.items()}; q.update(k); return q
def cong(a,b): return tuple(x+y for x,y in zip(a,b))
def dung(t):
    w=TAU*t/T_DUNG; h=S(2*w); p=sua(NEN); p['vt']=cong(NEN['vt'],(.004*C(w),.008*S(w),.004*h)); p['lung']=cong(NEN['lung'],(1.5*S(w),-1.6*h,0)); p['dau']=cong(NEN['dau'],(9*S(w+.4),1.5*h,2*S(w))); p['tay'][0]['p']=cong(NEN['tay'][0]['p'],(0,0,.008*S(2*w-.5))); p['tay'][1]['p']=cong(NEN['tay'][1]['p'],(0,0,.006*S(2*w-.7))); return p
def di(t):
    w=TAU*t/T_DI; p=sua(NEN); hz=C(2*w); p['hong']=(-6+7*S(w),6,3.5*C(w)); p['lung']=(-4-11*S(w),6,-4*C(w)); p['co']=(4,-3,0); p['dau']=(6+4*S(w),0,-1.5*C(w)); p['vt']=(.0,-.018*C(w)*-1,-.055+.012*-C(2*w+.5))
    ch=[]
    for i in (0,1):
        f=(t/T_DI+(.5 if i else 0))%1; y=(1-2*i)*.006
        if f<.60: u=f/.60; ch.append(dict(b=(SAI*.30-SAI*.60*u,y,0),mu=max(0,(u-.72)/.28)**1.6*28,xoay=(1-2*i)*6))
        else: u=(f-.60)/.40; e=mm(u); ch.append(dict(b=(-SAI*.30+SAI*.60*e,y,.085*S(math.pi*u)**.9),mu=28*(1-mm(u/.45))-7*S(math.pi*mm((u-.4)/.6)),xoay=(1-2*i)*6))
    p['chan']=ch; p['tay'][0]['p']=cong(NEN['tay'][0]['p'],(.015*S(w),0,.010*hz)); p['tay'][1]['p']=cong(NEN['tay'][1]['p'],(-.05*S(w),0,.012*hz)); return p
# đánh: hạ giáo, rướn đâm, giữ, rồi vung khiên hất
GIO=sua(NEN,vt=(-.07,-.02,-.06),hong=(-24,2,0),lung=(-14,4,0),co=(16,-2,0),dau=(20,2,0),tay=[dict(p=(.25,.12,-.10),d=(.05,-.55,.85),k=(.30,-.9,-.3),kh=(-.1,1,-.7),nam=1),dict(p=(-.06,-.35,-.20),d=(1,.12,.02),k=(.05,.6,-.8),kh=(-1,-.5,.5),nam=1,tw=1,dw=(1,-.03,-.03))])
DAM=sua(NEN,vt=(.16,.02,-.09),hong=(12,10,0),lung=(14,10,0),co=(-10,-8,0),dau=(-14,-6,0),tay=[dict(p=(.10,.33,-.18),d=(.35,-.25,.9),k=(.6,-.3,-.7),kh=(-.6,.8,-.5),nam=1),dict(p=(.30,-.36,-.16),d=(1,.10,.02),k=(.05,.7,-.7),kh=(-.5,-1,.2),nam=1,tw=1,dw=(1,.10,-.10))],chan=[dict(b=(.26,.03,0),xoay=6),dict(b=(-.075,-.03,0),xoay=-24,mu=14)])
# chỗ giữa hai thế: đưa tay né để cán giáo không cắt cẳng tay (tìm bằng tim.py)
LACH1=dict(p=(.174,-.322,-.149),k=(-.22,.4,-1.64),kh=(-.29,-.78,.52)); LACH2=dict(p=(.327,-.307,-.139),k=(.08,.46,-1.53),kh=(-.04,-.96,.37))
def ne(p,l,w,giua): b=mm(w/giua) if w<giua else 1-mm((w-giua)/(1-giua)); p['tay'][1]=tron(p['tay'][1],l,b); return p
def danh(t):
    x=t; M_=[(0,NEN),(.62,GIO),(.80,GIO),(.94,DAM),(1.32,DAM),(1.95,NEN),(2.3,NEN)]
    for (a,A),(b,B) in zip(M_,M_[1:]):
        if x<=b: w=(x-a)/(b-a); w=w**2.0 if B is DAM and A is GIO else mm(w); p=tron(A,B,w); p=ne(p,LACH1,w,.5) if B is DAM and A is GIO else ne(p,LACH2,w,.3) if A is DAM and B is NEN else p; break
    else: p=sua(NEN)
    f=lambda a,b:S(math.pi*max(0,min(1,(x-a)/(b-a)))); p['chan'][0]['b']=cong(p['chan'][0]['b'],(0,0,.06*f(.70,.95)+.05*f(1.36,1.8))); g=math.exp(-max(0,x-.94)*9)*S(max(0,x-.94)*46)*(x>.94); p['vt']=cong(p['vt'],(.010*g,0,-.006*g)); p['lung']=cong(p['lung'],(1.5*g,2*g,0)); return p
HA=(.15,.06)
NGA_R=dict(p=(-.018,-.6,-.07),d=(-.02,-.56,1.13),k=(-.02,-.81,-.61),kh=(-.27,-.47,-.34),nam=.8)
def nga(t):
    # trúng đòn, khuỵu, đổ ngửa như tượng đổ
    x=t; do=dan(x,(0,0),(.12,-12),(.30,-7),(.62,-16),(.95,-52),(1.16,-90),(1.24,-86),(1.32,-90),(2.2,-90)); q=mm((x-.62)/.5); p=sua(NEN); p['hong']=(dan(x,(0,-14),(.5,-4),(1.2,0),(2.2,0)),do,0); p['vt']=(dan(x,(0,-.01),(.14,-.05),(.62,-.09),(1.16,-.26),(2.2,-.26)),0,dan(x,(0,-.035),(.3,-.05),(.62,-.10),(1.16,-.12),(2.2,-.12)))
    p['lung']=(dan(x,(0,-6),(.12,10),(.6,2),(1.2,0),(2.2,0)),dan(x,(0,6),(.12,-10),(.45,4),(.9,3),(1.2,-4),(2.2,2)),0); p['co']=(0,dan(x,(0,-2),(.12,-14),(.45,10),(1.0,18),(1.2,-8),(1.4,0),(2.2,0)),0); p['dau']=(dan(x,(0,10),(.12,22),(.5,0),(1.2,0),(1.6,16),(2.2,18)),dan(x,(0,2),(.45,10),(1.0,16),(1.2,-6),(2.2,0)),0)
    r=mm((x-.10)/.9); L=dict(p=(.02,.52,-.03),d=(.02,-.25,1),k=(-.02,1,.25),kh=(.05,.5,-1),nam=.6); Rr=NGA_R; p['tay']=[tron(p['tay'][0],L,r),tron(p['tay'][1],Rr,r)]
    p['chan']=[dict(b=(.055-HA[0]*q,.03+.05*q,.02*q),xoay=8+14*q,mu=22*q,theo=mm((x-.66)/.42)),dict(b=(-.075+(.075-HA[1])*q,-.03-.04*q,.04*q),xoay=-18,mu=18*q,theo=mm((x-.62)/.42))]; return p
VAT=[giao,khien]; PHU=[quai]; CAM=dict(giao=['tay_r'],khien=['cang_l','tay_l']); CHAM=dict(nga=.05)
def sang(a,t):
    """Độ sáng vết nứt: thở nhẹ, bừng lúc đâm, tắt dần khi ngã."""
    if a=='nga': return dan(t,(0,1.1),(.12,2.2),(.4,1.0),(1.16,.9),(1.3,.35),(2.2,.04))
    if a=='danh': return dan(t,(0,1.1),(.62,1.9),(.94,2.6),(1.32,1.4),(2.3,1.1))
    return 1.1+.25*S(TAU*t/HAM[a][1])
HAM=dict(dung=(dung,T_DUNG),di=(di,T_DI),danh=(danh,T_DANH),nga=(nga,T_NGA))
if __name__=='__main__':
    from PIL import Image
    a,k=sys.argv[1],int(sys.argv[2]); g=D(float(sys.argv[3])) if len(sys.argv)>3 else D(40); f,T=HAM[a]; c,_=canh(s,400,400,4); hs=[]; F=LAM+f'/v/s_{a}_{sys.argv[3] if len(sys.argv)>3 else 40}'
    for i in range(k):
        t=T*i/(k if a in('dung','di') else k-1); n.dat(f(t),CHAM.get(a)); nhin(c,(3.6*C(g)+.05,3.6*S(g),1.25),(.05,0,.5),88); s.render.filepath=F+'.png'; bpy.ops.render.render(write_still=True); hs.append(Image.open(F+'.png').convert('RGB'))
    o=Image.new('RGB',(400*5,400*((k+4)//5))); [o.paste(h,(400*(i%5),400*(i//5))) for i,h in enumerate(hs)]; o.save(F+'.jpg'); print('THIEU',round(n.thieu,3),'VAN',round(n.van))
