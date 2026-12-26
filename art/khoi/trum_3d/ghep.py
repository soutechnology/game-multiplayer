"""Ghép phim 1280x720 từ khung của phim_nguoi.py: python ghep.py <động:số giây:lặp ...> ra.mp4, cần tranh.png trong $LAM"""
import os,sys,subprocess
from PIL import Image,ImageDraw,ImageFont
LAM=os.environ.get('LAM','.'); ft=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',n); TEN=dict(dung='Đứng',di='Đi',danh='Đâm',nga='Ngã')
nen=Image.new('RGB',(1280,720),(24,22,20)); d=ImageDraw.Draw(nen); t=Image.open(LAM+'/tranh.png').convert('RGB'); t.thumbnail((296,296),Image.LANCZOS); nen.paste(t,(960+(320-t.width)//2,56)); d.text((972,24),'Tranh FLUX',font=ft(17),fill=(236,226,208)); y=56+t.height+34; d.text((972,y),'Cỡ khi vào game',font=ft(17),fill=(236,226,208)); Y=y+32
ds=[]
for x in sys.argv[1:-1]:
    a,g,l=x.split(':'); f=[i for i in range(0,round(float(g)*60)+1,2) if os.path.exists(f'{LAM}/v/{a}_{i:03d}.jpg')]
    for _ in range(int(l)): ds+=[(a,i) for i in f]
    if a=='nga': ds+=[(a,f[-1])]*25
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r','30','-i','-','-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',sys.argv[-1]],stdin=subprocess.PIPE)
for a,i in ds: o=nen.copy(); h=Image.open(f'{LAM}/v/{a}_{i:03d}.jpg').convert('RGB'); o.paste(h,(0,0)); o.paste(h.resize((240,180),Image.BOX),(1000,Y)); w=ImageDraw.Draw(o); w.text((26,644),TEN[a],font=ft(32),fill=(20,16,12)); w.text((24,642),TEN[a],font=ft(32),fill=(255,240,214)); p.stdin.write(o.tobytes())
p.stdin.close(); print(p.wait(),len(ds)/30,'giây')
