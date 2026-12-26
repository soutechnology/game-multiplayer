#!/bin/bash
# Trực máy chủ: mỗi giờ sao lưu, mỗi ngày khôi phục thử, mỗi phút ghi tình trạng cho báo động bên ngoài đọc.
#   van-hanh                         chạy mãi
#   van-hanh sao-luu [ghi-chu]       sao lưu ngay, in tên tệp
#   van-hanh khoi-phuc-thu [tệp]     dựng thử bản sao lưu ở một cơ sở dữ liệu tạm, rồi xóa bản tạm
#   van-hanh khoi-phuc <tệp>         thay dữ liệu đang có bằng bản sao lưu; game phải đang tắt
set -uo pipefail
# Giờ Việt Nam. Viết kiểu này thì không cần bộ dữ liệu múi giờ.
export TZ=ICT-7
NOI=/sao-luu
GIU_GIO=48     # giữ mọi bản trong chừng này giờ
GIU_NGAY=30    # sau đó giữ mỗi ngày một bản, tới chừng này ngày
umask 077

noi() { echo "$(date '+%d/%m %H:%M:%S') $*" >&2; }
moi_nhat() { find "$NOI" -maxdepth 1 -name '*.dump' | sort | tail -1; }
tuoi_phut() { [ -e "$1" ] && echo $(( ($(date +%s) - $(stat -c %Y "$1")) / 60 )) || echo 999999; }

sao_luu() {
  local tep
  tep="$NOI/trieu-rut-$(date +%Y%m%d-%H%M%S)${1:+-$1}.dump"
  # Ghi ra tên tạm trước, nên bản dở dang không bao giờ bị tưởng là bản tốt.
  if pg_dump --format=custom --file="$tep.dang-ghi" && pg_restore --list "$tep.dang-ghi" >/dev/null; then
    mv "$tep.dang-ghi" "$tep"
    noi "Đã sao lưu $(basename "$tep"), $(du -h "$tep" | cut -f1)"
    basename "$tep"
  else
    rm -f "$tep.dang-ghi"
    noi "LỖI: chưa sao lưu được"
    return 1
  fi
}

# Dựng một bản sao lưu vào cơ sở dữ liệu tên $2, dừng ngay ở lỗi đầu tiên, rồi xem có đủ những bảng game cần không.
dung_vao() {
  dropdb --if-exists --force "$2" && createdb "$2" \
    && pg_restore --exit-on-error --no-owner --dbname="$2" "$1" \
    && [ "$(psql -d "$2" -Atc 'select (select count(*) from lands) > 0 and (select count(*) from players) = (select count(*) from camps)')" = t ]
}

khoi_phuc_thu() {
  local tep="${1:-$(moi_nhat)}" ket_qua=1
  [ -n "$tep" ] && [ -f "$tep" ] || { noi "LỖI: không có bản sao lưu để thử"; return 1; }
  if dung_vao "$tep" game_thu_khoi_phuc; then
    noi "Khôi phục thử $(basename "$tep"): được, có $(psql -d game_thu_khoi_phuc -Atc 'select count(*) from players') người chơi"
    ket_qua=0
  else
    noi "LỖI: khôi phục thử $(basename "$tep") hỏng"
  fi
  dropdb --if-exists --force game_thu_khoi_phuc
  return $ket_qua
}

khoi_phuc() {
  [ -f "$1" ] || { noi "Không có tệp $1"; return 1; }
  # Dựng xong hẳn ở bên cạnh rồi mới đổi tên, nên bản sao lưu hỏng thì dữ liệu đang có vẫn nguyên.
  dung_vao "$1" game_moi || { dropdb --if-exists --force game_moi; noi "LỖI: bản này hỏng, dữ liệu đang có vẫn giữ nguyên"; return 1; }
  psql -d postgres -v ON_ERROR_STOP=1 -q -c 'alter database game rename to game_cu' -c 'alter database game_moi rename to game' || return 1
  dropdb --force game_cu
  noi "Đã khôi phục từ $(basename "$1")"
}

don_ban_cu() {
  local ngay_truoc="" tep ngay
  find "$NOI" -maxdepth 1 -name '*.dang-ghi' -mmin +120 -delete
  find "$NOI" -maxdepth 1 -name '*.dump' -mtime +"$GIU_NGAY" -delete
  while read -r tep; do
    ngay=$(basename "$tep" | cut -c11-18)
    if [ "$ngay" = "$ngay_truoc" ]; then rm -f "$tep"; fi
    ngay_truoc=$ngay
  # Bản có ghi chú, như bản trước khi cập nhật, thì không bị gộp theo ngày.
  done < <(find "$NOI" -maxdepth 1 -name 'trieu-rut-????????-??????.dump' -mmin +$((GIU_GIO * 60)) | sort)
}

chep_xa() {
  [ -n "${SAO_LUU_XA:-}" ] || return 0
  # Chỉ chép thêm, không đồng bộ: thư mục ở đây có bị xóa thì bản ở xa vẫn còn.
  if rclone copy "$NOI" "$SAO_LUU_XA" --include '*.dump' --log-level ERROR; then
    touch "$NOI/.da-chep-xa"
    rclone delete "$SAO_LUU_XA" --include 'trieu-rut-*.dump' --min-age "${GIU_NGAY}d" --log-level ERROR || true
  else
    noi "LỖI: chưa chép được sang $SAO_LUU_XA"
    return 1
  fi
}

ghi_tinh_trang() {
  local loi=() trong
  trong=$(df -P "$NOI" | awk 'NR==2 { print 100 - $5 }')
  pg_isready -q || loi+=(csdl-tat)
  [ "$(tuoi_phut "$(moi_nhat)")" -lt 180 ] || loi+=(sao-luu-tre)
  [ "$(tuoi_phut "$NOI/.da-thu")" -lt 3000 ] || loi+=(khoi-phuc-thu-hong)
  [ -z "${SAO_LUU_XA:-}" ] || [ "$(tuoi_phut "$NOI/.da-chep-xa")" -lt 1440 ] || loi+=(chep-xa-hong)
  [ "${trong:-0}" -ge 10 ] || loi+=(sap-day-o-dia)
  [ "${#loi[@]}" -gt 0 ] || loi=(tot)
  echo "$(date +%s) ${loi[*]}" > /tinh-trang/moi && chmod 644 /tinh-trang/moi && mv /tinh-trang/moi /tinh-trang/tinh-trang.txt
}

# Lần đầu cài, cơ sở dữ liệu còn trống cho tới khi game tạo bảng và bản đồ. Sao lưu lúc đó là vô ích.
co_du_lieu() { [ "$(psql -Atc 'select count(*) from lands' 2>/dev/null || echo 0)" -gt 0 ]; }

truc() {
  local lan_thu_cuoi=0 lan_luu_cuoi=0 gio
  chmod 755 /tinh-trang
  until co_du_lieu; do echo "$(date +%s) chua-co-du-lieu" > /tinh-trang/tinh-trang.txt; chmod 644 /tinh-trang/tinh-trang.txt; sleep 5 & wait $!; done
  while true; do
    gio=$(date +%s)
    # Hỏng thì 10 phút sau thử lại, không đợi hết giờ.
    if [ "$(tuoi_phut "$(moi_nhat)")" -ge 60 ] && [ $((gio - lan_luu_cuoi)) -ge 600 ]; then
      lan_luu_cuoi=$gio
      if sao_luu >/dev/null; then don_ban_cu; chep_xa; fi
    fi
    if [ "$(tuoi_phut "$NOI/.da-thu")" -ge 1440 ] && [ $((gio - lan_thu_cuoi)) -ge 3600 ]; then
      lan_thu_cuoi=$gio
      if khoi_phuc_thu; then touch "$NOI/.da-thu"; fi
    fi
    ghi_tinh_trang
    sleep 60 & wait $!
  done
}

case "${1:-truc}" in
  truc) trap 'exit 0' TERM INT; truc ;;
  sao-luu) sao_luu "${2:-}" ;;
  khoi-phuc-thu) khoi_phuc_thu "${2:+$NOI/$2}" && touch "$NOI/.da-thu" ;;
  khoi-phuc) khoi_phuc "$NOI/${2:?Thiếu tên tệp}" ;;
  *) echo "Không hiểu lệnh $1" >&2; exit 2 ;;
esac
