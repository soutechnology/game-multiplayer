import { Group, Text } from "@mantine/core";
import type { Metadata } from "next";
import { couponText, type CouponLine } from "@game/shared";
import { load } from "../../../lib/api.ts";
import { num, when } from "../../../lib/format.ts";
import { Empty, PageHead, Panel, Say, Tag } from "../../../lib/ui.tsx";
import { CouponForm } from "./CouponForm.tsx";
import { CouponSwitch } from "./CouponSwitch.tsx";

export const metadata: Metadata = { title: "Mã quà tặng" };

function state(c: CouponLine): [string, string] {
  if (!c.active) return ["Đã tắt", "gray"];
  if (c.expiresAt <= Date.now()) return ["Hết hạn", "gray"];
  return c.used >= c.maxUses ? ["Hết lượt", "yellow"] : ["Đang chạy", "teal"];
}

export default async function Page() {
  const { data, error } = await load<CouponLine[]>("/coupons");
  return (
    <>
      <PageHead title="Mã quà tặng" />
      <Text c="dimmed">Người chơi nhập mã ở mục “Mã quà” trong game, mỗi tài khoản một lần. Mã dùng được ở mọi thế giới.</Text>
      {error && <Say tone="bad">{error}</Say>}
      <CouponForm />
      {data?.length === 0 && <Panel><Empty>Chưa có mã nào.</Empty></Panel>}
      {data?.map((c) => {
        const [label, color] = state(c);
        return (
          <Panel key={c.code} pad>
            <Group justify="space-between" gap="xs">
              <Group gap={6}><Text fw={700} ff="monospace" size="lg">{c.code}</Text><Tag color={color}>{label}</Tag></Group>
              <CouponSwitch code={c.code} active={c.active} />
            </Group>
            <Text>{couponText(c.items)}</Text>
            <Text c="dimmed">Đã nhận {num(c.used)} trên {num(c.maxUses)} lượt. Hạn {when(c.expiresAt)}. Tạo bởi {c.admin}.</Text>
            {c.note && <Text c="dimmed">Lời nhắn: {c.note}</Text>}
          </Panel>
        );
      })}
    </>
  );
}
