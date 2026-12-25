-- Up Migration
ALTER TABLE players
  ADD COLUMN origin text NOT NULL DEFAULT 'hai_luom',
  ADD COLUMN leader text NOT NULL DEFAULT 'kieu_thanh_moc';

-- Tiến trình trong trại. Số đếm nằm ở cột riêng để trang quản trị truy vấn được, phần có cấu trúc nằm trong jsonb.
CREATE TABLE camps (
  player_id uuid PRIMARY KEY REFERENCES players ON DELETE CASCADE,
  at timestamptz NOT NULL,
  seen_at timestamptz NOT NULL,
  food double precision NOT NULL CHECK (food >= 0),
  wood double precision NOT NULL CHECK (wood >= 0),
  stone double precision NOT NULL CHECK (stone >= 0),
  flint double precision NOT NULL CHECK (flint >= 0),
  people double precision NOT NULL CHECK (people >= 0),
  away integer NOT NULL CHECK (away >= 0),
  stamina double precision NOT NULL,
  speedup_minutes integer NOT NULL CHECK (speedup_minutes >= 0),
  tier integer NOT NULL,
  economy integer NOT NULL,
  buildings jsonb NOT NULL,
  troops jsonb NOT NULL,
  wounded jsonb NOT NULL,
  jobs jsonb NOT NULL,
  stats jsonb NOT NULL,
  claimed jsonb NOT NULL,
  gather jsonb NOT NULL
);

-- Đạo quân giờ chỉ tồn tại khi ở ngoài trại. Đạo của bước 1 chưa có lính nên bỏ đi.
DELETE FROM units WHERE kind = 'army';
ALTER TABLE units ADD COLUMN army jsonb;

-- Bãi và bầy thú sinh ra từ hạt giống của vùng đất. Bảng này chỉ giữ những chỗ đã bị khai thác hoặc đánh bại.
CREATE TABLE sites (
  x integer NOT NULL,
  y integer NOT NULL,
  points integer NOT NULL,
  back_at timestamptz NOT NULL,
  PRIMARY KEY (x, y)
);

CREATE TABLE reports (
  id uuid PRIMARY KEY,
  player_id uuid NOT NULL REFERENCES players ON DELETE CASCADE,
  created_at timestamptz NOT NULL,
  body jsonb NOT NULL
);
CREATE INDEX reports_player_id_idx ON reports (player_id, created_at DESC);

-- Down Migration
DROP TABLE reports, sites, camps;
ALTER TABLE units DROP COLUMN army;
ALTER TABLE players DROP COLUMN origin, DROP COLUMN leader;
