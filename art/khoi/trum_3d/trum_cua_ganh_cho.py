"""Cua Gánh Chợ: đi, đứng, bổ càng, gục."""
import sys; from cua import *
LAM=os.environ.get('LAM','.')
CHAN=[(.207,.35,0),(.049,.451,.013),(-.142,.485,.032),(-.397,.252,.001),(.206,-.372,0),(.05,-.459,.014),(-.144,-.482,.032),(-.397,-.257,.001)]
n=Cua(LAM+'/trum_cua_ganh_cho.glb',CHAN,[((.422,.066,.074),(.399,.147,.033)),((.426,-.052,.067),(.402,-.133,.025))]); s=n.s
c_=CuDong(sai=.17,t_di=.8); c_.lui=.03; c_.mui=n.mui; c_.ha,c_.cui,c_.xoe,c_.roi,c_.roi2=.070,2,.085,4,3; SAI=c_.SAI*3; SANG=[phat_sang(n.me.data.materials[0],.045,.05,.9)]; VAT=[]; CAM={}; CHAM={}; sang=lambda a,t: 1+.25*S(TAU*t/2) if a=='dung' else 1. if a=='di' else dan(t,(0,1),(.62,2.2),(.76,3),(1.2,1),(1.7,1)) if a=='danh' else dan(t,(0,1),(.12,2.2),(.5,.9),(1.4,0),(2,0))
MAY=dict(dung=((0,0,.22),62),di=((0,0,.22),62),danh=((.06,0,.20),58),nga=((0,0,.18),60)); XA=2.6
HAM=dict(dung=(c_.dung,4.),di=(c_.di,2.4),danh=(c_.danh,1.7),nga=(c_.nga,2.)); NHOM=lambda x:x
KE={('than',x) for x in n.ten}|{(f'dui_{j}',f'ong_{j}') for j in range(8)}|{(f'vai_{j}',f'cang_{j}') for j in (0,1)}|{(f'cang_{j}',f'ngon_{j}') for j in (0,1)}|{(f'dui_{a}',f'dui_{b}') for a in range(8) for b in range(8)}|{(f'vai_{j}',f'dui_{i}') for j in (0,1) for i in range(8)}
if __name__=='__main__':
    from soi import to; to(sys.modules['__main__'],sys.argv[1:])
