-- Up Migration
-- Nhật ký cho chuông báo của trang quản trị: máy chủ bật, lỗi, đăng nhập quản trị.
CREATE TABLE admin_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  kind text NOT NULL,
  level smallint NOT NULL,
  title text NOT NULL,
  detail text NOT NULL DEFAULT '',
  times integer NOT NULL DEFAULT 1
);
CREATE INDEX admin_events_at ON admin_events (at DESC);
COMMENT ON TABLE admin_events IS 'Chuyện của hệ thống và bảo mật. Giữ 90 ngày.';
COMMENT ON COLUMN admin_events.kind IS 'he_thong, bao_mat hoặc dang_nhap';
COMMENT ON COLUMN admin_events.level IS '1 để biết, 2 nên xem, 3 xem ngay';
COMMENT ON COLUMN admin_events.times IS 'Chuyện y hệt lặp lại trong một giờ thì cộng dồn vào một dòng';

ALTER TABLE admins ADD COLUMN notices_seen_at timestamptz NOT NULL DEFAULT now();

-- Down Migration
ALTER TABLE admins DROP COLUMN notices_seen_at;
DROP TABLE admin_events;
