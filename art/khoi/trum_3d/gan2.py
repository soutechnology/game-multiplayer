"""gan2.py ra mô-đun  động:t:góc:chỗ(vùng) ... : soi gần; chỗ = tên xương hoặc x,y,z ; tiêu cự 75, khung .55"""
import sys,importlib; ra,m,*g=sys.argv[1:]; sys.argv=[m]; B=importlib.import_module(m); from nguoi import *; from PIL import Image,ImageDraw
s=B.s; c,_=canh(s,460,460,6,(.25,.26,.2)); hs=[]
for q in g:
    a,t,gc,x,*k=q.split(':'); k=float(k[0]) if k else .5; B.n.dat(B.HAM[a][0](float(t)),B.CHAM.get(a)); s_=getattr(B.n,"n",B.n); bpy.context.view_layer.update(); p=V([float(y) for y in x.split(',')]) if ',' in x else s_.ar.matrix_world@s_.ar.pose.bones[x].head; G=D(float(gc)); nhin(c,(p.x+3*C(G),p.y+3*S(G),p.z+.7),tuple(p),36*3.08/k); s.render.filepath=ra+'.png'; bpy.ops.render.render(write_still=True); i=Image.open(ra+'.png').convert('RGB'); ImageDraw.Draw(i).text((5,5),q,fill=(255,0,0)); hs.append(i)
n=min(5,len(hs)); o=Image.new('RGB',(460*n,460*((len(hs)+n-1)//n))); [o.paste(h,(460*(i%n),460*(i//n))) for i,h in enumerate(hs)]; o.save(ra)
