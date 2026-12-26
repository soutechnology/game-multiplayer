"""Gỡ trọng số sai của người do Tripo gắn xương: áo choàng, tóc bị dính vào cánh tay → trả về lưng và xương áo riêng.
mat_na(P,U,NH,H) trả về trọng số mới + tên xương mới; H là vị trí khớp."""
import numpy as np
em=lambda a: np.clip(a,0,1)**2*(3-2*np.clip(a,0,1))
def toi_duong(P,D_,R_):
    """Khoảng cách tới đường gấp khúc chia cho bán kính nội suy dọc đường."""
    r=np.full(len(P),9.)
    for (a,b,ra,rb) in zip(D_[:-1],D_[1:],R_[:-1],R_[1:]):
        a=np.array(a);b=np.array(b); q=b-a; t=np.clip((P-a)@q/(q@q),0,1); r=np.minimum(r,np.linalg.norm(P-a-t[:,None]*q,axis=1)/(ra+(rb-ra)*t))
    return r
GO=dict(lua_bay=dict(toc=0,chan=0))   # chỉnh riêng từng người
def go(P,U,NH,H,vai=.135,khuyu=.075,co=.06,tay=.17,dui=.085,cang=.062,lung=-.045,toc=.035,chan=1):
    from scipy.sparse import coo_matrix
    ix={n:i for i,n in enumerate(NH)}; U=U.astype(float).copy(); moi=[]; them=np.zeros((len(P),6)); x,y,z=P.T
    for j,b in enumerate('lr'):
        s=1-2*j; ds=[i for n,i in ix.items() if n.endswith('_'+b) and n.startswith(('upperarm','lowerarm','hand','index','middle','ring','pinky','thumb'))]; q=np.array(H['hand_'+b]); k=np.array(H['lowerarm_'+b]); dau=q+(q-k)*.55
        d=toi_duong(P,[H['upperarm_'+b],H['lowerarm_'+b],H['hand_'+b],dau],[vai,khuyu,co,tay]); giu=1-em((d-1)/.35); v=np.array(H['upperarm_'+b]); giu=giu*(1-em((v[0]-.055-x)/.025)*np.maximum(em((v[2]-.10-z)/.05),em((v[1]*s+toc-y*s)/.03))); ngon=np.array([not NH[i].startswith(('upperarm','lowerarm')) for i in ds]); bo=U[:,ds]*np.where(ngon,(d>1.8)[:,None],1-giu[:,None]); U[:,ds]-=bo; m=bo.sum(1)
        ch=[i for n,i in ix.items() if n.endswith('_'+b) and n.startswith(('thigh','calf','foot','ball'))]; e=np.array(H['foot_'+b]); d=toi_duong(P,[H['thigh_'+b],H['calf_'+b],H['foot_'+b],e-[0,0,.06]],[dui,cang,cang*.9,.12]); sau=em((lung-x)/.03); bo=chan*U[:,ch]*(em((d-1)/.35)*sau)[:,None]; U[:,ch]-=bo; m=m+bo.sum(1)
        t=np.clip((H['upperarm_'+b][2]-.04-z)/.50,0,1)*em((-x-.02)/.04); g=[1-em(t/.35),em(t/.35)*(1-em((t-.35)/.4)),em((t-.35)/.4)]
        U[:,ix['spine_05']]+=m*g[0]; them[:,2*j]=m*g[1]; them[:,2*j+1]=m*g[2]
    return np.c_[U,them[:,:4]],list(NH)+['ao1_l','ao2_l','ao1_r','ao2_r']
