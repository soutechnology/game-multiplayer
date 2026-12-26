"""Ốc Bùn: bò, đứng, chồm lên cắn, thụt vào vỏ."""
import sys; from khop import *; LAM=os.environ.get('LAM','.')
n=Khop(LAM+'/oc_bun.glb'); s=n.s; x,y,z=n.Q.T; N=9; X=np.linspace(-.5,.5,N)
vo=em((z-.125)/.05)*em((x+.30)/.05)*em((.315-x)/.03); mat=em((z-.115)/.04)*em((x-.345)/.03)
n.them('goc',None,(0,0,0),0*x)
for k in range(N): n.them(f'khuc_{k}','goc' if k<=4 else f'khuc_{k-1}',(X[k],0,0),np.clip(1-np.abs(x-X[k])/(X[1]-X[0]),0,1)*(1-vo)*(1-mat))
n.them('vo','goc',(0,0,.10),vo)
for j,b in enumerate('lr'): n.them('mat_'+b,'khuc_7',(.40,(.08,-.08)[j],.11),mat*((y>0) if j==0 else (y<=0)))
n.xong(mem=30,cung=('vo',))
Z3=(0,0,0); SAI=.20; TD,TI,TA,TN=4.,1.2,1.7,2.0
def song(p,w,cao,keo):
    """Sóng cơ chạy dưới chân ốc từ đuôi lên đầu."""
    for k in range(N):
        f=w-k*1.45; d=(keo*C(f),0,cao*max(0,S(f)))
        if k<=4: p['fk'][f'khuc_{k}']=(d,(0,0,0))
        else: q=w-(k-1)*1.45; p['fk'][f'khuc_{k}']=((keo*(C(f)-C(q)),0,cao*(max(0,S(f))-max(0,S(q)))),(0,0,0))
def cong(p,b,d=Z3,r=Z3): a,c=p['fk'].get(b,(Z3,Z3)); p['fk'][b]=(tuple(i+j for i,j in zip(a,d)),tuple(i+j for i,j in zip(c,r)))
def dung(t):
    w=TAU*t/TD; p=dict(fk={},ik={}); song(p,w,.003,.004); cong(p,'vo',(0,0,.006*S(2*w)),(0,1.2*S(2*w+.5),1.0*S(w))); cong(p,'khuc_6',Z3,(5*S(w),-3+1.5*S(2*w),0)); cong(p,'khuc_7',Z3,(5*S(w+.4),-2,0))
    for j,b in enumerate('lr'): cong(p,'mat_'+b,Z3,(8*S(w*2+j),8*S(w+j*2),6*C(w*2+j)))
    return p
def di(t):
    w=TAU*t/TI; p=dict(fk={},ik={}); song(p,w,.013,.020); cong(p,'vo',(.012*S(w),0,.008*S(2*w)),(0,2.2*S(w+.6),2.0*S(w))); cong(p,'khuc_6',Z3,(3*S(w),-4,0)); cong(p,'khuc_7',Z3,(3*S(w),2*S(w),0))
    for j,b in enumerate('lr'): cong(p,'mat_'+b,Z3,(0,10*S(w+j),5*C(w)))
    return p
def danh(t):
    g=dan(t,(0,0),(.45,1),(.60,1),(.72,0),(1.7,0)); c=dan(t,(0,0),(.55,0),(.70,1),(.95,.92),(1.45,0),(1.7,0)); p=dict(fk={},ik={}); song(p,0,0,0)
    cong(p,'goc',(-.05*g+.09*c,0,0)); cong(p,'vo',(-.02*g-.015*c,0,.0),(0,-6*g+7*c,0))
    for k,(a,b) in enumerate(((-9,-3),(-15,-5),(-12,3),(-6,14))): cong(p,f'khuc_{5+k}',(-.022*g+.030*c,0,.012*g*(k==0)),(0,a*g+b*c,0))
    for b in 'lr': cong(p,'mat_'+b,Z3,(0,34*g+14*c,0))
    return p
def nga(t):
    g=dan(t,(0,0),(.14,1),(.34,.4),(.6,0),(2,0)); r=dan(t,(0,0),(.25,0),(.80,1),(2,1)); d=dan(t,(0,0),(.70,0),(1.05,1.08),(1.18,.95),(1.32,1),(2,1)); p=dict(fk={},ik={}); song(p,0,0,0); cong(p,'goc',(-.03*g,0,0))
    # đầu và đuôi co vào dưới vỏ, vỏ đổ nghiêng
    for k in range(N):
        if k<=4: cong(p,f'khuc_{k}',(-X[k]*.42*r,0,-.012*r),Z3)
        else: cong(p,f'khuc_{k}',(-(X[1]-X[0])*.50*r,0,-.012*r*(k==5)),(0,(-9*g)*(k>5),0))
    cong(p,'vo',(-.01*g,.05*d,-.085*d),(0,-5*g,-17*d))
    for j,b in enumerate('lr'): cong(p,'mat_'+b,(-.02*r,0,-.055*r),(0,-20*g+50*r,0))
    return p
SANG=[phat_sang(n.me.data.materials[0],.055,.045,.8)]
def sang(a,t): return 1+.25*S(TAU*t/2) if a=='dung' else 1. if a=='di' else dan(t,(0,1),(.55,2.4),(.72,2.8),(1.2,1),(1.7,1)) if a=='danh' else dan(t,(0,1),(.14,2),(.6,.8),(1.3,0),(2,0))
HAM=dict(dung=(dung,TD),di=(di,TI),danh=(danh,TA),nga=(nga,TN)); VAT=[]; CAM={}; CHAM={}; NHOM=lambda q:'vo' if q=='vo' else 'mat' if q[:3]=='mat' else 'than'; KE={('vo','than'),('mat','than')}
MAY=dict(dung=((0,0,.20),64),di=((0,0,.20),64),danh=((.06,0,.20),58),nga=((0,0,.18),64)); XA=2.8
if __name__=='__main__':
    from soi import to; to(sys.modules['__main__'],sys.argv[1:],cao=.22,xa=2.6,cu=75)
