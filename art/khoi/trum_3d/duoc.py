"""Ngọn lửa đuốc: hai lớp lửa gắn vào xương riêng, luôn cháy ngược lên dù tay nghiêng. Dùng: f=lua_duoc(n,tay,cao); p['td']=f(giây, ngả)."""
from linh import *
def lua(n,ten,cao,ban,mau,luc):
    V_,F_=[],[]
    for j,(x,y,h,r) in enumerate(((0,0,1,1),(.45,.2,.66,.62),(-.40,.3,.72,.6),(.05,-.48,.6,.6))):
        k=len(V_); N_=9; m=10
        for i in range(N_):
            u=i/(N_-1); rr=ban*r*(S(math.pi*min(1,u*.92+.10))**.8)*(1-u)**.35*1.15; uon=.35*ban*S(2.6*u+j*1.7)
            V_+=[(x*ban+uon+rr*C(TAU*e/m),y*ban+uon*.5*C(j)+rr*S(TAU*e/m),-.012+cao*h*u) for e in range(m)]
        F_+=[(k+i*m+e,k+i*m+(e+1)%m,k+(i+1)*m+(e+1)%m,k+(i+1)*m+e) for i in range(N_-1) for e in range(m)]
    o=luoi(n,ten,V_,F_,mau); w=o.data.materials[0].node_tree.nodes['Principled BSDF']; w.inputs['Emission Color'].default_value=(*mau,1); w.inputs['Emission Strength'].default_value=luc; return o
def lua_duoc(n,b,cao,k=1.):
    """b: tay cầm đuốc; cao: chỗ nắm tới đầu đuốc. Trả hai vật lửa và hàm đặt xương."""
    n.them_xuong('lua1','lua2'); dinh=n.nam[b]+n.truc[b]*cao; l1=lua(n,'lua1',.15*k,.045*k,(1,.23,.02),1.15); l2=lua(n,'lua2',.095*k,.027*k,(1,.62,.10),1.5); n.gan(l1,'lua1'); n.gan(l2,'lua2'); h='hand_'+b
    def ngon(t,nga=0):
        f=lambda i:lambda W,TT:(TT[h]+W[h]@(dinh-n.H[h])+V((0,0,.004*i)),R(40*S(TAU*t/.5+i),9*S(TAU*t/.25+i*1.3)+nga,8*S(TAU*t/.5+1+i)))
        return dict(lua1=f(0),lua2=f(1))
    return [l1,l2],ngon
