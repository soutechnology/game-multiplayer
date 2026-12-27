# Lửa Thiêng: vật phẩm từ xem quảng cáo

Lửa Thiêng chỉ có từ xem hết một quảng cáo. Không tặng, không mua, không chuyển cho người khác, không cộng sức đánh. Đang **tắt**. Số chỉnh ở trang quản trị, mục *Cài đặt, Thưởng xem quảng cáo*.

## Số mặc định

| Mục | Số |
| --- | --- |
| Mỗi lượt xem | 3 Lửa |
| Lượt mỗi ngày (đặt lại 5 giờ sáng) | 6, tức tối đa 18 Lửa |
| Hai lượt cách nhau | ít nhất 5 phút |
| Giữ nhiều nhất | 90 (5 ngày) |
| Một Lửa rút | 10 phút xây, luyện, học, chữa thương (tối đa 3 giờ mỗi ngày) |
| Hồi máu tướng | 10 máu một Lửa |
| Gọi lại tướng tử trận, về cấp 1 | sử thi 30, huyền thoại 60 |
| Học bậc lính thay tài nguyên | một Lửa bằng một chuyến hàng của trại mình |

## Học bậc lính

Số Lửa tính cho trại vừa đủ điều kiện học, Vòng Kể Chuyện cỡ lớn nhất. Trại to hơn chở được nhiều hơn nên tốn ít Lửa hơn.

| Bậc | Mua thay tài nguyên | Xong ngay thời gian học | Tổng | Số ngày xem đủ 6 lượt |
| --- | --- | --- | --- | --- |
| 2 | 2 | 1 | 3 | dưới 1 |
| 3 | 15 | 12 | 27 | 1,5 |
| 4 | 74 | 48 | 122 | 7 |
| 5 | 158 | 126 | 284 | 16 |

Hồi sinh lính: lính bị thương được chữa như cũ (vẫn tốn tài nguyên), Lửa làm việc chữa xong ngay. Lính đã chết không sống lại.

## Nối mạng quảng cáo

1. Đặt `AD_CALLBACK_SECRET` (từ 32 ký tự) cho máy chủ.
2. Mạng gọi về `GET /api/ads/chung?ref=..&tx=..&sig=..`, với `sig = HMAC-SHA256("<ref>|<tx>")`. Mạng ký kiểu khác (AdMob dùng ECDSA) thì thêm một phép kiểm ở `server/src/ads.ts`.
3. Web hay app đặt `window.gameAds = { show(ref) }` bằng SDK của mạng, gửi `ref` làm dữ liệu riêng của lượt xem.
4. Bật ở trang quản trị.
