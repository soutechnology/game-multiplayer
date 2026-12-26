import type { Metadata } from "next";
import Link from "next/link";
import { GOODS, ITEM_GROUPS, LEFT_NAME, SUSPICIONS, groupOf, itemName, whyName, type Dossier, type Item, type ItemGroup, type Left, type LedgerLine, type LedgerPage, type PlayerDetail, type Why } from "@game/shared";
import { Icon } from "../../../../../lib/Icon.tsx";
import { load } from "../../../../../lib/api.ts";
import { evidence } from "../../../../../lib/evidence.ts";
import { ago, num, when } from "../../../../../lib/format.ts";

export const metadata: Metadata = { title: "Sổ của cải" };

const GROUPS = Object.keys(ITEM_GROUPS) as ItemGroup[];
/** Tài nguyên đứng trước, theo đúng thứ tự trong game. */
const orderOf = (item: string) => { const i = (GOODS as readonly string[]).indexOf(item); return i < 0 ? GOODS.length : i; };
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

export default async function Page({ params, searchParams }: PageProps<"/nguoi-choi/[id]/so">) {
  const [{ id }, { nhom, truoc }] = await Promise.all([params, searchParams]);
  const group = GROUPS.find((g) => g === nhom);
  const before = typeof truoc === "string" && /^\d+$/.test(truoc) ? truoc : null;
  const path = (next: { nhom?: ItemGroup | undefined; truoc?: string }) => `?${new URLSearchParams({ ...(next.nhom && { nhom: next.nhom }), ...(next.truoc && { truoc: next.truoc }) })}`;
  const base = `/players/${encodeURIComponent(id)}`;
  const [{ data: p, error }, { data: book, error: bookError }, { data: file }] = await Promise.all([
    load<PlayerDetail>(base), load<LedgerPage>(`${base}/ledger${path({ nhom: group, ...(before && { truoc: before }) })}`), load<Dossier>(`${base}/dossier`),
  ]);
  if (!p) return <p className="error" role="alert">{error}</p>;
  const here = `/nguoi-choi/${p.id}/so`;
  const open = file?.suspicions.filter((s) => s.closedAt === null) ?? [];
  return (
    <>
      <Link href={`/nguoi-choi/${p.id}`} className="back"><Icon name="lui" />{p.name}</Link>
      <div className="head">
        <div><h1>Sổ của cải của {p.name}</h1><p className="lead">Mọi lần tài nguyên, lính và tướng tăng giảm trong 14 ngày gần đây, mới nhất đứng đầu.</p></div>
        <a href={`/nguoi-choi/${p.id}/ho-so`} className="button" download={`ho-so ${p.name}.json`}>Tải hồ sơ cho AI đọc</a>
      </div>

      {open.length > 0 && (
        <section className="panel">
          <header><h2>{num(open.length)} dấu hiệu chưa xem</h2><Link href="/dieu-tra">Xử lý</Link></header>
          <ul className="log">{open.map((s) => <li key={s.id}><Icon name="dieu_tra" /><div><b>{SUSPICIONS[s.kind].name}{s.playerId !== p.id && ` (${s.player})`}</b><span>{evidence(s)}</span></div><span className="muted">{ago(s.lastAt)}</span></li>)}</ul>
        </section>
      )}

      <nav className="tabs" aria-label="Lọc sổ">
        <Link href={here} aria-current={group ? undefined : "page"}>Tất cả</Link>
        {GROUPS.map((g) => <Link key={g} href={here + path({ nhom: g })} aria-current={g === group ? "page" : undefined}>{ITEM_GROUPS[g]}</Link>)}
      </nav>
      {bookError && <p className="error" role="alert">{bookError}</p>}
      {book && (
        <section className="panel">
          {book.lines.length === 0 ? <p className="empty">{before ? "Hết sổ rồi." : "Chưa có dòng nào."}</p> : (
            <table className="book">
              <thead><tr><th>Lúc</th><th>Vì việc gì</th><th>Tăng giảm</th></tr></thead>
              <tbody>
                {book.lines.map((l) => (
                  <tr key={l.id}>
                    <td className="time muted">{when(l.at)}</td>
                    <td><b>{whyName(l.why)}</b>{l.other && <span className="muted"> với <Link href={`/nguoi-choi/${l.other.id}/so`}>{l.other.name}</Link></span>}<span className="muted by">{l.commandId ? "Người chơi bấm" : "Máy chủ tự tính"}</span></td>
                    <td><Changes line={l} group={group} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
      {book && (before || book.more) && <div className="buttons">{before && <Link className="button" href={here + path({ nhom: group })}>Về mới nhất</Link>}{book.more && <Link className="button" href={here + path({ nhom: group, truoc: book.lines.at(-1)!.id })}>Xem dòng cũ hơn</Link>}</div>}

      {file && (
        <>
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
          <section className="panel">
            <header><h2>Từng ngày</h2><span className="muted">Tính bằng điểm tài nguyên</span></header>
            {file.days.length === 0 ? <p className="empty">Chưa có ngày nào.</p> : (
              <div className="scroll">
                <table>
                  <thead><tr><th>Ngày</th><th className="n">Được thêm</th><th className="n">Đã dùng</th><th className="n">Lính thêm</th><th className="n">Lính mất</th><th className="n">Số lệnh</th><th className="n">Số giờ có chơi</th><th>Được nhiều nhất từ</th></tr></thead>
                  <tbody>{file.days.map((d) => <tr key={d.day}><td className="time">{d.day.split("-").reverse().join("/")}</td><td className="n">{num(sum(d.up))}</td><td className="n">{num(sum(d.down))}</td><td className="n">{num(d.soldiersUp)}</td><td className="n">{num(d.soldiersDown)}</td><td className="n">{num(d.commands)}</td><td className="n">{(d.halfHours / 2).toLocaleString("vi-VN")}</td><td>{most(d.up) || "không có"}</td></tr>)}</tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
