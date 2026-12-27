"""Cưỡi Gió: người cầm giáo ngắn ngồi trên lưng Thú gió, tay trái giữ cương; phóng theo cú vồ rồi đâm tới."""
import sys,os; LAM_=os.environ.get('LAM','/tmp/tr'); TG=os.environ.get('THU_GIO',LAM_+'/tg'); os.environ['LAM']=TG; sys.path.insert(0,TG)   # thư mục Thú gió: dong.py, khung.py của thu_3d và thu_gio.blend, w.npz
_a=sys.argv; sys.argv=['x']
import dong as G; sys.argv=_a; os.environ['LAM']=LAM_
from cuoi import *
n=nap('cuoi_gio',them=True); giao=cam(n,'giao',thang(ca(do_vat(n)),.88,.40,manh=.75),'r',12); n.nam_chat('l',.012)
CO=.70; TEN={'dung':'dung','di':'chay','danh':'vo','nga':'nga'}
def thu(a,t): t=min(t,G.T_NGA) if a=='nga' else t; return G.dat(G.HAM[TEN[a]][0](t),a=='nga',.15+1.6*mm((t-.6)/.35))
F=np.array([p.vertices[:] for p in G.me.data.polygons if len(p.vertices)==3]); yen_=yen(n.s,G.me,G.P0.astype(float),F,'yen',-.035,.125,.085,'lung',(.045,.10,.26),ar=G.ar,NH=G.NH,U=G.U_,vien=(.42,.31,.17))
Q_=Cuoi(thu,None,G.me,n,'lung',(.050,0,.450),CO,giu=.6); Q_.phu=[n.me,giao,yen_]; n.ne={}
dl,dr=Day(n.s,'cuongl',4),Day(n.s,'cuongr',4)
def cuong(D,GG,DN,f):
    h=GG@(DN['hand_l']@Q_.n.nam['l'])
    for j,d in enumerate((dl,dr)):
        y=1-2*j; a=D['dau']@V((.405,.050*y,.325)); m=D['co']@V((.300,.112*y,.395)); k=D['nguc']@V((.205,.095*y,.462)); tha=D['nguc']@V((.15,.06*y,.47)); e=h.lerp(tha,mm((f-.0)/.25)) if f>0 else h; d.dat([a,m,k,e])
Q_.DAY=cuong; Q_.phu+=[dl.o,dr.o]
CG=[dict(b=(.045,.135,.115),theo=1,xoay=14,mu=-4,kh=(1,.75,.15)),dict(b=(.045,-.135,.115),theo=1,xoay=-14,mu=-4,kh=(1,-.75,.15))]
NEN=dict(vt=(0,0,0),hong=(0,0,0),lung=(-3,4,0),co=(2,0,0),dau=(4,-2,0),tay=[T((.21,.06,-.115),(.3,-.35,1),(-.5,1,-.5)),T((.13,-.265,-.10),(.28,.12,1),(-.5,-.8,-.5))],chan=CG)
L=Linh(n,NEN,TD=G.T_DUNG); n.ne={}
def dung(t): p=L.dung(t); p['vt']=(0,0,0); p['hong']=(0,0,0); return ('dung',t,p,None)
def di(t):
    w=TAU*t/G.T_CHAY; b=C(2*w-1.0); p=sua(NEN,vt=(0,0,.012+.012*b),lung=(-3,13+3*b,0),co=(2,-6,0),dau=(4,-9-2*b,0)); p['tay'][0]['p']=cong(NEN['tay'][0]['p'],(.03,0,.03-.012*b)); p['tay'][1]=T((.10,-.26,-.10+.010*b),(.75,.10,.75),(-.6,-.8,-.4)); p['ao']=((0,20,0),(0,30+4*b,0)); return ('di',t,p,None)
THU_=sua(NEN,hong=(0,6,0),lung=(-12,8,0),co=(10,0,0),dau=(12,0,0),tay=[dict(NEN['tay'][0],p=(.20,.07,-.08)),T((-.05,-.22,.06),(1,.10,.25),(-1,-.6,.1),lm=36)])
PHONG=sua(THU_,vt=(.01,0,.03),lung=(-16,-2,0),tay=[dict(NEN['tay'][0],p=(.21,.06,-.06)),T((-.06,-.21,.12),(1,.08,.05),(-.9,-.7,.1),lm=36)])
DAM=sua(NEN,vt=(.02,0,.01),lung=(16,24,0),co=(-10,-8,0),dau=(-12,-12,0),tay=[dict(NEN['tay'][0],p=(.17,.13,-.08)),T((.22,-.19,-.06),(1,.16,-.05),(-.8,-.8,.1),lm=36)])
def danh(t): return ('danh',t,L.moc(t,[(0,NEN),(.36,THU_),(.60,PHONG),(.74,PHONG),(.90,DAM,'nhanh'),(1.10,DAM),(1.60,NEN),(1.9,NEN)]),None)
L2=Linh(n,sua(NEN,vt=(0,0,-.03),chan=CHAN)); n.ne={}
NAM=doi_toi(CO,.10,-.42,24)
def nga(t):
    p1=L2.nga(2.2); p1['vt']=(0,0,0); p1['hong']=(0,-88,0); p1['aot']=0.; k=mm((t-.12)/.65); a=L.sua if 0 else sua(NEN,lung=(-8,-14,0),dau=(0,10,0)); g=tron(tron(NEN,a,mm(t/.12)),sua(p1,hong=(0,0,0),co=(0,10*(1-k),0)),k); f=mm((t-.20)/.62); GG=NAM@M.Translation((0,0,.51))@M.Rotation(D_(-88),4,'Y')@M.Translation((0,0,-.51)); return ('nga',t,g,(f,GG,.19))
SAI=G.SAI; HAM=dict(dung=(dung,G.T_DUNG),di=(di,G.T_CHAY),danh=(danh,1.9),nga=(nga,2.0)); PHU=Q_.phu; VAT=[]; CAM={}; CHAM={}; SANG=[]; sang=lambda a,t:1.; n_=n; n=Q_; s=Q_.s
MAY=dict(dung=((0,0,.45),70),di=((0,0,.46),68),danh=((.16,0,.44),62),nga=((-.05,-.16,.30),62)); XA=3.0
if __name__=='__main__': chay(__name__)
