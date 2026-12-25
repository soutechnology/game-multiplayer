# Triều Rút

Game chiến thuật nhiều người chơi trên bản đồ lớn, chạy trên web và điện thoại với cùng một tài khoản.

Bản hiện tại là **phần chơi được đầu tiên của mùa 1**: tạo nhân vật, dựng trại từ một túp lều theo nhiệm vụ tân thủ, hái lượm, luyện lính, quân ăn thức ăn, đánh thú trên bản đồ, lập liên minh, cắm cờ mở đất và trò chuyện. Ở vùng giữa đánh được quân và hạ được cờ của phe khác. Chưa có đánh trại của nhau, hải quân, hiệp ước và trang quản trị.

## Chơi thử

Chỉ cần Docker. Một lệnh bật cả cơ sở dữ liệu, máy chủ và trang web, rồi in địa chỉ để mở trên điện thoại:

```sh
bash chay-game.sh        # tốc độ thật
bash chay-game.sh 10     # xây, luyện, thu thập nhanh gấp 10 lần, đi đường nhanh gấp 2
bash chay-game.sh tat    # tắt, giữ nguyên dữ liệu
```

Người không rành lập trình xem [hướng dẫn từng bước trên máy Mac](HUONG-DAN-MAC.md).

## Lập trình

Cần Node.js 26.15.1 trở lên (nhánh 26) và Docker, hoặc PostgreSQL 19 cài sẵn.

```sh
cp .env.example .env
docker compose -f compose.yaml -f compose.dev.yaml up -d --wait db
npm ci
npm run build
npm start
```

Mở http://localhost:8080. Lần chạy đầu tự tạo bảng trong cơ sở dữ liệu. Biến `GAME_PACE` trong `.env` là tốc độ chơi thử, để 1 khi chạy thật.

Khi sửa mã, chạy `npm run dev:server` và `npm run dev:client` ở hai cửa sổ, rồi mở địa chỉ mà Vite in ra.

## Kiểm tra

```sh
docker compose exec db createdb -U game game_test   # chỉ cần một lần
npm run typecheck
npm test
npm audit
```

Kiểm thử xóa sạch dữ liệu của cơ sở dữ liệu nó dùng, nên chỉ chịu chạy khi tên kết thúc bằng `_test`. Đổi địa chỉ bằng biến `TEST_DATABASE_URL`.

## Cấu trúc

| Thư mục | Nội dung |
| --- | --- |
| `shared` | Luật chung cho máy chủ và client. Mọi con số cân bằng nằm ở `shared/src/balance.ts`, của liên minh và chat ở `shared/src/alliance.ts` |
| `server` | Máy chủ giữ toàn bộ trạng thái: tài khoản, địa hình, tìm đường, thế giới |
| `client` | Giao diện React và bản đồ PixiJS |
| `assets` | Bộ hình đã xuất, tạo bằng mã trong `art` |
| `art` | Mã vẽ bộ hình, xem [hướng dẫn](art/README.md) |

Game đọc hình thẳng từ `assets`. Thêm gói hình khối vào `assets/quan_khoi` rồi đóng gói lại là game tự dùng, quân nào chưa có thì dùng hình phẳng.

## Quy tắc phải giữ

- Máy chủ quyết định mọi thứ. Client chỉ gửi lệnh và vẽ lại.
- Địa hình dưới mây không bao giờ rời khỏi máy chủ.
- Ghi vào PostgreSQL trước, rồi mới đổi bộ nhớ và báo cho người chơi.
- Mỗi lệnh có mã riêng, gửi lại bao nhiêu lần cũng chỉ tính một lần.
- Tọa độ đã phát hành không bao giờ đổi. Mở rộng bản đồ là nối thêm vành đất ở mép ngoài.
- Khi chạy thật, đặt sau nginx có HTTPS và không mở cổng PostgreSQL ra internet.
