# dx.sh <module...>: dò xuyên cả bốn động tác, in chỗ xấu
cd /tmp/tr; export LAM=/tmp/tr; for m in "$@"; do for x in "danh 15" "nga 7" "di 7" "dung 4"; do echo "$m $x"; done; done | xargs -P4 -L1 bash -c 'nice timeout 280 /tmp/v/bin/python xuyen.py $0 $1 $2 > v/dx_$0_$1.log 2>&1'
for m in "$@"; do echo "== $m"; grep -h "×\|lún\|CỔ\|HỤT\|Error" $(for a in danh nga di dung; do echo v/dx_${m}_$a.log; done) | cut -c1-230; done
