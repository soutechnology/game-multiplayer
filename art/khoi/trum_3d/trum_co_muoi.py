"""Cò Muối: đứng nhịp cánh, bay, nhảy lên mổ, gục xuống xoè cánh."""
import sys; from khop import *; LAM=os.environ.get('LAM','.')
n=Khop(LAM+'/trum_co_muoi.glb'); s=n.s; x,y,z=n.Q.T; Z3=(0,0,0); U={}
CHAN=[(-.03,.06,.005),(-.03,-.06,.005)]
canh=0*x; chan=0*x
for j,b in enumerate('lr'):
    yy=1-2*j; v=y*yy; c=em((v-.075-.25*np.maximum(0,.30-z))/.055)*em((z-.215)/.04); k1=em((v-.225)/.07); k2=em((v-.345)/.06); U['canh_'+b]=c*(1-k1); U['cang_'+b]=c*k1*(1-k2); U['mut_'+b]=c*k2; canh=canh+c
    d=n.xa(CHAN[j]); bn=1-em((z-.035)/.03); on=1-em((z-.095)/.03); du=(1-em((d-.150)/.05))*(v>.012); U['dui_'+b]=np.maximum(du-on*du,0); U['ong_'+b]=np.maximum(on-bn,0)*du; U['ban_'+b]=bn*du; chan=chan+du
con=np.clip(1-canh-chan,0,1); dau=np.maximum(em((z-.435)/.04),em((x-.068)/.012)*(z>.335)*(abs(y)<.04)); co=em((z-.345)/.055)*(x>-.07)
n.them('than',None,(-.04,0,.26),con*(1-dau)*(1-co)); n.them('co','than',(-.005,0,.36),con*(1-dau)*co); n.them('dau','co',(.02,0,.455),con*dau)
for j,b in enumerate('lr'):
    yy=1-2*j; n.them('canh_'+b,'than',(-.045,.085*yy,.335),U['canh_'+b]); n.them('cang_'+b,'canh_'+b,(-.03,.26*yy,.375),U['cang_'+b]); n.them('mut_'+b,'cang_'+b,(-.02,.375*yy,.39),U['mut_'+b])
    n.them('dui_'+b,'than',(-.05,.047*yy,.185),U['dui_'+b]); n.them('ong_'+b,'dui_'+b,(-.056,.047*yy,.110),U['ong_'+b]); n.them('ban_'+b,'ong_'+b,(-.05,.052*yy,.040),U['ban_'+b])
    n.chi.append(dict(ten='chan_'+b,x=('dui_'+b,'ong_'+b,'ban_'+b),kh=(-1,.1*yy,0)))
n.xong(mem=30,cung=('dau',))
TD,TI,TA,TN=3.2,1.0,2.2,2.2; SAI=.55
def canh_(p,a,b,c,quet=0,xoan=0):
    """a, b, c: góc nâng gốc, giữa, mút cánh; quet: quạt ra sau; xoan: chúi mép trước."""
    for j,k in enumerate('lr'): yy=1-2*j; p['fk']['canh_'+k]=(Z3,(quet*yy,xoan,a*yy)); p['fk']['cang_'+k]=(Z3,(quet*.8*yy,xoan*.4,b*yy)); p['fk']['mut_'+k]=(Z3,(quet*.5*yy,xoan*.3,c*yy))
def nen(): return dict(fk={},ik={'chan_'+b:dict(b=Z3,theo=0.,xoay=Z3) for b in 'lr'})
def chan_bay(p,m,du=0):
    """m: 0 đứng đất, 1 chân duỗi ra sau theo thân."""
    for j,b in enumerate('lr'): p['ik']['chan_'+b]=dict(b=(-.075*m,.0,.045*m+du*(1-2*j)),theo=m,xoay=(0,62*m,0))
def dung(t):
    w=TAU*t/TD; p=nen(); h=S(2*w); p['fk'].update(than=((.004*S(w),.004*S(w),.003*h-.008),(0,1.2*h,1*S(w))),co=(Z3,(6*S(w+.4),-3*S(2*w+.5),0)),dau=(Z3,(14*S(w+.2),4*S(2*w+1.2),4*C(w)))); canh_(p,-6+7*S(2*w-.3),-6+6*S(2*w-.9),-4+7*S(2*w-1.5),5+3*S(w)); return p
def di(t):
    w=TAU*t/TI; p=nen(); u=C(w); p['fk'].update(than=((0,0,.20-.028*S(w)),(0,24+2.5*S(w),0)),co=(Z3,(0,2-3*S(w+.4),0)),dau=(Z3,(0,-22+2*S(w+.8),0)))
    canh_(p,6+36*C(w),-4+24*C(w-.75),-2+22*C(w-1.4),6-8*max(0,S(w)),7*S(w)); chan_bay(p,1.,.004*S(w)); return p
def danh(t):
    K=lambda *a: dan(t,*a); l=K((0,0),(.18,0),(.50,.15),(.70,.17),(.86,.03),(.95,0),(2.2,0)); g=K((0,0),(.18,.15),(.55,1),(.70,1),(.84,0),(2.2,0)); c=K((0,0),(.70,0),(.84,1),(1.12,1),(1.6,0),(2.2,0)); u=K((0,0),(.12,1),(.24,0),(.86,0),(.98,.9),(1.2,.7),(1.7,0),(2.2,0)); p=nen()
    tr=K((0,0),(.50,-.03),(.70,-.02),(.88,.13),(1.15,.13),(1.7,0),(2.2,0))
    p['fk'].update(than=((tr,0,l-.030*u-.004),(0,-20*g+27*c+6*u*(1-c),0)),co=(Z3,(0,-16*g+34*c,0)),dau=(Z3,(0,20*g-16*c,0)))
    a=K((0,0),(.18,38),(.34,-32),(.52,42),(.70,48),(.86,-12),(1.12,8),(1.45,16),(1.8,-4),(2.2,0)); b=K((0,0),(.22,20),(.38,-22),(.56,24),(.72,26),(.90,-14),(1.2,4),(1.5,10),(2.2,0)); canh_(p,a,b*.9,b,6*g-6*c,0)
    m=min(1,l/.10)*.55; tc=tr if t<.86 else .10*K((0,1),(1.15,1),(1.7,0),(2.2,0)); lift=.03*S(math.pi*max(0,min(1,(t-1.18)/.5)))
    for j,k in enumerate('lr'): p['ik']['chan_'+k]=dict(b=(tc+(.05*c-.03*g)*(l>.001),0,l*.92+lift),theo=0.,xoay=(0,40*m*(1-c)-10*c*(l>.001),0))
    return p
def nga(t):
    K=lambda *a: dan(t,*a); h=K((0,0),(.15,1),(.45,.5),(.8,0),(2.2,0)); d=K((0,0),(.28,0),(.80,1),(.92,.95),(1.02,1),(2.2,1)); e=K((0,0),(.45,0),(1.12,1),(1.22,.95),(1.32,1),(2.2,1)); p=nen()
    p['fk'].update(than=((-.02*h+.03*d,0,-.128*d),(0,-14*h+12*d,5*d)),co=(Z3,(10*e,-18*h+52*e,0)),dau=(Z3,(14*e,-10*h+16*e,14*e)))
    a=30*h-28*d; b=18*h-9*d; canh_(p,a,b,14*h-2*e,6*d,0)
    for j,k in enumerate('lr'): yy=1-2*j; p['ik']['chan_'+k]=dict(b=(.02*d,.025*yy*d,0),theo=0.,xoay=(12*yy*d,0,0),kh=(-1,.9*d*yy,0))
    return p
def sang(a,t): return 1.
SANG=[]; HAM=dict(dung=(dung,TD),di=(di,TI),danh=(danh,TA),nga=(nga,TN)); VAT=[]; CAM={}; CHAM={}; NHOM=lambda q:'than' if q in('than','co') else q
KE={('than','dau')}|{(a+b,c+b) for b in 'lr' for a,c in (('canh_','cang_'),('cang_','mut_'),('dui_','ong_'),('ong_','ban_'))}|{('than',a+b) for a in('canh_','dui_') for b in 'lr'}
MAY=dict(dung=((0,0,.33),62),di=((0,0,.40),56),danh=((.04,0,.36),56),nga=((.04,0,.24),60)); XA=2.4
if __name__=='__main__':
    from soi import to; to(sys.modules['__main__'],sys.argv[1:],cao=.35,xa=2.4,cu=60)
