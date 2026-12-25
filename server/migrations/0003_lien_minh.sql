-- Up Migration
ALTER TABLE players ADD COLUMN moved_at timestamptz;

CREATE TABLE alliances (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  tag text NOT NULL,
  color integer NOT NULL,
  faction text NOT NULL,
  open boolean NOT NULL,
  treasury jsonb NOT NULL,
  levels jsonb NOT NULL,
  study jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX alliances_name_key ON alliances (lower(name));
CREATE UNIQUE INDEX alliances_tag_key ON alliances (lower(tag));

-- Khóa chính là người chơi, nên không ai ở hai liên minh cùng lúc.
CREATE TABLE alliance_members (
  player_id uuid PRIMARY KEY REFERENCES players ON DELETE CASCADE,
  alliance_id uuid NOT NULL REFERENCES alliances ON DELETE CASCADE,
  rank text NOT NULL,
  given double precision NOT NULL,
  day integer NOT NULL,
  given_today double precision NOT NULL,
  joined_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX alliance_members_alliance_id_idx ON alliance_members (alliance_id);
CREATE UNIQUE INDEX alliance_members_one_chief ON alliance_members (alliance_id) WHERE rank = 'chu';

CREATE TABLE alliance_requests (
  alliance_id uuid NOT NULL REFERENCES alliances ON DELETE CASCADE,
  player_id uuid NOT NULL REFERENCES players ON DELETE CASCADE,
  PRIMARY KEY (alliance_id, player_id)
);

CREATE TABLE flags (
  id uuid PRIMARY KEY,
  alliance_id uuid NOT NULL REFERENCES alliances ON DELETE CASCADE,
  x integer NOT NULL,
  y integer NOT NULL,
  first boolean NOT NULL,
  anchor boolean NOT NULL,
  ready_at timestamptz NOT NULL,
  burn jsonb,
  UNIQUE (x, y)
);

-- Nền cờ vừa bị hạ: chỉ liên minh hạ được mới dựng lại ở đó trong một thời gian.
CREATE TABLE flag_ruins (
  x integer NOT NULL,
  y integer NOT NULL,
  alliance_id uuid NOT NULL REFERENCES alliances ON DELETE CASCADE,
  until timestamptz NOT NULL,
  PRIMARY KEY (x, y)
);

CREATE TABLE alliance_news (
  id uuid PRIMARY KEY,
  alliance_id uuid NOT NULL REFERENCES alliances ON DELETE CASCADE,
  at timestamptz NOT NULL,
  body jsonb NOT NULL
);
CREATE INDEX alliance_news_alliance_id_idx ON alliance_news (alliance_id, at DESC);

-- Tài nguyên gửi cho đồng minh. Trừ của người gửi ngay, cộng cho người nhận khi tới nơi.
CREATE TABLE aid (
  id uuid PRIMARY KEY,
  from_id uuid NOT NULL REFERENCES players ON DELETE CASCADE,
  to_id uuid NOT NULL REFERENCES players ON DELETE CASCADE,
  bag jsonb NOT NULL,
  points double precision NOT NULL,
  day integer NOT NULL,
  arrive_at timestamptz NOT NULL,
  delivered boolean NOT NULL DEFAULT false
);

CREATE TABLE chat_groups (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  owner_id uuid NOT NULL REFERENCES players ON DELETE CASCADE
);
CREATE TABLE chat_group_members (
  group_id uuid NOT NULL REFERENCES chat_groups ON DELETE CASCADE,
  player_id uuid NOT NULL REFERENCES players ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, player_id)
);

-- scope: 'the_gioi', 'lm:<mã liên minh>' hoặc 'nhom:<mã nhóm>'.
CREATE TABLE chat_lines (
  id uuid PRIMARY KEY,
  seq bigint GENERATED ALWAYS AS IDENTITY,
  scope text NOT NULL,
  player_id uuid NOT NULL REFERENCES players ON DELETE CASCADE,
  tag text,
  at timestamptz NOT NULL,
  text text NOT NULL
);
CREATE INDEX chat_lines_scope_idx ON chat_lines (scope, seq DESC);
CREATE INDEX chat_lines_at_idx ON chat_lines (at);

CREATE TABLE chat_blocks (
  player_id uuid NOT NULL REFERENCES players ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES players ON DELETE CASCADE,
  PRIMARY KEY (player_id, blocked_id)
);
-- Chép lại nội dung, vì dòng chat gốc bị xóa sau vài ngày.
CREATE TABLE chat_reports (
  line_id uuid NOT NULL,
  reporter_id uuid NOT NULL REFERENCES players ON DELETE CASCADE,
  player_id uuid NOT NULL REFERENCES players ON DELETE CASCADE,
  text text NOT NULL,
  at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (line_id, reporter_id)
);

-- Down Migration
DROP TABLE chat_reports, chat_blocks, chat_lines, chat_group_members, chat_groups, aid, alliance_news, flag_ruins, flags, alliance_requests, alliance_members, alliances;
ALTER TABLE players DROP COLUMN moved_at;
