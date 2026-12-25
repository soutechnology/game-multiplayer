# Triều Rút

Game chiến thuật nhiều người chơi trên bản đồ lớn, chạy trên web và điện thoại với cùng một tài khoản.

Bản hiện tại là **bước 1**: đăng nhập, một trại, một đội quân và một trinh sát trên bản đồ khoảng 1,45 triệu ô phủ mây xám. Web và điện thoại cùng thấy một đội quân di chuyển. Chưa có thu thập, đánh nhau, nhiệm vụ, hải quân, trang quản trị và app trên cửa hàng.

## Chạy thử trên máy

Cần Node.js 26.15.1 trở lên (nhánh 26) và Docker, hoặc PostgreSQL 19 cài sẵn.

```sh
cp .env.example .env
docker compose up -d --wait
npm ci
npm run build
npm start
```

Mở http://localhost:8080. Để thử trên điện thoại, nối cùng wifi rồi mở `http://<địa chỉ IP của máy tính>:8080` và đăng nhập cùng tài khoản. Lần chạy đầu tự tạo bảng trong cơ sở dữ liệu.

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
| `shared` | Luật chung cho máy chủ và client: gói tin, tính vị trí đội quân, bản đồ mây |
| `server` | Máy chủ giữ toàn bộ trạng thái: tài khoản, địa hình, tìm đường, thế giới |
| `client` | Giao diện React và bản đồ PixiJS |
| `assets` | Bộ hình đã xuất, tạo bằng mã trong `art` |
| `art` | Mã vẽ bộ hình, xem [hướng dẫn](art/README.md) |

Bản chạy vẫn dùng bộ hình tạm đầu tiên, chép sẵn ở `client/public/assets`. Bộ hình mới trong `assets` đổi tên các loại quân nên chưa nối vào game.

## Quy tắc phải giữ

- Máy chủ quyết định mọi thứ. Client chỉ gửi lệnh và vẽ lại.
- Địa hình dưới mây không bao giờ rời khỏi máy chủ.
- Ghi vào PostgreSQL trước, rồi mới đổi bộ nhớ và báo cho người chơi.
- Mỗi lệnh có mã riêng, gửi lại bao nhiêu lần cũng chỉ tính một lần.
- Tọa độ đã phát hành không bao giờ đổi. Mở rộng bản đồ là nối thêm vành đất ở mép ngoài.
- Khi chạy thật, đặt sau nginx có HTTPS và không mở cổng PostgreSQL ra internet.
