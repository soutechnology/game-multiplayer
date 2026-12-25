/** Khung, nút và biểu tượng hiện ngay khi vào game. Các biểu tượng khác nhẹ và chỉ tải khi mở tới. */
const IMAGES = [
  ...["khung", "khung_toi", "nut", "nut_phu", "nut_khoa", "thanh", "thanh_nen"].map((n) => `/ui/ui_${n}@2x.webp`),
  ...__ICONS__.filter((n) => !n.startsWith("vai_") && !n.startsWith("tt_")).map((n) => `/bieu_tuong/${n}.webp`),
];

/** Giữ tham chiếu để trình duyệt không bỏ hình đã giải mã, nhờ vậy cửa sổ mở lần đầu không chớp nền trống. */
const kept: HTMLImageElement[] = [];

export function preloadImages(): void {
  for (const src of IMAGES) {
    const image = new Image();
    image.src = src;
    image.decode().catch(() => undefined);
    kept.push(image);
  }
}
