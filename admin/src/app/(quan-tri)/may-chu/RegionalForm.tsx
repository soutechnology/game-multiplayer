"use client";

import { useState } from "react";
import { MAX_SETTING_DAYS, type Setting } from "@game/shared";
import { SaveBar } from "./SaveBar.tsx";
import { opensIn } from "./words.ts";

const PLAN_DAY = 8;

export function RegionalForm({ age, version, value }: { age: number; version: number; value: Setting<"ngay_quan_vung"> }) {
  const [text, setText] = useState(String(value.ngay));
  const day = text.trim() === "" ? NaN : Number(text);
  const closing = age >= value.ngay - 1 && age < day - 1;

  return (
    <section className="card apply">
      <h2>Ngày học quân vùng</h2>
      <p className="muted">Trước ngày này chưa ai học được quân riêng của từng vùng. Ngày 1 là học được ngay từ đầu.</p>
      <div className="amounts">
        <label>Học từ ngày
          <input type="number" min={1} max={MAX_SETTING_DAYS} value={text} onChange={(e) => setText(e.target.value)} />
          <small className="muted">{opensIn(day, age, "Đang học được")}</small>
        </label>
      </div>
      <div className="buttons"><button type="button" onClick={() => setText(String(PLAN_DAY))}>Điền theo kịch bản mùa 1</button></div>
      <SaveBar name="ngay_quan_vung" version={version} value={value} draft={{ ngay: day }}
        warning={closing ? "Quân vùng đang học được sẽ khóa lại tới ngày mới. Ai đã học hoặc đang học thì vẫn giữ." : null} />
    </section>
  );
}
