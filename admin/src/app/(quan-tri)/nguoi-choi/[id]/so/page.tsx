import type { Metadata } from "next";
import Link from "next/link";
import { GOODS, ITEM_GROUPS, LEFT_NAME, LEVEL_NAME, SUSPICIONS, WATCH, groupOf, itemName, spikesOf, whyName, type Dossier, type Item, type ItemGroup, type Left, type LedgerLine, type LedgerPage, type Level, type PlayerDay, type PlayerDetail, type SuspicionLine, type Why } from "@game/shared";
import { CloseForm } from "../../../dieu-tra/SignForms.tsx";
import { Icon } from "../../../../../lib/Icon.tsx";
import { Sign } from "../../../../../lib/Sign.tsx";
import { load } from "../../../../../lib/api.ts";
import { ago, num, when } from "../../../../../lib/format.ts";

export const metadata: Metadata = { title: "Sổ của cải" };

const GROUPS = Object.keys(ITEM_GROUPS) as ItemGroup[];
/** Tài nguyên đứng trước, theo đúng thứ tự trong game. */
const orderOf = (item: string) => { const i = (GOODS as readonly string[]).indexOf(item); return i < 0 ? GOODS.length : i; };
const dayName = (day: string) => day.slice(5).split("-").reverse().join("/");
const signed = (n: number) => `${n > 0 ? "+" : "−"}${num(Math.abs(n))}`;
const sum = (sums: Partial<Record<Why, number>>) => Object.values(sums).reduce((n, v) => n + v, 0);
const most = (sums: Partial<Record<Why, number>>) => (Object.entries(sums) as [Why, number][]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([why, n]) => `${whyName(why).toLowerCase()} ${num(n)}`).join(", ");

function Changes({ line, group }: { line: LedgerLine; group: ItemGroup | undefined }) {
  const items = (Object.entries(line.changes) as [Item, number][]).filter(([item]) => !group || groupOf(item) === group).sort((a, b) => orderOf(a[0]) - orderOf(b[0]));
  const soldiers = items.some(([item]) => item.startsWith("linh:"));
  return (
    <ul className="changes">
      {items.map(([item, by]) => <li key={item}><b data-up={by > 0 || undefined}>{signed(by)}</b> {itemName(item)}{item in LEFT_NAME && <span className="muted">, còn {num(line.left[item as keyof Left])}</span>}</li>)}
      {soldiers && <li className="muted">Tổng còn {num(line.left.linh)} lính</li>}
    </ul>
  );
}

const worstOf = (signs: SuspicionLine[]) => Math.max(0, ...signs.map((s) => s.level)) as 0 | Level;
/** Số dòng đáng ngờ hiện sẵn, còn lại gập xuống. */
const FIRST = 5;

/** Sổ dạng bảng. Dòng đáng ngờ có vạch màu theo mức nặng nhẹ và tên dấu hiệu, dòng thường để màu nhạt. */
function Book({ lines, group, open, named = true }: { lines: LedgerLine[]; group?: ItemGroup | undefined; open: SuspicionLine[]; named?: boolean }) {
  return (
    <table className="book">
      <thead><tr><th>Lúc</th><th>Vì việc gì</th><th>Tăng giảm</th></tr></thead>
      <tbody>
        {lines.map((l) => (
          <tr key={l.id} data-level={worstOf(open.filter((s) => l.odd.includes(s.kind))) || undefined}>
            <td className="time muted">{when(l.at)}</td>
            <td><b>{whyName(l.why)}</b>{l.other && <span className="muted"> với <Link href={`/nguoi-choi/${l.other.id}/so`}>{l.other.name}</Link></span>}{named && l.odd.map((kind) => <span key={kind} className="tag">{SUSPICIONS[kind].name}</span>)}</td>
            <td><Changes line={l} group={group} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Mỗi ngày một cột. Ngày cao vọt hay chơi gần suốt ngày đêm thì tô đỏ và nói rõ. */
function Days({ days }: { days: PlayerDay[] }) {
  const all = days.toReversed();
  const gained = all.map((d) => sum(d.up));
  const top = Math.max(1, ...gained);
  const spikes = new Map(spikesOf(gained).map((s) => [s.at, s]));
  const why = (d: PlayerDay, i: number) => [spikes.has(i) && `được gấp ${num(gained[i]! / spikes.get(i)!.usual)} lần ngày thường`, d.halfHours >= WATCH.halfHours && `bấm lệnh suốt ${(d.halfHours / 2).toLocaleString("vi-VN")} giờ`].filter(Boolean).join(", ");
  const odd = all.flatMap((d, i) => { const text = why(d, i); return text ? [{ day: d.day, text }] : []; });
  return (
    <section className="panel">
      <header><h2>Mỗi ngày được thêm bao nhiêu</h2><span className="muted">Mọi tài nguyên quy ra điểm</span></header>
      {odd.length > 0 ? <p className="verdict" data-level="2">{odd.map((o) => `Ngày ${dayName(o.day)} ${o.text}.`).join(" ")}</p> : <p className="calm">Không ngày nào cao vọt lên.</p>}
      <ol className="bars" style={{ gridTemplateColumns: `repeat(${all.length}, minmax(44px, 1fr))` }}>
        {all.map((d, i) => (
          <li key={d.day} tabIndex={0} data-odd={Boolean(why(d, i)) || undefined}>
            <span className="tip"><b>{dayName(d.day)}</b>Được thêm {num(gained[i]!)} điểm<br />Nhiều nhất từ {most(d.up) || "không có"}<br />{num(d.commands)} lệnh, chơi {(d.halfHours / 2).toLocaleString("vi-VN")} giờ</span>
            <span className="pair"><i style={{ height: `${(gained[i]! / top) * 100}%` }} /></span>
            <small>{dayName(d.day)}</small>
          </li>
        ))}
      </ol>
      <details className="inner">
        <summary>Xem bảng số từng ngày</summary>
        <div className="scroll">
          <table>
            <thead><tr><th>Ngày</th><th className="n">Được thêm</th><th className="n">Đã dùng</th><th className="n">Lính thêm</th><th className="n">Lính mất</th><th className="n">Số lệnh</th><th className="n">Số giờ có chơi</th><th>Được nhiều nhất từ</th></tr></thead>
            <tbody>{days.map((d) => <tr key={d.day}><td className="time">{dayName(d.day)}</td><td className="n">{num(sum(d.up))}</td><td className="n">{num(sum(d.down))}</td><td className="n">{num(d.soldiersUp)}</td><td className="n">{num(d.soldiersDown)}</td><td className="n">{num(d.commands)}</td><td className="n">{(d.halfHours / 2).toLocaleString("vi-VN")}</td><td>{most(d.up) || "không có"}</td></tr>)}</tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

export default async function Page({ params, searchParams }: PageProps<"/nguoi-choi/[id]/so">) {
  const [{ id }, { nhom, truoc }] = await Promise.all([params, searchParams]);
  const group = GROUPS.find((g) => g === nhom);
  const before = typeof truoc === "string" && /^\d+$/.test(truoc) ? truoc : null;
  const path = (next: { nhom?: ItemGroup | undefined; truoc?: string }) => `?${new URLSearchParams({ ...(next.nhom && { nhom: next.nhom }), ...(next.truoc && { truoc: next.truoc }) })}`;
  const base = `/players/${encodeURIComponent(id)}`;
  const [{ data: p, error }, { data: book, error: bookError }, { data: file }, { data: odd }] = await Promise.all([
    load<PlayerDetail>(base), load<LedgerPage>(`${base}/ledger${path({ nhom: group, ...(before && { truoc: before }) })}`), load<Dossier>(`${base}/dossier`), load<LedgerPage>(`${base}/ledger?la=1`),
  ]);
  if (!p) return <p className="error" role="alert">{error}</p>;
  const here = `/nguoi-choi/${p.id}/so`;
  const open = file?.suspicions.filter((s) => s.closedAt === null) ?? [];
  const others = open.flatMap((s) => (s.playerId !== p.id ? [{ id: s.playerId, name: s.player }] : s.other ? [s.other] : []));
  const worst = worstOf(open);
  // Chỉ có một loại dấu hiệu thì ghi tên một lần ở trên là đủ.
  const named = new Set(odd?.lines.flatMap((l) => l.odd)).size > 1;
  // Đang lọc hay xem trang cũ hơn thì phải mở sẵn. Không có gì lạ thì cũng mở, vì không còn gì khác để xem.
  const unfolded = Boolean(group || before) || open.length === 0;
  return (
    <>
      <Link href={`/nguoi-choi/${p.id}`} className="back"><Icon name="lui" />{p.name}</Link>
      <div className="head">
        <div><h1>Sổ của cải của {p.name}</h1><p className="lead">Chuyện đáng ngờ ở trên, sổ đầy đủ 14 ngày ở dưới.</p></div>
        <a href={`/nguoi-choi/${p.id}/ho-so`} className="button" download={`ho-so ${p.name}.json`}>Tải hồ sơ cho AI đọc</a>
      </div>

      {file && (worst === 0 ? <p className="good">Không thấy gì bất thường ở người này.</p> : (
        <section className="panel suspect" data-level={worst}>
          <header><h2>{num(open.length)} chuyện bất thường<span className="tag" data-level={worst}>{LEVEL_NAME[worst]}</span></h2></header>
          {open.map((s) => <div key={s.id}>{s.playerId !== p.id && <p className="from muted">Từ phía <Link href={`/nguoi-choi/${s.playerId}/so`}>{s.player}</Link></p>}<Sign s={s} /></div>)}
          <footer><CloseForm ids={open.map((s) => s.id)} playerId={p.id} other={others[0] ?? null} inBook /></footer>
        </section>
      ))}

      {odd && odd.lines.length > 0 && (
        <section className="panel">
          <header><h2>{odd.more ? `${num(odd.lines.length)} dòng đáng ngờ mới nhất` : `${num(odd.lines.length)} dòng đáng ngờ trong sổ`}</h2></header>
          <Book lines={odd.lines.slice(0, FIRST)} open={open} named={named} />
          {odd.lines.length > FIRST && <details className="inner"><summary>Xem thêm {num(odd.lines.length - FIRST)} dòng đáng ngờ</summary><Book lines={odd.lines.slice(FIRST)} open={open} named={named} /></details>}
        </section>
      )}

      <details className="panel fold" open={unfolded} key={String(unfolded)}>
        <summary>Sổ đầy đủ <span className="muted">Mọi lần tăng giảm, mới nhất đứng đầu</span></summary>
      <nav className="tabs" aria-label="Lọc sổ">
        <Link href={here} aria-current={group ? undefined : "page"}>Tất cả</Link>
        {GROUPS.map((g) => <Link key={g} href={here + path({ nhom: g })} aria-current={g === group ? "page" : undefined}>{ITEM_GROUPS[g]}</Link>)}
      </nav>
      {bookError && <p className="error" role="alert">{bookError}</p>}
      {book && (book.lines.length === 0 ? <p className="empty">{before ? "Hết sổ rồi." : "Chưa có dòng nào."}</p> : <Book lines={book.lines} group={group} open={open} />)}
      {book && (before || book.more) && <div className="buttons">{before && <Link className="button" href={here + path({ nhom: group })}>Về mới nhất</Link>}{book.more && <Link className="button" href={here + path({ nhom: group, truoc: book.lines.at(-1)!.id })}>Xem dòng cũ hơn</Link>}</div>}
      </details>

      {file && (
        <>
          {file.days.length > 0 && <Days days={file.days} />}
          <div className="two even">
            <section className="panel">
              <header><h2>Đưa và nhận của ai</h2></header>
              {file.partners.length === 0 ? <p className="empty">Chưa nhận hay đưa gì cho ai trong 14 ngày.</p> : (
                <table>
                  <thead><tr><th>Người</th><th className="n">Đã đưa</th><th className="n">Đã nhận</th></tr></thead>
                  <tbody>{file.partners.map((o) => <tr key={o.id}><td><Link href={`/nguoi-choi/${o.id}/so`}>{o.name}</Link>{o.sameNetwork && <span className="tag">Chung mạng</span>}</td><td className="n">{num(o.given)}</td><td className="n">{num(o.got)}</td></tr>)}</tbody>
                </table>
              )}
            </section>
            <section className="panel">
              <header><h2>Tài khoản chung mạng</h2></header>
              {file.neighbours.length === 0 ? <p className="empty">Không thấy tài khoản nào khác vào từ cùng mạng.</p> : <ul className="rows">{file.neighbours.map((n) => <li key={n.id}><Link href={`/nguoi-choi/${n.id}/so`}><span className="what"><b>{n.name}</b></span><time>{ago(n.lastAt)}</time></Link></li>)}</ul>}
              <p className="muted note">Người một nhà hoặc quán net cũng chung mạng, nên chỉ một điều này chưa nói lên gian lận.</p>
            </section>
          </div>
        </>
      )}
    </>
  );
}
