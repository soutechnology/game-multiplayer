import { randomUUID } from "node:crypto";
import Image from "next/image";
import Link from "next/link";
import { FACTION_NAME, ORIGIN, RESOURCES, RESOURCE_NAME, type PlayerDetail } from "@game/shared";
import { GiftTable } from "../../../../lib/GiftTable.tsx";
import { load } from "../../../../lib/api.ts";
import { ACT_NAME, num, until, when } from "../../../../lib/format.ts";
import { ICON } from "../../../../lib/icons.ts";
import { ActForm } from "./ActForm.tsx";
import { GiftForm } from "./GiftForm.tsx";

export default async function Page({ params }: PageProps<"/nguoi-choi/[id]">) {
  const { id } = await params;
  const { data: p, error } = await load<PlayerDetail>(`/players/${encodeURIComponent(id)}`);
  if (!p) return <><p className="error" role="alert">{error}</p><Link href="/">Về danh sách người chơi</Link></>;
  return (
    <>
      <Link href="/">Danh sách người chơi</Link>
      <h1>{p.tag && `[${p.tag}] `}{p.name}</h1>
      <p className="muted">{FACTION_NAME[p.faction]}, {ORIGIN[p.origin].name.toLowerCase()}. {p.online ? <span className="online">Đang chơi</span> : `Chơi lần cuối ${when(p.seenAt)}`}</p>
      <dl className="facts">
        <div><dt>Bậc Trại</dt><dd>{p.marks}</dd></div>
        <div><dt>Lực chiến</dt><dd>{num(p.power)}</dd></div>
        <div><dt>Lính</dt><dd>{num(p.soldiers)}</dd></div>
        <div><dt>Dân</dt><dd>{num(p.people)}</dd></div>
        {RESOURCES.map((r) => <div key={r}><dt><Image src={ICON[r]} alt="" width={20} height={20} unoptimized />{RESOURCE_NAME[r]}</dt><dd>{num(p.resources[r])}</dd></div>)}
        <div><dt><Image src={ICON.minutes} alt="" width={20} height={20} unoptimized />Phút rút ngắn</dt><dd>{num(p.minutes)}</dd></div>
      </dl>
      <ActForm playerId={p.id} name={p.name} penalties={p.penalties} recoverable={p.recoverable} />
      <h2>Đã xử lý người này</h2>
      {p.acts.length === 0 ? <p className="empty">Chưa có việc gì.</p> : (
        <div className="scroll">
          <table>
            <thead><tr><th>Lúc</th><th>Việc</th><th>Lý do</th><th>Người làm</th></tr></thead>
            <tbody>
              {p.acts.map((a) => (
                <tr key={a.id}><td className="time">{when(a.at)}</td><td>{ACT_NAME[a.act]}{(a.act === "khoa" || a.act === "cam_chat") && `, ${until(a.until)}`}</td><td>{a.reason}</td><td>{a.admin}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <GiftForm playerId={p.id} name={p.name} firstId={randomUUID()} />
      <h2>Đã tặng người này</h2>
      <GiftTable gifts={p.gifts} empty="Chưa tặng gì." />
    </>
  );
}
