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

-- Down Migration
DROP TABLE rank_winners, rank_weeks;
