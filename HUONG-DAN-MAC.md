# Chơi thử Kỷ Nguyên Bá Chủ trên máy Mac

Không cần biết lập trình. Lần đầu mất khoảng 15 phút, phần lớn là đợi tải về. Những lần sau chỉ cần làm lại bước 3.

## 1. Cài Docker Desktop (chỉ một lần)

Docker Desktop là ứng dụng giúp máy bạn chạy được máy chủ game.

1. Mở https://www.docker.com/products/docker-desktop/ và tải bản cho Mac. Máy đời M1 trở lên chọn **Apple Silicon**, máy cũ hơn chọn **Intel**. Không rõ thì bấm quả táo ở góc trên bên trái màn hình, chọn **Giới thiệu về máy Mac này** (About This Mac).
2. Mở tệp vừa tải, kéo biểu tượng Docker vào thư mục Ứng dụng.
3. Mở Docker, bấm đồng ý với điều khoản. Nếu nó mời tạo tài khoản thì có thể bỏ qua.

## 2. Tải game về

1. Đăng nhập GitHub, mở trang của dự án.
2. Bấm nút xanh **Code**, chọn **Download ZIP**.
3. Mở tệp ZIP trong thư mục Tải về để giải nén. Bạn sẽ có một thư mục tên `game-multiplayer-main`.

## 3. Bật game

1. Mở ứng dụng **Terminal**: bấm phím Command và phím cách, gõ `terminal`, nhấn Enter.
2. Gõ `bash` rồi một dấu cách, **chưa nhấn Enter**.
3. Kéo tệp `chay-game.sh` từ thư mục game thả vào cửa sổ Terminal, rồi nhấn Enter.

Đợi đến khi hiện chữ **Game đã chạy**. Trình duyệt sẽ tự mở game.

Muốn xây, luyện, thu thập nhanh hơn để thử cho lẹ, thêm một dấu cách và một con số vào cuối dòng trước khi nhấn Enter. Ví dụ thêm `10` là nhanh gấp 10 lần, riêng đi đường nhanh gấp 2 lần. Không thêm gì thì game chạy đúng tốc độ thật.

## 4. Mở trên điện thoại

1. Cho điện thoại nối **cùng wifi** với máy Mac.
2. Điện thoại Android: mở app **Kỷ Nguyên Bá Chủ**. App luôn nằm ngang và tự tìm máy Mac trong wifi. Nếu app báo chưa thấy máy chủ, gõ địa chỉ mà Terminal in ra ở dòng **Trên điện thoại**, ví dụ `192.168.1.20:8080`.
3. Điện thoại chưa cài app: mở trình duyệt, gõ địa chỉ đó, có dạng `http://192.168.1.20:8080`.
4. Bấm **Đã có tài khoản** và đăng nhập cùng tên, cùng mật khẩu. Hai máy sẽ thấy chung một trại.

## 5. Tắt game

Làm như bước 3 nhưng thêm một dấu cách và chữ `tat` vào cuối dòng. Nhân vật và trại vẫn còn cho lần sau.

## 6. Mở trang quản trị để tặng quà

Game phải đang chạy. Làm như bước 3 nhưng thêm một dấu cách và chữ `quan-tri` vào cuối dòng.

1. Lần đầu, Terminal hiện tên, mật khẩu và một mã QR. **Lưu mật khẩu lại ngay**, nó chỉ hiện một lần.
2. Trên điện thoại, cài **Google Authenticator**, bấm dấu cộng rồi quét mã QR đó.
3. Trình duyệt tự mở trang quản trị. Gõ tên, mật khẩu và mã 6 số đang hiện trong ứng dụng.
4. Tìm tên người chơi, bấm vào tên, nhập số muốn tặng rồi xem lại và bấm tặng.

Mục **Chỉ số trận** để chỉnh sức quân, sức thú và thời gian trận. Sửa số, xem ô **Đánh thử** ở dưới, ưng rồi mới bấm áp dụng. Đổi sai thì chọn một bản cũ ở cuối trang.

Mục **Máy chủ** để đặt người mới được bảo vệ bao nhiêu ngày và vùng giữa mở vào ngày thứ mấy.

Quên mật khẩu hoặc đổi điện thoại thì thêm chữ `mat-khau-quan-tri` thay cho `quan-tri` để lấy mật khẩu và mã QR mới. Trang này chỉ mở được trên chính máy Mac.

## Khi có trục trặc

| Bạn thấy | Cách xử lý |
| --- | --- |
| Terminal nói chưa có Docker hoặc Docker chưa chạy | Mở ứng dụng Docker, đợi nó khởi động xong rồi làm lại bước 3 |
| Máy Mac hỏi có cho nhận kết nối mạng không | Chọn **Cho phép**, nếu không điện thoại sẽ không vào được |
| App báo chưa thấy máy chủ, hoặc điện thoại không mở được trang | Kiểm tra hai máy cùng wifi, không dùng wifi dành cho khách, tắt VPN trên cả hai máy. Địa chỉ có thể đổi sau mỗi lần nối wifi, nên hãy chạy lại bước 3 để xem địa chỉ mới |
| Điện thoại mất kết nối giữa chừng | Máy Mac đang ngủ. Đánh thức nó, game tự nối lại |
| Lỗi khác | Chụp màn hình Terminal gửi lại để được giúp |

Địa chỉ này chỉ dùng trong nhà. Đừng mở nó ra internet, vì bản chơi thử chưa có HTTPS.
