import { Blockquote, Group, Text } from "@mantine/core";
import type { Metadata } from "next";
import { FEEDBACK_NAME, type FeedbackLine, type Listing } from "@game/shared";
import { OpenTabs } from "../../../lib/OpenTabs.tsx";
import { load } from "../../../lib/api.ts";
import { ago, num, when } from "../../../lib/format.ts";
import { Empty, PageHead, Panel, Say, Tag, TextLink } from "../../../lib/ui.tsx";
import { ReplyForm } from "./ReplyForm.tsx";

export const metadata: Metadata = { title: "Góp ý và báo lỗi" };

export default async function Page({ searchParams }: PageProps<"/gop-y">) {
  const closed = (await searchParams).xong === "1";
  const { data, error } = await load<Listing<FeedbackLine>>(`/feedback${closed ? "?xong=1" : ""}`);
  return (
    <>
      <PageHead title="Góp ý và báo lỗi" />
      <OpenTabs path="/gop-y" closed={closed} />
      {error && <Say tone="bad">{error}</Say>}
      {data?.rows.length === 0 && <Panel><Empty>{closed ? "Chưa xử lý mục nào." : "Không có mục nào đang chờ."}</Empty></Panel>}
      {data?.rows.map((f) => (
        <Panel key={f.id} pad>
          <Group justify="space-between" gap="xs"><Group gap={6}><TextLink href={`/nguoi-choi/${f.playerId}`}>{f.player}</TextLink><Tag color={f.kind === "loi" ? "red" : "teal"}>{FEEDBACK_NAME[f.kind]}</Tag></Group><Text c="dimmed" component="time">{ago(f.at)}</Text></Group>
          <Blockquote className="quote">{f.text}</Blockquote>
          {f.device && <Text c="dimmed">Máy đang dùng: {f.device}</Text>}
          {f.closed
            ? <Text>{f.closed.reply ? `${f.closed.admin} trả lời: ${f.closed.reply}` : `${f.closed.admin} đã đóng, không trả lời.`} <Text span c="dimmed">{when(f.closed.at)}</Text></Text>
            : <ReplyForm id={f.id} />}
        </Panel>
      ))}
      {data && data.total > data.rows.length && <Text c="dimmed">Đang hiện {num(data.rows.length)} trên {num(data.total)} mục, mới nhất đứng đầu.</Text>}
    </>
  );
}
