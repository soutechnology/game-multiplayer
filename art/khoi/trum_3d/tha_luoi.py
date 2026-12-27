"""Thả Lưới: quăng lưới tới trước rồi đâm lao."""
from linh import *
n=nap('tha_luoi'); g=do_vat(n); lao=cam(n,'lao',thang(tach(g,lambda v:v[:,1]<-.08),1.0,.50,manh=.66),'r',14)
l=tach(g,lambda v:v[:,1]>-.08); a=l[0]; dinh=a[:,2].max(); a-=np.array([*((a[a[:,2]>dinh-.05,:2].max(0)+a[a[:,2]>dinh-.05,:2].min(0))/2),dinh-.035]); a*=.62; l.append(.013); LUOI=l; LUOI[0]=np.c_[a[:,0],a[:,1],a[:,2]]
# lưới treo ở tay trái: xương riêng để luôn rủ xuống, có thể văng
n.them_xuong('luoi'); bao=n.nam_chat('l',.013); luoi_=gan_vao(n,'luoi',LUOI,'luoi',M.Identity(4))
def treo(vang=0,ngang=0): return lambda W,TT:(TT['hand_l']+W['hand_l']@(n.nam['l']-n.H['hand_l']),R(0,-vang,ngang))
NEN=the_nen(T((.13,.25,-.15),(1,-.2,.25),(-.6,.6,-.5)),T((.13,-.23,-.10),(.14,.06,1),(-.55,-.8,-.5)),hong=(-10,2,0),td=dict(luoi=treo()))
L=Linh(n,NEN,SAI=.48,TI=1.05,lac=(.03,.04))
def TD(p,t,f): p['td']=dict(luoi=treo(*f)); return p
LUI=sua(NEN,vt=(-.05,.01,-.05),hong=(18,2,0),lung=(16,4,0),co=(-14,0,0),dau=(-16,2,0),tay=[T((-.08,.31,-.06),(.6,-.5,.6),(-.7,.6,-.2)),T((.16,-.22,-.08),(.2,-.2,1),(-.5,-.8,-.5))])
QUANG=sua(NEN,vt=(.04,-.01,-.06),hong=(-16,8,0),lung=(-14,8,0),co=(12,-6,0),dau=(14,-6,0),tay=[T((.27,.08,.03),(.1,-1,.2),(-.2,.9,-.6)),T((.04,-.24,-.02),(.6,-.05,.8),(-.6,-.7,-.4))],chan=[dict(b=(.13,.012,0),xoay=6),dict(b=(-.065,-.012,0),xoay=-24,mu=10)])
CO=sua(NEN,vt=(-.03,-.01,-.06),hong=(-26,3,0),lung=(-18,2,0),co=(18,0,0),dau=(22,0,0),tay=[T((.21,.19,-.06),(.3,-1,.2),(-.3,.9,-.5)),T((-.02,-.24,-.10),(1,.10,.10),(-1,-.5,.1),lm=36)],chan=QUANG['chan'])
DAM=sua(NEN,vt=(.12,.01,-.09),hong=(14,8,0),lung=(12,10,0),co=(-10,-6,0),dau=(-12,-6,0),tay=[T((.08,.32,-.03),(.6,-.6,.5),(-.7,.7,-.3)),T((.25,-.10,-.12),(1,.05,.05),(-.8,-.7,.1),lm=36)],chan=[dict(b=(.21,.012,0),xoay=4),dict(b=(-.065,-.012,0),xoay=-24,mu=20)])
def danh(t):
    p=L.moc(t,[(0,NEN),(.36,LUI),(.60,QUANG,'nhanh'),(.72,QUANG),(1.02,CO),(1.10,CO),(1.24,DAM,'nhanh'),(1.52,DAM),(2.1,NEN),(2.3,NEN)]); L.nhac(p,0,t,.36,.60); L.nhac(p,0,t,1.10,1.26,.03); L.nhac(p,0,t,1.6,2.0)
    p['td']=dict(luoi=treo(dan(t,(0,0),(.36,-38),(.60,60),(.72,96),(.90,40),(1.05,-14),(1.3,-20),(1.6,14),(1.9,-5),(2.3,0)),dan(t,(0,0),(.36,22),(.60,14),(.8,10),(1.05,34),(1.6,28),(2.0,0),(2.3,0)))); return p
def di(t): p=L.di(t); w=TAU*t/L.TI; p['td']=dict(luoi=treo(9*S(w-.9),4*S(2*w))); return p
def nga(t): p=L.nga(t); f=mm((t-.35)/.7); p['td']=dict(luoi=treo(-88*f)); p['nen']=dict(luoi=(-NAM_,mm((t-.45)/.6))); return p
NAM_=float((LUOI[0]@np.array(R(0,88,0)).T)[:,2].min())
mo(__name__,n,L,danh,2.3,[lao,luoi_],dict(lao=['tay_r'],luoi=['tay_l']),nga=nga); HAM['di']=(di,L.TI)
if __name__=='__main__': chay(__name__)
