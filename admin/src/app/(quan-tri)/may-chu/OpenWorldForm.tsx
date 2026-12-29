"use client";

import { Alert, Button, Checkbox, Group, Paper, Text, Title } from "@mantine/core";
import { useState, useTransition } from "react";
import { openWorld } from "../../../lib/actions.ts";

/** Mở một thế giới mới, không chờ thế giới cũ đầy. */
export function OpenWorldForm({ count }: { count: number }) {
  const [sure, setSure] = useState(false);
  const [said, setSaid] = useState<{ error: string } | { world: number } | null>(null);
  const [pending, start] = useTransition();
  const open = () => start(async () => {
    setSaid(await openWorld().catch(() => ({ error: "Mất kết nối. Tải lại trang để xem đã mở chưa." })));
    setSure(false);
  });
  return (
    <Paper component="section" withBorder className="panel pad">
      <Title order={2}>Mở thế giới mới</Title>
      <Text c="dimmed">Đang có {count} thế giới. Thế giới mới bắt đầu từ ngày 1, chép cài đặt và chỉ số trận của Thế giới 1, và đứng đầu màn chọn của người chơi. Mỗi thế giới tốn thêm bộ nhớ máy chủ. Mở rồi thì không đóng được từ đây.</Text>
      <Checkbox checked={sure} onChange={(e) => setSure(e.target.checked)} label="Tôi muốn mở thêm một thế giới" />
      {said && ("error" in said ? <Alert color="red" py={8} role="alert">{said.error}</Alert> : <Alert color="teal" py={8} role="status">Đã mở Thế giới {said.world}.</Alert>)}
      <Group><Button disabled={!sure || pending} onClick={open}>{pending ? "Đang mở…" : "Mở thế giới"}</Button></Group>
    </Paper>
  );
}
