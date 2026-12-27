"""Trinh Sát: cô gái nằm sấp trên lưng chim, tay trái nắm dây, tay phải cầm đuốc; lượn vòng giơ đuốc nhìn quanh."""
import sys,chim as K; from cuoi import *; from duoc import lua_duoc
c=K.n; HC=K.HAM; SAI=K.SAI
n=nap('trinh_sat_nguoi',them=True); g=do_vat(n,'cuop_duoc'); duoc=cam(n,'duoc',thang(tach(g,lambda v:v[:,1]<0),.34,.10,manh=.8),'r',10); lu,ngon=lua_duoc(n,'r',.235,.85); n.nam_chat('l',.013)
CO=.40
Q_=Cuoi(lambda a,t:c.dat(HC[a][0](min(t,HC[a][1]))),None,c.me,n,'than',(-.045,0,.236),CO,giu=.5); n.ne={}
# vòng dây quấn quanh ngực chim, trước gốc cánh
V_,F_=[],[]; m_,k_=44,7; tam=np.array([.086,0,.150])
cay=BVHTree.FromPolygons(c.P.tolist(),c.F.tolist()); r_=[]
for i in range(m_):   # bán kính ngoài của lông theo từng hướng, rồi căng dây cho mượt
    a=TAU*i/m_; d=V((0,S(a),C(a))); h=[cay.ray_cast(V(tam)+V((e,0,0))+d*.115,-d)[0] for e in (-.008,-.004,0,.004,.008)]; r_.append(np.median([(q-V(tam)).dot(d) for q in h if q]))
print('VONG',np.round(r_,3)); r_=np.array(r_)
for _ in range(5): r_=(np.roll(r_,1)+2*r_+np.roll(r_,-1))/4
for i in range(m_):
    a=TAU*i/m_; d=np.array([0,S(a),C(a)])
    for j in range(k_): b=TAU*j/k_; V_.append(tam+d*(r_[i]+.0045*C(b))+np.array([.0045*S(b),0,0]))
F_=[(i*k_+j,i*k_+(j+1)%k_,((i+1)%m_)*k_+(j+1)%k_,((i+1)%m_)*k_+j) for i in range(m_) for j in range(k_)]; vong=luoi(Q_,'vong',V_,F_,(.20,.11,.05),.9); vong.parent=c.ar; vong.vertex_groups.new(name='than').add(list(range(len(V_))),1,'REPLACE'); vong.modifiers.new('x','ARMATURE').object=c.ar
day_=Day(n.s,'day',4,r=.0036,mau=(.20,.11,.05)); neo=[V(tam+np.array([0,S(a),C(a)])*float(np.interp(a%TAU,np.arange(m_)*TAU/m_,r_))) for a in (.75,-.75)]
def cuong(D,GG,DN,f):
    h=GG@(DN['hand_l']@Q_.n.nam['l']); tha=D['than']@V((.045,.02,.226)); e=h.lerp(tha,mm(f/.2)) if f>0 else h; a,b=[D['than']@q for q in neo]; day_.dat([a,a.lerp(e,.5)+V((0,.004,.004)),e,b.lerp(e,.5)+V((0,-.002,.004)),b])
Q_.lun=.027; Q_.DAY=cuong; Q_.phu=[n.me,duoc,vong,day_.o]+lu
CG=[dict(b=(.0,y*.05,.03),theo=1,xoay=6*y,mu=58,kh=(1,.35*y,0)) for y in (1,-1)]
NEN=dict(vt=(0,0,0),hong=(0,74,0),lung=(0,-40,0),co=(0,-14,0),dau=(0,-16,0),tay=[T((.21,.10,-.10),(.1,-.4,1),(-.6,1,-.2)),T((.17,-.24,.0),(.55,-.1,1),(-.6,-1,-.3),lm=32)],chan=CG,td=ngon(0,-30))
L=Linh(n,NEN,TD=K.TD); n.ne={}
def lua_(p,t,nga=-30): p['td']=ngon(t,nga); return p
def dung(t):
    w=TAU*t/(K.TD/2); w2=TAU*t/K.TD; p=sua(NEN,lung=(0,-40-2*S(w),0),dau=(12*S(w2),-16+2*S(w),0)); p['tay'][1]['p']=cong(NEN['tay'][1]['p'],(0,0,.012*S(w-.7))); p['ao']=((0,8+4*S(w),0),(0,10+6*S(w-.8),0)); return ('dung',t,lua_(p,t,-16),None)
def di(t):
    w=TAU*t/K.TI; p=sua(NEN,lung=(0,-30-1.5*S(w),0),co=(0,-16,0),dau=(0,-22+1.5*S(w),0)); p['tay'][1]['p']=cong(NEN['tay'][1]['p'],(0,0,.010*S(w-.7))); p['ao']=((0,-6+3*S(w),0),(0,-4+6*S(w-.8),0)); return ('di',t,lua_(p,t,-62),None)
SOI=lambda y:sua(NEN,lung=(8*y,-50,0),co=(10*y,-14,0),dau=(26*y,-8,0),tay=[NEN['tay'][0],T((.10,-.22,.24),(.25,-.25,1),(-.3,-1,-.5),lm=32)])
def danh(t): p=L.moc(t,[(0,NEN),(.6,SOI(-1)),(1.15,SOI(-1)),(1.75,SOI(1)),(2.25,SOI(1)),(2.85,NEN),(3.2,NEN)]); return ('danh',t,lua_(p,t,-16-14*S(math.pi*t/3.2)),None)
L2=Linh(n,sua(NEN,hong=(0,0,0),lung=(0,0,0),co=(0,0,0),dau=(4,0,0),chan=CHAN,vt=(0,0,-.03)),nga_tay=[None,T((.0,-.36,-.02),(.1,-.7,1),(.1,-.4,-1))]); n.ne={}
NAM=doi_toi(CO,-.52,-.16,14)
def nga(t):
    p1=L2.nga(2.2); p1['vt']=(0,0,0); p1['hong']=(0,-88,0); p1['aot']=0.; k=mm((t-.12)/.60); a=sua(NEN,lung=(0,-52,0),dau=(0,-4,0)); g=tron(tron(NEN,a,mm(t/.12)),sua(p1,hong=(0,0,0),co=(0,10*(1-k),0),td=NEN['td']),k); f=mm((t-.22)/.62); GG=NAM@M.Translation((0,0,.51))@M.Rotation(D_(-88),4,'Y')@M.Translation((0,0,-.51)); return ('nga',t,lua_(g,t,-16*(1-k)),(f,GG,.10))
HAM=dict(dung=(dung,K.TD),di=(di,K.TI),danh=(danh,K.TA),nga=(nga,2.2)); PHU=Q_.phu; VAT=[]; CAM={}; CHAM={}; SANG=[]; sang=lambda a,t:1.; n=Q_; s=Q_.s
MAY=dict(dung=((0,0,.46),76),di=((0,0,.46),76),danh=((0,0,.50),72),nga=((-.18,-.04,.28),68)); XA=3.0
if __name__=='__main__': chay(__name__)
