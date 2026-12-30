import type { ReactNode } from "react";
import "./stageWindow.css";

/** Khung bọc các màn hình riêng (nhà, mục lớn, liên minh, kỹ năng). Trên máy tính chúng thành cửa sổ giữa màn hình, bấm ra ngoài là đóng; trên điện thoại khung này không chiếm chỗ. */
export function StageWindow({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  return <div className="stage-back" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>{children}</div>;
}
