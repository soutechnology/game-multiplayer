"""Bộ xương và cử động chung cho hai con cua: 8 chân, 2 càng có ngón mở được. Mô hình nhìn về +X.
Ghép vào mô-đun từng con: from cua import *; Cua(tệp, 8 mũi chân, 2 càng (mũi ngón trên, mũi ngón dưới))."""
from nguoi import *
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import dijkstra
em=lambda a: np.clip(a,0,1)**2*(3-2*np.clip(a,0,1))
def khung(d,n): d=V(d).normalized(); n=V(n); n=(n-d*n.dot(d)).normalized(); return M((d,n,d.cross(n))).transposed()
class Cua:
    def __init__(s,tep,chan,cang,goi=.165,goc=.27,vai=.40,co=.30):
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=tep); s.s=bpy.context.scene; s.me=next(o for o in s.s.objects if o.type=='MESH'); s.me.data.transform(s.me.matrix_world); s.me.parent=None; s.me.matrix_world=M()
        d=s.me.data; n=len(d.vertices); P=np.empty(n*3,'f4'); d.vertices.foreach_get('co',P); s.P=P.reshape(-1,3); s.Ph=np.c_[s.P,np.ones(n)]; F=np.empty(len(d.loops),'i4'); d.loops.foreach_get('vertex_index',F); F=F.reshape(-1,3); _,i,w=np.unique(np.round(s.P,5),axis=0,return_index=True,return_inverse=True); w=w.ravel(); Q=s.P[i].astype(float); f=w[F]; a=np.r_[f[:,0],f[:,1],f[:,2]]; b=np.r_[f[:,1],f[:,2],f[:,0]]; G=coo_matrix((np.linalg.norm(Q[a]-Q[b],axis=1)+1e-9,(a,b)),(len(Q),)*2).tocsr(); G=G.maximum(G.T)
        xa=lambda p,h=.6: np.minimum(dijkstra(G,indices=int(np.argmin(np.linalg.norm(Q-np.array(p),axis=1))),limit=h),h)
        dc=np.array([xa(p) for p in chan]); du=np.array([xa(c[0]) for c in cang]); dl=np.array([xa(c[1]) for c in cang]); dg=np.minimum(du,dl); ga=dc.argmin(0); gg=dg.argmin(0); s.NH=['than']; U=[np.zeros(len(Q))]; s.H={'than':V((0,0,.2))}; s.cha={'than':None}; tam=lambda k: V(Q[k].mean(0))
        def them(t,cha,h,u): s.NH.append(t); s.cha[t]=cha; s.H[t]=h; U.append(u)
        s.mui=[]
        for j,p in enumerate(chan):
            d=np.where(ga==j,dc[j],9.); cat=dg.min(0)>.30; K=tam(np.abs(d-goi)<.012); R0=tam(np.abs(d-goc)<.012); s.mui.append(V(p)); o=1-em((d-goi+.02)/.04); t=(1-em((d-goc+.03)/.07))*(1-o); them(f'dui_{j}','than',R0,t); them(f'ong_{j}',f'dui_{j}',K,o)
        s.cg=[]
        for j,c in enumerate(cang):
            d=np.where(gg==j,dg[j],9.); d=np.where(dc.min(0)<.24,9.,d); cu=1-em((d-co+.03)/.06); v=(1-em((d-vai+.03)/.07))*(1-cu); ng=np.where(du[j]<dl[j],1-em((du[j]-.13)/.04),0.)*(d<5); W1=tam(np.abs(d-co)<.012); W0=tam(np.abs(d-vai)<.015); N0=tam((np.abs(du[j]-.15)<.012)&(du[j]<dl[j]))
            them(f'vai_{j}','than',W0,v); them(f'cang_{j}',f'vai_{j}',W1,cu*(1-ng)); them(f'ngon_{j}',f'cang_{j}',N0,cu*ng); a_=(V(c[0])-N0); s.cg.append((a_.cross(V(c[0])-V(c[1]))).normalized())
        U=np.array(U).T; U[:,0]=np.clip(1-U[:,1:].sum(1),0,1); U/=U.sum(1,keepdims=True); s.U=U[w].astype('f4'); s.ten=list(s.NH); s.vc=[[(V(Q[i]),bool(U[i,s.NH.index(f'ngon_{j}')]>.5)) for i in np.flatnonzero(U[:,s.NH.index(f'cang_{j}')]+U[:,s.NH.index(f'ngon_{j}')]>.9)[::9]] for j in (0,1)]; s.dung_xuong()
    def dung_xuong(s):
        ar=bpy.data.armatures.new('xuong'); s.ar=bpy.data.objects.new('xuong',ar); s.s.collection.objects.link(s.ar); bpy.context.view_layer.objects.active=s.ar; bpy.ops.object.mode_set(mode='EDIT')
        for t in s.ten: b=ar.edit_bones.new(t); b.head=s.H[t]; b.tail=s.H[t]+V((0,0,.06)); b.parent=ar.edit_bones[s.cha[t]] if s.cha[t] else None
        bpy.ops.object.mode_set(mode='OBJECT'); s.rest={t:ar.bones[t].matrix_local.copy() for t in s.ten}
        for k,t in enumerate(s.NH):
            g=s.me.vertex_groups.new(name=t); u=s.U[:,k]
            for j in np.flatnonzero(u>.003): g.add([int(j)],float(u[j]),'REPLACE')
        s.me.parent=s.ar; s.me.modifiers.new('x','ARMATURE').object=s.ar
        for b in s.ar.pose.bones: b.rotation_mode='QUATERNION'
    def the(s,p):
        """p: vt, hong (xoay, cúi, nghiêng) của thân; chan[8]: dời mũi chân so với thế nghỉ trên mặt đất, theo: 0 bám đất..1 theo thân; cang[2]: vai, co, ngon (xoay, cúi, nghiêng / độ mở)."""
        W,T,H={},{},s.H; W['than']=R(*p['hong']); T['than']=H['than']+V(p['vt']); th=lambda x: T['than']+W['than']@(x-H['than'])
        for j,m in enumerate(s.mui):
            c=p['chan'][j]; r=th(H[f'dui_{j}']); f=m+V(c['b']); f=f.lerp(th(m+V(c['b'])),c.get('theo',0)); R0,K0=H[f'dui_{j}'],H[f'ong_{j}']; L1=(K0-R0).length; L2=(m-K0).length; q=f-r; s.thieu=max(getattr(s,'thieu',0),q.length-.995*(L1+L2)); L=max(min(q.length,.995*(L1+L2)),abs(L1-L2)*1.05); u=q.normalized(); ra=V((r.x,r.y,0))-V((T['than'].x,T['than'].y,0)); len_=(W['than']@V((0,0,1))*1.0+ra.normalized()*.35); h=(len_-u*len_.dot(u)).normalized(); a=(L1*L1-L2*L2+L*L)/(2*L); k=r+u*a+h*math.sqrt(max(0,L1*L1-a*a)); f=r+u*L
            n0=(K0-R0).cross(m-K0); n1=(k-r).cross(f-k); W[f'dui_{j}']=khung(k-r,n1)@khung(K0-R0,n0).transposed(); T[f'dui_{j}']=r; W[f'ong_{j}']=khung(f-k,n1)@khung(m-K0,n0).transposed(); T[f'ong_{j}']=k
        for j in (0,1):
            c=p['cang'][j]; y=1-2*j; v,g,n=f'vai_{j}',f'cang_{j}',f'ngon_{j}'; e=lambda a: R(a[0]*y,a[1],a[2]*y); nh=0.
            for _ in range(7):   # càng chạm đất thì tự nhấc lên, không lún
                W[v]=W['than']@e((c['vai'][0],c['vai'][1]-nh,c['vai'][2])); T[v]=th(H[v]); W[g]=W[v]@e(c['co']); T[g]=T[v]+W[v]@(H[g]-H[v]); W[n]=W[g]@Q(s.cg[j],-D(c['ngon'])).to_matrix(); T[n]=T[g]+W[g]@(H[n]-H[g]); lun=min((T[n if q else g]+W[n if q else g]@(x-H[n if q else g])).z for x,q in s.vc[j])
                if lun>-.001: break
                nh+=math.degrees(-lun/.26)+.15
        return W,T
    dat=Nguoi.dat
def phat_sang(mt,sac,rong,manh=1.):
    """Vùng màu quanh sắc độ sac phát sáng nhẹ; trả về nút chỉnh độ sáng, về 0 thì vùng ấy cũng tối đi."""
    mt.cycles.emission_sampling='NONE'; t=mt.node_tree; N=t.nodes.new; k=t.links.new; b=t.nodes['Principled BSDF']; mau=b.inputs['Base Color'].links[0].from_socket; q=N('ShaderNodeSeparateColor'); q.mode='HSV'; k(mau,q.inputs[0])
    def pt(op,*a):
        o=N('ShaderNodeMath'); o.operation=op
        for i,v in enumerate(a):
            if isinstance(v,(int,float)): o.inputs[i].default_value=v
            else: k(v,o.inputs[i])
        return o.outputs[0]
    def dai(v,x,y): o=N('ShaderNodeMapRange'); o.inputs[1].default_value=x; o.inputs[2].default_value=y; k(v,o.inputs[0]); return o.outputs[0]
    vung=pt('MULTIPLY',pt('COMPARE',q.outputs[0],sac,rong),pt('MULTIPLY',dai(q.outputs[1],.68,.85),dai(q.outputs[2],.45,.75))); sg=N('ShaderNodeValue'); sg.outputs[0].default_value=1
    k(mau,b.inputs['Emission Color']); k(pt('MULTIPLY',vung,pt('MULTIPLY',sg.outputs[0],manh)),b.inputs['Emission Strength'])
    x=N('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; vao=[i for i in x.inputs if i.type=='RGBA']; k(pt('MULTIPLY',vung,pt('SUBTRACT',1.,pt('MINIMUM',sg.outputs[0],1.))),x.inputs[0]); k(mau,vao[0]); vao[1].default_value=(.16,.13,.14,1); k(next(o for o in x.outputs if o.type=='RGBA'),b.inputs['Base Color']); return sg.outputs[0]
class CuDong:
    """Bốn cử động; thứ tự chân: trái trước→sau (0..3), phải trước→sau (4..7)."""
    def __init__(s,sai=.26,cao=.075,t_di=1.0,nang=1.): s.SAI,s.cao,s.T,s.nang=sai,cao,t_di,nang; s.lui=.05; s.NEN=dict(vt=(0,0,0),hong=(0,0,0),chan=[dict(b=(0,0,0),theo=0) for _ in range(8)],cang=[dict(vai=(0,0,0),co=(0,0,0),ngon=0.) for _ in (0,1)])
    def moi(s): return dict(vt=s.NEN['vt'],hong=s.NEN['hong'],chan=[dict(c) for c in s.NEN['chan']],cang=[dict(c) for c in s.NEN['cang']])
    def dung(s,t):
        w=TAU*t/4; p=s.moi(); p['vt']=(.004*S(w),.006*C(w),.010*S(2*w)-.006); p['hong']=(1.0*S(w),.9*S(2*w+.6),.8*C(w))
        for j in (0,1): f=w+j*1.9; p['cang'][j]=dict(vai=(2*S(f),-3-3*S(2*f),0),co=(3*S(f+.7),-3*S(2*f+.5),0),ngon=6+6*S(2*f+1.1))
        return p
    def di(s,t):
        w=TAU*t/s.T; p=s.moi(); p['vt']=(0,.008*S(w),-.012+.008*C(4*w)*1.0); p['hong']=(2.2*S(w),1.0*S(2*w),1.6*C(w)); D_=.62
        for j in range(8):
            i=j%4; f=(t/s.T+(.5 if (i+(j>3))%2 else 0)+i*.06)%1; q=f/D_
            if f<D_: x,z=s.SAI*(.5-q)*D_/D_,0
            else: e=(f-D_)/(1-D_); x=s.SAI*(-.5+mm(e)); z=s.cao*S(math.pi*e)**.9
            p['chan'][j]['b']=(x-(s.lui if i==0 else 0),0,z)
        for j in (0,1): f=w+j*math.pi; p['cang'][j]=dict(vai=(3*S(f),-6-3*S(2*w+j),0),co=(3*S(f+.8),-2-3*S(2*w+.9+j),0),ngon=8+4*S(2*w))
        return p
    def danh(s,t):
        x=t; p=s.moi(); lui=dan(x,(0,0),(.45,1),(.62,1),(.74,-1.25),(.95,-1.1),(1.5,0),(1.7,0)); p['vt']=(-.06*lui if lui>0 else -.085*lui,0,dan(x,(0,0),(.45,-.03),(.62,-.035),(.74,.01),(.95,-.02),(1.5,0),(1.7,0))); p['hong']=(0,dan(x,(0,0),(.45,-9),(.62,-10),(.74,7),(.95,5),(1.5,0),(1.7,0)),0)
        va=dan(x,(0,0),(.45,-26),(.62,-29),(.74,4),(.95,2),(1.5,0),(1.7,0)); mo=dan(x,(0,4),(.40,30),(.70,32),(.76,-3),(1.1,-2),(1.5,4),(1.7,4)); xo=dan(x,(0,0),(.45,16),(.62,18),(.74,-7),(.95,-5),(1.5,0),(1.7,0)); g=math.exp(-max(0,x-.76)*10)*S(max(0,x-.76)*50)*(x>.76)
        for j in (0,1): p['cang'][j]=dict(vai=(xo,va+1.5*g,0),co=(xo*.3,va*.55+2*g,0),ngon=mo)
        for j in range(8):   # hai cặp chân trước bước theo cú bổ
            i=j%4; b=dan(x,(0,0),(.60,0),(.74,1),(1.12,1),(1.42,0),(1.7,0))*(.05 if i<2 else 0)-(s.lui*S(math.pi*min(1,x/1.7)) if i==0 else 0); z=(S(math.pi*max(0,min(1,(x-.60)/.14)))+.6*S(math.pi*max(0,min(1,(x-1.12)/.30))))*(.045 if i<2 else 0); p['chan'][j]['b']=(b,0,z)
        return p
    def nga(s,t):
        x=t; p=s.moi(); HA=s.ha; p['vt']=(dan(x,(0,0),(.12,-.05),(.5,-.03),(2,-.03)),0,dan(x,(0,0),(.12,.03),(.34,.0),(.62,-HA*.55),(.80,-HA*.62),(1.02,-HA),(1.10,-HA*.93),(1.2,-HA),(2,-HA))); p['hong']=(dan(x,(0,0),(.12,5),(.6,-4),(1.1,-3),(2,-3)),dan(x,(0,0),(.12,-11),(.40,2),(.8,3),(1.05,s.cui),(2,s.cui)),dan(x,(0,0),(.12,4),(.62,13),(.80,11),(1.04,0),(1.12,2),(1.22,0),(2,0)))
        for j in range(8):
            y=1 if j<4 else -1; i=j%4; t0=.32 if y<0 else .55; q=mm((x-t0)/.42); m=s.mui[j]; r=V((m.x,m.y,0)).normalized(); xo=s.xoe; p['chan'][j]['b']=tuple(V((r.x*xo*q,r.y*xo*q,.035*S(math.pi*q)+.004*q)))
        for j in (0,1): p['cang'][j]=dict(vai=(dan(x,(0,0),(.12,10),(.7,6),(1.1,7),(2,7)),dan(x,(0,0),(.12,-24),(.6,-10),(1.0,s.roi-4),(1.12,s.roi),(2,s.roi)),0),co=(0,dan(x,(0,0),(.12,-14),(.7,-6),(1.12,s.roi2),(2,s.roi2)),0),ngon=dan(x,(0,4),(.12,26),(.8,16),(1.2,10),(2,8)))
        return p
