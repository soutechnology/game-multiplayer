"""Uốn thử người có xương Unreal: python uon.py <tệp.glb đã mở nén> <ảnh ra>. Bốn thế: nghỉ, giơ tay, sải bước, vung; hai góc nhìn."""
import sys; from nguoi import *; from PIL import Image
f,ra=sys.argv[1:3]; n=Nguoi(f); s=n.s; print('CAO',np.ptp(n.P,axis=0).round(3),'nang>4',int((n.U>.003).sum(1).max()),'trong',int((n.U.sum(1)<.5).sum()))
from go import GO; ma=f.split('/')[-1][:-4].replace('_sua','')
if 'go' in sys.argv: n.go_ao(**dict(GO.get(ma,{})))
T=lambda p,d=(0,0,1),k=(1,0,0),kh=(-.4,1,-.8),nam=.3: dict(p=p,d=d,k=k,kh=kh,nam=nam)
g=lambda y,p,**k: T((p[0],y*p[1],p[2]),kh=(-.4,y,-.6),**k)
def P(l,r,c=((0,0),(0,0)),lung=(0,0,0),z=0,mu=0): return dict(vt=(0,0,z),hong=(0,0,0),lung=lung,co=(0,0,0),dau=(0,0,0),tay=[g(1,l),g(-1,r)],chan=[dict(b=(c[0][0],0,c[0][1])),dict(b=(c[1][0],0,c[1][1]),mu=mu)])
TH=[P((.12,.26,-.22),(.12,.26,-.22)),P((.12,.30,.22),(.20,.10,.02)),P((.20,.20,-.16),(-.12,.26,-.22),((.14,0),(-.14,0)),(12,4,0),-.03,22),P((.28,.05,.02),(.05,.26,.26),((.10,0),(-.08,0)),(-18,8,0),-.02)]
c,_=canh(s,440,560,5,(.25,.26,.2)); hs=[]
for a in (-35,150):
    for p in TH: n.dat(p,None); nhin(c,(2.6*C(D(a)),2.6*S(D(a)),1.0),(0,0,.52),75); s.render.filepath=ra+'.png'; bpy.ops.render.render(write_still=True); hs.append(Image.open(ra+'.png').convert('RGB'))
o=Image.new('RGB',(1760,1120)); [o.paste(h,(440*(i%4),560*(i//4))) for i,h in enumerate(hs)]; o.save(ra+'.jpg',quality=92)
