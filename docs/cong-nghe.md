# Công nghệ và kiến trúc

[Về mục lục](README.md)

Ký hiệu: ✅ đã có trong game · 🟡 có một phần · 📝 mới là kế hoạch · ❓ chưa quyết. **[Đoán]** là con số ước đoán, chưa qua chơi thử. Bảng đầy đủ ở [Trạng thái](trang-thai.md).

**Trong game hiện nay:** web, máy chủ, PostgreSQL và trang quản trị đang chạy; web chỉ chơi được trên máy tính. App Android và iPhone bản thử nằm ở thư mục `dien-thoai`. Redis và thông báo đẩy chưa làm. Đã thử tải bằng người chơi giả, chưa thử với người thật.

## Bộ công nghệ

Dùng TypeScript cho cả client lẫn server, nên luật chơi và định dạng gói tin chỉ viết một lần.

| Phần | Chọn | Lý do |
| --- | --- | --- |
| Vẽ bản đồ | PixiJS 8 | Chuyên vẽ 2D bằng GPU, chạy trong trình duyệt máy tính và điện thoại |
| Giao diện game | React 19, Vite 8 | Nhiều bảng và nút bấm. HTML là lớp bấm và chữ bên dưới, còn nút và khung nhìn thấy sẽ là hình làm bằng Blender |
| Ứng dụng iOS và Android | Capacitor 9 | Đóng gói chính bản web thành ứng dụng; cần iOS 16 hoặc Android 8 trở lên ([nguồn](https://capacitorjs.com/docs/next/main/reference/support-policy)) |
| Trang quản trị | Next.js 16 | Chạy tách khỏi game, có tên miền và đăng nhập riêng |
| Máy chủ game | Node.js 26 LTS, Fastify 5, WebSocket | Fastify lo đăng nhập và API; WebSocket đẩy thay đổi trên bản đồ ngay lập tức |
| Dữ liệu | PostgreSQL 19 | Bản mới nhất, hỗ trợ tới tháng 11/2031 ([nguồn](https://www.postgresql.org/support/versioning/)); giao dịch chắc chắn, không mất hoặc nhân đôi tài nguyên |
| Truy cập dữ liệu | Kysely, node-pg-migrate | Câu lệnh SQL có kiểm tra kiểu; quét không có lỗ hổng đã biết |
| Nối nhiều tiến trình máy chủ | Redis, thêm sau | Chỉ cần khi một tiến trình không còn đủ tải |

Ba phương án đã cân nhắc và không chọn:

- **Unity:** đã hỗ trợ Safari trên iOS 15 và Chrome trên Android ([nguồn](https://docs.unity.com/en-us/engine/6000.7/manual/platform-specific/webgl/intro/browsercompatibility)). Nó hợp hơn nếu game cần 3D, nhưng thường tải nặng hơn trên web và tách client khỏi ngôn ngữ của server. Game này vẽ 2D có chiều sâu nên không cần tới nó.
- **Phaser:** làm được, nhưng phần vật lý và màn chơi của nó ít dùng tới trong game bản đồ chiến thuật.
- **Colyseus:** mỗi phòng nằm trọn trong một tiến trình ([nguồn](https://docs.colyseus.io/scalability)). Mô hình phòng hợp với trận đấu ngắn hơn là một thế giới liền mạch chạy nhiều tuần.

### Nhân vật 2D nhưng có chiều sâu

Nhân vật được dựng khối, đổ sáng và bóng từ nhiều góc, rồi xuất thành các khung hình 2D. Điện thoại chỉ vẽ ảnh phẳng nên vẫn nhẹ, còn mắt thấy nhân vật có khối và cử động như 3D. Theo ý chủ dự án, cái chính là nhân vật cử động, không cần xoay.

- **Tám hướng nhìn, chỉ vẽ năm.** Ba hướng bên trái lật từ ba hướng bên phải.
- **Bốn động tác:** đứng 4 khung, đi 8 khung, đánh 8 khung, gục 6 khung, chạy 12 khung mỗi giây.
- **Mỗi loại quân một gói ảnh** tối đa 2048 × 2048 px, chỉ tải khi loại quân đó xuất hiện. Ước tính mỗi gói tốn khoảng 6,5 MB bộ nhớ hình. Không còn ai mặc gói đó thì game tự bỏ khỏi bộ nhớ sau 4 tới 30 giây. Mức hiệu ứng vừa thu gói quân còn nửa cỡ, mức nhẹ thu mọi hình.
- **Mức hiệu ứng** (`client/src/fx/quality.ts`): đầy đủ, vừa, nhẹ. Mặc định game tự đoán theo sức máy, tự giảm khi vẽ chậm liên tục, khi thiếu bộ nhớ hoặc khi lần trước bị văng.
- **Mất card đồ họa** thì bản đồ tự dựng lại đúng chỗ đang nhìn. Hỏng quá 4 lần trong một phút thì hiện nút Thử lại.
- **Màu phe là lớp riêng** do game nhuộm, không phải vẽ năm bản cho năm phe.

## Phiên bản và lỗ hổng CVE

Quét `npm audit` ngày 25/12/2026 trên bộ thư viện dự kiến, tính cả thư viện phụ thuộc, cho kết quả 0 lỗ hổng đã biết. Kết quả này chỉ đúng tại ngày quét, nên cần quét lại liên tục.

| Công nghệ | Bản tối thiểu | Vì sao không được thấp hơn |
| --- | --- | --- |
| Node.js | 26.15.1 | Các bản 26 cũ hơn dính CVE-2026-143945 trong `JSON.parse`, điểm 9,8, tấn công từ xa không cần đăng nhập ([nguồn](https://thehackernews.com/2026/12/critical-nodejs-26-jsonparse-flaw-could.html)) |
| Next.js | 16.5.3 | Từ 16.5.2 mới vá 8 lỗi công bố tháng 12, có lỗi lộ thông tin đăng nhập và lỗi vượt quyền ([nguồn](https://www.netlify.com/changelog/2026-12-15-nextjs-security-vulnerabilities/)) |
| PostgreSQL | 19.0 | Trang bảo mật chính thức chưa ghi CVE nào ảnh hưởng bản 19 ([nguồn](https://www.postgresql.org/support/security/)) |
| React | 19.3.1 | Bản mới nhất ngày quét |
| TypeScript | 7.1.2 | Bản mới nhất ngày quét |
| Fastify | 5.12.10 | Bản mới nhất ngày quét |
| PixiJS | 8.24.0 | Bản mới nhất ngày quét |
| Capacitor | 9.2.1 | Bản mới nhất ngày quét |

Drizzle ORM bị loại vì công cụ `drizzle-kit` 0.31.11 kéo theo bản esbuild cũ có [lỗ hổng mức trung bình](https://github.com/advisories/GHSA-67mh-4wv8-2f99).

Phiên bản mới không tự giữ an toàn mãi, nên cần bốn việc sau ngay từ đầu:

- Khóa đúng phiên bản bằng `package-lock.json`, máy chủ chỉ cài bằng `npm ci`.
- GitHub quét lỗ hổng ở mỗi lần gộp mã và mỗi ngày; có lỗi mức cao thì chặn phát hành.
- Công cụ tự mở yêu cầu cập nhật khi có bản vá, chạy kiểm thử xong mới gộp.
- Đặt Caddy hoặc nginx trước máy chủ game và không mở cổng PostgreSQL ra internet.

## Kiến trúc tổng thể

```mermaid
flowchart TD
  W["Trình duyệt web: PixiJS vẽ bản đồ, React làm giao diện"] <--> C
  M["App Android đóng gói bằng Capacitor, chạy cùng mã với web; iOS chưa làm"] <--> C
  Q["Trang quản trị Next.js"] -->|lệnh có nhật ký| T
  C["Cổng vào: đăng nhập, giữ kết nối WebSocket"] <--> T["Thế giới: luật, hành quân, sự kiện, mây xám"]
  T <--> P[("PostgreSQL: tài khoản, thành, quân, tài nguyên, phần đã khám phá")]
```

Client chỉ hiển thị và gửi lệnh. Máy chủ tính mọi kết quả rồi báo lại, nên web và mobile luôn thấy cùng một trạng thái.

- **Đổi máy giữa chừng:** đưa quân đi trên web, mở điện thoại là thấy đúng đội quân đó đang đi. Cả hai có thể mở cùng lúc.
- **Mất mạng:** khi nối lại, client tải lại phần bản đồ đang xem. Mỗi lệnh có mã riêng nên gửi trùng cũng chỉ tính một lần.
- **Tắt game:** hành quân, xây dựng và thu thập vẫn chạy trên máy chủ. App báo bằng thông báo đẩy.
- **Bắt đầu gọn:** Cổng vào và thế giới chạy chung một máy chủ. Chỉ tách ra khi có số đo cho thấy cần.

## Bản đồ hư cấu và các khu vực

Thế giới bắt đầu là một lục địa tròn bán kính 680 ô, khoảng 1,45 triệu ô. Cỡ này xấp xỉ một vương quốc [1.200 × 1.200 km](https://riseofkingdoms.fandom.com/wiki/Kingdom) của Rise of Kingdoms nếu coi 1 km bằng 1 ô. Khi đông người, máy chủ nối thêm từng vành đất ở mép ngoài trong lúc game vẫn chạy.

Lúc mở máy chủ có 4.000 chỗ, sau đợt 1 là 5.000 chỗ, sau đợt 4 là 8.000 chỗ. Đo thật thì đất khởi đầu xếp được khoảng 5.200 trại, xem [Sức chứa đã đo](#sức-chứa-đã-đo). Mỗi đợt thêm 5 vùng cho 5 phe. Dải biển mở cùng đợt 3.

Tên vùng, vùng nào có từ đầu và thứ tự mở lấy theo [Bản đồ](ban-do.md).

Các quy tắc giữ cho bản đồ nối thêm được mà không phải dừng game:

- **Tọa độ cũ không bao giờ đổi.** Tâm lục địa là (0, 0) và tọa độ được âm, nên đất mới nối được về mọi phía.
- **Bản đồ là tập hợp mảnh 40 × 40 ô**, không phải một khung cố định. Mỗi mảnh có số phiên bản; khi đất nối thêm, client chỉ tải lại mảnh ở mép.
- **Thành và quân đang đi không bị ảnh hưởng**, vì thêm đất chỉ là thêm dữ liệu mới.
- **Đất mới nối liền đất cũ** qua cửa ải ở mép. Người chơi kéo bản đồ liền mạch, không chờ chuyển cảnh.
- **Công bằng cho năm phe.** Mỗi đợt thêm một vành 5 vùng, mỗi phe một vùng khoảng 72.000 ô, tổng 360.000 ô và 1.000 chỗ.
- **Bộ nhớ không phải giới hạn.** Với 2 byte mỗi ô, bản đồ sau bốn đợt chỉ chiếm khoảng 6,5 MB.

### Khi nào mở vùng đất mới

> 📝 Mới là kế hoạch.

Điều kiện mở là số người hoạt động trong 7 ngày đạt 85% số chỗ, liên tục 3 ngày. Với 4.000 chỗ ban đầu, mốc đó là 3.400 người. Các con số đều là đề xuất và chỉnh được trên trang quản trị.

1. Khi đủ điều kiện, hệ thống báo quản trị viên và tạo bản nháp vành đất mới. Hệ thống không tự mở.
2. Máy chủ tự kiểm tra bản nháp: có đường đi, đủ tài nguyên, nối đúng mép, năm vùng ngang nhau.
3. Quản trị viên xem trước, sửa, đặt tên, chọn sự kiện đi kèm và giờ mở.
4. Đến giờ, cả máy chủ nhận tin “vùng đất mới vừa được phát hiện”. Vùng đó vẫn phủ mây xám.
5. Người chơi cử trinh sát vào mây để tự tìm đường, tài nguyên và cửa ải.

Vùng chưa ai vào thì gỡ được. Vùng đã có người vào chỉ khóa được, không xóa, và bản đồ không co lại khi người chơi nghỉ.

### Biển, thuyền và nước đổi theo lịch

> 📝 Mới là kế hoạch.

Phần này là thiết kế cho hải quân, chưa dựng. Đợt đất mới 3 có thêm dải biển từ bán kính 831 đến 900 ô. Đất đảo của đợt 3 kéo tới 961 ô, đợt 4 tới 1.019 ô.

- **Đường bộ và đường thủy tách riêng.** Thuyền chỉ đi ô nước. Lên thuyền và xuống bờ là hai lệnh riêng.
- **Nước đổi thành đất vào giờ cố định cho cả vùng**, báo trước 24 giờ. Mọi máy đổi cùng lúc.
- **Không mất quân vì nước đổi.** Đạo quân hoặc thuyền bị kẹt được dời về bờ, ô nước hoặc bến gần nhất.
- **Loại quân là dữ liệu**, không viết cứng trong mã, nên thêm loại mới không phải sửa máy chủ.

Biển Sâu ở tâm, bán kính 120 đến 170 ô, cùng năm lạch nối ra ngoài thì luôn là nước, không cạn và không đóng băng. Từ ngày 50, quân bộ qua Biển Sâu bằng năm Cầu Phao, nên bộ tìm đường coi cầu là ô đi bộ nằm trên nước.

### Mây xám

> ✅ Đã có, trừ phần chia sẻ bản đồ trong liên minh.

Mỗi người chơi có bản đồ khám phá riêng, lưu trên máy chủ theo khối 10 × 10 ô. Khám phá trên web thì điện thoại cũng thấy ngay.

- **Hai lớp nhìn.** Địa hình đã khám phá thì giữ mãi. Quân và trại người khác chỉ hiện ở vùng thành, quân hoặc trinh sát của mình đang nhìn thấy.
- **Không gửi gì dưới mây.** Client chỉ biết chỗ đó có mây, không nhận địa hình, tài nguyên, quân hay tên vùng. Sửa client cũng không nhìn xuyên được.
- **Chặn các đường lộ khác.** Đường hành quân bị cắt tại mép mây. Xếp hạng và báo cáo không hiện tọa độ của chỗ chưa khám phá.
- **Đất chưa công bố thì không lộ.** Hình ảnh và tên vùng mới chỉ tải về khi vùng mở, không cài sẵn trong app.
- **Đi vào mây:** chỉ trinh sát vào được, quân thường chỉ tới chỗ đã khám phá. Đây là luật tự đề xuất.
- **Chia sẻ bản đồ trong liên minh:** có hỗ trợ nhưng mặc định tắt, để ai muốn tìm đất mới thì phải tự đi.
- **Dung lượng nhỏ:** khoảng 1,8 KB mỗi người với đất khởi đầu, khoảng 4,1 KB sau bốn đợt.

### Tránh vấn đề chính trị

- Không dùng dữ liệu bản đồ thật, tên nước, địa danh, quốc kỳ hay đường biên giới thật.
- Hình lục địa sinh từ công thức riêng, rồi xem lại bằng mắt để chắc không giống bờ biển nào có thật.
- Lọc tên liên minh, tên người chơi và chat, vì người chơi có thể tự đưa nội dung chính trị vào.

## Nhiều người chơi cùng lúc

> 🟡 Một tiến trình đang chạy, đã đo tới 4.000 người cùng mở game.

Máy chủ xử lý theo sự kiện, không cập nhật vị trí liên tục như game bắn súng. Một thế giới mở đầu với 4.000 chỗ và tăng tới tối đa 8.000 chỗ sau bốn đợt mở đất.

| Số chỗ | Cách chạy |
| --- | --- |
| 4.000 | Một tiến trình thế giới, một cổng vào |
| 5.000 đến 8.000 | Vẫn một tiến trình thế giới, thêm cổng vào để chia kết nối |
| Trên 8.000 | Mở máy chủ mới, hoặc tách thế giới theo cụm vùng khi có số đo cho thấy cần |

Bảng trên là mục tiêu thiết kế, tính theo số chỗ. Mỗi đợt đất chỉ được mở khi đã thử tải đạt số chỗ của đợt đó.

### Sức chứa đã đo

Đo ngày 26/12/2026 trên máy ảo 4 nhân Xeon 2,8 GHz, RAM 16 GB. Máy chủ game, PostgreSQL 19 và đàn người chơi giả chạy chung máy đó, tốc độ chơi thật, thế giới có sẵn 4.000 trại. Mỗi người giả ra một lệnh khoảng 20 giây một lần, dày hơn người thật để ngả về phía an toàn.

| Cùng mở game | Bản cũ: lệnh trả lời sau | Bản này: lệnh trả lời sau | 95% số lệnh dưới | Tiến trình game bận | Tải xuống |
| --- | --- | --- | --- | --- | --- |
| 1.000 | 0,005 giây | 0,004 giây | 0,07 giây | 35% | 1 MB/giây |
| 2.000 | 16 giây | 0,004 giây | 0,09 giây | 49% | 3 MB/giây |
| 3.000 | chưa đo | 0,013 giây | 0,13 giây | 65% | 6 MB/giây |
| 4.000 | chưa đo | 0,06 đến 0,4 giây | 0,2 đến 3,5 giây | 80 đến 98% | 9 đến 12 MB/giây |

Cột trả lời là số giữa. Mức 4.000 đo nhiều lần, mỗi lần 40 đến 60 giây, các mức khác 20 giây. Số của bản cũ ở mức 1.000 đo trong thế giới 1.000 trại, ở mức 2.000 đo khi có bật công cụ soi mã, nên chậm hơn thật một chút. Hàng 3.000 đo trước khi gộp phần trùm và phần quản lý tài khoản, các hàng khác đo sau.

- **Mức nên nhắm là 3.000 người cùng mở game cho mỗi thế giới.** Đo lại trong thế giới đầy 5.181 trại: lệnh trả lời sau 0,03 giây, 95% dưới 0,15 giây, chậm nhất 0,25 giây. Ở 4.000 vẫn không ai rớt nhưng đã quá sức: tám lần đo ra số rất khác nhau, và có vài lệnh phải chờ trên 10 giây.
- **Số người đăng ký khác với số người cùng mở.** Đất khởi đầu xếp được khoảng 5.200 trại thì hết chỗ. Trại của người nghỉ chơi vẫn giữ chỗ.
- **Xếp chỗ:** trại mới cách trại khác 14 ô. Hết chỗ rộng thì xuống 11, 9 rồi 8 ô. Trước đây chỉ có mức 14 ô nên thế giới đầy ở 1.819 trại.
- **Khi đầy:** người đăng ký sau tự vào thế giới kế tiếp, xem [Nhiều thế giới](#nhiều-thế-giới).
- **Dồn 800 đạo quân vào một chỗ, 2.000 người đang mở game:** lệnh trả lời sau 0,005 giây, 95% dưới 0,13 giây.
- **Cả 4.000 người nối lại trong 2 giây,** như sau khi khởi động lại: không ai bị rớt, người vào sau cùng chờ gần 13 giây.
- **Đăng ký và đăng nhập:** băm mật khẩu được khoảng 6 lượt mỗi giây. Chỉ băm hai cái cùng lúc, để đợt đăng ký ồ ạt không làm chậm người đang chơi.
- **Bộ nhớ ở mức 4.000:** máy chủ game khoảng 950 MB, PostgreSQL khoảng 300 MB. PostgreSQL dùng khoảng 30% một nhân.
- **Nếu quân đi nhanh gấp đôi** (6 ô mỗi giây), 3.000 người vẫn ổn: lệnh trả lời sau 0,04 giây, 95% dưới 0,17 giây, chậm nhất 0,47 giây. Chưa tính trận đánh ngắn lại.
- **Chưa đo:** nginx và HTTPS, mạng thật, chạy nhiều giờ liền, giờ chiến có hàng trăm trận cùng lúc.

Đông người thì máy chủ tự giãn nhịp tính tầm nhìn. Bình thường mỗi người được tính lại 4 lần mỗi giây. Khi một nhịp tốn quá 50 mili giây, mỗi nhịp chỉ tính một phần số người, chậm nhất là 2 giây một lần cho mỗi người.

Chạy lại phép đo bằng bộ công cụ trong `server/tai`, xem [Hướng dẫn lập trình](phat-trien.md#thử-tải).

### Nhiều thế giới

> ✅ Đã có trong game.

Một phe hết chỗ dựng trại thì máy chủ tự mở thế giới kế tiếp, và mọi người đăng ký sau vào đó. Năm phe luôn gần bằng nhau nên lúc ấy thế giới cũ đã kín khoảng 98%. Thử với thế giới đầy 5.181 trại và 1.500 người đang chơi: mở xong sau 2 giây, người đầu tiên chờ 2,6 giây, 95% lệnh của người đang chơi vẫn dưới 0,1 giây.

- **Mỗi thế giới một tiến trình,** nên dùng nhân CPU riêng. Thế giới 1 đón mọi người rồi giao hẳn đường nối WebSocket cho đúng tiến trình, không phải chuyển từng tin. Thế giới phụ sập thì tự bật lại, thế giới khác không bị ảnh hưởng. Thế giới 1 dừng thì mọi thế giới dừng theo.
- **Chung một cơ sở dữ liệu,** mỗi thế giới phụ một lược đồ `the_gioi_2`, `the_gioi_3`... nên sao lưu và khôi phục vẫn là một tệp.
- **Thế giới mới có bản đồ khác, ngày 1 tính từ lúc mở,** chép cấu hình và chỉ số trận đang dùng của thế giới 1. Sau đó chỉnh ở thế giới nào chỉ có tác dụng ở thế giới đó.
- **Tên không trùng nhau giữa các thế giới,** nên đăng nhập chỉ cần tên và mật khẩu như cũ. Mã phiên của thế giới 2 trở đi có số thế giới ở đầu.
- **Số thế giới tối đa** là số nhân CPU, ít nhất 2, đổi bằng `MAX_WORLDS`. Hết mức thì phe hết chỗ được mời sang phe khác, cả năm phe đều hết thì báo đã đủ người.
- **Chưa có:** chọn thế giới lúc đăng ký để chơi cùng bạn, chuyển trại giữa hai thế giới, gộp thế giới vắng.

### Một lệnh đi qua máy chủ

Một lệnh hành quân đi qua bốn bước:

1. Người chơi gửi lệnh đưa quân đi. Máy chủ kiểm tra quân, đường đi và cửa ải.
2. Máy chủ ghi giờ xuất phát, đường đi và giờ đến vào PostgreSQL, rồi báo cho người đang xem khu đó.
3. Mỗi client tự vẽ đội quân di chuyển mượt dựa trên các mốc giờ đó.
4. Đến giờ, máy chủ tính trận đánh hoặc thu thập, rồi gửi kết quả.

**Vì sao cách này chịu được tải.** Giả sử giờ chiến có cả 4.000 người, mỗi người 5 đội quân, mỗi chuyến 5 phút. Máy chủ chỉ xử lý khoảng 133 sự kiện mỗi giây. Nếu gửi vị trí 10 lần mỗi giây thì phải xử lý 200.000 lượt cập nhật mỗi giây.

**Chỗ dễ nghẽn nhất là một cửa ải có hàng trăm người cùng xem.** Mỗi thay đổi ở đó phải gửi cho tất cả. Cách giảm tải là gom thay đổi và gửi 4 lần mỗi giây, đồng thời gộp các đội quân khi thu nhỏ bản đồ.

**Thử tải phải dùng tốc độ hành quân thật.** Từ bản 0.28.0 quân đi 6 ô mỗi giây, trinh sát 12. Các số đo ở trên lấy lúc quân đi 3 ô mỗi giây, trừ mức 3.000 người đã đo thêm ở tốc độ 6. Trận ngắn đi một nửa và trinh sát 12 ô mỗi giây chưa đo. Quân đi càng nhanh thì chuyến càng ngắn, và máy chủ phải tính lại tầm nhìn càng dày.

### Nhịp trận đánh

Một trận có tối đa 16 nhịp, chỉnh được trên trang quản trị. Số giây mỗi nhịp là ô cấu hình trên trang quản trị, mặc định đánh thú 0,75 giây, đánh ngoài đồng 1,5 giây, đánh thành, tháp và cửa ải 2,5 giây.

- **Tính trước cả trận:** máy chủ tính hết các nhịp lúc trận bắt đầu, nên không phải xử lý từng nhịp cho mọi trận đang diễn ra.
- **Gửi từng nhịp đúng giờ:** client chỉ nhận nhịp đã diễn ra. Nếu gửi cả trận từ đầu, người sửa client sẽ biết trước kết quả và rút quân kịp lúc.
- **Có lệnh giữa trận:** máy chủ giữ các nhịp đã qua và tính lại từ nhịp kế tiếp.
- **Trận không rút được:** có thể gửi cả chuỗi một lần để client phát lại.

### Chống gian lận

Không bán đồ thì bot và nhiều tài khoản là mối đe dọa chính với game cày cuốc.

- Client không bao giờ tự quyết tài nguyên, thời gian hay kết quả trận.
- Máy chủ không gửi những gì đang nằm dưới mây xám, nên sửa client cũng không nhìn thấy.
- ✅ Mọi thay đổi tài nguyên, lính và tướng đều ghi vào [sổ của cải](so-cua-cai.md) để truy vết, và máy tự dò dấu hiệu bất thường.
- Giới hạn tốc độ gửi lệnh, theo dõi việc dồn tài nguyên một chiều giữa các tài khoản.

## Xếp hạng, sự kiện và nhiệm vụ

> 🟡 Mới có nhiệm vụ tân thủ và tặng quà không trùng.

Máy chủ ghi lại mọi hành động của người chơi, rồi bảng xếp hạng, sự kiện và nhiệm vụ cùng đọc từ dòng dữ liệu đó. Nhờ vậy thêm một sự kiện mới thường chỉ là thêm cấu hình, không phải viết lại máy chủ.

- **Bảng đua top lực chiến:** máy chủ tính lại lực chiến khi quân, tướng, công trình hoặc nghiên cứu thay đổi. Thứ hạng cập nhật ngay trong bộ nhớ của thế giới và lưu định kỳ vào PostgreSQL. Có bảng cá nhân, liên minh, phe và theo mùa; hết mùa thì chốt và lưu lại.
- **Sự kiện:** mỗi sự kiện gồm loại, giờ mở và đóng, điều kiện, mốc điểm và phần thưởng. Quản trị viên lên lịch, xem trước rồi mới bật.
- **Đào và tìm tài nguyên:** máy chủ quyết định vị trí và kết quả đào. Client chỉ nhận kết quả, nên không thể dò trước chỗ có đồ hiếm.
- **Nhiệm vụ tân thủ:** dùng chung bộ điều kiện với sự kiện. Tiến độ lưu theo tài khoản, làm dở trên web thì tiếp tục được trên điện thoại.
- **Phát thưởng:** mỗi phần thưởng có mã duy nhất theo người chơi và mốc, nên mất mạng hay bấm hai lần cũng chỉ nhận một lần.

## Nguồn khác

- [Colyseus: ước tính tải mỗi máy chủ](https://docs.colyseus.io/faq), khoảng 1.000 đến 2.000 kết nối trên máy 1 vCPU với game đơn giản
- [PostgreSQL 19: ngày phát hành](https://www.postgresql.org/docs/19/release-19.html)
- [Capacitor: phiên bản đang hỗ trợ](https://capacitorjs.com/docs/next/main/reference/support-policy)
