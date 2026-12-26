"""python khung.py <khung|nut|nutphu|o|phe> <tệp ra không đuôi> <rộng> <mẫu> : bộ khung đá và đồng rèn của trang đầu, nền trong.
khung, nut, nutphu, o cắt được 9 mảnh. phe ra năm huy hiệu <ra>_<phe>.png"""
import sys,os
GOI=os.path.join(os.path.dirname(os.path.abspath(__file__)),'ten.py')
if not os.path.exists(GOI): GOI='/home/user/game-multiplayer/art/khoi/trang_dau/ten.py'
CAI,RA0,RONG,MAU0=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); sys.argv=['x','x',str(RONG),str(MAU0)]
exec(open(GOI).read().split('# Đĩa đá mặt trời')[0])
from shapely.geometry import box
def dong_ren(ten='dong',a='#c79247',b='#5f3a18',xanh=.35,nham=.34,bua=26):
    """Đồng rèn: mặt búa lấm tấm, cạnh mòn sáng, kẽ xỉn xanh."""
    v=V(ten,Metallic=.92); d=v.tt('d'); g=v.on(3.2,8); bu=v.n('TexVoronoi',0,{'Vector':v.P(),'Scale':bua},feature='SMOOTH_F1'); h=v.on(40,4)
    c=v.tron(v.ti(g,.34,.66),b,a); c=v.tron(v.ti(d,.0,.05,.75,0),c,'#f3cf8c'); c=v.tron(v.toan('MULTIPLY',v.ti(v.on(5,9),.55,.70),xanh),c,'#4d6a58')
    v.dat('Base Color',c).dat('Roughness',v.ti(v.on(7,7),.3,.7,nham-.10,nham+.22)).dat('Normal',v.go(h,.12,.01,v.go(bu,.34,.035))); return v.m
def bazan(ten='bazan',a='#17151a',b='#39343c',co=1.1,nham=.62):
    v=V(ten,Roughness=nham); g=v.on(co,10); m=v.on(9,10); vo=v.n('TexVoronoi',0,{'Vector':v.n('VectorMath',0,{0:v.P(),1:v.n('VectorMath',0,{0:v.n('TexNoise',1,{0:v.P(),2:2.,3:7}),1:(.9,.9,.9)},operation='MULTIPLY')},operation='ADD'),'Scale':co*.55},feature='DISTANCE_TO_EDGE')
    c=v.tron(v.ti(g,.34,.68),a,b); c=v.tron(v.ti(m,.58,.72,0,.35),c,'#6a5f5e'); c=v.tron(v.ti(vo,0,.010),'#050406',c); c=v.tron(v.ti(v.tt('d'),0,.045,.6,0),c,'#8a7f7c')
    v.dat('Base Color',c).dat('Normal',v.go(v.toan('ADD',m,v.toan('MULTIPLY',v.ti(vo,0,.02),.5)),.55,.03)); return v.m
def men(ten,a,b):
    v=V(ten,Roughness=.2); g=v.on(2.6,8); c=v.tron(v.ti(g,.35,.65),a,b); v.dat('Base Color',c).dat('Coat Weight',.6).dat('Coat Roughness',.12).dat('Normal',v.go(v.on(6,5),.25,.03)).dat('Emission Color',b).dat('Emission Strength',.10); return v.m
def me(g,seed,n=26,lo=.02,hi=.055):
    """Sứt mẻ ngẫu nhiên quanh mép."""
    r=RS(seed)
    for _ in range(n):
        p=g.exterior.interpolate(r.uniform(0,g.exterior.length)); a=r.uniform(0,6.28); l=r.uniform(lo,hi); g=g.difference(Polygon([(p.x+l*math.cos(a+b),p.y+l*math.sin(a+b)) for b in (0,2.1,4.0)]))
        if g.geom_type!='Polygon': g=max(g.geoms,key=lambda e:e.area)
    return g
def vat(w,h,c): return Polygon([(-w+c,-h),(w-c,-h),(w,-h+c),(w,h-c),(w-c,h),(-w+c,h),(-w,h-c),(-w,-h+c)])
def goc4(f): return unary_union([co_(f,sx,sy,origin=(0,0)) for sx in (1,-1) for sy in (1,-1)])
def dinh(pts,r,m,z):
    for x,y in pts: cau((x,y,z),(r,r,r*.62),m)
def chup(ra,rong,cao):
    C=bpy.data.cameras.new('c'); C.type='ORTHO'; o=bpy.data.objects.new('c',C); bpy.context.collection.objects.link(o); s.camera=o; C.ortho_scale=max(rong,cao); o.location=(0,0,12); s.render.resolution_x,s.render.resolution_y=RONG,round(RONG*cao/rong); s.cycles.samples=MAU0; i=s.render.image_settings; i.file_format='PNG'; i.color_mode='RGBA'; s.render.filepath=ra; bpy.ops.render.render(write_still=True)
def sang(k=1.):
    troi((1,.93,.82),(.30,.28,.34),(.05,.04,.07),.55*k); den((-3,5,6),620*k,(1,.88,.68),2.2,(0,0,0)); den((5,3,4),300*k,(.55,.62,1),2.,(0,0,0)); den((0,-5,4),170*k,(1,.45,.20),3,(0,0,0))
DG=dong_ren(); DT=dong_ren('dongtoi','#8a5e2c','#2f1c0e',.5,.42)
if CAI=='khung':
    g=me(vat(2.0,2.0,.34),7,46); noi_hinh(g,bazan(),lambda d:np.minimum(d,.05)*1.1,0,.2,None,.006,.02,.003)
    vien=vat(1.86,1.86,.36).difference(vat(1.73,1.73,.32)); noi_hinh(vien,DG,lambda d:np.minimum(d,.05)*1.1,.09,.08,None,.005)
    noi_hinh(vat(1.66,1.66,.30).difference(vat(1.625,1.625,.29)),DT,lambda d:np.minimum(d,.02),.08,.05,None,.004)
    # ke góc: tấm đồng bản lớn có mũi giáo chĩa ra
    ke=Polygon([(1.22,1.98),(1.60,2.02),(1.74,1.98),(1.98,1.74),(2.02,1.60),(1.98,1.22),(1.80,1.34),(1.76,1.52),(1.52,1.76),(1.34,1.80)]); mui=Polygon([(1.62,1.86),(1.86,1.62),(2.20,2.20)])
    noi_hinh(goc4(ke),DG,lambda d:np.minimum(d,.06)*1.2,.17,.12,None,.005); noi_hinh(goc4(mui),xuong('x1','#efe0bd','#94703f'),lambda d:np.minimum(d,.14)*.9,.13,.05,None,.005)
    P=[(1.40,1.89),(1.89,1.40),(1.70,1.70)]; dinh([(x*a,y*b) for x,y in P for a in (1,-1) for b in (1,-1)],.052,DT,.26)
    sang(); chup(RA0+'.png',4.5,4.5)
if CAI in('nut','nutphu'):
    w,h=2.6,.52; mui=lambda k,t:Polygon([(-w+.42-k*.3,-h+k),(w-.42+k*.3,-h+k),(w-k*1.25,0),(w-.42+k*.3,h-k),(-w+.42-k*.3,h-k),(-w+k*1.25,0)])
    noi_hinh(me(mui(0,0),3,20,.02,.04),bazan('bz','#141217','#322d33',2.),lambda d:np.minimum(d,.05),0,.15,None,.005)
    noi_hinh(mui(.05,0).difference(mui(.14,0)),DG,lambda d:np.minimum(d,.05)*1.2,.07,.08,None,.004)
    M=men('men',*(('#74130c','#a5241a') if CAI=='nut' else ('#22303a','#354a56')))
    noi_hinh(mui(.15,0),M,lambda d:np.minimum(d,.16)*.55,.05,.08,None,.005)
    sang(1.05); chup(RA0+'.png',5.4,1.2)
if CAI=='o':
    w,h=2.6,.42; g=vat(w,h,.12); noi_hinh(g.difference(vat(w-.075,h-.075,.09)),DT,lambda d:np.minimum(d,.04)*1.2,.05,.1,None,.004)
    v=V('long',Roughness=.8); v.dat('Base Color',v.tron(v.ti(v.on(3,9),.35,.7),'#08070a','#17141a')).dat('Normal',v.go(v.on(12,9),.4,.02)); noi_hinh(vat(w-.03,h-.03,.1),v.m,lambda d:0*d,-.06,.05,None,.006)
    dinh([(x*a,0) for a in (1,-1) for x in (w-.038,)],.03,DG,.1); sang(); chup(RA0+'.png',5.3,.94)
if CAI=='phe':
    # biểu tượng từng phe, vẽ trong khung bán kính 1
    q=lambda *P:Polygon(P)
    la=nanh([(0,-.72),(-.75,-.05),(.02,.86)],.0,.0); t=np.linspace(0,1,40)
    la=Polygon(np.r_[np.c_[-.50*np.sin(np.pi*t**.8),-.62+1.45*t],np.c_[.50*np.sin(np.pi*t[::-1]**.8),-.62+1.45*t[::-1]]]); gan=unary_union([LineString([(0,-.9),(0,.62)]).buffer(.035)]+[LineString([(0,y),(sx*.40,y+.30)]).buffer(.026) for y in (-.36,-.10,.16) for sx in (1,-1)])
    H={'lam_uoc':unary_union([la.difference(gan),LineString([(0,-.92),(0,-.60)]).buffer(.05)]),
       'thach_tran':unary_union([q((-.92,-.62),(-.30,.52),(-.14,.36),(.12,.84),(.92,-.62)).difference(LineString([(.12,.84),(-.05,.20),(.14,-.05),(-.08,-.62)]).buffer(.035)),box(-.92,-.86,.92,-.70)]),
       'hai_dang':unary_union([q((-.24,-.42),(.24,-.42),(.15,.36),(-.15,.36)),box(-.26,.38,.26,.46),q((-.17,.48),(.17,.48),(.17,.68),(0,.90),(-.17,.68))]+[LineString([(sx*.30,.58),(sx*.84,.58+dy)]).buffer(.045) for sx in (1,-1) for dy in (-.16,.20)]+[LineString([(x,y+.085*math.sin(x*8.)) for x in np.linspace(-.86,.86,60)]).buffer(.055) for y in (-.58,-.80)]),
       'ky_nguyen':unary_union([q((0,.98),(.21,.46),(.075,.26),(.075,-.92),(-.075,-.92),(-.075,.26),(-.21,.46)),nanh([(.08,.18),(.60,.10),(.86,-.52)],.13),nanh([(.08,-.06),(.46,-.16),(.60,-.72)],.11),nanh([(-.08,.18),(-.60,.10),(-.86,-.52)],.13),nanh([(-.08,-.06),(-.46,-.16),(-.60,-.72)],.11)]),
       'sa_lu':unary_union([Point(0,.10).buffer(.34)]+[co_(q((-.075,.42),(.075,.42),(0,.84)),1,1,origin=(0,0)) and translate(__import__('shapely.affinity',fromlist=['rotate']).rotate(q((-.085,.40),(.085,.40),(0,.80)),a,origin=(0,0)),0,.10) for a in range(-120,121,30)]+[LineString([(x,-.58+.10*math.sin(x*3.4+1)) for x in np.linspace(-.92,.92,60)]).buffer(.06),LineString([(x,-.82+.08*math.sin(x*3.4+2.2)) for x in np.linspace(-.80,.80,60)]).buffer(.05)])}
    MAU_={'lam_uoc':('#12331a','#2f7a3c'),'thach_tran':('#271a4a','#5b3fa6'),'hai_dang':('#0c2a47','#1f6aa8'),'ky_nguyen':('#4f0c10','#b3241c'),'sa_lu':('#5a3607','#c98512')}
    luc=lambda r:Polygon([(r*math.cos(a),r*math.sin(a)) for a in np.arange(8)*math.pi/4+math.pi/8]); BZ=bazan('bz','#17151a','#3a353c',2.); sang(1.1)
    noi_hinh(me(luc(1.55),5,16,.03,.06),BZ,lambda d:np.minimum(d,.06),0,.2,None,.007); noi_hinh(luc(1.46).difference(luc(1.24)),DG,lambda d:np.minimum(d,.08)*1.1,.08,.1,None,.006); dinh([(1.36*math.cos(a),1.36*math.sin(a)) for a in np.arange(8)*math.pi/4],.05,DT,.17)
    X1=xuong('xh','#fff0cf','#b08648')
    for p,g in H.items():
        a=noi_hinh(luc(1.23),men('m'+p,*MAU_[p]),lambda d:.04-.06*S(d/.35),.03,.1,None,.008); b=noi_hinh(co_(g,.98,.98,origin=(0,0)).buffer(0),X1,lambda d:np.minimum(d,.09)*1.3,.02,.1,None,.006)
        chup(f'{RA0}_{p}.png',3.2,3.2); bpy.data.objects.remove(a); bpy.data.objects.remove(b)
