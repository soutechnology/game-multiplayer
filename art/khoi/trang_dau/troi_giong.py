"""Trời giông trang đầu. Chạy sau lop.py: đọc mo_dau_quan.webp (bản sáng) ở thư mục truyền vào,
ghi mo_dau_troi, mo_dau_quan và mo_dau_nen bản tối vào assets/web.

    python3 troi_giong.py <thư mục có mo_dau_quan.webp của lop.py>
"""
import os
import sys
import numpy as np
from PIL import Image,ImageFilter
from scipy.ndimage import gaussian_filter as G, zoom
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../assets/web/'); hx=lambda s:np.array([int(s[i:i+2],16) for i in (1,3,5)],float)
W,H=1920,1200; X,Y=np.meshgrid(np.linspace(0,1,W),np.linspace(0,1,H)); R=np.random.RandomState(11)
def fb(kx,ky,o=7,s=.55):
    v=0;a=1
    for i in range(o): n=R.normal(size=(int(ky*2**i)+3,int(kx*2**i)+3)); v=v+a*zoom(n,(H/n.shape[0],W/n.shape[1]),order=3,mode='nearest',grid_mode=True)[:H,:W]; a*=s
    return (v-v.min())/(v.max()-v.min())
S=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1)); L=lambda a,b,t:a+(b-a)*t[...,None]
# trời giông: mây cuộn dày trên cao, hở một khe lửa ở chân trời
c=L(L(hx('#0b1019')+0*X[...,None],hx('#2b323d'),S(Y/.45)),hx('#8a4a24'),S((Y-.26)/.30)); d=np.hypot((X-.44)*1.6,Y-.47); c=L(c,hx("#ff8a2c"),.97*np.exp(-(d/.42)**2)); c=L(c,hx('#ffe0a0'),np.exp(-(d/.17)**2))
q=fb(2.2,5); w=fb(5,10); m=S((q*.72+w*.38-.40-Y*.26)/.22); hs=np.roll(G(q*.7+w*.4,3),(-9,0),(0,1))-G(q*.7+w*.4,3); duoi=np.clip(.45-hs*9,0,1)
may=L(L(hx('#0d1118')+0*X[...,None],hx('#3d4552'),duoi),hx('#d9702a'),np.clip(1-duoi,0,1)*S((Y-.12)/.4)*np.exp(-((X-.44)/.42)**2)*.95); c=L(c,may,m*.93)
Image.fromarray(np.clip(c,0,255).astype('u1')).resize((1280,800),1).save(A+'mo_dau_troi.webp',quality=86,method=6)
a=np.asarray(Image.open(os.path.join(sys.argv[1],'mo_dau_quan.webp')).convert('RGBA'),float); r=a[...,:3]; l=r@[.3,.59,.11]; r=l[...,None]+(r-l[...,None])*.72; k=np.exp(-((X-.44)/.40)**2)*np.exp(-((Y-.50)/.30)**2)
r=255*(r/255)**1.35; r=r*(hx('#7d8398')/255*.62)[None,None]+r*(hx('#ffa050')/255)[None,None]*k[...,None]*.75; h=np.exp(-((Y-.52)/.12)**2)*.30; r=L(r,hx('#b0602c'),h*(.35+.65*k)); r*=(1-.45*S((Y-.70)/.3))[...,None]
F=np.dstack([np.clip(r,0,255),a[...,3]]).astype('u1'); fg=Image.fromarray(F,'RGBA'); fg.save(A+'mo_dau_quan.webp',quality=86,alpha_quality=90,method=6)
Image.alpha_composite(Image.fromarray(np.clip(c,0,255).astype('u1')).convert('RGBA'),fg).convert('RGB').resize((1600,1000),1).save(A+'mo_dau_nen.webp',quality=84,method=6)
