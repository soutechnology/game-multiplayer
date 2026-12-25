-- Up Migration
-- Tài khoản quản trị tách hẳn khỏi tài khoản người chơi.
CREATE TABLE admins (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  name text NOT NULL,
  password_hash text NOT NULL,
  totp_secret bytea NOT NULL,
  -- Mốc 30 giây của mã đã dùng gần nhất, để một mã không dùng được hai lần.
  totp_step bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX admins_name_key ON admins (lower(name));

CREATE TABLE admin_sessions (
  token_hash bytea PRIMARY KEY,
  admin_id uuid NOT NULL REFERENCES admins ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);

-- Nhật ký tặng quà. Tên được chép lại, nên dòng nhật ký còn nguyên cả khi tài khoản bị xóa.
CREATE TABLE gifts (
  id uuid PRIMARY KEY,
  admin_id uuid REFERENCES admins ON DELETE SET NULL,
  admin_name text NOT NULL,
  player_id uuid REFERENCES players ON DELETE SET NULL,
  player_name text NOT NULL,
  bag jsonb NOT NULL,
  minutes integer NOT NULL CHECK (minutes >= 0),
  -- Lời nhắn người chơi đọc được.
  note text NOT NULL,
  -- Lý do chỉ quản trị viên đọc được.
  reason text NOT NULL,
  at timestamptz NOT NULL
);
CREATE INDEX gifts_at_idx ON gifts (at DESC);
CREATE INDEX gifts_player_id_idx ON gifts (player_id, at DESC);

-- Down Migration
DROP TABLE gifts, admin_sessions, admins;
