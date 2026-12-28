# Vòng xoáy: thiên tai, đói, dịch, loạn

[Về mục lục](README.md)

✅ **Có trong game từ bản 0.19.0**, trừ mục [Mỗi mùa mạnh một khâu](#mỗi-mùa-mạnh-một-khâu). Chủ dự án chọn: không có vai, chỉ thêm vòng xoáy. Mọi con số là **[Đoán]**, đã qua mô phỏng, chưa qua chơi thử.

## Tóm tắt

Thiên tai làm mất mùa. Mất mùa sinh đói. Người đói bỏ đi và mang bệnh theo. Người không được giúp thì đi cướp. Người chơi chặn được ở bất cứ khâu nào.

**Không có vai để chọn.** Ai cũng được chở lương, chữa bệnh, săn, hộ tống hay đánh nhau, và đổi việc lúc nào cũng được. Năm nghề ở [Phát triển trại](phat-trien-trai.md) vẫn ghi nhận bạn hay làm gì.

```text
      Thiên tai ──► Mất mùa ──► Đói ──► Dân bỏ đi
                       ▲                    │
                       │                    ▼
                Loạn, cướp ◄──────── Bệnh theo đường lan
```

## Hai thước của mỗi vùng

Trừ Rốn Nước, mỗi vùng có hai thước từ 0 đến 100. Người chơi chỉ thấy màu và một chữ, trên bản đồ và trong bảng Mùa.

| Thước | Xanh, từ 60 | Vàng, 30 đến 59 | Đỏ, dưới 30 |
| --- | --- | --- | --- |
| **Lương** | No | Thiếu: thu thập thức ăn giảm 15% | Đói: thu thập thức ăn giảm 30%, có người bỏ đi |
| **Sức khỏe** | Lành | Có bệnh: chỉ là cảnh báo | Dịch: mỗi ngày 3% lính trong trại ở vùng đó bị ốm |

Đầu mùa, lương là 75 và sức khỏe là 90. Mỗi ngày, lúc 5 giờ sáng:

| Việc xảy ra | Lương | Sức khỏe |
| --- | --- | --- |
| Tự hồi | +3 | +4, chỉ khi vùng không đói |
| Hái và săn quá tay, tùy lượng đã lấy | Tới −4 | |
| Vùng đang đói | | −2 thay cho phần tự hồi |
| Mỗi vùng bên cạnh đang có dịch, tính tối đa hai vùng | | −3, chỉ khi lương vùng này dưới 60 |
| Người chơi giúp, tối đa | +4 | +5 |

**Vùng no thì không lây từ vùng bên.** Nhờ vậy nuôi no cũng là cách chống dịch, và dịch không quét sạch bản đồ khi có người chơi chăm.

## Bốn khâu

### 1. Thiên tai

Mức trừ ở cấp 2. Cấp 1 nhân 0,6 và cấp 3 nhân 1,5.

| Thiên tai | Lương | Sức khỏe |
| --- | --- | --- |
| Giông Sét | −40 | −25 |
| Lũ Tuyết Tan | −60 | −50 |
| Rét Muộn | −40 | −85 |
| Sạt Lở | −40 | −25 |
| Mưa Dầm | −50 | −95 |

- **Phòng chung:** nút Phòng đang có bảo vệ trại mình, và giờ còn bảo vệ cả vùng. Mọi người trong vùng đều phòng thì vùng chỉ chịu 40%. Bảng Mùa hiện “đã phòng 34 trên 80 trại”.
- **Mỗi phe một lịch.** Trước đây năm phe luôn bị cùng lúc, nên ai cũng thiếu như nhau và không ai có gì để đổi. Nay tổng số đợt và tổng cấp của năm phe vẫn bằng nhau, chỉ khác tuần:

| Tuần | Lâm Ước | Thạch Trấn | Hải Đăng | Kỵ Nguyên | Sa Lữ |
| --- | --- | --- | --- | --- | --- |
| 2 | Giông 1 | Rét 1 | | | Giông 1 |
| 3 | | | Giông 1 | Rét 1 | |
| 4 | Rét 1 | Giông 1 | | Giông 1 | |
| 5 | | Mưa 2 | Rét 1 | | Rét 1 |
| 6 | Giông 2 | | | Mưa 2 | Giông 1 |
| 7 | | Giông 2 | Mưa 2 | | |
| 8 | Mưa 2 | | | Giông 2 | Giông 2 |
| 9 | | Giông 1 | Giông 2 | | Mưa 2 |
| 10 | Giông 1 | | Giông 1 | Giông 1 | |

Vùng giữa giữ loại và cấp như cũ. Một nửa số vùng bị muộn hơn nửa kia một tuần. Quản trị viên vẫn sửa được lịch.

### 2. Đói

**Ở vùng:** lương đỏ thì mỗi ngày có hai **Đoàn Chạy Đói** rời vùng, đi bộ trên bản đồ tới vùng bên còn nhiều lương nhất. Vùng cũ bớt miệng ăn nên mỗi ngày hồi thêm 2.

**Ở trại:** khi thức ăn còn đủ dưới một ngày, game hỏi một câu:

| Nút | Được | Mất |
| --- | --- | --- |
| Ăn no | Mọi thứ như thường | Hết sớm |
| Ăn dè | Thức ăn bền gấp đôi | Quân yếu 5%, xây và luyện chậm 20% |
| Cho lính về làm dân | Bớt miệng ăn ngay | Ít quân hơn |

Hết sạch thức ăn thì theo luật đang có: quân yếu 10%, và nếu lính nhiều hơn dân thì cứ 6 giờ có 5% về làm dân. Khi hết đói thì tự về ăn no.

### 3. Đoàn chạy đói và dịch

Bấm vào đoàn thì có ba nút:

| Nút | Được | Mất |
| --- | --- | --- |
| Đón về trại | Thêm dân, tới 5% số chỗ ở, và 10 điểm Quây quần | 1 chuyến thức ăn. Nếu đoàn từ vùng có dịch, 2% lính bị ốm |
| Cho ăn rồi tiễn | Đoàn về nhà, lương vùng cũ thêm 1. Được 10 điểm Quây quần | Nửa chuyến thức ăn |
| Để họ đi | Không tốn gì | Sau hai ngày không ai giúp, đoàn có thể thành cướp |

Mỗi người nhận được tối đa hai đoàn mỗi ngày. Đoàn từ vùng có dịch có dấu rõ ràng. Tới nơi mà không ai đón thì mỗi đoàn làm vùng mới bớt 1 lương, và bớt 1 sức khỏe nếu mang bệnh.

### 4. Loạn

- Đoàn không ai giúp có 40% khả năng thành **Đám Cướp Đói**, là quân của game.
- Cướp đứng cạnh đường và tự tan sau ba ngày. Chợ đổi tay ngay nên cướp không lấy được hàng của ai.
- Đánh thắng thì cho thưởng như một bầy thú, được 10 điểm Săn đánh, và đoàn đó trở về làm dân ở vùng.
- Cướp có thể ở vùng rìa, nhưng không bao giờ đánh trại. Luật người chơi không đánh nhau ở vùng rìa giữ nguyên.
- **Với người thích chiến tranh:** ở vùng giữa, trại nằm trong vùng đói hoặc có dịch thì yếu đi thật, nên đói và dịch cho biết nên đánh đâu và lúc nào.

## Người chơi làm được gì

Mỗi việc một nút, bấm ngay trên vùng ở bản đồ hoặc trong bảng Mùa.

| Việc | Tốn | Tác dụng cho vùng | Điểm nghề |
| --- | --- | --- | --- |
| **Chở lương** | 1 chuyến thức ăn, xe đi trên bản đồ | Lương tăng | Quây quần 10 |
| **Đưa thuốc** | Nửa chuyến, gồm thức ăn và gỗ | Sức khỏe tăng | Quây quần 10 |
| **Phòng** | Như đang có | Giảm mức trừ | Chế tác 10 |
| **Dẹp cướp** | Một trận | Bớt cướp | Săn đánh 10 |
| **Báo tin** | Một lượt trinh sát | Thấy số đoàn và hướng đi trong vùng đó một ngày | Dò đường 10 |

- Mỗi người chở lương và đưa thuốc tối đa hai lần mỗi ngày, và chỉ cho vùng đang vàng hoặc đỏ.
- Mức giúp tối đa mỗi ngày của một vùng đạt được khi số chuyến bằng một phần mười số người đang hoạt động ở phe đó. Vùng ít người vẫn cứu được.
- Giúp được vùng của phe khác. Phe khác không phá thước được bằng nút nào.

## Không để ai bị dìm

- Trần thiệt hại mỗi tuần giữ nguyên 15 chuyến và 5% quân chết. Lính ốm vì dịch tính chung vào trần này.
- Hai tuần đầu, vùng nhà xấu nhất là vàng.
- Vùng nhà đỏ quá ba ngày thì tự lên lại vàng.
- Trại trong 9 ngày đầu thấy mọi chuyện nhưng không bị trừ gì.
- Vắng mặt thì trại tự ăn dè khi còn dưới một ngày thức ăn.

## Mỗi mùa mạnh một khâu

Không có vai, nên lối chơi đổi theo mùa bằng cách đổi khâu nào nguy nhất.

| Mùa | Khâu nguy nhất | Người chơi thấy khác |
| --- | --- | --- |
| Xuân | Thiên tai và dịch sau mưa lạnh | Theo dõi trời, dời trại, đi săn chỗ còn no |
| Hạ | Đói vì hạn, tranh giếng | Vùng xa giếng tụt lương nhanh. Mở giếng cho ai là một lựa chọn |
| Thu | Loạn, vì kho đầy thành mục tiêu | Trữ đồ, chở hàng, giữ đường |
| Đông | Đói và lạnh cùng lúc | Lương không tự hồi. Trại đứng gần nhau thì đỡ hơn |

Số của ba mùa sau chưa làm. Khí hậu và nhà theo mùa vẫn theo [Các mùa sau](cac-mua-sau.md).

## Một tuần ví dụ

Tuần 5, Mưa Dầm cấp 2 đổ xuống Cao nguyên Thạch Bàn, hơn nửa số trại đã phòng. Sức khỏe của vùng xuống vàng, lương cũng vàng. Thứ Năm, biên viễn bên cạnh có lũ và rơi xuống đỏ, hai đoàn chạy đói đi về phía Thạch Bàn. Người thứ nhất đón một đoàn, thêm được dân nhưng vài lính ốm. Đoàn kia không ai để ý, hai ngày sau chặn đường ra chợ. Người thứ hai đi dẹp. Người thứ ba chở lương ra biên viễn, vì liên minh của họ có cờ ở đó.

## Kết quả mô phỏng

Phần thời gian của mùa mà một vùng ở từng màu, trung bình 40 lần chạy:

| Người chơi | Nhà: đói | Nhà: thiếu | Nhà: dịch | Nhà: có bệnh | Giữa: đói | Giữa: dịch | Đoàn mỗi tuần | Cướp mỗi tuần |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Không ai làm gì | 12% | 46% | 20% | 19% | 37% | 29% | 82 | 33 |
| Phần lớn lơ là | 6% | 40% | 3% | 10% | 17% | 9% | 36 | 12 |
| Chơi bình thường | 0% | 20% | 0% | 4% | 5% | 4% | 9 | 2 |
| Rất chịu làm | 0% | 2% | 0% | 0% | 1% | 0% | 3 | 0 |

- Chơi bình thường thì vùng nhà không rơi vào đói hay dịch, nhưng một phần năm thời gian bị thiếu lương. Vùng giữa căng hơn, đúng ý.
- Khi không ai làm gì, có lúc dịch lan cả 20 vùng. Bỏ mặc thì thế giới tệ thật.
- Lương trung bình vùng nhà của năm phe từ 66 tới 74. Tổng thiên tai bằng nhau nhưng phe bị sớm thiệt hơn một chút. Cần xem lại khi chơi thử.
- Mô phỏng chưa có đàn thú, dời trại và chiến tranh. “Chơi bình thường” là giả định: 60% số trại phòng, giúp được 40% mức tối đa.

Chạy lại bằng `python3 docs/so-lieu/sim_vong_xoay.py`, số nằm ở [vong-xoay.json](so-lieu/vong-xoay.json).

## Màn hình

- Thu nhỏ bản đồ thì mỗi vùng có một màu, lấy màu xấu hơn trong hai thước, kèm biểu tượng lương hoặc bệnh.
- Bảng Mùa có hình tròn cả thế giới, bấm vào vùng nào thì mở vùng đó.
- Bấm vào vùng thì ra một thẻ: hai thước, vì sao xấu đi, và tối đa ba nút.
- Bảng Mùa thêm một dòng “Vùng của bạn hôm nay”. Không thêm nút mới ở màn hình chính.
- Chỉ báo khi vùng của mình đổi màu, tối đa một tin mỗi ngày cho mỗi thước.

## Quản trị viên chỉnh được

Bật tắt cả vòng xoáy, mức hồi, mức trừ từng thiên tai, mức lây, số đoàn mỗi ngày, phần thành cướp, mức giúp tối đa, và lịch riêng của từng phe.

## Thứ tự làm

✅ Đã làm xong cả bốn bước.

1. Hai thước, lịch theo phe, phòng chung, chở lương, đưa thuốc, màu trên bản đồ.
2. Ăn no, ăn dè, dịch làm lính ốm.
3. Đoàn chạy đói và Đám Cướp Đói đi trên bản đồ.
4. Đàn Nai Rêu: vùng có đàn thì lương thêm 6 mỗi ngày. Số này chưa mô phỏng.
