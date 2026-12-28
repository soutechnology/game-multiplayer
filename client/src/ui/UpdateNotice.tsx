import { useState, useSyncExternalStore } from "react";
import { update } from "../net.ts";

/**
 * Game có bản mới thì che hết màn hình, chỉ còn nút tải lại, không đóng được. Nằm ngoài Rescue để bản cũ có hỏng vì
 * gặp tin của máy chủ mới thì người chơi vẫn thấy đúng lý do.
 */
export function UpdateNotice() {
  const waiting = useSyncExternalStore(update.subscribe, update.waiting);
  const [loading, setLoading] = useState(false);
  if (!waiting) return null;
  // showModal khóa cả bàn phím lẫn chuột ở phần phía sau. Phím Esc đóng hộp thì mở lại ngay.
  return (
    <dialog
      className="gift-notice" role="alertdialog" aria-label="Game có bản mới"
      ref={(box) => { if (box && !box.open) box.showModal(); }} onCancel={(e) => e.preventDefault()} onClose={(e) => e.currentTarget.showModal()}
    >
      <div>
        <img className="notice-logo" src="/web/ten.webp" alt="Kỷ Nguyên Bá Chủ" width={1200} height={902} />
        <p>Bạn cần tải lại để chơi tiếp. Trại và quân của bạn vẫn nguyên trên máy chủ.</p>
        <button className="primary" autoFocus disabled={loading} onClick={() => { setLoading(true); location.reload(); }}>{loading ? "Đang tải lại…" : "Tải lại game"}</button>
      </div>
    </dialog>
  );
}
