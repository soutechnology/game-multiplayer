"""soi gần mặt, hai tay lúc nắm: LAM=... python gan_mat.py ra.jpg [go:]mã ..."""
import sys; from nguoi import *; from go import GO; from PIL import Image,ImageDraw
LAM=os.environ.get('LAM','.'); ra=sys.argv[1]; H=[]; K=360
for k in sys.argv[2:]:
    go=k[:3]=='go:'; k=k[-len(k)+3*go:] if go else k; n=Nguoi(LAM+f'/{k}.glb'); s=n.s
    if go: n.go_ao(**dict(GO.get(k,{})))
    T=lambda p,y: dict(p=(p[0],y*p[1],p[2]),d=(0,0,1),k=(1,0,0),kh=(-.4,y,-.6),nam=.8)
    p=dict(vt=(0,0,0),hong=(0,0,0),lung=(0,0,0),co=(0,0,0),dau=(0,0,0),tay=[T((.2,.2,-.16),1),T((.2,.2,-.1),-1)],chan=[dict(b=(0,0,0)),dict(b=(0,0,0))])
    n.dat(p,None); bpy.context.view_layer.update(); c,_=canh(s,K,K,8,(.25,.26,.2)); o=Image.new('RGB',(K*5,K)); h=n.H['head']
    tay=[n.ar.matrix_world@n.ar.pose.bones['hand_'+b].head for b in 'lr']
    for i,(m,a,r) in enumerate(((V(h)+V((0,0,.05)),0,.5),(V(h)+V((0,0,.05)),-50,.5),(tay[0]+V((.03,0,0)),50,.4),(tay[1]+V((.03,0,0)),-50,.4),(tay[1]+V((0,0,0)),-140,.4))):
        nhin(c,(m.x+r*C(D(a))*2,m.y+r*S(D(a))*2,m.z+.12),tuple(m),75); s.render.filepath=ra+'.png'; bpy.ops.render.render(write_still=True); o.paste(Image.open(ra+'.png').convert('RGB'),(K*i,0))
    ImageDraw.Draw(o).text((5,5),k,fill=(255,0,0)); H.append(o)
o=Image.new('RGB',(K*5,K*len(H))); [o.paste(h,(0,K*i)) for i,h in enumerate(H)]; o.save(ra)
