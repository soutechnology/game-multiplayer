/** Khung, nút và biểu tượng hiện ngay khi vào game. Các biểu tượng khác nhẹ và chỉ tải khi mở tới. */
const IMAGES = [
  ...["khung", "khung_toi", "nut", "nut_phu", "nut_khoa", "thanh", "thanh_nen"].map((n) => `/ui/ui_${n}@2x.webp`),
  ...["luong", "go", "da", "quang", "suc_ben", "toc_do", "thoi_gian", "xay_dung", "ban_do", "nhiem_vu", "kham_pha", "lien_minh", "thu", "diem_trieu", "giao_thuong", "cai_dat", "dong", "nang_cap", "kho_do"].map((n) => `/svg/icon_${n}.svg`),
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
