import sys,importlib; m,a,t,*g=sys.argv[1:]; sys.argv=[m]; B=importlib.import_module(m); from nguoi import *; from PIL import Image
s=B.s; c,_=canh(s,700,700,8,(.25,.26,.2)); B.n.dat(B.HAM[a][0](float(t)),None); hs=[]
for x in g: x=D(float(x)); nhin(c,(2.4*C(x),2.4*S(x),1.0),(0,-.1,.68),75); s.render.filepath='v/ga.png'; bpy.ops.render.render(write_still=True); hs.append(Image.open('v/ga.png').convert('RGB'))
o=Image.new('RGB',(700*len(hs),700)); [o.paste(h,(700*i,0)) for i,h in enumerate(hs)]; o.save('v/ga.jpg')
