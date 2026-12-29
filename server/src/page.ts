/** Ghi vào trang đầu việc app điện thoại đã mở chưa, để trang biết ngay lúc tải mà không phải hỏi thêm. Client đọc ở client/src/screen.ts. */
export const frontPage = (html: string, phonePlay: boolean): string => (phonePlay ? html.replace("<html ", '<html data-dien-thoai="app" ') : html);

/**
 * App điện thoại chỉ vào chơi được khi đã mở (PHONE_PLAY=app), cùng luật với client/src/screen.ts. Trình duyệt thì luôn vào được.
 * Dựa vào tên trình duyệt nên chỉ chặn người dùng thường, không chặn được ai cố giả.
 */
export const phoneRefused = (agent: string, appOpen: boolean): boolean => agent.includes("TrieuRutApp/") && !appOpen;
