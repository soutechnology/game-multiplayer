import { useState } from "react";
import { Icon } from "./common.tsx";

export interface HubRow {
  key: string;
  icon: Parameters<typeof Icon>[0]["name"];
  title: string;
  note: string;
  open: () => void;
}

/** Gom mọi việc đang chờ vào một chỗ, và nhắc hai lịch lớn của tuần ngay trên màn trại. */
export function Hub({ waiting, soon }: { waiting: readonly HubRow[]; soon: readonly HubRow[] }) {
  const [open, setOpen] = useState(false);
  if (!waiting.length && !soon.length) return null;
  const row = ({ key, icon, title, note, open: go }: HubRow) => (
    <button key={key} className="hub-row" onClick={() => { setOpen(false); go(); }}><Icon name={icon} size={24} /><span><b>{title}</b><small>{note}</small></span></button>
  );
  return (
    <div className="hub">
      <div className="hub-chips">
        {waiting.length > 0 && <button aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="thoi_gian" size={22} />Đang chờ {waiting.length}</button>}
        {soon.map(({ key, icon, title, note, open: go }) => <button key={key} onClick={go} title={`${title} ${note}`} aria-label={`${title} ${note}`}><Icon name={icon} size={22} /><span className="hub-title">{title}</span> {note}</button>)}
      </div>
      {open && waiting.length > 0 && <div className="hub-list">{waiting.map(row)}</div>}
    </div>
  );
}
