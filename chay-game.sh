#!/bin/bash
# Bật game Triều Rút trên máy Mac (chạy được cả trên Linux).
#   bash chay-game.sh        bật game, tốc độ thật
#   bash chay-game.sh 10     bật game, xây, luyện, thu thập nhanh gấp 10 lần để thử
#   bash chay-game.sh tat    tắt game, giữ nguyên dữ liệu
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/usr/local/bin:/opt/homebrew/bin:$HOME/.docker/bin:/Applications/Docker.app/Contents/Resources/bin"

stop_with() { printf '\n%s\n\n' "$1"; exit 1; }

case "${1:-1}" in
  tat) ;;
  *[!0-9]* | 0*) stop_with "Không hiểu \"$1\". Hãy gõ một số từ 1 trở lên, ví dụ 10, hoặc gõ tat để tắt game." ;;
esac

if ! command -v docker >/dev/null; then
  command -v open >/dev/null && open "https://www.docker.com/products/docker-desktop/"
  stop_with "Máy chưa có Docker Desktop. Hãy tải ở trang vừa mở, cài và mở nó lên một lần, rồi chạy lại lệnh này."
fi

if ! docker info >/dev/null 2>&1; then
  command -v open >/dev/null && open -a Docker
  printf 'Đang đợi Docker khởi động'
  for _ in $(seq 60); do
    docker info >/dev/null 2>&1 && break
    printf '.'
    sleep 2
  done
  echo
  docker info >/dev/null 2>&1 || stop_with "Docker chưa chạy. Hãy mở ứng dụng Docker, bấm đồng ý nếu nó hỏi, đợi nó báo đang chạy rồi chạy lại lệnh này."
fi

if [ "$1" = tat ]; then
  docker compose stop || stop_with "Chưa tắt được game."
  printf '\nĐã tắt game. Nhân vật và trại vẫn còn, lần sau bật lên chơi tiếp.\n\n'
  exit 0
fi

export GAME_PACE="${1:-1}"
# Tắt bản đang chạy trước, để cổng của chính nó không bị tính là đang bận.
docker compose stop game >/dev/null 2>&1
export GAME_PORT=
for port in 8080 8081 8082 8090; do
  if ! (exec 3<>"/dev/tcp/127.0.0.1/$port") 2>/dev/null; then GAME_PORT=$port; break; fi
done
[ -n "$GAME_PORT" ] || stop_with "Các cổng 8080, 8081, 8082 và 8090 đều đang có chương trình khác dùng. Hãy tắt bớt rồi chạy lại."

echo "Đang chuẩn bị game. Lần đầu phải tải về nên có thể mất vài phút."
if ! docker compose up -d --build --wait; then
  docker compose logs --tail 20 game
  stop_with "Chưa bật được game. Hãy chụp màn hình này gửi lại để được giúp."
fi

address=
if command -v ipconfig >/dev/null; then
  for card in $(route -n get default 2>/dev/null | awk '/interface:/{print $2}') en0 en1 en2 en3 en4 en5; do
    address=$(ipconfig getifaddr "$card" 2>/dev/null) && [ -n "$address" ] && break
  done
else
  address=$(hostname -I 2>/dev/null | awk '{print $1}')
fi

echo
echo "Game đã chạy, bản $(sed -n 's/^  "version": "\(.*\)",$/\1/p' package.json)."
echo "  Trên máy này:   http://localhost:$GAME_PORT"
if [ -n "$address" ]; then
  echo "  Trên điện thoại: http://$address:$GAME_PORT  (cùng wifi với máy này)"
else
  echo "  Chưa thấy máy nối wifi, nên điện thoại chưa vào được. Hãy nối wifi rồi chạy lại."
fi
echo "Đăng nhập cùng một tài khoản ở hai nơi để chơi tiếp cùng một trại."
echo "Muốn tắt: bash chay-game.sh tat"
echo
command -v open >/dev/null && open "http://localhost:$GAME_PORT"
exit 0
