# Hướng dẫn lập trình

[Về mục lục](README.md)

Cách dựng môi trường, chạy kiểm tra và các quy tắc phải giữ khi sửa mã. Bộ công nghệ và kiến trúc nằm ở [Công nghệ](cong-nghe.md).

## Chạy từ mã nguồn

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

## Chạy trang quản trị

```sh
npm run tao-quan-tri -- ten-quan-tri   # in mật khẩu và mã QR một lần; chạy lại là cấp mới
npm run dev:admin                      # http://localhost:3000, máy chủ game phải đang chạy
```

Đăng nhập cần mật khẩu và mã 6 số từ ứng dụng xác thực. Đặt `ADMIN_PASSWORD` cho máy chủ game thì chỉ cần mật khẩu đó. Phiên dài 12 giờ. Biến `GAME_ADMIN_URL` là địa chỉ cổng quản trị nếu hai bên chạy khác máy.

Trang quản trị không đụng thẳng vào cơ sở dữ liệu mà gọi cổng quản trị (8090) của máy chủ game, vì thế giới đang chạy nằm trong bộ nhớ của máy chủ đó. Các việc làm được trên trang nằm ở [Trang quản trị](quan-tri.md).

Thêm một khóa vào `SETTINGS` thì thêm tên, nhóm và câu giải thích ở `may-chu/words.ts`, ô nhập ở `may-chu/SettingForm.tsx`. Quên chỗ nào thì `npm run typecheck` báo. Thêm chỉ số trận thì khai ở `chi-so/draft.ts` và xếp vào một nhóm ở `chi-so/TuningEditor.tsx`.

## Kiểm tra

```sh
docker compose exec db createdb -U game game_test   # chỉ cần một lần
npm run typecheck
npm test
npm audit
```

Kiểm thử chạy ba tệp cùng lúc, mỗi luồng tự tạo một cơ sở dữ liệu riêng bên cạnh `game_test` (`game_1_test`, `game_2_test`...) và xóa sạch dữ liệu trong đó. Nó chỉ chịu chạy khi tên kết thúc bằng `_test`. Đổi địa chỉ bằng biến `TEST_DATABASE_URL`, tài khoản phải có quyền tạo cơ sở dữ liệu.

Trên GitHub, CI chạy khi mở PR hoặc đẩy thêm vào PR. Mã giống hệt một lượt đã xanh, hoặc chỉ đổi `docs/`, `art/` và tệp `.md`, thì không kiểm lại. Muốn ép chạy đủ từ đầu thì bấm "Re-run all jobs".

## Thử tải

Chỉ chạy trên máy của mình, đừng bắn vào máy chủ đang có người chơi. `gieo.ts` xóa sạch cơ sở dữ liệu nó dùng, nên chỉ chịu chạy khi tên kết thúc bằng `_tai`. Đổi địa chỉ bằng biến `TAI_DATABASE_URL`.

```sh
docker compose exec db createdb -U game game_tai   # chỉ cần một lần
node server/tai/gieo.ts 4000                       # tạo thế giới có 4.000 trại
node server/tai/don.ts 800                         # tùy chọn: dồn 800 đạo quân vào một chỗ
SIGNUP_GUARD=off DATABASE_URL=postgres://game:game@localhost:5432/game_tai node --import ./server/tai/do.ts server/src/main.ts
node server/tai/dan.ts --nguoi 2000 --giay 60      # cửa sổ khác: 2.000 người cùng chơi
```

Từ 2.000 người trở lên nên chia làm hai lệnh `dan.ts`, lệnh sau thêm `--tu 2000` để dùng người khác. Tình trạng máy chủ ghi vào `/tmp/trieu-rut-do.jsonl`, mỗi 5 giây một dòng. Kết quả lần đo gần nhất ở [Công nghệ](cong-nghe.md#sức-chứa-đã-đo).

## Cấu trúc thư mục

| Thư mục | Nội dung |
| --- | --- |
| `shared` | Luật chung cho máy chủ và client. Mọi con số cân bằng nằm ở `shared/src/balance.ts`, riêng chỉ số trận đang dùng thì đọc qua `tuning()` trong `shared/src/tuning.ts`, của liên minh và chat ở `shared/src/alliance.ts`, của giao thương ở `shared/src/trade.ts`, của vùng giữa ở `shared/src/war.ts` |
| `server` | Máy chủ giữ toàn bộ trạng thái: tài khoản, địa hình, tìm đường, thế giới |
| `client` | Giao diện React và bản đồ PixiJS |
| `admin` | Trang quản trị Next.js |
| `assets` | Bộ hình đã xuất, tạo bằng mã trong `art` |
| `art` | Mã vẽ bộ hình, xem [hướng dẫn](../art/README.md) |

Game đọc hình thẳng từ `assets`. Thêm gói hình khối vào `assets/quan_khoi` rồi đóng gói lại là game tự dùng, quân nào chưa có thì dùng hình phẳng. Quân có tệp trong `assets/quan_3d` thì vẽ bằng 3D, cách xuất tệp ở [đây](../art/khoi/linh_3d/README.md#đưa-vào-game) và [đây](../art/khoi/trum_3d/README.md#đưa-vào-game); máy không có WebGL2 thì tự về gói hình khối.

## Quy tắc phải giữ

- Máy chủ quyết định mọi thứ. Client chỉ gửi lệnh và vẽ lại.
- Địa hình dưới mây không bao giờ rời khỏi máy chủ.
- Ghi vào PostgreSQL trước, rồi mới đổi bộ nhớ và báo cho người chơi.
- Mỗi lệnh có mã riêng, gửi lại bao nhiêu lần cũng chỉ tính một lần.
- Tọa độ đã phát hành không bao giờ đổi. Mở rộng bản đồ là nối thêm vành đất ở mép ngoài.
- Cổng quản trị 8090 chỉ dành cho máy chủ Next.js, không bao giờ mở ra ngoài. Trên máy chủ thật, trang quản trị mở qua SSH, hoặc ở [tên miền riêng khóa bằng Cloudflare Access](../HUONG-DAN-MAY-CHU.md#mở-trang-quản-trị-ở-tên-miền-riêng). Máy đứng trước phải gửi `X-Forwarded-Proto`.
- Trình duyệt và app chỉ gọi tên miền của game. Máy chủ API nằm sau Caddy và chỉ nhận yêu cầu có khóa `GATE_KEY`. Khóa này không bao giờ được đưa vào mã client hay app.
- Khi chạy thật, đặt sau Caddy hoặc nginx có HTTPS và không mở cổng PostgreSQL ra internet. Đặt `TRUST_PROXY` để giới hạn đăng nhập tính theo từng người chơi.
- Kho công khai: không ghi tên miền, địa chỉ máy hay mật khẩu của máy chủ thật vào mã, issue hoặc PR.
- Thêm bảng mới vào cơ sở dữ liệu thì phải xếp vào `KEPT` hoặc `WIPED` trong `server/src/opening.ts`, để lệnh hẹn ngày mở biết giữ hay xóa.
