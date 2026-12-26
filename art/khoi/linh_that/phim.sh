# phim.sh RONG MAU "dt:i,.." ...  (mỗi cụm một tiến trình, tối đa 3)
R=$1; M=$2; shift 2; i=0
for q in "$@"; do i=$((i+1)); PHIM="$q" RONG=$R MAU=$M /home/user/bl/bin/python -W ignore ${F:-phu_anh.py} > /tmp/ph$i.log 2>&1 & done; wait; grep -h "Error" /tmp/ph?.log; ls /tmp/phim/*.png | wc -l
