-- Up Migration
-- Mỗi lần đổi cấu hình máy chủ là một dòng, đánh số riêng theo từng khóa. Giá trị đang dùng vẫn nằm ở server_settings.
CREATE TABLE setting_changes (
  key text NOT NULL,
  version integer NOT NULL CHECK (version > 0),
  admin_id uuid REFERENCES admins ON DELETE SET NULL,
  admin_name text NOT NULL,
  note text NOT NULL,
  before jsonb NOT NULL,
  after jsonb NOT NULL,
  at timestamptz NOT NULL,
  PRIMARY KEY (key, version)
);

-- Down Migration
DROP TABLE setting_changes;
