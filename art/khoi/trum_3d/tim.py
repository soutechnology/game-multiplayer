"""Tìm thế sạch gần nhất: python tim.py <g1|g2|nam> <hạt giống>"""
import sys,os,random; che=sys.argv[1]; HAT=int(sys.argv[2]); sys.argv=['tim','dung','2']
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'xuyen.py')).read().split("f,TG=B.HAM[a]")[0].replace("mo,a,k=sys.argv[1],sys.argv[2],int(sys.argv[3]); sys.argv=[mo]","mo='canh_nut'; sys.argv=[mo]"); exec(src)
can={x for x in ('cang_r','bap_r','tay_r','giao','than','dui_r','chan_r','dau')}; cap=[c for c in cap if set(c)<=can]; NF={k:v for k,v in NF.items() if k in can}
if che=='nam': base=dict(tay=[0,B.NGA_R]); lay=[.6,.67,.73,.8,.95,1.34,2.2]; cham=.05
else: A_,B_=(B.GIO,B.DAM) if che=='g1' else (B.DAM,B.NEN); base=tron(A_,B_,.5 if che=='g1' else .3); lay=[base]+([tron(A_,base,.5),tron(base,B_,.4)] if che=='g2' else []); cham=None
def diem(tay):
    tg=0
    if che=='nam': B.NGA_R=tay
    for q in lay:
        lan=che=='nam'; tt=q; q=B.nga(q) if lan else B.sua(q)
        if not lan: q['tay'][1]=tay
        r,z=cay(n.dat(q,cham)); tg+=sum(max(0,len(r[a].overlap(r[b]))-nen[(a,b)]-5) for a,b in cap)+max(0,-z['giao']-.008)*4000
        if lan and tt>1.2: tg+=sum(max(0,z[x]-m_)*3000 for x,m_ in (('giao',.012),('cang_r',.03),('tay_r',.03)))
    return tg
import time; T0=time.time(); rd=random.Random(int(sys.argv[-1]) if 0 else HAT); g=base['tay'][1]; tot=(diem(g),0,g); print('đầu',tot[0]); 
while time.time()-T0<75 and tot[0]>0:
    s_=rd.choice((.3,.6,1)); t={**tot[2]}
    t['p']=tuple(x+rd.gauss(0,.05*s_) for x in t['p'])
    for k_ in ('k','kh')+(('d',) if che=='nam' else ()): v=V(t[k_]).normalized(); t[k_]=tuple(round(x+rd.gauss(0,.35*s_),2) for x in v)
    d=diem(t)
    if d<tot[0]: tot=(d,0,t); print(round(d),{k_:tuple(round(x,3) for x in t[k_]) for k_ in ('p','d','k','kh') if k_ in t},t.get('tw'),flush=True)
