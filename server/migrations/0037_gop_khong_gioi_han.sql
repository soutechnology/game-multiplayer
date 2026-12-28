-- Up Migration
-- Góp kho không còn trần mỗi ngày, nên không cần nhớ hôm nay đã góp bao nhiêu.
ALTER TABLE alliance_members DROP COLUMN day, DROP COLUMN given_today;

-- Down Migration
ALTER TABLE alliance_members ADD COLUMN day integer NOT NULL DEFAULT 0, ADD COLUMN given_today double precision NOT NULL DEFAULT 0;
