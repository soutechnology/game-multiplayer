-- Up Migration
-- Trại nổi: doanh trại dựng trên mặt nước, chỉ thuyền tới được.
ALTER TABLE outposts ADD COLUMN sea boolean NOT NULL DEFAULT false;

-- Down Migration
ALTER TABLE outposts DROP COLUMN sea;
