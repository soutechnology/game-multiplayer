-- Up Migration
-- Mã quà tặng. Một mã dùng được ở mọi thế giới, nên máy chủ luôn đọc hai bảng này ở lược đồ public, cùng cơ sở dữ liệu.
CREATE TABLE coupons (
  code text PRIMARY KEY,
  items jsonb NOT NULL,
  note text NOT NULL,
  max_uses integer NOT NULL CHECK (max_uses > 0),
  expires_at timestamptz NOT NULL,
  active boolean NOT NULL DEFAULT true,
  admin_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
-- Ai đã nhận mã nào. player_id không trỏ khóa ngoại vì tài khoản có thể nằm ở lược đồ của thế giới khác.
CREATE TABLE coupon_uses (
  code text NOT NULL REFERENCES coupons ON DELETE CASCADE,
  player_id uuid NOT NULL,
  at timestamptz NOT NULL,
  PRIMARY KEY (code, player_id)
);

-- Bộ mã làm sẵn để quảng bá. Đuôi sinh ngẫu nhiên lúc chạy, vì kho mã nguồn công khai. Xem và tắt mở ở trang quản trị.
INSERT INTO coupons (code, items, note, max_uses, expires_at, admin_name)
SELECT prefix || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5)), items::jsonb, note, max_uses, now() + interval '90 days', 'Bộ mã làm sẵn'
FROM (VALUES
  ('TANTHU', '{"luong":3000,"go":3000,"phut":60}', 'Chào mừng bạn đến Thương Nguyên!', 10000),
  ('BACHU', '{"luong":5000,"go":5000,"da":2000,"quang":1000}', 'Quà khai hoang. Chúc bạn sớm dựng được trại lớn!', 2000),
  ('THANTOC', '{"phut":180}', 'Quà tăng tốc. Xây nhanh, luyện nhanh!', 2000),
  ('TUONGTAI', '{"manh:su_thi":10,"vu_khi:thuong":1,"giap:thuong":1}', 'Quà cho tướng của bạn.', 500)
) AS mau(prefix, items, note, max_uses);

-- Down Migration
DROP TABLE coupon_uses;
DROP TABLE coupons;
