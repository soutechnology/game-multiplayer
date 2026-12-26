# lx.sh <module> [góc]: danh 7, nga 5, di 6, dung 2
cd /tmp/tr; export LAM=/tmp/tr; m=$1; g=${2:--40 -100}; mkdir -p v/$m; for x in "danh 7" "nga 5" "di 6" "dung 2"; do set -- $x; echo "$1 $2"; done | xargs -P4 -I{} bash -c 'set -- {}; nice /tmp/v/bin/python - '"$m"' $1 $2 '"$g"' > v/'"$m"'/l_$1 2>&1 <<P
import sys,os,importlib; sys.path.insert(0,"/tmp/tr"); m,a,*r=sys.argv[1:]; sys.argv=["x"]; B=importlib.import_module(m); os.makedirs("/tmp/tr/v/"+m+"/v",exist_ok=True); os.environ["LAM"]="/tmp/tr/v/"+m; from soi import to; to(B,[a]+r,cao=.48,xa=2.8,cu=66)
P'
grep -h "NAM" v/$m/l_dung; grep -H "Error\|THIEU" v/$m/l_* | cut -c1-200
/tmp/v/bin/python - $m <<'P'
import sys; from PIL import Image
m=sys.argv[1]; a=[Image.open(f'/tmp/tr/v/{m}/v/s_{k}.jpg') for k in ('danh','nga','di','dung')]; o=Image.new('RGB',(420*7,640*3)); o.paste(a[0],(0,0)); o.paste(a[1],(0,640)); o.paste(a[3],(420*5,640)); o.paste(a[2],(0,1280)); o.resize((1960,1280)).save(f'/tmp/tr/v/x_{m}.jpg')
P
