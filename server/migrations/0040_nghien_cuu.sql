-- Cấp nghiên cứu ở Hang Bí Truyền, và công cùng kỹ năng liên minh. Trại cũ chưa có gì.
ALTER TABLE camps ADD COLUMN tech jsonb NOT NULL DEFAULT '{}', ADD COLUMN oath jsonb;
