# Giao diện và kiểm trước mỗi bản

[Về mục lục](README.md)

## Thứ tự xếp lớp

Từ trên xuống: báo mất kết nối, hộp thoại, rồi công cụ trên bản đồ và bản đồ. Số dùng chung khai trong `client/src/style.css` (`--z-bao-loi`, `--z-hop-thoai`, `--z-ban-do`). Khung mới dùng các số này, không tự đặt số khác.

Kiểu của trang giới thiệu và màn đón người mới (`client/src/site`) phải nằm dưới một lớp riêng như `.season`, vì tệp CSS đó vẫn có hiệu lực trong game.

## Thuật ngữ và số liệu

- **Nhịp**: một lượt hai bên đánh trả nhau. Không dùng "lượt đánh" hay "hiệp".
- **Bậc Trại**: cấp của trại. **Phút rút ngắn**: thời gian bớt cho việc đang chạy.
- Phần trăm và số nhịp của lệnh tướng lấy từ `orderText` trong `client/src/site/lore.ts`, không viết tay ở màn khác.

## Kiểm trước mỗi bản

Chụp ở 1280×720, 1440×900, 1920×1080 và một lượt phóng 125%.

1. Ghi danh tên mới, chọn phe và tướng.
2. Dựng nhà, nhận thưởng nhiệm vụ, lên một Bậc Trại.
3. Đánh thắng một bầy, đánh thua một bầy, xem báo cáo trong Nhật ký (không có bảng nào tự mở).
4. Lấy tài nguyên, chữa lính, rút ngắn một việc.
5. Đăng xuất rồi đăng nhập lại.
6. Vào game bằng trình duyệt điện thoại: cầm dọc phải hiện lời bảo xoay ngang, xoay ngang thì chơi được.
