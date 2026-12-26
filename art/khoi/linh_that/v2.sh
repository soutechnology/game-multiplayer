#!/bin/bash
# v2.sh : mô phỏng (nếu SIM=1) hai phần song song rồi chụp
cd "$(dirname "$0")"; PY="${BLENDER_PY:-python3} -W ignore"
L(){ grep -v "^Fra\|Saved\|Time\|^$" | tail -${1:-6}; }
if [ -n "$SIM" ]; then (PHAN=d $PY vach2.py 2>&1 | L 4)& (PHAN=t $PY vach2.py 2>&1 | L 4)& wait; fi
$PY vach2.py 2>&1 | L 9
python3 -c "
from PIL import Image
c=Image.new('RGB',(1950,1440)); x={'than':(0,0),'mat':(725,0),'tay':(1450,0),'nua':(725,725),'sau':(0,0),'can':(0,0),'tayt':(725,0),'hong':(0,725),'tay2':(0,0),'tay3':(725,0)}
import os
for k in os.environ.get('ANH','than mat').split(): c.paste(Image.open(f'/tmp/v2_{k}.png').convert('RGB'),x[k])
c.save('/tmp/v2.png')"
