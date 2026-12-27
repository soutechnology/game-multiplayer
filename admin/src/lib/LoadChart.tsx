"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import type { LoadPoint, LoadStats } from "@game/shared";
import { num } from "./format.ts";

type Series = { key: "online" | "cpu" | "ram"; name: string };
const PEOPLE: Series[] = [{ key: "online", name: "Người trực tuyến" }];
const POWER: Series[] = [{ key: "cpu", name: "CPU" }, { key: "ram", name: "RAM" }];
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Giờ Việt Nam lệch chừng này so với giờ gốc, để vạch chia rơi đúng giờ tròn và nửa đêm. */
const ZONE = 7 * HOUR;
const hour = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh" });
const date = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", timeZone: "Asia/Ho_Chi_Minh" });
const percent = (part: number) => `${Math.round(part * 100)}%`;

/** Số tròn nhỏ nhất đủ chứa, chia đôi được: 4, 10, 20, 40, 100… */
function roof(top: number): number {
  const unit = 10 ** Math.floor(Math.log10(Math.max(top, 1)));
  return Math.max(4, [1, 2, 4, 6, 10].map((k) => k * unit).find((k) => k >= top)!);
}
/** Vạch chia thời gian, tối đa khoảng tám vạch. */
function ticksOf(from: number, to: number): number[] {
  const gap = [3 * HOUR, DAY, 2 * DAY, 5 * DAY, 10 * DAY].find((g) => (to - from) / g <= 8.5) ?? 10 * DAY;
  const ticks = [];
  for (let at = Math.ceil((from + ZONE) / gap) * gap - ZONE; at <= to; at += gap) ticks.push(at);
  return ticks;
}
/** Các đoạn liền nhau. Chỗ máy chủ tắt thì để hở, không nối bừa. */
function runsOf(points: readonly LoadPoint[], step: number): LoadPoint[][] {
  const runs: LoadPoint[][] = [];
  for (const p of points) {
    const run = runs.at(-1);
    if (run && p.at - run.at(-1)!.at <= step * 1.5) run.push(p);
    else runs.push([p]);
  }
  return runs;
}

/** Số người ở trên, CPU và RAM ở dưới, chung một trục thời gian để nhìn là thấy đông người thì máy nặng tới đâu. */
export function LoadChart({ stats, power = true }: { stats: Pick<LoadStats, "from" | "to" | "step" | "points">; power?: boolean }) {
  const { from, to, step, points } = stats;
  const [at, setAt] = useState<number | null>(null);
  if (points.length < 2) return <p className="empty">Mới bắt đầu ghi. Vài phút nữa sẽ có biểu đồ.</p>;
  const x = (time: number) => Math.min(100, Math.max(0, ((time - from) / (to - from)) * 100));
  const runs = runsOf(points, step);
  const ticks = ticksOf(from, to);
  const spot = at === null ? null : points[Math.min(at, points.length - 1)]!;
  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const time = from + ((e.clientX - box.left) / box.width) * (to - from);
    setAt(points.reduce((best, p, i) => (Math.abs(p.at - time) < Math.abs(points[best]!.at - time) ? i : best), 0));
  };
  const move = (e: KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!by) return;
    e.preventDefault();
    setAt(Math.min(points.length - 1, Math.max(0, (at ?? points.length - 1) + by)));
  };
  const plot = (series: Series[], top: number, text: (n: number) => string) => {
    const y = (n: number) => 100 - (n / top) * 100;
    const line = (run: LoadPoint[], key: Series["key"]) => run.map((p, i) => `${i ? "L" : "M"}${x(p.at).toFixed(2)} ${y(p[key]).toFixed(2)}`).join("");
    return (
      <div className="plot">
        <div className="scale" aria-hidden="true"><span>{text(top)}</span><span>{text(top / 2)}</span><span>0</span></div>
        <div className="canvas" onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setAt(null)}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {[0, 50, 100].map((h) => <path key={h} className="grid-line" d={`M0 ${h}H100`} />)}
            {series.map(({ key }) => runs.map((run) => (
              <g key={`${key}${run[0]!.at}`} data-series={key}>
                {key === "online" && <path className="area" d={`${line(run, key)}L${x(run.at(-1)!.at).toFixed(2)} 100L${x(run[0]!.at).toFixed(2)} 100Z`} />}
                <path className="line" d={run.length > 1 ? line(run, key) : `${line(run, key)}h0.01`} />
              </g>
            )))}
            {spot && <path className="cross" d={`M${x(spot.at)} 0V100`} />}
          </svg>
          {spot && series.map(({ key }) => <i key={key} className="point" data-series={key} style={{ left: `${x(spot.at)}%`, top: `${y(spot[key])}%` }} />)}
        </div>
      </div>
    );
  };
  return (
    <div className="load" tabIndex={0} role="group" aria-label="Biểu đồ theo thời gian. Bấm mũi tên trái phải để xem từng lúc." onKeyDown={move} onBlur={() => setAt(null)}>
      <p className="readout" aria-live="polite">
        {spot ? <><b>{hour.format(spot.at)} ngày {date.format(spot.at)}</b> {num(spot.online)} người{power && `, CPU ${percent(spot.cpu)}, RAM ${percent(spot.ram)}`}</> : <span className="muted">{power ? "Rê chuột hoặc chạm vào biểu đồ để xem từng lúc. Chỗ hở là lúc máy chủ tắt." : "Rê chuột hoặc chạm để xem từng lúc."}</span>}
      </p>
      {power && <h3>Người trực tuyến</h3>}
      {plot(PEOPLE, roof(Math.max(...points.map((p) => p.online))), num)}
      {power && <><h3>Sức máy <span className="legend"><span data-series="cpu">CPU</span><span data-series="ram">RAM</span></span></h3>{plot(POWER, 1, percent)}</>}
      <div className="times" aria-hidden="true">{ticks.map((t) => <span key={t} style={{ left: `${x(t)}%` }}>{to - from > 1.5 * DAY ? date.format(t) : hour.format(t)}</span>)}</div>
    </div>
  );
}
