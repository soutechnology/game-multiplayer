"use client";

import { useState } from "react";
import { MAX_SETTING_DAYS, RING, RINGS, type Ring, type Setting } from "@game/shared";
import { SaveBar } from "./SaveBar.tsx";
import { opensIn } from "./words.ts";

const PLAN: Setting<"ngay_mo_vung"> = { bien_vien: 15, day_can: 29, ron_nuoc: 50 };
const typed = (value: Setting<"ngay_mo_vung">) => Object.fromEntries(RINGS.map((r) => [r, String(value[r])])) as Record<Ring, string>;

export function RingForm({ age, version, value }: { age: number; version: number; value: Setting<"ngay_mo_vung"> }) {
  const [text, setText] = useState(typed(value));
  const draft = Object.fromEntries(RINGS.map((r) => [r, text[r].trim() === "" ? NaN : Number(text[r])])) as Setting<"ngay_mo_vung">;
  const opened = (day: number) => age >= day - 1;
  const closing = RINGS.filter((r) => opened(value[r]) && !opened(draft[r])).map((r) => RING[r].name);

  return (
    <section className="card apply">
      <h2>Ngày mở vùng giữa</h2>
      <p className="muted">Trước ngày này không ai đưa quân vào được và chưa thấy mỏ lớn ở đó. Đáy cạn và Rốn Nước nằm dưới biển, tới ngày mở thì nước rút và đất lộ ra. Ngày 1 là mở ngay từ đầu.</p>
      <div className="amounts">
        {RINGS.map((r) => (
          <label key={r}>{RING[r].name}
            <input type="number" min={1} max={MAX_SETTING_DAYS} value={text[r]} onChange={(e) => setText({ ...text, [r]: e.target.value })} />
            <small className="muted">{opensIn(draft[r], age, "Đang mở")}</small>
          </label>
        ))}
      </div>
      <div className="buttons"><button type="button" onClick={() => setText(typed(PLAN))}>Điền theo kịch bản mùa 1</button></div>
      <SaveBar name="ngay_mo_vung" version={version} value={value} draft={draft}
        warning={closing.length > 0 ? `${closing.join(", ")} đang mở sẽ đóng lại. Quân và trại đang ở trong đó không bị mất, nhưng không ai đưa quân tới đó được cho tới ngày mở. Vành nào không có trại hay cờ thì biển dâng lại, thuyền và quân ở đó tự lùi về.` : null} />
    </section>
  );
}
