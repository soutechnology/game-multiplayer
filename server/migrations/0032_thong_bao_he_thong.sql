-- Up Migration
-- Thông báo hệ thống của quản trị viên là một dòng chat ở kênh thế giới không có người gửi.
ALTER TABLE chat_lines ALTER COLUMN player_id DROP NOT NULL;

-- Down Migration
DELETE FROM chat_lines WHERE player_id IS NULL;
ALTER TABLE chat_lines ALTER COLUMN player_id SET NOT NULL;
