"""Xuất một lính ra GLB nhẹ: thân và đồ nghề chung một khung xương, năm động tác 60 dáng mỗi giây.
python xuat_linh.py mã   (cần co-xuong.glb, do.npz, do.png trong NHA/<mã>/). BLEND=1 để lưu thêm .blend"""
import sys
from bo_linh import *
import linh, xuat_chung as xc
ma = sys.argv[1]; MAT, TEXC, RA = int(os.environ.get('MAT', 16000)), int(os.environ.get('TEXC', 1024)), os.environ.get('RA', f'{NHA}/{ma}/cu-dong.glb'); B = BO[ma]()
s = canh(); n = linh.Linh(f'{NHA}/{ma}/co-xuong.glb', B.cao); n.can_vay(*B.vay); D = Dich(n); xc.do(n, ma, B); C = B.dong(D); s.render.fps = 60; print('KHUNG', {k: len(q) for k, q in C.items()}, flush=True)
xc.nhe(n, MAT, TEXC); xc.ghi(n, B, C, RA)
