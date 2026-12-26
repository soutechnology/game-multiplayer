-- Up Migration
-- Doanh trại dựng ngoài bản đồ, nơi đạo quân về ăn, nghỉ và chữa thương khi đi xa.
CREATE TABLE outposts (
  id uuid PRIMARY KEY,
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  x integer NOT NULL,
  y integer NOT NULL,
  ready_at timestamptz NOT NULL,
  UNIQUE (x, y)
);
CREATE INDEX outposts_player ON outposts (player_id);
-- Mọi trận nhanh gấp đôi. Bộ chỉ số quản trị viên đã lưu có ghi số giây mỗi nhịp, nên cũng phải rút theo, kể cả bản cũ để quay lại không bị chậm.
UPDATE tunings SET body = jsonb_set(body, '{time}', (
  SELECT jsonb_object_agg(kind, jsonb_build_object(
    'beat', greatest(0.2, (t->>'beat')::numeric / 2), 'min', (t->>'min')::numeric / 2, 'max', greatest(1, (t->>'max')::numeric / 2)))
  FROM jsonb_each(body->'time') AS e(kind, t)
)) WHERE jsonb_typeof(body->'time') = 'object' AND body->'time' <> '{}'::jsonb;

-- Down Migration
DROP TABLE outposts;
UPDATE tunings SET body = jsonb_set(body, '{time}', (
  SELECT jsonb_object_agg(kind, jsonb_build_object(
    'beat', least(60, (t->>'beat')::numeric * 2), 'min', least(600, (t->>'min')::numeric * 2), 'max', least(600, (t->>'max')::numeric * 2)))
  FROM jsonb_each(body->'time') AS e(kind, t)
)) WHERE jsonb_typeof(body->'time') = 'object' AND body->'time' <> '{}'::jsonb;
