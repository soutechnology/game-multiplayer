import sys,os; mo,ten,dc=sys.argv[1],sys.argv[2],eval(sys.argv[3]); zc=float(sys.argv[4]); sys.argv=['x']; import importlib; B=importlib.import_module(mo); from nguoi import *
n=B.Q_.n; P0=getattr(B,ten); import copy; rd=np.random.default_rng(int(os.environ.get("HAT","1"))); ch=n.nam['r']
z0,z1=-.24,.50
def diem(p):
    n.hut={}; W,T=n.the(p); c=0
    for b,(f,l,v) in n.cotay.items(): c+=max(0,f-8)*.3+max(0,abs(l)-22)*.15+max(0,abs(v)-88)*.05
    c+=sum(max(0,h-.003)*300 for h in n.hut.values()); G=T['hand_r']+W['hand_r']@(n.nam['r']-n.H['hand_r']); d=W['hand_r']@n.truc['r']
    from mathutils.geometry import intersect_line_line
    ong=n.ong_than.__func__
    ne=n.ne; n.ne={'r':(z0,z1,.035)}; q=n.ne_than('r',G,d,n.ong_than(W,T)); n.ne=ne; c+=q.length*60; A=G+d*z0; h=G+d*z1; c+=max(0,T['pelvis'].z+zc-A.z)*60+max(0,T['pelvis'].z+float(os.environ.get('DAU','-9'))-h.z)*60+max(0,h.z-T['pelvis'].z-float(os.environ.get('TRAN','9')))*60
    k=T['head']+V((.02,0,.08)); u=max(z0,min(z1,(k-G).dot(d))); c+=max(0,(.15 if u<.3 else .24)-(G+d*u-k).length)*60
    for q_,r_ in ((k,.155),(T['spine_05'],.20),(T['spine_04'],.20),(T['neck_02'],.12)):
        for u in np.linspace(z0,.25,8): c+=max(0,r_-(G+d*u-q_).length)*40
    return c,G,d
def dungp(x):
    x=x.copy()
    if os.environ.get('KH'): x[[6,9]]=np.clip(x[[6,9]],-1,.2); x[7]=np.clip(x[7],-1.5,-.3); x[10]=np.clip(x[10],.3,1.5); x[[8,11]]=np.clip(x[[8,11]],-1.5,.2)
    p=copy.deepcopy(P0); p['lung']=(p['lung'][0],float(os.environ.get('LU',p['lung'][1])),0); r=p['tay'][1]; r['p']=tuple(x[:3]); r['d']=tuple(x[3:6]); r['kh']=tuple(x[6:9]); p['tay'][0]['kh']=tuple(x[9:12]); return p
r=P0['tay'][1]; x0=np.array([*r['p'],*r['d'],*r['kh'],*P0['tay'][0]['kh']],float); d0=np.array(r['d'],float); d0/=np.linalg.norm(d0)
f=lambda x: diem(dungp(x))[0]+dc[0]*np.linalg.norm(x[:3]-x0[:3])+dc[1]*(1-float(x[3:6]@d0/np.linalg.norm(x[3:6])))
b=x0; fb=f(b); print('dau',fb,n.cotay,n.hut)
for i in range(700):
    s=.5*(1-i/700)+.05; x=b+rd.normal(size=12)*np.array([.12]*3+[.4]*3+[1.2]*6)*s; v=f(x)
    if v<fb: b,fb=x,v
f(b); print('CUOI',fb,np.round(b,3).tolist(),{k:tuple(round(q) for q in v) for k,v in n.cotay.items()},n.hut)
