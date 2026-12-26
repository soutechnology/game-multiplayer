"""Ghép phim 1280x720, 60 hình/giây: python ghep.py ra.mp4 (hoặc: python ghep.py soi)"""
import os,sys,subprocess
from PIL import Image,ImageDraw,ImageFont
LAM=os.environ.get('LAM','.')
def ft(n,k=''): return ImageFont.truetype(f'/usr/share/fonts/truetype/dejavu/DejaVuSans{k}.ttf',n)
def ds():
    r=[]
    r+=[('Đứng',f'dung_{i:03d}') for i in range(192)]
    r+=[('Chạy',f'chay_{i%31:03d}') for i in range(31*7)]
    r+=[('Vồ',f'vo_{i:03d}') for _ in range(2) for i in range(114)]
    r+=[('Ngã',f'nga_{min(i,102):03d}') for i in range(103+60)]
    return r
nen=Image.new('RGB',(1280,720),(24,22,20)); d=ImageDraw.Draw(nen)
t=Image.open(LAM+'/ben.png').convert('RGB'); t.thumbnail((296,296),Image.LANCZOS); nen.paste(t,(960+(320-t.width)//2,56))
d.text((972,24),'Tranh FLUX',font=ft(17,'-Bold'),fill=(236,226,208)); y=56+t.height+34
d.text((972,y),'Cỡ khi vào game',font=ft(17,'-Bold'),fill=(236,226,208)); Y=y+32
CHU={}
def khung(ten,f):
    o=nen.copy(); h=Image.open(LAM+f'/v/{f}.jpg').convert('RGB'); o.paste(h,(0,0)); n=h.resize((240,180),Image.BOX); o.paste(n,(1000,Y))
    if ten not in CHU:
        m=Image.new('L',(200,60),0); ImageDraw.Draw(m).text((6,6),ten,font=ft(32,'-Bold'),fill=255); CHU[ten]=m
    o.paste((20,16,12),(26,644),CHU[ten]); o.paste((255,240,214),(24,642),CHU[ten]); return o
if sys.argv[1]=='soi': khung('Chạy','chay_008').save(LAM+'/soi_ghep.jpg')
else:
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r','60','-i','-','-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
    for a,f in ds(): p.stdin.write(khung(a,f).tobytes())
    p.stdin.close(); print(p.wait(),len(ds())/60)
