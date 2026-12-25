-- Up Migration
-- nature: nhà hư, lính ốm, đã phòng đợt nào và thiệt hại trong tuần. Dòng còn trống được máy chủ điền khi nạp trại.
ALTER TABLE camps ADD COLUMN nature jsonb NOT NULL DEFAULT '{}';
-- Mỗi đợt thiên tai đã báo động. Đã báo thì giữ nguyên loại, cấp và giờ, dù sau đó lịch có đổi.
-- called: mã lần bấm gọi thử của quản trị viên, trống khi là đợt theo lịch.
CREATE TABLE disasters (
  strike_at timestamptz PRIMARY KEY,
  called double precision UNIQUE,
  body jsonb NOT NULL
);

-- Down Migration
DROP TABLE disasters;
ALTER TABLE camps DROP COLUMN nature;
