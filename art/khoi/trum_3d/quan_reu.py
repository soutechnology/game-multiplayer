"""Quản Rêu: đi bốn chi, đứng thở, chồm lên giáng hai nắm đấm, đổ sụp."""
import sys; from khop import *; LAM=os.environ.get('LAM','.')
n=Khop(LAM+'/quan_reu.glb'); s=n.s; x,y,z=n.Q.T; Z3=(0,0,0)
TAY=[(.25,.38,0),(.25,-.38,0)]; CHAN=[(-.3,.15,0),(-.3,-.15,0)]
dau=em((x-.245)/.05)*em((z-.37)/.04); hong=em((-x-.14)/.10)*em((.52-z)/.12); chi=0*x; U={}
for j,b in enumerate('lr'):
    yy=1-2*j; d=n.xa(TAY[j]); ngoai=em((y*yy-.17)/.07); tren=ngoai*em((.70-z)/.10)*(x>-.16); a=np.maximum(np.where(d<.55,1.,1-em((d-.55)/.16)),0)*(y*yy>.12)*tren; ty=(1-em((d-.33)/.05))*(y*yy>.1); ca=(1-em((d-.52)/.07))*(y*yy>.1); U['bap_'+b]=np.maximum(a-ca,0); U['cang_'+b]=np.maximum(ca-ty,0); U['tay_'+b]=ty; chi=chi+np.maximum(a,ca)
    d=n.xa(CHAN[j]); bn=1-em((d-.19)/.04); on=1-em((d-.30)/.05); du=(1-em((d-.40)/.10))*(z<.40); U['dui_'+b]=np.maximum(du-on,0); U['ong_'+b]=np.maximum(on-bn,0); U['ban_'+b]=bn; chi=chi+np.maximum(du,on)
con=np.clip(1-chi,0,1); dau=dau*con
n.them('hong',None,(-.22,0,.34),con*(1-dau)*hong); n.them('nguc','hong',(-.10,0,.42),con*(1-dau)*(1-hong)); n.them('dau','nguc',(.27,0,.53),dau)
for j,b in enumerate('lr'):
    yy=1-2*j; n.them('bap_'+b,'nguc',(.0,.30*yy,.58),U['bap_'+b]); n.them('cang_'+b,'bap_'+b,((.06,.355*yy,.355) if j==0 else (.10,-.345,.355)),U['cang_'+b]); n.them('tay_'+b,'cang_'+b,((.15,.36,.22) if j==0 else (.18,-.36,.22)),U['tay_'+b])
    n.them('dui_'+b,'hong',(-.24,.12*yy,.33),U['dui_'+b]); n.them('ong_'+b,'dui_'+b,(-.265,.13*yy,.20),U['ong_'+b]); n.them('ban_'+b,'ong_'+b,(-.30,.13*yy,.09),U['ban_'+b])
    n.chi+=[dict(ten='tay_'+b,x=('bap_'+b,'cang_'+b,'tay_'+b),kh=(-1,.9*yy,0)),dict(ten='chan_'+b,x=('dui_'+b,'ong_'+b,'ban_'+b),kh=(1,.35*yy,0))]
n.xong(mem=45,cung=('dau',))
SAI0=.30; TD,TI,TA,TN=4.,1.3,2.2,2.2; SAI=SAI0/.62
def nen(): return dict(fk=dict(hong=(Z3,Z3),nguc=(Z3,Z3),dau=(Z3,Z3)),ik={k+b:dict(b=Z3,theo=0.,xoay=Z3) for k in('tay_','chan_') for b in 'lr'})
def dung(t):
    w=TAU*t/TD; h=S(2*w); p=nen(); p['fk']=dict(hong=((.004*S(w),.006*S(w),.004*h-.008),(0,.6*h,.8*S(w))),nguc=((0,0,.006*h),(1.5*S(w),-1.6*h,.8*S(w))),dau=(Z3,(7*S(w+.5),2.5*S(2*w+.8),1.5*C(w)))); return p
def di(t):
    w=TAU*t/TI; p=nen(); p['fk']=dict(hong=((0,.018*S(w),-.018+.010*C(2*w)),(4*S(w),1.5*S(2*w),3*S(w))),nguc=((0,0,.004*S(2*w)),(-7*S(w),2*S(2*w+1),-3*S(w))),dau=(Z3,(3*S(w),-1.5*S(2*w),1*S(w))))
    for k,f0 in (('tay_l',0),('chan_r',.07),('tay_r',.5),('chan_l',.57)):
        f=(t/TI+f0)%1; D_=.62; ta=k[0]=='t'; sa=SAI0
        if f<D_: q=f/D_; X,Zc,mu=sa*(.5-q),0,(10*max(0,(q-.75)/.25) if not ta else 0)
        else: q=(f-D_)/(1-D_); X,Zc=sa*(-.5+mm(q)),(.10 if ta else .07)*S(math.pi*q)**.9; mu=(24 if ta else 14)*S(math.pi*q)*(1-q)*1.3
        p['ik'][k]=dict(b=(X-(.02 if ta else -.02),0,Zc),theo=0.,xoay=(0,mu,0))
    return p
def danh(t):
    K=lambda *a: dan(t,*a); g=K((0,0),(.55,1),(.72,1),(.88,0),(2.2,0)); c=K((0,0),(.72,0),(.88,1),(1.20,1),(1.75,0),(2.2,0)); r=0 if t<.88 else math.exp(-(t-.88)*8)*S((t-.88)*44); p=nen()
    p['fk']=dict(hong=((-.05*g+.07*c,0,.01*g-.035*c),(0,-24*g+6*c,0)),nguc=((0,0,.02*g),(0,-20*g+10*c+1.5*r,0)),dau=(Z3,(0,22*g-14*c+4*r,0)))
    z=K((0,0),(.18,.10),(.55,.66),(.72,.66),(.86,.02),(.90,0),(2.2,0)); xh=K((0,0),(.18,.03),(.55,-.20),(.72,-.22),(.80,.12),(.88,.17),(1.25,.17),(1.55,.09),(1.8,0),(2.2,0)); lift=.05*S(math.pi*max(0,min(1,(t-1.28)/.5))); xo=K((0,0),(.18,-25),(.55,-150),(.72,-155),(.80,-60),(.88,0),(2.2,0)); yv=K((0,0),(.25,.10),(.55,.05),(.72,.04),(.88,-.03),(1.25,-.03),(1.8,0),(2.2,0))
    for j,b in enumerate('lr'): yy=1-2*j; p['ik']['tay_'+b]=dict(b=(xh,yv*yy,z+lift),theo=0.,xoay=(0,xo,0),kh=(-.75+.55*g,(1+.4*g)*yy,.15*g+.35*c)); p['ik']['chan_'+b]=dict(b=Z3,theo=0.,xoay=Z3)
    return p
def nga(t):
    K=lambda *a: dan(t,*a); h=K((0,0),(.16,1),(.5,.4),(.8,0),(2.2,0)); d=K((0,0),(.25,0),(.62,.45),(.78,.50),(1.10,1),(1.18,.94),(1.28,1),(2.2,1)); e=K((0,0),(.40,0),(1.12,1),(2.2,1)); p=nen()
    p['fk']=dict(hong=((-.03*h+.03*d,0,-.145*d),(0,-9*h+2*d,9*e)),nguc=((0,0,0),(6*e,-7*h+7*d,7*e)),dau=(Z3,(-10*e,-14*h+13*e,9*e)))
    for j,b in enumerate('lr'):
        yy=1-2*j; q=mm((t-(.30 if j else .48))/.45); p['ik']['tay_'+b]=dict(b=(.12*q,.14*yy*q,.03*S(math.pi*q)),theo=0.,xoay=(18*yy*q,0,0),kh=(-.7,(.5+1.3*q)*yy,.7*q)); q=mm((t-.62)/.45); p['ik']['chan_'+b]=dict(b=(-.08*q,.11*yy*q,.02*S(math.pi*q)),theo=0.,xoay=(25*yy*q,0,0),kh=(1,(.35+1.2*q)*yy,0))
    return p
SANG=[phat_sang(n.me.data.materials[0],.48,.07,1.)]
def sang(a,t): return 1+.25*S(TAU*t/2) if a=='dung' else 1. if a=='di' else dan(t,(0,1),(.6,2.6),(.88,3.2),(1.3,1),(2.2,1)) if a=='danh' else dan(t,(0,1),(.16,2.2),(.7,.8),(1.5,0),(2.2,0))
HAM=dict(dung=(dung,TD),di=(di,TI),danh=(danh,TA),nga=(nga,TN)); VAT=[]; CAM={}; CHAM={}; NHOM=lambda q:'than' if q in('hong','nguc') else q
KE={('than','dau')}|{(a+b,c+b) for b in 'lr' for a,c in (('bap_','cang_'),('cang_','tay_'),('dui_','ong_'),('ong_','ban_'))}|{('than',a+b) for a in('bap_','dui_') for b in 'lr'}
MAY=dict(dung=((0,0,.43),62),di=((0,0,.43),60),danh=((.03,0,.52),52),nga=((.03,0,.36),58)); XA=3.1
if __name__=='__main__':
    from soi import to; to(sys.modules['__main__'],sys.argv[1:],cao=.45,xa=3.2,cu=62)
