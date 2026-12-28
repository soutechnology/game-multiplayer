/** Màn hình thấp hơn chừng này là điện thoại cầm ngang. Cùng con số với điều kiện trong ngang.css. */
export const LOW = 520;
/** Thẻ nằm giữa màn hình nên bản đồ đẩy chỗ cần xem sang trái thẻ. Trả về bề rộng phải chừa, màn dọc hẹp thì 0. */
export const cardAside = (): number => (innerHeight <= LOW && innerWidth > innerHeight ? 420 : innerWidth >= 900 ? Math.min(760, innerWidth - 360) : 0);

/**
 * Máy chủ đã mở cho app điện thoại chưa, đặt bằng PHONE_PLAY=app. Máy chủ ghi vào thẻ html, xem server/src/page.ts.
 * Chưa mở thì cả app lẫn trình duyệt điện thoại đều chưa vào chơi được. Mở rồi thì trên điện thoại chỉ chơi bằng app.
 */
export const phoneAppOpen = (): boolean => import.meta.env.DEV || document.documentElement.dataset.dienThoai === "app";
/** App tự thêm đoạn này vào tên trình duyệt, xem dien-thoai/capacitor.config.json. */
export const isApp = (agent: string): boolean => agent.includes("TrieuRutApp/");
/** touchOnly: điện thoại hoặc máy tính bảng. Laptop có màn cảm ứng vẫn có chuột nên không tính. */
export const mayPlay = (agent: string, touchOnly: boolean, appOpen: boolean): boolean => (isApp(agent) ? appOpen : !touchOnly);
export const phoneBlocked = (): boolean => !mayPlay(navigator.userAgent, matchMedia("(hover: none) and (pointer: coarse)").matches, phoneAppOpen());
/** Nói với người mở bằng điện thoại khi họ chưa vào chơi được. */
export const phoneWords = (): string => (phoneAppOpen()
  ? "Trên điện thoại, bạn chơi bằng app Kỷ Nguyên Bá Chủ. Bản web chỉ dành cho máy tính, cùng một tài khoản nên trại vẫn như cũ."
  : "Hiện game mở trên máy tính. Bản điện thoại sẽ mở sau.");
