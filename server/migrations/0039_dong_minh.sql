-- Up Migration
-- Khối đồng minh: các liên minh cùng một mã khối là đồng minh. bloc_leave_at: lúc rời khối sau khi đã báo trước.
alter table alliances add column bloc text, add column bloc_leave_at timestamptz;
create table alliance_offers (
  from_id uuid not null references alliances(id) on delete cascade,
  to_id uuid not null references alliances(id) on delete cascade,
  primary key (from_id, to_id)
);
