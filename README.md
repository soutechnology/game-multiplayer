# Kỷ Nguyên Bá Chủ

Game chiến thuật nhiều người chơi trên bản đồ lớn, chạy trên web và điện thoại với cùng một tài khoản.

Bản hiện tại là **phần chơi được đầu tiên của mùa 1**: tạo nhân vật, dựng trại từ một túp lều theo nhiệm vụ tân thủ, hái lượm, luyện lính, quân ăn thức ăn, đánh thú trên bản đồ, lập liên minh, cắm cờ mở đất, trò chuyện, đổi hàng ở chợ, ký hiệp định giao thương và đua lực chiến. Vùng giữa có mỏ lớn, đánh được quân, hạ được cờ, vây, chiếm và hủy được trại của phe khác. Vùng rìa an toàn. Chưa có hải quân và hiệp định đầu hàng.

Toàn bộ kế hoạch, kịch bản và nội dung game nằm trong [docs](docs/README.md).

## Chơi thử

Chỉ cần Docker. Một lệnh bật cả cơ sở dữ liệu, máy chủ và trang web, rồi in địa chỉ để mở trên điện thoại:

```sh
bash chay-game.sh        # tốc độ thật
bash chay-game.sh 10     # xây, luyện, thu thập nhanh gấp 10 lần, đi đường nhanh gấp 2
bash chay-game.sh tat    # tắt, giữ nguyên dữ liệu
bash chay-game.sh quan-tri   # mở trang quản trị, game phải đang chạy
```

Người không rành lập trình xem [hướng dẫn từng bước trên máy Mac](HUONG-DAN-MAC.md).

## Chạy trên máy chủ thật

`bash may-chu.sh cai-dat` dựng cả bộ trên Ubuntu: Caddy tự lo HTTPS, sao lưu mỗi giờ, khôi phục thử mỗi ngày. Báo động qua Telegram chạy trên GitHub, ở ngoài máy chủ. Từng bước nằm trong [hướng dẫn máy chủ](HUONG-DAN-MAY-CHU.md).

| Tệp | Việc |
| --- | --- |
| `compose.may-chu.yaml` | Đắp lên `compose.yaml` khi chạy thật |
| `may-chu.sh` | Mọi lệnh vận hành |
| `van-hanh/` | Cấu hình Caddy, máy trực sao lưu, bài canh gác từ bên ngoài |
| `server/src/opening.ts` | Hẹn giờ mở, xóa dữ liệu chơi thử. Thêm bảng mới thì phải xếp vào `KEPT` hoặc `WIPED` ở đây |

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

## Trang quản trị

Mở ra là trang Tổng quan: việc cần xử lý, sự kiện sắp tới và lịch cả mùa. Tìm người chơi, tặng tài nguyên hoặc phút rút ngắn, xem quà đã tặng. Khóa tài khoản, cấm chat, xử lý báo cáo chat, đọc và trả lời góp ý. Chỉnh chỉ số quân, thú và thời gian trận khi game đang chạy, đánh thử trước khi áp dụng và quay lại bản cũ được. Đặt thời gian bảo vệ người mới và ngày mở từng vành của vùng giữa cho máy chủ này. Trang viết bằng Next.js trong `admin`, không đụng thẳng vào cơ sở dữ liệu mà gọi cổng quản trị (8090) của máy chủ game, vì thế giới đang chạy nằm trong bộ nhớ của máy chủ đó.

Thêm một khóa vào `SETTINGS` thì thêm tên, nhóm và câu giải thích ở `may-chu/words.ts`, ô nhập ở `may-chu/SettingForm.tsx`. Quên chỗ nào thì `npm run typecheck` báo. Thêm chỉ số trận thì khai ở `chi-so/draft.ts` và xếp vào một nhóm ở `chi-so/TuningEditor.tsx`.

```sh
npm run tao-quan-tri -- ten-quan-tri   # in mật khẩu và mã QR một lần; chạy lại là cấp mới
npm run dev:admin                      # http://localhost:3000, máy chủ game phải đang chạy
```

Đăng nhập cần mật khẩu và mã 6 số từ ứng dụng xác thực. Phiên dài 12 giờ. Biến `GAME_ADMIN_URL` là địa chỉ cổng quản trị nếu hai bên chạy khác máy.

## Tài khoản và người chơi

- **Quên mật khẩu** thì dùng mã khôi phục lấy trong Cài đặt của game. Mất cả mã thì quản trị viên cấp mã mới ở trang của người chơi đó. Đặt `SUPPORT_URL` là trang hoặc nhóm chat của bạn, để màn quên mật khẩu có đường dẫn tới.
- **Đăng ký mở cho mọi người.** Máy của người chơi tự giải một bài toán nhỏ, dưới một giây. Mạng nào tạo nhiều tài khoản thì bài khó dần, quá 30 tài khoản một giờ hoặc 150 một ngày thì phải đợi. Con số nằm ở `SIGNUP` trong `server/src/signup.ts`. Khi thử tải bằng máy thì đặt `SIGNUP_GUARD=off`.
- **Đông người thì tự mở thêm thế giới,** tối đa bằng số nhân CPU của máy, đổi bằng `MAX_WORLDS`. Nên tính 3.000 người cùng chơi cho mỗi thế giới, dùng gần một nhân và khoảng 1 GB RAM. Xem [Nhiều thế giới](docs/cong-nghe.md#nhiều-thế-giới).
- Giới hạn tài khoản đếm theo địa chỉ mạng, nên máy chủ đặt sau nginx hay Caddy phải nhận được địa chỉ thật của người chơi.

## Vùng giữa

Mọi chỗ cách tâm bản đồ dưới 470 ô là vùng giữa, trên bản đồ có vòng đỏ đậm.

| Việc | Luật |
| --- | --- |
| Mỏ lớn | Nhiều đội cùng lấy. Biên viễn 3 đội, Đáy cạn 6 đội và 2 Ngọc Triều mỗi chuyến, Rốn Nước 10 đội và 4 Ngọc Triều. Lấy cạn thì mọc lại chỗ khác trong cùng vùng sau 4, 8 hoặc 12 giờ, báo trước 30, 60 hoặc 120 phút |
| Vây trại | Chủ liên minh hoặc phó tuyên chiến, sau ít nhất 24 giờ mới tới Giờ Chiến (19 đến 22 giờ thứ Ba, thứ Năm, Chủ nhật). Vỡ hai trong ba mặt là mất trại |
| Bị chiếm | Bãi sản xuất còn một nửa, không xây và luyện được, tới hết Giờ Chiến sau. Giải vây được thì thôi, không thì trại dời về vùng nhà, hoặc bị hủy nếu bên chiếm ra lệnh |
| Bị hủy | Nhà về cỡ nhỏ, mất tối đa 3 chuyến của cải. Giữ Bậc Trại, nghề, quân, bậc lính, Ngọc Triều. Nới lại tới cỡ cũ tốn 30% giá và 20% thời gian |

`GAME_PACE` rút ngắn cả các mốc giờ này, trừ thời gian của từng trận.

Lệnh `may-chu.sh mo-cua` đặt sẵn lịch mùa 1 cho máy chủ thật. Mười cấu hình riêng của từng máy chủ nằm trong bảng `server_settings`, chưa có dòng nào thì dùng mặc định. Đọc và ghi qua `world.settings`, sửa thẳng trong bảng thì phải khởi động lại máy chủ:

| Khóa | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `bao_ve_nguoi_moi` | `{"share": 0.5, "minDays": 3, "maxDays": null}` | Bảo vệ người mới bằng một nửa số ngày máy chủ đã mở lúc họ vào, ít nhất 3 ngày. Tự đi đánh người khác thì mất |
| `ngay_mo_vung` | `{"bien_vien": 1, "day_can": 1, "ron_nuoc": 1}` | Từng vành mở vào ngày thứ mấy của máy chủ. Theo kịch bản mùa 1 là 15, 29, 50. Đáy cạn và Rốn Nước nằm dưới biển cho tới ngày mở, trừ khi đã có trại hay cờ ở đó |
| `ngay_quan_vung` | `{"ngay": 1}` | Ngày thứ mấy của máy chủ thì bắt đầu học được quân vùng. Theo thiết kế là ngày 8 |
| `vien_tro` | `{"trips": 1, "fee": 0.05, "marks": 18}` | Mỗi ngày nhận viện trợ tối đa mấy chuyến, hao bao nhiêu dọc đường, từ Bậc Trại mấy mới gửi được. `trips` bằng 0 là tắt |
| `nghe` | `{"points": {…}, "daily": 100, "markPoints": 1, "markCost": 1}` | Điểm từng việc của năm nghề, số điểm mỗi nghề được tính đủ mỗi ngày, và hệ số nhân vào giá Bậc Trại |
| `thien_tai` | bật, mức 100%, trần 15 chuyến và 5% lính mỗi tuần, miễn 9 ngày đầu, lịch 10 tuần mùa Xuân | Lịch, mức độ và trần thiệt hại của thiên tai. Mặc định đầy đủ là `SPRING` trong `shared/src/nature.ts` |
| `vong_xoay` | bật, hồi 3 lương và 4 sức khỏe mỗi ngày, 2 đoàn chạy đói mỗi vùng đói mỗi ngày, 40% thành cướp, lịch thiên tai riêng của năm vùng nhà | Vòng xoáy đói, dịch, loạn. Mặc định đầy đủ là `SpiralSetting` trong `shared/src/spiral.ts`, luật ở [docs/vong-xoay.md](docs/vong-xoay.md) |
| `goi_thien_tai` | `null` | Đợt quản trị viên gọi thử gần nhất, ập tới sau 10 phút thật |
| `trum` | `{"bat": true, "gio": [12, 20, 22], "mau": 1, "ti_le": {"tot": 0.3, "quy": 0.1}}` | Trùm thứ Bảy: bật tắt, những giờ mở trong ngày, hệ số nhân vào máu trùm, và tỉ lệ trang bị rớt ra bậc Tốt, bậc Quý |
| `goi_trum` | `null` | Trùm quản trị viên gọi thử gần nhất, mở đánh sau 2 phút |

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

Từ 2.000 người trở lên nên chia làm hai lệnh `dan.ts`, lệnh sau thêm `--tu 2000` để dùng người khác. Tình trạng máy chủ ghi vào `/tmp/trieu-rut-do.jsonl`, mỗi 5 giây một dòng. Kết quả lần đo gần nhất ở [Công nghệ](docs/cong-nghe.md#sức-chứa-đã-đo).

## Cấu trúc

| Thư mục | Nội dung |
| --- | --- |
| `shared` | Luật chung cho máy chủ và client. Mọi con số cân bằng nằm ở `shared/src/balance.ts`, riêng chỉ số trận đang dùng thì đọc qua `tuning()` trong `shared/src/tuning.ts`, của liên minh và chat ở `shared/src/alliance.ts`, của giao thương ở `shared/src/trade.ts`, của vùng giữa ở `shared/src/war.ts` |
| `server` | Máy chủ giữ toàn bộ trạng thái: tài khoản, địa hình, tìm đường, thế giới |
| `client` | Giao diện React và bản đồ PixiJS |
| `admin` | Trang quản trị Next.js |
| `assets` | Bộ hình đã xuất, tạo bằng mã trong `art` |
| `art` | Mã vẽ bộ hình, xem [hướng dẫn](art/README.md) |

Game đọc hình thẳng từ `assets`. Thêm gói hình khối vào `assets/quan_khoi` rồi đóng gói lại là game tự dùng, quân nào chưa có thì dùng hình phẳng. Quân có tệp trong `assets/quan_3d` thì vẽ bằng 3D, cách xuất tệp ở [đây](art/khoi/linh_3d/README.md#đưa-vào-game); máy không có WebGL2 thì tự về gói hình khối.

## Quy tắc phải giữ

- Máy chủ quyết định mọi thứ. Client chỉ gửi lệnh và vẽ lại.
- Địa hình dưới mây không bao giờ rời khỏi máy chủ.
- Ghi vào PostgreSQL trước, rồi mới đổi bộ nhớ và báo cho người chơi.
- Mỗi lệnh có mã riêng, gửi lại bao nhiêu lần cũng chỉ tính một lần.
- Tọa độ đã phát hành không bao giờ đổi. Mở rộng bản đồ là nối thêm vành đất ở mép ngoài.
- Cổng quản trị 8090 chỉ dành cho máy chủ Next.js, không bao giờ mở ra ngoài. Trên máy chủ thật, trang quản trị chỉ mở qua SSH. Muốn cho nó ra internet thì cần HTTPS, tên miền riêng, chỉ cho địa chỉ mạng đã duyệt, và máy đứng trước phải gửi `X-Forwarded-Proto`.
- Trình duyệt và app chỉ gọi tên miền của game. Máy chủ API nằm sau Caddy và chỉ nhận yêu cầu có khóa `GATE_KEY`. Khóa này không bao giờ được đưa vào mã client hay app.
- Khi chạy thật, đặt sau Caddy hoặc nginx có HTTPS và không mở cổng PostgreSQL ra internet. Đặt `TRUST_PROXY` để giới hạn đăng nhập tính theo từng người chơi.
- Kho công khai: không ghi tên miền, địa chỉ máy hay mật khẩu của máy chủ thật vào mã, issue hoặc PR.
