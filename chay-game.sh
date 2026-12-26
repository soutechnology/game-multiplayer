#!/bin/bash
# Bật game Kỷ Nguyên Bá Chủ trên máy Mac (chạy được cả trên Linux).
#   bash chay-game.sh        bật game, tốc độ thật
#   bash chay-game.sh 10     bật game, xây, luyện, thu thập nhanh gấp 10 lần để thử
#   bash chay-game.sh tat    tắt game, giữ nguyên dữ liệu
#   bash chay-game.sh quan-tri            mở trang quản trị, game phải đang chạy
#   bash chay-game.sh mat-khau-quan-tri   cấp lại mật khẩu và mã xác thực cho quản trị viên
cd "$(dirname "$0")" || exit 1
export PATH="$PATH:/usr/local/bin:/opt/homebrew/bin:$HOME/.docker/bin:/Applications/Docker.app/Contents/Resources/bin"

stop_with() { printf '\n%s\n\n' "$1"; exit 1; }

case "${1:-1}" in
  tat | quan-tri | mat-khau-quan-tri | tra-cuu) ;;
  *[!0-9]* | 0*) stop_with "Không hiểu \"$1\". Hãy gõ một số từ 1 trở lên, ví dụ 10, gõ tat để tắt game, hoặc gõ quan-tri để mở trang quản trị." ;;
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
  docker compose --profile quan-tri stop || stop_with "Chưa tắt được game."
  printf '\nĐã tắt game. Nhân vật và trại vẫn còn, lần sau bật lên chơi tiếp.\n\n'
  exit 0
fi

first_free_port() {
  for port in "$@"; do
    if ! (exec 3<>"/dev/tcp/127.0.0.1/$port") 2>/dev/null; then echo "$port"; return; fi
  done
}

if [ "$1" = tra-cuu ]; then
  docker compose exec -T game node server/src/tra-cuu.ts "${@:2}"
  exit
fi

case "$1" in quan-tri | mat-khau-quan-tri)
  [ -n "$(docker compose ps --status running -q game 2>/dev/null)" ] || stop_with "Game chưa chạy. Hãy bật game trước, rồi chạy lại lệnh này."
  if [ "$1" = mat-khau-quan-tri ]; then
    docker compose exec -T game node server/src/tao-quan-tri.ts admin || stop_with "Chưa cấp lại được mật khẩu."
    exit 0
  fi
  docker compose stop admin >/dev/null 2>&1
  ADMIN_WEB_PORT=$(first_free_port 3000 3001 3002 3010)
  export ADMIN_WEB_PORT
  [ -n "$ADMIN_WEB_PORT" ] || stop_with "Các cổng 3000, 3001, 3002 và 3010 đều đang có chương trình khác dùng. Hãy tắt bớt rồi chạy lại."
  echo "Đang chuẩn bị trang quản trị. Lần đầu có thể mất vài phút."
  if ! docker compose up -d --build --wait --no-deps admin; then
    docker compose logs --tail 20 admin
    stop_with "Chưa bật được trang quản trị. Hãy chụp màn hình này gửi lại để được giúp."
  fi
  docker compose exec -T game node server/src/tao-quan-tri.ts --neu-chua-co \
    || stop_with "Game đang chạy là bản cũ, chưa có trang quản trị. Hãy bật lại game bằng bản mới rồi chạy lại lệnh này."
  printf '\nTrang quản trị đã chạy, chỉ mở được trên máy này: http://localhost:%s\n' "$ADMIN_WEB_PORT"
  printf 'Quên mật khẩu hoặc đổi điện thoại: bash chay-game.sh mat-khau-quan-tri\n\n'
  command -v open >/dev/null && open "http://localhost:$ADMIN_WEB_PORT"
  exit 0
esac

export GAME_PACE="${1:-1}"
# Chơi thử ở nhà thì app điện thoại vào được luôn. Máy chủ thật chỉ mở khi đặt PHONE_PLAY=app.
export PHONE_PLAY="${PHONE_PLAY-app}"
# Tắt bản đang chạy trước, để cổng của chính nó không bị tính là đang bận.
docker compose stop game >/dev/null 2>&1
GAME_PORT=$(first_free_port 8080 8081 8082 8090)
export GAME_PORT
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
  echo "  Trên điện thoại: http://$address:$GAME_PORT  (mở bằng app, cùng wifi với máy này)"
else
  echo "  Chưa thấy máy nối wifi, nên điện thoại chưa vào được. Hãy nối wifi rồi chạy lại."
fi
echo "Đăng nhập cùng một tài khoản ở hai nơi để chơi tiếp cùng một trại."
echo "Muốn tắt: bash chay-game.sh tat"
echo
command -v open >/dev/null && open "http://localhost:$GAME_PORT"
exit 0
