"""Trùm dáng người: đặt thế bằng tay chân đi tới đích, vũ khí gắn cứng vào bàn tay hoặc cẳng tay. Mô hình nhìn về +X, tay trái ở +Y, cao 1."""
import bpy,math,os,numpy as np
from mathutils import Vector as V,Matrix as M,Quaternion as Q
from scipy.interpolate import PchipInterpolator as PC
S=math.sin; C=math.cos; TAU=2*math.pi; D=math.radians
mm=lambda a:max(0,min(1,a))**2*(3-2*max(0,min(1,a)))
def R(y=0,p=0,r=0): return M.Rotation(D(y),3,'Z')@M.Rotation(D(p),3,'Y')@M.Rotation(D(r),3,'X')
def huong(d,k):
    """Hệ trục: cột 1 dọc d, cột 2 gần k."""
    d=V(d).normalized(); k=V(k); k=(k-d*k.dot(d)).normalized(); return M((d,k,d.cross(k))).transposed()
class Nguoi:
    def __init__(s,tep,sac=2.2,them=False):
        """them: nạp thêm người vào cảnh đang có con thú (lính cưỡi)."""
        them or bpy.ops.wm.read_factory_settings(use_empty=True); cu=set(bpy.context.scene.objects); bpy.ops.import_scene.gltf(filepath=tep); s.s=bpy.context.scene; ms=[o for o in s.s.objects if o not in cu]
        s.ar=next(o for o in ms if o.type=='ARMATURE'); s.me=max((o for o in ms if o.type=='MESH'),key=lambda o:len(o.data.polygons)); [bpy.data.objects.remove(o) for o in ms if o not in (s.ar,s.me)]
        B=s.ar.data.bones; s.ten=[]; f=lambda b:(s.ten.append(b.name),[f(c) for c in b.children]); [f(b) for b in B if not b.parent]
        s.cha={n:(B[n].parent.name if B[n].parent else None) for n in s.ten}; s.H={n:B[n].head_local.copy() for n in s.ten}; s.rest={n:B[n].matrix_local.copy() for n in s.ten}
        for b in s.ar.pose.bones: b.rotation_mode='QUATERNION'; b.matrix_basis=M()
        me=s.me.data; n=len(me.vertices); P=np.empty(n*3,'f4'); me.vertices.foreach_get('co',P); s.P=P.reshape(-1,3); s.Ph=np.c_[s.P,np.ones(n)]
        s.NH=[g.name for g in s.me.vertex_groups]; U=np.zeros((n,len(s.NH)),'f4')
        for v in me.vertices:
            for g in v.groups: U[v.index,g.group]=g.weight
        s.U=U; s.sac=sac; s.truc={}; s.ngon={}; s.td=[]; s.san=set(); s.cotay={}; s.hut={}; s.ne={}; s.bk={}
        s.tr={}; s.lg={}; s.nam={}
        for b in 'lr':
            t=(s.H['pinky_01_'+b]-s.H['index_01_'+b]).normalized(); d=(s.H['middle_01_'+b]-s.H['hand_'+b]).normalized(); g=d.cross(t).normalized(); g=g if g.dot(s.H['thumb_03_'+b]-s.H['hand_'+b])>0 else -g; s.tr[b]=t; s.lg[b]=g; s.nam[b]=(s.H['index_01_'+b]+s.H['pinky_01_'+b])/2*.72+s.H['hand_'+b]*.28+g*.038
    def ghi_nang(s):
        """Chỉnh trọng số cho đá cứng khối hơn, đỉnh trùng chỗ dùng chung trọng số."""
        U=s.U**s.sac; _,i=np.unique(np.round(s.P,5),axis=0,return_inverse=True); i=i.ravel(); G=np.zeros((i.max()+1,U.shape[1])); np.add.at(G,i,U); U=G[i]; top=np.sort(U,1)[:,-4][:,None]; U=np.where(U>=top,U,0); U/=U.sum(1,keepdims=True); s.U=U.astype('f4')
        for k,n in enumerate(s.NH):
            g=s.me.vertex_groups[n]; g.remove(range(len(U)))
            for j in np.flatnonzero(U[:,k]>.003): g.add([int(j)],float(U[j,k]),'REPLACE')
    def go_ao(s,**k):
        """Gỡ áo choàng và tóc khỏi tay chân, thêm hai xương áo mỗi bên; góc đung đưa đặt ở p['ao']."""
        from go import go
        H={a:tuple(b) for a,b in s.H.items()}; mem=k.pop('mem',0); U0=s.U; s.U,s.NH=go(s.P,s.U,s.NH,H,**k)
        if mem:
            from go import mem_
            d=s.me.data; d.calc_loop_triangles(); F=np.empty(len(d.loop_triangles)*3,'i4'); d.loop_triangles.foreach_get('vertices',F); s.U=mem_(s.P,F.reshape(-1,3),U0,s.U,mem)
        s.U=s.U.astype('f4'); bpy.context.view_layer.objects.active=s.ar; bpy.ops.object.mode_set(mode='EDIT'); eb=s.ar.data.edit_bones
        for b in 'lr':
            v=s.H['upperarm_'+b]
            for t,cha,h in (('ao1_'+b,'spine_05',V((v.x-.07,v.y*.8,v.z-.06))),('ao2_'+b,'ao1_'+b,V((v.x-.09,v.y,v.z-.30)))): e=eb.new(t); e.head=h; e.tail=h-V((0,0,.08)); e.parent=eb[cha]; s.ten.append(t); s.cha[t]=cha; s.H[t]=h
        bpy.ops.object.mode_set(mode='OBJECT')
        for t in s.ten[-4:]: s.rest[t]=s.ar.data.bones[t].matrix_local.copy(); s.me.vertex_groups.new(name=t); s.ar.pose.bones[t].rotation_mode='QUATERNION'
        s.ghi_nang()
    def co_ngon(s,b,k):
        a=s.tr[b]; d=1 if (Q(a,.3)@(s.H['middle_02_'+b]-s.H['middle_01_'+b])).dot(s.lg[b])>(s.H['middle_02_'+b]-s.H['middle_01_'+b]).dot(s.lg[b]) else -1; r={}
        for f in ('index','middle','ring','pinky'): r.update({f'{f}_0{i}_{b}':Q(a,D(d*g*k)).to_matrix() for i,g in ((1,48),(2,62),(3,40))})
        t=(s.H['thumb_02_'+b]-s.H['thumb_01_'+b]).normalized(); c=t.cross((s.H['middle_02_'+b]+s.lg[b]*.05-s.H['thumb_01_'+b]).normalized()).normalized(); r.update({f'thumb_0{i}_{b}':Q(c,D(g*k)).to_matrix() for i,g in ((1,20),(2,22),(3,24))}); return r
    def nam_chat(s,b,r,tru=None,sau=.80):
        """Khép từng đốt ngón cho tới khi chạm cán bán kính r. tru: hướng cán trong hệ nghỉ (mặc định thẳng góc bàn tay). Đặt lại chỗ nắm ngay sát lòng bàn tay."""
        H=s.H; g=s.lg[b]; a=s.tr[b]; u=V(tru).normalized() if tru is not None else -a; s.truc[b]=u; mv=s.U.argmax(1); ten=np.array(s.NH)[mv]; c0=(H['index_01_'+b]+H['pinky_01_'+b])/2*sau+H['hand_'+b]*(1-sau); q=s.P[np.isin(ten,['hand_'+b]+[f'{f}_metacarpal_{b}' for f in('index','middle','ring','pinky')])]-np.array(c0); G=np.array(g); cao=q@G; gan=np.linalg.norm(q-np.outer(cao,G),axis=1)<.016; hs=float(np.percentile(cao[gan],97)) if gan.sum()>3 else .012; tam=c0+g*(hs+r); s.nam[b]=tam
        kc=lambda X:np.linalg.norm(np.cross(X-np.array(tam),np.array(u)),axis=1).min() if len(X) else 9
        m1,m2=H['middle_01_'+b],H['middle_02_'+b]; dau=1 if (Q(a,.3)@(m2-m1)).dot(g)>(m2-m1).dot(g) else -1; ra={}
        def khep(ds,ax,dau,cuc):
            X=[s.P[ten==d_].astype(float) for d_ in ds]; J=[np.array(H[d_]) for d_ in ds]; J0=list(J); goc=[0,0,0]
            for i in range(3):
                for _ in range(int(cuc[i]/3)):
                    m=np.array(Q(ax,D(3*dau)).to_matrix()); X2=[(x-J[i])@m.T+J[i] if j>=i else x for j,x in enumerate(X)]; J2=[(x-J[i])@m.T+J[i] if j>i else x for j,x in enumerate(J)]
                    v2=min(kc(x) for x in X2[i:])
                    if v2<r-.0025-.002*i and v2<min(kc(x) for x in X[i:]): break
                    X,J=X2,J2; goc[i]+=3
                ra[ds[i]]=Q(ax,D(goc[i]*dau)).to_matrix()
            return goc,round(min(kc(x) for x in X)-r,4)
        bao={f:khep([f'{f}_0{i}_{b}' for i in(1,2,3)],a,dau,(84,102,72)) for f in ('index','middle','ring','pinky')}
        t=(H['thumb_02_'+b]-H['thumb_01_'+b]).normalized(); c=t.cross((m2+g*.05-H['thumb_01_'+b]).normalized()).normalized(); bao['thumb']=khep([f'thumb_0{i}_{b}' for i in(1,2,3)],c,1,(36,42,54)); s.ngon[b]=ra; return bao
    def them_xuong(s,*tens):
        """Xương tự do cho vật rời tay (đá lăn, tên bay): đặt bằng p['td'][tên]=(chỗ, xoay)."""
        bpy.context.view_layer.objects.active=s.ar; bpy.ops.object.mode_set(mode='EDIT'); eb=s.ar.data.edit_bones
        for t in tens: e=eb.new(t); e.head=(0,0,0); e.tail=(0,0,.1); s.ten.append(t); s.cha[t]=None; s.H[t]=V((0,0,0)); s.td.append(t)
        bpy.ops.object.mode_set(mode='OBJECT')
        for t in tens: s.rest[t]=s.ar.data.bones[t].matrix_local.copy(); s.ar.pose.bones[t].rotation_mode='QUATERNION'
    def do_ne(s,b,vat_=None):
        """Bật né: đồ cầm ở tay b (đoạn dọc cán từ z0 tới z1, bán kính r) và bàn tay không được chui vào đùi, ống chân, bụng."""
        s.ne[b]=vat_ or (0,0,.03)
        if not s.bk:
            mv=np.array(s.NH)[s.U.argmax(1)]
            for t,a,c in (('dui','thigh_','calf_'),('chan','calf_','foot_')):
                q=s.P[np.isin(mv,[x for x in s.NH if x.startswith(a) and x.endswith('_l')])]; A,B=np.array(s.H[a+'l']),np.array(s.H[c+'l']); e=B-A; w=np.clip((q-A)@e/(e@e),0,1); s.bk[t]=float(np.percentile(np.linalg.norm(q-A-w[:,None]*e,axis=1),85))
            q=s.P[np.isin(mv,['pelvis','spine_01','spine_02','spine_03'])&(s.P[:,0]>0)]; s.bk['bung']=float(np.percentile(np.linalg.norm(q[:,:2]-np.array(s.H['spine_02'])[:2],axis=1),75)); print('BAN KINH NE',s.bk)
    def ong_than(s,W,T):
        if not s.ne: return []
        r=[(T['pelvis'],T['spine_04'],s.bk['bung'])]
        for b in 'lr': r+=[(T['thigh_'+b],T['calf_'+b],s.bk['dui']),(T['calf_'+b],T['foot_'+b],s.bk['chan'])]
        return r
    def ne_than(s,b,G,d,ong_):
        from mathutils.geometry import intersect_line_line as il
        if b not in s.ne: return V((0,0,0))
        z0,z1,r=s.ne[b]; A,B=G+d*z0,G+d*z1; day=V((0,0,0))
        for P,Q_,R_ in ong_:
            best=None
            for A_,B_ in ((A,B),):
                u=B_-A_; v=Q_-P; w=A_-P; a,b_,c,d_,e=u.dot(u),u.dot(v),v.dot(v),u.dot(w),v.dot(w); den=a*c-b_*b_; sc=max(0,min(1,(b_*e-c*d_)/den)) if den>1e-9 else 0; tc=max(0,min(1,(b_*sc+e)/c)); sc=max(0,min(1,(b_*tc-d_)/a)) if a>1e-9 else 0; x=(A_+u*sc)-(P+v*tc); best=x
            l=best.length
            if l<R_+r: day+=best*((R_+r-l)/max(l,.01))
        return day
    def the(s,p):
        """p: vt dời hông, hong/lung/co/dau (xoay, cúi, nghiêng), tay[l,r]: dict(p đích chỗ nắm so với ngực trong hệ ngực xoay ngang, d hướng cán, k hướng ngón, kh hướng khuỷu, nam), chan[l,r]: dict(b dời, mu nhón, xoay, theo)."""
        W,T,H=({},{},s.H); rieng={}
        for b in 'lr': a=p['tay']['lr'.index(b)]; c_=s.co_ngon(b,.35 if a.get('nam') is None else a['nam']); w_=a.get('tt',1) if 'theo' in a else 1. if a.get('nam') is None else 0.; rieng.update({x:c_[x].to_quaternion().slerp(s.ngon[b][x].to_quaternion(),w_).to_matrix() for x in c_} if b in s.ngon and w_>0 else c_)
        def fk(n,r=None):
            c=s.cha[n]; W[n]=W[c]@r if r else W[c].copy(); T[n]=T[c]+W[c]@(H[n]-H[c])
        W['root']=M.Identity(3); T['root']=H['root'].copy(); W['pelvis']=R(*p['hong'])@R(p.get('lan',0)); T['pelvis']=H['pelvis']+V(p['vt'])
        l=[a/5 for a in p['lung']]; [fk(f'spine_0{i}',R(*l)) for i in range(1,6)]; c=[a/2 for a in p['co']]; fk('neck_01',R(*c)); fk('neck_02',R(*c)); fk('head',R(*p['dau']))
        for i,b in enumerate('lr'):
            c=p['chan'][i]; d,g,n,e=(k+b for k in ('thigh_','calf_','foot_','ball_')); hip=T['pelvis']+W['pelvis']@(H[d]-H['pelvis']); th=c.get('theo',0); B0=H[e]; Bw=B0+V(c['b']); Bt=T['pelvis']+W['pelvis']@(B0-H['pelvis']+V(c['b'])); B=Bw.lerp(Bt,th); nen=M.Identity(3).to_quaternion().slerp(W['pelvis'].to_quaternion(),th).to_matrix()@R(c.get('xoay',0),0,0); L1,L2=(H[g]-H[d]).length,(H[n]-H[g]).length; mu=c.get('mu',0)
            for _ in range(60):
                Rb=nen@R(0,mu,0); hk=B+Rb@(H[n]-B0); q=hk-hip
                if q.length<=.99*(L1+L2): break
                mu+=1.5
            L=max(min(q.length,.99*(L1+L2)),abs(L1-L2)+.01); u=q.normalized(); f=W['pelvis']@V(c.get('kh',(1,(1-2*i)*.25,0))); f=(f-u*f.dot(u)).normalized(); a=(L1*L1-L2*L2+L*L)/(2*L); k=hip+u*a+f*math.sqrt(max(0,L1*L1-a*a)); hk=hip+u*L
            def o2(n0,n1,d1): d0=W['pelvis']@(H[n1]-H[n0]); return d0.rotation_difference(d1).to_matrix()@W['pelvis']
            W[d]=o2(d,g,k-hip); T[d]=hip; W[g]=o2(g,n,hk-k); T[g]=k; W[n]=Rb; T[n]=hk; W[e]=nen@R(0,c.get('ng',0),0); T[e]=T[n]+W[n]@(H[e]-H[n])
        ong_=s.ong_than(W,T)
        for i,b in sorted(enumerate('lr'),key=lambda q:'theo' in p['tay'][q[0]]):   # tay có 'theo' nắm vào cùng cán với tay kia, làm sau
            y=1-2*i; a=p['tay'][i]; cl,ua,la,ha=(k+b for k in ('clavicle_','upperarm_','lowerarm_','hand_')); fk(cl,R(*(a.get('don',(0,0,0))[0]*y,a.get('don',(0,0,0))[1],a.get('don',(0,0,0))[2]*y))); T[ua]=T[cl]+W[cl]@(H[ua]-H[cl])
            g=D(a.get('hx',0)); he=W['spine_05'] if a.get('hn',1) else M.Identity(3); goc=(T['upperarm_l'] if i==0 else T[ua]); tam=T['spine_05']; G=tam+he@V(a['p']) if not a.get('tg') else V(a['p'])
            d=(he@V(a['d']).normalized()).lerp(V(a.get('dw',(1,0,0))).normalized(),a.get('tw',0)); kia='rl'[i]
            if 'theo' in a: xa_,dau_=a['theo']; dk=W['hand_'+kia]@s.truc[kia]; G=G.lerp(T['hand_'+kia]+W['hand_'+kia]@(s.nam[kia]-H['hand_'+kia])+dk*xa_,a.get('tt',1)); d=d.normalized().lerp(dk*dau_,a.get('tt',1))
            if 'dich' in a: G=G.lerp(a['dich'][0](W,T),a['dich'][1])
            h0=(H['middle_01_'+b]-H[ha]).normalized(); tru=s.truc.get(b,-s.tr[b]); L1=(H[la]-H[ua]).length; L2=(H[ha]-H[la]).length; f0=he@V(a['kh']); tu=a.get('k') is None; k=he@V(a['k']) if not tu else G-T[ua]-f0*.1
            G0=G
            for vong in range(16 if tu else 1):   # k bỏ trống: xoay bàn tay quanh cán cho cổ tay thẳng theo cẳng tay
                if 'cham' in a: G=G0.lerp(a['cham'][0](W,T)-d.normalized()*a['cham'][1],a['cham'][2])   # đầu cán chạm đúng một điểm (ống chạm môi)
                Wh=huong(d,k)@huong(tru,h0).transposed(); wr=G-Wh@(s.nam[b]-H[ha]); q=wr-T[ua]; L=max(min(q.length,.995*(L1+L2)),abs(L1-L2)*1.05); u=q.normalized(); f=(f0-u*f0.dot(u)).normalized(); x=(L1*L1-L2*L2+L*L)/(2*L); K=T[ua]+u*x+f*math.sqrt(max(0,L1*L1-x*x)); wr=T[ua]+u*L; k=k.normalized().lerp((wr-K).normalized(),1 if vong<3 else .5)
                if tu and ong_ and vong<12 and not a.get('dich',(0,0))[1]>.5: G=G+s.ne_than(b,G,d.normalized(),ong_)*.7
                if a.get('lo') is not None:   # tay không: tự chọn hướng lòng bàn tay, vặn cẳng tay đúng 'lo' độ so với ngón cái hướng lên
                    f_=k.normalized(); e_=(T[ua]-K); e_=(e_-f_*e_.dot(f_)).normalized(); d=Q(f_,D(a['lo'])*(1-2*i))@e_; continue
                if tu:   # cán lệch quá sức cổ tay thì nghiêng cán, không bẻ tay
                    hd=Wh@h0; tr_=Wh@s.tr[b]; e_=k.normalized(); lc=math.asin(max(-1,min(1,hd.dot(tr_))))-math.asin(max(-1,min(1,e_.dot(tr_)))); lm=D(a.get('lm',24)); du=lc-max(-lm,min(lm,lc))
                    if abs(du)>.002: d=Q(hd.cross(tr_).normalized(),-du)@d.normalized()
            e_=(wr-K).normalized(); hd=Wh@h0; tr_=Wh@s.tr[b]; v_=hd-tr_*hd.dot(tr_); w_=e_-tr_*e_.dot(tr_); s.cotay[b]=(math.degrees(v_.angle(w_)),math.degrees(math.asin(max(-1,min(1,hd.dot(tr_))))-math.asin(max(-1,min(1,e_.dot(tr_))))))
            s.hut[b]=q.length-L; s.thieu=max(getattr(s,'thieu',0),q.length-L)
            # cánh tay: dọc xương, mặt gập theo khuỷu
            def ong(n0,n1,d1,n2):  # xoay cho đoạn n0-n1 về d1, pháp tuyến mặt gập về n2
                d0=(H[n1]-H[n0]).normalized(); n_=((H[la]-H[ua]).cross(H[ha]-H[la])).normalized(); return huong(d1,n2)@huong(d0,n_).transposed()
            ph=(K-T[ua]).cross(wr-K).normalized(); W[ua]=ong(ua,la,K-T[ua],ph); W0=ong(la,ha,wr-K,ph)
            # chia góc vặn cẳng tay theo bàn tay
            tr=(wr-K).normalized(); qd=(Wh@W0.transposed()).to_quaternion(); go=2*math.atan2(V((qd.x,qd.y,qd.z)).dot(tr),qd.w); go=(go+math.pi)%TAU-math.pi; s.van=max(getattr(s,'van',0),abs(math.degrees(go))); s.cotay[b]+=(math.degrees(go),); tw=lambda f:Q(tr,go*f).to_matrix()@W0
            W[la]=tw(.15); T[la]=K; W[ha]=Wh; T[ha]=wr
            for n,f_ in (('lowerarm_twist_02_'+b,.45),('lowerarm_twist_01_'+b,.8)): W[n]=tw(f_); T[n]=K+W0@(H[n]-H[la])
            for n in s.ten:
                if n in W or not n.endswith('_'+b) or s.cha[n] not in W or n.startswith(('thigh','calf','foot','ball')): continue
                fk(n,rieng.get(n))
        for n in s.ten:
            if n in s.td: q_=p.get('td',{}).get(n,((0,0,0),(0,0,0))); l_,r_=q_(W,T) if callable(q_) else q_; W[n]=r_ if isinstance(r_,M) else R(*r_); T[n]=V(l_); continue
            if n.startswith('ao'):   # áo rủ theo trọng lực, hướng theo hông
                fk(n); i='lr'.index(n[-1]); y=1-2*i; g=p.get('ao',((0,0,0),(0,0,0)))[int(n[2])-1]; e=W['pelvis']@V((1,0,0)); q0=R(math.degrees(math.atan2(e.y,e.x))); W[n]=W['spine_05'].to_quaternion().slerp(q0.to_quaternion(),.8*p.get('aot',1)).to_matrix()@R(g[0]*y,g[1],g[2]*y)
            elif n not in W: fk(n)
        return W,T
    def dat(s,p,cham=None):
        W,T=s.the(p); D_={n:M.Translation(T[n])@W[n].to_4x4()@M.Translation(-s.H[n]) for n in s.ten}
        if cham is not None:
            z=np.einsum('vk,kj,vj->v',s.U[::3],np.array([D_[n][2] for n in s.NH]),s.Ph[::3]); dz=-np.percentile(z,cham); D_={n:M.Translation((0,0,dz))@m if n not in s.san else m for n,m in D_.items()}
        for n,(z_,f_) in p.get('nen',{}).items(): D_[n]=D_[n].copy(); D_[n][2][3]+=(z_-D_[n][2][3])*f_   # vật rơi nằm trên đất, không theo người
        A={n:D_[n]@s.rest[n] for n in s.ten}
        for n in s.ten:
            c=s.cha[n]; s.ar.pose.bones[n].matrix_basis=s.rest[n].inverted()@A[n] if not c else (s.rest[c].inverted()@s.rest[n]).inverted()@A[c].inverted()@A[n]
        s.D_=D_; return D_
    def gan(s,o,xuong):
        """Gắn vật đã đặt sẵn ở thế nghỉ vào một xương."""
        o.data.transform(o.matrix_world); o.matrix_world=M(); o.parent=s.ar; o.vertex_groups.clear(); o.vertex_groups.new(name=xuong).add(list(range(len(o.data.vertices))),1,'REPLACE'); o.modifiers.new('x','ARMATURE').object=s.ar; return o
def dan(x,*K):
    """Nội suy êm qua các mốc (giây, giá trị...)."""
    t=[k[0] for k in K]; Y=np.array([np.ravel(k[1]) for k in K],float); r=[float(PC(t,Y[:,j])(max(t[0],min(t[-1],x)))) for j in range(Y.shape[1])]; return r if len(r)>1 else r[0]
def tron(a,b,w):
    """Trộn hai thế cùng dạng."""
    if callable(a) or callable(b): return a if w<.5 else b
    if isinstance(a,dict): return {k:tron(a[k],b.get(k,a[k]),w) if k in b else a[k] for k in a}|{k:b[k] for k in b if k not in a}
    if isinstance(a,(list,tuple)): return type(a)(tron(x,y,w) for x,y in zip(a,b))
    return a+(b-a)*w
def canh(s,w,h,mau=8,nen=(.62,.60,.58)):
    s.render.engine='CYCLES'; s.cycles.samples=mau; s.cycles.use_denoising=True; s.cycles.max_bounces=3; s.render.use_persistent_data=True; s.render.resolution_x,s.render.resolution_y=w,h; s.view_settings.view_transform='Standard'
    wd=bpy.data.worlds.new('w'); s.world=wd; wd.use_nodes=True; b=wd.node_tree.nodes['Background']; b.inputs[0].default_value=(.62,.72,.95,1); b.inputs[1].default_value=.62
    for g,nl,mau_,me in (((1.0,1.1,1.7),3.4,(1,.90,.74),5),((-1.6,-.6,1.0),1.6,(1,.66,.38),10)): l=bpy.data.lights.new('n','SUN'); l.energy=nl; l.color=mau_; l.angle=D(me); o=bpy.data.objects.new('n',l); s.collection.objects.link(o); o.rotation_euler=(-V(g)).to_track_quat('-Z','Y').to_euler()
    c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); s.collection.objects.link(c); s.camera=c
    bpy.ops.mesh.primitive_plane_add(size=60); g=bpy.context.object; mt=bpy.data.materials.new('dat'); mt.use_nodes=True; mt.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(*nen,1); mt.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=1; g.data.materials.append(mt); return c,g
def nhin(c,tu,den,cu=50): c.location=tu; c.rotation_euler=(V(den)-V(tu)).to_track_quat('-Z','Y').to_euler(); c.data.lens=cu
