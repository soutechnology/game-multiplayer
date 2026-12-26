# do_tay.py <canh> <mốc,mốc>: góc cổ tay so với thế duỗi của mô hình. gap: gập lòng/mu bàn tay, lech: nghiêng về ngón cái/ngón út, xoan: xoắn cẳng tay (độ); hut: hụt tầm với (mm)
import sys,importlib.util,bpy,os,gc,math,numpy as np
k=sys.argv[1]; ms=[int(x) for x in sys.argv[2].split(',')] if len(sys.argv)>2 else range(0,300,20); sys.argv=['x',k]
sp=importlib.util.spec_from_file_location('cc',os.environ.get('MA',os.path.join(os.path.dirname(os.path.abspath(__file__)),'canh.py'))); C=importlib.util.module_from_spec(sp); sp.loader.exec_module(C)
K,ham,_=C.HE[k](); O=C.dung(1); K.may(O); ham(0); z=next(o for o in gc.get_objects() if type(o).__name__=='Tuong')
def goc(b,f,R=None):
    Y=z.TAY[b]; hr=(z.H['middle_01_'+b]-z.H['hand_'+b]).normalized(); a=Y['a'].normalized(); h=(hr-a*hr.dot(a)).normalized(); n=a.cross(h); n=n if n.dot(Y['n'])>0 else -n
    v=(R.inverted()@f if R else f).normalized(); return math.degrees(math.atan2(v.dot(n),v.dot(h))),math.degrees(math.asin(max(-1,min(1,v.dot(a)))))
for j in ms:
    ham(j/60); s=f'KQ {k} {j:3d}'
    for b in 'rl':
        f0=goc(b,z.H['hand_'+b]-z.H['lowerarm_'+b]); f=goc(b,z.X['hand_'+b]-z.X['lowerarm_'+b],z.R['hand_'+b]); s+=f' | {b} gap {f[0]-f0[0]:4.0f} lech {f[1]-f0[1]:4.0f} xoan {z.XO[b]:4.0f}'
    print(s,flush=True)
