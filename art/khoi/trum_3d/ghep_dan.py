"""Ghép một phim 1280x720 cho nhiều con quay bằng quay.sh: LAM=... python ghep_dan.py ra.mp4 <mô-đun...>"""
import glob,os,subprocess,sys
from PIL import Image,ImageDraw,ImageFont
LAM=os.environ.get('LAM','.'); GOC=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../assets/goc/mo-hinh')
ft=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',n)
# mô-đun: (tên, thư mục gốc, nhãn đi, nhãn đánh, nhãn ngã, số vòng đi)
CON=dict(bun1=('Tướng Bùn chuỳ','trum_song_tuong_bun_1','Trườn','Bổ chuỳ','Tan',1),bun0=('Tướng Bùn khiên','trum_song_tuong_bun_0','Trườn','Đánh','Tan',1),
 giuday=('Người Giữ Đáy','trum_nguoi_giu_day','Lướt','Đâm','Tan',1),cua_dat=('Cua Đất','cua_dat','Bò','Kẹp','Gục',1),trum_cua_ganh_cho=('Cua Gánh Chợ','trum_cua_ganh_cho','Bò','Đập','Gục',1),
 oc_bun=('Ốc Bùn','oc_bun','Bò','Cắn','Thụt vào vỏ',2),quan_reu=('Quản Rêu','quan_reu','Đi','Giáng nắm đấm','Sụp',2),trum_co_muoi=('Cò Muối','trum_co_muoi','Bay','Nhảy mổ','Gục',3),
 leo_tan=('Leo Tán','leo_tan','Đi','Bắn cung','Ngã',3),thoi_ong=('Thổi Ống','thoi_ong','Đi','Thổi ống','Ngã',3),vo_oc=('Vỏ Ốc','vo_oc','Đi','Nện chuỳ','Ngã',3),vui_cat=('Vùi Cát','vui_cat','Đi','Chém liềm','Ngã',3),
 tha_luoi=('Thả Lưới','tha_luoi','Đi','Vung lưới, đâm lao','Ngã',3),lua_bay=('Lùa Bầy','lua_bay','Đi','Quật gậy','Ngã',3),nguoi_lam=('Người làm','nguoi_lam','Đi','Đập búa đá','Ngã',3),cuop=('Cướp','cuop','Đi','Chém','Ngã',3),cuop_duoc=('Cướp cầm đuốc','cuop_duoc','Đi','Dí đuốc','Ngã',3),
 goi_trieu=('Gọi Triều','goi_trieu','Đi','Thổi tù và','Ngã',3),chay_doi_ganh=('Người gánh chạy đói','chay_doi_ganh','Đi','Quỵ vì đói','Ngã',3),chay_doi_me=('Người mẹ chạy đói','chay_doi_me','Đi','Quỵ xin ăn','Ngã',3),lan_da=('Lăn Đá','lan_da','Đẩy đá','Xô đá','Ngã',1),
 cuoi_gio=('Cưỡi Gió','cuoi_gio','Phi','Phóng tới đâm','Văng khỏi thú',6),cuoi_mai=('Cưỡi Mai','cuoi_mai','Bò','Bổ búa','Văng khỏi cua',2),trinh_sat=('Trinh Sát','trinh_sat','Bay','Lượn soi đuốc','Rơi',4))
ra,*ds=sys.argv[1:]
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r','30','-i','-','-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',ra],stdin=subprocess.PIPE); tong=0
for m in ds:
    ten,thu,*nhan,vong=CON[m]; nen=Image.new('RGB',(1280,720),(24,22,20)); d=ImageDraw.Draw(nen); mau=(236,226,208)
    t=Image.open(f'{GOC}/{thu}/tranh/truoc.png').convert('RGB'); t.thumbnail((296,296),Image.LANCZOS); d.text((972,22),ten,font=ft(26),fill=mau); d.text((972,64),'Tranh FLUX',font=ft(16),fill=mau); nen.paste(t,(960+(320-t.width)//2,92)); y=92+t.height+24; d.text((972,y),'Cỡ khi vào game',font=ft(16),fill=mau)
    for a,nh,l in zip(('dung','di','danh','nga'),('Lơ lửng' if m=='trinh_sat' else 'Đứng',*nhan),(1,vong,2,1)):
        f=sorted(glob.glob(f'{LAM}/{m}/v/{a}_*.jpg')); assert f,(m,a)
        ks=[]
        for x in f:
            h=Image.open(x).convert('RGB').resize((960,720),Image.LANCZOS); o=nen.copy(); o.paste(h,(0,0)); o.paste(h.resize((240,180),Image.BOX),(1000,y+28)); w=ImageDraw.Draw(o)
            w.text((26,644),nh,font=ft(32),fill=(20,16,12)); w.text((24,642),nh,font=ft(32),fill=(255,240,214)); ks.append(o.tobytes())
        for k in ks*l+([ks[-1]]*20 if a=='nga' else []): p.stdin.write(k); tong+=1
p.stdin.close(); print(p.wait(),tong/30,'giây')
