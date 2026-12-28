import { useState, type ReactNode } from "react";
import { Icon } from "./common.tsx";

export interface HubRow {
  key: string;
  icon: Parameters<typeof Icon>[0]["name"];
  title: string;
  note: string;
  open: () => void;
}

const KEY = "khung-viec";

/** Một khung duy nhất cho nhiệm vụ đang làm, việc đang chờ và các lịch sắp tới, xếp dọc thành danh sách. */
export function Hub({ quest, waiting, soon }: { quest: ReactNode; waiting: readonly HubRow[]; soon: readonly HubRow[] }) {
  // Chưa bấm lần nào thì màn rộng mở sẵn, điện thoại gập lại để khỏi che trại.
  const [open, setOpen] = useState(() => {
    const saved = localStorage.getItem(KEY);
    return saved ? saved === "mo" : window.matchMedia("(min-width: 900px) and (min-height: 521px)").matches;
  });
  const [jobs, setJobs] = useState(false);
  const count = soon.length + (waiting.length ? 1 : 0);
  if (!quest && !count) return null;
  const toggle = () => { localStorage.setItem(KEY, open ? "gap" : "mo"); setOpen(!open); };
  const row = ({ key, icon, title, note, open: go }: HubRow) => (
    <button key={key} className="hub-row" onClick={go}><Icon name={icon} size={24} /><span><b>{title}</b><small>{note}</small></span></button>
  );
  return (
    <div className="hub">
      {quest}
      {count > 0 && <button className="hub-head" aria-expanded={open} onClick={toggle}>Đang chờ và sắp tới<b>{count}</b><i aria-hidden="true" /></button>}
      {open && count > 0 && (
        <div className="hub-list">
          {waiting.length > 0 && <button className="hub-row" aria-expanded={jobs} onClick={() => setJobs(!jobs)}><Icon name="thoi_gian" size={24} /><span><b>Đang chờ {waiting.length} việc</b><small>{jobs ? "Bấm để gập lại" : "Bấm để xem"}</small></span></button>}
          {jobs && waiting.length > 0 && <div className="hub-jobs">{waiting.map(row)}</div>}
          {soon.map(row)}
        </div>
      )}
    </div>
  );
}
