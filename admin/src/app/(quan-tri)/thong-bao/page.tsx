import { Group, Text } from "@mantine/core";
import type { Metadata } from "next";
import { CHAT, type Announcement } from "@game/shared";
import { load } from "../../../lib/api.ts";
import { when } from "../../../lib/format.ts";
import { Empty, PageHead, Panel, Say } from "../../../lib/ui.tsx";
import { AnnounceForm, RetractButton } from "./AnnounceForm.tsx";

export const metadata: Metadata = { title: "Thông báo hệ thống" };

export default async function Page() {
  const { data, error } = await load<Announcement[]>("/thong-bao");
  return (
    <>
      <PageHead title="Thông báo hệ thống" />
      <Text c="dimmed">Thông báo hiện ở kênh Thế giới của mọi người chơi, mọi thế giới, được tô nổi là tin của hệ thống. Người đang mở game thấy ngay, người vào sau đọc trong mục Chat trong {CHAT.keepDays} ngày.</Text>
      {error && <Say tone="bad">{error}</Say>}
      <AnnounceForm />
      {data?.length === 0 && <Panel><Empty>Chưa có thông báo nào.</Empty></Panel>}
      {data?.map((a) => (
        <Panel key={a.id} pad>
          <Group justify="space-between" gap="xs" align="flex-start" wrap="nowrap">
            <div>
              <Text>{a.text}</Text>
              <Text c="dimmed">{when(a.at)}</Text>
            </div>
            <RetractButton id={a.id} />
          </Group>
        </Panel>
      ))}
    </>
  );
}
