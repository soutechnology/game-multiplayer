"""Vỏ Ốc: khiên vỏ ốc và chuỳ gai, bổ chuỳ từ trên xuống."""
from linh import *
n=nap('vo_oc'); g=do_vat(n); chuy=cam(n,'chuy',thang(tach(g,lambda v:v[:,1]>.17),.44,.09),'r',10); kh,quai=khien(n,'khien',tach(g,lambda v:v[:,1]<.17),.40)
NEN=the_nen(T((.23,.05,-.09),(.05,-.35,1),(-.25,1,-.45),nam=.9),T((.15,-.17,-.12),(.35,.0,1),(-.55,-.75,-.5)),vt=(0,0,-.03),hong=(-10,2,0),chan=[dict(b=(.055,.02,0),xoay=8),dict(b=(-.065,-.02,0),xoay=-18)])
L=Linh(n,NEN,SAI=.44,TI=1.15,lac=(.02,.04),nga_tay=[T((.13,-.06,-.10),(.1,0,1),(.3,1,-.4),nam=.9),None])
GIO=sua(NEN,vt=(-.04,-.01,-.03),hong=(-22,-3,0),lung=(-12,-8,0),co=(14,3,0),dau=(16,4,0),tay=[T((.24,.07,-.02),(.05,-.3,1),(-.2,1,-.5),nam=.9),T((-.02,-.20,.20),(-.75,.05,.75),(.5,-.6,.0))])
BO=sua(NEN,vt=(.07,.01,-.10),hong=(14,12,0),lung=(16,16,0),co=(-8,-6,0),dau=(-10,-8,0),tay=[T((.08,.22,-.12),(.3,-.4,.85),(-.6,1,-.4),nam=.9),T((.23,-.07,-.17),(1,.15,.12),(-.5,-1,-.4))],chan=[dict(b=(.17,.02,0),xoay=6),dict(b=(-.065,-.02,0),xoay=-24,mu=12)])
def danh(t): p=L.moc(t,[(0,NEN),(.48,GIO),(.62,GIO),(.80,BO,'nhanh'),(1.10,BO),(1.70,NEN),(1.9,NEN)]); L.nhac(p,0,t,.55,.80,.06); L.nhac(p,0,t,1.18,1.6); return L.rung(p,t,.80,1.2)
mo(__name__,n,L,danh,1.9,[chuy,kh],dict(chuy=['tay_r'],khien=['cang_l','tay_l']),phu=[quai])
if __name__=='__main__': chay(__name__)
