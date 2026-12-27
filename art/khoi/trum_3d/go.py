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
GO=dict(lua_bay=dict(toc=0,chan=0),leo_tan=dict(vai=.085,khuyu=.062,co=.07,tay=.12,ngon_=1.35,day=.40,mem=14,chan=0),vui_cat=dict(vai=.075,khuyu=.052,co=.066,tay=.11,ngon_=1.35,day=.45,mem=14))   # chỉnh riêng từng người
def go(P,U,NH,H,vai=.135,khuyu=.075,co=.06,tay=.17,dui=.085,cang=.062,lung=-.045,toc=.035,chan=1,ngon_=1.8,day=0):
    # ngon_: ngón tay còn được giữ trong bao nhiêu lần bán kính; day: dưới độ cao này không còn gì thuộc về tay
    from scipy.sparse import coo_matrix
    ix={n:i for i,n in enumerate(NH)}; U=U.astype(float).copy(); moi=[]; them=np.zeros((len(P),6)); x,y,z=P.T
    for j,b in enumerate('lr'):
        s=1-2*j; ds=[i for n,i in ix.items() if n.endswith('_'+b) and n.startswith(('upperarm','lowerarm','hand','index','middle','ring','pinky','thumb'))]; q=np.array(H['hand_'+b]); k=np.array(H['lowerarm_'+b]); dau=q+(q-k)*.55
        d=toi_duong(P,[H['upperarm_'+b],H['lowerarm_'+b],H['hand_'+b],dau],[vai,khuyu,co,tay]); giu=1-em((d-1)/.35); v=np.array(H['upperarm_'+b]); giu=giu*(1-em((v[0]-.055-x)/.025)*np.maximum(em((v[2]-.10-z)/.05),em((v[1]*s+toc-y*s)/.03))); ngon=np.array([not NH[i].startswith(('upperarm','lowerarm')) for i in ds]); bo=U[:,ds]*np.where(ngon,np.maximum(d>ngon_,z<day)[:,None],1-(giu*(z>=day))[:,None]); U[:,ds]-=bo; m=bo.sum(1)
        ch=[i for n,i in ix.items() if n.endswith('_'+b) and n.startswith(('thigh','calf','foot','ball'))]; e=np.array(H['foot_'+b]); d=toi_duong(P,[H['thigh_'+b],H['calf_'+b],H['foot_'+b],e-[0,0,.06]],[dui,cang,cang*.9,.12]); sau=em((lung-x)/.03); bo=chan*U[:,ch]*(em((d-1)/.35)*sau)[:,None]; U[:,ch]-=bo; m=m+bo.sum(1)
        t=np.clip((H['upperarm_'+b][2]-.04-z)/.50,0,1)*em((-x-.02)/.04); g=[1-em(t/.35),em(t/.35)*(1-em((t-.35)/.4)),em((t-.35)/.4)]
        U[:,ix['spine_05']]+=m*g[0]; them[:,2*j]=m*g[1]; them[:,2*j+1]=m*g[2]
    return np.c_[U,them[:,:4]],list(NH)+['ao1_l','ao2_l','ao1_r','ao2_r']
def mem_(P,F,U0,U,lan):
    """Làm mềm chỗ nối sau khi gỡ: chỉ quanh các đỉnh đã đổi trọng số, đỉnh trùng chỗ được gộp để không toác đường may."""
    from scipy.sparse import coo_matrix
    _,i,w=np.unique(np.round(P,5),axis=0,return_index=True,return_inverse=True); w=w.ravel(); f=w[F]; a=np.r_[f[:,0],f[:,1],f[:,2]]; b=np.r_[f[:,1],f[:,2],f[:,0]]; L=coo_matrix((np.ones(len(a)),(a,b)),(len(i),)*2).tocsr(); L=((L+L.T)>0).astype(float); L=L.multiply(1/np.maximum(1,np.asarray(L.sum(1)).ravel())[:,None]).tocsr()
    X=U[i].copy(); G=np.zeros((len(P),U.shape[1])); G[:,:U0.shape[1]]=U0; k=(np.abs(G-U).sum(1)>.05)[i].astype(float)
    for _ in range(4): k=np.maximum(k,L@k)
    k=np.clip(k*3,0,1)[:,None]
    for _ in range(lan): X=X+k*.5*(L@X-X)
    return (X/X.sum(1,keepdims=True))[w]
