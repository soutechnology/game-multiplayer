"use client";

import { useState } from "react";
import { DISASTER, DISASTERS, FACTIONS, FACTION_NAME, HOME_SCHEDULE, SEASON_WEEKS, SPIRAL, type Disaster, type Faction, type Setting } from "@game/shared";
import { SaveBar } from "./SaveBar.tsx";
import { typed } from "./words.ts";

type Spiral = Setting<"vong_xoay">;
/** Ô phần trăm lưu thành số từ 0 đến 1. */
const share = (n: number) => String(Math.round(n * 1_000) / 10);
const texts = (s: Spiral) => ({
  hoi_luong: String(s.hoi.luong), hoi_khoe: String(s.hoi.khoe), hai_qua_tay: String(s.hai_qua_tay), nai: String(s.nai),
  giup_luong: String(s.giup.luong), giup_khoe: String(s.giup.khoe), doi_luong: String(s.doi.luong), doi_khoe: String(s.doi.khoe),
  lay: String(s.lay), om: share(s.om), giam_phong: share(s.giam_phong), doan: String(s.doan), cuop: share(s.cuop),
});
const hits = (s: Spiral) => Object.fromEntries(DISASTERS.map((d) => [d, { luong: String(s.trung[d].luong), khoe: String(s.trung[d].khoe) }])) as Record<Disaster, { luong: string; khoe: string }>;
const WEEKS = Array.from({ length: SEASON_WEEKS - 1 }, (_, i) => i + 2);

/** Vòng xoáy thiên tai, đói, dịch, loạn: mức hồi, mức trừ, đoàn chạy đói và lịch riêng của từng phe. */
export function SpiralForm({ version, value, week }: { version: number; value: Spiral; week: number }) {
  const [on, setOn] = useState(value.bat);
  const [text, setText] = useState(texts(value));
  const [hit, setHit] = useState(hits(value));
  const [homes, setHomes] = useState(value.lich_nha);
  const draft: Spiral = {
    bat: on, hoi: { luong: typed(text.hoi_luong), khoe: typed(text.hoi_khoe) }, hai_qua_tay: typed(text.hai_qua_tay), nai: typed(text.nai),
    giup: { luong: typed(text.giup_luong), khoe: typed(text.giup_khoe) }, doi: { luong: typed(text.doi_luong), khoe: typed(text.doi_khoe) },
    lay: typed(text.lay), om: typed(text.om) / 100, giam_phong: typed(text.giam_phong) / 100, doan: typed(text.doan), cuop: typed(text.cuop) / 100,
    trung: Object.fromEntries(DISASTERS.map((d) => [d, { luong: typed(hit[d].luong), khoe: typed(hit[d].khoe) }])) as Spiral["trung"], lich_nha: homes,
  };
  const field = (key: keyof typeof text, label: string, max: number, hint: string) => (
    <label>{label}
      <input type="number" min={0} max={max} step="any" value={text[key]} onChange={(e) => setText({ ...text, [key]: e.target.value })} />
      <small className="muted">{hint}</small>
    </label>
  );
  /** Giá trị mỗi ô lịch là "loại:cấp", trống là tuần đó yên. */
  const plan = (faction: Faction, tuan: number, chosen: string) => {
    const [loai, cap] = chosen.split(":") as [Disaster, string];
    const others = homes[faction].filter((r) => r.tuan !== tuan);
    setHomes({ ...homes, [faction]: chosen ? [...others, { tuan, loai, cap: Number(cap) }].sort((a, b) => a.tuan - b.tuan) : others });
  };
  return (
    <>
      <section className="panel pad">
      <label className="switch"><input type="checkbox" role="switch" checked={on} onChange={(e) => setOn(e.target.checked)} />Bật đói, dịch và loạn</label>
      <p className="muted">Tắt thì vùng nhà của năm phe lại chung một lịch thiên tai.</p>
      <details><summary>Điểm cộng mỗi ngày</summary>
      <div className="amounts">
        {field("hoi_luong", "Lương tự hồi", 20, "Điểm mỗi ngày")}
        {field("hoi_khoe", "Sức khỏe tự hồi", 20, "Chỉ khi vùng không đói")}
        {field("giup_luong", "Người chơi chở lương, tối đa", 20, "Điểm mỗi ngày của cả vùng")}
        {field("giup_khoe", "Người chơi đưa thuốc, tối đa", 20, "Điểm mỗi ngày của cả vùng")}
        {field("nai", "Có đàn Nai Rêu", 20, "Lương thêm mỗi ngày")}
        {field("doi_luong", "Vùng đói bớt miệng ăn", 20, "Lương thêm mỗi ngày khi đang đỏ")}
      </div>
      </details>
      <details><summary>Điểm trừ mỗi ngày</summary>
      <div className="amounts">
        {field("hai_qua_tay", "Hái và săn quá tay", 20, "Lương mất tối đa mỗi ngày")}
        {field("doi_khoe", "Đói sinh bệnh", 20, "Sức khỏe mất mỗi ngày khi đang đói")}
        {field("lay", "Lây từ mỗi vùng bên có dịch", 20, "Sức khỏe mất mỗi ngày")}
        {field("om", "Lính ốm trong vùng dịch (%)", 20, "Mỗi ngày, tính vào trần thiệt hại tuần")}
      </div>
      </details>
      <details><summary>Đoàn chạy đói</summary>
      <div className="amounts">
        {field("doan", "Số đoàn rời mỗi vùng đói", 6, "Mỗi ngày")}
        {field("cuop", "Không ai giúp thì thành cướp (%)", 100, "Số còn lại nhập vào vùng mới")}
      </div>
      </details>
      <details><summary>Thiên tai làm vùng mất bao nhiêu</summary>
      <div className="scroll"><table>
        <thead><tr><th>Ở cấp 2</th>{DISASTERS.map((d) => <th key={d}>{DISASTER[d].name}</th>)}</tr></thead>
        <tbody>
          {(["luong", "khoe"] as const).map((gauge) => (
            <tr key={gauge}>
              <td>{gauge === "luong" ? "Lương" : "Sức khỏe"}</td>
              {DISASTERS.map((d) => <td key={d}><input type="number" min={0} max={100} step="any" aria-label={`${DISASTER[d].name} trừ ${gauge === "luong" ? "lương" : "sức khỏe"}`} value={hit[d][gauge]} onChange={(e) => setHit({ ...hit, [d]: { ...hit[d], [gauge]: e.target.value } })} /></td>)}
            </tr>
          ))}
        </tbody>
      </table></div>
      <div className="amounts">{field("giam_phong", "Cả vùng cùng phòng thì đỡ (%)", 100, "Một nửa số trại phòng thì đỡ một nửa mức này")}</div>
      </details>
      <details><summary>Lịch riêng của năm vùng nhà</summary>
      <div className="scroll"><table className="season-table">
        <thead><tr><th>Tuần</th>{FACTIONS.map((f) => <th key={f}>{FACTION_NAME[f]}</th>)}</tr></thead>
        <tbody>
          {WEEKS.map((w) => (
            <tr key={w} className={w === week ? "now" : ""}>
              <td>{w}{w === week && " (tuần này)"}</td>
              {FACTIONS.map((f) => {
                const row = homes[f].find((r) => r.tuan === w);
                return (
                  <td key={f}>
                    <select aria-label={`${FACTION_NAME[f]} tuần ${w}`} value={row ? `${row.loai}:${row.cap}` : ""} onChange={(e) => plan(f, w, e.target.value)}>
                      <option value="">Yên</option>
                      {DISASTERS.flatMap((d) => [1, 2, 3].map((cap) => <option key={`${d}${cap}`} value={`${d}:${cap}`}>{DISASTER[d].name} {cap}</option>))}
                    </select>
                  </td>
                );
              })}
            </tr>
          ))}
          <tr><td><b>Tổng cấp</b></td>{FACTIONS.map((f) => <td key={f}><b>{homes[f].reduce((sum, r) => sum + r.cap, 0)}</b></td>)}</tr>
        </tbody>
      </table></div>
      <p className="muted">Giữ tổng cấp của năm phe bằng nhau cho công bằng. Vùng giữa vẫn theo lịch ở mục Thiên tai, và một nửa số vùng bị muộn hơn một tuần nếu tuần đó còn trống.</p>
      <div className="buttons"><button type="button" onClick={() => setHomes(HOME_SCHEDULE)}>Điền lịch theo kịch bản mùa 1</button></div>
      </details>
      </section>
      <SaveBar name="vong_xoay" version={version} value={value} draft={draft} />
    </>
  );
}
