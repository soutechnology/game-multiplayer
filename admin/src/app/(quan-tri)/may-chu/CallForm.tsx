"use client";

import { useState, useTransition } from "react";
import { DISASTER, DISASTERS, NATURE, type Disaster } from "@game/shared";
import { changeSetting } from "../../../lib/actions.ts";

/** Gọi thử một đợt thiên tai ngay bây giờ, để xem trước mà không phải chờ tới thứ Tư. */
export function CallForm({ version }: { version: number }) {
  const [kind, setKind] = useState<Disaster>("lu_tuyet_tan");
  const [level, setLevel] = useState(1);
  const [sure, setSure] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const call = () => start(async () => {
    const result = await changeSetting({ key: "goi_thien_tai", base: version, value: { luc: Date.now(), loai: kind, cap: level }, note: "" }).catch(() => ({ error: "Mất kết nối. Tải lại trang để xem đã gọi chưa." }));
    setFailed(result?.error ?? null);
    setSure(false);
  });
  return (
    <section className="card apply">
      <h2>Gọi thử một đợt thiên tai</h2>
      <p className="muted">Còi báo kêu ngay, {NATURE.callNotice} phút sau thiên tai ập tới và kéo dài {NATURE.callLasts} phút, trên cả bản đồ và kèm bão biển. Đây là thiên tai thật: ai không phòng sẽ mất tài nguyên, kể cả người mới.</p>
      <div className="amounts">
        <label>Loại
          <select value={kind} onChange={(e) => setKind(e.target.value as Disaster)}>{DISASTERS.map((d) => <option key={d} value={d}>{DISASTER[d].name}</option>)}</select>
        </label>
        <label>Cấp
          <select value={level} onChange={(e) => setLevel(Number(e.target.value))}>{[1, 2, 3].map((n) => <option key={n} value={n}>Cấp {n}</option>)}</select>
        </label>
      </div>
      <label className="check"><input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} />Tôi hiểu mọi người chơi đều bị ảnh hưởng</label>
      {failed && <p className="error" role="alert">{failed}</p>}
      <div className="buttons"><button className="primary" disabled={!sure || pending} onClick={call}>{pending ? "Đang gọi…" : `Gọi ${DISASTER[kind].name} cấp ${level}`}</button></div>
    </section>
  );
}
