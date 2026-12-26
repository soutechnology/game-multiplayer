import type { Metadata } from "next";
import Link from "next/link";
import { LEVEL_NAME, SUSPICIONS, type Listing, type SuspicionLine } from "@game/shared";
import { OpenTabs } from "../../../lib/OpenTabs.tsx";
import { load } from "../../../lib/api.ts";
import { evidence } from "../../../lib/evidence.ts";
import { ago, num, when } from "../../../lib/format.ts";
import { CloseForm, ScanButton } from "./SignForms.tsx";

export const metadata: Metadata = { title: "Điều tra gian lận" };

export default async function Page({ searchParams }: PageProps<"/dieu-tra">) {
  const closed = (await searchParams).xong === "1";
  const { data, error } = await load<Listing<SuspicionLine>>(`/signs${closed ? "?xong=1" : ""}`);
  return (
    <>
      <div className="head">
        <div>
          <h1>Điều tra gian lận</h1>
          <p className="lead">Máy tự dò 10 phút một lần và chỉ báo lại, không tự phạt ai. Hãy xem sổ của cải của người đó trước khi quyết định.</p>
        </div>
        <ScanButton />
      </div>
      <OpenTabs path="/dieu-tra" closed={closed} />
      {error && <p className="error" role="alert">{error}</p>}
      {data?.rows.length === 0 && <p className="panel empty">{closed ? "Chưa xem dấu hiệu nào." : "Không thấy dấu hiệu bất thường nào."}</p>}
      <ul className="items">
        {data?.rows.map((s) => (
          <li key={s.id} className="panel pad">
            <div>
              <p className="who"><span><Link href={`/nguoi-choi/${s.playerId}/so`}>{s.player}</Link><span className="tag" data-level={s.level}>{LEVEL_NAME[s.level]}</span></span><time className="muted">{ago(s.lastAt)}{s.times > 1 && `, thấy ${num(s.times)} lần`}</time></p>
              <h2>{SUSPICIONS[s.kind].name}</h2>
            </div>
            <p className="quote plain">{evidence(s)}</p>
            <p className="muted">{SUSPICIONS[s.kind].about}</p>
            {s.closedAt ? <p>{s.closedBy} đã xem lúc {when(s.closedAt)}{s.note && `: ${s.note}`}</p> : <CloseForm id={s.id} playerId={s.playerId} other={s.other} />}
          </li>
        ))}
      </ul>
      {data && data.total > data.rows.length && <p className="muted">Đang hiện {num(data.rows.length)} trên {num(data.total)} dấu hiệu.</p>}
    </>
  );
}
