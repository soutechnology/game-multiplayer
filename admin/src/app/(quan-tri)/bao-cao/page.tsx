import { Blockquote, Group, Stack, Text } from "@mantine/core";
import type { Metadata } from "next";
import type { Listing, ReportLine, Verdict } from "@game/shared";
import { OpenTabs } from "../../../lib/OpenTabs.tsx";
import { load } from "../../../lib/api.ts";
import { ago, num, when } from "../../../lib/format.ts";
import { Empty, PageHead, Panel, Say, Tag, TextLink } from "../../../lib/ui.tsx";
import { ReportForm } from "./ReportForm.tsx";

export const metadata: Metadata = { title: "Báo cáo chat" };

const CHANNEL = { the_gioi: "kênh thế giới", lien_minh: "kênh liên minh", nhom: "nhóm riêng" } as const;
const VERDICT: Record<Verdict, string> = { bo_qua: "Bỏ qua", xoa: "Đã xóa dòng", cam_chat: "Đã xóa dòng và cấm chat" };

export default async function Page({ searchParams }: PageProps<"/bao-cao">) {
  const closed = (await searchParams).xong === "1";
  const { data, error } = await load<Listing<ReportLine>>(`/reports${closed ? "?xong=1" : ""}`);
  return (
    <>
      <PageHead title="Báo cáo chat" />
      <OpenTabs path="/bao-cao" closed={closed} />
      {error && <Say tone="bad">{error}</Say>}
      {data?.rows.length === 0 && <Panel><Empty>{closed ? "Chưa xử lý báo cáo nào." : "Không có báo cáo nào đang chờ."}</Empty></Panel>}
      {data?.rows.map((r) => (
        <Panel key={r.line} pad>
          <Group justify="space-between" gap="xs"><Group gap={6}><Text><TextLink href={`/nguoi-choi/${r.playerId}`}>{r.player}</TextLink> nói ở {r.channel ? CHANNEL[r.channel] : "kênh không rõ"}</Text>{r.before > 0 && <Tag>Từng vi phạm {num(r.before)} lần</Tag>}</Group><Text c="dimmed" component="time">{ago(r.at)}</Text></Group>
          <Blockquote className="quote">{r.text}</Blockquote>
          <Text c="dimmed">{num(r.reporters.length)} người báo: {r.reporters.join(", ")}</Text>
          {r.closed ? <Text>{VERDICT[r.closed.verdict]}, bởi {r.closed.admin} lúc {when(r.closed.at)}.</Text> : <Stack gap="sm"><ReportForm line={r.line} /></Stack>}
        </Panel>
      ))}
      {data && data.total > data.rows.length && <Text c="dimmed">Đang hiện {num(data.rows.length)} trên {num(data.total)} báo cáo, mới nhất đứng đầu.</Text>}
    </>
  );
}
