-- Up Migration
-- x, y là chỗ gốc tính từ hạt giống bản đồ. at_x, at_y là chỗ mỏ đang nằm sau khi cạn rồi mọc ở nơi khác, trống nghĩa là còn ở chỗ gốc.
ALTER TABLE sites ADD COLUMN at_x integer, ADD COLUMN at_y integer, ADD CHECK ((at_x IS NULL) = (at_y IS NULL));
-- Trại đã hết thức ăn liền bao nhiêu giờ, tính từ lần gần nhất có lính về làm dân.
ALTER TABLE camps ADD COLUMN hungry_hours double precision NOT NULL DEFAULT 0;

-- Down Migration
ALTER TABLE camps DROP COLUMN hungry_hours;
ALTER TABLE sites DROP COLUMN at_x, DROP COLUMN at_y;
