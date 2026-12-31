# Liên minh và chat

[Về mục lục](README.md)

Ký hiệu: ✅ đã có trong game · 🟡 có một phần · 📝 mới là kế hoạch. Mọi con số là **[Đoán]**, lấy từ `shared/src/alliance.ts`.

**Trong game hiện nay:** mọi mục ở trang này đều đã có, trừ mục cuối.

## ✅ Lập và quản lý liên minh

- Cần Bậc Trại 4, tốn 2.000 thức ăn và 2.000 gỗ. Chọn tên và ký hiệu 2 đến 4 chữ. Màu địa bàn được bốc ngẫu nhiên.
- Phe nào cũng vào được, tối đa 80 người. Người cùng liên minh không đánh được nhau. Cờ, đất và phe của liên minh tính theo người lập. Minh chủ chọn cho vào tự do hoặc phải duyệt.
- Tên 3 đến 24 ký tự, ký hiệu 2 đến 4 ký tự. Nhập sai thì màn lập liên minh nói rõ sai ở đâu.
- **Huy hiệu:** 4 hình khiên, 8 dấu hiệu, minh chủ và Phó minh chủ đổi được.
- **Hồ sơ:** thông báo cho thành viên (tối đa 300 ký tự), giới thiệu cho người ngoài đọc (tối đa 120 ký tự), Bậc Trại tối thiểu để vào.

| Chức danh | Quyền hạn |
| --- | --- |
| Minh chủ | Toàn quyền. Muốn rời đi thì phải giao quyền trước |
| Phó minh chủ | Cắm và tháo cờ, tuyên chiến, sửa hồ sơ, đổi chức danh cho ba bậc dưới mình, mời người bậc thấp hơn ra |
| Trưởng lão | Duyệt người xin vào |
| Trụ cột | Bậc ghi nhận |
| Thành viên | Người mới vào |

- **Cống hiến:** bảng xếp theo điểm tài nguyên đã góp và số việc đã giúp, có bảng tuần (tính lại 22 giờ tối Chủ nhật) và bảng tổng. Chưa đổi được thành thưởng.
- **Lực chiến liên minh:** cộng 50 người cao nhất, như bảng xếp hạng.

## ✅ Kho chung và viện trợ

- Góp vào kho chung không giới hạn, có bao nhiêu kéo bấy nhiêu cũng được. Kho dùng để nâng cấp liên minh, nghiên cứu và cắm cờ. Thành viên khai thác ở bãi trên đất mình thì kho được thêm 8%, không trừ của người khai thác. Quản trị viên chỉnh từ 0 đến 30% ở mục Đất liên minh.
- Gửi viện trợ không giới hạn số chuyến hay số lượng, hao 5% dọc đường. Từ Bậc Trại 18 mới gửi được, để chặn nick phụ. Đoàn vận tiêu hiện trên bản đồ tới khi hàng tới nơi. Quản trị viên tắt được viện trợ và đổi được hai số trong [trang quản trị](quan-tri.md), mục Cài đặt máy chủ. Hàng tới sau một lúc tùy quãng đường, nhanh gấp đôi quân thường.
- **Giúp đồng minh:** bấm một nút là giúp mọi việc đang chạy của cả liên minh. Mỗi lần giúp bớt 1% thời gian, ít nhất 30 giây, một việc nhận tối đa 10 lần. Người giúp được điểm nghề Quây quần.

## ✅ Cột cờ và lãnh thổ

Mỗi cột cờ là một thành lũy nhỏ. Đất của mỗi liên minh tô một màu riêng trên bản đồ và bản đồ nhỏ. Hai vùng chồng nhau thì phần chồng thuộc về bên cắm cờ trước. Thẻ cờ và bảng liên minh ghi đang giữ bao nhiêu ô.

| Luật | Con số |
| --- | --- |
| Đất quanh mỗi cột | Bán kính 10 ô |
| Hai cột nối được với nhau | Cách nhau không quá 20 ô |
| Cách cột cùng liên minh | Ít nhất 6 ô |
| Cách cột liên minh khác | Ít nhất 11 ô, tức ngoài vòng đất quanh cột của họ, trừ chỗ vừa hạ cờ của họ |
| Số cột | Cấp liên minh 1 được 10, mỗi cấp thêm 4, thêm 2 cho mỗi cấp nghiên cứu Nối cờ |
| Quân trong thành | 6 đạo, mỗi cấp liên minh thêm 2. Đánh từ trong thành thủ thêm 20%, không bị đánh lẻ |
| Tháo cột | Minh chủ và Phó minh chủ tháo được mọi cột trừ cột đang cháy, cột gốc chỉ tháo được khi là cột cuối, không hoàn tài nguyên |
| Giá | Cột đầu miễn phí. Sau đó cột thứ n tốn n × 2.000 gỗ và n × 750 đá, không tính cột đầu |
| Thời gian dựng | 15 phút |

- Cột đầu tiên phải cắm ở vùng nhà của phe mình. Không cắm được vào vùng nhà của phe khác.
- Cắm được trên mặt nước thoáng (đủ 3×3 ô). Cờ trên biển chỉ thuyền giữ và hạ được. Đất quanh cờ gồm cả nước lẫn bờ.
- Mất một cột thì phần đất phía sau bị đứt khỏi cột gốc cũng tắt theo.
- Cờ không tự mở mây. Mây chỉ mở khi trại, quân hay doanh trại của chính bạn đi tới. Ở chỗ còn mây thì không thấy cờ, trại hay quân của bất kỳ ai, kể cả đồng minh. Bản đồ nhỏ và bản đồ thế giới không đánh dấu liên minh khác, để khỏi bị lần theo mà săn. Chỗ đã mở mây thì trại và quân của ai đứng đó đều hiện trên bản đồ lớn; riêng đạo đang nấp vẫn phải cử trinh sát tới gần.
- Trong đất liên minh, quân được tiếp tế thức ăn từ trại.

## ✅ Hạ cờ ở vùng giữa

1. Đưa quân tới cột cờ của phe khác. Phải có liên minh mới đi hạ cờ được.
2. Có quân giữ cờ thì đánh nhau trước. Trận ở cờ mỗi nhịp 5 giây, để đồng minh kịp tới.
3. Hết quân giữ thì cờ cháy trong 1 giờ. Quân đốt bỏ đi hoặc thua thì lửa tắt.
4. Cháy hết thì mất đất. Bên hạ cờ được giữ chỗ 24 giờ để dựng cờ của mình.

Cờ ở vùng rìa không ai hạ được.

## ✅ Nghiên cứu chung

Minh chủ chọn, mỗi lúc một nhánh, tối đa 10 cấp mỗi nhánh.

| Nhánh | Mỗi cấp cho |
| --- | --- |
| Cấp liên minh | Thêm 4 cột cờ và 2 chỗ đóng quân trong mỗi thành |
| Gùi chung | Thu thập trong đất liên minh nhanh hơn 2% |
| Kể chuyện chung | Học nhanh hơn 2% khi trại nằm trong đất liên minh |
| Tập chung | Luyện lính nhanh hơn 2% khi trại nằm trong đất liên minh |
| Nối cờ | Thêm hai cột cờ |

Cấp n tốn n × 20.000 thức ăn, n × 20.000 gỗ, n × 8.000 đá và n giờ.

## ✅ Đồng minh

- Mỗi liên minh có tối đa 5 đồng minh, khác phe cũng kết được. Các đồng minh chung một khối, ai trong khối cũng là đồng minh của nhau.
- Minh chủ hoặc Phó mời ở mục Đồng minh, bên kia đồng ý thì có hiệu lực. Không gộp hai khối đã có sẵn.
- Đồng minh không đánh được trại, quân, doanh trại và cờ của nhau. Trận đang đánh dừng ngay, người gục tính tới lúc đó, không bên nào thắng. Quân đang kéo tới đánh thì quay về, cuộc vây thì giải.
- Đồng minh qua được mọi ải của nhau, cùng công và cùng thủ ải.
- Rời khối phải báo trước 24 giờ.

## ✅ Báo động

Khi có quân kéo tới đánh cờ hoặc đánh đạo quân của thành viên, cả liên minh thấy ai đánh, bao nhiêu lính, ở đâu và mấy giờ tới. Người chưa có liên minh thì tự mình nhận tin.

## ✅ Dời trại về đất liên minh

- Miễn phí mỗi 7 ngày một lần. Dời sớm hơn thì tốn 2 chuyến tài nguyên.
- Hai lần cách nhau ít nhất 24 giờ, và mọi đạo quân phải ở nhà.
- Chỗ mới phải nằm trong đất liên minh và trong vùng nhà của phe.

## ✅ Chat

| Luật | Con số |
| --- | --- |
| Kênh | Thế giới, liên minh, nhóm riêng |
| Nói ở kênh thế giới | Cần Bậc Trại 2 |
| Độ dài một câu | 200 ký tự |
| Tốc độ gửi | Mỗi câu cách nhau ít nhất 1 giây, tối đa 12 câu trong 60 giây trên tất cả các kênh |
| Nhóm riêng | Mỗi người tối đa 10 nhóm, mỗi nhóm 50 người |
| Lưu tin | 1 ngày |

Người chơi chặn được người khác và báo cáo từng câu. Mỗi người báo cáo tối đa 30 dòng một ngày. Quản trị viên xử lý trong [trang quản trị](quan-tri.md): bỏ qua, xóa dòng, hoặc xóa và cấm chat.

Ban quản trị gửi được **thông báo hệ thống** lên kênh thế giới. Tin này được tô nổi, người chơi không chặn hay báo cáo được, và người vào sau vẫn đọc được dù kênh đã trôi nhiều câu.

## Hộp thư góp ý và giới hạn gửi

Trong **Thêm → Góp ý → Hộp thư**, người chơi xem 20 góp ý hoặc báo lỗi của mình được cập nhật gần nhất. Khi có phản hồi mới, mục Góp ý có chấm báo và mở thẳng Hộp thư. Dấu đã đọc được nhớ riêng trên từng máy. Phản hồi vẫn có trong **Thêm → Nhật ký**.

Máy chủ tính theo tài khoản, dùng chung giữa các thiết bị và tính theo thời gian thực. Chat và góp ý có bộ đếm riêng. Góp ý và báo lỗi dùng cùng một hạn mức.

| Loại | Khoảng cách ban đầu | Khi tiếp tục gửi quá sớm | Hạn mức |
| --- | --- | --- | --- |
| Chat | 1 giây | 2, 4, 8, 16, 32, tối đa 60 giây | 12 tin trong 60 giây |
| Góp ý, báo lỗi | 10 giây | 20, 40, 80, 160, tối đa 300 giây | 20 mục trong 24 giờ |

Nút Gửi đếm ngược. Máy chủ từ chối tin gửi quá sớm, không xếp hàng để gửi sau. Chờ đủ rồi gửi thành công thì thời gian chờ trở về mức ban đầu, trừ khi đã chạm hạn mức. Gửi lại cùng mã của tin đã lưu khi nối lại không tăng thời gian chờ.

## 📝 Kế hoạch tiếp

- Trùm liên minh, đại khai quật, Đêm Hội: xem [Cày cuốc](cay-cuoc.md).
- Bàn Trận để hẹn nhiều đạo tới cùng lúc, chi viện, hiệp định: xem [Binh chủng và chiến tranh](binh-chung-chien-tranh.md#điều-phối-quân).
- Mục tiêu và xếp hạng liên minh theo mùa: xem [Kịch bản mùa 1](kich-ban-mua-1.md#mục-tiêu-liên-minh).
- Lọc từ cấm.
