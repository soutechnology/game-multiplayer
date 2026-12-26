import Form from "next/form";
import Link from "next/link";
import { FACTION_NAME, type PlayerList } from "@game/shared";
import { load } from "../../lib/api.ts";
import { num, when } from "../../lib/format.ts";

export default async function Page({ searchParams }: PageProps<"/">) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.slice(0, 40) : "";
  const { data, error } = await load<PlayerList>(`/players?q=${encodeURIComponent(query)}`);
  return (
    <>
      <h1>Người chơi</h1>
      <Form action="" className="search">
        <input name="q" type="search" defaultValue={query} maxLength={40} placeholder="Tên trong game, gõ không dấu cũng được" aria-label="Tìm theo tên" />
        <button className="primary">Tìm</button>
      </Form>
      {error && <p className="error" role="alert">{error}</p>}
      {data && (
        <>
          <p className="muted">{num(data.total)} người đã tạo tài khoản, {num(data.online)} người đang chơi.</p>
          {data.players.length === 0 ? <p className="empty">{query ? `Không có ai tên giống “${query}”.` : "Chưa có người chơi nào."}</p> : (
            <div className="scroll">
              <table>
                <thead><tr><th>Tên</th><th>Phe</th><th className="n">Bậc Trại</th><th className="n">Lực chiến</th><th>Lần cuối chơi</th></tr></thead>
                <tbody>
                  {data.players.map((p) => (
                    <tr key={p.id}>
                      <td><Link href={`/nguoi-choi/${p.id}`}>{p.tag && `[${p.tag}] `}{p.name}</Link>{p.locked && <span className="tag">Bị khóa</span>}{p.muted && <span className="tag">Cấm chat</span>}</td>
                      <td>{FACTION_NAME[p.faction]}</td>
                      <td className="n">{p.marks}</td>
                      <td className="n">{num(p.power)}</td>
                      <td>{p.online ? <span className="online">Đang chơi</span> : when(p.seenAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {data.players.length === 50 && <p className="muted">Chỉ hiện 50 người. Gõ tên để tìm người khác.</p>}
        </>
      )}
    </>
  );
}
