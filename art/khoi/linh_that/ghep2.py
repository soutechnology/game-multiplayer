"""Ghép bản cũ cạnh bản mới và bảng soi gần."""
from PIL import Image,ImageDraw,ImageFont
import glob,sys
ra=sys.argv[1]; F=[f for f in glob.glob('/usr/share/fonts/**/*.ttf',recursive=True) if 'DejaVuSans-Bold' in f][0]; ft=ImageFont.truetype(F,34)
o=Image.open('ra/that_vach_da_than.png').convert('RGB'); m=Image.open('/tmp/v2_than.png').convert('RGB'); H=1400
f=lambda im:im.resize((round(im.size[0]*H/im.size[1]),H),3)
o,m=f(o),f(m); c=Image.new('RGB',(o.size[0]+m.size[0]+20,H+70),(24,22,20)); c.paste(o,(0,70)); c.paste(m,(o.size[0]+20,70)); d=ImageDraw.Draw(c); d.text((20,14),'Bản cũ',font=ft,fill=(230,220,200)); d.text((o.size[0]+40,14),'Bản mới',font=ft,fill=(230,220,200)); c.save(ra+'/vach-da-cu-va-moi.jpg',quality=93)
S=760; L=[('/tmp/v2_mat.png','Mặt'),('/tmp/v2_nua.png','Nửa người'),('/tmp/v2_tay2.png','Tay cầm chùy'),('/tmp/v2_tayt.png','Tay cầm khiên')]; c=Image.new('RGB',(2*S+20,2*(S+60)),(24,22,20)); d=ImageDraw.Draw(c)
for i,(p,t) in enumerate(L): x,y=(i%2)*(S+20),(i//2)*(S+60); c.paste(Image.open(p).convert('RGB').resize((S,S),3),(x,y+56)); d.text((x+16,y+8),t,font=ft,fill=(230,220,200))
c.save(ra+'/vach-da-soi-gan.jpg',quality=93)
