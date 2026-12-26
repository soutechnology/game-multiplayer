import sys; from nguoi import *; from PIL import Image
n=Nguoi(sys.argv[1]); c,_=canh(n.s,900,600,8,(.25,.26,.2)); hs=[]
for a in (0,-60,60,180): nhin(c,(1.0*C(D(a)),1.0*S(D(a)),1.15),(0,0,.93),75); n.s.render.filepath=sys.argv[2]+'.png'; bpy.ops.render.render(write_still=True); hs.append(Image.open(sys.argv[2]+'.png').convert('RGB'))
o=Image.new('RGB',(1800,1200)); [o.paste(h,(900*(i%2),600*(i//2))) for i,h in enumerate(hs)]; o.save(sys.argv[2]+'.jpg')
