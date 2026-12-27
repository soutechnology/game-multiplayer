"""Chim trinh sát: bộ xương và cách bay. Không có lúc đứng đất: lơ lửng, bay, lượn nghiêng, rơi."""
from khop import *
LAM=os.environ.get('LAM','.'); n=Khop(LAM+'/trinh_sat.glb'); x,y,z=n.Q.T; Z3=(0,0,0); U={}; v=abs(y)
canh=np.maximum(em((v-.082)/.045)*np.maximum(em((z-.140)/.022),v>.125),em((v-.055)/.035)*(x<-.02)*em((z-.150)/.015)*(x>-.12)); k1=em((v-.17)/.08); k2=em((v-.285)/.07); chan=0*x
for j,b in enumerate('lr'):
    t=(y*(1-2*j)>0); U['canh_'+b]=canh*t*(1-k1); U['cang_'+b]=canh*t*k1*(1-k2); U['mut_'+b]=canh*t*k2
    d=n.xa((.017,.058*(1-2*j),.006)); c=1-em((d-.052)/.022); q=1-em((z-.024)/.012); U['chan_'+b]=c*(1-q); U['ban_'+b]=c*q; chan=chan+c
dau=np.maximum(em((x-.098)/.018)*em((z-.150)/.025),em((x-.127)/.010)); duoi=em((-.072-x)/.045)*(1-em((v-.040)/.012)); con=np.clip(1-canh-chan-dau-duoi,0,1)
n.them('than',None,(0,0,.16),con); n.them('dau','than',(.090,0,.185),dau); n.them('duoi','than',(-.085,0,.150),duoi*(1-canh))
for j,b in enumerate('lr'):
    yy=1-2*j; n.them('canh_'+b,'than',(.02,.088*yy,.172),U['canh_'+b]); n.them('cang_'+b,'canh_'+b,(.05,.21*yy,.180),U['cang_'+b]); n.them('mut_'+b,'cang_'+b,(.06,.32*yy,.190),U['mut_'+b]); n.them('chan_'+b,'than',(.0,.050*yy,.068),U['chan_'+b]); n.them('ban_'+b,'chan_'+b,(.0,.052*yy,.030),U['ban_'+b])
n.xong(mem=22,cung=('dau',))
CAO=.34; GX=-19   # góc cánh rũ khi nằm đất
def vo(p,a,b,c,xoan=0,quet=0):
    """a,b,c: góc nâng gốc, giữa, mút cánh (độ)."""
    for j,k in enumerate('lr'): yy=1-2*j; g=lambda q:q[j] if isinstance(q,tuple) else q; p['fk']['canh_'+k]=(Z3,(quet*yy,xoan,g(a)*yy)); p['fk']['cang_'+k]=(Z3,(quet*.7*yy,xoan*.4,g(b)*yy)); p['fk']['mut_'+k]=(Z3,(quet*.5*yy,xoan*.3,g(c)*yy))
def co_chan(p,q,du=0):
    for k in 'lr': p['fk']['chan_'+k]=(Z3,(0,62*q+du,0)); p['fk']['ban_'+k]=(Z3,(0,35*q,0))
def the_(vt,xoay): return dict(fk=dict(than=(vt,xoay)),ik={})
TD,TI,TA,TN=2.4,.8,3.2,2.2; SAI=.9
def dung(t):
    w=TAU*t/(TD/2); w2=TAU*t/TD; p=the_((.006*S(w2),.008*S(w2+1),CAO-.022*S(w)),(1.5*S(w2),-14+2*S(w),1.5*C(w2))); vo(p,8+30*C(w),-4+20*C(w-.75),-2+20*C(w-1.4),6*S(w),2); p['fk']['dau']=(Z3,(7*S(w2),12-2*S(w+.6),0)); p['fk']['duoi']=(Z3,(3*S(w2+.5),10+5*S(w-.8),0)); co_chan(p,.45,5*S(w)); return p
def di(t):
    w=TAU*t/TI; p=the_((0,0,CAO-.018*S(w)),(0,3+2*S(w),0)); vo(p,7+27*C(w),-4+19*C(w-.75),-2+19*C(w-1.4),7*S(w),7-6*max(0,S(w))); p['fk']['dau']=(Z3,(0,-3-2*S(w+.6),0)); p['fk']['duoi']=(Z3,(0,3+4*S(w-.8),0)); co_chan(p,1.,4*S(w)); return p
def luon(t):
    """Lượn nghiêng một vòng nhìn quanh: nghiêng phải rồi trái, cánh giữ căng, cuối vòng vỗ hai nhịp về chỗ cũ."""
    K=lambda *a:dan(t,*a); r=K((0,0),(.5,13),(1.1,13),(1.7,-13),(2.2,-13),(2.8,0),(3.2,0)); g=K((0,1),(.35,0),(2.45,0),(2.8,1),(3.2,1)); w=TAU*t/(TD/2); w=TAU*t/1.0667; a=dung(0); d=lambda q:g*q
    p=the_((.05*(1-g)*S(TAU*t/3.2),-.0045*r,CAO-.022*S(w)*g+.02*(1-g)),(-.9*r,-14*g+2*(1-g)+2*S(w)*g,r)); vo(p,8+d(30*C(w))+(1-g)*2,-4+d(20*C(w-.75)),-2+d(20*C(w-1.4))+(1-g)*4,d(6*S(w)),2); p['fk']['dau']=(Z3,(d(0)-1.1*r,12*g+8*(1-g),-.5*r)); p['fk']['duoi']=(Z3,(.5*r,10*g+d(5*S(w-.8)),.6*r)); co_chan(p,.45+.4*(1-g)); return p
def nga(t):
    K=lambda *a:dan(t,*a); a0=dung(0); q=K((0,0),(.10,1),(.30,.6),(.6,0),(2.2,0)); e=K((0,0),(.12,0),(.80,1),(2.2,1)); d=mm((t-.78)/.16); h=CAO+.03*q if t<.16 else max(-.052,CAO+.03-(CAO+.082)*((t-.16)/.64)**1.8) if t<.80 else -.052+.020*S(math.pi*mm((t-.80)/.22))*(t<1.02)
    r=K((0,0),(.12,-10),(.45,24),(.80,9),(.95,-2),(1.1,1),(2.2,1)); c=K((0,-14),(.12,-26),(.45,14),(.78,10),(.95,-2),(1.1,2),(2.2,2)); p=the_((0,0,h),(K((0,0),(.8,-16),(2.2,-16)),c,r))
    a=K((0,38),(.12,52),(.32,48),(.62,40),(.80,22),(.96,GX-1),(1.08,GX+3),(1.2,GX),(2.2,GX)); b=K((0,-4+20*C(-.75)),(.12,20),(.4,10),(.8,20),(1.0,-3),(2.2,-3)); m=K((0,-2+20*C(-1.4)),(.12,6),(.4,24),(.8,26),(1.04,2),(2.2,2)); vo(p,(a-.5*r*d,a+.5*r*d),b,m,8*e*(1-d),2+20*e*(1-d)+7*d)
    p['fk']['dau']=(Z3,(K((0,0),(.8,0),(1.05,16),(2.2,18)),K((0,12-2*S(.6)),(.12,-14),(.6,0),(.84,-10),(1.05,26),(2.2,24)),14*d)); p['fk']['duoi']=(Z3,(0,K((0,10+5*S(-.8)),(.4,-14),(.9,8),(2.2,4)),0)); co_chan(p,.45+.75*e); return p
HAM=dict(dung=(dung,TD),di=(di,TI),danh=(luon,TA),nga=(nga,TN))
