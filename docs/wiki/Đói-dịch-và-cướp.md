Thiên tai làm mất mùa. Mất mùa sinh đói. Người đói bỏ đi và mang bệnh theo. Không ai giúp thì họ đi cướp. Bạn chặn được ở bất cứ khâu nào.

```mermaid
flowchart LR
  A[Thiên tai] --> B[Mất mùa]
  B --> C[Đói]
  C --> D[Dân bỏ đi]
  D --> E[Bệnh lan]
  D --> F[Cướp chặn đường hàng]
```

## Hai thước của mỗi vùng

Trừ Rốn Nước, vùng nào cũng có thước **Lương** và thước **Sức khỏe**, từ 0 đến 100. Thu nhỏ bản đồ hoặc bấm **Thêm**, chọn **Mùa** để thấy màu của từng vùng.

| Thước | Xanh, từ 60 | Vàng, 30 đến 59 | Đỏ, dưới 30 |
| --- | --- | --- | --- |
| **Lương** | No | Thiếu: hái được ít thức ăn hơn 15% | Đói: ít hơn 30%, có người bỏ đi |
| **Sức khỏe** | Lành | Có bệnh: mới là cảnh báo | Dịch: mỗi ngày 3% lính trong trại ở đó bị ốm |

Mỗi ngày lúc 5 giờ sáng, thước tự thay đổi:

| Việc | Lương | Sức khỏe |
| --- | --- | --- |
| Tự hồi | +3 | +4, khi vùng không đói |
| Hái và săn quá tay | Tới −4 | |
| Vùng đang đói | +2, vì bớt miệng ăn | −2 thay cho phần tự hồi |
| Mỗi vùng bên cạnh có dịch, tối đa 2 vùng | | −3, khi lương vùng này dưới 60 |
| Có đàn Nai Rêu | +6 | |

**Vùng no thì không lây bệnh từ vùng bên.** Vì vậy nuôi no cũng là cách chống dịch.

Thiên tai cấp 2 trừ vào thước của vùng như sau:

| Thiên tai | Lương | Sức khỏe |
| --- | --- | --- |
| Giông Sét | −40 | −25 |
| Lũ Tuyết Tan | −60 | −50 |
| Rét Muộn | −40 | −85 |
| Sạt Lở | −40 | −25 |
| Mưa Dầm | −50 | −95 |

Mọi trại trong vùng đều phòng thì vùng chỉ chịu 40% mức này.

## Bạn giúp được gì

| Việc | Làm ở đâu | Tốn | Được |
| --- | --- | --- | --- |
| **Chở lương** | Bấm vào vùng đang thiếu lương | 1 chuyến thức ăn | Lương của vùng tăng, 10 điểm Quây quần |
| **Đưa thuốc** | Bấm vào vùng đang có bệnh | 0,5 chuyến, gồm thức ăn và gỗ | Sức khỏe của vùng tăng, 10 điểm Quây quần |
| **Phòng** | Bảng Mùa | Xem [Thiên tai và bệnh](Thi%C3%AAn-tai-v%C3%A0-b%E1%BB%87nh) | Bảo vệ trại mình và cả vùng, 10 điểm Chế tác |
| **Dẹp cướp** | Bấm vào Đám Cướp Đói | Một trận | Thưởng như một bầy thú, 10 điểm Săn đánh |
| **Báo tin** | Cử trinh sát tới vùng đang có chuyện | Một lượt trinh sát | Thấy các đoàn ở vùng đó trong một ngày, 10 điểm Dò đường |

- Mỗi ngày bạn chở lương 2 lần và đưa thuốc 2 lần. Giúp được cả vùng của phe khác.
- Mỗi vùng mỗi ngày nhận tối đa +4 lương và +5 sức khỏe. Phe càng đông người chơi thì càng cần nhiều chuyến mới đủ mức.

## Đoàn Chạy Đói

Vùng đói thì mỗi ngày có 2 đoàn bỏ đi sang vùng bên còn nhiều lương nhất. Bấm vào đoàn để chọn:

| Nút | Tốn | Được | Rủi ro |
| --- | --- | --- | --- |
| **Đón về trại** | 1 chuyến thức ăn | Thêm dân, tới 5% số chỗ ở | Đoàn mang bệnh thì 2% lính trong trại ốm |
| **Cho ăn rồi tiễn** | 0,5 chuyến thức ăn | Họ về nhà, lương vùng cũ thêm 1 | Không |
| **Để họ đi** | Không | Không | Sau 48 giờ có thể thành cướp |

| <img src="https://raw.githubusercontent.com/soutechnology/game-multiplayer/main/docs/wiki/hinh/linh-chay_doi_ganh.webp" alt="Người gánh" width="120"> | <img src="https://raw.githubusercontent.com/soutechnology/game-multiplayer/main/docs/wiki/hinh/linh-chay_doi_me.webp" alt="Mẹ dắt con" width="120"> | <img src="https://raw.githubusercontent.com/soutechnology/game-multiplayer/main/docs/wiki/hinh/linh-chay_doi_gay.webp" alt="Người già" width="120"> |
| :---: | :---: | :---: |
| Người gánh | Mẹ dắt con | Người già |

Hai cách đầu đều được 10 điểm Quây quần. Mỗi người giúp tối đa 2 đoàn mỗi ngày. Đoàn mang bệnh có dấu đỏ.

## Đám Cướp Đói

| <img src="https://raw.githubusercontent.com/soutechnology/game-multiplayer/main/docs/wiki/hinh/linh-cuop.webp" alt="Đám Cướp Đói" width="130"> | <img src="https://raw.githubusercontent.com/soutechnology/game-multiplayer/main/docs/wiki/hinh/linh-cuop_duoc.webp" alt="Cướp cầm đuốc" width="130"> |
| :---: | :---: |
| Đám Cướp Đói | Cướp cầm đuốc |

- Đoàn không ai giúp có 40% khả năng thành cướp. Nếu không, họ ở lại vùng mới, làm vùng đó bớt 1 lương, và bớt 1 sức khỏe nếu mang bệnh.
- Cướp lấy tối đa 25% món đáng giá nhất của đoàn hàng đi qua trong vòng 15 ô, kể cả ở vùng rìa.
- Cướp **không bao giờ đánh trại**, và tự tan sau 3 ngày.

## Vùng nhà được che chở

- 14 ngày đầu của máy chủ, vùng nhà xấu nhất cũng chỉ tới vàng.
- Vùng nhà đỏ quá 3 ngày thì tự lên lại vàng.
- Trại trong 9 ngày đầu không bị giảm phần hái và không bị dịch.

## Đàn Nai Rêu

Mỗi phe có một đàn. Vùng có đàn thì lương hồi nhanh hơn. Đàn đổi vùng lúc 20 giờ thứ Hai, lần lượt đi: vùng nhà, biên viễn thứ nhất, vùng đáy cạn, biên viễn thứ hai, rồi về lại vùng nhà.

| Phe | Tuần 1 | Tuần 2 | Tuần 3 | Tuần 4 |
| --- | --- | --- | --- | --- |
| Lâm Ước | Rừng Mộc Khê | Đầm Cổ Thụ | Rừng San Hô | Đồi Sương Lam |
| Thạch Trấn | Cao nguyên Thạch Bàn | Hẻm Búa Rơi | Hồ Gương Sót | Mỏ Cổ Đồng |
| Hải Đăng | Vịnh Hải Đăng | Cửa Sông Muối | Đồng Vỏ Ốc | Bến Tàu Đắm |
| Kỵ Nguyên | Đồng cỏ Gió Ngựa | Thung Vó Đá | Vực Gió Mặn | Đồi Cờ Rách |
| Sa Lữ | Sa mạc Gió Khô | Ốc Đảo Câm | Phố Chìm | Lũy Cát Lún |
