"""Tờ soi nhanh: to(mô-đun, [động tác, số khung, góc])."""
from nguoi import *; from PIL import Image
def to(B,doi,cao=.28,xa=2.9,cu=70):
    s=B.s; a,k=doi[0],int(doi[1]); gs=[float(x) for x in doi[2:]] or [-40]; f,T=B.HAM[a]; c,_=canh(s,420,320,4,(.25,.26,.2)); hs=[]; F=f'{os.environ.get("LAM",".")}/v/s_{a}'
    for g in gs:
        for i in range(k): B.n.dat(f(T*i/(k if a in('dung','di') else k-1)),B.CHAM.get(a)); [setattr(x,'default_value',B.sang(a,T*i/(k if a in('dung','di') else k-1))) for x in B.SANG]; G=D(g); nhin(c,(xa*C(G),xa*S(G),1.25),(0,0,cao),cu); s.render.filepath=F+'.png'; bpy.ops.render.render(write_still=True); hs.append(Image.open(F+'.png').convert('RGB'))
    o=Image.new('RGB',(420*k,320*len(gs))); [o.paste(h,(420*(i%k),320*(i//k))) for i,h in enumerate(hs)]; o.save(F+'.jpg'); print('THIEU',{k:[round(a) for a in v] for k,v in getattr(B.n,'cotay',{}).items()},*[(k,round(getattr(B.n,k,0),3)) for k in ('thieu','van','be')])
