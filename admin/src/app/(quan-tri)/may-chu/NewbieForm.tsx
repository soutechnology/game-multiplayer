"use client";

import { useState } from "react";
import { MAX_SETTING_DAYS, SETTINGS, newbieDays, type Setting } from "@game/shared";
import { SaveBar } from "./SaveBar.tsx";
import { days, fixedDays } from "./words.ts";

const SAMPLE_AGES = [0, 7, 30, 60, 120];
/** Ô trống là chưa nhập, không phải số 0. */
const typed = (text: string) => (text.trim() === "" ? NaN : Number(text));

export function NewbieForm({ age, version, value }: { age: number; version: number; value: Setting<"bao_ve_nguoi_moi"> }) {
  const fixed = fixedDays(value);
  const [mode, setMode] = useState<"share" | "fixed">(fixed === null ? "share" : "fixed");
  const [share, setShare] = useState(String(fixed === null ? Math.round(value.share * 1_000) / 10 : 50));
  const [min, setMin] = useState(String(fixed === null ? value.minDays : 3));
  const [max, setMax] = useState(fixed === null && value.maxDays !== null ? String(value.maxDays) : "");
  const [straight, setStraight] = useState(String(fixed ?? 7));

  const draft = mode === "fixed" ? { share: 0, minDays: typed(straight), maxDays: typed(straight) }
    : { share: typed(share) / 100, minDays: typed(min), maxDays: max.trim() === "" ? null : Number(max) };
  const good = SETTINGS.bao_ve_nguoi_moi.safeParse(draft).success;
  const cell = (serverDays: number) => (good ? days(newbieDays(serverDays, draft)) : "…");

  return (
    <section className="card apply">
      <h2>Bảo vệ người mới</h2>
      <p className="muted">Trong thời gian này không ai đánh được trại của họ. Tự đi đánh người khác thì mất bảo vệ ngay. Đổi ở đây chỉ tính cho người vào sau.</p>
      <fieldset className="choices">
        <legend>Cách tính</legend>
        <label><input type="radio" name="mode" checked={mode === "share"} onChange={() => setMode("share")} />Theo tuổi máy chủ</label>
        <label><input type="radio" name="mode" checked={mode === "fixed"} onChange={() => setMode("fixed")} />Nhập thẳng số ngày</label>
      </fieldset>
      {mode === "share" ? (
        <div className="amounts">
          <label>Tỷ lệ, %<input type="number" min={0} max={100} step="any" value={share} onChange={(e) => setShare(e.target.value)} /></label>
          <label>Tối thiểu, ngày<input type="number" min={0} max={MAX_SETTING_DAYS} step="any" value={min} onChange={(e) => setMin(e.target.value)} /></label>
          <label>Tối đa, ngày<input type="number" min={0} max={MAX_SETTING_DAYS} step="any" value={max} placeholder="Không có trần" onChange={(e) => setMax(e.target.value)} /></label>
        </div>
      ) : (
        <div className="amounts"><label>Số ngày<input type="number" min={0} max={MAX_SETTING_DAYS} step="any" value={straight} onChange={(e) => setStraight(e.target.value)} /></label></div>
      )}
      <p>Người vào hôm nay được bảo vệ <strong>{cell(age)}</strong>.</p>
      <div className="scroll"><table className="sample">
        <thead><tr><th>Máy chủ đã mở</th>{SAMPLE_AGES.map((n) => <th key={n}>{n === 0 ? "Vừa mở" : days(n)}</th>)}</tr></thead>
        <tbody><tr><th>Được bảo vệ</th>{SAMPLE_AGES.map((n) => <td key={n}>{cell(n)}</td>)}</tr></tbody>
      </table></div>
      <SaveBar name="bao_ve_nguoi_moi" version={version} value={value} draft={draft} />
    </section>
  );
}
