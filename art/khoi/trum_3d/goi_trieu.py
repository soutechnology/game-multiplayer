"""Gọi Triều: ôm tù và ốc, đưa lên miệng thổi gọi nước."""
from linh import *
n=nap('goi_trieu'); g=ca(do_vat(n)); v=g[0]; g[0]=np.c_[-v[:,0],v[:,2],v[:,1]]; oc=cam(n,'oc',thang(g,.40,.105,z0=.08,z1=.40),'r',12,dao=1); a=np.array([x.co for x in oc.data.vertices])
g0=g[0]; r2=float(np.percentile(np.linalg.norm(g0[np.abs(g0[:,2]-.075)<.012][:,:2],axis=1),60)); print('R2',r2); n.nam_chat('l',r2)
n.ne['r']=(*n.ne['r'][:2],.105)
NEN=the_nen(sua(buong(1),theo=(-.075,1),tt=0),T((.13,-.17,-.13),(-.75,.25,1),(-.55,-.7,-.5)))
L=Linh(n,NEN,SAI=.44,TI=1.2,lac=(.08,.02))
mieng=lambda W,TT:TT['head']+W['head']@MIENG
MIENG=V((.10,.0,.002))
THOI=sua(NEN,vt=(-.01,0,-.02),hong=(8,-2,0),lung=(8,-5,0),co=(-6,-4,0),dau=(-8,-8,0),tay=[T((.24,.05,.10),(-1,0,0),(.1,.7,-.8),theo=(-.075,1),tt=1,don=(-24,0,0)),T((.165,.0,.115),(-1,0,-.35),(.5,-1,-.1),lm=36)])
HIT=sua(THOI,lung=(8,-9,0),vt=(-.018,0,-.014)); MANH=sua(THOI,lung=(8,3,0),vt=(.01,0,-.03),dau=(-8,-14,0))
def danh(t):
    p=L.moc(t,[(0,NEN),(.55,THOI),(.80,HIT),(.95,MANH),(1.75,THOI),(2.35,NEN),(2.5,NEN)]); p['tay'][1]['cham']=(mieng,.105,mm((t-.18)/.36)*(1-mm((t-1.75)/.4)))
    if .95<t<1.75: e=S(math.pi*(t-.95)/.8); p['lung']=cong(p['lung'],(.5*e*S(t*40),.7*e*S(t*44),0))
    return p
mo(__name__,n,L,danh,2.5,[oc],dict(oc=['tay_r','tay_l','dau']))
if __name__=='__main__': chay(__name__)
