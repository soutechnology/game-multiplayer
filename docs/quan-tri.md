# Trang quản trị

[Về mục lục](README.md)

Ký hiệu: ✅ đã có trong game · 🟡 có một phần · 📝 mới là kế hoạch · ❓ chưa quyết. **[Đoán]** là con số ước đoán, chưa qua chơi thử. Bảng đầy đủ ở [Trạng thái](trang-thai.md).

**Trong game hiện nay:** đăng nhập hai lớp, tìm người chơi, tặng quà, nhật ký tặng, khóa tài khoản, cấm chat, xử lý báo cáo chat, đọc góp ý, điều tra gian lận, sổ của cải từng người, thống kê của cải, theo dõi người trực tuyến và sức máy, chuông thông báo, chỉnh chỉ số trận, đặt thời gian bảo vệ người mới và ngày mở vùng giữa, chỉnh lượng tài nguyên và tốc độ đi đường. Các phần khác là kế hoạch.

## Đang có trong game

| Việc | Chi tiết |
| --- | --- |
| Đăng nhập | Tên, mật khẩu và mã 6 số từ ứng dụng xác thực. Phiên dài 12 giờ |
| Tìm người chơi | Theo tên, xem đang chơi hay không, cấp trại, lực chiến |
| Tổng quan | Trang mở đầu: bốn ô số (người đang chơi, chuyện bất thường, báo cáo và góp ý chờ, sức máy chủ), chuyện bất thường, người trực tuyến 24 giờ qua, sự kiện sắp tới, lịch mười tuần của mùa |
| Trực tuyến và sức máy | Số người trực tuyến, đông nhất hôm nay và từ trước tới nay, so với giờ này hôm qua. CPU cả máy, nhân CPU chạy game, RAM, ổ đĩa, kèm biểu đồ 24 giờ, 7 ngày hoặc 30 ngày. Một thứ ở trên 70% tổng cộng từ 30 phút trong 3 ngày thì nhắc chuẩn bị nâng máy, trên 90% thì nhắc nâng ngay, nói rõ nên nâng gì. Hai ngưỡng này là **[Đoán]**. Số bắt đầu được ghi từ lúc cập nhật bản có mục này |
| Chuông thông báo | Ở đầu mọi trang, hiện số chuyện chưa xem của riêng từng quản trị viên: máy chủ vừa bật, lỗi, thế giới bị sập, máy quá tải, đăng nhập quản trị đúng và sai, dấu hiệu gian lận nặng, việc quản trị đã làm. Một danh sách chung, bấm vào chuyện nào thì mở trang của chuyện đó. Chuyện của máy chủ và đăng nhập giữ 1 ngày, việc quản trị đã làm hiện 14 ngày, tự hỏi lại mỗi phút |
| Nhật ký hệ thống | Máy chủ bật, lỗi, đăng nhập quản trị đúng và sai trong 24 giờ gần đây |
| Bố cục | Menu bên trái gom bốn nhóm (Theo dõi, Người chơi và gian lận, Hỗ trợ người chơi, Chỉnh game), thu gọn thành cột biểu tượng để trang rộng hơn. Dùng thư viện Mantine, chữ cỡ 12px |
| Xem một người chơi | Tài nguyên, phút rút ngắn, số lính, số dân và quà đã nhận |
| Tặng quà | Tick chọn bất kỳ vật phẩm nào, kèm lời nhắn. Phải ghi lý do |
| Xử lý tài khoản | Khóa hoặc cấm chat 1, 3, 7, 30 ngày hay không có hạn, gỡ phạt, cấp mã khôi phục. Phải ghi lý do, người chơi đọc được lý do phạt. Mỗi việc có nhật ký ở trang của người đó |
| Thông báo hệ thống | Viết một thông báo, xác nhận rồi gửi tới kênh Thế giới của mọi người chơi ở mọi thế giới, tô nổi là tin của hệ thống và nổi trên màn hình game 15 giây. Tối đa 500 ký tự, giữ 1 ngày như tin chat. Gỡ được thông báo gửi nhầm |
| Báo cáo chat | Báo cáo gộp theo từng dòng, xem số lần người đó từng bị xử lý, rồi bỏ qua, xóa dòng, hoặc xóa và cấm chat |
| Góp ý | Đọc góp ý và báo lỗi gửi từ trong game, kèm bản game và loại máy. Người gửi đọc phản hồi ở **Thêm → Góp ý → Hộp thư** và **Thêm → Nhật ký** |
| Quà đã tặng | Ai tặng, cho ai, bao nhiêu, vì sao, lúc nào |
| Mã mời chơi thử | Công tắc chơi thử kín (mặc định bật): chỉ ai giữ mã còn bật mới vào được game, kể cả tài khoản đã có. Tạo nhiều mã một lần, chọn mỗi mã cho mấy tài khoản, xem ai đang giữ. Mỗi tài khoản nhập mã một lần; tắt mã thì người giữ mã bị đẩy ra trong khoảng 10 giây. Người chưa đăng nhập gặp trang gác cổng, nhập đúng mã mới vào trang trong. Đường dẫn trang game kèm `?moi=MÃ` điền sẵn ô mã. Wiki trên GitHub vẫn công khai. Có sẵn mã `BYPASSVN` cho 20 tài khoản; kho mã công khai nên hãy tắt nó khi đã tạo mã riêng |
| Mã quà tặng | Tạo mã để quảng bá game: tick chọn bất kỳ vật phẩm nào, nhập số lượng tùy ý, đặt số lượt và số ngày dùng được, tự đặt mã hoặc để máy sinh. Tắt và mở lại được. Người chơi nhập ở mục “Mã quà”, mỗi tài khoản một lần. Mã dùng được ở mọi thế giới |
| Điều tra gian lận | Máy tự dò chín dấu hiệu bất thường, gom theo người, nặng nhất đứng đầu, kèm hai thanh so sánh và việc nên làm. Xem xong thì ghi lại kết quả. Xem [Sổ của cải](so-cua-cai.md) |
| Sổ của cải | Dòng đáng ngờ tô màu và đứng trên, dòng bình thường gập lại. Ghi mọi lần tài nguyên, lính, tướng của từng người tăng giảm: lúc nào, vì việc gì, với ai, còn lại bao nhiêu. Kèm ai chung mạng, đưa và nhận của ai, tổng từng ngày, và nút tải hồ sơ cho AI đọc |
| Thống kê của cải | Cả máy chủ mỗi ngày sinh ra và mất đi bao nhiêu, vì việc gì, ai giàu nhất, ai được nhiều nhất hôm nay. Việc nào tăng vọt so với ngày thường thì báo trên cùng |
| Chỉ số trận | Chỉnh quân, quân vùng, thuyền, thú, lệnh của từng tướng, hệ số bậc và thời gian trận, đánh thử, quay lại bản cũ |
| Sổ trận | Máy chủ ghi mọi trận để cân bằng quân và tra lỗi. `battle_log`: mỗi trận đánh người hoặc đánh thú một dòng, đủ hai bên lúc vào trận. `battle_ends`: đạo quân trước và sau khi trận kết thúc, kèm thưởng và mất mát. `boss_log`: từng việc trong trận trùm. Cả ba bảng và báo cáo trận của người chơi chỉ giữ 1 ngày. Nghĩa từng cột ghi ngay trong cơ sở dữ liệu. Báo cáo của người chơi mang mã trận |
| Thống kê trận | Trong mục Chỉ số trận. Tỉ lệ thắng của từng loại quân, tướng và phe khi hai bên ngang sức, phần quân gục, và so với bản chỉ số trước, tính trên các trận trong 1 ngày qua. Chỗ mất cân bằng hiện lên đầu bằng lời, số liệu đầy đủ gập ở dưới. Chỉ báo khi có từ 30 lượt của ít nhất 5 người. Nút Gợi ý chỉnh đánh lại các trận thật với nhiều số mới, mỗi lần đổi một chỉ số nhiều nhất 15%, rồi điền sẵn số tốt nhất để bạn xem và áp dụng. Game không bao giờ tự đổi số |
| Chọn thế giới | Có từ hai thế giới thì hiện ô chọn ở đầu trang, kèm số việc chờ của từng thế giới. Mọi trang là của thế giới đang chọn, kể cả chỉ số trận và cấu hình |
| Cài đặt máy chủ | Mỗi mục một trang riêng: thời gian bảo vệ người mới và ngày mở từng vành của vùng giữa, ngày học quân vùng, giới hạn viện trợ, tỷ lệ tài nguyên theo từng nguồn và tốc độ đi đường, lịch và mức độ thiên tai, gọi thử một đợt, kèm nhật ký trước và sau |

- Tặng tay và mã quà phát được mọi vật phẩm (tài nguyên, phút rút ngắn, Ngọc Triều, Lửa Thiêng, Thẻ đổi tên, vật liệu, trang bị, mảnh), số lượng tùy ý tới một nghìn tỷ. Quà không lấy lại được, nên xem kỹ số trước khi bấm.
- Bấm hai lần hay mất mạng giữa chừng cũng chỉ cộng một lần.
- Người bị khóa bị ngắt ngay ở mọi máy. Trại vẫn nằm trên bản đồ và vẫn bị đánh được.
- Chỉ cấp mã khôi phục khi chắc đúng là chủ tài khoản, vì ai có mã cũng đặt được mật khẩu mới.
- Quà dùng để tặng người chơi được chọn, ví dụ người giới thiệu game. Không bao giờ bán.
- Có sẵn bốn mã để quảng bá (TANTHU, BACHU, THANTOC, TUONGTAI, mỗi mã có đuôi ngẫu nhiên), hạn 90 ngày kể từ lúc cập nhật. Xem mã đầy đủ ở mục Mã quà tặng.
- Gõ sai mã 5 lần thì tài khoản đó phải đợi 10 phút.
- Mở trang bằng `bash chay-game.sh quan-tri`, xem [Hướng dẫn lập trình](phat-trien.md#chạy-trang-quản-trị).
- Chưa có: phân quyền, người thứ hai duyệt, thu hồi quà và các mục khác ở bảng dưới.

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

> ✅ Đã có trong game, ở mục Cài đặt máy chủ.

Quản trị viên tự đặt số ngày bảo vệ cho từng server, theo một trong hai cách: tính theo tuổi server hoặc nhập thẳng số ngày.

| Ô cấu hình | Mặc định hoặc gợi ý | Ý nghĩa |
| --- | --- | --- |
| Cách tính | Theo tuổi server | Chọn tính theo tỷ lệ, hoặc nhập thẳng một con số |
| Tỷ lệ | 50% | Server đã mở 60 ngày thì người mới được bảo vệ 30 ngày |
| Số ngày tối thiểu | 3 ngày | Dùng khi server mới mở, vì 50% của vài ngày là quá ít |
| Mức trần | Gợi ý 42 ngày, để trống là không giới hạn | Tránh thời gian bảo vệ quá dài ở server lâu năm |
| Số ngày nhập thẳng | Trống | Khi dùng cách này thì bỏ qua ba ô tỷ lệ, tối thiểu và trần |

- **Chốt lúc gia nhập:** máy chủ tính và lưu giờ hết bảo vệ khi người chơi vào server. Đổi cấu hình chỉ áp dụng cho người vào sau.
- **Mất bảo vệ sớm:** ai chủ động đi đánh người khác thì mất bảo vệ ngay. Game phải hỏi lại trước khi gửi lệnh đó.
- **Xem trước:** trang quản trị hiện ngay số ngày mà người vào hôm nay sẽ nhận, trước khi lưu.
- **Nhật ký:** mỗi lần đổi đều ghi ai đổi, lúc nào, giá trị trước và sau.

Các mức gợi ý lấy từ [Tân thủ](tan-thu.md#bảo-vệ-người-mới).

### Ngày mở vùng giữa

> ✅ Đã có trong game, ở mục Cài đặt máy chủ.

Đặt ngày thứ mấy của máy chủ thì ải vào Biên viễn, Đáy cạn và Rốn Nước mở, và mùa dài bao nhiêu ngày. Mặc định là ngày 16, 31, 46 trên mùa 70 ngày. Ngày mở ải không được quá số ngày của mùa. Mục **Cửa ải** bên cạnh bật tắt việc phải chiếm ải, chỉnh số người tối thiểu, có theo Khung Giờ Chiến không, và độ bền từng ải. Vùng trong không được mở trước vùng ngoài. Dời ngày của vùng đang mở thì vùng đó đóng lại, và trang cảnh báo trước khi lưu. Đáy cạn và Rốn Nước nằm dưới biển cho tới ngày mở, trừ khi trong đó đã có trại hay cờ. Người đang chơi thấy ngày mới ngay.

Cùng chỗ đó có ô đặt ngày bắt đầu học được quân vùng, mặc định ngày 1, theo kịch bản là ngày 8.

### Giới hạn viện trợ đồng minh

> ✅ Đã có trong game, ở mục Cài đặt máy chủ.

| Ô cấu hình | Mặc định | Ý nghĩa |
| --- | --- | --- |
| Mỗi ngày nhận tối đa | 1 chuyến | Tính theo Bậc Trại của người nhận, từ mọi người gửi cộng lại. Để 0 là tắt viện trợ |
| Hao dọc đường | 5% | Phần mất đi khi hàng tới nơi |
| Bậc Trại mấy mới được gửi | Bậc Trại 18 | Chặn lập nick phụ để nuôi nick chính |

### Phí chợ rao vặt

> ✅ Đã có trong game, ở mục Cài đặt máy chủ.

| Ô cấu hình | Mặc định | Ý nghĩa |
| --- | --- | --- |
| Phí chợ | 20% | Trừ vào phần mỗi bên nhận khi đổi hàng. Từ 0 đến 50%. Trại có nét riêng Chợ nhỏ trả ít hơn 40%, người mang Dấu Bội Ước trả gấp đôi |

### Nghề và Bậc Trại

> ✅ Đã có trong game, ở mục Cài đặt máy chủ.

| Ô cấu hình | Mặc định | Ý nghĩa |
| --- | --- | --- |
| Điểm tính đủ mỗi nghề mỗi ngày | 100 | Chừng ấy điểm nữa tính một nửa, sau đó không tính |
| Điểm để lên Bậc Trại | 100% | 50% là lên nhanh gấp đôi |
| Tài nguyên để lên Bậc Trại | 100% | Nhân vào giá của mọi bậc |
| Điểm của từng việc | Theo [Phát triển trại](phat-trien-trai.md#năm-nghề) | 12 việc, chỉnh riêng từng việc |

Đổi số không làm mất cấp nghề hay điểm ai đang có.

### Thiên tai

> ✅ Đã có trong game, ở mục Cài đặt máy chủ.

| Ô cấu hình | Mặc định | Ý nghĩa |
| --- | --- | --- |
| Bật thiên tai theo lịch | Bật | Tắt thì đợt đang chờ cũng thôi |
| Mức độ | 100% | Từ 0 đến 200%, nhân vào hàng hỏng, tiền sửa và lính ốm |
| Mất tối đa mỗi tuần | 15 chuyến | Trần chung cho một trại |
| Lính chết tối đa mỗi tuần | 5% | Tính trên toàn quân của một người |
| Miễn cho người mới | 9 ngày | Tính từ lúc lập trại |
| Lịch 10 tuần | Theo kịch bản mùa 1 | Mỗi tuần một loại, cấp riêng cho từng vùng, có bão biển hay không |

Còi đã kêu thì đợt đó giữ nguyên, đổi lịch chỉ có tác dụng từ đợt sau. **Gọi thử một đợt** làm còi kêu ngay và thiên tai ập tới sau 10 phút trên cả bản đồ. Đây là thiên tai thật, kể cả với người mới, nên phải đánh dấu xác nhận.

### Trùm thứ Bảy

> ✅ Đã có trong game, ở mục Cài đặt máy chủ.

| Ô cấu hình | Mặc định | Ý nghĩa |
| --- | --- | --- |
| Bật trùm theo lịch | Bật | Tắt thì không mở lượt mới, trận đang diễn ra vẫn đánh tới cùng |
| Giờ mở trong ngày | 12, 20, 22 | Từ 6 tới 23 giờ, tối đa bốn lượt mỗi thứ Bảy |
| Máu trùm | 100% | Từ 5 đến 500%, nhân vào máu đã tính theo số người còn chơi |
| Trang bị bậc Tốt, bậc Quý | 30%, 10% | Phần còn lại là bậc Thường. Món thứ năm vẫn chắc chắn Quý nếu bốn món liền chưa có |

Mức cộng của từng món chỉnh ở mục Chỉ số trận, phần Tướng.

**Gọi thử một trùm** làm trùm hiện ngay và mở đánh sau 2 phút. Người chơi nhận thưởng thật, nhưng phe không được cộng Điểm Triều.

### Sự kiện theo mùa

Mục **Sự kiện theo mùa** có sẵn lịch cho bốn mùa, mỗi mùa 18 sự kiện ở tuần 1 đến 9, mỗi sự kiện mở hai ngày. Mặc định là lịch mùa Xuân. Sang mùa khác thì chọn mùa, ghi ngày đầu mùa, bấm **Thay danh sách bằng lịch này** rồi Lưu. Quản trị viên bật tắt, sửa, xóa hoặc thêm sự kiện mới. Đổi là có hiệu lực ngay.

- **Việc phải làm** chọn trong các việc game đã đếm: thắng bầy thú, đưa chuyến về, luyện lính, chữa lính, trinh sát mở mây, dọn bãi, giúp đồng minh hoặc đổi hàng. Chỉ việc làm lúc sự kiện đang mở mới tính.
- **Ngày mở** là ngày thứ mấy của máy chủ, mỗi ngày bắt đầu lúc 5 giờ sáng. Muốn mở ngay thì ghi ngày hôm nay, con số này hiện ngay trên trang.
- **Trần mỗi tuần** áp cho từng người: mặc định 6 chuyến tài nguyên, 40 phút rút ngắn, 3 mảnh tướng sử thi.
- Người chơi tự bấm nhận trong bảng Nhiệm vụ, tới hết ngày sau khi sự kiện đóng. Sổ của cải ghi riêng mục "Nhận thưởng sự kiện".
- **Chưa làm:** sự kiện góp của, đua, đấu đội, đào tìm, đồ trang trí và danh hiệu. Game chưa tự biết đang ở mùa nào, nên quản trị viên chọn lịch.

### Vòng xoáy

> ✅ Đã có trong game, ở mục Cài đặt máy chủ.

Bật tắt cả vòng xoáy, mức lên xuống mỗi ngày của lương và sức khỏe, mức trừ của từng thiên tai, số đoàn chạy đói, phần thành cướp, và lịch riêng của năm vùng nhà. Tắt thì năm phe lại chung một lịch thiên tai. Luật ở [Vòng xoáy](vong-xoay.md).

### Chỉnh chỉ số quân, quái và thời gian trận

> ✅ Đã có trong game, ở mục Chỉ số trận.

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
