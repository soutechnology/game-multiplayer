import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { FACTION_NAME, PLAYER_FILTERS, type PlayerFilter, type PlayerList } from "@game/shared";
import { load } from "../../../lib/api.ts";
import { ago, num } from "../../../lib/format.ts";

export const metadata: Metadata = { title: "Người chơi" };

const FILTER: Record<PlayerFilter, string> = { tat_ca: "Tất cả", dang_choi: "Đang chơi", bi_phat: "Đang bị phạt" };
const NONE: Record<PlayerFilter, string> = { tat_ca: "Chưa có người chơi nào.", dang_choi: "Không có ai đang chơi.", bi_phat: "Không có ai đang bị khóa hay cấm chat." };

export default async function Page({ searchParams }: PageProps<"/nguoi-choi">) {
  const { q, loc } = await searchParams;
  const query = typeof q === "string" ? q.slice(0, 40) : "";
  const filter = PLAYER_FILTERS.find((f) => f === loc) ?? "tat_ca";
  const path = (f: PlayerFilter) => `?${new URLSearchParams({ ...(query && { q: query }), ...(f !== "tat_ca" && { loc: f }) })}`;
  const { data, error } = await load<PlayerList>(`/players${path(filter)}`);
  return (
    <>
      <div className="head">
        <h1>Người chơi</h1>
        <Form action="/nguoi-choi" className="search" key={query}>
          <input name="q" type="search" defaultValue={query} maxLength={40} placeholder="Gõ tên, không dấu cũng được" aria-label="Tìm người chơi theo tên" />
          {filter !== "tat_ca" && <input type="hidden" name="loc" value={filter} />}
          <button className="primary">Tìm</button>
        </Form>
      </div>
      <nav className="tabs" aria-label="Lọc">{PLAYER_FILTERS.map((f) => <Link key={f} href={`/nguoi-choi${path(f)}`} aria-current={f === filter ? "page" : undefined}>{FILTER[f]}</Link>)}</nav>
      {error && <p className="error" role="alert">{error}</p>}
      {data && (
        <section className="panel">
          {data.players.length === 0 ? <p className="empty">{query ? `Không có ai tên giống “${query}”.` : NONE[filter]}</p> : (
            <table className="people">
              <thead><tr><th>Tên</th><th>Phe</th><th className="n">Bậc Trại</th><th className="n">Lực chiến</th><th>Chơi lần cuối</th></tr></thead>
              <tbody>
                {data.players.map((p) => (
                  <tr key={p.id}>
                    <td><Link href={`/nguoi-choi/${p.id}`}>{p.name}</Link>{p.locked && <span className="tag">Bị khóa</span>}{p.muted && <span className="tag">Cấm chat</span>}</td>
                    <td>{FACTION_NAME[p.faction]}{p.tag && `, liên minh ${p.tag}`}</td>
                    <td className="n">{p.marks}</td>
                    <td className="n"><span className="only-phone">Lực chiến </span>{num(p.power)}</td>
                    <td>{p.online ? <span className="dot">Đang chơi</span> : <span className="muted">{ago(p.seenAt)}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
      {data && data.found > data.players.length && <p className="muted">Đang hiện {num(data.players.length)} trên {num(data.found)} người. Gõ tên để tìm người khác.</p>}
    </>
  );
}
