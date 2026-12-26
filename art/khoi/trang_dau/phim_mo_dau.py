"""Dựng phim mở màn của trang ghi danh (assets/web/intro.mp4 và intro_nho.mp4) từ các đoạn phim Kling.

    python3 phim_mo_dau.py <thư mục phim nguồn> <thư mục rife-ncnn-vulkan>

Thư mục nguồn có i_quan, i_ky, i_cung, i_bien, i_lua, i_giao và thach_tran (.mp4). Ba bước: nội suy từng đoạn lên 60 hình mỗi giây
bằng RIFE, ghép theo nhịp trống của nhạc trận (126 phách mỗi phút), trộn nhạc với tiếng động của game. Cần Pillow, numpy, ffmpeg.
Đoạn thử: thêm số khung vào cuối lệnh thì chỉ xuất ảnh các khung đó.
"""
import math, os, shutil, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageChops, ImageFilter, ImageOps

GOC = os.path.abspath(sys.argv[1]); RIFE = os.path.abspath(sys.argv[2])
KHO = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.."))
TAM = os.path.join(GOC, "tam"); os.makedirs(TAM, exist_ok=True); os.chdir(TAM)
B = 60 / 126

# tên đoạn, phim nguồn, khung đầu, số phách
DOAN = [("g", "i_quan", 96, 2), ("a", "i_quan", 1, 3.5), ("b", "i_ky", 1, 2.5), ("c", "i_cung", 69, 2), ("d", "i_bien", 2, 2),
        ("e", "thach_tran", 40, 2), ("f", "i_lua", 58, 2), ("k", "i_quan", 42, 2), ("h", "i_giao", 13, 2.25)]


def noi_suy():
    for ten, nguon, dau, phach in DOAN:
        vao, ra = f"seg_{ten}_i", f"seg_{ten}"
        if os.path.isdir(ra): continue
        os.makedirs(vao, exist_ok=True); os.makedirs(ra)
        co = "1440:1440" if ten == "e" else "1600:900"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{GOC}/{nguon}.mp4", "-vf",
                        f"select='between(n,{dau},{dau + int(phach * B * 24) + 2})',scale={co}:flags=lanczos", "-vsync", "0", vao + "/%08d.png"], check=True)
        so = round((len(os.listdir(vao)) - 1) * 2.5) + 1
        subprocess.run([RIFE + "/rife-ncnn-vulkan", "-g", "-1", "-j", "1:2:1", "-m", RIFE + "/rife-v4.6", "-n", str(so), "-i", vao, "-o", ra], check=True, stderr=subprocess.DEVNULL)
        shutil.rmtree(vao)


# Phim Thạch Trấn là khung vuông cắt từ tranh ngang. Dán lại vào tranh, soi gương mép trái để người đứng giữa.
LE = 360


def mot_khung_rong(n):
    nen, mat_na = NEN
    v = Image.open("seg_e/" + n).convert("RGB")
    c = Image.new("RGB", (LE + 2200, 1440)); c.paste(nen, (LE, 0)); c.paste(v, (LE, 0), mat_na)
    c.paste(ImageOps.mirror(v.crop((0, 0, LE, 1440))).filter(ImageFilter.GaussianBlur(3)), (0, 0))
    c.save("seg_e2/" + n[:-3] + "jpg", quality=95)


def noi_rong():
    global NEN
    nen = Image.open(KHO + "/assets/web/phe_thach_tran.webp").convert("RGB").resize((2541, 1440), Image.LANCZOS).crop((0, 0, 2200, 1440))
    mat_na = Image.new("L", (1440, 1440), 255); mat_na.paste(ImageOps.invert(Image.linear_gradient("L").rotate(90)).resize((160, 1440)), (1280, 0))
    if mat_na.getpixel((1285, 700)) < mat_na.getpixel((1435, 700)): mat_na.paste(ImageOps.mirror(mat_na.crop((1280, 0, 1440, 1440))), (1280, 0))
    NEN = nen, mat_na; os.makedirs("seg_e2", exist_ok=True)
    with Pool(3) as p: p.map(mot_khung_rong, sorted(os.listdir("seg_e")))


W,H=1600,900;TR=(255,246,224)
S=[("g",2),("a",3.5),("b",2.5),("c",2),("d",2),("e2",2),("f",2),("k",2),("h",2.25)]
HIT={"e2":.62}
cut=[0]
G=ImageChops.invert(Image.radial_gradient("L")).resize((640,520)).crop((120,0,520,225)) # tâm ở viên ngọc, giữa phía dưới
for _,b in S: cut.append(cut[-1]+b*B)
N=round((cut[-1]+.95)*60)
def fr(i):
    t=i/60
    if t>=cut[-1]: return Image.new("RGB",(W,H),TR).tobytes()
    k=max(j for j in range(len(S)) if cut[j]<=t+1e-6);n,b=S[k];u=t-cut[k];L=b*B
    d="seg_"+n;m=len(os.listdir(d));im=Image.open(f"{d}/{min(m,int(u*60)+1):08d}."+("jpg" if n=="e2" else "png")).convert("RGB")
    p=u/L
    z=1.015+.05*p+(.12*math.exp(-u*11) if k else 0)
    hits=[u] if k else []
    if n in HIT and u>=HIT[n]: hits.append(u-HIT[n]);z+=.07*math.exp(-hits[-1]*10)
    a=sum(math.exp(-h*9) for h in hits)*11+(3 if n in("a","b","k") else 0)
    if n=="h": a+=16*p*p; z+=.16*p**3
    sx=a*math.sin(t*71+k);sy=a*math.cos(t*93+2*k)*.8
    w,h=im.size;ph=w*9/16;cy=h/2
    cx=w/2;bw=w
    if n=="e2":
        q=min(1,max(0,(u-.5)/.13));q=q*q*(3-2*q)
        bw=1500+(2360-1500)*q;ph=bw*9/16;cx=1030+(1190-1030)*q;cy=425+(800-425)*q
    cw,ch=bw/z,ph/z
    x0=min(max(cx-cw/2+sx*w/1600,0),w-cw);y0=min(max(cy-ch/2+sy*w/1600,0),h-ch)
    im=im.resize((W,H),Image.BICUBIC,box=(x0,y0,x0+cw,y0+ch))
    f=0
    if k: f=.62*math.exp(-u*17)
    if n in HIT and u>=HIT[n]: f=max(f,.4*math.exp(-(u-HIT[n])*15))
    if f>.01: im=Image.blend(im,Image.new("RGB",(W,H),TR),min(1,f))
    if n=="h" and p>.2:
        q=(p-.2)/.8;im=ImageChops.screen(im,Image.merge("RGB",[G.point([min(255,round((x/255)**(2.6-2.3*q)*510*q**1.5*c)) for x in range(256)]) for c in(1,.93,.78)]).resize((W,H),Image.BICUBIC))
        if p>.72: im=Image.blend(im,Image.new("RGB",(W,H),TR),((p-.72)/.28)**1.6)
    if t<.3: im=Image.blend(Image.new("RGB",(W,H)),im,t/.3)
    return im.tobytes()


def tieng():
    import wave
    A=KHO + "/assets/am_thanh/";SR=44100;T=20.25*B+.95
    def ld(f):
        x=np.frombuffer(subprocess.run(["ffmpeg","-loglevel","error","-i",f,"-ac","2","-ar",str(SR),"-f","s16le","-"],capture_output=True).stdout,np.int16).reshape(-1,2)/32768
        return x
    out=np.zeros((int(T*SR),2))
    def put(x,t,g):
        i=int(t*SR);n=min(len(x),len(out)-i);out[i:i+n]+=x[:n]*g
    m=ld(A+"nhac_tran.mp3");s=int((29.55-20*B)*SR);m=m[s:s+len(out)];m=np.vstack([m,np.zeros((max(0,len(out)-len(m)),2))])
    t=np.arange(len(m))/SR
    env=np.interp(t,[0,.95,1.0,9.7,10.55],[.12,.4,1,1,0]);m=m/abs(m).max()*env[:,None]*.62
    def sfx(f,t,g,cut=None,fade=.25):
        x=ld(A+f+".mp3");x=x/abs(x).max()
        on=np.argmax(abs(x).max(1)>.12);x=x[max(0,on-200):]
        if cut:
            x=x[:int(cut*SR)].copy();n=int(fade*SR);x[-n:]*=np.linspace(1,0,n)[:,None]
        put(x,t,g)
    c=lambda b:b*B
    sfx("ngoc",0,.5);sfx("coi",.12,.5,2.4,.8)
    sfx("ho_xung_tran",c(2),.75);sfx("dong",c(2),.6)
    sfx("gam_thu_gio",c(5.5),.7,1.3);sfx("dong",c(5.5),.5)
    sfx("chem",c(8)+.66,.8);sfx("ho_thang",c(5.5)+.2,.25,1.2)
    sfx("sam",c(10),.8,1.6,.6);sfx("mt_bien",c(10),.6,1.1)
    sfx("gam_cua_dat",c(12)+.62,.75,1.2);sfx("va_cham",c(12)+.62,.9)
    sfx("bao",c(14),.6,1.2);sfx("sam",c(16)-.06,.6,1.4,.5)
    sfx("va_cham",c(16)+.1,.8);sfx("ho_xung_tran",c(16),.6,1.4);sfx("chem",c(16)+.45,.6)
    sfx("chem",c(18),.9);sfx("va_cham",c(18),1);sfx("dong",c(20),.6);sfx("sam",c(20)-.05,1,1.1,.6);sfx("ngoc",c(20),.5)
    out+=m;out=np.tanh(out*1.0)*.85
    n=int(.12*SR);out[-n:]*=np.linspace(1,0,n)[:,None]
    print("đỉnh",abs(out).max(),"rms",[round(float(np.sqrt((out[i:i+SR//2]**2).mean())),2) for i in range(0,len(out),SR//2)])
    with wave.open("intro.wav", "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype("<i2").tobytes())


if __name__ == "__main__":
    noi_suy(); noi_rong()
    if len(sys.argv) > 3:
        for x in sys.argv[3:]: Image.frombytes("RGB", (W, H), fr(int(x))).save(f"thu_{int(x):04d}.jpg")
        sys.exit()
    tieng()
    ff = subprocess.Popen(f"ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgb24 -s {W}x{H} -r 60 -i - -c:v libx264 -preset ultrafast -crf 8 -pix_fmt yuv420p goc.mp4".split(), stdin=subprocess.PIPE)
    with Pool(4) as p:
        for khung in p.imap(fr, range(N), 4): ff.stdin.write(khung)
    ff.stdin.close(); ff.wait()
    # yuv420p là bắt buộc: Safari và điện thoại không mở được yuv444p.
    for ten, loc, crf, tran, am in (("intro", "null", 28, "6M", "128k"), ("intro_nho", "scale=1024:576:flags=lanczos", 29, "2500k", "96k")):
        subprocess.run(f"ffmpeg -y -loglevel error -i goc.mp4 -i intro.wav -vf {loc} -c:v libx264 -preset slow -pix_fmt yuv420p -crf {crf} -maxrate {tran} -bufsize {tran} "
                       f"-movflags +faststart -c:a aac -ac 2 -b:a {am} -shortest {KHO}/assets/web/{ten}.mp4".split(), check=True)
