/** App điện thoại mở chính trang này và tự báo tên trong user agent, ví dụ "TrieuRutApp/1". */
export const isApp = (): boolean => navigator.userAgent.includes("TrieuRutApp/");
/**
 * Trên điện thoại chỉ chơi bằng app. Để false tới khi người chơi cài được app,
 * nếu không người đang chơi trên trình duyệt điện thoại sẽ mất đường vào.
 */
const PHONE_WEB_CLOSED = false;
/** Điện thoại hoặc máy tính bảng đang mở bằng trình duyệt thường. Laptop có màn cảm ứng vẫn có chuột nên không tính. */
export const phoneBlocked = (): boolean => PHONE_WEB_CLOSED && !isApp() && matchMedia("(hover: none) and (pointer: coarse)").matches;
