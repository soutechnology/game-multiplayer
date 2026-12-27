"""Lăn Đá: hai tay đẩy tảng đá lăn trước mặt; lấy đà rồi xô mạnh."""
from linh import *
n=nap('lan_da'); q=ca(do_vat(n)); a=q[0]; a-=(a.max(0)+a.min(0))/2; RD=.32; a*=2*RD/np.ptp(a[:,2]); n.them_xuong('da'); da=vat(n,'da',q); n.gan(da,'da'); n.san.add('da')
X0=.52; SAI_=TAU*RD/4   # bốn chu kỳ bước thì đá lăn đúng một vòng
def da_(x,xoay): return dict(da=((x,0,RD),R(0,math.degrees(xoay))))
def tay(x,cao=.80,rong=.36,day=0):
    r=[]
    for i in (0,1):
        y=1-2*i; h=V((-math.sqrt(max(0,1-cao*cao-rong*rong)),y*rong,cao)); G=V((x,0,RD))+h*(RD*.985-.026); k=V((1,-.10*y,.45)); k=(k-h*k.dot(h)).normalized(); palm=-h; d=palm.cross(k) if i==0 else k.cross(palm)
        r.append(dict(p=tuple(G),tg=1,hn=0,d=tuple(d),k=tuple(k),kh=(-.3,.7*y,-1),nam=.16))
    return r
def the_(x,xoay,**k): p=sua(the_nen(*tay(x)),hong=(0,10,0),lung=(0,18,0),co=(0,-10,0),dau=(0,-9,0),vt=(-.02,0,-.035),td=da_(x,xoay)); p.update(k); return p
CH=[dict(b=(.055,.02,0),xoay=8),dict(b=(-.10,-.02,0),xoay=-16,mu=8)]
NEN=the_(X0,0,chan=CH)
L=Linh(n,NEN,SAI=SAI_,TI=1.1); NE_=dict(n.ne)
def dung(t):
    n.ne={}; w=TAU*t/4; p=L.dung(t); x=X0+.004*S(w); p['tay']=tay(x); p['td']=da_(x,(x-X0)/RD); return p
def di(t):
    n.ne={}; w=TAU*t/L.TI; p=L.di(t%L.TI); p['hong']=(5*S(w),12,2*C(w)); p['lung']=(-7*S(w),16,-2*C(w)); p['co']=(1*S(w),-9,0); p['dau']=(1*S(w),-9,0); x=X0+.006*C(2*w); p['td']=da_(x,t/L.TI*SAI_/RD); p['tay']=[tay(x,.80+.04*S(w))[0],tay(x,.80-.04*S(w))[1]]; return p
def danh(t):
    n.ne={}; x=dan(t,(0,X0),(.45,X0-.05),(.55,X0-.05),(.80,X0+.26),(1.05,X0+.30),(1.9,X0),(2.1,X0)); b=dan(t,(0,0),(.45,-.045),(.55,-.045),(.80,.20),(1.05,.25),(1.9,0),(2.1,0)); c=dan(t,(0,0),(.45,-6),(.55,-6),(.80,16),(1.05,12),(1.9,0),(2.1,0)); z=dan(t,(0,0),(.45,-.03),(.55,-.03),(.80,-.055),(1.05,-.04),(1.9,0),(2.1,0))
    f=dan(t,(0,0),(.52,0),(.76,1),(1.15,1),(1.7,0),(2.1,0)); p=the_(x,(x-X0)/RD,hong=(0,10+c*.5,0),lung=(0,18+c*.6,0),co=(0,-8-c*.4,0),dau=(0,-9-c*.4,0),vt=(-.02+b,0,-.035+z),chan=[dict(b=(.055+.24*f,.02,0),xoay=8),dict(b=(-.10+.03*f,-.02,0),xoay=-16,mu=8+26*f)]); L.nhac(p,0,t,.52,.76); L.nhac(p,0,t,1.15,1.7); return p
def nga(t):
    n.ne=NE_; p=L.nga(t); r=mm((t-.08)/.30); p['tay']=[(tay(X0)[i] if r<.02 else T((-.02+.17*(1-r),(1-2*i)*(.27-.14*(1-r)),-.10),(-.05,-.5*(1-2*i),1),(.15,.3*(1-2*i),-1),nam=.3)) for i in (0,1)]; x=X0+.34*mm(t/1.3); p['td']=da_(x,(x-X0)/RD); return p
mo(__name__,n,L,danh,2.1,[da],dict(da=['tay_l','tay_r']),may=dict(dung=((.22,0,.48),58),di=((.22,0,.46),56),danh=((.28,0,.46),50),nga=((-.05,0,.38),44)),nga=nga); SAI=4*SAI_; HAM['di']=(di,4*L.TI); HAM['dung']=(dung,4.)
if __name__=='__main__': chay(__name__)
