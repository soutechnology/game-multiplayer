-- Up Migration
-- lore: trại ở vùng nào từ lúc nào và kho đặc sản. leaders: tướng, mảnh tướng. Dòng còn trống được máy chủ điền khi nạp trại.
ALTER TABLE camps
  ADD COLUMN lore jsonb NOT NULL DEFAULT '{}',
  ADD COLUMN leaders jsonb NOT NULL DEFAULT '{}';

-- Down Migration
ALTER TABLE camps DROP COLUMN lore, DROP COLUMN leaders;
