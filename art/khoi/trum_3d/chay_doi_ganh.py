"""Người chạy đói gánh hai thúng: đòn gánh trên vai phải, thúng trước thúng sau đung đưa; quỵ vì đói."""
from linh import *
n=nap('chay_doi_ganh'); g=do_vat(n); K=.80; YV=-.085; ZV=.835
v=g[0]; print('DON',v[np.abs(v[:,1])<.05][:,2].min(),v[:,2].max())
def phan(dk,dy):
    q=tach(g,dk); a=q[0].copy(); a[:,1]+=dy; q[0]=np.c_[a[:,1],-a[:,0],a[:,2]]*K; return q
zd=(v[np.abs(v[:,1])<.05][:,2].min()+v[:,2].max())/2; DX=.16
don=tach(g,lambda v:v[:,2]>zd-.032); a=don[0]; y=a[:,1]; a[:,1]=y+np.sign(y)*DX*np.clip(np.abs(y)/.25,0,1); cx=(a[:,0].max()+a[:,0].min())/2; don[0]=(np.c_[a[:,1],-(a[:,0]-cx),a[:,2]-zd])*K
n.them_xuong('don','thung1','thung2'); XT=[]
o1=vat(n,'don',don); n.gan(o1,'don'); T_=[]
for i,s_ in ((1,1),(2,-1)):
    q=tach(g,lambda v:(v[:,2]<zd-.024)&(s_*v[:,1]>.0)); a=q[0]; yc=(a[:,1].max()+a[:,1].min())/2; XT.append((yc+s_*DX)*K); q[0]=np.c_[a[:,1]-yc,-(a[:,0]-cx),a[:,2]-zd]*K; o=vat(n,f'thung{i}',q); n.gan(o,f'thung{i}'); T_.append(o)
print('THUNG',XT,'day',(min(float(o.data.vertices[0].co.z) for o in T_)))
VAI=V((.0,YV,ZV))
def ganh(l1=0,l2=0,ng=0,roi=0):
    """l1,l2: góc đung đưa thúng trước, sau; ng: đòn chúc đầu; đòn luôn hướng theo ngực (chỉ xoay ngang)."""
    def don_(W,TT): e=W['spine_05']@V((1,0,0)); y=math.degrees(math.atan2(e.y,e.x))*.5; return TT['spine_05']+W['spine_05']@(VAI-n.H['spine_05']),R(y,ng)
    def th(i,l): return lambda W,TT:(lambda c,r:(c+r@V((XT[i],0,0)),R(0,l)))(*don_(W,TT))
    return dict(don=don_,thung1=th(0,l1),thung2=th(1,l2))
n.nam_chat('r',.020); giu=lambda W,TT:(lambda c,r:c+r@V((.115,0,0)))(*ganh()['don'](W,TT))
PHAI=T((.13,-.09,.12),(-1,0,.0),(.2,-.5,-1),dich=(giu,1),lm=40)
NEN=the_nen(buong(1),PHAI,hong=(0,4,0),lung=(0,6,0),co=(0,0,0),dau=(6,2,0),vt=(0,0,-.015),td=ganh())
L=Linh(n,NEN,SAI=.36,TI=1.2,lac=(.07,0),TD=4.)
def dung(t): p=L.dung(t); w=TAU*t/L.TD; p['td']=ganh(2.5*S(w),2.5*S(w+.6)); return p
def di(t): p=L.di(t); w=TAU*t/L.TI; p['lung']=tuple(a*.5 for a in p['lung']); p['td']=ganh(6*S(2*w),6*S(2*w-1.2),1.2*S(2*w)); return p
QUY=sua(NEN,vt=(-.02,0,-.215),hong=(0,6,0),lung=(0,8,0),co=(0,6,0),dau=(6,8,0),tay=[T((.15,.17,-.13),(.5,.0,1),(-.3,1,-.2),nam=.4,lo=40),PHAI],chan=[dict(b=(.10,.02,0),xoay=6),dict(b=(-.20,-.01,.02),xoay=-6,mu=58)])
THO=sua(QUY,lung=(0,15,0),dau=(6,14,0))
def danh(t): p=L.moc(t,[(0,NEN),(.75,QUY),(1.15,THO),(1.55,QUY),(1.95,THO),(2.3,QUY),(3.0,NEN),(3.2,NEN)]); e=7*S(6*(t-.55))*math.exp(-max(0,t-.55)*1.1)*mm((t-.4)/.3); p['td']=ganh(e,e*.9); return p
def nga(t):
    # đòn gánh rơi xuống cạnh người
    p=L.nga(t); f=mm((t-.30)/.65); r=mm((t-.15)/.4); p['tay'][1]=sua(tron(dict(PHAI,dich=0),dict(T((-.02,-.27,-.05),(-.05,.5,1),(.15,-.3,-1)),dich=0),r)); p['tay'][1].pop('dich'); p['tay'][1]['dich']=(giu,1-r); D0=ganh(); X0=-.10; Y0=-.42; R1=K*.5
    def don_(W,TT): c,m=D0['don'](W,TT); q=c.lerp(V((X0,Y0,.49*K)),f); q.z=c.z+(.49*K-c.z)*f**1.7; return q,R(0,3*S(9*t)*(1-f))
    def th(i): return lambda W,TT:(lambda c,m:(c+m@V((XT[i],0,0)),R(0,8*S(7*t+i)*f*(1-mm((t-.9)/.6)))))(*don_(W,TT))
    p['td']=dict(don=don_,thung1=th(0),thung2=th(1)); return p
mo(__name__,n,L,danh,3.2,[o1,*T_],dict(don=['tay_r','than','dau','thung1','thung2'],thung1=['thung2'],thung2=[]),may=dict(danh=((.04,0,.46),56),dung=((0,0,.48),56),di=((0,0,.46),56),nga=((-.2,-.12,.34),46)),nga=nga); HAM['di']=(di,L.TI); HAM['dung']=(dung,L.TD); n.san|={'don','thung1','thung2'}
if __name__=='__main__': chay(__name__)
