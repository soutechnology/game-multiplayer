"use client";

import { useState } from "react";
import { MAX_AID_FEE, MAX_AID_TRIPS, MAX_MARKS, type Setting } from "@game/shared";
import { SaveBar } from "./SaveBar.tsx";
import { typed } from "./words.ts";

export function AidForm({ version, value }: { version: number; value: Setting<"vien_tro"> }) {
  const [trips, setTrips] = useState(String(value.trips));
  const [fee, setFee] = useState(String(Math.round(value.fee * 1_000) / 10));
  const [marks, setMarks] = useState(String(value.marks));
  const draft = { trips: typed(trips), fee: typed(fee) / 100, marks: typed(marks) };

  return (
    <section className="card apply">
      <h2>Viện trợ đồng minh</h2>
      <p className="muted">Giới hạn này để chặn nick phụ nuôi nick chính. Một chuyến là số tài nguyên một đạo quân mang về được, tính theo Bậc Trại của người nhận.</p>
      <div className="amounts">
        <label>Mỗi ngày nhận tối đa, chuyến
          <input type="number" min={0} max={MAX_AID_TRIPS} step="any" value={trips} onChange={(e) => setTrips(e.target.value)} />
          <small className="muted">{draft.trips === 0 ? "Đang tắt viện trợ" : "Để 0 là tắt viện trợ"}</small>
        </label>
        <label>Hao dọc đường, %
          <input type="number" min={0} max={MAX_AID_FEE * 100} step="any" value={fee} onChange={(e) => setFee(e.target.value)} />
          {draft.fee >= 0 && draft.fee <= MAX_AID_FEE && <small className="muted">Gửi 1.000 thì tới {new Intl.NumberFormat("vi-VN").format(Math.floor(1_000 * (1 - draft.fee)))}</small>}
        </label>
        <label>Bậc Trại mấy mới được gửi
          <input type="number" min={0} max={MAX_MARKS} value={marks} onChange={(e) => setMarks(e.target.value)} />
          <small className="muted">Tính theo Bậc Trại của người gửi</small>
        </label>
      </div>
      <SaveBar name="vien_tro" version={version} value={value} draft={draft} />
    </section>
  );
}
