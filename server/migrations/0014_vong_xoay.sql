-- Up Migration
-- Hai thước lương và sức khỏe của từng vùng, cùng những thứ đi trên bản đồ của vòng xoáy: xe chở lương, xe thuốc, Đoàn Chạy Đói và Đám Cướp Đói.
CREATE TABLE regions (
  region text PRIMARY KEY,
  body jsonb NOT NULL
);
CREATE TABLE wanderers (
  id uuid PRIMARY KEY,
  body jsonb NOT NULL
);

-- Down Migration
DROP TABLE wanderers;
DROP TABLE regions;
