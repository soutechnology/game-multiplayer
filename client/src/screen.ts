/** Màn hình thấp hơn chừng này là điện thoại cầm ngang. Cùng con số với điều kiện trong ngang.css. */
export const LOW = 520;
/** Thẻ nằm giữa màn hình nên bản đồ đẩy chỗ cần xem sang trái thẻ. Trả về bề rộng phải chừa, màn dọc hẹp thì 0. */
export const cardAside = (): number => (innerHeight <= LOW && innerWidth > innerHeight ? 420 : innerWidth >= 900 ? Math.min(760, innerWidth - 360) : 0);

/**
 * Máy chủ đã mở cho app điện thoại chưa, đặt bằng PHONE_PLAY=app. Máy chủ ghi vào thẻ html, xem server/src/page.ts.
 * Chỉ app phải chờ mở. Trình duyệt, kể cả trên điện thoại, lúc nào cũng vào chơi được, cầm dọc thì bị bảo xoay ngang (ui/Rotate.tsx).
 */
export const phoneAppOpen = (): boolean => import.meta.env.DEV || document.documentElement.dataset.dienThoai === "app";
/** App tự thêm đoạn này vào tên trình duyệt, xem dien-thoai/capacitor.config.json. */
export const isApp = (agent: string): boolean => agent.includes("TrieuRutApp/");
export const mayPlay = (agent: string, appOpen: boolean): boolean => !isApp(agent) || appOpen;
export const phoneBlocked = (): boolean => !mayPlay(navigator.userAgent, phoneAppOpen());
/** Nói với người mở app khi app chưa mở. */
export const phoneWords = (): string => "App điện thoại sẽ mở sau. Trong lúc chờ, bạn chơi bằng trình duyệt, nhớ xoay ngang máy.";
