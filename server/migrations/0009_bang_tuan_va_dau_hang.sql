-- Up Migration
-- Mốc đầu tuần của từng người trên bảng tăng trưởng.
CREATE TABLE rank_weeks (
  player_id uuid PRIMARY KEY REFERENCES players ON DELETE CASCADE,
  week integer NOT NULL,
  -- Lực chiến cao nhất từng đạt, tính tới đầu tuần và tính tới lúc này.
  base double precision NOT NULL,
  peak double precision NOT NULL,
  -- Nhóm cấp nhà, cố định từ đầu tuần. NULL khi chưa đủ cấp hoặc chưa đủ ngày tuổi.
  bracket integer
);

-- Ba người đứng đầu mỗi bảng khi chốt tuần. Danh hiệu lấy từ dòng hạng 1 của tuần vừa chốt.
CREATE TABLE rank_winners (
  week integer NOT NULL,
  board text NOT NULL,
  bracket integer NOT NULL,
  place integer NOT NULL,
  player_id uuid NOT NULL REFERENCES players ON DELETE CASCADE,
  score double precision NOT NULL,
  PRIMARY KEY (week, board, bracket, place)
);

-- Hiệp định đầu hàng của người được ở lại: mỗi ngày nộp cống cho những người đã đánh, hai bên không đánh nhau tới lúc hết hạn.
CREATE TABLE tributes (
  id uuid PRIMARY KEY,
  player_id uuid NOT NULL REFERENCES players ON DELETE CASCADE,
  alliance_id uuid NOT NULL REFERENCES alliances ON DELETE CASCADE,
  takers jsonb NOT NULL,
  paid integer NOT NULL DEFAULT 0,
  next_at timestamptz NOT NULL
);

-- Đường đi của đoàn hàng, để hiện trên bản đồ và để phe thứ ba chặn được. NULL là đoàn đã lên đường từ trước bản này.
ALTER TABLE convoys ADD COLUMN march jsonb, ADD COLUMN robbed boolean NOT NULL DEFAULT false;
ALTER TABLE trades ADD COLUMN route text NOT NULL DEFAULT 'thang';

-- Down Migration
ALTER TABLE trades DROP COLUMN route;
ALTER TABLE convoys DROP COLUMN march, DROP COLUMN robbed;
DROP TABLE tributes;
DROP TABLE rank_winners, rank_weeks;
