-- Up Migration

-- Tiến độ và phần đã nhận của các sự kiện theo mùa.
ALTER TABLE camps ADD COLUMN events jsonb NOT NULL DEFAULT '{}';

-- Down Migration

ALTER TABLE camps DROP COLUMN events;
