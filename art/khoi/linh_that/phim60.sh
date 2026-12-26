# RONG MAU "dt:.." ... (mỗi cụm một tiến trình)
R=$1; M=$2; shift 2; i=0
for q in "$@"; do i=$((i+1)); PHIM="$q" RONG=$R MAU=$M /home/user/bl/bin/python -W ignore ${F:-dong_bo.py} > /tmp/p60_$i.log 2>&1 & done; wait; grep -h -A3 "Error" /tmp/p60_?.log; grep -h "^KHUNG\|^THE\|^XONG" /tmp/p60_?.log
