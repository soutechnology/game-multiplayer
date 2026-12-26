#!/bin/bash
# Đứng ngoài nhìn vào máy chủ thật rồi báo qua Telegram khi tình trạng đổi. Chạy trên GitHub mỗi 10 phút, xem .github/workflows/canh-gac.yml.
# Phải chạy ngoài máy chủ: máy tắt hẳn hay mất mạng thì chính nó không báo được.
#   TEN_MIEN_GAME, TOKEN, CHAT_ID   lấy từ secret của kho
#   $1                              tệp nhớ tình trạng lần trước, để mỗi chuyện chỉ báo một lần
set -uo pipefail
NHO="${1:?Thiếu tệp nhớ}"
GOC="https://${TEN_MIEN_GAME:?Thiếu tên miền}"
CHO="${CHO:-20}"

# Không in lỗi của curl: nhật ký của kho công khai, ai cũng đọc được.
tai() { curl --silent --max-time 15 "$@" 2>/dev/null; }

xem() {
  local ma dong
  ma=$(tai --output /dev/null --write-out '%{http_code}' "$GOC/api/health")
  case "$ma" in
    200) ;;
    000) echo khong-vao-duoc; return ;;
    *) echo game-hong; return ;;
  esac
  dong=$(tai --fail "$GOC/tinh-trang") || { echo truc-ngung; return; }
  # Chỉ nhận đúng dạng "giờ mã mã", vì chữ này sẽ vào tin nhắn.
  [[ "$dong" =~ ^[0-9]{10}(\ [a-z-]+)+$ ]] || { echo truc-ngung; return; }
  [ $(( $(date +%s) - ${dong%% *} )) -lt 900 ] || { echo truc-ngung; return; }
  echo "${dong#* }"
}

noi_nghia() {
  case "$1" in
    khong-vao-duoc) echo "🔴 Không vào được máy chủ game. Có thể máy tắt, mất mạng, hoặc hỏng tên miền hay chứng chỉ HTTPS." ;;
    game-hong) echo "🔴 Máy chủ còn sống nhưng game không chạy. Vào máy chủ, chạy: bash may-chu.sh trang-thai" ;;
    csdl-tat) echo "🔴 Cơ sở dữ liệu không trả lời." ;;
    sao-luu-tre) echo "🟠 Hơn 3 giờ chưa có bản sao lưu mới." ;;
    khoi-phuc-thu-hong) echo "🟠 Bản sao lưu dựng thử không được, chưa chắc cứu được dữ liệu khi cần." ;;
    chep-xa-hong) echo "🟠 Hơn 1 ngày chưa chép được bản sao lưu ra ngoài máy." ;;
    sap-day-o-dia) echo "🟠 Ổ đĩa máy chủ còn dưới 10%." ;;
    truc-ngung) echo "🟠 Game vẫn chạy nhưng phần sao lưu tự động đã ngừng. Vào máy chủ, chạy: bash may-chu.sh bat" ;;
    chua-co-du-lieu) echo "🟠 Máy chủ chạy nhưng cơ sở dữ liệu còn trống." ;;
    *) echo "🟠 Tình trạng lạ: $1" ;;
  esac
}

# Cập nhật game mất chừng nửa phút, nên phải hỏng liền ba lần mới tính.
for lan in 1 2 3; do
  nay=$(xem)
  [ "$nay" != tot ] && [ "$lan" -lt 3 ] || break
  sleep "$CHO"
done

truoc=$(cat "$NHO" 2>/dev/null || true)
echo "Lần trước: ${truoc:-chưa có}. Lần này: $nay."
[ "$nay" != "$truoc" ] || exit 0

if [ "$nay" = tot ]; then
  # Lần đầu bật cũng báo một tin, để biết chắc báo động tới được điện thoại.
  if [ -n "$truoc" ]; then tin="✅ Máy chủ game đã ổn trở lại."; else tin="✅ Đã bật báo động cho máy chủ game. Mọi thứ đang ổn."; fi
else
  tin=$(for ma in $nay; do noi_nghia "$ma"; done)
fi

# Địa chỉ có token được đưa qua stdin để không nằm trong tham số lệnh.
tra_loi=$(printf 'url = "%s/bot%s/sendMessage"\n' "${TELEGRAM:-https://api.telegram.org}" "$TOKEN" |
  curl --silent --max-time 30 --config - --data-urlencode "chat_id=$CHAT_ID" --data-urlencode "text=$tin")
if ! jq -e '.ok == true' <<<"$tra_loi" >/dev/null 2>&1; then
  # Không ghi nhớ, nên lượt sau gửi lại.
  echo "::error::Telegram chưa nhận tin."
  exit 1
fi
printf '%s' "$nay" > "$NHO"
