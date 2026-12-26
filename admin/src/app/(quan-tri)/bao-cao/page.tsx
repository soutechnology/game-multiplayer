import type { Metadata } from "next";
import Link from "next/link";
import type { Listing, ReportLine, Verdict } from "@game/shared";
import { OpenTabs } from "../../../lib/OpenTabs.tsx";
import { load } from "../../../lib/api.ts";
import { ago, num, when } from "../../../lib/format.ts";
import { ReportForm } from "./ReportForm.tsx";

export const metadata: Metadata = { title: "Báo cáo chat" };

const CHANNEL = { the_gioi: "kênh thế giới", lien_minh: "kênh liên minh", nhom: "nhóm riêng" } as const;
const VERDICT: Record<Verdict, string> = { bo_qua: "Bỏ qua", xoa: "Đã xóa dòng", cam_chat: "Đã xóa dòng và cấm chat" };

export default async function Page({ searchParams }: PageProps<"/bao-cao">) {
  const closed = (await searchParams).xong === "1";
  const { data, error } = await load<Listing<ReportLine>>(`/reports${closed ? "?xong=1" : ""}`);
  return (
    <>
      <h1>Báo cáo chat</h1>
      <OpenTabs path="/bao-cao" closed={closed} />
      {error && <p className="error" role="alert">{error}</p>}
      {data?.rows.length === 0 && <p className="panel empty">{closed ? "Chưa xử lý báo cáo nào." : "Không có báo cáo nào đang chờ."}</p>}
      <ul className="items">
        {data?.rows.map((r) => (
          <li key={r.line} className="panel pad">
            <p className="who"><span><Link href={`/nguoi-choi/${r.playerId}`}>{r.player}</Link> nói ở {r.channel ? CHANNEL[r.channel] : "kênh không rõ"}{r.before > 0 && <span className="tag">Từng vi phạm {num(r.before)} lần</span>}</span><time className="muted">{ago(r.at)}</time></p>
            <blockquote className="quote">{r.text}</blockquote>
            <p className="muted">{num(r.reporters.length)} người báo: {r.reporters.join(", ")}</p>
            {r.closed ? <p>{VERDICT[r.closed.verdict]}, bởi {r.closed.admin} lúc {when(r.closed.at)}.</p> : <ReportForm line={r.line} />}
          </li>
        ))}
      </ul>
      {data && data.total > data.rows.length && <p className="muted">Đang hiện {num(data.rows.length)} trên {num(data.total)} báo cáo, mới nhất đứng đầu.</p>}
    </>
  );
}
