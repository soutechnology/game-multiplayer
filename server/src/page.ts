/** Ghi vào trang đầu việc app điện thoại đã mở chưa, để trang biết ngay lúc tải mà không phải hỏi thêm. Client đọc ở client/src/screen.ts. */
export const frontPage = (html: string, phonePlay: boolean): string => (phonePlay ? html.replace("<html ", '<html data-dien-thoai="app" ') : html);

/**
 * Chặn điện thoại ngay ở máy chủ, cùng luật với client/src/screen.ts: trình duyệt điện thoại không vào chơi được,
 * app điện thoại chỉ vào được khi đã mở (PHONE_PLAY=app). Dựa vào tên trình duyệt nên chỉ chặn người dùng thường, không chặn được ai cố giả.
 */
export const phoneRefused = (agent: string, appOpen: boolean): boolean =>
  agent.includes("TrieuRutApp/") ? !appOpen : /Android|iPhone|iPad|iPod|Windows Phone|Mobi/i.test(agent);
