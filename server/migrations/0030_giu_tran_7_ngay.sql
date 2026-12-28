-- Up Migration
-- Mọi thứ ghi lại về trận đấu chỉ giữ 7 ngày. Máy chủ tự xóa phần cũ, ở đây chỉ sửa lời ghi chú của bảng.
COMMENT ON TABLE battle_log IS 'Mỗi trận đánh người hoặc đánh thú là một dòng, giữ 7 ngày. Trận trùm nằm ở boss_log. Kết quả tính xong ngay lúc vào trận và không có may rủi, nên chạy lại fight() với số liệu của dòng này và đúng bản tuning phải ra cùng kết quả';
COMMENT ON TABLE battle_ends IS 'Phần kết của từng đạo sau trận, ghi cùng giao dịch với việc trừ quân và trả thưởng. Quá ends_at khá lâu mà trận trong battle_log chưa có dòng ở đây là trận bị kẹt. Giữ 7 ngày';
COMMENT ON TABLE boss_log IS 'Mọi việc trong trận trùm. Đọc theo at rồi seq, vì vài việc được gom lại rồi mới ghi. Máy chủ tắt đột ngột thì mất tối đa vài giây cuối. Giữ 7 ngày. Kết quả chung của lượt nằm ở bảng bosses';
