# Cấu hình máy chủ

[Về mục lục](README.md)

Các mục chỉnh được cho từng máy chủ và luật vùng giữa đang chạy. Cách cài máy chủ thật nằm ở [hướng dẫn máy chủ](../HUONG-DAN-MAY-CHU.md).

## Tài khoản và sức chứa

- **Quên mật khẩu** thì dùng mã khôi phục lấy trong Cài đặt của game. Mất cả mã thì quản trị viên cấp mã mới ở trang của người chơi đó. Đặt `SUPPORT_URL` là trang hoặc nhóm chat của bạn, để màn quên mật khẩu có đường dẫn tới.
- **Đăng ký mở cho mọi người.** Máy của người chơi tự giải một bài toán nhỏ, dưới một giây. Mạng nào tạo nhiều tài khoản thì bài khó dần, quá 30 tài khoản một giờ hoặc 150 một ngày thì phải đợi. Con số nằm ở `SIGNUP` trong `server/src/signup.ts`. Khi thử tải bằng máy thì đặt `SIGNUP_GUARD=off`.
- **Đông người thì tự mở thêm thế giới,** tối đa bằng số nhân CPU của máy, đổi bằng `MAX_WORLDS`. Nên tính 3.000 người cùng chơi cho mỗi thế giới, dùng gần một nhân và khoảng 1 GB RAM. Xem [Nhiều thế giới](cong-nghe.md#nhiều-thế-giới).
- Giới hạn tài khoản đếm theo địa chỉ mạng, nên máy chủ đặt sau nginx hay Caddy phải nhận được địa chỉ thật của người chơi.

## Luật vùng giữa

Mọi chỗ cách tâm bản đồ dưới 470 ô là vùng giữa, trên bản đồ có vòng đỏ đậm.

| Việc | Luật |
| --- | --- |
| Mỏ lớn | Nhiều đội cùng lấy. Biên viễn 3 đội, Đáy cạn 6 đội và 2 Ngọc Triều mỗi chuyến, Rốn Nước 10 đội và 4 Ngọc Triều. Lấy cạn thì mọc lại chỗ khác trong cùng vùng sau 4, 8 hoặc 12 giờ, báo trước 30, 60 hoặc 120 phút |
| Vây trại | Chủ liên minh hoặc phó tuyên chiến, sau ít nhất 24 giờ mới tới Giờ Chiến (19 đến 22 giờ thứ Ba, thứ Năm, Chủ nhật). Vỡ hai trong ba mặt là mất trại |
| Bị chiếm | Bãi sản xuất còn một nửa, không xây và luyện được, tới hết Giờ Chiến sau. Giải vây được thì thôi, không thì trại dời về vùng nhà, hoặc bị hủy nếu bên chiếm ra lệnh |
| Bị hủy | Nhà về cỡ nhỏ, mất tối đa 3 chuyến của cải. Giữ Bậc Trại, nghề, quân, bậc lính, Ngọc Triều. Nới lại tới cỡ cũ tốn 30% giá và 20% thời gian |

`GAME_PACE` rút ngắn cả các mốc giờ này, trừ thời gian của từng trận.

## Bảng `server_settings`

Lệnh `may-chu.sh mo-cua` đặt sẵn lịch mùa 1 cho máy chủ thật. Mười cấu hình riêng của từng máy chủ nằm trong bảng `server_settings`, chưa có dòng nào thì dùng mặc định. Đọc và ghi qua `world.settings`, sửa thẳng trong bảng thì phải khởi động lại máy chủ:

| Khóa | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `bao_ve_nguoi_moi` | `{"share": 0.5, "minDays": 3, "maxDays": null}` | Bảo vệ người mới bằng một nửa số ngày máy chủ đã mở lúc họ vào, ít nhất 3 ngày. Tự đi đánh người khác thì mất |
| `cua_ai` | `{"bat": true, "nguoi": 3, "khung_gio": true, "phut": {"bien_vien": 12, "day_can": 24, "ron_nuoc": 40}}` | Phải chiếm ải mới vào được vùng giữa. `nguoi` là số người tối thiểu cùng đánh, `khung_gio` là chỉ công trong Khung Giờ Chiến, `phut` là độ bền cổng từng ải |
| `ngay_mo_vung` | `{"bien_vien": 11, "day_can": 21, "ron_nuoc": 31, "mua": 70}` | Ải vào từng vành mở vào ngày thứ mấy của máy chủ, và `mua` là số ngày của mùa. Đáy cạn và Rốn Nước nằm dưới biển cho tới ngày mở, trừ khi đã có trại hay cờ ở đó |
| `ngay_quan_vung` | `{"ngay": 1}` | Ngày thứ mấy của máy chủ thì bắt đầu học được quân vùng. Theo thiết kế là ngày 8 |
| `vien_tro` | `{"trips": 1, "fee": 0.05, "marks": 18}` | Mỗi ngày nhận viện trợ tối đa mấy chuyến, hao bao nhiêu dọc đường, từ Bậc Trại mấy mới gửi được. `trips` bằng 0 là tắt |
| `nghe` | `{"points": {…}, "daily": 100, "markPoints": 1, "markCost": 1}` | Điểm từng việc của năm nghề, số điểm mỗi nghề được tính đủ mỗi ngày, và hệ số nhân vào giá Bậc Trại |
| `thien_tai` | bật, mức 100%, trần 15 chuyến và 5% lính mỗi tuần, miễn 9 ngày đầu, lịch 10 tuần mùa Xuân | Lịch, mức độ và trần thiệt hại của thiên tai. Mặc định đầy đủ là `SPRING` trong `shared/src/nature.ts` |
| `vong_xoay` | bật, hồi 3 lương và 4 sức khỏe mỗi ngày, 2 đoàn chạy đói mỗi vùng đói mỗi ngày, 40% thành cướp, lịch thiên tai riêng của năm vùng nhà | Vòng xoáy đói, dịch, loạn. Mặc định đầy đủ là `SpiralSetting` trong `shared/src/spiral.ts`, luật ở [docs/vong-xoay.md](vong-xoay.md) |
| `goi_thien_tai` | `null` | Đợt quản trị viên gọi thử gần nhất, ập tới sau 10 phút thật |
| `trum` | `{"bat": true, "gio": [12, 20, 22], "mau": 1, "ti_le": {"tot": 0.3, "quy": 0.1}}` | Trùm thứ Bảy: bật tắt, những giờ mở trong ngày, hệ số nhân vào máu trùm, và tỉ lệ trang bị rớt ra bậc Tốt, bậc Quý |
| `goi_trum` | `null` | Trùm quản trị viên gọi thử gần nhất, mở đánh sau 2 phút |
