-- Up Migration
-- Chơi thử kín: phải giữ một mã mời còn bật mới vào được game. Mọi thế giới dùng chung các bảng này ở lược đồ public.
-- Công tắc có đúng một dòng, mặc định bật.
CREATE TABLE invite_gate (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  required boolean NOT NULL DEFAULT true
);
INSERT INTO invite_gate DEFAULT VALUES;

CREATE TABLE invite_codes (
  code text PRIMARY KEY,
  note text NOT NULL,
  max_uses integer NOT NULL CHECK (max_uses > 0),
  active boolean NOT NULL DEFAULT true,
  admin_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
-- Tài khoản nào đang giữ mã nào. Giữ tên đăng nhập, vì tài khoản có thể dọn sang thế giới khác.
CREATE TABLE invite_uses (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code text NOT NULL REFERENCES invite_codes ON DELETE CASCADE,
  name text NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX invite_uses_code ON invite_uses (code);
CREATE INDEX invite_uses_name ON invite_uses (lower(name));

-- Mã có sẵn để vào được ngay sau khi triển khai. Kho mã nguồn công khai nên ai đọc cũng biết mã này: tắt nó ở trang quản trị khi đã tạo mã riêng.
INSERT INTO invite_codes (code, note, max_uses, admin_name) VALUES ('BYPASSVN', 'Mã ban đầu', 20, 'Bộ mã làm sẵn');

-- Down Migration
DROP TABLE invite_uses;
DROP TABLE invite_codes;
DROP TABLE invite_gate;
