-- Up Migration
-- Sổ của cải: mỗi lần tài nguyên, lính, tướng của ai đó thay đổi là một dòng. Tên việc và tên món giải thích trong shared/src/ledger.ts và docs/so-cua-cai.md.
CREATE TABLE ledger (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  player_id uuid NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
  at timestamptz NOT NULL,
  why text NOT NULL,
  other_id uuid,
  command_id uuid,
  up double precision NOT NULL,
  down double precision NOT NULL,
  changes jsonb NOT NULL,
  remains jsonb NOT NULL,
  detail jsonb
);
CREATE INDEX ledger_player ON ledger (player_id, id DESC);
CREATE INDEX ledger_at ON ledger USING brin (at);
CREATE INDEX ledger_passed ON ledger (at) WHERE other_id IS NOT NULL AND up > 0;
COMMENT ON TABLE ledger IS 'Mỗi dòng là một lần của cải của một người thay đổi vì một việc. Dòng chỉ được thêm, không bao giờ sửa.';
COMMENT ON COLUMN ledger.why IS 'Việc làm thay đổi, xem WHY trong shared/src/ledger.ts';
COMMENT ON COLUMN ledger.other_id IS 'Người ở đầu bên kia: người gửi, người nhận hoặc đối thủ';
COMMENT ON COLUMN ledger.command_id IS 'Lệnh người chơi đã bấm. Trống là máy chủ tự làm. Nhiều dòng cùng mã là cùng một lần bấm';
COMMENT ON COLUMN ledger.up IS 'Tổng tài nguyên và vật liệu tăng, quy ra điểm';
COMMENT ON COLUMN ledger.down IS 'Tổng tài nguyên và vật liệu giảm, quy ra điểm';
COMMENT ON COLUMN ledger.changes IS 'Từng món tăng (số dương) hay giảm (số âm), ví dụ {"go": -100, "linh:giao:1": 20}';
COMMENT ON COLUMN ledger.remains IS 'Số còn lại ngay sau dòng này. Lính, tướng, Ngọc Triều và phút rút ngắn phải khớp từng dòng, tài nguyên thì tự tăng giữa hai dòng';
COMMENT ON COLUMN ledger.detail IS 'Nội dung lệnh, hoặc điều cần biết thêm';

-- Đọc bằng mắt: có tên người, số trước khi đổi, và phần tự tăng từ dòng trước.
CREATE VIEW ledger_easy AS
SELECT l.id, l.at AT TIME ZONE 'Asia/Ho_Chi_Minh' AS gio_viet_nam, a.name AS nguoi_choi, l.why AS viec, b.name AS ben_kia, l.changes AS tang_giam, l.remains AS con_lai, l.up AS diem_tang, l.down AS diem_giam, l.detail AS chi_tiet, l.command_id AS ma_lenh, l.player_id
FROM ledger AS l JOIN accounts AS a ON a.id = l.player_id LEFT JOIN accounts AS b ON b.id = l.other_id;

CREATE TABLE player_days (
  day date NOT NULL,
  player_id uuid NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
  up jsonb NOT NULL, down jsonb NOT NULL,
  soldiers_up integer NOT NULL, soldiers_down integer NOT NULL,
  commands integer NOT NULL, refused integer NOT NULL, broken integer NOT NULL,
  half_hours text NOT NULL,
  PRIMARY KEY (player_id, day)
);
COMMENT ON TABLE player_days IS 'Tổng kết mỗi ngày của từng người, theo ngày Việt Nam. Giữ cả mùa.';
COMMENT ON COLUMN player_days.up IS 'Điểm tài nguyên tăng trong ngày, chia theo từng việc';
COMMENT ON COLUMN player_days.half_hours IS '48 ký tự, mỗi ký tự là một nửa giờ từ 0 giờ: 1 là có bấm lệnh';
COMMENT ON COLUMN player_days.refused IS 'Số lệnh máy chủ từ chối';
COMMENT ON COLUMN player_days.broken IS 'Số tin sai dạng hoặc gửi dồn quá nhanh';

CREATE TABLE economy_days (
  day date NOT NULL, why text NOT NULL, item text NOT NULL,
  up double precision NOT NULL, down double precision NOT NULL,
  PRIMARY KEY (day, why, item)
);
COMMENT ON TABLE economy_days IS 'Cả máy chủ: mỗi ngày, mỗi việc làm mỗi món tăng và giảm tổng cộng bao nhiêu. Giữ cả mùa.';

CREATE TABLE wealth_days (
  day date PRIMARY KEY,
  players integer NOT NULL, active integer NOT NULL, commands integer NOT NULL,
  held jsonb NOT NULL, median double precision NOT NULL, top_share double precision NOT NULL
);
COMMENT ON TABLE wealth_days IS 'Cả máy chủ đang giữ bao nhiêu, chụp lần cuối trong ngày.';

CREATE TABLE suspicions (
  id uuid PRIMARY KEY,
  player_id uuid NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
  other_id uuid REFERENCES accounts (id) ON DELETE CASCADE,
  kind text NOT NULL, level smallint NOT NULL, facts jsonb NOT NULL,
  first_at timestamptz NOT NULL, last_at timestamptz NOT NULL, times integer NOT NULL,
  closed_at timestamptz, closed_by text, note text NOT NULL DEFAULT ''
);
CREATE INDEX suspicions_player ON suspicions (player_id, last_at DESC);
CREATE UNIQUE INDEX suspicions_open ON suspicions (player_id, kind, other_id) NULLS NOT DISTINCT WHERE closed_at IS NULL;
COMMENT ON TABLE suspicions IS 'Dấu hiệu bất thường do máy dò, chờ người xem. Máy không tự phạt ai.';
COMMENT ON COLUMN suspicions.kind IS 'Xem SUSPICIONS trong shared/src/ledger.ts';
COMMENT ON COLUMN suspicions.facts IS 'Các con số làm bằng chứng';

-- Không lưu địa chỉ mạng. Chỉ lưu mã băm có khóa bí mật riêng của máy chủ này, đủ để biết hai người có chung mạng không.
CREATE TABLE network_key (id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1), secret text NOT NULL);
INSERT INTO network_key (secret) VALUES (gen_random_uuid()::text || gen_random_uuid()::text);
CREATE TABLE player_networks (
  player_id uuid NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
  network text NOT NULL,
  first_at timestamptz NOT NULL DEFAULT now(), last_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (player_id, network)
);
CREATE INDEX player_networks_network ON player_networks (network);
COMMENT ON TABLE player_networks IS 'Mỗi người từng vào game từ những mạng nào. Mạng ghi bằng mã băm, không tra ngược ra địa chỉ được. Giữ 30 ngày.';

-- Down Migration
DROP TABLE player_networks, network_key, suspicions, wealth_days, economy_days, player_days;
DROP VIEW ledger_easy;
DROP TABLE ledger;
