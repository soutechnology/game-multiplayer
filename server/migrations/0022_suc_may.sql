-- Up Migration
-- Số người trực tuyến và sức máy chủ theo thời gian, cho biểu đồ trong trang quản trị.
CREATE TABLE server_loads (
  at timestamptz PRIMARY KEY,
  online integer NOT NULL,
  cpu real NOT NULL, busy real NOT NULL, ram real NOT NULL, disk real NOT NULL
);
COMMENT ON TABLE server_loads IS 'Cứ 5 phút một dòng, giữ mức cao nhất trong 5 phút đó. Thiếu dòng nào là lúc đó máy chủ tắt. Giữ cả mùa. Các mức là phần từ 0 đến 1.';
COMMENT ON COLUMN server_loads.at IS 'Lúc bắt đầu khoảng 5 phút';
COMMENT ON COLUMN server_loads.online IS 'Số người trực tuyến ở thế giới này. Một người mở nhiều máy vẫn tính là một';
COMMENT ON COLUMN server_loads.cpu IS 'CPU của cả máy, gồm cả cơ sở dữ liệu và mọi thế giới, tính trung bình từng phút';
COMMENT ON COLUMN server_loads.busy IS 'Phần thời gian thế giới này bận tính toán. Mỗi thế giới chỉ dùng được một nhân CPU, nên gần 1 là game chậm dù máy còn nhân rảnh';
COMMENT ON COLUMN server_loads.ram IS 'RAM của cả máy đã dùng, không tính phần hệ điều hành mượn làm bộ nhớ đệm';
COMMENT ON COLUMN server_loads.disk IS 'Ổ đĩa đã dùng';

-- Down Migration
DROP TABLE server_loads;
