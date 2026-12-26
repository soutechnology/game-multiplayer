"""Trộn phần tiếng của phim mở màn từ các tiếng tạo bằng Kling Text to Audio.

    python3 tieng_mo_dau.py <thư mục tiếng nguồn .wav> <A|B> <ra.wav>

A là trống trận và tiếng chiến trường. B thêm dàn nhạc và đội hợp xướng. Mốc cắt cảnh giống phim_mo_dau.py.
"""
import os,sys,subprocess,wave,numpy as np
from numpy.fft import rfft,irfft,rfftfreq
SR=44100;B=60/126;LO=9.72;T=LO+2.9;rng=np.random.default_rng(3)
c=[0,2*B,5.5*B,8*B,10*B,12*B,14*B,16*B,18*B,20.25*B]
def ld(f,tempo=1,pitch=1):
    af=f"asetrate={int(SR*pitch)},aresample={SR}," if pitch!=1 else ""
    x=np.frombuffer(subprocess.run(["ffmpeg","-loglevel","error","-i",os.path.join(sys.argv[1],f+".wav"),"-af",f"aresample={SR},{af}atempo={tempo}","-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True).stdout,np.float32).astype(float)
    return x
def loc(x,lo=0,hi=0):
    n=len(x);X=rfft(x,2*n);F=rfftfreq(2*n,1/SR)
    if lo: X*=1/np.sqrt(1+(lo/np.maximum(F,1))**6)
    if hi: X*=1/np.sqrt(1+(F/hi)**6)
    return irfft(X)[:n]
def day(x,k):
    """Thêm hoạ âm để trống và tiếng nổ trầm vẫn nghe được trên loa điện thoại."""
    x=x/abs(x).max();y=np.tanh(x*k);return .6*x+.75*loc(y,140,4000)
def cat(x,a,b,vao=.004,ra=.12):
    x=x[int(a*SR):int(b*SR)].copy();n=max(1,int(vao*SR));m=max(1,int(ra*SR));x[:n]*=np.linspace(0,1,n);x[-m:]*=np.linspace(1,0,m)**1.5;return x
def to(x,g): 
    k=int(.05*SR);e=np.sqrt(np.convolve(x**2,np.ones(k)/k,"same")).max();return x/e*g*.25
n=int(T*SR)
class Ban:
    def __init__(s): s.kho=np.zeros((n,2));s.vang=np.zeros((n,2))
    def dat(s,x,t,g,pan=0,vang=.18):
        x=to(x,g)
        if t<0: x=x[int(-t*SR):];t=0
        i=int(t*SR);m=min(len(x),n-i);p=(pan+1)*np.pi/4;y=np.stack([x[:m]*np.cos(p),x[:m]*np.sin(p)],1)*1.41
        s.kho[i:i+m]+=y;s.vang[i:i+m]+=y*vang
def hoi(x,giay=2.2):
    m=int(giay*SR);t=np.arange(m)/SR;o=[]
    for k in range(2):
        ir=loc(rng.standard_normal(m)*np.exp(-t*3.1),120,5200);ir[:int(.012*SR)]=0;ir/=np.sqrt((ir**2).sum())
        L=len(x)+m;o.append(irfft(rfft(x[:,k],L)*rfft(ir,L))[:len(x)])
    return np.stack(o,1)
trong=day(cat(ld("trong_2"),2.0,4.8,.001,1.2),5);trong_nho=cat(trong,0,.75,.001,.5)
nguoc=lambda x,d:cat(x[::-1],max(0,len(x)/SR-d),len(x)/SR,.3,.01)
def ban(kieu):
    b=Ban();A=kieu=="A"
    # nền
    dan=ld("trong_dan",tempo=.8966);dan=day(loc(dan,45),4)
    b.dat(cat(dan,.2286-.004,.2286+8.62,.004,.05),c[1],.5 if A else .22)
    if not A:
        nen=loc(ld("nen_a"),50);env=np.interp(np.arange(len(nen))/SR,[0,.6,8.3,9.4,9.5],[.5,1,1.15,1.5,0]);b.dat(nen*env,.19,1.05,0,.3)
        x=loc(ld("nen_c"),50);b.dat(cat(x,8.98,10,.004,.5),c[9],.8,0,.6)
    else:
        x=ld("dang");b.dat(cat(day(x,6),0,1.0,.3,.1),0,.5)
    # 1 viên ngọc: tù và, tiếng dồn vào cú trống
    b.dat(cat(loc(ld("coi_A"),70),0,2.6,.05,1.4),.06,.95 if A else .6,0,.5)
    b.dat(nguoc(trong,.8),c[1]-.8,.55)
    # 2 hai đạo quân
    b.dat(cat(ld("ho_xung_tran_A"),.12,3.2,.01,1.2),c[1],.72,-.25,.35);b.dat(cat(ld("ho_xung_tran_B"),.12,2.6,.05,.9),c[1]+.22,.5,.35,.35)
    b.dat(cat(ld("len_duong_B",tempo=1.4),.1,1.7,.05,.3),c[1],.5)
    # 3 cưỡi thú
    b.dat(cat(day(ld("vo_thu"),3),1.0,2.45,.02,.25),c[2],.8)
    # 4 bắn tên
    x=ld("cung");b.dat(cat(x,.98,1.37,.03,.03),c[3]+.27,.45,-.2);b.dat(cat(x,1.58,2.0,.001,.2),c[3]+.71,1.0,.1,.4);b.dat(cat(ld("chem_B"),.08,.5,.01,.2),c[3]+.72,.35,.6)
    # 5 sóng và sấm
    b.dat(cat(day(ld("sam_A"),4),0,2.2,.001,1.3),c[4],1.25,.2,.35);b.dat(cat(day(ld("song"),3),.15,1.5,.05,.5),c[4],.8,-.2)
    # 6 búa nện, đúng lúc búa chạm đất
    b.dat(cat(ld("lua_2"),.55,1.05,.15,.05),c[5]+.2,.35);b.dat(cat(day(ld("bua"),4),.04,1.9,.001,.8),c[5]+.62,1.35,0,.35);b.dat(trong,c[5]+.62,1.15,0,.35)
    # 7 vung lửa, bùng ở cuối cảnh
    b.dat(cat(day(ld("lua"),4),.02,.64,.05,.1),c[6],.7,-.3);b.dat(cat(day(ld("lua_2"),3),.3,1.9,.1,.6),c[7]-.72,1.15,.1,.3)
    # 8 hỗn chiến
    b.dat(cat(ld("ho_xung_tran_B"),.12,1.5,.01,.4),c[7],.6,-.3,.35);b.dat(cat(ld("ho_thang_A"),.3,1.6,.05,.4),c[7],.32,.4,.35)
    for f,t,g,p in(("va_cham_A",.1,.6,-.5),("chem_A",.3,.6,.5),("va_cham_B",.5,.6,.3),("chem_B",.68,.6,-.4)): b.dat(cat(ld(f),.09,.7,.002,.3),c[7]+t,g,p,.3)
    # 9 hai tướng chém nhau rồi chớp sáng
    x=ld("binh_khi");b.dat(cat(x,.09,.66,.001,.3),c[8],1.0,0,.6);b.dat(cat(x,1.66,2.2,.001,.3),c[8]+.62,.6,.1,.5)
    b.dat(nguoc(loc(ld("braam"),80)[:int(1.3*SR)],1.05),c[9]-1.05,.6 if A else .4)
    b.dat(day(cat(ld("no_cuoi"),.08,2.6,.001,1.4),6),c[9],1.0,0,.4);b.dat(trong,c[9],1.3,0,.5)
    # 10 logo nện xuống, rồi bảng đá trồi lên
    b.dat(day(cat(ld("trong_2",pitch=.8),2.5,6,.001,1.4),6),LO+.70,1.9,0,.5);b.dat(cat(day(ld("bua"),4),.04,1.4,.001,.7),LO+.70,.8,0,.4)
    b.dat(cat(loc(ld("braam"),60),.05,2.1,.01,1.6),LO+.70,.62 if A else .5,0,.6);b.dat(cat(day(ld("bua",pitch=.85),3),.04,.8,.001,.4),LO+1.25,.4,0,.3)
    # trống đúng nhịp cắt
    for k,g in((1,1.25),(2,1.05),(3,.8),(4,.9),(5,.75),(6,.95),(7,1.1),(8,1.2)): b.dat(trong,c[k],g*(1.3 if A else 1.1),0,.35)
    if A:
        for k,g in((16.5,.4),(17,.6),(17.5,.5),(18.5,.55),(19,.65),(19.25,.5),(19.5,.7),(19.75,.6),(20,.85)): b.dat(trong_nho,k*B,g,(-.3 if k*2%2 else .3))
    t=np.arange(n)/SR # nín một nhịp ngay trước chớp sáng và trước lúc logo nện xuống
    nin=np.interp(t,[0,c[9]-.2,c[9]-.12,c[9]-.012,c[9]-.004,LO+.5,LO+.6,LO+.688,LO+.696,T],[1,1,.12,.12,1,1,.4,.4,1,1])[:,None]
    y=(b.kho+hoi(b.vang))*nin;y=np.stack([loc(y[:,k],32) for k in(0,1)],1)
    # nén nhẹ rồi chặn đỉnh
    k=int(.03*SR);e=np.sqrt(np.convolve((y**2).mean(1),np.ones(k)/k,"same"));m=np.quantile(e,.7);g=np.minimum(1,(m/np.maximum(e,1e-6))**.15);y*=g[:,None]
    y=np.tanh(y/np.quantile(abs(y),.9992)*1.05);q=int(.9*SR);y[-q:]*=(np.linspace(1,0,q)**1.3)[:,None];return y*.68
if __name__=="__main__":
    y=ban(sys.argv[2])
    with wave.open(sys.argv[3],"wb") as w: w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*32767).astype("<i2").tobytes())
