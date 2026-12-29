-- Tài khoản cũ chưa xác nhận. Không suy diễn sự đồng ý từ ngày đăng ký.
ALTER TABLE accounts ADD COLUMN terms_version text, ADD COLUMN terms_accepted_at timestamptz;
