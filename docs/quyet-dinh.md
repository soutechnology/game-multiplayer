# Quyết định đã chốt và còn chờ chốt

[Về mục lục](README.md)

Phần đầu là điều chủ dự án đã chốt. Tài liệu nào nói khác thì theo trang này.

## Đã chốt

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

- Mùa 1 có 21 loại quân: 10 quân chung, 8 quân vùng, 3 thuyền.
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
- Công nghệ mới để tránh lỗi CVE. Trang quản trị viết bằng Next.js, dữ liệu dùng PostgreSQL.
- Hình tự làm, 2D nhưng có khối, dựng bằng Blender. Nhân vật cần cử động, không cần xoay.
- Nút và biểu tượng cũng sẽ làm bằng Blender, chữ để riêng khỏi hình.
- Thử tải 100 người chơi để sau. Lúc đầu chơi thử trên máy Mac bằng Docker.

## Còn chờ chốt

Mỗi dòng đã có cách làm tạm, nên công việc không phải dừng lại chờ.

| Câu hỏi | Đang làm tạm theo | Ví dụ để dễ chọn |
| --- | --- | --- |
| Mỗi thế giới bao nhiêu người? | 4.000 chỗ, mỗi lần mở đất thêm 1.000, tối đa 8.000 | Ít chỗ thì đông vui sớm; nhiều chỗ thì đánh lớn hơn nhưng máy chủ nặng hơn |
| Người chơi 3 giờ mỗi ngày đạt cấp 25 lúc nào? | Ngày 63, tức cuối mùa 1 | Nếu muốn chậm hơn thì để tới mùa 2 mới đạt |
| Tướng và mảnh tướng có giữ sang mùa sau không? | Giữ | Nếu làm lại, người mới đuổi kịp nhanh hơn nhưng người cũ mất công gom |
| “Nhân vật tạo tha hồ” nghĩa là gì? | Một nhân vật, tự do chỉnh ngoại hình | Cách hiểu khác: một người tạo nhiều nhân vật, nhưng dễ bị lợi dụng để nuôi nhân vật chính |
| Viện trợ mỗi ngày được nhận bao nhiêu? | Game đang để 1 chuyến, phí 5% | Bản thiết kế ghi 2 chuyến, phí 20% |
| Mùa Thu có khí hậu và quân gì? | Chưa thiết kế; ý ban đầu là mùa ẩm, dễ mốc và lũ | Cần xong trước khi mùa 2 kết thúc |
