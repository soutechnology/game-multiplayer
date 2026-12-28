-- Up Migration
-- Quản trị viên tặng được mọi vật phẩm với số lượng tùy ý, nên sổ quà ghi thêm các món và hai cột số được nới.
ALTER TABLE gifts ADD COLUMN items jsonb NOT NULL DEFAULT '{}';
ALTER TABLE gifts ALTER COLUMN minutes TYPE double precision;
ALTER TABLE camps ALTER COLUMN gems TYPE double precision;
ALTER TABLE camps ALTER COLUMN move_orders TYPE double precision;

-- Down Migration
ALTER TABLE camps ALTER COLUMN move_orders TYPE integer;
ALTER TABLE camps ALTER COLUMN gems TYPE integer;
ALTER TABLE gifts ALTER COLUMN minutes TYPE integer;
ALTER TABLE gifts DROP COLUMN items;
