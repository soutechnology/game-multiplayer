"""Nữ cướp: tay trái giơ đuốc cháy, tay phải cầm dao; dí đuốc tới trước để đốt."""
from duoc import *
n=nap('cuop_duoc'); g=do_vat(n); duoc=cam(n,'duoc',thang(tach(g,lambda v:v[:,1]<0),.42,.13,manh=.8),'l',10); dao_=cam(n,'dao',thang(tach(g,lambda v:v[:,1]>.2),.30,.055,manh=.8,z1=.2),'r',10)
(l1,l2),ngon=lua_duoc(n,'l',.285)
NEN=the_nen(T((.17,.19,-.02),(.10,.10,1),(-.35,.8,-.8)),T((.13,-.18,-.13),(.55,.0,1),(-.55,-.8,-.5)),td=ngon(0))
L=Linh(n,NEN,SAI=.48,TI=1.0,lac=(.02,.05),TD=4.,nga_tay=[T((.0,.32,-.02),(.1,.6,1),(.15,.3,-1)),None])
GIO=sua(NEN,vt=(-.04,0,-.03),hong=(18,-3,0),lung=(12,-6,0),co=(-12,3,0),dau=(-14,4,0),tay=[T((-.01,.23,.17),(-.5,.35,.9),(.5,.6,.0)),T((.16,-.15,-.08),(.5,.2,1),(-.4,-1,-.5))],chan=[dict(b=(-.045,.012,0),xoay=16),dict(b=(.035,-.012,0),xoay=-8)])
BO=sua(NEN,vt=(.07,-.01,-.09),hong=(-12,12,0),lung=(-12,14,0),co=(6,-6,0),dau=(8,-8,0),tay=[T((.24,.05,-.14),(1,-.12,.12),(-.5,1,-.4),lm=30),T((.06,-.21,-.13),(.6,.1,1),(-.7,-.8,-.4))],chan=[dict(b=(-.065,.02,0),xoay=24,mu=12),dict(b=(.15,-.02,0),xoay=-6)])
def boc(f):
    def g_(t): p=f(t); p['td']=ngon(t); return p
    return g_
def danh(t): p=L.moc(t,[(0,NEN),(.46,GIO),(.58,GIO),(.76,BO,'nhanh'),(1.20,BO),(1.8,NEN),(2.0,NEN)]); L.nhac(p,1,t,.50,.76); L.nhac(p,1,t,1.28,1.7); return p
mo(__name__,n,L,boc(danh),2.0,[duoc,dao_],dict(duoc=['tay_l'],dao=['tay_r']),phu=[l1,l2],nga=boc(L.nga)); HAM['di']=(boc(L.di),L.TI); HAM['dung']=(boc(L.dung),L.TD)
if __name__=='__main__': chay(__name__)
