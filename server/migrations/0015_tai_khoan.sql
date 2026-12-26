-- Up Migration
-- Mã khôi phục chỉ lưu bản băm. Bỏ trống là người này chưa lấy mã.
ALTER TABLE accounts ADD COLUMN recovery_hash bytea;

-- Hình phạt đang có hiệu lực. until bỏ trống là không có hạn.
CREATE TABLE penalties (
  player_id uuid NOT NULL REFERENCES players ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('khoa', 'cam_chat')),
  until timestamptz,
  reason text NOT NULL,
  PRIMARY KEY (player_id, kind)
);

-- Nhật ký mọi việc quản trị viên làm với một tài khoản.
CREATE TABLE player_acts (
  id uuid PRIMARY KEY,
  admin_id uuid REFERENCES admins ON DELETE SET NULL,
  admin_name text NOT NULL,
  player_id uuid NOT NULL REFERENCES players ON DELETE CASCADE,
  act text NOT NULL,
  until timestamptz,
  reason text NOT NULL,
  at timestamptz NOT NULL
);
CREATE INDEX player_acts_player_idx ON player_acts (player_id, at DESC);

ALTER TABLE chat_reports
  ADD COLUMN scope text,
  ADD COLUMN closed_at timestamptz,
  ADD COLUMN closed_by text,
  ADD COLUMN verdict text;
CREATE INDEX chat_reports_open_idx ON chat_reports (at) WHERE closed_at IS NULL;
CREATE INDEX chat_reports_player_idx ON chat_reports (player_id);
CREATE INDEX chat_reports_reporter_idx ON chat_reports (reporter_id, at);

CREATE TABLE feedback (
  id uuid PRIMARY KEY,
  player_id uuid NOT NULL REFERENCES players ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('loi', 'gop_y')),
  text text NOT NULL,
  device text NOT NULL,
  at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz,
  closed_by text,
  reply text NOT NULL DEFAULT ''
);
CREATE INDEX feedback_open_idx ON feedback (at) WHERE closed_at IS NULL;
CREATE INDEX feedback_player_idx ON feedback (player_id, at);

-- Down Migration
DROP TABLE feedback, player_acts, penalties;
DROP INDEX chat_reports_open_idx, chat_reports_player_idx, chat_reports_reporter_idx;
ALTER TABLE chat_reports DROP COLUMN scope, DROP COLUMN closed_at, DROP COLUMN closed_by, DROP COLUMN verdict;
ALTER TABLE accounts DROP COLUMN recovery_hash;
