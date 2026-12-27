-- Up Migration
-- Lửa Thiêng nhận từ xem quảng cáo, và mỗi lượt xem đã trả thưởng, để mạng quảng cáo báo lại cũng không cộng hai lần.
ALTER TABLE camps ADD COLUMN flames jsonb NOT NULL DEFAULT '{}';
CREATE TABLE ad_views (
  network text NOT NULL,
  tx text NOT NULL,
  player_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  flames integer NOT NULL,
  at timestamptz NOT NULL,
  PRIMARY KEY (network, tx)
);

-- Down Migration
DROP TABLE ad_views;
ALTER TABLE camps DROP COLUMN flames;
