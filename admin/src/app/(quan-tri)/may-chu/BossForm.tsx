"use client";

import { useState, useTransition } from "react";
import { BOSS, BOSSES, BOSS_RULE, type Boss, type Setting } from "@game/shared";
import { changeSetting } from "../../../lib/actions.ts";
import { SaveBar } from "./SaveBar.tsx";
import { typed } from "./words.ts";

/** Giờ mở và máu của các trùm thứ Bảy. */
export function BossForm({ version, value }: { version: number; value: Setting<"trum"> }) {
  const [on, setOn] = useState(value.bat);
  const [hours, setHours] = useState(value.gio.join(", "));
  const [health, setHealth] = useState(String(Math.round(value.mau * 100)));
  const [good, setGood] = useState(String(Math.round(value.ti_le.tot * 1000) / 10));
  const [rare, setRare] = useState(String(Math.round(value.ti_le.quy * 1000) / 10));
  return (
    <>
      <section className="panel pad">
      <label className="switch"><input type="checkbox" role="switch" checked={on} onChange={(e) => setOn(e.target.checked)} />Bật trùm theo lịch</label>
      <div className="amounts">
        <label>Giờ mở trong ngày
          <input value={hours} onChange={(e) => setHours(e.target.value)} />
          <small className="muted">Giờ Việt Nam, cách nhau bằng dấu phẩy. Mỗi người chỉ nhận thưởng một lần trong tuần</small>
        </label>
        <label>Máu trùm (%)
          <input type="number" min={5} max={500} value={health} onChange={(e) => setHealth(e.target.value)} />
          <small className="muted">100 là như kịch bản, máu tự tính theo số người còn chơi</small>
        </label>
        <label>Trang bị rớt ra bậc Tốt (%)
          <input type="number" step="any" min={0} max={100} value={good} onChange={(e) => setGood(e.target.value)} />
          <small className="muted">Phần còn lại sau Tốt và Quý là bậc Thường</small>
        </label>
        <label>Trang bị rớt ra bậc Quý (%)
          <input type="number" step="any" min={0} max={100} value={rare} onChange={(e) => setRare(e.target.value)} />
          <small className="muted">Bốn món liền chưa có Quý thì món thứ năm chắc chắn Quý</small>
        </label>
      </div>
      </section>
      <SaveBar name="trum" version={version} value={value} draft={{ bat: on, gio: hours.split(",").map(typed), mau: typed(health) / 100, ti_le: { tot: typed(good) / 100, quy: typed(rare) / 100 } }} />
    </>
  );
}

/** Gọi thử một trùm ngay bây giờ, để xem trước mà không phải chờ tới thứ Bảy. */
export function BossCallForm({ version }: { version: number }) {
  const [boss, setBoss] = useState<Boss>("tuong_canh_nut");
  const [sure, setSure] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const call = () => start(async () => {
    const result = await changeSetting({ key: "goi_trum", base: version, value: { luc: Date.now(), trum: boss }, note: "" }).catch(() => ({ error: "Mất kết nối. Tải lại trang để xem đã gọi chưa." }));
    setFailed(result?.error ?? null);
    setSure(false);
  });
  return (
    <section className="panel pad">
      <h2>Gọi thử một trùm</h2>
      <p className="muted">Trùm hiện trên bản đồ ngay và mở đánh sau {BOSS_RULE.callNotice} phút, kéo dài tối đa {BOSS_RULE.lasts} phút. Người chơi vẫn nhận thưởng thật, nhưng phe không được cộng Điểm Triều.</p>
      <div className="amounts">
        <label>Trùm
          <select value={boss} onChange={(e) => setBoss(e.target.value as Boss)}>{BOSSES.map((b) => <option key={b} value={b}>{BOSS[b].name}</option>)}</select>
        </label>
      </div>
      <label className="check"><input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} />Tôi hiểu mọi người chơi đều thấy trùm này</label>
      {failed && <p className="error" role="alert">{failed}</p>}
      <div className="buttons"><button className="primary" disabled={!sure || pending} onClick={call}>{pending ? "Đang gọi…" : `Gọi ${BOSS[boss].name}`}</button></div>
    </section>
  );
}
