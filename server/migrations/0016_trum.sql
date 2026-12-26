-- Up Migration
-- Mỗi dòng là một lượt trùm. key: cùng một trùm trong cùng tuần. body: trận đang đánh, hoặc kết quả khi done.
CREATE TABLE bosses (
  id uuid PRIMARY KEY,
  key text NOT NULL,
  opens_at timestamptz NOT NULL,
  done boolean NOT NULL DEFAULT false,
  body jsonb NOT NULL
);
-- Ai đã được báo kết quả của lượt nào. key chỉ có khi lượt đó có thưởng, nên mỗi người nhận thưởng một lần cho mỗi trùm.
CREATE TABLE boss_rewards (
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  boss_id uuid NOT NULL REFERENCES bosses(id) ON DELETE CASCADE,
  key text,
  PRIMARY KEY (player_id, boss_id),
  UNIQUE (player_id, key)
);

-- Down Migration
DROP TABLE boss_rewards;
DROP TABLE bosses;
