/** Ghi vào trang đầu việc app điện thoại đã mở chưa, để trang biết ngay lúc tải mà không phải hỏi thêm. Client đọc ở client/src/screen.ts. */
export const frontPage = (html: string, phonePlay: boolean): string => (phonePlay ? html.replace("<html ", '<html data-dien-thoai="app" ') : html);
