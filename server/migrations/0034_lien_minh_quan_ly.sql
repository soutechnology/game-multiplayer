-- Up Migration
-- Hồ sơ liên minh và cống hiến của từng thành viên.
ALTER TABLE alliances
  ADD COLUMN emblem integer NOT NULL DEFAULT 0,
  ADD COLUMN intro text NOT NULL DEFAULT '',
  ADD COLUMN notice text NOT NULL DEFAULT '',
  ADD COLUMN min_marks integer NOT NULL DEFAULT 0;
ALTER TABLE alliance_members
  ADD COLUMN helped integer NOT NULL DEFAULT 0,
  ADD COLUMN week integer NOT NULL DEFAULT 0,
  ADD COLUMN week_given double precision NOT NULL DEFAULT 0,
  ADD COLUMN week_helped integer NOT NULL DEFAULT 0;

-- Down Migration
UPDATE alliance_members SET rank = 'thanh_vien' WHERE rank IN ('r2', 'r3');
ALTER TABLE alliance_members DROP COLUMN helped, DROP COLUMN week, DROP COLUMN week_given, DROP COLUMN week_helped;
ALTER TABLE alliances DROP COLUMN emblem, DROP COLUMN intro, DROP COLUMN notice, DROP COLUMN min_marks;
