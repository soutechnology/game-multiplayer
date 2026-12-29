# Phát triển trại: làm gì giỏi nấy

[Về mục lục](README.md)

✅ **Đã có trong game** từ bản 0.18.0, trừ những chỗ ghi 📝. Mọi con số là **[Đoán]**, đã qua mô phỏng nhưng chưa qua chơi thử. Luật nằm ở `shared/src/craft.ts`.

## Tóm tắt

> Tên gọi: **cấp nghề** là của từng nghề, **Bậc Trại** là của cả trại, **bậc lính** là loại vũ khí. Bậc Trại từng tên là “Dấu Ấn”, chủ dự án đổi ngày 25/12/2026.

Không còn nâng nhà chính. Trại có năm nghề, người chơi làm việc nào thì nghề đó lên. Mỗi lần một nghề lên một cấp thì trại lên một **Bậc Trại**. Bậc Trại càng cao thì càng nhiều đạo quân, nhiều lính, nhiều dân, và nghề nào cũng góp như nhau.

Ví dụ hái lượm cấp 12, săn đánh cấp 8, dò đường cấp 10 thì trại là Bậc Trại 30.

Bốn điều vẫn giữ: không bán sức mạnh, người chơi 1 giờ mỗi ngày vẫn góp sức được, người mới có hướng dẫn, trần cuối mùa vẫn là 5 đạo, mỗi đạo 10.000 lính.

## Năm nghề

| Nghề | Việc cho điểm | Mỗi cấp nghề được thêm | Ở cấp 20 |
| --- | --- | --- | --- |
| Hái lượm | Một vòng thu thập 15 điểm; dọn bãi sản xuất 5 điểm mỗi bãi mỗi ngày | Mang về thêm 1,5% | +30% |
| Săn đánh | Thắng một bầy thú 4 điểm; thắng một người chơi ở vùng tranh chấp 15 điểm; giữ cờ 10 điểm mỗi ngày | Sức đánh thêm 0,5% | +10% |
| Chế tác | Luyện xong một mẻ lính 10 điểm; dựng hoặc nới xong một nhà 20 điểm; học xong một bài 20 điểm | Xây, luyện, học nhanh hơn 1,5% | +30% |
| Dò đường | Một lượt trinh sát mở được mây 10 điểm; lần đầu tới một vùng đất 20 điểm | Quân đi nhanh hơn 1% | +20% |
| Quây quần | Giúp một việc của đồng minh 2 điểm, tối đa 10 việc một ngày; nhận một chuyến đổi hàng 10 điểm | Chỗ ở cho dân và lính thêm 1% | +20% |

- **Một vòng thu thập** là mọi đạo quân cùng đi một lượt. Trại có ba đạo mà chỉ gửi một đạo thì được một phần ba số điểm.
- **Thu tài nguyên và dọn bãi:** phần bốn bãi sản xuất làm ra dồn tại bãi, chứa tối đa 48 giờ, bấm một nút là thu hết vào kho. Bãi lương nuôi miệng ăn trong trại trước, chỉ phần dư mới dồn lại; kho cạn thì cả trại và quân ngoài đồng ăn tiếp phần đã dồn. Trại bị hủy hoặc phải nộp cống thì phần ở bãi cũng tính như của trong kho. Lần thu đầu mỗi ngày tính luôn là dọn bãi và được điểm Hái lượm.
- **Giúp đồng minh:** mỗi lần giúp bớt 1% thời gian của việc đó, ít nhất 30 giây. Một việc nhận tối đa 10 lần giúp.
- 📝 Đào kho và trùm liên minh sẽ cho điểm khi hai phần đó có trong game: đào kho 5 điểm cho Dò đường, trùm 10 điểm cho Quây quần.
- Mỗi nghề có 20 cấp.
- **Đủ sức:** mỗi ngày, 100 điểm đầu của một nghề tính đủ, 100 điểm tiếp theo tính một nửa, sau đó không tính nữa. Làm mới lúc 5 giờ sáng.
- **Không ăn gian được:** mỗi đối thủ hay mỗi người đổi hàng chỉ tính một lần một ngày. Mẻ lính dưới nửa mẻ lớn nhất, hoặc đạo thu thập dưới một phần tư sức chứa, thì điểm giảm theo. Một lượt trinh sát phải mở ít nhất 5 khối mây.
- **Không mất điểm:** điểm dư để dành cho cấp sau.

## Bậc Trại

Đủ điểm rồi thì bấm **Lên Bậc Trại** ở Lều Thủ Lĩnh, trả tài nguyên. Nghề lên một cấp, trại lên một bậc, xong ngay, không phải chờ giờ. Dân dựng thêm một lều quanh trại, nên trại to ra thấy được.

Trại mới bắt đầu ở Bậc Trại 0. Bậc sau cần nhiều điểm và tài nguyên hơn bậc trước. Giá tính theo **Bậc Trại đang có**, không theo cấp nghề, nên chuyên một nghề hay làm đều cũng không bị thiệt giá.

| Lên Bậc Trại | Điểm nghề cần | Cộng dồn | Tài nguyên, tính bằng điểm | Số đạo | Lính mỗi đạo | Chỗ ở |
| --- | --- | --- | --- | --- | --- | --- |
| 2 | 30 | 30 | 504 | 1 | 400 | 2.000 |
| 6 | 29 | 110 | 1.980 | 2 | 650 | 6.500 |
| 10 | 66 | 315 | 8.415 | 2 | 1.000 | 10.000 |
| 14 | 111 | 689 | 22.590 | 2 | 1.450 | 14.500 |
| 18 | 164 | 1.264 | 81.000 | 3 | 2.000 | 30.000 |
| 24 | 255 | 2.561 | 343.800 | 3 | 3.000 | 45.000 |
| 30 | 359 | 4.451 | 516.000 | 4 | 3.800 | 76.000 |
| 36 | 474 | 7.003 | 990.000 | 4 | 4.800 | 96.000 |
| 42 | 599 | 10.280 | 1.824.000 | 4 | 5.900 | 118.000 |
| 48 | 734 | 14.342 | 3.282.000 | 5 | 7.200 | 180.000 |
| 54 | 877 | 19.242 | 6.150.000 | 5 | 8.600 | 215.000 |
| 60 | 1.029 | 25.031 | 9.570.000 | 5 | 10.000 | 250.000 |

Từ Bậc Trại 61 thì không thêm quân nữa, chỉ được phần thêm của nghề. Mỗi bậc giá như bậc 60. Nhờ vậy người chăm vẫn có việc để làm mà không bỏ xa người khác về quân.

**Đuổi Kịp** vẫn giữ. Những Bậc Trại mà thế giới đã đi qua được giảm 60% cả điểm lẫn tài nguyên, và ba ngày đầu của người mới được điểm gấp đôi.

## Nét riêng của trại

Ở sáu mốc, chọn 1 trong 3 nét. Mỗi mùa được đổi lại một lần. Muốn làm lại cả bộ thì đặt lại bằng [Lửa Thiêng](vat-pham-quang-cao.md), có từ xem quảng cáo. Mốc cách nhau 10 Bậc Trại thay vì 5 như bản đề xuất, để mỗi lần chọn đáng nhớ hơn và không phải làm quá nhiều nét.

| Bậc Trại | Nét 1 | Nét 2 | Nét 3 |
| --- | --- | --- | --- |
| 5 | Bếp lửa lớn: chỗ ở +5% | Hố sâu: phần kho được giữ +10% | Tay khéo: nới nhà rẻ hơn 10% |
| 15 | Chân nhanh: quân đi nhanh hơn 5% | Mắt cú: nhìn xa hơn 15% | Trại trong sương: báo động của địch chỉ thấy số quân ước chừng |
| 25 | Lưng dẻo: mỗi chuyến +5% | Bạn của thú: thể lực của quân hồi nhanh hơn 15% | Tay thầy lá: chữa lính rẻ hơn 20% |
| 35 | Rào gai: rào bền hơn 10% | Đánh úp: nhịp đầu mạnh hơn 3% | Quen đường về: quân về trại nhanh hơn 20% |
| 45 | Chợ nhỏ: hàng đổi về chỉ hao 3% | Bãi rộng: mỗi mẻ luyện +10% | Người gác đêm: báo động cho biết địch mang những loại quân nào |
| 55 | Sao dẫn lối: đi nhanh hơn 5% ở vùng tranh chấp | Kho hai tầng: phần kho được giữ +10% | Lời thề: quân vỡ trận muộn hơn 2% |

## Nhà trong trại

- Nhà mở dần theo Bậc Trại. Trại mới chỉ dựng được ba nhà đầu. Nhà đã dựng từ trước khi có luật này vẫn giữ nguyên, và mất trại thì làm lại được ngay.

| Bậc Trại | Dựng được |
| --- | --- |
| 0 | Bãi Hái Lượm, Bãi Đốn Gỗ, Bãi Tập Giáo |
| 2 | Lều Lá Thuốc |
| 3 | Hàng Rào Trại |
| 4 | Bãi Đá, Lửa Hội |
| 5 | Hố Trữ |
| 6 | Vòng Kể Chuyện, Bãi Tập Ném |
| 8 | Đá Khắc Tên |
| 10 | Bãi Thuần Thú |
| 18 | Hố Đá Lửa |
| 24 | Vách Tổ |
- Mỗi nhà có ba cỡ: nhỏ, vừa, lớn. Nhà nhỏ làm được 50%, nhà vừa 75%, nhà lớn 100% công suất theo Bậc Trại. Lều Thủ Lĩnh, Lửa Hội và Đá Khắc Tên chỉ có một cỡ.
- **Cỡ vừa** mở khi nghề liên quan tới cấp 3, hoặc trại tới Bậc Trại 15. **Cỡ lớn** mở khi nghề đó tới cấp 7, hoặc trại tới Bậc Trại 36. Có hai đường nên không ai bị kẹt.
- Vòng Kể Chuyện cỡ nhỏ thì học lâu gấp đôi, cỡ vừa lâu gấp 1,33 lần cỡ lớn.
- Hàng Rào Trại không còn là điều kiện để trại lớn lên.

Giá nới bằng giá dưới đây nhân hệ số của từng nhà ở [Cày cuốc](cay-cuoc.md#hệ-số-công-trình-khác):

| Nới lên | Thức ăn | Gỗ | Đá | Thời gian |
| --- | --- | --- | --- | --- |
| Cỡ vừa | 9.100 | 9.100 | 4.600 | 20 phút |
| Cỡ lớn | 140.000 | 140.000 | 68.000 | 3 giờ |

| Nghề | Nhà liên quan |
| --- | --- |
| Hái lượm | Bãi Hái Lượm, Bãi Đốn Gỗ, Bãi Đá, Hố Đá Lửa, Hố Trữ |
| Săn đánh | Bãi Tập Giáo, Bãi Tập Ném, Bãi Thuần Thú, Hàng Rào Trại |
| Chế tác | Vòng Kể Chuyện |
| Quây quần | Lều Lá Thuốc |

## Lính

| Bậc lính | Cần |
| --- | --- |
| 2 | Bậc Trại 10 |
| 3 | Bậc Trại 22 |
| 4 | Bậc Trại 36, và Săn đánh hoặc Chế tác cấp 7 |
| 5 | Bậc Trại 51, và Săn đánh hoặc Chế tác cấp 10 |

Mỗi bãi tập có ba hoặc bốn loại quân, mở lần lượt ở Bậc Trại 0, 6, 14 và 22. Quân vùng và thuyền cần Bậc Trại 14, Vách Tổ và quân bay cần Bậc Trại 24.

Muốn lên bậc lính thì vẫn phải học ở Vòng Kể Chuyện như cũ. Người không thích đánh nhau đi đường Chế tác: vũ khí tốt do tay nghề, không do số trận. Mười bậc nghiên cứu đời sống bỏ đi, vì phần thêm của nghề Hái lượm đã thay.

## Ba cách chơi khác nhau

- **Người hái lượm:** cho quân đi lấy đồ ba vòng, dọn bãi, đổi hàng với phe bên, giúp đồng minh. Không đánh trận nào mà trại vẫn đủ lính để giữ cờ khi liên minh gọi.
- **Thợ săn:** dồn quân đi đánh thú, tối ra vùng tranh chấp. Nghề Săn đánh lên rất nhanh lúc đầu rồi chạm cấp 20, muốn trại lớn tiếp thì phải làm thêm nghề khác.
- **Người dò đường:** mở mây, đi tới vùng đất mới. Quân đi nhanh nhất vùng nên hay được giao việc cứu viện.

## Kết quả mô phỏng

Bậc Trại đạt được, trong mùa 70 ngày:

| Cách chơi | Ngày 1 | Ngày 7 | Ngày 28 | Ngày 70 | Sức quân ra trận, ngày 70 |
| --- | --- | --- | --- | --- | --- |
| 1 giờ, làm đều | 10 | 21 | 36 | 52 | 183.832 |
| 1 giờ, thiên hái lượm và đồng minh | 10 | 22 | 35 | 50 | 180.000 |
| 1 giờ, thiên săn đánh | 9 | 21 | 33 | 45 | 162.500 |
| 1 giờ, chơi 5 ngày mỗi tuần | 10 | 20 | 32 | 49 | 142.096 |
| 3 giờ, làm đều | 13 | 25 | 44 | 60 | 331.922 |
| Máy cày suốt 24 giờ | 13 | 24 | 42 | 60 | 305.167 |

- Người chơi 3 giờ tới Bậc Trại 60 ở ngày 60, gần bằng nhịp cũ là ngày 63. Sức ra trận của họ gấp khoảng 1,8 lần người chơi 1 giờ.
- Người chỉ thích hái lượm gần như không thua người làm đều. Người chỉ săn đánh chậm hơn một chút, vì dồn quá nhiều vào một nghề mỗi ngày.
- Máy cày suốt ngày không hơn người chơi 3 giờ, nhờ mức điểm tối đa mỗi ngày.

Người 1 giờ mỗi ngày vào muộn:

- Vào ngày 28: sau 1 ngày tới Bậc Trại 16, sau 7 ngày tới 29, cuối mùa tới 51.
- Vào ngày 42: sau 1 ngày tới Bậc Trại 16, sau 7 ngày tới 32, cuối mùa tới 49.

Mô phỏng chưa tính thiên tai, Ấp, nét riêng, chi phí nới nhà và phần thêm của bốn nghề ngoài Hái lượm. Chi phí nới nhà nhỏ so với giá lên Bậc Trại. Chạy lại bằng `python3 docs/so-lieu/sim_nghe.py`, số nằm ở [nghe.json](so-lieu/nghe.json).

## Tân thủ

Bốn chương vẫn dẫn theo cách “gặp vấn đề, thử, giải quyết”, nhưng mục tiêu là việc thật thay cho nâng lều. Danh sách 36 nhiệm vụ nằm ở [Tân thủ](tan-thu.md#đang-chạy-trong-game-4-chương).

| Chương | Xong thì có |
| --- | --- |
| 1. Dựng trại | Bậc Trại 2, hiểu “làm gì giỏi nấy” |
| 2. Mỗi người một tay | Bậc Trại 6, đạo quân thứ hai, nét riêng đầu tiên |
| 3. Quân mạnh hơn | Bậc Trại 10, lính bậc 2 |
| 4. Chọn lối của mình | Bậc Trại 16, đạo quân thứ ba, nét riêng thứ hai, một nghề cấp 5 |

## Đổi từ cấp nhà sang Bậc Trại

Mọi chỗ trước đây đòi cấp Lều Thủ Lĩnh đã đổi theo bảng này. Trại cũ cũng đổi như vậy, và mỗi nhà nhận cỡ nhỏ nhất không thua cấp cũ. Thử trên 300 trại thì sản lượng, chỗ ở, sức chứa và phòng thủ đều bằng hoặc hơn trước. Riêng con số lực chiến giảm ở khoảng 114 trại, vì không còn cộng điểm cho nghiên cứu đời sống.

| Cấp nhà cũ | 2 | 3 | 5 | 8 | 10 | 13 | 15 | 18 | 20 | 22 | 25 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Bậc Trại | 2 | 4 | 8 | 14 | 18 | 24 | 30 | 39 | 45 | 51 | 60 |

| Chỗ dùng | Trước | Sau |
| --- | --- | --- |
| Nói ở kênh thế giới | Cấp 2 | Bậc Trại 2 |
| Lập liên minh, đổi hàng | Cấp 3 | Bậc Trại 4 |
| Đóng thuyền, học quân vùng | Cấp 8 | Bậc Trại 14 |
| Gửi viện trợ | Cấp 10, quản trị chỉnh được | Bậc Trại 18, quản trị chỉnh được |
| Tuyên chiến | Không đánh trại thấp hơn quá 5 cấp | Không đánh trại thấp hơn quá 12 bậc |
| Cấp tướng tối đa | Gấp đôi cấp nhà | Bằng Bậc Trại, không quá 50 |
| Nhóm bảng tăng trưởng | Cấp 8–12, 13–17, 18–22, 23–25 | 14–23, 24–38, 39–53, từ Bậc Trại 54 |
| Lực chiến phần nhà | 40 × cấp² | Tính theo Bậc Trại và cỡ nhà, giữ ngang mức cũ |
| Trại bị phá | Nhà về cấp 1, dựng lại rẻ | Nhà về cỡ nhỏ, dựng lại rẻ. **Bậc Trại và nghề không mất** |

Bậc của trại cũ chia đều thành cấp của năm nghề, và người chơi được chia lại một lần.

📝 **Sang mùa mới:** giữ hết nghề, Bậc Trại và nét riêng. Cải tổ nhà theo khí hậu vẫn như ở [Các mùa sau](cac-mua-sau.md), tính trên cỡ nhà.

## Quản trị viên chỉnh được

Ở mục Cài đặt máy chủ của [trang quản trị](quan-tri.md#nghề-và-bậc-trại): điểm của từng việc, số điểm tính đủ mỗi ngày, và giá Bậc Trại.

## Hai hướng đã cân nhắc

Không chọn, nhưng giữ lại để sau này mượn ý.

**Bản đồ tri thức.** Không có cấp trại. Người chơi mở dần một tấm bản đồ gồm khoảng 60 ô tri thức nối với nhau, đi về hướng nào cũng được. Mở ô nào thì được nhà, lính hoặc cách làm mới ở ô đó.

- **Lấy tri thức ở đâu:** Bản Khắc cổ nằm ngoài bản đồ, trong phế tích, dưới đáy nước, hoặc đổi với người khác. Hợp với cốt truyện nước dâng cuốn mất tri thức.
- **Không mở hết được trong một mùa:** đủ sức mở khoảng 40 ô, nên mỗi trại một kiểu.
- **Sang mùa mới:** tấm bản đồ nối thêm một mảng hợp với mùa đó.

**Bộ lạc theo người.** Trại lớn theo số người, không theo cấp. Có thêm người thì trại tự mọc thêm lều. Người chơi lo cho họ ăn, ở, khỏe, rồi phân việc cho từng nhóm.

- **Người tới từ đâu:** cứu người lạc, đón nhóm di cư, sinh thêm khi đủ ăn. Đói hoặc bệnh thì họ bỏ đi.
- **Phân việc:** kéo thanh chia người cho hái lượm, đẽo đồ, canh gác, chữa bệnh. Đổi lúc nào cũng được.
- **Người giỏi có tên:** thợ, thầy lá, người dò đường, mỗi người một tài. Có họ thì mở được nhà mới.

Ý mượn được: Bản Khắc mở nét riêng hiếm, và người lạc cho nghề Quây quần.
