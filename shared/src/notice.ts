/** Chuông báo của trang quản trị. */

export const NOTICE_KINDS = ["he_thong", "qua_tai", "bao_mat", "dang_nhap", "quan_tri"] as const;
export type NoticeKind = (typeof NOTICE_KINDS)[number];
export const NOTICE_NAME: Record<NoticeKind, string> = { he_thong: "Hệ thống", qua_tai: "Quá tải", bao_mat: "Bảo mật", dang_nhap: "Đăng nhập", quan_tri: "Quản trị làm" };
/** level như dấu hiệu gian lận: 1 để biết, 2 nên xem, 3 xem ngay. to: trang mở ra khi bấm vào. */
export interface Notice { id: string; kind: NoticeKind; level: 1 | 2 | 3; at: number; title: string; detail: string; to: string | null }
/** unread: số chuyện mới hơn lần cuối quản trị viên này mở chuông. */
export interface Notices { unread: number; seenAt: number; rows: Notice[] }
