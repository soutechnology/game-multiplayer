/** App điện thoại mở chính trang này và tự báo tên trong user agent, ví dụ "TrieuRutApp/1". */
export const isApp = (): boolean => /\bTrieuRutApp\//.test(navigator.userAgent);
/** Điện thoại hoặc máy tính bảng đang mở bằng trình duyệt thường. Laptop có màn cảm ứng vẫn có chuột nên không tính. */
export const isPhoneBrowser = (): boolean => !isApp() && matchMedia("(hover: none) and (pointer: coarse)").matches;
