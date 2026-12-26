import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FACTION_NAME, ORIGIN, RESOURCES, RESOURCE_NAME, SUSPICIONS, type Dossier, type PlayerDetail } from "@game/shared";
import { Icon, type IconName } from "../../../../lib/Icon.tsx";
import { load } from "../../../../lib/api.ts";
import { ACT_NAME, ago, giftText, num, until, when } from "../../../../lib/format.ts";
import { ICON } from "../../../../lib/icons.ts";
import { Actions } from "./Actions.tsx";

export const metadata: Metadata = { title: "Người chơi" };

export default async function Page({ params }: PageProps<"/nguoi-choi/[id]">) {
  const { id } = await params;
  const path = `/players/${encodeURIComponent(id)}`;
  const [{ data: p, error }, { data: file }] = await Promise.all([load<PlayerDetail>(path), load<Dossier>(`${path}/dossier`)]);
  const odd = file?.suspicions.filter((s) => s.closedAt === null && s.level > 1) ?? [];
  const back = <Link href="/nguoi-choi" className="back"><Icon name="lui" />Người chơi</Link>;
  if (!p) return <>{back}<p className="error" role="alert">{error}</p></>;
  const history = [
    ...p.gifts.map((g) => ({ id: g.id, at: g.at, admin: g.admin, icon: "tang_qua" as IconName, title: `Tặng ${giftText(g.bag, g.minutes)}`, reason: g.reason })),
    ...p.acts.map((a) => ({ id: a.id, at: a.at, admin: a.admin, icon: "bao_cao" as IconName, title: ACT_NAME[a.act] + (a.act === "khoa" || a.act === "cam_chat" ? `, ${until(a.until)}` : ""), reason: a.reason })),
  ].sort((a, b) => b.at - a.at);
  const facts: [string, string | number][] = [
    ["Phe", FACTION_NAME[p.faction]], ["Liên minh", p.tag ?? "Chưa vào"], ["Xuất thân", ORIGIN[p.origin].name],
    ["Bậc Trại", p.marks], ["Lực chiến", num(p.power)], ["Lính", num(p.soldiers)], ["Dân", num(p.people)],
    ["Mã khôi phục", p.recoverable ? "Đã có" : "Chưa có"],
  ];
  return (
    <>
      {back}
      <div className="head">
        <div>
          <h1>{p.name}</h1>
          <p>{p.online ? <span className="dot">Đang chơi</span> : <span className="muted">Chơi lần cuối {ago(p.seenAt)}</span>}</p>
        </div>
        <Link href={`/nguoi-choi/${p.id}/so`} className="button"><Icon name="dieu_tra" />Xem sổ của cải</Link>
      </div>
      {odd.length > 0 && <div className="penalty"><span><strong>{odd.length} chuyện bất thường chưa xem.</strong> {odd.map((s) => SUSPICIONS[s.kind].name).join(". ")}.</span><Link href={`/nguoi-choi/${p.id}/so`} className="button">Xem ngay</Link></div>}
      <Actions playerId={p.id} name={p.name} penalties={p.penalties} firstId={randomUUID()} />
      <div className="two even">
        <section className="panel">
          <header><h2>Thông tin</h2></header>
          <dl className="facts">{facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
        </section>
        <section className="panel">
          <header><h2>Đang có trong trại</h2></header>
          <dl className="facts">
            {RESOURCES.map((r) => <div key={r}><dt><Image src={ICON[r]} alt="" width={24} height={24} unoptimized />{RESOURCE_NAME[r]}</dt><dd>{num(p.resources[r])}</dd></div>)}
            <div><dt><Image src={ICON.minutes} alt="" width={24} height={24} unoptimized />Phút rút ngắn</dt><dd>{num(p.minutes)}</dd></div>
          </dl>
        </section>
      </div>
      <section className="panel">
        <header><h2>Quà và hình phạt đã nhận</h2></header>
        {history.length === 0 ? <p className="empty">Chưa tặng quà hay phạt người này lần nào.</p> : (
          <ul className="log">
            {history.map((h) => <li key={h.id}><Icon name={h.icon} /><div><b>{h.title}</b><span>{h.reason}</span></div><span className="muted">{h.admin}, {when(h.at)}</span></li>)}
          </ul>
        )}
      </section>
    </>
  );
}
