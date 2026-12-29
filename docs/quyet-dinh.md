# Quyết định đã chốt và còn chờ chốt

[Về mục lục](README.md)

Phần đầu là điều chủ dự án đã chốt. Tài liệu nào nói khác thì theo trang này.

## Đã chốt

### Tên game

- Từ 26/12/2026 game tên là **Kỷ Nguyên Bá Chủ**, thay cho Triều Rút. Cốt truyện biển rút giữ nguyên.
- Tên kỹ thuật vẫn là `trieu-rut`: dự án Docker, khóa lưu trên trình duyệt, mã app `vn.trieurut.game`. Đổi các tên này thì người chơi mất trại, bị đăng xuất hoặc phải cài lại app.

### Mùa và thời đại

- Thứ tự mùa theo tự nhiên: Xuân, Hạ, Thu, Đông. Mùa 1 là mùa Xuân, thời săn bắt hái lượm.
- Mỗi mùa 10 tuần, thêm 7 ngày Tuần Giao Mùa để nghỉ và chuẩn bị.
- Mỗi thời đại dài bốn mùa. Có năm thời đại: Đồ Đá, Đồ Đồng, Đồ Sắt, Cơ Khí, Hiện Đại.
- Sang mùa mới giữ thành và lính, nhưng phải cải tổ thành cho hợp khí hậu.
- Lính không hợp khí hậu thì yếu, bệnh, không chữa thì chết. Ví dụ lính sợ lạnh sang mùa Đông.
- Huấn luyện lại lính cùng nghề thì nhanh hơn. Ví dụ cung thủ lên loại cung mới nhanh hơn bộ binh chuyển sang cung.

### Bản đồ

- Thế giới hư cấu, không dùng bản đồ Trái Đất, để tránh chuyện chính trị.
- Bản đồ lớn thêm theo số người chơi. Đất chưa khám phá bị mây xám che. Mở đất thì có sự kiện “vùng đất mới vừa được phát hiện”.
- Vùng rìa an toàn, kể cả đất mới và các đảo. Trại và cờ ở rìa không ai đánh được, không ai bị hủy thành trên đất nhà.
- Vùng giữa là nơi đánh nhau, có mỏ lớn và tài nguyên quý.
- Mỏ cạn thì mọc lại ở chỗ khác: mỏ thường 1 đến 3 giờ; mỏ lớn 4, 8 và 12 giờ, có báo trước.
- Có một vùng biển không bao giờ cạn là Biển Sâu.

### Quân và chiến tranh

- Mùa 1 có 42 loại quân: 10 quân chung, 8 quân vùng, 12 thuyền, 12 quân bay. Quân bay chỉ bay quanh trại và doanh trại của mình, không chiếm cờ, không vây trại, không khai thác. Thủy binh không lên bờ, bộ binh không xuống nước.
- Mỗi phe có một lính riêng, chỉ phe đó luyện được (duyệt ngày 26/12/2026): Lâm Ước Leo Tán, Thạch Trấn Lăn Đá, Hải Đăng Thả Lưới, Kỵ Nguyên Lùa Bầy, Sa Lữ Vùi Cát. Thổi Ống, Vỏ Ốc, Gọi Triều để chung.
- Tướng và quân tăng sức cho nhau: tướng dẫn quân ruột từ nửa đạo thì lệnh mạnh thêm, tướng dẫn khác quân chủng thì lệnh yếu đi.
- Lính lấy từ dân và ăn lương thực. Không nuôi nổi thì lính về làm dân.
- Trận phải nhanh, không để người chơi có cảm giác chờ. Trong trận thấy thanh máu và quân thưa dần.
- Tấn công, tốc độ đánh, giáp, xuyên giáp và máu chỉnh được trong trang quản trị.
- Có vây thành, chiếm đóng, hủy thành, đầu hàng và giao thương, chỉ ở vùng giữa.
- Đói, bệnh, thiên tai và lạnh có chung một trần thiệt hại mỗi tuần.

### Người mới và cày cuốc

- Bắt đầu với một nhà chính. 13 nhà còn lại dựng dần theo nhiệm vụ, có tặng nguyên liệu.
- Bảo vệ người mới mặc định bằng 50% số ngày máy chủ đã mở, chỉnh được trong trang quản trị. Ví dụ máy chủ mở 60 ngày thì người mới được bảo vệ 30 ngày. Tự đi đánh người khác thì mất bảo vệ.
- Không bán gì bằng tiền thật.
- Quản trị viên tặng được tài nguyên cho người chơi được chọn, để họ giới thiệu game. Quà có nhật ký, không bán.
- Phải có bảng đua top lực chiến, sự kiện đa dạng và đào tìm kho báu.

### Liên minh

- Có cờ và lãnh thổ, viện trợ, báo động khi bị đánh, nghiên cứu do người đứng đầu điều hành, tăng tốc khi ở trong đất liên minh.
- Có chat thế giới, liên minh và nhóm.

### Kỹ thuật và hình ảnh

- Web và điện thoại dùng chung tài khoản, đồng bộ. Ứng dụng điện thoại bọc bản web.
- **Trên điện thoại chơi được bằng trình duyệt và bằng app, luôn nằm ngang.** Cầm dọc thì game bị che, hiện lời bảo xoay máy. App mở sau: đặt `PHONE_PLAY=app` trên máy chủ là app vào chơi được.
- Công nghệ mới để tránh lỗi CVE. Trang quản trị viết bằng Next.js, dữ liệu dùng PostgreSQL.
- Hình tự làm, 2D nhưng có khối, dựng bằng Blender. Nhân vật cần cử động, không cần xoay.
- Nút và biểu tượng cũng sẽ làm bằng Blender, chữ để riêng khỏi hình.
- Thử tải 100 người chơi để sau. Lúc đầu chơi thử trên máy Mac bằng Docker.

### Chốt thêm tối 25/12/2026

- Mỗi thế giới bắt đầu với 4.000 chỗ, mỗi lần mở đất thêm 1.000, tối đa 8.000. Chơi thử thì dùng bản đồ nhỏ 500 người.
- Thế giới đầy thì tự mở thế giới mới cho người đăng ký sau (chốt ngày 26/12/2026). Xem [Nhiều thế giới](cong-nghe.md#nhiều-thế-giới).
- Tướng và mảnh tướng được giữ sang mùa sau.
- Mỗi người một nhân vật trên mỗi máy chủ, tự do chỉnh ngoại hình.
- Viện trợ: mỗi ngày nhận tối đa 1 chuyến, hao 5%, nhà cấp 10 mới gửi được, theo cách mới là Bậc Trại 18. Cả ba số chỉnh được trong trang quản trị.
- Mùa Thu là mùa gom hạt và trữ đồ cho mùa Đông: ẩm, mưa lũ, kho dễ mốc, phải hun khói và lợp mái. Chi tiết ở [Các mùa sau](cac-mua-sau.md#mùa-3-mùa-thu).
- **Bỏ** kiểu lên cấp giống ROK, tức nâng một nhà chính từ cấp 1 tới 25. Thay bằng **“Làm gì giỏi nấy”**: năm nghề và Bậc Trại, xem [Phát triển trại](phat-trien-trai.md).

- **Vòng xoáy:** thiên tai kéo theo đói, dịch và loạn. **Không có vai theo mùa**, ai cũng làm được mọi việc. Xem [Vòng xoáy](vong-xoay.md).
- Năm phe bị thiên tai khác tuần, tổng cả mùa vẫn bằng nhau.
- Tài nguyên theo vùng và thời đại (duyệt ngày 26/12/2026): mỗi vùng giàu một thứ, mỗi loại đất một vật liệu, biển có xương cá lớn, vật liệu đổi theo thời đại. Xem [Bản đồ](ban-do.md#nét-riêng-mỏ-và-vật-liệu-của-từng-vùng) và [Các mùa sau](cac-mua-sau.md#tài-nguyên-theo-thời-đại).
- Thao tác phải đơn giản, đừng phức tạp quá.

### Chốt sáng 26/12/2026

- **Tướng có thể tử trận** nếu đã trọng thương mà không rút về nghỉ. Chết thì mất hết cấp và kỹ năng, tuyển lại từ đầu bằng mảnh tướng.
- Tướng đi một mình đánh nhau được, quân không có tướng cũng đi được.
- **Doanh trại dã chiến** dựng ngoài bản đồ cho quân ăn, nghỉ, chữa thương. Phe khác phá được ở vùng giữa, ở vùng rìa thì an toàn. Mỗi phe một kiểu lều và một kiểu vây trại, nhìn dáng là biết của phe nào.
- Mọi trận đánh và mọi chuyến đi nhanh gấp đôi so với bản 0.25.

### Chốt tối 26/12/2026

- Trùm mở ở chỗ ngẫu nhiên trong vùng của nó.
- Trùm rớt trang bị cho tướng: chắc chắn có một món, may rủi chỉ ở bậc. Không bán, không tặng. Hình từng món vẽ tĩnh bằng FLUX 3.1, không cử động.

### Chốt ngày 29/12/2026

- Thuyền Chở Quân để đưa quân bộ qua sông, qua biển mà không cần qua cửa ải. Chiến thuyền không còn chở quân.
- Bến Chở Quân dựng ngoài trại, ở ô đất sát nước. Mỗi người một bến và 2 thuyền; thuyền còn sống vẫn tính vào 2 chiếc. Bến bị phá thì dựng lại được, thuyền đang có vẫn dùng.
- Mỗi thuyền chở cả một đạo, không giới hạn lính. Máu thuyền theo Bậc Trại.
- Quân trên thuyền không đánh trả. Chiến thuyền của người ngoài liên minh và không phải đồng minh (kể cả cùng phe) lại gần thì bám đánh tới khi quân lên bờ. Thuyền hết máu thì mất cả đạo, tướng và đồ tướng đang đeo.
- Các con số (máu, giá, giờ đóng, tầm chặn) là **[Đoán]**, nằm ở `shared/src/ferry.ts`.

## Còn chờ chốt

- Cách tính thắng mùa, phiếu cuối mùa và sự kiện theo tình hình. Xem [Rà lối chơi](ra-loi-choi.md#còn-chờ-chốt).

Các con số còn ghi **[Đoán]** sẽ chỉnh sau khi chơi thử.
