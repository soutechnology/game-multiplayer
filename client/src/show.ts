/**
 * Số máu, sát thương và lực chiến hiện cho người chơi được phóng to chừng này lần cho đã mắt.
 * Chỉ đổi con số trên màn hình: máy chủ, kết quả trận và số lính giữ nguyên.
 */
export const SHOW = 100;

const whole = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });
export const magnified = (n: number) => whole.format(Math.round(n * SHOW));
