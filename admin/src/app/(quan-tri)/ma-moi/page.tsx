import { Group, Text } from "@mantine/core";
import type { Metadata } from "next";
import type { Invites } from "@game/shared";
import { load } from "../../../lib/api.ts";
import { num, when } from "../../../lib/format.ts";
import { Empty, PageHead, Panel, Say, Tag } from "../../../lib/ui.tsx";
import { InviteForm } from "./InviteForm.tsx";
import { InviteGate, InviteSwitch } from "./InviteSwitch.tsx";

export const metadata: Metadata = { title: "Mã mời chơi thử" };

export default async function Page() {
  const { data, error } = await load<Invites>("/moi");
  return (
    <>
      <PageHead title="Mã mời chơi thử" />
      <Text c="dimmed">Khi bật, chỉ ai giữ mã còn bật mới vào được game, kể cả tài khoản đã có. Mỗi tài khoản nhập mã một lần. Tắt một mã thì những người giữ mã đó bị đẩy ra trong khoảng 10 giây. Người chưa đăng nhập phải nhập mã ở trang gác cổng mới xem được trang trong. Gửi cho người được mời đường dẫn trang game kèm ?moi=MÃ thì ô mã được điền sẵn.</Text>
      {error && <Say tone="bad">{error}</Say>}
      {data && (
        <Panel pad>
          <Group justify="space-between" gap="xs">
            <Group gap={6}><Text fw={700}>Chỉ cho người có mã vào game</Text><Tag color={data.required ? "teal" : "yellow"}>{data.required ? "Đang bật" : "Đang tắt, ai cũng vào được"}</Tag></Group>
            <InviteGate required={data.required} />
          </Group>
        </Panel>
      )}
      <InviteForm />
      {data?.codes.length === 0 && <Panel><Empty>Chưa có mã nào.</Empty></Panel>}
      {data?.codes.map((c) => {
        const [label, color] = !c.active ? ["Đã tắt", "gray"] : c.usedBy.length >= c.maxUses ? ["Đã dùng hết", "yellow"] : ["Còn dùng được", "teal"];
        return (
          <Panel key={c.code} pad>
            <Group justify="space-between" gap="xs">
              <Group gap={6}><Text fw={700} ff="monospace" size="lg">{c.code}</Text><Tag color={color!}>{label}</Tag></Group>
              <InviteSwitch code={c.code} active={c.active} />
            </Group>
            <Text c="dimmed">Đã dùng {num(c.usedBy.length)} trên {num(c.maxUses)} lượt. Tạo {when(c.createdAt)} bởi {c.admin}.</Text>
            {c.usedBy.length > 0 && <Text>Đang giữ mã: {c.usedBy.join(", ")}</Text>}
            {c.note && <Text c="dimmed">Ghi chú: {c.note}</Text>}
          </Panel>
        );
      })}
    </>
  );
}
