#!/bin/bash
# LAM=<thư mục làm việc, có sẵn .py và .glb> quay.sh <mô-đun...>: quay lần lượt từng con, 4 tiến trình
cd $LAM; export CO=800,600 DUNG=2
for m in "$@"; do mkdir -p $m/v; rm -f $m/v/{dung,di,danh,nga}_[0-9]*.jpg $m/v/nen_*.png
cat > chay_$m.py <<P
import sys,os,importlib; sys.path.insert(0,'$LAM'); sys.argv=['x']; os.environ['LAM']='$LAM'; importlib.import_module('$m'); os.environ['LAM']='$LAM/$m'
src=open('$LAM/phim_nguoi.py').read(); sys.argv=['phim','$m']+os.environ['VIEC'].split(); exec(compile(src,'phim','exec'))
P
VIEC=nen nice python chay_$m.py > $m/v/nen.log 2>&1
for k in 0 1 2 3; do VIEC="phan $k 4" nice python chay_$m.py > $m/v/p$k.log 2>&1 & done; wait; echo "XONG $m" >> quay.log; done
