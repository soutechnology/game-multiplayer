"use client";

import { useState } from "react";
import { DISASTER, DISASTERS, MAX_SEVERITY, SPRING, ZONES, type SeasonRow, type Setting, type Zone } from "@game/shared";
import { SaveBar } from "./SaveBar.tsx";
import { typed, zoneTitle } from "./words.ts";

type Nature = Setting<"thien_tai">;
const texts = (s: Nature) => ({ muc: String(Math.round(s.muc * 100)), tran_chuyen: String(s.tran_chuyen), tran_linh: String(Math.round(s.tran_linh * 1000) / 10), mien_ngay: String(s.mien_ngay) });

/** Lịch mười tuần, mức độ và trần thiệt hại của thiên tai. */
export function NatureForm({ version, value, week }: { version: number; value: Nature; week: number }) {
  const [on, setOn] = useState(value.bat);
  const [text, setText] = useState(texts(value));
  const [rows, setRows] = useState<SeasonRow[]>(value.lich);
  const draft: Nature = { bat: on, muc: typed(text.muc) / 100, tran_chuyen: typed(text.tran_chuyen), tran_linh: typed(text.tran_linh) / 100, mien_ngay: typed(text.mien_ngay), lich: rows };
  const edit = (i: number, change: Partial<SeasonRow>) => setRows(rows.map((r, at) => (at === i ? { ...r, ...change } : r)));
  const field = (key: keyof typeof text, label: string, max: number, hint: string) => (
    <label>{label}
      <input type="number" min={0} max={max} step="any" value={text[key]} onChange={(e) => setText({ ...text, [key]: e.target.value })} />
      <small className="muted">{hint}</small>
    </label>
  );
  return (
    <section className="card apply">
      <h2>Thiên tai</h2>
      <p className="muted">Mỗi tuần tối đa một đợt, ập tới từ 6 giờ sáng tới 6 giờ chiều thứ Tư, còi báo lúc 8 giờ tối thứ Ba. Còi đã kêu rồi thì đợt đó giữ nguyên, đổi lịch chỉ có tác dụng từ đợt sau. Tắt thì đợt đang chờ cũng thôi.</p>
      <label className="check"><input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} />Bật thiên tai theo lịch</label>
      <div className="amounts">
        {field("muc", "Mức độ (%)", MAX_SEVERITY * 100, "100 là như kịch bản, 50 là nhẹ một nửa")}
        {field("tran_chuyen", "Mất tối đa mỗi tuần (chuyến)", 50, "Gồm hàng hỏng và tiền sửa nhà")}
        {field("tran_linh", "Lính chết tối đa mỗi tuần (%)", 20, "Tính trên toàn quân của một người")}
        {field("mien_ngay", "Miễn cho người mới (ngày)", 365, "Tính từ lúc họ lập trại")}
      </div>
      <div className="scroll"><table className="season-table">
        <thead><tr><th>Tuần</th><th>Thiên tai</th>{ZONES.map((z) => <th key={z}>{zoneTitle(z)}</th>)}<th>Bão biển</th></tr></thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className={i + 1 === week ? "now" : ""}>
              <td>{i + 1}{i + 1 === week && " (tuần này)"}</td>
              <td>
                <select aria-label={`Thiên tai tuần ${i + 1}`} value={row.loai ?? ""} onChange={(e) => edit(i, { loai: (e.target.value || null) as SeasonRow["loai"] })}>
                  <option value="">Yên lành</option><option value="dien_tap">Chỉ diễn tập</option>
                  {DISASTERS.map((d) => <option key={d} value={d}>{DISASTER[d].name}</option>)}
                </select>
              </td>
              {ZONES.map((z: Zone) => (
                <td key={z}>
                  <select aria-label={`Cấp ở ${zoneTitle(z)} tuần ${i + 1}`} value={row.cap[z]} disabled={row.loai === null || row.loai === "dien_tap"} onChange={(e) => edit(i, { cap: { ...row.cap, [z]: Number(e.target.value) } })}>
                    <option value={0}>Không</option>{[1, 2, 3].map((n) => <option key={n} value={n}>Cấp {n}</option>)}
                  </select>
                </td>
              ))}
              <td><input type="checkbox" aria-label={`Bão biển tuần ${i + 1}`} checked={row.bao_bien} onChange={(e) => edit(i, { bao_bien: e.target.checked })} /></td>
            </tr>
          ))}
        </tbody>
      </table></div>
      <p className="muted">Hết tuần 10 mà chưa sang mùa mới thì lịch chạy lại từ tuần 2.</p>
      <div className="buttons"><button type="button" onClick={() => setRows(SPRING)}>Điền lịch theo kịch bản mùa 1</button></div>
      <SaveBar name="thien_tai" version={version} value={value} draft={draft} />
    </section>
  );
}
