"""Cướp: vác bao trên vai trái, tay phải dao phay chém xuống."""
from linh import *
n=nap('cuop'); g=do_vat(n); dao_=cam(n,'dao',thang(tach(g,lambda v:v[:,1]<-.1),.36,.08,xoay=90,z1=.30,manh=.8),'r',12)
q=tach(g,lambda v:v[:,1]>-.1); a=q[0]; a-=(a.max(0)+a.min(0))/2; k=.34/np.ptp(a[:,2]); a*=k; co_=a[:,2]>.34*.27; a[:,:2]-=(a[co_,:2].max(0)+a[co_,:2].min(0))/2*co_[:,None]*0
# bao nằm sau vai trái, cổ bao vắt qua vai ra trước cho tay nắm
CO_=V((.02,.125,.845)); huong_=V((.72,-.04,.62)).normalized(); z=huong_; x=V((0,0,1)).cross(z).normalized().cross(z)*-1; y=z.cross(x); mb=M((x,y,z)).transposed()
bao,ga=deo(n,'bao',q,'spine_05',M.Translation(CO_-z*.135)@mb.to_4x4(),(.135,.30,-.0))
n.nam_chat('l',.020); co_bao=lambda W,TT:TT['spine_05']+W['spine_05']@(CO_+huong_*.012-n.H['spine_05'])
TRAI=T((.02,.12,.13),(.62,.0,-.72),(.5,1,-.6),nam=.8,dich=(co_bao,1))
NEN=the_nen(TRAI,T((.15,-.18,-.12),(.40,.0,1),(-.55,-.75,-.5)),lung=(-2,6,0),dau=(4,-4,0),td=ga(0))
L=Linh(n,NEN,SAI=.48,TI=1.0,lac=(0,.04),nga_tay=[T((.14,.05,-.12),(.2,-.2,1),(-.2,1,-.3),nam=.5),None]); L.deo=ga
GIO=sua(NEN,vt=(-.04,0,-.03),hong=(-18,-2,0),lung=(-12,-4,0),co=(12,2,0),dau=(14,2,0),tay=[TRAI,T((-.02,-.20,.20),(-.75,.05,.75),(.5,-.6,.0))])
BO=sua(NEN,vt=(.07,.01,-.08),hong=(12,10,0),lung=(12,12,0),co=(-6,-4,0),dau=(-10,-6,0),tay=[TRAI,T((.24,-.05,-.15),(1,.15,.10),(-.5,-1,-.4),lm=30)],chan=[dict(b=(.16,.02,0),xoay=6),dict(b=(-.065,-.02,0),xoay=-24,mu=12)])
def danh(t): p=L.moc(t,[(0,NEN),(.42,GIO),(.54,GIO),(.70,BO,'nhanh'),(.95,BO),(1.5,NEN),(1.7,NEN)]); L.nhac(p,0,t,.46,.70); L.nhac(p,0,t,1.02,1.4); return L.rung(p,t,.70)
def nga(t): p=L.nga(t); p['tay'][0]['dich']=(co_bao,1-mm((t-.5)/.3)); return p
mo(__name__,n,L,danh,1.7,[dao_,bao],dict(dao=['tay_r'],bao=['tay_l','than','dau','bap_l']),nga=nga)
if __name__=='__main__': chay(__name__)
