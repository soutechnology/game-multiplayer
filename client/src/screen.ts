/** Màn hình thấp hơn chừng này là điện thoại cầm ngang. Cùng con số với điều kiện trong ngang.css. */
export const LOW = 520;
/** Bề rộng mà thẻ bên phải che trên điện thoại cầm ngang, màn hình khác thì 0. */
export const cardAside = (): number => (innerHeight <= LOW && innerWidth > innerHeight ? 340 : 0);

/**
 * Trên điện thoại chỉ chơi bằng app, web dành cho máy tính. Để false tới khi người chơi đã cài được app,
 * nếu không người đang chơi trên trình duyệt điện thoại sẽ mất đường vào.
 */
export const PHONE_WEB_CLOSED = false;
/** App tự thêm đoạn này vào tên trình duyệt, xem dien-thoai/capacitor.config.json. */
export const isApp = (agent: string): boolean => agent.includes("TrieuRutApp/");
/** Điện thoại hoặc máy tính bảng đang mở bằng trình duyệt. Laptop có màn cảm ứng vẫn có chuột nên không tính. */
export const isPhoneWeb = (agent: string, touchOnly: boolean): boolean => touchOnly && !isApp(agent);
export const phoneBlocked = (): boolean => PHONE_WEB_CLOSED && isPhoneWeb(navigator.userAgent, matchMedia("(hover: none) and (pointer: coarse)").matches);
