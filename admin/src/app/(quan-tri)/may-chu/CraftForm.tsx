"use client";

import { useState } from "react";
import { CRAFT, CRAFTS, DEED, DEEDS, DEFAULT_CRAFT_RULES, type Deed, type Setting } from "@game/shared";
import { SaveBar } from "./SaveBar.tsx";
import { typed } from "./words.ts";

type Rules = Setting<"nghe">;
/** Phần trăm viết trong ô nhập, không để lộ sai số của số thực. */
const percent = (n: number) => String(Math.round(n * 1e6) / 1e4);
const texts = (rules: Rules) => ({
  points: Object.fromEntries(DEEDS.map((d) => [d, String(rules.points[d])])) as Record<Deed, string>,
  daily: String(rules.daily), markPoints: percent(rules.markPoints), markCost: percent(rules.markCost),
});

export function CraftForm({ version, value }: { version: number; value: Rules }) {
  const [text, setText] = useState(texts(value));
  const draft: Rules = {
    points: Object.fromEntries(DEEDS.map((d) => [d, typed(text.points[d])])) as Rules["points"],
    daily: typed(text.daily), markPoints: typed(text.markPoints) / 100, markCost: typed(text.markCost) / 100,
  };
  return (
    <section className="card apply">
      <h2>Nghề và Bậc Trại</h2>
      <p className="muted">Người chơi làm việc nào thì nghề đó được điểm, đủ điểm thì trại lên một Bậc Trại. Đổi số ở đây không làm mất cấp nghề hay điểm ai đang có.</p>
      <div className="amounts">
        <label>Điểm tính đủ mỗi nghề mỗi ngày
          <input type="number" min={10} max={10_000} value={text.daily} onChange={(e) => setText({ ...text, daily: e.target.value })} />
          <small className="muted">Chừng ấy điểm nữa tính một nửa, sau đó thôi</small>
        </label>
        <label>Điểm để lên Bậc Trại, %
          <input type="number" min={10} max={1_000} step="any" value={text.markPoints} onChange={(e) => setText({ ...text, markPoints: e.target.value })} />
          <small className="muted">100 là như thiết kế, 50 là nhanh gấp đôi</small>
        </label>
        <label>Tài nguyên để lên Bậc Trại, %
          <input type="number" min={10} max={1_000} step="any" value={text.markCost} onChange={(e) => setText({ ...text, markCost: e.target.value })} />
        </label>
      </div>
      {CRAFTS.map((c) => (
        <details key={c}>
          <summary>Điểm của nghề {CRAFT[c].name}</summary>
          <div className="amounts">
            {DEEDS.filter((d) => DEED[d].craft === c).map((d) => (
              <label key={d}>{DEED[d].name}
                <input type="number" min={0} max={1_000} step="any" value={text.points[d]} onChange={(e) => setText({ ...text, points: { ...text.points, [d]: e.target.value } })} />
              </label>
            ))}
          </div>
        </details>
      ))}
      <div className="buttons"><button type="button" onClick={() => setText(texts(DEFAULT_CRAFT_RULES))}>Điền số mặc định</button></div>
      <SaveBar name="nghe" version={version} value={value} draft={draft} />
    </section>
  );
}
