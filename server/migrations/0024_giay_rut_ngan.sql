-- Up Migration
-- Rút ngắn chỉ trừ đúng số giây còn lại của việc, nên kho phút rút ngắn giữ được phần lẻ.
ALTER TABLE camps ALTER COLUMN speedup_minutes TYPE double precision;
