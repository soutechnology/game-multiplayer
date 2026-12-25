-- Up Migration
-- Lời đề nghị đổi hàng và hiệp định giao thương. Hàng của bên đề nghị và tiền cọc đã trừ khỏi trại, nằm trong dòng này tới khi xong.
CREATE TABLE trades (
  id uuid PRIMARY KEY,
  from_id uuid NOT NULL REFERENCES players ON DELETE CASCADE,
  -- NULL khi treo ở chợ mà chưa ai nhận.
  to_id uuid REFERENCES players ON DELETE CASCADE,
  give jsonb NOT NULL,
  want jsonb NOT NULL,
  days integer NOT NULL CHECK (days >= 1),
  deposit jsonb NOT NULL,
  stage text NOT NULL,
  -- Số lần đã đổi, và ngày chơi của lần gần nhất.
  sent integer NOT NULL,
  day integer NOT NULL,
  -- Lời đề nghị: lúc hết hạn. Hiệp định: lúc đổi lần kế.
  next_at timestamptz NOT NULL,
  -- Có giá trị khi một bên đã báo trước là sẽ thôi.
  ends_at timestamptz,
  -- Có giá trị khi tới giờ mà một bên thiếu hàng.
  late_at timestamptz
);

CREATE TABLE convoys (
  id uuid PRIMARY KEY,
  from_id uuid NOT NULL REFERENCES players ON DELETE CASCADE,
  to_id uuid NOT NULL REFERENCES players ON DELETE CASCADE,
  bag jsonb NOT NULL,
  arrive_at timestamptz NOT NULL
);

-- Dấu Bội Ước của người hủy ngang hiệp định.
CREATE TABLE trade_marks (
  player_id uuid PRIMARY KEY REFERENCES players ON DELETE CASCADE,
  until timestamptz NOT NULL
);

-- Down Migration
DROP TABLE trade_marks, convoys, trades;
