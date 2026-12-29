# Đưa game lên máy chủ thật

Dành cho máy chủ Ubuntu 22.04 hoặc 24.04 trở lên. Người làm chỉ cần vào được máy chủ bằng SSH và chép từng lệnh. Muốn chơi thử trên máy Mac thì xem [hướng dẫn kia](HUONG-DAN-MAC.md).

> Kho này công khai. Tên miền, địa chỉ máy, mật khẩu và bản sao lưu nằm trong hai thư mục `may-chu-rieng/` và `sao-luu/` trên máy chủ, Git đã được dặn bỏ qua. Đừng chép chúng vào kho hay dán lên GitHub.

## 1. Chuẩn bị

1. **Tên miền:** ở nơi mua tên miền, tạo một bản ghi loại `A` trỏ về địa chỉ IPv4 của máy chủ. Không tạo bản ghi `AAAA`. Dùng Cloudflare thì để đám mây màu xám, hoặc màu cam nếu làm theo mục [Bật proxy của Cloudflare](#bật-proxy-của-cloudflare). Định [giấu địa chỉ máy chủ](#giấu-địa-chỉ-máy-chủ) ngay từ đầu thì đừng tạo bản ghi nào, cứ cài game rồi làm mục đó, IP sẽ không bao giờ lộ qua tên miền.
2. **Cổng mạng:** mở cổng TCP 80 và 443, và UDP 443, trong bảng điều khiển của nhà cung cấp máy chủ. Không mở cổng nào khác ngoài SSH.
3. **Docker:** vào máy chủ rồi chạy:

```sh
curl -fsSL https://get.docker.com | sudo sh
sudo apt-get install -y git
```

## 2. Cài game

```sh
sudo git clone https://github.com/soutechnology/game-multiplayer.git /opt/trieu-rut
cd /opt/trieu-rut
sudo bash may-chu.sh cai-dat
```

Lệnh hỏi tên miền, hỏi máy đã có web khác chưa và tên miền có bật proxy của Cloudflare không, rồi tự làm hết phần còn lại: tạo mật khẩu ngẫu nhiên, dựng game, bật HTTPS. Cuối cùng nó in tài khoản quản trị **một lần duy nhất**, hãy lưu lại ngay.

Mở `https://tên-miền` trên máy tính. Vào được game là xong. Máy khởi động lại thì game tự chạy lại.

Muốn người chơi quên mật khẩu có chỗ để nhắn, ghi đường dẫn nhóm hay trang hỗ trợ vào dòng `SUPPORT_URL=` trong `may-chu-rieng/cau-hinh.env`, rồi chạy `sudo bash may-chu.sh bat`.

Trình duyệt trên máy tính và điện thoại đều chơi được, điện thoại phải xoay ngang. App điện thoại thì lúc đầu chỉ thấy lời báo sẽ mở sau. Muốn mở cho app thì ghi `PHONE_PLAY=app` vào cùng tệp đó rồi chạy lại lệnh trên.

Đông người tới mức hết chỗ dựng trại thì game tự mở thế giới mới, bạn không phải làm gì. Mặc định mở tối đa bằng số nhân CPU của máy. Muốn ít hơn thì ghi ví dụ `MAX_WORLDS=2` vào cùng tệp đó rồi chạy lại lệnh trên.

### Máy đã có web khác

Tên miền có bật proxy của Cloudflare thì không cần mục này, xem [Bật proxy của Cloudflare](#bật-proxy-của-cloudflare).

Trả lời `co` rồi `khong` thì game chỉ nghe ở `127.0.0.1:8088` và không đụng tới web đang có. Web đó phải lo HTTPS và chuyển tên miền của game vào đây. Với nginx:

```nginx
location / {
    proxy_pass http://127.0.0.1:8088;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_read_timeout 1h;
}
```

Thiếu `X-Forwarded-For` thì mọi người chơi bị tính chung một giới hạn đăng nhập. Mỗi người chơi giữ một kết nối suốt lúc chơi, nên tăng `worker_connections` lên ít nhất gấp đôi số người chơi dự tính.

## 3. Giấu máy chủ sau tên miền

Người chơi chỉ thấy tên miền của game. Caddy nhận mọi yêu cầu ở đó rồi chuyển vào máy chủ API nằm trong mạng riêng của Docker, kèm một khóa bí mật. Yêu cầu nào không có khóa thì máy chủ API từ chối. Khóa được tạo tự động lúc cài, nằm ở dòng `GATE_KEY=` trong `may-chu-rieng/cau-hinh.env`, không bao giờ xuống trình duyệt hay app. Lộ khóa thì xóa dòng đó rồi chạy `sudo bash may-chu.sh bat` để có khóa mới.

App điện thoại cũng đi qua tên miền này. Không nhúng khóa vào app, vì ai có tệp cài cũng lấy ra được.

### Bật proxy của Cloudflare

Dùng khi muốn giữ bản ghi `A` và để đám mây màu cam. Cloudflare lo chứng chỉ cho người chơi, máy chủ tự lo đoạn còn lại, không phải dán gì.

1. Cài game như [mục 2](#2-cài-game), trả lời `co` khi lệnh hỏi về proxy của Cloudflare.
2. Trong Cloudflare, chọn **SSL/TLS → Full**. Đừng chọn Flexible, trang sẽ chuyển hướng vòng mãi. Để **Network → WebSockets** ở On.

**Máy đã có web khác giữ cổng 80 và 443:** trả lời `co` cả hai câu. Game mở cổng riêng, thường là 8443, và không đụng tới web kia. Lệnh cài in ra số cổng. Làm thêm:

1. Mở cổng TCP đó trong bảng điều khiển của nhà cung cấp máy chủ.
2. Trong Cloudflare, vào **Rules → Origin Rules → Create rule**. Chọn điều kiện **Hostname equals** tên miền của game, phần **Destination Port** chọn **Rewrite to** rồi ghi số cổng đó. Gói miễn phí dùng được.
3. Bật **Always Use HTTPS** cho tên miền, vì cổng này chỉ nhận HTTPS.

Chế độ SSL/TLS áp dụng cho cả tên miền gốc. Web kia dùng chung tên miền gốc và đang để Full (strict) thì đừng hạ xuống Full, hãy dán Origin Certificate cho game như phần dưới.

Máy đã cài mà chưa trả lời `co` thì chạy `sudo bash may-chu.sh chung-chi tu-ky`. Muốn chuyển đám mây về màu xám thì chạy `sudo bash may-chu.sh chung-chi tat`.

**Không bắt buộc, chặt hơn:** muốn Cloudflare kiểm cả chứng chỉ của máy chủ thì vào **SSL/TLS → Origin Server → Create Certificate**, chạy `sudo bash may-chu.sh chung-chi`, dán Origin Certificate rồi Private Key, sau đó chọn **Full (strict)**. Không gửi khóa này cho ai.

Cổng 80 và 443 vẫn mở, nên ai biết IP vẫn gọi thẳng được vào máy. Muốn đóng hẳn thì dùng đường hầm ở mục dưới.

### Giấu địa chỉ máy chủ

Như trên thì tra tên miền vẫn ra địa chỉ IP của máy. Muốn giấu cả IP để tránh bị tấn công thẳng vào máy thì cho game đi qua đường hầm của Cloudflare. Máy tự gọi ra Cloudflare, nên không cần mở cổng web nào.

1. Đưa tên miền về Cloudflare quản lý.
2. Trong Cloudflare, vào **Networking → Tunnels → Create Tunnel**, đặt tên, rồi chép câu lệnh có mã mà trang đó đưa ra. Đừng chạy câu lệnh đó.
3. Trên máy chủ, chạy `sudo bash may-chu.sh an-dia-chi` rồi dán vào. Mã không đúng thì game vẫn chạy như cũ. Từ lúc xong bước này tới hết bước 4, người chơi chưa vào được.
4. Trong Cloudflare, xóa bản ghi `A` cũ của tên miền. Mở đường hầm vừa tạo, thêm **Published application** với tên miền của game và Service URL `http://web:80`.
5. Bật **Always Use HTTPS** cho tên miền. Rồi đóng cổng 80 và 443 trong bảng điều khiển của nhà cung cấp máy chủ, chỉ giữ SSH.

Tên miền từng trỏ thẳng về máy thì IP cũ còn nằm trong các trang lưu lịch sử tên miền. Muốn kín hẳn thì đổi IP sau khi bật, và đừng trỏ tên miền nào khác về IP mới. Muốn thôi thì chạy `sudo bash may-chu.sh an-dia-chi tat` rồi tạo lại bản ghi `A`.

## Đặt trang quản trị trên Vercel

Không bắt buộc. Trang quản trị mặc định chỉ mở được qua SSH. Làm mục này thì mở được từ mọi nơi, đổi lại ai biết địa chỉ cũng thấy ô đăng nhập, và cổng quản trị của máy chủ game có một lối vào từ internet ở `https://tên-miền/cong-quan-tri/`. Lối đó từ chối mọi yêu cầu không kèm khóa, và khóa chỉ nằm ở máy chủ game và ở Vercel.

1. Trên máy chủ, tạo một khóa: `openssl rand -hex 24`.
2. Thêm hai dòng vào `/opt/trieu-rut/may-chu-rieng/cau-hinh.env`:
   - `ADMIN_API_KEY=` khóa vừa tạo.
   - `ADMIN_PASSWORD=` mật khẩu bạn chọn, ít nhất 12 ký tự. Có dòng này thì đăng nhập chỉ cần mật khẩu. Bỏ dòng này thì vẫn đăng nhập bằng tên, mật khẩu và mã 6 số như trước, an toàn hơn.
3. Chạy `sudo bash may-chu.sh cap-nhat`.
4. Trên [Vercel](https://vercel.com/new), nhập kho này và đặt **Root Directory** là `admin`.
5. Thêm hai biến môi trường cho dự án:
   - `GAME_ADMIN_URL` = `https://tên-miền/cong-quan-tri`
   - `ADMIN_API_KEY` = đúng khóa ở bước 1
6. Bấm **Deploy**, rồi mở địa chỉ Vercel đưa ra.

`ADMIN_PASSWORD` chỉ đặt ở máy chủ game, không đặt ở Vercel. Đổi mật khẩu thì sửa dòng đó rồi chạy `sudo bash may-chu.sh bat`, mọi phiên cũ bị đăng xuất. Muốn đóng lối vào từ internet thì xóa dòng `ADMIN_API_KEY` rồi chạy lại lệnh đó.

Gõ sai quá 10 lần trong một phút thì ô đăng nhập khóa một phút, tính chung cho mọi người.

## Tự cập nhật: máy thử và máy chính

- `dev`: mọi thay đổi mở PR vào đây. Kiểm thử xanh thì tự gộp rồi lên **máy thử**.
- `main`: bản ổn định. Muốn phát hành thì [mở PR từ dev vào main](https://github.com/soutechnology/game-multiplayer/compare/main...dev) rồi gộp. Game lên **máy chính** ngay, không kiểm lại. Đừng đẩy thẳng gì khác vào `main`.

Mỗi lần phát hành, GitHub tự chốt số phiên bản, ghi một commit "Phiên bản X.Y.Z" liệt kê mọi thay đổi, tạo [bản phát hành](https://github.com/soutechnology/game-multiplayer/releases) và đưa số đó về `dev`. Có commit bắt đầu bằng `Thêm` hoặc `feat` thì tăng số giữa, không thì tăng số cuối. PR không cần tự nâng số phiên bản nữa.

Cần hai máy chủ, vì một máy chỉ chạy được một bản. Cả hai cài theo mục 2. Trên máy thử chạy thêm `cd /opt/trieu-rut && sudo git switch dev`, rồi `sudo bash may-chu.sh cap-nhat`.

Để GitHub tự cập nhật được, làm cho từng máy:

1. Tạo một khóa SSH riêng cho việc này (`ssh-keygen -t ed25519 -f khoa-trien-khai -N ''`), thêm phần công khai vào `~/.ssh/authorized_keys` của một tài khoản trên máy chủ. Tài khoản đó phải chạy được `sudo` không hỏi mật khẩu.
2. Trên GitHub, vào **Settings → Environments**, tạo `test` (máy thử) và `production` (máy chính). Ở **Deployment branches**, cho `test` chỉ nhánh `dev`, `production` chỉ nhánh `main`.
3. Trong mỗi môi trường đặt bốn secret: `SSH_HOST`, `SSH_USER`, `SSH_KEY` (phần bí mật của khóa) và `SSH_KNOWN_HOSTS` (kết quả của `ssh-keyscan địa-chỉ-máy`).

Cuối cùng, đổi **Settings → General → Default branch** sang `dev` để PR mới tự nhắm vào đó.

## 4. Bật báo động

GitHub xem máy chủ mỗi 10 phút và nhắn vào Telegram đang dùng khi game sập, sao lưu hỏng hoặc ổ đĩa sắp đầy. Mỗi chuyện báo một lần, xong thì báo đã ổn. GitHub có lúc chạy trễ, nên tin có thể tới sau vài phút tới hơn nửa giờ.

Vào kho trên GitHub, chọn **Settings → Secrets and variables → Actions → New repository secret**:

- Tên: `TEN_MIEN_GAME`
- Giá trị: tên miền của game, không có `https://`

Trong lượt chạy kế tiếp, Telegram nhận tin "Đã bật báo động". Muốn thử ngay thì vào **Actions → Canh máy chủ → Run workflow**.

## 5. Hẹn ngày mở beta

Trước ngày này cứ chơi thử thoải mái. Khi đã chốt ngày:

```sh
sudo bash may-chu.sh mo-cua "2027-01-10 19:00"
```

- Giờ ghi theo giờ Việt Nam. Trước giờ đó chưa ai đăng ký được.
- Nếu đã có nhân vật chơi thử, lệnh hỏi lại rồi **xóa sạch** để mọi người bắt đầu bằng nhau. Quản trị viên và cấu hình được giữ, và có một bản sao lưu trước khi xóa.
- Lịch mùa 1 tính từ giờ mở: ngày 8 học được quân vùng, ngày 11 mở ải vào Biên viễn, ngày 21 ải vào Đáy cạn, ngày 31 ải vào Rốn Nước, mùa dài 70 ngày. Mục nào đã tự chỉnh trong trang quản trị thì giữ số đã chỉnh. Lệnh in ra ngày giờ cụ thể.
- Chưa tới ngày mở thì chạy lại lệnh để dời ngày.

## 6. Việc hằng ngày

| Muốn làm | Lệnh, chạy trong `/opt/trieu-rut` |
| --- | --- |
| Lên bản mới | `sudo bash may-chu.sh cap-nhat` |
| Xem có ổn không | `sudo bash may-chu.sh trang-thai` |
| Xem nhật ký lỗi | `sudo bash may-chu.sh nhat-ky` |
| Mở trang quản trị | `sudo bash may-chu.sh quan-tri` |
| Tắt trang quản trị | `sudo bash may-chu.sh quan-tri tat` |
| Mở trang quản trị ở tên miền riêng | `sudo bash may-chu.sh quan-tri-domain`, xem [bên dưới](#mở-trang-quản-trị-ở-tên-miền-riêng) |
| Tra dấu hiệu gian lận | `sudo bash may-chu.sh tra-cuu bat-thuong`, xem [Sổ của cải](docs/so-cua-cai.md) |
| Quên mật khẩu quản trị | `sudo bash may-chu.sh mat-khau-quan-tri` |
| Giấu địa chỉ IP | `sudo bash may-chu.sh an-dia-chi`, xem [mục 3](#giấu-địa-chỉ-máy-chủ) |
| Đổi chứng chỉ khi dùng Cloudflare | `sudo bash may-chu.sh chung-chi`, xem [mục 3](#bật-proxy-của-cloudflare) |
| Tắt, bật | `sudo bash may-chu.sh tat`, `sudo bash may-chu.sh bat` |

`cap-nhat` dựng bản mới xong mới tắt bản cũ và có sao lưu trước. Trong lúc đổi, người chơi thấy trang "đang nghỉ một lát" rồi tự vào lại.

### Mở trang quản trị ở tên miền riêng

Mặc định trang quản trị chỉ vào được qua SSH. Muốn vào thẳng bằng trình duyệt thì cho nó đi qua đường hầm riêng của Cloudflare, khóa bằng Cloudflare Access để chỉ email của bạn vào được. Không phải mở cổng nào trên máy chủ. **Khóa trước, mở sau**, theo đúng thứ tự này:

1. **Bật mã đăng nhập qua email:** trong Cloudflare, vào **Zero Trust → Integrations → Identity providers → Add new identity provider → One-time PIN**.
2. **Tạo khóa:** vào **Zero Trust → Access controls → Applications → Create new application → Self-hosted and private**. Chọn **Add public hostname**, ghi tên miền của trang quản trị, ví dụ `admin.tenmien.vn`, để trống đường dẫn. Tạo một policy loại **Allow**, phần **Include** chọn **Emails** rồi ghi đúng email của bạn.
3. **Tạo đường hầm:** vào **Networking → Tunnels → Create Tunnel**, chép câu lệnh có mã nhưng đừng chạy. Mở đường hầm đó, chọn **Add route → Published application**, ghi cùng tên miền và Service URL `http://admin:3000`. Không dùng chung đường hầm với game.
4. **Nối máy chủ:** chạy `sudo bash may-chu.sh quan-tri-domain`, gõ tên miền rồi dán câu lệnh vừa chép. Chưa thấy khóa Access thì lệnh từ chối mở.

Từ đó mở tên miền ấy, nhập email, gõ mã nhận trong thư, rồi đăng nhập bằng tài khoản quản trị như cũ. Đừng xóa khóa Access khi đường hầm còn chạy. Muốn đóng thì chạy `sudo bash may-chu.sh quan-tri-domain tat` trước.

## 7. Sao lưu và khôi phục

Máy tự sao lưu mỗi giờ vào thư mục `sao-luu/`, giữ mọi bản trong 48 giờ, rồi mỗi ngày một bản trong 30 ngày. Mỗi ngày nó dựng thử bản mới nhất để chắc là dùng được.

```sh
sudo bash may-chu.sh sao-luu                 # sao lưu ngay
sudo bash may-chu.sh khoi-phuc               # xem các bản đang có
sudo bash may-chu.sh khoi-phuc <tên tệp>     # quay về bản đó
```

Khôi phục dựng xong bản mới rồi mới thay bản cũ, nên tệp hỏng không làm mất dữ liệu đang có.

**Nên chép thêm ra ngoài máy.** Ổ đĩa hỏng thì mất cả game lẫn bản sao lưu nằm cùng máy. Game dùng [rclone](https://rclone.org/docs/), nối được với Google Drive, S3, Cloudflare R2 và nhiều nơi khác:

1. Trên máy tính của bạn, cài rclone và chạy `rclone config`, đặt tên nơi lưu là `kho`.
2. Chép tệp `rclone.conf` vừa tạo vào `/opt/trieu-rut/may-chu-rieng/rclone/` trên máy chủ.
3. Sửa `/opt/trieu-rut/may-chu-rieng/cau-hinh.env`, đặt `SAO_LUU_XA=kho:trieu-rut`, rồi chạy `sudo bash may-chu.sh bat`.

Nơi lưu phải để riêng tư, vì bản sao lưu có tên và mật khẩu đã băm của người chơi.

**Chuyển sang máy khác:** cài game trên máy mới, chép tệp `.dump` mới nhất vào thư mục `sao-luu/`, rồi chạy `khoi-phuc`.
