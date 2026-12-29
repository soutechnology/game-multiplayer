-- Up Migration
-- Bến Chở Quân: mỗi người một bến, dựng ngoài trại, có máu riêng. Thuyền chở quân nằm trong bảng units.
create table wharves (
  id uuid primary key,
  player_id uuid not null unique references players(id) on delete cascade,
  x integer not null,
  y integer not null,
  ready_at timestamptz not null,
  hp double precision not null,
  max_hp double precision not null
);

-- Down Migration
drop table wharves;
