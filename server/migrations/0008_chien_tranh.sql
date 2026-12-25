-- Up Migration
-- Cấu hình riêng của máy chủ này. Khóa nào chưa có dòng thì dùng mặc định trong shared/src/war.ts.
CREATE TABLE server_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE camps
  ADD COLUMN gems integer NOT NULL DEFAULT 0 CHECK (gems >= 0),
  ADD COLUMN war jsonb NOT NULL DEFAULT '{}';

-- Mỏ lớn sinh ra từ hạt giống. Bảng này chỉ giữ những mỏ đã có người lấy hoặc đã mọc sang chỗ khác.
CREATE TABLE mines (
  slot integer PRIMARY KEY,
  x integer NOT NULL,
  y integer NOT NULL,
  points integer NOT NULL CHECK (points >= 0),
  opens_at timestamptz NOT NULL,
  touched_at timestamptz
);

-- Mỗi trại chỉ bị vây bởi một liên minh trong một lúc.
CREATE TABLE sieges (
  id uuid PRIMARY KEY,
  owner_id uuid NOT NULL UNIQUE REFERENCES players ON DELETE CASCADE,
  alliance_id uuid NOT NULL REFERENCES alliances ON DELETE CASCADE,
  body jsonb NOT NULL
);

-- Phế tích để lại ở chỗ một trại bị hủy. Tên được chép lại nên còn nguyên cả khi tài khoản bị xóa.
CREATE TABLE ruins (
  x integer NOT NULL,
  y integer NOT NULL,
  name text NOT NULL,
  faction text NOT NULL,
  by_name text NOT NULL,
  at timestamptz NOT NULL,
  PRIMARY KEY (x, y)
);

-- Down Migration
DROP TABLE ruins, sieges, mines, server_settings;
ALTER TABLE camps DROP COLUMN gems, DROP COLUMN war;
