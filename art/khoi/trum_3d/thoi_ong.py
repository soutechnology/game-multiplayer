"""Thổi Ống: vác ống tre, đưa lên miệng ngắm rồi thổi."""
from linh import *
n=nap('thoi_ong'); ong=cam(n,'ong',thang(ca(do_vat(n)),.66,.115,manh=.60),'r',12,dao=1)
n.nam_chat('l',.017)
NEN=the_nen(sua(buong(1),theo=(-.085,1),tt=0),T((.13,-.16,-.13),(-.75,.25,1),(-.55,-.7,-.5)))
L=Linh(n,NEN,lac=(.09,.02),SAI=.44)
NGAM=sua(NEN,vt=(-.02,0,-.03),hong=(12,2,0),lung=(8,2,0),co=(-8,2,0),dau=(-10,3,0),tay=[T((.24,.02,.10),(-1,0,0),(.1,.6,-1),theo=(-.095,1),tt=1,don=(-22,0,0)),T((.165,.0,.115),(-1,0,0),(.6,-1,0),lm=34)],chan=[dict(b=(-.075,.012,0),xoay=24),dict(b=(.085,-.012,0),xoay=-6)])
HIT=sua(NGAM,lung=(8,-5,0),dau=(-10,-1,0),vt=(-.028,0,-.028)); THOI=sua(NGAM,lung=(8,7,0),dau=(-10,5,0),vt=(.0,0,-.036))
mieng=lambda W,TT:TT['head']+W['head']@V((.098,-.004,-.012))   # môi
def danh(t):
    p=L.moc(t,[(0,NEN),(.50,NGAM),(.68,NGAM),(.92,HIT),(1.0,THOI,'nhanh'),(1.18,NGAM),(1.38,NGAM),(1.9,NEN),(2.1,NEN)]); L.nhac(p,1,t,.12,.42); L.nhac(p,1,t,1.45,1.8); p['tay'][1]['cham']=(mieng,.115,mm((t-.15)/.35)*(1-mm((t-1.36)/.4))); return p
mo(__name__,n,L,danh,2.1,[ong],dict(ong=['tay_r','tay_l','dau']))
if __name__=='__main__': chay(__name__)
