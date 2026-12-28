# Thưởng xem quảng cáo

Mỗi lượt xem hợp lệ nhận **1 Thẻ đổi tên** và tài nguyên. Mặc định **tắt**. Loại nào, bao nhiêu và mấy lượt một ngày chỉnh ở trang quản trị, mục *Cài đặt, Thưởng xem quảng cáo*.

## Biệt danh trong game

- Cả tài khoản cũ và mới đều có biệt danh tự động. Tên đăng nhập không đổi, vẫn dùng khi đăng nhập và khôi phục tài khoản.
- Vào **Cài đặt → Biệt danh**. Dùng 3–20 ký tự gồm chữ, số và khoảng trắng. Biệt danh phải khác tên đăng nhập của mình và không trùng biệt danh khác trong thế giới, kể cả khác hoa thường.
- Lần đầu miễn phí, kể cả khi đã có thẻ. Mỗi lần sau dùng 1 thẻ. Thẻ được tích lũy và không mất khi qua ngày. Đổi không thành công thì không mất lượt hoặc thẻ.
- Thẻ chỉ được cộng khi máy chủ xác nhận một lượt hợp lệ, theo cùng hạn mức với tài nguyên. Khi tắt quảng cáo, vẫn dùng được lượt miễn phí và thẻ đã có.

## Số mặc định

| Mục | Số |
| --- | --- |
| Lượt mỗi ngày (đặt lại 5 giờ sáng) | 5 |
| Hai lượt cách nhau | ít nhất 5 phút |
| Mỗi lượt, từng loại | 3 giờ sản lượng của chính trại mình |
| Tối thiểu mỗi lượt | thức ăn 2.000, gỗ 2.000, đá 800, đá lửa 300 |

## Ví dụ mỗi lượt

Số của trại mẫu, bãi sản xuất nhỏ tới Bậc 10, vừa ở Bậc 18, lớn ở Bậc 45. Trại thật tùy nhà đã dựng.

| Bậc Trại | Thức ăn | Gỗ | Đá | Đá lửa | So với một chuyến đi lấy |
| --- | --- | --- | --- | --- | --- |
| 0 đến 10 | 2.000 | 2.000 | 800 đến 975 | 300 đến 480 | gần 1 đến 2 chuyến |
| 18 | 4.400 | 4.400 | 2.900 | 2.200 | khoảng 1 chuyến |
| 30 | 10.900 | 10.900 | 7.300 | 5.500 | khoảng 1 chuyến |
| 45 | 27.100 | 27.100 | 18.100 | 13.600 | khoảng 1 chuyến |

Xem đủ 5 lượt là thêm 15 giờ sản lượng một ngày.

## Lửa Thiêng

Không còn được phát từ đâu cả. Mã còn giữ để ai lỡ có thì vẫn dùng được.

## Nối mạng quảng cáo

1. Đặt `AD_CALLBACK_SECRET` (từ 32 ký tự) cho máy chủ.
2. Mạng gọi về `GET /api/ads/chung?ref=..&tx=..&sig=..`, với `sig = HMAC-SHA256("<ref>|<tx>")`. Mạng ký kiểu khác (AdMob dùng ECDSA) thì thêm một phép kiểm ở `server/src/ads.ts`.
3. Web hay app đặt `window.gameAds = { show(ref) }` bằng SDK của mạng, gửi `ref` làm dữ liệu riêng của lượt xem.
4. Bật ở trang quản trị.
