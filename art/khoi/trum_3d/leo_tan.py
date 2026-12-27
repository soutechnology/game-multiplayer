"""Leo Tán: rút tên, giương cung ngắm lên rồi buông."""
from linh import *
n=nap('leo_tan',go=1); g=do_vat(n); b=tach(g,lambda v:v[:,1]<-.02); DAI=.66
a=b[0]; k=DAI/np.ptp(a[:,2]); a[:,2]-=(a[:,2].max()+a[:,2].min())/2; a*=k; day=a[:,1]<a[:,1].min()+.022*k*1.0
# hệ cung: Z dọc cung, X từ dây ra cánh cung (hướng bắn)
giua=np.abs(a[:,2])<.03; can=giua&(a[:,1]>a[:,1].min()+.06*k); tam=(a[can].max(0)+a[can].min(0))/2; r=float(np.linalg.norm((a[can]-tam)[:,:2],axis=1).mean()); a-=np.array([tam[0],tam[1],0]); b[0]=np.c_[a[:,1],-a[:,0],a[:,2]]; b.append(r)
QC=28; v=b[0]; zz=np.arange(-.24,.25,.02); xm=np.array([v[np.abs(v[:,2]-z)<.012][:,0].min() for z in zz]); hs=np.polyfit(zz,xm,1); hs=np.polyfit(zz[np.abs(xm-np.polyval(hs,zz))<.012],xm[np.abs(xm-np.polyval(hs,zz))<.012],1); la=v[:,0]<np.polyval(hs,v[:,2])+.011; la&=np.abs(v[:,2])<.262; XDAY=float(hs[1])+.003; ZD=.27; print('DAY',XDAY,hs,la.sum(),r,xm.round(3)); b[1]=b[1][~la[b[1]].any(1)]; cung=cam(n,'cung',b,'l',10,quay=QC)
h0=(n.H['middle_01_l']-n.H['hand_l']).normalized(); u=n.truc['l']; e=Q(u,D(QC))@(h0-u*h0.dot(u)).normalized(); MC=M.Translation(n.nam['l'])@M((e,u.cross(e),u)).transposed().to_4x4()   # hệ cung ở thế nghỉ
# dây cung thay dây liền khối của Tripo: gập đúng chữ V ở chỗ tay kéo
n.them_xuong('day','ten'); K_=24; V_,F_,w=[],[],[]
for i in range(K_+1):
    z=-1+2*i/K_; V_+=[tuple(MC@V((XDAY+hs[0]*z*ZD+.0034*C(TAU*j/6),.0034*S(TAU*j/6),z*ZD))) for j in range(6)]; w+=[1-abs(z)]*6
    if i<K_: F_+=[(6*i+j,6*i+(j+1)%6,6*i+6+(j+1)%6,6*i+6+j) for j in range(6)]
day_=luoi(n,'day_cung',V_,F_,(.55,.42,.24)); n.gan(day_,'hand_l'); gd=day_.vertex_groups.new(name='day')
for i,x in enumerate(w): day_.vertex_groups[0].add([i],1-x,'REPLACE'); gd.add([i],x,'REPLACE')
# ống tên sau lưng
o=tach(g,lambda v:v[:,1]>-.02); q=o[0]; q-=(q.max(0)+q.min(0))/2; q*=.46/np.ptp(q[:,2]); o[0]=q
lung=n.P[(np.abs(n.P[:,1])<.05)&(np.abs(n.P[:,2]-.70)<.08)][:,0].min(); n.them_xuong('bao'); ong=gan_vao(n,'ong',o,'bao',M.Translation((lung-.045,-.01,.70))@M.Rotation(D(24),4,'X')@M.Rotation(D(180),4,'Z'))
def mui_ten(L=.40,R_=.0035):
    V_,F_=[],[]
    def ong_(z0,z1,r0,r1,m=8):
        k=len(V_)
        for z,r in ((z0,r0),(z1,r1)): V_.extend((r*C(TAU*i/m),r*S(TAU*i/m),z) for i in range(m))
        F_.extend((k+i,k+(i+1)%m,k+m+(i+1)%m,k+m+i) for i in range(m)); F_.append(tuple(range(k,k+m))[::-1]); F_.append(tuple(range(k+m,k+2*m)))
    ong_(0,L,R_,R_); ong_(L,L+.012,.009,.009); ong_(L+.012,L+.05,.009,.0005)
    for j in range(3): c,s_=C(TAU*j/3),S(TAU*j/3); k=len(V_); V_.extend([(0,0,.012),(c*.018,s_*.018,.004),(c*.018,s_*.018,.06),(0,0,.085)]); F_.append((k,k+1,k+2,k+3))
    return V_,F_
ten=luoi(n,'ten',*mui_ten(),(.30,.17,.07)); n.gan(ten,'ten')
def bao_ten(f): return lambda W,TT:(TT['spine_04']+W['spine_04']@(V((.125*f,-.35*f,-.03*f))-n.H['spine_04']),W['spine_04'])   # f: ống tên tuột sang bên khi ngã
def cung_(keo,giu,bay=-1):
    """keo: độ kéo dây về sau; giu: tay phải giữ dây (0..1); bay: quãng tên đã bay, -1 là chưa lắp tên."""
    def ma(W,TT): return M.Translation(TT['hand_l'])@W['hand_l'].to_4x4()@M.Translation(-n.H['hand_l'])
    def day(W,TT): m=ma(W,TT)@MC@M.Translation((-keo,0,0))@MC.inverted(); return m.translation,m.to_3x3()
    def t_(W,TT):
        m=ma(W,TT)@MC; x=XDAY-keo+(0 if bay<0 else bay); c=m@V((x,.012,.0)); d=(m.to_3x3()@V((1,0,0))).normalized(); q=V((0,0,1)).rotation_difference(d).to_matrix(); return c,(q if giu>.5 and bay<1.6 else q*.001)
    return dict(day=day,ten=t_,bao=bao_ten(0))
def G_day(keo): return lambda W,TT:(M.Translation(TT['hand_l'])@W['hand_l'].to_4x4()@M.Translation(-n.H['hand_l'])@MC)@V((XDAY-keo,0,0))
NEN=the_nen(T((.15,.20,-.14),(.45,-.15,1),(-.6,.7,-.5)),buong(-1),td=cung_(0,0))
L=Linh(n,NEN,SAI=.50,TI=1.05,lac=(.03,.09),nga_tay=[T((.12,.17,-.12),(.35,-.2,1),(-.2,1,-.6)),T((.13,-.15,-.13),(.35,.3,1),(-.2,-1,-.5))])
RUT=sua(NEN,hong=(-14,0,0),lung=(-8,2,0),co=(10,4,0),dau=(8,6,0),tay=[T((.23,.14,-.04),(.2,-.2,1),(-.5,.8,-.6)),T((-.03,-.13,.14),(-.3,.5,.8),(.3,-1,.0),nam=.7,lo=20)])
RAI=sua(RUT,tay=[RUT['tay'][0],T((.05,-.17,.25),(-.3,.5,.8),(.2,-1,-.2),nam=.7,lo=30)])
NGAM=sua(NEN,vt=(-.01,0,-.03),hong=(-34,0,0),lung=(-26,-4,0),co=(26,4,0),dau=(28,0,0),tay=[dict(T((.25,.262,.10),(-.1,.0,1),(.2,.3,-1)),lm=24),T((.12,.02,.08),(0,0,1),(.35,-1,.05),nam=.85,lo=75)],chan=[dict(b=(.09,.012,0),xoay=2),dict(b=(-.09,-.012,0),xoay=-48)])
TRA=sua(NEN,tay=[NEN['tay'][0],T((.10,-.24,-.04),(.2,.2,1),(-.3,-1,-.3),nam=.5)])
def huong_ten(W,TT,h):
    # tên rút khỏi ống: mũi chúc xuống → vung ra bên phải → nằm ngang lên cung
    m=M.Translation(TT['hand_l'])@W['hand_l'].to_4x4()@M.Translation(-n.H['hand_l'])@MC; d2=(m.to_3x3()@V((1,0,0))).normalized(); d0=W['spine_04']@V((0,.4,-.92)); d1=W['spine_04']@V((.35,-.9,-.35)); return (d0.lerp(d1,h)).lerp(d1.lerp(d2,h),h).normalized()
def danh(t):
    p=L.moc(t,[(0,NEN),(.34,RUT),(.42,RUT),(.58,RAI),(.88,NGAM),(1.36,NGAM),(1.50,NGAM),(1.78,TRA),(2.1,NEN),(2.3,NEN)]); B_=1.36; keo=dan(t,(0,0),(.90,0),(1.20,.100),(B_,.105),(2.3,0)) if t<B_ else .03*math.exp(-(t-B_)*14)*C((t-B_)*60)*-1 if t<2 else 0
    p['td']=cung_(keo,1 if .38<t<1.7 else 0,(t-B_)*7 if t>B_ else -1); f=mm((t-.78)/.12)
    if .78<t<B_+.002: p['tay'][1]['dich']=(G_day(keo),f)
    elif t>B_: q=1-mm((t-B_)/.5); p['tay'][1]['p']=cong(p['tay'][1]['p'],(-.04*q*mm((t-B_)/.08),-.03*q,.01*q))
    if .38<t<.90:
        def ten_(W,TT,h=mm((t-.50)/.36)): c=TT['hand_r']+W['hand_r']@(n.nam['r']-n.H['hand_r']); d=huong_ten(W,TT,h); g=cung_(keo,1)['ten'](W,TT)[0]; return c.lerp(g,f),V((0,0,1)).rotation_difference(d).to_matrix()
        p['td']['ten']=ten_
    return p
def nga(t): p=L.nga(t); p['td']=dict(p['td'],bao=bao_ten(mm((t-.62)/.45))); return p
mo(__name__,n,L,danh,2.3,[cung,ong],dict(cung=['tay_l','tay_r'],ong=['than','dau']),phu=[ten,day_],nga=nga)
if __name__=='__main__': chay(__name__)
