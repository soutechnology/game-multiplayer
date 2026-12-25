"""Mo phong tien trien. Chay: python3 sim.py [balance.json]"""
import json,sys,os
P=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'balance.json')
C=json.load(open(P)); N=C['nha_chinh']; W=C['quy_doi_diem_tai_nguyen']
row=lambda L:N[L-1]
def pts(L):
    if L==1 and 'dung_nha' in C: return C['dung_nha']['diem']   # gia dung moi, khong nhan he so
    d=row(L); return (d['luong']+d['go']+d['da']*W['da'])*C['he_so_chi_phi']
def era(day):
    e=0
    for t in C['duoi_kip']:
        if day>=t['ngay']: e=t['cap']
    return e
def run(ho_so,start=0,end=84,days_per_week=7,catchup=True,help_pct=None,thien_tai=True,phong=None,pha_ngay=None,pha_con=.7,pha_mat_quan=0.,mua=1,linh_dau=0,goi_lai=None,cu=None,moi2=None,cai_to=True,giua=0.):
    H=C['ho_so'][ho_so]; F=dict(C['cong_trinh'])
    for t in C['thoi_dai']['ds']:
        if t['mua']<=mua: F.update(t['nha_moi'])
    MO=C.get('dung_nha',{}).get('mo_o_cap_nha_chinh',{}); B={k:0 if MO else 1 for k in F}; main=1; w={'xay':3000.,'nc':0.,'quan':0.}; S=C['ngan_sach']
    jobs=[]; rjob=None; rdone=set(); eco=0; army={}; speed=0.; log=[]; inc=[]; lead=0.; hit={}; vang=0; xong=0; peak={}; ap=[]; mat=0.; tt_i=0; army={1:float(linh_dau)} if linh_dau else {}; qg=0.; old={}; du=0.; DS=C['dan_so']
    o_=lambda: DS['suc_o_theo_suc_chua']*row(main)['so_dao']*row(main)['suc_chua_dao']*(MS['suc_o_chua_cai_to']+(1-MS['suc_o_chua_cai_to'])*sum(KT.values())/len(KT)/MS['bac_cai_to'])   # cho o cua dan va linh
    nguoi=None; so_cb={}
    MS=C['mua_sau']; KT={k:MS['bac_cai_to'] for k in list(B)+['nha_chinh']}   # KT: bac cai to hop khi hau
    QT=C.get('qua_tan_thu') if not cu else None; dq=lambda q:q['luong']+q['go']+q['da']*W['da']+q['quang']*W['quang']
    if QT: w['xay']=float(dq(QT['tui_dau']))
    if cu:   # cu = dong log cuoi mua truoc: giu thanh, linh, nghien cuu, ap
        main=cu['nha']; B.update(cu['B']); r_=1. if mua%C['thoi_dai']['so_mua']==1 else C['mua_sau']['phan_linh_phai_doi_loai']; old={k:r_*v for k,v in cu['dq'].items()}; army={k:(1-r_)*v for k,v in cu['dq'].items()}; rdone=set(cu['rd']); eco=cu['eco']; ap=[list(a) for a in cu['apl']]
        for k in cu['B']: KT[k]=0
        KT['nha_chinh']=0
    ht=lambda b,thap: thap+(1-thap)*KT[b]/MS['bac_cai_to']
    hp=C['giam_thoi_gian_lien_minh'] if help_pct is None else help_pct
    def disc(L,day):
        if not catchup: return 1
        if moi2: return 1-moi2[1] if L<=moi2[0] else 1-moi2[2] if L<=moi2[0]+2 else 1
        e=era(day); g=C['giam_duoi_kip']
        return 1-g['duoi_moc'] if L<=e else 1-g['moc_cong_2'] if e and L<=e+2 else 1
    def lv(b):
        return main if b=='nha_chinh' else B[b]
    for h in range((end-start)*24):
        day=start+h//24; hod=h%24; d0=h//24; active=(d0%7)<days_per_week
        G=0.
        for b in('ruong','xuong_go','mo_da','mo_quang'): G+=(row(B[b])['sx_moi_gio_moi_loai'] if B[b] else 0)*ht(b,MS['nha_chua_cai_to'])   # san luong tinh bang diem
        load=row(main)['tai_moi_chuyen']*ht('nha_chinh',MS['chuyen_chua_cai_to'])*(1+C['nghien_cuu_kinh_te']['tang_thu_thap_moi_cap']*eco)
        if active and hod in H['phien']:
            n=len(H['phien']); T=C['thu_thap']; v=H['vong_thu_thap']; eq=0
            for i in range(v): eq+=T['he_so'][0 if i<T['moc_day_suc'] else 1 if i<T['moc_giam'] else 2]
            tv=max([1.]+[z['he_so_chuyen'] for z in C['mo_vung_giua']['vung'].values() if day+1>=z['mo_ngay']]) if giua else 1.   # giua = phan chuyen thu thap di vung giua
            day_g=load*row(main)['so_dao']*eq*(1+giua*(tv-1))
            base=row(main)['tai_moi_chuyen']
            day_g+=base*(H['tran_quai']*C['san_quai']['tai_nguyen']+C['nhiem_vu_ngay']['tai_nguyen']+H['trum']*C['trum_lien_minh']['tai_nguyen']+H['viec_tuan']*C['nhiem_vu_tuan']['moi_viec_tai_nguyen']/7)
            K=C['dao_kho']['tui_10']; E=C['su_kien']['tuan_1_moc']; TT=C['tan_thu'] if d0<C['tan_thu']['ngay'] and not cu else dict(chuyen_moi_ngay=0,phut_moi_ngay=0)
            day_g+=base*(H['dao']*K['tai_nguyen']['so']*K['tai_nguyen']['chuyen']/10+H['moc_su_kien']*E['chuyen']/7+(TT['chuyen_moi_ngay'] if d0+1>=TT.get('tai_nguyen_tu_ngay',1) else 0))
            G+=day_g/n
            speed+=(H['dao']*K['rut_ngan']['so']*K['rut_ngan']['phut']/10+H['moc_su_kien']*E['phut']/7+TT['phut_moi_ngay'])/60/n
            speed+=(H['tran_quai']*C['san_quai']['phut_rut_ngan']+C['nhiem_vu_ngay']['phut_rut_ngan']+H['trum']*C['trum_lien_minh']['phut_rut_ngan']+H['viec_tuan']*C['nhiem_vu_tuan']['moi_viec_phut']/7)/60/n
        M=[m for m in C['tiet'] if m['tu']<=day+1<=m['den']]; M=M[0] if M else dict(he_so=1,ten='')
        G*=M['he_so']; tr=row(main)['tai_moi_chuyen']; A=C['ap']
        if thien_tai and hod==20:
            for k in range(len(ap)):   # ap: san luong va nang cap
                G+=tr*A['san_luong_chuyen_ngay_moi_cap']*ap[k][0]
                if ap[k][0]<A['cap_toi_da'] and d0-ap[k][1]>=A['ngay_moi_cap']: ap[k][0]+=1; ap[k][1]=d0; w['xay']-=tr*A['chi_phi_chuyen_moi_cap']*ap[k][0]
            if len(ap)<sum(main>=x for x in A['mo_o_cap_nha']): ap.append([1,d0]); w['xay']-=tr*A['chi_phi_chuyen_moi_cap']
            if M['ten']=='Dong': w['xay']-=tr*C['suoi_am_mua_dong_chuyen_ngay']
            TT=C['thien_tai']
            for nd,loai,cap in TT['lich_mo_phong']:
                if day+1==nd and main>TT['mien_cap_nha'] and d0>=TT['mien_ngay_dau']:
                    tt_i+=1; P=H['phong_thien_tai'] if phong is None else phong; ok=tt_i<=P; q=TT['loai'][loai]; hs=TT['he_so_cap'][cap-1]
                    c_=hs*(q['phong'] if ok else q['khong']); w['xay']-=tr*(c_-TT['cuu_tro_chuyen']); mat+=tr*c_; speed+=TT['cuu_tro_phut']/60
                    om=hs*(q['om'] if ok else q['om_khong'])
                    for X_ in(army,old):
                        for k in X_: X_[k]*=1-om*TT['tu_vong_trong_so_om']
        if pha_ngay and day+1==pha_ngay and hod==0:
            peak=dict(B); peak['nha_chinh']=main; jobs=[]; army={k:v*(1-pha_mat_quan) for k,v in army.items()};  main=max(1,int(main*pha_con)); B={k:max(1,int(v*pha_con)) for k,v in B.items()}
        linh=sum(army.values())+sum(old.values())
        if nguoi is None: nguoi=o_()
        nguoi=max(linh,min(o_(),nguoi+o_()*DS['hoi_dan_ngay']/24)); dan=nguoi-linh
        G+=(dan*(DS['dan_lam_ngay']-DS['dan_an_ngay'])-linh*DS['linh_an_ngay'])/24
        if hod%6==0 and linh>dan and h>=24 and sum(inc[-24:])<linh*DS['linh_an_ngay']+dan*DS['dan_an_ngay']:   # an qua nua thu nhap, linh dong hon dan: linh bac thap ve lam dan
            x=DS['chuyen_moi_6_gio']*linh
            for k in sorted(army): c_=min(x,army[k]); army[k]-=c_; so_cb[k]=so_cb.get(k,0)+c_; x-=c_
        inc.append(G); w['xay']+=G*S['xay']; w['nc']+=G*S['nghien_cuu']; w['quan']+=G*S['quan']
        if G<0: w={k:max(0.,v) for k,v in w.items()}   # kho khong am: het luong thi linh ve lam dan, khong ghi no
        # hoan thanh
        t=float(h); on=active and hod in H['phien']; vang=0 if on else vang
        if jobs and speed>0 :
            j=max(jobs,key=lambda j:j[0]); u=min(speed,max(0,j[0]-t)); j[0]-=u; speed-=u
        for _ in range(30):
            for j in [j for j in jobs if j[0]<=t+1]:
                jobs.remove(j); xong+=1
                if j[1][:3]=='ct_': KT[j[1][3:]]+=1; hit['ct']=day+1
                elif j[1]=='nha_chinh': main+=1; hit[main]=day+1; w['xay']+=dq(QT['khi_dat_cap'][str(main)]) if QT and not peak and str(main) in QT['khi_dat_cap'] else 0
                else:
                    B[j[1]]+=1
                    if QT and B[j[1]]==1 and not peak: w['xay']+=C['dung_nha']['diem']   # hoan gia dung
                lead=min(1,t+1-j[0])
            if len(jobs)>=C['so_tho_xay'] or (not on and vang>=C['so_tho_xay']*C.get('hang_doi_xay_moi_doi',99)): break
            busy={j[1] for j in jobs}|{j[1][3:] for j in jobs if j[1][:3]=='ct_'}; cand=[]
            if cai_to:
                nc=[b for b in('nha_chinh','ruong','xuong_go','mo_da','mo_quang') if KT[b]<MS['bac_cai_to']]
                if not nc and main==25: nc=sorted([b for b in KT if KT[b]<MS['bac_cai_to']],key=lambda b:KT[b])
                nc=[b for b in nc if b not in busy]
                if nc:
                    b=nc[0]; L=lv(b); g=MS['gia_cai_to'][KT[b]]*(1 if b=='nha_chinh' else F[b]); cost=pts(L)*g
                    if cost>w['xay']: break
                    w['xay']-=cost; jobs.append([t+row(L)['gio']*C['he_so_thoi_gian']*g*(1-hp)*(MS['tuan_giao_mua_thoi_gian'] if day<0 else 1),'ct_'+b]); vang+=not on; continue
            if main<25:
                need=['tuong',C['yeu_cau_phu'][str(main+1)]]
                can={b:main for b in need}; g=C.get('dung_nha',{}).get('cap_can_lan_dau',{}).get(str(main+1))
                if g: can[need[1]]=g
                cand=[b for b in B if B[b]==0 and MO.get(b,1)<=main and b not in busy]   # nha vua mo khoa: dung ngay
                for b in need:
                    if B[b]<can[b] and b not in busy and b not in cand: cand.append(b)
                if not cand and 'nha_chinh' not in busy and all(B[b]>=can[b] for b in need): cand.append('nha_chinh')
            if not cand or cand[0] in busy or len(jobs)==1:
                eco_b=[b for b in('ruong','xuong_go','mo_da','mo_quang') if 0<B[b]<main-1 and b not in busy]
                rest=[b for b in B if 0<B[b]<main-(0 if main==25 else 4) and b not in busy]
                cand+=sorted(eco_b,key=lambda b:B[b])+sorted(rest,key=lambda b:B[b])
            if not cand: break
            b=cand[0]; L=lv(b)+1; f=1 if b=='nha_chinh' else F[b]; k=disc(L,day); f=1 if L==1 else f
            rb=L<=peak.get(b,0); X=C['xay_lai']; cost=pts(L)*f*k*(1-X['giam_chi_phi'] if rb else 1)
            if cost>w['xay']: break
            w['xay']-=cost; dur=row(L)['gio']*C['he_so_thoi_gian']*f*k*(1-hp)*(1-X['giam_thoi_gian'] if rb else 1); jobs.append([t+dur,b]); vang+=not on
        if rjob and rjob[0]<=t+1:
            if rjob[1]=='eco': eco+=1
            else: rdone.add(rjob[1])
            rjob=None
        if not rjob:
            opt=[]
            for q in C['quan'][1:]:
                if q['bac'] not in rdone and main>=q['mo'] and B['hoc_vien']>=q['hoc_vien']: opt.append((q['mo'],q['bac'],C['nghien_cuu_bac_quan'][str(q['bac'])],C.get('nghien_cuu_bac_quan_gio',C['nghien_cuu_bac_quan'])[str(q['bac'])]))
            if eco<10 and B['hoc_vien']>=2*(eco+1): opt.append((2*(eco+1),'eco',C['nghien_cuu_kinh_te']['he_so'],C['nghien_cuu_kinh_te']['he_so']))
            if opt:
                L,k,m,mg=min(opt,key=lambda o:(o[1]=='eco',o[0])); c=pts(L)*m*disc(L,day)
                if c<=w['nc']: w['nc']-=c; rjob=[t+row(L)['gio']*C['he_so_thoi_gian']*mg*disc(L,day)*(1-hp),k]; 
        # vi du thua chuyen sang quan
        cap=pts(min(25,main+1))*1.5
        if w['xay']>cap: w['quan']+=w['xay']-cap; w['xay']=cap
        if w['nc']>cap: w['quan']+=w['nc']-cap; w['nc']=cap
        tier=max([1]+list(rdone)); q=C['quan'][tier-1]; qc=q['luong']+q['go']+q['quang']*W['quang']
        cp=lambda k:(lambda z:z['luong']+z['go']+z['quang']*W['quang'])(C['quan'][k-1]); ts=3*3600.; vt=1-S['ty_le_hoi_quan']
        if h%168==0 and old:   # linh chua hop khi hau: om hang tuan, co chua
            for k in old: w['quan']-=old[k]*MS['linh_chua_hop_om_tuan']*MS['chua_om_ty_le_gia']*cp(k); old[k]*=1-MS['linh_chua_hop_om_tuan']*MS['chet_co_chua']
        for k in sorted(old,reverse=True):   # huan luyen lai cung goc, giu bac
            x=max(0,min(old[k],w['quan']*vt/(.3*cp(k)),ts/(.3*C['quan'][k-1]['giay']))); old[k]-=x; army[k]=army.get(k,0)+x; w['quan']-=x*.3*cp(k)/vt; ts-=x*.3*C['quan'][k-1]['giay']
        linh=sum(army.values())+sum(old.values()); cho=max(0,(nguoi-linh)*DS['linh_toi_da_phan_dan']-linh)/2
        for k in sorted(so_cb,reverse=True):   # goi lai dan nho nghe cu
            x=max(0,min(so_cb[k],cho,w['quan']*vt/(DS['goi_lai_chi_phi']*cp(k)))); so_cb[k]-=x; army[k]=army.get(k,0)+x; w['quan']-=x*DS['goi_lai_chi_phi']*cp(k)/vt; cho-=x
        n=max(0,min(w['quan']*vt/qc, ts/q['giay'],cho))
        w['quan']-=n*qc/vt; army[tier]=army.get(tier,0)+n; ts-=n*q['giay']
        if cho<=n+1:   # het cho: nang bac linh thap, tra phan chenh
            for k in sorted(army):
                if k<tier:
                    x=max(0,min(army[k],w['quan']*vt/(qc-cp(k)),ts/q['giay'])); army[k]-=x; army[tier]+=x; w['quan']-=x*(qc-cp(k))/vt; ts-=x*q['giay']
        if goi_lai:   # goi_lai=(phan dao moi tuan, ty le gia): linh cu huan luyen lai re hon
            if h%168==0: qg=goi_lai[0]*row(main)['suc_chua_dao']
            m=min(qg,n); r=m*qc*(1-goi_lai[1]); qg-=m; w['quan']+=r
        if hod==23:
            log.append(dict(xong=xong,ngay=day+1,nha=main,tuong=B['tuong'],hv=B['hoc_vien'],bac=tier,quan=round(sum(army.values())+sum(old.values())),an=round(linh*DS['linh_an_ngay']+dan*DS['dan_an_ngay']),dan=round(nguoi-sum(army.values())-sum(old.values())),so_cb=round(sum(so_cb.values())),chua_hop=round(sum(old.values())),sm=round(sum(C['quan'][k-1]['suc_manh']*v for k,v in army.items())+MS['linh_chua_hop_suc_manh']*sum(C['quan'][k-1]['suc_manh']*v for k,v in old.items())),du=round(w['quan']),thu=round(sum(inc[-24:])),tong=sum(inc),eco=eco,ap=len(ap),apl=[list(a) for a in ap],ct=sum(KT.values())/len(KT)/MS['bac_cai_to'],apc=sum(a[0] for a in ap),mat=mat,vi=round(w['xay']),dq={k:round(army.get(k,0)+old.get(k,0)) for k in sorted({*army,*old})},hit=dict(hit),B=dict(B),rd=sorted(rdone)))
    return log
def ra_tran(y):   # suc manh nhung linh manh nhat xep vua tat ca dao quan
    c=row(y['nha'])['so_dao']*row(y['nha'])['suc_chua_dao']; t=0
    for k in sorted(y['dq'],reverse=True): n=min(c,y['dq'][k]); c-=n; t+=n*C['quan'][k-1]['suc_manh']
    return round(t)
def tuong(ho_so,l):
    H=C['ho_so'][ho_so]; T=C['tuong']; s=T['su_thi']; g=T['huyen_thoai']; d=len(l)
    st=d*(s['hop_ngay']+H['trum']*s['moi_trum']+H['tran_quai']/s['quai_moi_manh']+H['viec_tuan']*s['moi_viec_tuan']/7)
    ht=d*g['hop_ngay']+d//7*((g['tuan_10_viec'] if H['viec_tuan']>=10 else g['tuan_6_viec'])+min(g['toi_da_trum_tuan'],H['trum_tuan_hieu_luc'])*g['moi_trum_dau_tuan']+g['truyen_mua_tuan'])
    xp=sum((60*H['tran_quai']+400)*y['nha'] for y in l)
    r=xp; lv=1; cap=min(T['cap_toi_da'],2*l[-1]['nha'])
    while lv<cap and r>=100*lv**1.8: r-=100*lv**1.8; lv+=1
    return dict(su_thi=round(st),huyen_thoai=ht,exp=round(xp),cap_1_tuong=lv)
def luc_chien(ho_so,l):
    y=l[-1]; K=C['luc_chien']; k=K['nha_chinh_he_so']; g=tuong(ho_so,l)
    ct=k*y['nha']**2+sum(k*y['B'][b]**2*f for b,f in C['cong_trinh'].items())
    nc=sum(K['nghien_cuu_quan'][str(r)] for r in y['rd'])+K['nghien_cuu_kinh_te_moi_cap']*y['eco']
    tg=10*g['cap_1_tuong']**2+K['manh_huyen_thoai']*g['huyen_thoai']+K['manh_su_thi']*g['su_thi']
    v=dict(quan=y['sm'],cong_trinh=round(ct),nghien_cuu=nc,tuong=tg); v['tong']=sum(v.values()); return v
if __name__=='__main__':
    def show(n,l,ds):
        for d in ds:
            x=[y for y in l if y['ngay']==d][0]; print(f"{n:22} ngay {d:3} nha {x['nha']:2} hv {x['hv']:2} bac {x['bac']} quan {x['quan']:7} suc manh {x['sm']:7} thu/ngay {x['thu']:9} kt {x['eco']} tong {x['tong']:.3g} {x['dq']}")
    D=[7,28,56,70,84]
    for p in('gio1','gio3','bot24'):
        l=run(p); show(p,l,D); print('  ngay dat cap',l[-1]['hit']); print('  tuong',{d:tuong(p,l[:d]) for d in D}); print('  luc chien',{d:luc_chien(p,l[:d]) for d in D}); print('  bac',{b:min(y['ngay'] for y in l if y['bac']>=b) for b in range(1,6) if any(y['bac']>=b for y in l)}); print('  tran vien tro/thu ngay',[(d,round(C['vien_tro']['nhan_toi_da_chuyen_ngay']*row(l[d-1]['nha'])['tai_moi_chuyen']/l[d-1]['thu'],3)) for d in D])
    show('gio1 khong thoi dai',run('gio1',catchup=False),D)
    show('gio3 khong thoi dai',run('gio3',catchup=False),D)
    show('gio1 5 ngay/tuan',run('gio1',days_per_week=5),D)
    for s in(28,42):
        for p in('gio1','gio3'):
            show(f'{p} vao ngay {s}',run(p,start=s),[s+7,s+14,70])
            show(f'{p} vao {s} ko bu',run(p,start=s,catchup=False),[70])
