"""Người mẹ chạy đói: ôm áo choàng, bước nặng nhọc; quỵ xuống xin ăn."""
from linh import *
n=nap('chay_doi_me')
OM=[T((.135,.03,-.13),(.5,.2,1),(-.3,1,-.6),nam=.45,lo=35),T((.15,-.04,-.10),(.5,-.2,1),(-.3,-1,-.6),nam=.45,lo=35)]
NEN=the_nen(*OM,hong=(-2,6,0),lung=(0,12,0),co=(0,4,0),dau=(0,2,0),vt=(0,0,-.02))
L=Linh(n,NEN,SAI=.34,TI=1.35,lac=(0,0),TD=4.5)
QUY=sua(NEN,vt=(-.03,0,-.245),hong=(0,6,0),lung=(0,10,0),co=(0,0,0),dau=(0,-6,0),chan=[dict(b=(.10,.02,0),xoay=6),dict(b=(-.20,-.01,.02),xoay=-6,mu=58)])
XIN=sua(QUY,lung=(0,4,0),dau=(0,-16,0),tay=[T((.24,.07,-.05),(.3,.6,.6),(-.2,.8,-1),nam=.15,lo=-60),T((.24,-.07,-.05),(.3,-.6,.6),(-.2,-.8,-1),nam=.15,lo=-60)])
CUI=sua(QUY,lung=(0,24,0),co=(0,10,0),dau=(0,8,0))
def danh(t): p=L.moc(t,[(0,NEN),(.75,QUY),(1.25,XIN),(1.9,XIN),(2.4,CUI),(2.8,QUY),(3.5,NEN),(3.6,NEN)]); return p
mo(__name__,n,L,danh,3.6,[],{},may=dict(danh=((.04,0,.46),64)))
if __name__=='__main__': chay(__name__)
