# Trang quản trị

[Về mục lục](README.md)

Ký hiệu: ✅ đã có trong game · 🟡 có một phần · 📝 mới là kế hoạch · ❓ chưa quyết. **[Đoán]** là con số ước đoán, chưa qua chơi thử. Bảng đầy đủ ở [Trạng thái](trang-thai.md).

**Trong game hiện nay:** đăng nhập hai lớp, tìm người chơi, tặng quà và nhật ký tặng. Các phần khác là kế hoạch.

## Đang có trong game

| Việc | Chi tiết |
| --- | --- |
| Đăng nhập | Tên, mật khẩu và mã 6 số từ ứng dụng xác thực. Phiên dài 12 giờ |
| Tìm người chơi | Theo tên, xem đang chơi hay không, cấp trại, lực chiến |
| Xem một người chơi | Tài nguyên, phút rút ngắn, số lính, số dân và quà đã nhận |
| Tặng quà | Thức ăn, gỗ, đá, đá lửa và phút rút ngắn, kèm lời nhắn. Phải ghi lý do |
| Chỉ số trận | Sửa chỉ số quân chung, quân vùng, thuyền, thú, sức và số nhịp của lệnh từng tướng, rồi đánh thử trước khi áp dụng |
| Nhật ký tặng | Ai tặng, cho ai, bao nhiêu, vì sao, lúc nào |

- Mỗi lần tặng tối đa 10 triệu mỗi loại tài nguyên và 100.000 phút rút ngắn, để gõ nhầm số không làm hỏng máy chủ.
- Bấm hai lần hay mất mạng giữa chừng cũng chỉ cộng một lần.
- Quà dùng để tặng người chơi được chọn, ví dụ người giới thiệu game. Không bao giờ bán.
- Mở trang bằng `bash chay-game.sh quan-tri`, xem [README](../README.md#trang-quản-trị).
- Chưa có: phân quyền, người thứ hai duyệt, thu hồi quà và mọi mục ở bảng dưới ngoài phần tặng quà và chỉ số trận.

## Thiết kế đầy đủ

Trang quản trị viết bằng Next.js 16 và không sửa thẳng dữ liệu game. Nó gửi lệnh tới máy chủ, vì thế giới đang chạy trong bộ nhớ và sửa thẳng PostgreSQL sẽ làm hai bên lệch nhau.

| Mục | Làm được gì |
| --- | --- |
| Tổng quan | Số người đang chơi, tải máy chủ, lỗi, số người chơi mới |
| Người chơi | Tìm kiếm, xem lịch sử tài nguyên, khóa hoặc mở tài khoản, đền bù |
| Sự kiện và mùa | Lên lịch, xem trước, bật, tắt, xem kết quả |
| Cấu hình game | Chỉnh số liệu theo phiên bản, quay lại bản cũ khi sai |
| Bản đồ | Xem trực tiếp khu vực và cửa ải; tạo, xem trước và mở vùng đất mới kèm sự kiện; khóa vùng khi có lỗi |
| Chống gian lận | Danh sách tài khoản nghi là bot, chuyển tài nguyên bất thường |
| Thông báo và chat | Gửi thư toàn máy chủ, xử lý báo cáo, lọc từ cấm |
| Nhật ký | Ai làm gì, lúc nào, giá trị trước và sau |

### Cấu hình bảo vệ người mới

> 📝 Mới là kế hoạch.

Quản trị viên tự đặt số ngày bảo vệ cho từng server, theo một trong hai cách: tính theo tuổi server hoặc nhập thẳng số ngày.

| Ô cấu hình | Mặc định hoặc gợi ý | Ý nghĩa |
| --- | --- | --- |
| Cách tính | Theo tuổi server | Chọn tính theo tỷ lệ, hoặc nhập thẳng một con số |
| Tỷ lệ | 50% | Server đã mở 60 ngày thì người mới được bảo vệ 30 ngày |
| Số ngày tối thiểu | Bằng khiên tân thủ | Dùng khi server mới mở, vì 50% của vài ngày là quá ít |
| Mức trần | Gợi ý 42 ngày, để trống là không giới hạn | Tránh thời gian bảo vệ quá dài ở server lâu năm |
| Số ngày nhập thẳng | Trống | Khi dùng cách này thì bỏ qua ba ô tỷ lệ, tối thiểu và trần |

- **Chốt lúc gia nhập:** máy chủ tính và lưu giờ hết bảo vệ khi người chơi vào server. Đổi cấu hình chỉ áp dụng cho người vào sau.
- **Mất bảo vệ sớm:** ai chủ động đi đánh người khác thì mất bảo vệ ngay. Game phải hỏi lại trước khi gửi lệnh đó.
- **Xem trước:** trang quản trị hiện ngay số ngày mà người vào hôm nay sẽ nhận, trước khi lưu.
- **Nhật ký:** mỗi lần đổi đều ghi ai đổi, lúc nào, giá trị trước và sau.

Các mức gợi ý lấy từ [Tân thủ](tan-thu.md#bảo-vệ-người-mới).

### Chỉnh chỉ số quân, quái và thời gian trận

> 📝 Mới là kế hoạch.

Trận nhanh hay chậm là do chỉ số hai bên: quân súng xịn, giáp xịn đánh quân không giáp thì thắng nhanh, hai bên ngang nhau thì đánh lâu hơn. Quản trị viên chỉnh các chỉ số này theo từng loại quân, từng bậc và từng loại quái.

| Ô cấu hình | Áp dụng cho | Tác dụng |
| --- | --- | --- |
| Tấn công | Quân, quái | Sát thương mỗi đòn trước khi trừ giáp |
| Tốc độ đánh | Quân, quái | Số đòn trong một nhịp |
| Giáp | Quân, quái | Giảm sát thương phải nhận |
| Xuyên giáp | Quân, quái | Bỏ qua một phần giáp của đối phương |
| Máu | Quân, quái | Chịu được bao nhiêu sát thương thì gục |
| Thời gian trận ngắn nhất và dài nhất | Từng loại trận | Giữ trận không kết thúc quá chớp nhoáng hay kéo quá lâu |
| Số giây mỗi nhịp | Từng loại trận | Độ dày của diễn biến trên màn hình |

- **Chạy thử một trận:** chọn hai bên, loại quân, bậc và số lượng, rồi xem ai thắng, mất bao nhiêu giây, mỗi bên mất bao nhiêu quân. Kết quả đặt cạnh nhau giữa bản đang dùng và bản nháp.
- **Cùng một bộ tính:** chạy thử dùng đúng mã tính trận của máy chủ, nên kết quả khớp với trận thật cùng điều kiện.
- **Lưu nháp rồi mới áp dụng:** mỗi lần áp dụng tạo một phiên bản mới, quay lại bản cũ được. Trận đang đánh giữ phiên bản lúc bắt đầu.
- **Chặn số vô lý:** máu phải lớn hơn 0, và trang cảnh báo khi có cặp quân đánh mãi không xong.

Công thức trừ máu và các con số mặc định thuộc về thiết kế binh chủng và chiến tranh.

Bảo vệ trang quản trị:

- Đăng nhập hai lớp, tên miền riêng, chỉ cho phép địa chỉ mạng đã duyệt.
- Chia quyền: chủ game, vận hành sự kiện, hỗ trợ người chơi, chỉ xem.
- Máy chủ kiểm tra quyền ở từng lệnh, không chỉ dựa vào lớp chặn đường dẫn của Next.js. Một trong các lỗi tháng 12 là vượt quyền ở đúng lớp đó.
- Phát thưởng số lượng lớn cần người thứ hai duyệt.
