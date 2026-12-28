#!/bin/bash
# Chạy Kỷ Nguyên Bá Chủ trên máy chủ thật (Linux). Hướng dẫn từng bước: HUONG-DAN-MAY-CHU.md
#   bash may-chu.sh cai-dat                        cài lần đầu, hỏi tên miền rồi bật game
#   bash may-chu.sh cap-nhat                       tải bản mới, sao lưu rồi mới đổi
#   bash may-chu.sh mo-cua "2027-01-10 19:00"      hẹn giờ mở beta, giờ Việt Nam
#   bash may-chu.sh trang-thai | nhat-ky           xem đang chạy ra sao
#   bash may-chu.sh quan-tri [tat] | mat-khau-quan-tri   trang quản trị
#   bash may-chu.sh quan-tri-domain [tat]         mở trang quản trị ở tên miền riêng, khóa bằng Cloudflare Access
#   bash may-chu.sh tra-cuu …                       tra sổ của cải và dấu hiệu gian lận, xem docs/so-cua-cai.md
#   bash may-chu.sh sao-luu | khoi-phuc [tệp]      sao lưu ngay, hoặc quay về một bản sao lưu
#   bash may-chu.sh an-dia-chi [tat]              giấu địa chỉ IP của máy này sau Cloudflare
#   bash may-chu.sh chung-chi [tu-ky | tat]        đổi chứng chỉ khi dùng proxy của Cloudflare
#   bash may-chu.sh bat | tat                      bật, tắt, giữ nguyên dữ liệu
set -uo pipefail
cd "$(dirname "$0")" || exit 1
RIENG=may-chu-rieng
CAU_HINH=$RIENG/cau-hinh.env

dung_lai() { printf '\n%s\n\n' "$1" >&2; exit 1; }
dc() {
  local them=()
  [ -z "$(doc TUNNEL_TOKEN)" ] || them+=(--profile an-dia-chi)
  [ -z "$(doc ADMIN_TUNNEL_TOKEN)" ] || them+=(--profile quan-tri --profile quan-tri-domain)
  docker compose --env-file "$CAU_HINH" -f compose.yaml -f compose.may-chu.yaml "${them[@]}" "$@"
}
# Đọc từng dòng thay vì `source`, để ký tự lạ trong tệp không bị chạy như lệnh.
doc() { sed -n "s/^$1=//p" "$CAU_HINH" | tail -1; }
# Đặt một dòng trong tệp cấu hình, thay dòng cũ nếu có.
dat() {
  local moi
  moi=$(grep -v "^$1=" "$CAU_HINH")
  (umask 077 && printf '%s\n%s=%s\n' "$moi" "$1" "$2" > "$CAU_HINH.moi") && mv "$CAU_HINH.moi" "$CAU_HINH"
}
ngau_nhien() { od -An -tx1 -N24 /dev/urandom | tr -d ' \n'; }
hoi_chac() {
  local tra_loi
  printf '%s\nGõ %s để làm tiếp: ' "$1" "$2"
  read -r tra_loi
  [ "$tra_loi" = "$2" ] || dung_lai "Đã thôi, chưa có gì thay đổi."
}
dang_chay() { [ -n "$(dc ps --status running -q "$1" 2>/dev/null)" ]; }

can_docker() {
  command -v docker >/dev/null || dung_lai "Máy chưa có Docker. Cài theo https://docs.docker.com/engine/install/ rồi chạy lại lệnh này."
  docker info >/dev/null 2>&1 || dung_lai "Chưa dùng được Docker. Hãy thử lại với sudo: sudo bash may-chu.sh $LENH"
  docker compose version >/dev/null 2>&1 || dung_lai "Docker thiếu phần Compose. Cài gói docker-compose-plugin rồi chạy lại."
}

# In tên chương trình đang giữ một cổng TCP trên máy này. Cổng còn rảnh thì không in gì.
ai_giu_cong() {
  (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null || return 0
  ss -Hltnp "sport = :$1" 2>/dev/null | sed -n 's/.*users:(("\([^"]*\)".*/\1/p' | head -1 | grep . || echo "một chương trình khác"
}

bat() {
  local viec=(game web van-hanh)
  # Khóa giữa Caddy và máy chủ API. Muốn đổi khóa thì xóa dòng này trong tệp cấu hình rồi chạy lại lệnh bat.
  [ -n "$(doc GATE_KEY)" ] || dat GATE_KEY "$(ngau_nhien)"
  [ -z "$(doc TUNNEL_TOKEN)" ] || viec+=(duong-ham)
  [ -z "$(doc ADMIN_TUNNEL_TOKEN)" ] || viec+=(admin duong-ham-quan-tri)
  dc up -d --wait db || { dc logs --tail 20 db; dung_lai "Chưa bật được cơ sở dữ liệu."; }
  # Mật khẩu chỉ được đặt lúc tạo dữ liệu lần đầu. Đặt lại mỗi lần bật để tệp cấu hình luôn đúng, kể cả khi máy từng chạy bản chơi thử.
  printf "alter user game password '%s';\n" "$(doc DB_PASSWORD)" | dc exec -T db psql -q -v ON_ERROR_STOP=1 -U game -d game >/dev/null || dung_lai "Chưa đặt được mật khẩu cơ sở dữ liệu."
  if ! dc up -d --wait "${viec[@]}"; then
    dc logs --tail 30 game web
    dung_lai "Chưa bật được game. Hãy gửi lại phần chữ ở trên để được giúp, nhớ xóa tên miền nếu muốn giữ kín."
  fi
}

# Chạy một việc rồi thôi. Cắt bàn phím khỏi nó, không thì nó nuốt mất câu trả lời người dùng gõ cho câu hỏi kế tiếp.
chay_rieng() { dc run --rm -T --no-deps "$@" </dev/null; }
sao_luu() { chay_rieng van-hanh sao-luu "${1:-}"; }

cai_dat() {
  local ten_mien sau cong giu cam cong_cf=443 cong_qt
  [ ! -f "$CAU_HINH" ] || dung_lai "Máy này cài rồi. Lần trước cài dở, hoặc muốn đổi tên miền trong $CAU_HINH, thì chạy: bash may-chu.sh bat. Tài khoản quản trị lấy bằng: bash may-chu.sh quan-tri"
  echo "Tên miền của game, ví dụ choi.tenmien.vn. Tên miền phải trỏ sẵn về máy chủ này."
  read -rp "Tên miền: " ten_mien
  [[ "$ten_mien" =~ ^([a-z0-9-]+\.)+[a-z]{2,}$ ]] || dung_lai "Tên miền chưa đúng. Chỉ gõ tên, chữ thường, không có https:// và dấu gạch chéo."
  read -rp "Máy này đã có web khác chạy ở cổng 80 và 443 chưa? (co/khong): " sau
  case "$sau" in co | khong) ;; *) dung_lai "Hãy gõ co hoặc khong." ;; esac

  read -rp "Tên miền có bật proxy của Cloudflare (đám mây màu cam) không? (co/khong): " cam
  case "$cam" in co | khong) ;; *) dung_lai "Hãy gõ co hoặc khong." ;; esac

  if [ "$sau" = khong ]; then
    for cong in "${CONG_HTTP:-80}" "${CONG_HTTPS:-443}"; do
      giu=$(ai_giu_cong "$cong")
      [ -z "$giu" ] || dung_lai "Cổng $cong đang bị $giu dùng. Nếu đó là web khác của bạn thì chạy lại và trả lời co. Nếu không cần nó thì tắt đi rồi chạy lại."
    done
  elif [ "$cam" = co ]; then
    # Cloudflare gọi thẳng vào cổng riêng này, nên không phải sửa gì ở web có sẵn.
    for cong_cf in 8443 9443 10443 ""; do
      [ -n "$cong_cf" ] || dung_lai "Các cổng 8443, 9443 và 10443 đều đang bận. Hãy giải phóng một cổng rồi chạy lại."
      [ -n "$(ai_giu_cong "$cong_cf")" ] || break
    done
  fi
  # Trang quản trị chỉ mở trên chính máy này. Cổng 3000 hay bị web khác dùng.
  for cong_qt in 3000 3001 3002 3003; do [ -n "$(ai_giu_cong "$cong_qt")" ] || break; done

  mkdir -p "$RIENG/rclone" "$RIENG/chung-chi" sao-luu && chmod 700 "$RIENG" sao-luu
  umask 077
  {
    echo "DB_PASSWORD=$(ngau_nhien)"
    if [ "$sau" = co ] && [ "$cam" = co ]; then
      printf 'DIA_CHI=%s\nCONG_HTTP=127.0.0.1:8088\nCONG_HTTPS=%s\nCHUNG_CHI=tls internal\n' "$ten_mien" "$cong_cf"
    elif [ "$sau" = co ]; then
      # Web có sẵn lo HTTPS rồi chuyển vào đây. Chỉ nghe trên chính máy này.
      printf 'DIA_CHI=http://:80\nCONG_HTTP=127.0.0.1:8088\nCONG_HTTPS=127.0.0.1:8444\n'
    else
      echo "DIA_CHI=$ten_mien"
      # Cloudflare lo chứng chỉ cho người chơi. Đoạn từ Cloudflare về đây dùng chứng chỉ máy tự ký, hợp với chế độ Full.
      [ "$cam" = khong ] || echo "CHUNG_CHI=tls internal"
    fi
    echo "TEN_MIEN=$ten_mien"
    echo "ADMIN_WEB_PORT=$cong_qt"
    echo "# Nơi chép bản sao lưu ra ngoài máy, xem HUONG-DAN-MAY-CHU.md"
    echo "SAO_LUU_XA="
    echo "# Đường dẫn để người chơi nhắn ban quản trị khi quên mật khẩu, ví dụ nhóm Telegram hay Facebook"
    echo "SUPPORT_URL="
    echo "# Ghi app khi muốn mở cho app điện thoại, để trống thì chỉ chơi được trên máy tính"
    echo "PHONE_PLAY="
  } > "$CAU_HINH"

  echo "Đang dựng game. Lần đầu có thể mất vài phút."
  if ! dc build game van-hanh; then rm -f "$CAU_HINH"; dung_lai "Chưa dựng được game. Sửa lỗi ở trên rồi chạy lại lệnh cai-dat."; fi
  bat
  dc exec -T game node server/src/tao-quan-tri.ts --neu-chua-co
  printf '\nGame đã chạy ở https://%s\n' "$ten_mien"
  if [ "$sau" = co ] && [ "$cam" = co ]; then
    echo "Còn hai bước:"
    echo "1. Mở cổng TCP $cong_cf trong bảng điều khiển của nhà cung cấp máy chủ."
    echo "2. Ở Cloudflare, tạo Origin Rule cho $ten_mien chuyển sang cổng $cong_cf, chọn SSL/TLS là Full và bật Always Use HTTPS."
    echo "Xem mục \"Bật proxy của Cloudflare\" trong HUONG-DAN-MAY-CHU.md."
  elif [ "$sau" = co ]; then
    cong=$(doc CONG_HTTP)
    echo "Còn một bước: cho web có sẵn chuyển tên miền này vào http://$cong, xem mục \"Máy đã có web khác\" trong HUONG-DAN-MAY-CHU.md."
  elif [ "$cam" = co ]; then
    echo "Ở Cloudflare, chọn SSL/TLS là Full. Không phải làm gì thêm về chứng chỉ."
  else
    echo "Lần mở đầu tiên có thể phải đợi một phút để xin chứng chỉ HTTPS."
  fi
  printf 'Việc nên làm tiếp: hẹn ngày mở (mo-cua) và bật báo động, xem HUONG-DAN-MAY-CHU.md.\n\n'
}

cap_nhat() {
  local cu
  cu=$(git rev-parse --short HEAD 2>/dev/null)
  if [ -n "$cu" ]; then git pull --ff-only || dung_lai "Chưa tải được bản mới. Game vẫn đang chạy bản cũ."; fi
  # Dựng xong bản mới rồi mới tắt bản cũ, nên người chơi chỉ bị ngắt chừng nửa phút.
  dc build --pull game van-hanh || dung_lai "Chưa dựng được bản mới. Game vẫn đang chạy bản cũ."
  sao_luu truoc-cap-nhat || dung_lai "Chưa sao lưu được nên chưa cập nhật. Game vẫn đang chạy bản cũ."
  if dang_chay admin; then dc build admin && dc up -d --no-deps admin; fi
  bat
  # Tệp cấu hình của Caddy đổi thì nó không tự đọc lại.
  dc exec -T web caddy reload --config /etc/caddy/Caddyfile >/dev/null 2>&1 || dc restart web
  # Chỉ dọn bản cũ của game, không đụng ảnh của ứng dụng Docker khác trên máy.
  docker image prune -f --filter label=com.docker.compose.project=trieu-rut >/dev/null
  printf '\nĐã cập nhật lên bản %s (%s → %s).\n\n' "$(sed -n 's/^  "version": "\(.*\)",$/\1/p' package.json)" "$cu" "$(git rev-parse --short HEAD 2>/dev/null)"
}

mo_cua() {
  local gio="${1:-}" so co=()
  [ -n "$gio" ] || dung_lai 'Hãy ghi giờ mở, theo giờ Việt Nam. Ví dụ: bash may-chu.sh mo-cua "2027-01-10 19:00"'
  so=$(chay_rieng game node server/src/hen-ngay-mo.ts "$gio" --xem-truoc) || dung_lai "Chưa có gì thay đổi."
  if [ "$so" -gt 0 ]; then
    hoi_chac "Máy chủ đang có $so nhân vật. Hẹn giờ mở sẽ XÓA SẠCH tất cả tài khoản, trại và liên minh để mọi người bắt đầu bằng nhau. Quản trị viên và cấu hình được giữ. Trước khi xóa có sao lưu một bản." XOA
    co=(--xoa-sach)
  fi
  sao_luu truoc-mo-cua || dung_lai "Chưa sao lưu được nên chưa làm gì."
  dc stop game
  chay_rieng game node server/src/hen-ngay-mo.ts "$gio" "${co[@]}"
  local ket_qua=$?
  bat
  [ $ket_qua = 0 ] || dung_lai "Chưa hẹn được giờ mở. Game đã bật lại như cũ."
  printf '\nĐã hẹn. Trước giờ mở, chưa ai đăng ký được.\n\n'
}

khoi_phuc() {
  local tep="${1:-}" cu
  if [ -z "$tep" ]; then
    echo "Các bản sao lưu đang có, mới nhất ở dưới cùng. Tên tệp ghi ngày rồi tới giờ Việt Nam:"
    find sao-luu -maxdepth 1 -name '*.dump' -printf '  %f\n' | sort | tail -40
    printf '\nChọn một bản: bash may-chu.sh khoi-phuc <tên tệp>\n\n'
    return
  fi
  tep=$(basename "$tep")
  [ -f "sao-luu/$tep" ] || dung_lai "Không có tệp sao-luu/$tep."
  hoi_chac "Mọi thứ người chơi làm sau bản $tep sẽ mất. Trước đó có sao lưu dữ liệu hiện tại một bản." KHOIPHUC
  cu=$(sao_luu truoc-khoi-phuc) || hoi_chac "Không sao lưu được dữ liệu hiện tại, có thể vì nó đã hỏng. Làm tiếp thì không quay lại được." VANLAM
  dc stop game van-hanh
  chay_rieng van-hanh khoi-phuc "$tep"
  local ket_qua=$?
  bat
  [ $ket_qua = 0 ] || dung_lai "Chưa khôi phục được. Game đã bật lại với dữ liệu cũ."
  printf '\nĐã khôi phục.%s\n\n' "${cu:+ Muốn quay lại như trước: bash may-chu.sh khoi-phuc $cu}"
}

# Hỏi mã đường hầm, để vào biến ma. Dán nguyên câu lệnh Cloudflare đưa cũng được, mã là từ cuối.
hoi_ma() {
  read -rsp "Mã: " ma; echo
  ma="${ma%"${ma##*[![:space:]]}"}"; ma="${ma##* }"
  [[ "$ma" =~ ^[A-Za-z0-9+/=_-]{50,}$ ]] || dung_lai "Mã chưa đúng. Chưa có gì thay đổi."
}

an_dia_chi() {
  local ma cong_http cong_https cc
  if [ "${1:-}" = tat ]; then
    [ -n "$(doc TUNNEL_TOKEN)" ] || dung_lai "Máy này chưa bật đường hầm."
    dc rm -sf duong-ham
    dat TUNNEL_TOKEN ""
    if [ -n "$(doc CUA_CU)" ]; then
      IFS='|' read -r cong_http cong_https cc <<< "$(doc CUA_CU)"
      [ "$cong_http" != 1 ] || cong_http=80
      dat DIA_CHI "$(doc TEN_MIEN)"; dat CONG_HTTP "${cong_http:-80}"; dat CONG_HTTPS "${cong_https:-443}"; dat CHUNG_CHI "$cc"; dat CUA_CU ""
    fi
    bat
    printf '\nĐã tắt đường hầm. Hãy trỏ tên miền về lại máy này, đám mây màu %s.\n\n' "$([ -n "$(doc CHUNG_CHI)" ] && echo cam || echo xám)"
    return
  fi
  echo "Dán mã đường hầm lấy ở Cloudflare, xem mục \"Giấu địa chỉ máy chủ\" trong HUONG-DAN-MAY-CHU.md. Chữ dán vào không hiện ra."
  hoi_ma
  dat TUNNEL_TOKEN "$ma"
  # Đường hầm nối được rồi mới đóng cổng web.
  if ! dc up -d --wait --no-deps duong-ham; then
    dc logs --tail 10 duong-ham
    dc rm -sf duong-ham
    dat TUNNEL_TOKEN ""
    dung_lai "Chưa nối được tới Cloudflare. Game vẫn chạy như cũ."
  fi
  if [ "$(doc DIA_CHI)" != http://:80 ]; then
    dat CUA_CU "$(doc CONG_HTTP)|$(doc CONG_HTTPS)|$(doc CHUNG_CHI)"
    dat CHUNG_CHI ""; dat DIA_CHI http://:80; dat CONG_HTTP 127.0.0.1:8088; dat CONG_HTTPS 127.0.0.1:8444
  fi
  bat
  printf '\nĐường hầm đã nối, cổng web của máy này đã đóng.\nCòn một bước ở Cloudflare: xóa bản ghi A cũ của %s, rồi thêm tên miền đó vào đường hầm với Service URL là http://web:80\n\n' "$(doc TEN_MIEN)"
}

# Đọc một khối PEM dán vào, tới hết dòng END.
doc_pem() {
  local dong
  while IFS= read -rs dong; do
    dong="${dong%$'\r'}"
    printf '%s\n' "$dong"
    [[ "$dong" != -----END* ]] || return 0
  done
  return 1
}

chung_chi() {
  local thu_muc=$RIENG/chung-chi tam ten_mien
  ten_mien=$(doc TEN_MIEN)
  if [ "${1:-}" = tat ]; then
    [ -n "$(doc CHUNG_CHI)" ] || dung_lai "Máy này đang tự xin chứng chỉ rồi."
    dat CHUNG_CHI ""
    bat
    printf '\nĐã quay về tự xin chứng chỉ. Hãy chuyển đám mây của %s sang màu xám.\n\n' "$ten_mien"
    return
  fi
  [ "$(doc DIA_CHI)" != http://:80 ] || dung_lai "Máy này đang đi qua đường hầm hoặc web khác lo HTTPS, nên không cần lệnh này."
  if [ "${1:-}" = tu-ky ]; then
    dat CHUNG_CHI "tls internal"
    bat
    printf '\nĐã dùng chứng chỉ tự ký. Ở Cloudflare, chọn SSL/TLS là Full và để đám mây của %s màu cam.\n\n' "$ten_mien"
    return
  fi
  command -v openssl >/dev/null || dung_lai "Máy chưa có openssl. Chạy: sudo apt-get install -y openssl"
  mkdir -p "$thu_muc" && chmod 700 "$thu_muc"
  tam=$(mktemp -d "$RIENG/tam.XXXXXX") || dung_lai "Chưa ghi được vào $RIENG."
  # Dừng giữa chừng thì không để khóa sót lại.
  # shellcheck disable=SC2064 # Điền đường dẫn ngay, vì lúc thoát thì biến này không còn.
  trap "rm -rf '$tam'" EXIT
  umask 077
  echo "Dán Origin Certificate của $ten_mien rồi nhấn Enter. Chữ dán vào không hiện ra."
  doc_pem > "$tam/goc.pem" || dung_lai "Chưa đọc đủ chứng chỉ. Chưa có gì thay đổi."
  echo "Dán Private Key rồi nhấn Enter."
  doc_pem > "$tam/goc.key" || dung_lai "Chưa đọc đủ khóa. Chưa có gì thay đổi."
  openssl x509 -in "$tam/goc.pem" -noout -checkend 86400 >/dev/null 2>&1 || dung_lai "Chứng chỉ chưa đúng hoặc đã hết hạn. Chưa có gì thay đổi."
  openssl x509 -in "$tam/goc.pem" -noout -checkhost "$ten_mien" 2>/dev/null | grep -q 'does match' || dung_lai "Chứng chỉ này không dành cho $ten_mien. Chưa có gì thay đổi."
  [ "$(openssl x509 -in "$tam/goc.pem" -noout -pubkey 2>/dev/null)" = "$(openssl pkey -in "$tam/goc.key" -pubout 2>/dev/null </dev/null)" ] || dung_lai "Khóa không đi cùng chứng chỉ này. Chưa có gì thay đổi."
  mv "$tam/goc.pem" "$tam/goc.key" "$thu_muc/" || dung_lai "Chưa lưu được chứng chỉ."
  dat CHUNG_CHI "tls /chung-chi/goc.pem /chung-chi/goc.key"
  bat
  # Thay chứng chỉ mới mà cấu hình không đổi thì phải ép Caddy đọc lại.
  dc exec -T web caddy reload --force --config /etc/caddy/Caddyfile >/dev/null 2>&1 || dc restart web
  printf '\nĐã dùng Origin Certificate cho %s. Ở Cloudflare, chọn SSL/TLS là Full (strict) và để đám mây màu cam.\n\n' "$ten_mien"
}

quan_tri() {
  local cong
  if [ "${1:-}" = tat ]; then
    [ -z "$(doc ADMIN_TUNNEL_TOKEN)" ] || dung_lai "Trang quản trị đang mở ở tên miền riêng. Hãy đóng bằng: bash may-chu.sh quan-tri-domain tat"
    dc --profile quan-tri stop admin
    printf '\nĐã tắt trang quản trị. Game vẫn chạy.\n\n'
    return
  fi
  dang_chay game || dung_lai "Game chưa chạy. Hãy chạy: bash may-chu.sh bat"
  dc up -d --build --wait --no-deps admin || dung_lai "Chưa bật được trang quản trị."
  dc exec -T game node server/src/tao-quan-tri.ts --neu-chua-co
  cong=$(doc ADMIN_WEB_PORT)
  cat <<HET

Trang quản trị chỉ mở được từ chính máy chủ, không ra internet.
Trên máy tính của bạn, mở Terminal và chạy, thay ten và dia-chi bằng cách bạn vẫn vào máy chủ:
  ssh -L 3000:localhost:${cong:-3000} ten@dia-chi
Giữ cửa sổ đó mở, rồi vào http://localhost:3000

HET
}

# Cloudflare Access chặn ngay ở phía Cloudflare, nên phải thấy nó chuyển sang trang đăng nhập rồi mới nối máy này vào.
da_khoa() { curl -sS -o /dev/null -m 15 -w '%{redirect_url}' "https://$1/" | grep -qE '^https://[a-z0-9-]+\.cloudflareaccess\.com/'; }

quan_tri_domain() {
  local ten_mien ma
  if [ "${1:-}" = tat ]; then
    [ -n "$(doc ADMIN_TUNNEL_TOKEN)" ] || dung_lai "Trang quản trị chưa mở ở tên miền nào."
    dc rm -sf duong-ham-quan-tri
    dc stop admin
    dat ADMIN_TUNNEL_TOKEN ""
    printf '\nĐã đóng. Trang quản trị chỉ còn mở được qua SSH: bash may-chu.sh quan-tri\n\n'
    return
  fi
  dang_chay game || dung_lai "Game chưa chạy. Hãy chạy: bash may-chu.sh bat"
  echo "Tên miền của trang quản trị, đã khóa bằng Cloudflare Access. Xem mục \"Mở trang quản trị ở tên miền riêng\" trong HUONG-DAN-MAY-CHU.md."
  read -rp "Tên miền: " ten_mien
  [[ "$ten_mien" =~ ^([a-z0-9-]+\.)+[a-z]{2,}$ ]] || dung_lai "Tên miền chưa đúng. Chỉ gõ tên, chữ thường, không có https:// và dấu gạch chéo."
  [ "$ten_mien" != "$(doc TEN_MIEN)" ] || dung_lai "Đây là tên miền của game. Trang quản trị cần một tên miền khác."
  da_khoa "$ten_mien" || dung_lai "Chưa thấy Cloudflare Access chặn ở $ten_mien, nên chưa mở. Kiểm lại khóa Access và tên miền trong đường hầm, đợi một phút rồi chạy lại."
  echo "Đã thấy khóa Access. Dán mã đường hầm của trang quản trị. Chữ dán vào không hiện ra."
  hoi_ma
  [ "$ma" != "$(doc TUNNEL_TOKEN)" ] || dung_lai "Đây là đường hầm của game. Hãy tạo đường hầm riêng cho trang quản trị."
  dat ADMIN_TUNNEL_TOKEN "$ma"
  if ! dc up -d --build --wait admin duong-ham-quan-tri; then
    dc logs --tail 10 duong-ham-quan-tri
    dc rm -sf duong-ham-quan-tri
    dat ADMIN_TUNNEL_TOKEN ""
    dung_lai "Chưa mở được. Trang quản trị vẫn chỉ vào được qua SSH."
  fi
  dc exec -T game node server/src/tao-quan-tri.ts --neu-chua-co
  printf '\nTrang quản trị đã mở ở https://%s\n\n' "$ten_mien"
}

trang_thai() {
  dc ps --format 'table {{.Service}}\t{{.Status}}'
  echo
  echo "Tình trạng: $(dc exec -T web cat /srv/tinh-trang/tinh-trang.txt 2>/dev/null | cut -d' ' -f2- || true)"
  echo "Bản sao lưu mới nhất: $(find sao-luu -maxdepth 1 -name '*.dump' -printf '%f\n' 2>/dev/null | sort | tail -1)"
  df -h . | awk 'NR==2 { print "Ổ đĩa còn trống: " $4 }'
}

LENH="${1:-}"
case "$LENH" in
  cai-dat | cap-nhat | mo-cua | trang-thai | nhat-ky | quan-tri | quan-tri-domain | mat-khau-quan-tri | tra-cuu | sao-luu | khoi-phuc | an-dia-chi | chung-chi | bat | tat) ;;
  *) sed -n '2,/^set /{/^#/s/^# \{0,1\}//p}' "$0"; exit 1 ;;
esac
can_docker
[ "$LENH" = cai-dat ] || [ -f "$CAU_HINH" ] || dung_lai "Máy này chưa cài. Hãy chạy: bash may-chu.sh cai-dat"
case "$LENH" in
  cai-dat) cai_dat ;;
  cap-nhat) cap_nhat ;;
  mo-cua) mo_cua "${2:-}" ;;
  trang-thai) trang_thai ;;
  nhat-ky) dc logs --tail 200 -f game web van-hanh ;;
  quan-tri) quan_tri "${2:-}" ;;
  quan-tri-domain) quan_tri_domain "${2:-}" ;;
  mat-khau-quan-tri) dc exec -T game node server/src/tao-quan-tri.ts admin ;;
  tra-cuu) dc exec -T game node server/src/tra-cuu.ts "${@:2}" ;;
  sao-luu) sao_luu ;;
  khoi-phuc) khoi_phuc "${2:-}" ;;
  an-dia-chi) an_dia_chi "${2:-}" ;;
  chung-chi) chung_chi "${2:-}" ;;
  bat) bat && echo "Game đang chạy ở https://$(doc TEN_MIEN)" ;;
  tat) dc --profile quan-tri stop && echo "Đã tắt. Dữ liệu vẫn còn." ;;
esac
