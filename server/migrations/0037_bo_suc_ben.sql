-- Up Migration
-- Bỏ sức bền. Giữ lại cột để lùi về bản cũ được, máy chủ không còn đọc hay ghi nữa.
-- Mặc định là mức đầy của bản cũ, để trại lập sau bản này vẫn đánh được nếu phải lùi.
ALTER TABLE camps ALTER COLUMN stamina SET DEFAULT 240;

-- Down Migration
ALTER TABLE camps ALTER COLUMN stamina DROP DEFAULT;
