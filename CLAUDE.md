# Quy ước nhánh

- Mọi thay đổi mở PR vào `dev`, không phải `main`. Kiểm thử xanh thì PR tự gộp. Chưa muốn gộp thì để PR nháp hoặc gắn nhãn `giu-lai`.
- `main` là bản ổn định đang chạy cho người chơi. Chỉ chủ dự án phát hành, bằng cách gộp `dev` vào `main`.
- Không tự nâng số phiên bản trong `package.json`. Lúc phát hành CI tự tính. Commit thêm tính năng thì bắt đầu bằng `Thêm`.

# Chạy kiểm thử

- Trên máy chỉ chạy bài kiểm thử liên quan tới phần vừa làm. Không chạy cả bộ.
- CI kiểm toàn bộ khi PR vào `dev`. CI đỏ thật thì người mở PR sửa.
