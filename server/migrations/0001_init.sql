-- Up Migration
CREATE TABLE accounts (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  name text NOT NULL,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX accounts_name_key ON accounts (lower(name));

CREATE TABLE sessions (
  token_hash bytea PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES accounts ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE INDEX sessions_account_id_idx ON sessions (account_id);

-- Mỗi dòng là một vành đất. Mở vùng đất mới là thêm dòng, không sửa dòng cũ.
CREATE TABLE lands (
  id integer PRIMARY KEY,
  seed integer NOT NULL,
  inner_radius integer NOT NULL,
  outer_radius integer NOT NULL CHECK (outer_radius > inner_radius),
  opened_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE players (
  id uuid PRIMARY KEY REFERENCES accounts ON DELETE CASCADE,
  faction text NOT NULL,
  camp_x integer NOT NULL,
  camp_y integer NOT NULL,
  UNIQUE (camp_x, camp_y)
);

CREATE TABLE units (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  player_id uuid NOT NULL REFERENCES players ON DELETE CASCADE,
  kind text NOT NULL,
  x double precision NOT NULL,
  y double precision NOT NULL,
  -- NULL khi đứng yên. Giờ đi và giờ đến nằm trong cùng một giá trị nên không bao giờ lệch nhau.
  march jsonb
);
CREATE INDEX units_player_id_idx ON units (player_id);

-- Phần đã khám phá: mỗi dòng 32 × 32 khối mây, 1 bit một khối.
CREATE TABLE explored (
  player_id uuid NOT NULL REFERENCES players ON DELETE CASCADE,
  bx integer NOT NULL,
  by integer NOT NULL,
  bits bytea NOT NULL,
  PRIMARY KEY (player_id, bx, by)
);

-- Lệnh đã xử lý, để gửi trùng cũng chỉ tính một lần.
CREATE TABLE commands (
  player_id uuid NOT NULL REFERENCES players ON DELETE CASCADE,
  id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (player_id, id)
);
CREATE INDEX commands_created_at_idx ON commands (created_at);

-- Down Migration
DROP TABLE commands, explored, units, players, lands, sessions, accounts;
