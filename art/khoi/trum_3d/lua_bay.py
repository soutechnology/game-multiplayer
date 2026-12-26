"""Lùa Bầy: chống gậy, vung gậy quật xuống."""
from linh import *
n=nap('lua_bay'); gay=cam(n,'gay',thang(ca(do_vat(n)),1.02,.56,manh=.62),'r',12)
n.nam_chat('l',.016)
NEN=the_nen(sua(buong(1),theo=(-.16,1),tt=0),T((.17,-.17,-.05),(.12,.02,1),(-.5,-.8,-.6)))
L=Linh(n,NEN,SAI=.50,TI=1.05,lac=(.09,.03))
GIO=sua(NEN,vt=(-.04,0,-.03),hong=(-16,-4,0),lung=(-10,-8,0),co=(12,4,0),dau=(12,5,0),tay=[T((.14,.0,.06),(0,0,1),(-.6,.6,-.7),theo=(-.16,1),tt=1),T((.07,-.12,.20),(-.55,.10,.8),(.5,-.6,-.1),lm=30)])
QUAT=sua(NEN,vt=(.06,0,-.08),hong=(8,12,0),lung=(8,14,0),co=(-6,-8,0),dau=(-6,-10,0),tay=[T((.12,.05,-.2),(0,0,1),(-.3,1,.1),theo=(-.16,1),tt=1),T((.24,-.07,-.12),(1,.10,.12),(-1,-.6,-.4),lm=34)],chan=[dict(b=(.15,.012,0),xoay=6),dict(b=(-.06,-.012,0),xoay=-24,mu=12)])
def danh(t): p=L.moc(t,[(0,NEN),(.50,GIO),(.62,GIO),(.80,QUAT,'nhanh'),(1.10,QUAT),(1.75,NEN),(1.95,NEN)]); L.nhac(p,0,t,.58,.80); L.nhac(p,0,t,1.2,1.65); return L.rung(p,t,.80)
mo(__name__,n,L,danh,1.95,[gay],dict(gay=['tay_r','tay_l']))
if __name__=='__main__': chay(__name__)
