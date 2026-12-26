# bash that.sh <MAU> <cỡ %> "<ảnh>" <mã...>: ghép ra ra/that.png, mỗi lính một hàng
cd "$(dirname "$0")"; export RA=$PWD/ra MAU=$1 TO=$2 ANH="$3"; shift 3
echo "$@" | tr ' ' '\n' | xargs -P4 -I{} sh -c 'LINH={} timeout 560 ${BLENDER_PY:-python3} -W ignore that.py > ra/that_{}.log 2>&1'
for t in "$@"; do grep -H "LECH" ra/that_$t.log; grep -H -B4 Error ra/that_$t.log | cut -c1-400; done
python3 -c "
import sys,os; from PIL import Image
K=os.environ['ANH'].replace('tay','t0 t1 t2 t3 t4 t5').split(); T=sys.argv[1:]; H=600 if 'than' in K else 330; W=sum(int(H*.75) if k=='than' else H for k in K); doc='than' in K and len(T)>1; S=Image.new('RGB',(W*(len(T) if doc else 1),H*(1 if doc else len(T))))
for i,t in enumerate(T):
    x=W*i if doc else 0
    for k in K:
        w=int(H*.75) if k=='than' else H
        try: S.paste(Image.open(f'ra/that_{t}_{k}.png').convert('RGB').resize((w,H),Image.LANCZOS),(x,0 if doc else H*i))
        except Exception as e: print(e)
        x+=w
S.save('ra/that.png')" "$@"
