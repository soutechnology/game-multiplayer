-- Up Migration
-- Lệnh Dời Trại. Trại đã có từ trước cũng được một cái, như trại mới.
ALTER TABLE camps ADD COLUMN move_orders integer NOT NULL DEFAULT 1;

-- Down Migration
ALTER TABLE camps DROP COLUMN move_orders;
