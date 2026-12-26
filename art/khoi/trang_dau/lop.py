"""python lop.py <thư mục ra> : từ ảnh của quan.py và tuong.py ra sáu tệp mo_dau_* cho trang đầu"""
import sys; RA=sys.argv[1]
import os; TAM=os.environ.get("TAM","/tmp/trang_dau"); os.makedirs(TAM,exist_ok=True)
import numpy as np
from PIL import Image,ImageFilter
import numpy as np,json
from PIL import Image,ImageFilter,ImageDraw,ImageChops as C
from scipy.ndimage import gaussian_filter as G,zoom
W,H=1920,1200; w,h=W//2,H//2; X,Y=np.meshgrid(np.linspace(0,1,w),np.linspace(0,1,h)); R=np.random.RandomState
hx=lambda s:np.array([int(s[i:i+2],16) for i in (1,3,5)],float)
def on(seed,sx,sy,o=5):
    r=R(seed); s=np.zeros((h,w))
    for k in range(o): a=r.normal(size=(int(sy*2**k)+3,int(sx*2**k)+3)); q=zoom(a,(h/(a.shape[0]-2)*1.0,w/(a.shape[1]-2)*1.0),order=3)[:h,:w]; s+=q/1.9**k
    s-=s.min(); return s/s.max()
def dai(t,L): t=np.clip(t,0,1); k=[a for a,_ in L]; c=np.array([hx(b) for _,b in L]); return np.stack([np.interp(t,k,c[:,i]) for i in range(3)],-1)
def quang(I,x,y,r,c,k): d=np.hypot((X-x)*W/H,Y-y); I+=hx(c)*(k*np.exp(-(d/r)**1.15))[...,None]
def tia(I,x,y,c,k,seed,rr=1.3):
    r=R(seed); a=np.arctan2(Y-y,(X-x)*W/H); d=np.hypot((X-x)*W/H,Y-y); s=sum(np.sin(a*n+r.uniform(0,6.3))*r.uniform(.4,1) for n in (9,14,23,37,51)); s=np.clip(s/2.4+.1,0,1)**1.4; I+=hx(c)*(k*s*np.exp(-d/rr*1.6)*np.clip(d*4,0,1))[...,None]
def may_(I,seed,c,k,y0,y1,sx=3,sy=5): n=np.clip((on(seed,sx,sy)-.46)*3.2,0,1)*np.interp(Y,[y0-.25,y0,y1,y1+.2],[0,1,1,0]); n=(n*k)[...,None]; I[:]=I*(1-n)+hx(c)*n
def anh(I): return Image.fromarray(np.clip(I,0,255).astype('u1')).resize((W,H),3)
def bokeh(seed,n,mau,rr=(6,46),vung=(0,1,0,1)):
    r=R(seed); L=Image.new('RGB',(W,H))
    for _ in range(n):
        q=Image.new('RGB',(W,H)) if 0 else None; s=r.uniform(0,1)**2*(rr[1]-rr[0])+rr[0]; x=r.uniform(*vung[:2])*W; y=r.uniform(*vung[2:])*H; c=hx(mau[r.randint(len(mau))])*r.uniform(.12,.5)*(1.2-.6*s/rr[1]); t=int(s*2+4); m=Image.new('L',(t*2,t*2)); ImageDraw.Draw(m).ellipse([4,4,t*2-5,t*2-5],fill=200,outline=255,width=3); m=m.resize((t,t),1); p=Image.composite(Image.new('RGB',(t,t),tuple(c.astype(int))),Image.new('RGB',(t,t)),m); b=(int(x),int(y)); g=L.crop((*b,b[0]+t,b[1]+t)); L.paste(C.add(g,p),b)
    return L.filter(ImageFilter.GaussianBlur(1.6))
def lua(seed,n,x0=0,x1=1,y0=0,y1=1,ng=.5):
    r=R(seed); L=Image.new('RGB',(W,H)); D=ImageDraw.Draw(L)
    for _ in range(n): x,y=r.uniform(x0,x1)*W,(y0+(y1-y0)*r.uniform()**.8)*H; s=r.uniform(1,3.6); a=ng+r.normal()*.35; l=r.uniform(3,24)*s/2.4; D.line([x,y,x+np.sin(a)*l,y-np.cos(a)*l],fill=(255,int(r.uniform(120,215)),int(r.uniform(40,90))),width=int(s)+1)
    return C.add(L,L.resize((W//4,H//4)).filter(ImageFilter.GaussianBlur(3)).resize((W,H)).point(lambda v:min(255,v*2)))
def mm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
SX,SY=.66,.50
I=dai(Y/.66,[(0,'#1467c8'),(.35,'#2f9be0'),(.62,'#8fd0e6'),(.80,'#ffe0a0'),(1,'#ffb050')]); d=np.hypot((X-SX)*W/H,Y-SY)
I+= hx('#ffcf70')*(.55*np.exp(-(d/.34)**1.3))[...,None]
def may2(I,seed,y0,y1,nguong,sx,sy,k):  # mây khối: sáng phía nắng, tím phía khuất
    n=on(seed,sx,sy,6); b=n*mm(y0-.12,y0+.05,Y)*(1-mm(y1,y1+.10,Y)); a=mm(nguong,nguong+.075,b)*k; s1=np.roll(np.roll(G(n,6),-10,1),-9,0); l=np.clip((G(n,3)-s1)*7+.55,0,1); c=dai(l,[(0,'#7d86c4'),(.35,'#c9b2d2'),(.62,'#ffd9b0'),(1,'#fffaf0')]); c+=hx('#ff9a40')*(.35*np.exp(-d/.35))[...,None]; I[:]=I*(1-a[...,None])+c*a[...,None]
may2(I,41,.02,.20,.50,4,5,.75); may2(I,47,.22,.46,.47,5,7,.95); may2(I,53,.40,.56,.46,7,12,.9)
quang(I,SX,SY,.05,'#fff6d8',1.2); 0

g=anh(I).filter(ImageFilter.GaussianBlur(3)); g.resize((1280,800),1).save(RA+'/mo_dau_troi.webp',quality=84,method=6)
c=np.asarray(Image.open(f'{TAM}/ct.png').convert('RGBA').resize((W,H),1),float); import bpy
im=bpy.data.images.load(f'{TAM}/ct_xa.png'); im.colorspace_settings.name='Non-Color'; w1,h1=im.size; q=np.empty(w1*h1*4,'f4'); im.pixels.foreach_get(q); q=zoom(q.reshape(h1,w1,4)[::-1,:,0],(H/h1,W/w1),order=1); D=4/np.maximum(q,4/400.)
al=c[...,3:]/255; f=(1-np.exp(-np.maximum(D-20,0)/120))[...,None]*.85; xx=np.linspace(0,1,W)[None,:,None]; mu=hx('#6fb0dc')*(1-np.exp(-((xx-SX)/.33)**2))+hx('#ffcf90')*np.exp(-((xx-SX)/.33)**2)
C_=c[...,:3]*1.06; g_=C_.mean(-1,keepdims=True); C_=g_+(C_-g_)*1.25; C_=C_*(1-f)+mu*f
P=np.dstack([G(np.clip(C_,0,255)*al,(2.6,2.6,0)),G(al[...,0],2.6)]); a=np.maximum(P[...,3:],1/255); F=np.dstack([np.clip(P[...,:3]/a,0,255),P[...,3]*255]); fg=Image.fromarray(F.astype('u1'),'RGBA'); fg.save(RA+'/mo_dau_quan.webp',quality=86,alpha_quality=90,method=6)
from scipy.ndimage import grey_dilation
co=np.asarray(Image.open(f'{TAM}/ct_co.png').convert('L').resize((640,400),1),float); co=G(grey_dilation(co,(15,9)),2.6); n=np.clip(10/np.maximum(D,8),0,1); n=G(zoom(n,(400/H,640/W),order=1),2.5); n=np.where(zoom(al[...,0],(400/H,640/W),order=1)>.03,n,0); n=grey_dilation(n,(5,5)); n=G(n,2)
Image.fromarray(np.dstack([np.clip(n*255,0,255),np.clip(co,0,255),0*n]).astype('u1')).save(RA+'/mo_dau_so.png')
g2=Image.alpha_composite(g.convert('RGBA'),fg).convert('RGB'); J=np.zeros((h,w,3)); quang(J,SX,SY,.45,'#ffae50',.26); tia(J,SX,SY,'#ffd890',.22,8); C.screen(g2,anh(J)).resize((1600,1000),1).save(RA+'/mo_dau_nen.webp',quality=82,method=6)
# tướng: cắt phần thừa hai bên, và riêng vùng mắt lúc nhắm
a=Image.open(f'{TAM}/tuong.png').convert('RGBA'); w,h=a.size; a.crop((int(.255*w),0,int(.765*w),h)).save(RA+'/mo_dau_tuong.webp',quality=88,alpha_quality=92,method=6)
n=Image.open(f'{TAM}/tuong_nham.png').convert('RGBA'); n.crop(n.getbbox()).convert('RGB').save(RA+'/mo_dau_mat.webp',quality=90,method=6)
