"""Cưỡi Mai: người cầm búa đá hai tay ngồi trên mai Cua Đất; cua bổ càng, người bổ búa theo."""
import sys; from cua_dat import n as c,c_,HAM as HC,SAI,SANG,sang
from cuoi import *
# mài các gai ở chỗ ngồi và chỗ đặt chân cho khớp mặt mai cong
P=c.P.copy(); t_=P[(P[:,2]>.27)&(np.hypot(P[:,0]+.03,P[:,1])<.30)]; bac=lambda X:np.stack([X[:,0]**i*X[:,1]**j for i in range(5) for j in range(5-i)],1); w_=np.ones(len(t_))
for _ in range(25): h_=np.linalg.lstsq(bac(t_)*w_[:,None],t_[:,2]*w_,rcond=None)[0]; r_=t_[:,2]-bac(t_)@h_; w_=np.where(r_>.004,.12,1.)
mat=lambda X:bac(X)@h_
mai=lambda x,y:float(mat(np.array([[x,y,0.]]))[0])
vung=np.maximum.reduce([1-em_ for em_ in [np.clip((np.hypot((P[:,0]+.02)/rx,P[:,1]/ry)-1)/.12,0,1) for rx,ry in ((.17,.185),)]]+[1-np.clip((np.hypot(P[:,0]-.075,P[:,1]-y*.215)-.075)/.02,0,1) for y in (1,-1)]); z_=mat(P); cao=P[:,2]-z_; k=(P[:,2]>.24)&(cao>.002)&(vung>0); P[k,2]-=((cao+.003)*vung)[k]
c.me.data.vertices.foreach_set('co',P.ravel()); c.me.data.update(); c.P=P; c.Ph=np.c_[P,np.ones(len(P))].astype('f4'); print('MAI',mai(0,0),mai(.07,.21))
n=nap('cuoi_mai',them=True); bua=cam(n,'bua',thang(ca(do_vat(n)),.74,.24,xoay=90),'r',10); n.nam_chat('l',.017)
CO=.78
F=np.empty(len(c.me.data.loops),'i4'); c.me.data.loops.foreach_get('vertex_index',F); F=F.reshape(-1,3); yen_=yen(n.s,c.me,P.astype(float),F,'yen',-.17,.10,.26,'than',(.045,.10,.26),ar=c.ar,NH=c.NH,U=c.U,goc=.60,day=.013,vien=(.42,.31,.17))
CHO=(-.02,0,mai(-.02,0)+.052)
Q_=Cuoi(lambda a,t:c.dat(HC[a][0](min(t,HC[a][1]))),None,c.me,n,'than',CHO,CO,giu=.6); Q_.phu=[n.me,bua,yen_]; n.ne={}
CG=[dict(b=(.10,y*.165,.315),theo=1,xoay=22*y,mu=0,kh=(.8,y,.9)) for y in (1,-1)]
HAI=lambda kh,**k:T((.2,.1,-.05),(0,0,1),kh,theo=(-.165,1),tt=1,**k)
NEN=dict(vt=(0,0,0),hong=(0,0,0),lung=(6,4,0),co=(-2,0,0),dau=(-2,-2,0),tay=[HAI((-.30,.73,-2.0)),T((.225,-.075,.155),(-.128,-.827,1.421),(-1.56,-.08,-5.5),lm=30)],chan=CG)
L=Linh(n,NEN,TD=4.); n.ne={}
def dung(t): p=L.dung(t); p['vt']=(0,0,0); p['hong']=(0,0,0); return ('dung',t,p,None)
def di(t): w=TAU*t/c_.T; p=sua(NEN,vt=(0,0,.004+.004*C(2*w)),lung=(6,7+1.5*C(2*w),0)); p['tay'][1]['p']=cong(NEN['tay'][1]['p'],(0,0,.007*C(2*w-1))); p['ao']=((0,8,0),(0,8+3*C(2*w),0)); return ('di',t,p,None)
GIO=sua(NEN,vt=(0,0,.012),lung=(12,-12,0),co=(-6,4,0),dau=(-6,8,0),tay=[HAI((1.57,.23,-.26)),T((.146,-.118,.237),(-.725,-.358,.867),(1.03,-.98,-1.42),lm=30)])
BO=sua(NEN,vt=(.01,0,.0),lung=(-14,24,0),co=(6,-8,0),dau=(8,-10,0),tay=[HAI((-1,.8,-.3)),T((.221,.041,.126),(.963,-.796,-.008),(-1,-.525,-.845),lm=30)])
GIUA=sua(NEN,lung=(-4,15,0),co=(2,-4,0),dau=(3,-6,0),tay=[HAI((-1,.8,-.3)),T((.24,-.01,.14),(.5,-.9,.6),(-1,-.4,-1),lm=30)])
def danh(t): return ('danh',t,L.moc(t,[(0,NEN),(.44,GIO),(.60,GIO),(.76,BO,'nhanh'),(1.02,BO),(1.25,GIUA),(1.55,NEN),(1.7,NEN)]),None)
L2=Linh(n,sua(NEN,chan=CHAN,vt=(0,0,-.03)),nga_tay=[T((.0,.34,-.04),(.1,.6,1),(.15,.3,-1)),T((.0,-.35,-.06),(.02,-.35,1),(.1,-.4,-1))]); n.ne={}
NAM=doi_toi(CO,-.48,-.81,58)
def nga(t):
    p1=L2.nga(2.2); p1['vt']=(0,0,0); p1['hong']=(0,-88,0); p1['aot']=0.; k=mm((t-.12)/.65); a=sua(NEN,lung=(8,-14,0),dau=(0,10,0)); g=tron(tron(NEN,a,mm(t/.12)),sua(p1,hong=(0,0,0),co=(0,10*(1-k),0)),k); g['tay'][0]['tt']=1-mm((t-.15)/.3); 'theo' in g['tay'][0] or g['tay'][0].update(theo=(-.165,1)); f=mm((t-.20)/.66); GG=NAM@M.Translation((0,0,.51))@M.Rotation(D_(-88),4,'Y')@M.Translation((0,0,-.51)); return ('nga',t,g,(f,GG,.17))
HAM=dict(dung=(dung,4.),di=(di,HC['di'][1]),danh=(danh,1.7),nga=(nga,2.0)); PHU=Q_.phu; VAT=[]; CAM={}; CHAM={}; n=Q_; s=Q_.s
MAY=dict(dung=((0,0,.42),60),di=((0,0,.42),60),danh=((.08,0,.44),58),nga=((-.28,-.38,.24),52)); XA=3.0
if __name__=='__main__': chay(__name__)
