"""Ghép hình nháp lên nền đất đêm để soi: python xem_thu.py <tệp ra> <cỡ ô> <tệp hình…>. Tự nhuộm thử màu phe và cộng lớp ánh lửa."""
import sys, glob, os
from PIL import Image,ImageChops
fs=sorted(sum([glob.glob(p) for p in sys.argv[3:]],[])); fs=[f for f in fs if f.endswith('.png') and not f.endswith(('_mau.png', '_den.png'))]; C=int(sys.argv[2]); n=len(fs); w=min(n,max(1,1800//C)); S=Image.new('RGB',(w*C,-(-n//w)*C),(52,74,66))
for i,f in enumerate(fs):
    a=Image.open(f).convert('RGBA'); 
    try:
        m=Image.open(f[:-4]+'_mau.png').convert('L'); t=ImageChops.multiply(a.convert('RGB'),Image.new('RGB',a.size,(43,143,208) if i%2 else (221,70,104))); r=a.convert('RGB'); r.paste(t,(0,0),m); r.putalpha(a.getchannel('A')); a=r
    except FileNotFoundError: pass
    if os.path.exists(f[:-4] + '_den.png'): d = Image.open(f[:-4] + '_den.png').convert('RGB').resize((C, C), 3)
    else: d = None
    a.thumbnail((C,C),3) if a.width>C else None
    if a.width<C: a=a.resize((C,C),3)
    o = (i % w * C, i // w * C); S.paste(a, o, a)
    if d: S.paste(ImageChops.add(S.crop((*o, o[0] + C, o[1] + C)), d), o)
S.save(sys.argv[1])
