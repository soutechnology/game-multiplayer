"""Người làm: gùi sau lưng, tay cầm búa đá đập xuống."""
from linh import *
n=nap('nguoi_lam'); g=do_vat(n); bua=cam(n,'bua',thang(tach(g,lambda v:v[:,1]<-.12),.40,.09,xoay=90,manh=.85),'r',12)
q=tach(g,lambda v:v[:,1]>-.12); a=q[0]; a-=(a.max(0)+a.min(0))/2; a*=.34/np.ptp(a[:,2]); sau=n.P[(np.abs(n.P[:,1])<.08)&(np.abs(n.P[:,2]-.66)<.10)][:,0].min(); gui,ga=deo(n,'gui',q,'spine_04',M.Translation((sau-float(a[:,0].max())*.86,0,.675)),(.205,.44,-.02))
NEN=the_nen(buong(1),T((.15,-.17,-.13),(.40,.02,1),(-.55,-.75,-.5)),td=ga(0))
L=Linh(n,NEN,SAI=.46,TI=1.1,lac=(.08,.04),nga_tay=[None,None])
L.deo=ga
GIO=sua(NEN,vt=(-.03,0,-.02),hong=(-16,-2,0),lung=(-12,-6,0),co=(12,4,0),dau=(12,5,0),tay=[T((.20,.12,-.08),(.4,-.3,1),(-.4,1,-.5),nam=.6),T((-.0,-.20,.18),(-.6,.05,.9),(.5,-.6,.0))])
BO=sua(NEN,vt=(.05,.01,-.11),hong=(8,14,0),lung=(12,20,0),co=(-6,-4,0),dau=(-8,-2,0),tay=[T((.12,.17,-.16),(.4,-.3,1),(-.5,1,-.4),nam=.6),T((.24,-.06,-.17),(1,.12,.05),(-.5,-1,-.4),lm=30)],chan=[dict(b=(.14,.02,0),xoay=6),dict(b=(-.065,-.02,0),xoay=-24,mu=14)])
def danh(t): p=L.moc(t,[(0,NEN),(.46,GIO),(.58,GIO),(.76,BO,'nhanh'),(1.0,BO),(1.55,NEN),(1.75,NEN)]); L.nhac(p,0,t,.50,.76); L.nhac(p,0,t,1.08,1.45); return L.rung(p,t,.76)
mo(__name__,n,L,danh,1.75,[bua,gui],dict(bua=['tay_r'],gui=['than']))
if __name__=='__main__': chay(__name__)
