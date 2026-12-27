-- Bảng xếp hạng chốt khi hết mùa. days là số ngày của mùa lúc chốt, nên mùa được kéo dài thì chốt lại ở ngày mới.
create table season_boards (
  days integer not null,
  board text not null,
  rows jsonb not null,
  closed_at timestamptz not null default now(),
  primary key (days, board)
);
