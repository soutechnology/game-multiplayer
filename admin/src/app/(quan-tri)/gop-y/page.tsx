import type { Metadata } from "next";
import Link from "next/link";
import { FEEDBACK_NAME, type FeedbackLine, type Listing } from "@game/shared";
import { OpenTabs } from "../../../lib/OpenTabs.tsx";
import { load } from "../../../lib/api.ts";
import { ago, num, when } from "../../../lib/format.ts";
import { ReplyForm } from "./ReplyForm.tsx";

export const metadata: Metadata = { title: "Góp ý và báo lỗi" };

export default async function Page({ searchParams }: PageProps<"/gop-y">) {
  const closed = (await searchParams).xong === "1";
  const { data, error } = await load<Listing<FeedbackLine>>(`/feedback${closed ? "?xong=1" : ""}`);
  return (
    <>
      <h1>Góp ý và báo lỗi</h1>
      <OpenTabs path="/gop-y" closed={closed} />
      {error && <p className="error" role="alert">{error}</p>}
      {data?.rows.length === 0 && <p className="panel empty">{closed ? "Chưa xử lý mục nào." : "Không có mục nào đang chờ."}</p>}
      <ul className="items">
        {data?.rows.map((f) => (
          <li key={f.id} className="panel pad">
            <p className="who"><span><Link href={`/nguoi-choi/${f.playerId}`}>{f.player}</Link><span className={f.kind === "loi" ? "tag" : "tag on"}>{FEEDBACK_NAME[f.kind]}</span></span><time className="muted">{ago(f.at)}</time></p>
            <blockquote className="quote">{f.text}</blockquote>
            {f.device && <p className="muted">Máy đang dùng: {f.device}</p>}
            {f.closed
              ? <p>{f.closed.reply ? `${f.closed.admin} trả lời: ${f.closed.reply}` : `${f.closed.admin} đã đóng, không trả lời.`} <span className="muted">{when(f.closed.at)}</span></p>
              : <ReplyForm id={f.id} />}
          </li>
        ))}
      </ul>
      {data && data.total > data.rows.length && <p className="muted">Đang hiện {num(data.rows.length)} trên {num(data.total)} mục, mới nhất đứng đầu.</p>}
    </>
  );
}
