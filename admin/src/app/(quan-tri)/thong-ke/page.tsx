import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { GOODS, LEFT_NAME, RESOURCES, goodPoints, spikesOf, whyName, type Economy, type Gainer, type Good, type Left, type Why } from "@game/shared";
import { load } from "../../../lib/api.ts";
import { num } from "../../../lib/format.ts";

export const metadata: Metadata = { title: "Thống kê của cải" };

const VIEWS = ["tat_ca", ...RESOURCES, "ngoc", "phut", "linh"] as const;
type View = (typeof VIEWS)[number];
const VIEW_NAME: Record<View, string> = { tat_ca: "Mọi tài nguyên", ...LEFT_NAME, linh: "Lính" };
/** Một việc phải chiếm từ chừng này phần của cả ngày mới đáng báo. */
const WORTH = 0.05;
const MOST = 5;
/** Số việc hiện sẵn, còn lại gập xuống. */
const MAIN = 6;
const SPANS = [7, 14, 30];
const dayName = (day: string) => day.slice(5).split("-").reverse().join("/");

/** Món này tính bao nhiêu trong mục đang xem. Mọi tài nguyên thì quy ra điểm, còn lại đếm số thật. */
function weight(view: View, item: string): number {
  if (view === "tat_ca") return (GOODS as readonly string[]).includes(item) ? goodPoints(item as Good) : 0;
  return view === "linh" ? Number(item.startsWith("linh:")) : Number(item === view);
}

function Reasons({ rows, widest }: { rows: [Why, { up: number; down: number }][]; widest: number }) {
  return (
    <table className="reasons">
      <thead><tr><th>Việc</th><th>Sinh ra</th><th>Mất đi</th></tr></thead>
      <tbody>{rows.map(([why, r]) => <tr key={why}><td>{whyName(why)}</td>{(["up", "down"] as const).map((side) => <td key={side}>{r[side] >= 1 && <><i className={side} style={{ width: `${(r[side] / widest) * 100}%` }} /><span>{num(r[side])}</span></>}</td>)}</tr>)}</tbody>
    </table>
  );
}

export default async function Page({ searchParams }: PageProps<"/thong-ke">) {
  const { mon, ngay } = await searchParams;
  const view = VIEWS.find((v) => v === mon) ?? "tat_ca";
  const span = SPANS.find((s) => String(s) === ngay) ?? 7;
  const path = (v: View, s: number) => `/thong-ke?${new URLSearchParams({ mon: v, ngay: String(s) })}`;
  const { data, error } = await load<Economy>(`/economy?ngay=${span}`);
  if (!data) return <><h1>Thống kê của cải</h1><p className="error" role="alert">{error}</p></>;

  const days = new Map(data.days.map((day) => [day, { up: 0, down: 0 }]));
  const whys = new Map<Why, { up: number; down: number }>();
  const byDay = new Map<Why, number[]>();
  for (const { day, why, item, up, down } of data.rows) {
    const w = weight(view, item);
    if (!w) continue;
    const row = whys.get(why) ?? { up: 0, down: 0 };
    for (const sum of [row, days.get(day)!]) { sum.up += up * w; sum.down += down * w; }
    whys.set(why, row);
    const ups = byDay.get(why) ?? data.days.map(() => 0);
    ups[data.days.indexOf(day)]! += up * w;
    byDay.set(why, ups);
  }
  // Việc nhỏ lẻ có cao vọt cũng không đáng báo, nên chỉ xét việc chiếm phần đáng kể của ngày hôm đó.
  const daily = [...days.values()].map((d) => d.up);
  const odd = [...byDay].flatMap(([why, ups]) => spikesOf(ups).filter(({ at, value }) => value > daily[at]! * WORTH).map((spike) => ({ why, ...spike }))).sort((a, b) => b.at - a.at || b.value - a.value);
  const shown = await Promise.all(odd.slice(0, MOST).map(async (o) => ({ ...o, by: (await load<Gainer[]>(`/economy/gainers?${new URLSearchParams({ ngay: data.days[o.at]!, viec: o.why })}`)).data ?? [] })));
  const oddDays = new Set(odd.map((o) => o.at));
  const top = Math.max(1, ...[...days.values()].flatMap((d) => [d.up, d.down]));
  const reasons = [...whys].filter(([, r]) => r.up >= 1 || r.down >= 1).sort((a, b) => b[1].up + b[1].down - a[1].up - a[1].down);
  const widest = Math.max(1, ...reasons.flatMap(([, r]) => [r.up, r.down]));
  const unit = view === "tat_ca" ? "điểm" : VIEW_NAME[view].toLowerCase();
  const today = data.wealth.at(-1);
  return (
    <>
      <div className="head">
        <div><h1>Thống kê của cải</h1><p className="lead">Tài nguyên và lính cả máy chủ sinh ra từ đâu, mất vào đâu. Chỗ bỗng tăng vọt được báo trên cùng.</p></div>
        <nav className="tabs" aria-label="Khoảng thời gian">{SPANS.map((s) => <Link key={s} href={path(view, s)} aria-current={s === span ? "page" : undefined}>{s} ngày</Link>)}</nav>
      </div>
      <nav className="tabs" aria-label="Xem món nào">{VIEWS.map((v) => <Link key={v} href={path(v, span)} aria-current={v === view ? "page" : undefined}>{VIEW_NAME[v]}</Link>)}</nav>

      {odd.length === 0 ? <p className="good">Không có gì tăng vọt trong {span} ngày này.</p> : (
        <section className="panel">
          <header><h2>{num(odd.length)} chỗ tăng vọt</h2><span className="muted">So với ngày thường</span></header>
          <ul className="alerts">
            {shown.map((o) => (
              <li key={`${o.why}${o.at}`} data-level="2"><span className="tag" data-level="2">Nên xem</span><div><b>“{whyName(o.why)}” ngày {dayName(data.days[o.at]!)} gấp {num(o.value / o.usual)} lần ngày thường</b><span>Sinh ra {num(o.value)} {unit}, ngày thường khoảng {num(o.usual)}. Hôm đó có sự kiện hay phát quà thì là bình thường.</span>{o.by.length > 0 && <span>Được nhiều nhất: {o.by.map((g, i) => <Fragment key={g.id}>{i > 0 && ", "}<Link href={`/nguoi-choi/${g.id}/so`}>{g.name}</Link></Fragment>)}</span>}</div></li>
            ))}
          </ul>
        </section>
      )}

      <section className="panel">
        <header><h2>Từng ngày</h2><p className="legend"><span className="up">Sinh ra</span><span className="down">Mất đi</span></p></header>
        <ol className="bars" style={{ gridTemplateColumns: `repeat(${span}, minmax(${span > 14 ? 26 : 44}px, 1fr))` }}>
          {[...days].map(([day, d], i) => (
            <li key={day} tabIndex={0} data-odd={oddDays.has(i) || undefined}>
              <span className="tip"><b>{dayName(day)}</b>Sinh ra {num(d.up)} {unit}<br />Mất đi {num(d.down)} {unit}</span>
              <span className="pair"><i className="up" style={{ height: `${(d.up / top) * 100}%` }} /><i className="down" style={{ height: `${(d.down / top) * 100}%` }} /></span>
              <small>{dayName(day)}</small>
            </li>
          ))}
        </ol>
      </section>

      <section className="panel">
        <header><h2>Vì việc gì, trong {span} ngày</h2><span className="muted">{view === "tat_ca" ? "Mọi loại quy ra điểm cho dễ so" : `Đếm số ${unit}`}</span></header>
        {reasons.length === 0 ? <p className="empty">Chưa có gì trong khoảng này.</p> : (
          <>
            <Reasons rows={reasons.slice(0, MAIN)} widest={widest} />
            {reasons.length > MAIN && <details className="inner"><summary>{num(reasons.length - MAIN)} việc nhỏ hơn</summary><Reasons rows={reasons.slice(MAIN)} widest={widest} /></details>}
          </>
        )}
      </section>

      {today && (
        <section className="panel">
          <header><h2>Cả máy chủ đang giữ</h2><span className="muted">{num(today.active)} người có chơi hôm nay, {num(today.commands)} lệnh</span></header>
          <dl className="facts grid">
            {(Object.keys(LEFT_NAME) as (keyof Left)[]).map((key) => <div key={key}><dt>{LEFT_NAME[key]}</dt><dd>{num(today.held[key])}</dd></div>)}
            <div><dt>10% người giàu nhất giữ</dt><dd>{num(today.topShare * 100)}%</dd></div>
          </dl>
        </section>
      )}

      <div className="two even">
        {([["Giàu nhất lúc này", data.richest.map((r) => ({ ...r, n: r.points }))], ["Được nhiều nhất hôm nay", data.fastest.filter((f) => f.gained > 0).map((f) => ({ ...f, n: f.gained }))]] as const).map(([title, people]) => (
          <section className="panel" key={title}>
            <header><h2>{title}</h2><span className="muted">Điểm tài nguyên</span></header>
            {people.length === 0 ? <p className="empty">Chưa có ai.</p> : <ul className="rows">{people.map((r) => <li key={r.id}><Link href={`/nguoi-choi/${r.id}/so`}><span className="what"><b>{r.name}</b></span><span className="end">{num(r.n)}</span></Link></li>)}</ul>}
          </section>
        ))}
      </div>
    </>
  );
}
